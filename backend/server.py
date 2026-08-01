"""Honique Farms — FastAPI backend.

SHOP • LEARN • TRACE. Mongo + JWT auth + admin CRUD + order/checkout scaffolding.
Hardened Feb 2026 pass:
- Checkout idempotency via `idempotency_key`
- Full coupon enforcement (schedule, usage limit, per-email, applicable products)
- Integer paise for money math (safe against float drift)
- Guest order privacy trimming (public tracking exposes only what's needed)
- Public sitemap.xml
- Admin published/draft filtering; is_demo flag preserved
"""
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import logging
import os
import secrets
from datetime import datetime, timezone, timedelta
from typing import Any, Dict, List, Optional

from bson import ObjectId
from fastapi import APIRouter, Body, Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.responses import PlainTextResponse
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from starlette.middleware.cors import CORSMiddleware

from auth import (
    clear_auth_cookies,
    create_access_token,
    create_refresh_token,
    get_current_user,
    get_current_user_optional,
    hash_password,
    set_auth_cookies,
    verify_password,
)
from models import (
    CheckoutInput,
    ForgotPasswordInput,
    LoginInput,
    RegisterInput,
    ResetPasswordInput,
)
from routes_admin import admin_router
from seed import create_indexes, seed_admin, seed_content

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s :: %(message)s")
logger = logging.getLogger("honique")

# ---------- DB ----------
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

# ---------- App ----------
app = FastAPI(title="Honique Farms API")
limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        os.environ.get("FRONTEND_URL", "http://localhost:3000"),
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api = APIRouter(prefix="/api")


def _now_iso():
    return datetime.now(timezone.utc).isoformat()


def _clean(doc):
    if not doc:
        return doc
    doc["_id"] = str(doc["_id"])
    return doc


def _clean_list(docs):
    return [_clean(d) for d in docs]


# ---------- Money helpers (integer paise) ----------
def to_paise(rupees) -> int:
    """Convert a rupee amount (float/int/str) to integer paise safely."""
    return int(round(float(rupees) * 100))


def from_paise(paise: int) -> float:
    return round(paise / 100.0, 2)


async def _free_shipping_threshold_paise() -> int:
    """Read free-shipping threshold (rupees) from site_settings; fallback ₹1000."""
    row = await db.site_settings.find_one({"key": "free_shipping_threshold"})
    try:
        return to_paise(float(row["value"])) if row and row.get("value") is not None else 100000
    except Exception:
        return 100000


# =====================================================================
# AUTH
# =====================================================================
auth_router = APIRouter(prefix="/auth")


async def _check_lockout(identifier: str):
    row = await db.login_attempts.find_one({"identifier": identifier})
    if not row:
        return
    if row.get("locked_until"):
        try:
            until = datetime.fromisoformat(row["locked_until"])
            if until > datetime.now(timezone.utc):
                raise HTTPException(429, "Too many failed attempts. Try again shortly.")
        except HTTPException:
            raise
        except Exception:
            pass


async def _record_failure(identifier: str):
    row = await db.login_attempts.find_one({"identifier": identifier})
    count = (row.get("count", 0) if row else 0) + 1
    update = {"identifier": identifier, "count": count, "updated_at": _now_iso()}
    if count >= 5:
        update["locked_until"] = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
        update["count"] = 0
    await db.login_attempts.update_one({"identifier": identifier}, {"$set": update}, upsert=True)


async def _clear_attempts(identifier: str):
    await db.login_attempts.delete_one({"identifier": identifier})


@auth_router.post("/register")
@limiter.limit("10/minute")
async def register(request: Request, response: Response, data: RegisterInput):
    email = data.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(409, "Email already registered")
    doc = {
        "email": email,
        "name": data.name.strip(),
        "role": "customer",
        "password_hash": hash_password(data.password),
        "created_at": _now_iso(),
        "updated_at": _now_iso(),
    }
    res = await db.users.insert_one(doc)
    uid = str(res.inserted_id)
    access = create_access_token(uid, email, "customer")
    refresh = create_refresh_token(uid)
    set_auth_cookies(response, access, refresh)
    return {"id": uid, "email": email, "name": data.name, "role": "customer"}


