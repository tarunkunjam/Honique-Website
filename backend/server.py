"""Honique Farms — FastAPI backend.
SHOP • LEARN • TRACE. Mongo + JWT auth + admin CRUD + order/checkout scaffolding.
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
    # Key lockout on email only so it works reliably behind ingress/proxies.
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
        {"status": "published", "$or": [{"title": regex}, {"excerpt": regex}]}
    ).limit(10).to_list(10)
    flora = await db.flora.find({"$or": [{"common_name": regex}, {"scientific_name": regex}]}).limit(10).to_list(10)
    bees = await db.bee_species.find({"$or": [{"common_name": regex}, {"scientific_name": regex}]}).limit(10).to_list(10)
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
    doc = await db.flora.find_one({"slug": slug})
    if not doc:
        raise HTTPException(404, "Flora not found")
    return _clean(doc)


@api.get("/learn/bees")
async def list_bees():
    docs = await db.bee_species.find({"status": "published"}).to_list(500)
    return _clean_list(docs)


@api.get("/learn/bees/{slug}")
async def get_bee(slug: str):
    doc = await db.bee_species.find_one({"slug": slug})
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
    doc = await db.field_stories.find_one({"slug": slug})
    if not doc:
        raise HTTPException(404, "Story not found")
    return _clean(doc)


# =====================================================================
# TRACE (public)
# =====================================================================
@api.get("/trace/{batch_code}")
async def trace(batch_code: str):
    batch = await db.batches.find_one({"batch_code": batch_code.upper(), "is_public": True})
    if not batch:
        batch = await db.batches.find_one({"batch_code": batch_code, "is_public": True})
    if not batch:
        raise HTTPException(404, "Batch not found")
    product = await db.products.find_one({"slug": batch.get("product_slug")}) if batch.get("product_slug") else None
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
# ORDERS / CHECKOUT (guest supported)
# =====================================================================

def _validate_and_price_items(product_docs: List[dict], items: List[dict]):
    out_items = []
    subtotal = 0.0
    for i in items:
        pid = i.get("product_id")
        vid = i.get("variant_id")
        qty = int(i.get("quantity", 0))
        if qty <= 0:
            raise HTTPException(400, "Invalid quantity")
        prod = next((p for p in product_docs if str(p["_id"]) == pid), None)
        if not prod:
            raise HTTPException(400, f"Product not found: {pid}")
        variant = next((v for v in prod.get("variants", []) if v.get("id") == vid and v.get("is_active", True)), None)
        if not variant:
            raise HTTPException(400, f"Variant not found for {prod.get('name')}")
        stock = int(variant.get("stock", 0))
        if stock < qty:
            raise HTTPException(400, f"Insufficient stock for {prod.get('name')} {variant.get('label')}")
        price = float(variant["price"])
        line_total = round(price * qty, 2)
        subtotal += line_total
        image = None
        if prod.get("images"):
            image = prod["images"][0].get("url")
        out_items.append({
            "product_id": str(prod["_id"]),
            "product_slug": prod["slug"],
            "product_name": prod["name"],
            "variant_id": vid,
            "variant_label": variant["label"],
            "sku": variant["sku"],
            "unit_price": price,
            "quantity": qty,
            "line_total": line_total,
            "image": image,
        })
    return out_items, round(subtotal, 2)


async def _apply_coupon(code: str, subtotal: float) -> float:
    if not code:
        return 0.0
    coupon = await db.coupons.find_one({"code": code.upper(), "is_active": True})
    if not coupon:
        raise HTTPException(400, "Invalid coupon code")
    if subtotal < float(coupon.get("min_order", 0)):
        raise HTTPException(400, "Order does not meet coupon minimum")
    if coupon["kind"] == "percent":
        disc = subtotal * float(coupon["value"]) / 100.0
    else:
        disc = float(coupon["value"])
    if coupon.get("max_discount"):
        disc = min(disc, float(coupon["max_discount"]))
    return round(min(disc, subtotal), 2)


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
    out_items, subtotal = _validate_and_price_items(prods, items)
    discount = await _apply_coupon(coupon_code, subtotal) if coupon_code else 0.0
    shipping_fee = 0.0 if subtotal >= 999 else (0.0 if subtotal == 0 else 60.0)
    total = round(subtotal - discount + shipping_fee, 2)
    return {
        "items": out_items,
        "subtotal": subtotal,
        "discount": discount,
        "shipping_fee": shipping_fee,
        "total": total,
        "coupon_code": coupon_code.upper() if coupon_code else None,
    }


def _make_order_number():
    return "HF" + datetime.now(timezone.utc).strftime("%y%m%d") + secrets.token_hex(3).upper()


@api.post("/checkout")
async def checkout(data: CheckoutInput, request: Request, user: Optional[dict] = Depends(get_current_user_optional)):
    if not data.items:
        raise HTTPException(400, "Cart is empty")
    pids = list({i.get("product_id") for i in data.items if i.get("product_id")})
    obj_ids = []
    for p in pids:
        try:
            obj_ids.append(ObjectId(p))
        except Exception:
            raise HTTPException(400, "Invalid product id")
    prods = await db.products.find({"_id": {"$in": obj_ids}, "status": "active"}).to_list(100)
    out_items, subtotal = _validate_and_price_items(prods, data.items)
    discount = await _apply_coupon(data.coupon_code, subtotal) if data.coupon_code else 0.0
    shipping_fee = 0.0 if subtotal >= 999 else 60.0
    total = round(subtotal - discount + shipping_fee, 2)

    order_no = _make_order_number()
    order_doc = {
        "order_number": order_no,
        "user_id": user["_id"] if user else None,
        "guest_email": data.shipping_address.email if not user else None,
        "items": out_items,
        "shipping_address": data.shipping_address.model_dump(),
        "subtotal": subtotal,
        "shipping_fee": shipping_fee,
        "discount": discount,
        "tax": 0.0,
        "total": total,
        "coupon_code": data.coupon_code.upper() if data.coupon_code else None,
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
    # Decrement stock atomically per variant, remembering successful decrements so we can roll back on any failure.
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

        res = await db.orders.insert_one(order_doc)
        order_doc["_id"] = str(res.inserted_id)
        return order_doc
    except Exception:
        # Restore stock for any successful decrements so we don't orphan inventory
        for d in decremented:
            try:
                await db.products.update_one(
                    {"_id": d["pid"], "variants.id": d["vid"]},
                    {"$inc": {"variants.$.stock": d["qty"]}},
                )
            except Exception:
                pass
        raise


@api.get("/orders/{order_number}")
async def get_order(order_number: str, email: Optional[str] = None, user: Optional[dict] = Depends(get_current_user_optional)):
    """Order lookup with basic object-level access control.

    - Authenticated owner (matching user_id) OR admin: always allowed.
    - Anyone else: must supply the correct order email as `?email=...`.
    Returns 404 for any mismatch to avoid enumeration.
    """
    doc = await db.orders.find_one({"order_number": order_number})
    if not doc:
        raise HTTPException(404, "Order not found")
    if user and (user.get("role") == "admin" or str(doc.get("user_id") or "") == user["_id"]):
        return _clean(doc)
    order_email = (doc.get("guest_email") or (doc.get("shipping_address") or {}).get("email") or "").lower()
    if not email or email.lower() != order_email:
        raise HTTPException(404, "Order not found")
    return _clean(doc)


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


# ---------- register routers ----------
api.include_router(admin_router)
app.include_router(api)


@app.on_event("startup")
async def on_startup():
    await create_indexes(db)
    await seed_admin(db)
    await seed_content(db)
    logger.info("Honique Farms API startup complete")


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