@auth_router.post("/login")
@limiter.limit("20/minute")
async def login(request: Request, response: Response, data: LoginInput):
    email = data.email.lower()
    ident = f"email:{email}"
    await _check_lockout(ident)
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user.get("password_hash", "")):
        await _record_failure(ident)
        raise HTTPException(401, "Invalid email or password")
    await _clear_attempts(ident)
    uid = str(user["_id"])
    access = create_access_token(uid, email, user.get("role", "customer"))
    refresh = create_refresh_token(uid)
    set_auth_cookies(response, access, refresh)
    return {"id": uid, "email": email, "name": user.get("name"), "role": user.get("role", "customer")}


@auth_router.post("/logout")
async def logout(response: Response):
    clear_auth_cookies(response)
    return {"ok": True}


@auth_router.get("/me")
async def me(user=Depends(get_current_user)):
    return {"id": user["_id"], "email": user["email"], "name": user.get("name"), "role": user.get("role")}


@auth_router.post("/forgot-password")
@limiter.limit("5/minute")
async def forgot_password(request: Request, data: ForgotPasswordInput):
    email = data.email.lower()
    user = await db.users.find_one({"email": email})
    if user:
        token = secrets.token_urlsafe(32)
        expires = datetime.now(timezone.utc) + timedelta(hours=1)
        await db.password_reset_tokens.insert_one({
            "token": token,
            "user_id": str(user["_id"]),
            "expires_at": expires,
            "used": False,
            "created_at": _now_iso(),
        })
        logger.info(f"[PASSWORD_RESET] link for {email}: /reset-password?token={token}")
    return {"ok": True}


@auth_router.post("/reset-password")
@limiter.limit("10/minute")
async def reset_password(request: Request, data: ResetPasswordInput):
    row = await db.password_reset_tokens.find_one({"token": data.token, "used": False})
    if not row:
        raise HTTPException(400, "Invalid or expired token")
    expires = row.get("expires_at")
    if isinstance(expires, str):
        try:
            expires = datetime.fromisoformat(expires)
        except Exception:
            expires = None
    if not expires or expires < datetime.now(timezone.utc):
        raise HTTPException(400, "Invalid or expired token")
    await db.users.update_one(
        {"_id": ObjectId(row["user_id"])},
        {"$set": {"password_hash": hash_password(data.password), "updated_at": _now_iso()}},
    )
    await db.password_reset_tokens.update_one({"_id": row["_id"]}, {"$set": {"used": True}})
    return {"ok": True}


api.include_router(auth_router)


# =====================================================================
# CATALOG (public)
# =====================================================================

@api.get("/categories")
async def list_categories():
    docs = await db.categories.find({"is_active": True}).sort("display_order", 1).to_list(100)
    return _clean_list(docs)


@api.get("/products")
async def list_products(
    category: Optional[str] = None,
    honey_type: Optional[str] = None,
    featured: Optional[bool] = None,
    q: Optional[str] = None,
    limit: int = 50,
):
    query: Dict[str, Any] = {"status": "active"}
    if category:
        query["category_slug"] = category
    if honey_type:
        query["honey_type"] = honey_type
    if featured is not None:
        query["featured"] = featured
    if q:
        query["$or"] = [
            {"name": {"$regex": q, "$options": "i"}},
            {"short_description": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]
    docs = await db.products.find(query).sort("display_order", 1).limit(limit).to_list(limit)
    return _clean_list(docs)


@api.get("/products/{slug}")
async def get_product(slug: str):
    doc = await db.products.find_one({"slug": slug, "status": "active"})
    if not doc:
        raise HTTPException(404, "Product not found")
    return _clean(doc)


@api.get("/search")
async def search(q: str = Query(..., min_length=1)):
    regex = {"$regex": q, "$options": "i"}
    products = await db.products.find(
        {"status": "active", "$or": [{"name": regex}, {"short_description": regex}, {"honey_type": regex}]}
    ).limit(10).to_list(10)
    articles = await db.articles.find(
        {"status": "published", "$or": [{"title": regex}, {"excerpt": regex}, {"body": regex}]}
    ).limit(10).to_list(10)
    flora = await db.flora.find({"status": "published", "$or": [{"common_name": regex}, {"scientific_name": regex}]}).limit(10).to_list(10)
    bees = await db.bee_species.find({"status": "published", "$or": [{"common_name": regex}, {"scientific_name": regex}]}).limit(10).to_list(10)
    return {
        "products": _clean_list(products),
        "articles": _clean_list(articles),
        "flora": _clean_list(flora),
        "bees": _clean_list(bees),
    }


# =====================================================================
# LEARN (public)
# =====================================================================

LEARN_CATEGORIES = [
    {"slug": "honey", "name": "Honey", "description": "How honey is made, why it differs, storage and quality."},
    {"slug": "bees", "name": "Bees", "description": "Colony structure, queens, workers, drones, brood, foraging, pollination."},
    {"slug": "apiculture", "name": "Apiculture", "description": "What managed beekeeping is and how it works."},
    {"slug": "challenges", "name": "Beekeeping Challenges", "description": "The honest part of beekeeping you don't see."},
    {"slug": "sustainability", "name": "Sustainability", "description": "Responsible harvesting and colony-first principles."},
    {"slug": "myths", "name": "Myths & Facts", "description": "Common misconceptions, gently corrected."},
    {"slug": "field-journal", "name": "Field Journal", "description": "Real stories from the field."},
]


@api.get("/learn/categories")
async def learn_categories():
    return LEARN_CATEGORIES


@api.get("/learn/articles")
async def list_articles(category: Optional[str] = None, featured: Optional[bool] = None, limit: int = 100):
    q: Dict[str, Any] = {"status": "published"}
    if category:
        q["category_slug"] = category
    if featured is not None:
        q["featured"] = featured
    docs = await db.articles.find(q).sort("display_order", 1).limit(limit).to_list(limit)
    return _clean_list(docs)


@api.get("/learn/articles/{slug}")
async def get_article(slug: str):
    doc = await db.articles.find_one({"slug": slug, "status": "published"})
    if not doc:
        raise HTTPException(404, "Article not found")
    return _clean(doc)


@api.get("/learn/flora")
async def list_flora():
    docs = await db.flora.find({"status": "published"}).to_list(500)
    return _clean_list(docs)


@api.get("/learn/flora/{slug}")
async def get_flora(slug: str):
    doc = await db.flora.find_one({"slug": slug, "status": "published"})
    if not doc:
        raise HTTPException(404, "Flora not found")
    return _clean(doc)


@api.get("/learn/bees")
async def list_bees():
    docs = await db.bee_species.find({"status": "published"}).to_list(500)
    return _clean_list(docs)


@api.get("/learn/bees/{slug}")
async def get_bee(slug: str):
    doc = await db.bee_species.find_one({"slug": slug, "status": "published"})
    if not doc:
        raise HTTPException(404, "Bee species not found")
    return _clean(doc)


@api.get("/learn/myths")
async def list_myths():
    docs = await db.myths_facts.find({"is_active": True}).sort("display_order", 1).to_list(500)
    return _clean_list(docs)


@api.get("/learn/field-stories")
async def list_field_stories():
    docs = await db.field_stories.find({"status": "published"}).to_list(500)
    return _clean_list(docs)


@api.get("/learn/field-stories/{slug}")
async def get_field_story(slug: str):
    doc = await db.field_stories.find_one({"slug": slug, "status": "published"})
    if not doc:
        raise HTTPException(404, "Story not found")
    return _clean(doc)


# =====================================================================
# TRACE (public)
# =====================================================================
@api.get("/trace/{batch_code}")
async def trace(batch_code: str):
    q = {"is_public": True, "status": {"$ne": "archived"}}
    batch = await db.batches.find_one({**q, "batch_code": batch_code.upper()}) \
        or await db.batches.find_one({**q, "batch_code": batch_code})
    if not batch:
        raise HTTPException(404, "Batch not found")
    product = await db.products.find_one({"slug": batch.get("product_slug"), "status": "active"}) if batch.get("product_slug") else None
    flora = await db.flora.find_one({"slug": batch.get("floral_source_slug")}) if batch.get("floral_source_slug") else None
    bee = await db.bee_species.find_one({"slug": batch.get("bee_species_slug")}) if batch.get("bee_species_slug") else None
    related_articles = []
    if batch.get("related_article_slugs"):
        related_articles = await db.articles.find(
            {"slug": {"$in": batch["related_article_slugs"]}, "status": "published"}
        ).to_list(20)
    return {
        "batch": _clean(batch),
        "product": _clean(product) if product else None,
        "flora": _clean(flora) if flora else None,
        "bee": _clean(bee) if bee else None,
        "related_articles": _clean_list(related_articles),
    }


# =====================================================================
# COUPON VALIDATION (public)
# =====================================================================
async def _validate_coupon(code: str, subtotal_paise: int, email: Optional[str] = None,
                            product_slugs: Optional[List[str]] = None) -> dict:
    """Return the coupon doc if the code is valid for the current context, else raise 400."""
    coupon = await db.coupons.find_one({"code": code.upper()})
    if not coupon:
        raise HTTPException(400, "Invalid coupon code")
    if not coupon.get("is_active", True):
        raise HTTPException(400, "Coupon is not active")
    now = datetime.now(timezone.utc)
    for k in ("starts_at", "expires_at"):
        raw = coupon.get(k)
        if not raw:
            continue
        try:
            dt = datetime.fromisoformat(raw)
        except Exception:
            continue
        if k == "starts_at" and dt > now:
            raise HTTPException(400, "Coupon not yet active")
        if k == "expires_at" and dt < now:
            raise HTTPException(400, "Coupon has expired")
    if subtotal_paise < to_paise(coupon.get("min_order", 0)):
        raise HTTPException(400, "Order does not meet coupon minimum")
    if coupon.get("usage_limit") is not None and coupon.get("usage_count", 0) >= int(coupon["usage_limit"]):
        raise HTTPException(400, "Coupon usage limit reached")
    if email and coupon.get("per_email_limit") is not None:
        used = await db.orders.count_documents({
            "coupon_code": coupon["code"],
            "$or": [{"guest_email": email.lower()}, {"shipping_address.email": email.lower()}],
        })
        if used >= int(coupon["per_email_limit"]):
            raise HTTPException(400, "Coupon already used")
    applicable = coupon.get("applicable_product_slugs") or []
    if applicable and product_slugs:
        if not any(s in applicable for s in product_slugs):
            raise HTTPException(400, "Coupon not applicable to items in cart")
    return coupon


def _coupon_discount_paise(coupon: dict, subtotal_paise: int) -> int:
    if coupon["kind"] == "percent":
        disc = subtotal_paise * float(coupon["value"]) / 100.0
    else:
        disc = to_paise(coupon["value"])
    disc = int(round(disc))
    if coupon.get("max_discount"):
        disc = min(disc, to_paise(coupon["max_discount"]))
    return max(0, min(disc, subtotal_paise))


# =====================================================================
# ORDERS / CHECKOUT (guest supported)
# =====================================================================

def _validate_and_price_items_paise(product_docs: List[dict], items: List[dict]):
    """Returns (line_items, subtotal_paise). Server-authoritative pricing in paise."""
    out_items = []
    subtotal_p = 0
    for i in items:
        pid = i.get("product_id")
        vid = i.get("variant_id")
        qty = int(i.get("quantity", 0))
        if qty <= 0:
            raise HTTPException(400, "Invalid quantity")
        prod = next((p for p in product_docs if str(p["_id"]) == pid), None)
        if not prod:
            raise HTTPException(400, f"Product not found: {pid}")
        # Server-authoritative purchasability: coming-soon / non-purchasable items cannot be ordered.
        if prod.get("is_purchasable") is False or prod.get("availability") == "coming_soon":
            raise HTTPException(400, f"{prod.get('name')} is not available for purchase yet")
        variant = next((v for v in prod.get("variants", []) if v.get("id") == vid and v.get("is_active", True)), None)
        if not variant:
            raise HTTPException(400, f"Variant not found for {prod.get('name')}")
        stock = int(variant.get("stock", 0))
        if stock < qty:
            raise HTTPException(400, f"Insufficient stock for {prod.get('name')} {variant.get('label')}")
        price_p = to_paise(variant["price"])
        line_p = price_p * qty
        subtotal_p += line_p
        image = None
        if prod.get("images"):
            first = prod["images"][0]
            image = first.get("url") if isinstance(first, dict) else first
        out_items.append({
            "product_id": str(prod["_id"]),
            "product_slug": prod["slug"],
            "product_name": prod["name"],
            "variant_id": vid,
            "variant_label": variant["label"],
            "sku": variant["sku"],
            "unit_price": from_paise(price_p),
            "quantity": qty,
            "line_total": from_paise(line_p),
            "image": image,
        })
    return out_items, subtotal_p


@api.post("/cart/price")
async def price_cart(payload: Dict[str, Any] = Body(...)):
    items = payload.get("items", [])
    coupon_code = payload.get("coupon_code")
    if not items:
        return {"items": [], "subtotal": 0, "discount": 0, "shipping_fee": 0, "total": 0}
    pids = list({i.get("product_id") for i in items if i.get("product_id")})
    obj_ids = []
    for p in pids:
        try:
            obj_ids.append(ObjectId(p))
        except Exception:
            raise HTTPException(400, "Invalid product id")
    prods = await db.products.find({"_id": {"$in": obj_ids}, "status": "active"}).to_list(100)
    out_items, subtotal_p = _validate_and_price_items_paise(prods, items)
    discount_p = 0
    coupon_out = None
    if coupon_code:
        product_slugs = [it["product_slug"] for it in out_items]
        coupon = await _validate_coupon(coupon_code, subtotal_p, product_slugs=product_slugs)
        discount_p = _coupon_discount_paise(coupon, subtotal_p)
        coupon_out = coupon["code"]
    threshold_p = await _free_shipping_threshold_paise()
    shipping_p = 0 if subtotal_p == 0 or (subtotal_p - discount_p) >= threshold_p else 6000
    total_p = subtotal_p - discount_p + shipping_p
    return {
        "items": out_items,
        "subtotal": from_paise(subtotal_p),
        "discount": from_paise(discount_p),
        "shipping_fee": from_paise(shipping_p),
        "total": from_paise(total_p),
        "coupon_code": coupon_out,
        "free_shipping_threshold": from_paise(threshold_p),
    }


def _make_order_number():
    return "HF" + datetime.now(timezone.utc).strftime("%y%m%d") + secrets.token_hex(3).upper()


def _public_order_view(doc: dict) -> dict:
    """Return a privacy-trimmed order dict suitable for public tracking."""
    if not doc:
        return doc
    addr = doc.get("shipping_address") or {}
    masked = {
        "full_name": addr.get("full_name"),
        "city": addr.get("city"),
        "state": addr.get("state"),
        "country": addr.get("country"),
    }
    postal = addr.get("postal_code") or ""
    if postal:
        masked["postal_code"] = ("*" * max(0, len(postal) - 2)) + postal[-2:]
    items = []
    for it in doc.get("items", []):
        items.append({k: it.get(k) for k in
                      ("product_slug", "product_name", "variant_label", "quantity",
                       "unit_price", "line_total", "image")})
    return {
        "order_number": doc.get("order_number"),
        "status": doc.get("status"),
        "payment_status": doc.get("payment_status"),
        "subtotal": doc.get("subtotal"),
        "shipping_fee": doc.get("shipping_fee"),
        "discount": doc.get("discount"),
        "tax": doc.get("tax", 0.0),
        "total": doc.get("total"),
        "coupon_code": doc.get("coupon_code"),
        "created_at": doc.get("created_at"),
        "updated_at": doc.get("updated_at"),
        "items": items,
        "shipping_address": masked,
    }


@api.post("/checkout")
async def checkout(data: CheckoutInput, request: Request, user: Optional[dict] = Depends(get_current_user_optional)):
    if not data.items:
        raise HTTPException(400, "Cart is empty")

    # Idempotency: if the same key was used, return the previously created order.
    if data.idempotency_key:
        prior = await db.orders.find_one({"idempotency_key": data.idempotency_key})
        if prior:
            return _clean(prior)

    pids = list({i.get("product_id") for i in data.items if i.get("product_id")})
    obj_ids = []
    for p in pids:
        try:
            obj_ids.append(ObjectId(p))
        except Exception:
            raise HTTPException(400, "Invalid product id")
    prods = await db.products.find({"_id": {"$in": obj_ids}, "status": "active"}).to_list(100)
    out_items, subtotal_p = _validate_and_price_items_paise(prods, data.items)

    email_for_coupon = (data.shipping_address.email or (user or {}).get("email") or "").lower()
    coupon_doc = None
    discount_p = 0
    if data.coupon_code:
        product_slugs = [it["product_slug"] for it in out_items]
        coupon_doc = await _validate_coupon(data.coupon_code, subtotal_p,
                                             email=email_for_coupon, product_slugs=product_slugs)
        discount_p = _coupon_discount_paise(coupon_doc, subtotal_p)

    threshold_p = await _free_shipping_threshold_paise()
    shipping_p = 0 if (subtotal_p - discount_p) >= threshold_p else 6000
    total_p = subtotal_p - discount_p + shipping_p

    order_no = _make_order_number()
    order_doc = {
        "order_number": order_no,
        "user_id": user["_id"] if user else None,
        "guest_email": data.shipping_address.email if not user else None,
        "items": out_items,
        "shipping_address": data.shipping_address.model_dump(),
        "subtotal": from_paise(subtotal_p),
        "shipping_fee": from_paise(shipping_p),
        "discount": from_paise(discount_p),
        "tax": 0.0,
        "total": from_paise(total_p),
        "coupon_code": coupon_doc["code"] if coupon_doc else None,
        "payment_method": "cod_dev",
        "payment_status": "payment_pending",
        "status": "created",
        "status_history": [
            {"status": "created", "at": _now_iso(), "note": "Order created (dev COD / Payment Pending)"}
        ],
        "notes": data.notes,
        "created_at": _now_iso(),
        "updated_at": _now_iso(),
    }
    if data.idempotency_key:
        order_doc["idempotency_key"] = data.idempotency_key

    # Decrement stock atomically per variant with rollback on any failure.
    decremented: List[Dict[str, Any]] = []
    try:
        for it in out_items:
            try:
                pid = ObjectId(it["product_id"])
            except Exception:
                raise HTTPException(400, "Invalid product id")
            upd = await db.products.update_one(
                {"_id": pid, "variants.id": it["variant_id"], "variants.stock": {"$gte": it["quantity"]}},
                {"$inc": {"variants.$.stock": -it["quantity"]}, "$set": {"updated_at": _now_iso()}},
            )
            if upd.modified_count == 0:
                raise HTTPException(409, f"Stock changed for {it['product_name']}. Please refresh cart.")
            decremented.append({"pid": pid, "vid": it["variant_id"], "qty": it["quantity"]})

        try:
            res = await db.orders.insert_one(order_doc)
        except Exception as e:
            # Duplicate idempotency key → concurrent identical request; return existing.
            if data.idempotency_key:
                prior = await db.orders.find_one({"idempotency_key": data.idempotency_key})
                if prior:
                    # roll back this attempt's stock decrement, prior already deducted
                    for d in decremented:
                        await db.products.update_one(
                            {"_id": d["pid"], "variants.id": d["vid"]},
                            {"$inc": {"variants.$.stock": d["qty"]}},
                        )
                    return _clean(prior)
            raise

        if coupon_doc:
            await db.coupons.update_one({"_id": coupon_doc["_id"]}, {"$inc": {"usage_count": 1}})
        order_doc["_id"] = str(res.inserted_id)
        return order_doc
    except Exception:
        for d in decremented:
            try:
                await db.products.update_one(
                    {"_id": d["pid"], "variants.id": d["vid"]},
                    {"$inc": {"variants.$.stock": d["qty"]}},
                )
            except Exception:
                pass
        raise


@api.post("/coupons/validate")
async def coupon_validate(payload: Dict[str, Any] = Body(...)):
    """Public coupon validation for the cart page — returns discount preview only."""
    code = (payload.get("code") or "").strip()
    subtotal = float(payload.get("subtotal") or 0)
    if not code:
        raise HTTPException(400, "Coupon code required")
    subtotal_p = to_paise(subtotal)
    coupon = await _validate_coupon(code, subtotal_p)
    disc = _coupon_discount_paise(coupon, subtotal_p)
    return {"code": coupon["code"], "discount": from_paise(disc), "kind": coupon["kind"], "value": coupon["value"]}


@api.get("/orders/{order_number}")
async def get_order(order_number: str, email: Optional[str] = None,
                    user: Optional[dict] = Depends(get_current_user_optional)):
    """Order lookup with object-level access control + privacy-trimmed public view."""
    doc = await db.orders.find_one({"order_number": order_number})
    if not doc:
        raise HTTPException(404, "Order not found")
    if user and (user.get("role") == "admin" or str(doc.get("user_id") or "") == user["_id"]):
        return _clean(doc)  # authenticated owner / admin: full view
    order_email = (doc.get("guest_email") or (doc.get("shipping_address") or {}).get("email") or "").lower()
    if not email or email.lower() != order_email:
        raise HTTPException(404, "Order not found")
    return _public_order_view(doc)


@api.get("/my/orders")
async def my_orders(user=Depends(get_current_user)):
    docs = await db.orders.find({"user_id": user["_id"]}).sort("created_at", -1).to_list(200)
    return _clean_list(docs)


# =====================================================================
# CONTACT
# =====================================================================
class ContactInput(BaseModel):
    name: str
    email: EmailStr
    message: str


@api.post("/contact")
@limiter.limit("5/minute")
async def contact(request: Request, data: ContactInput):
    await db.contact_messages.insert_one({
        "name": data.name, "email": data.email.lower(), "message": data.message,
        "created_at": _now_iso(),
    })
    return {"ok": True}


# =====================================================================
# SITE SETTINGS (public read)
# =====================================================================
@api.get("/settings")
async def get_settings():
    docs = await db.site_settings.find({}).to_list(200)
    return {d["key"]: d.get("value") for d in docs}


@api.get("/")
async def root():
    return {"service": "Honique Farms API", "ok": True}


# =====================================================================
# SEO — sitemap.xml (public)
# =====================================================================
@api.get("/sitemap.xml", response_class=PlainTextResponse)
async def sitemap():
    base = (os.environ.get("FRONTEND_URL") or "").rstrip("/")
    urls = ["/", "/shop", "/learn", "/trace", "/our-story", "/sustainability", "/contact", "/faq"]
    for slug in LEARN_CATEGORIES:
        urls.append(f"/learn/{slug['slug']}")
    urls.append("/learn/flora")
    urls.append("/learn/bees")
    urls.append("/learn/myths")
    products = await db.products.find({"status": "active"}, {"slug": 1, "updated_at": 1}).to_list(500)
    for p in products:
        urls.append(f"/honey/{p['slug']}")
    articles = await db.articles.find({"status": "published"}, {"slug": 1, "category_slug": 1, "updated_at": 1}).to_list(500)
    for a in articles:
        urls.append(f"/learn/{a['category_slug']}/{a['slug']}")
    flora = await db.flora.find({"status": "published"}, {"slug": 1}).to_list(500)
    for f in flora:
        urls.append(f"/learn/flora/{f['slug']}")
    bees = await db.bee_species.find({"status": "published"}, {"slug": 1}).to_list(500)
    for b in bees:
        urls.append(f"/learn/bees/{b['slug']}")
    batches = await db.batches.find({"is_public": True, "status": {"$ne": "archived"}}, {"batch_code": 1}).to_list(500)
    for bt in batches:
        urls.append(f"/trace/{bt['batch_code']}")
    xml_parts = ['<?xml version="1.0" encoding="UTF-8"?>',
                 '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u in urls:
        xml_parts.append(f"  <url><loc>{base}{u}</loc></url>")
    xml_parts.append("</urlset>")
    return PlainTextResponse("\n".join(xml_parts), media_type="application/xml")


# ---------- register routers ----------
api.include_router(admin_router)
app.include_router(api)


@app.on_event("startup")
async def on_startup():
    await create_indexes(db)
    if os.environ.get("SKIP_SEED") != "1":
        await seed_admin(db)
        await seed_content(db)
    logger.info("Honique Farms API startup complete")


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
