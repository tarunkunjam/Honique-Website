"""Admin CRUD routes for Honique Farms. All require admin role.

Includes admin_audit trail: every create/update/delete/status change/archive
writes an entry into the `admin_audit` collection with a compact diff.
"""
from datetime import datetime, timezone
from typing import Optional, List, Any, Dict
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Body, Request
from pymongo.errors import DuplicateKeyError

from auth import require_admin

admin_router = APIRouter(prefix="/admin", dependencies=[Depends(require_admin)])


def _now():
    return datetime.now(timezone.utc).isoformat()


def _clean(doc):
    if not doc:
        return doc
    doc["_id"] = str(doc["_id"])
    return doc


def _get_db():
    from server import db
    return db


COLLECTIONS = {
    "products": "products",
    "categories": "categories",
    "articles": "articles",
    "flora": "flora",
    "bees": "bee_species",
    "myths": "myths_facts",
    "batches": "batches",
    "field-stories": "field_stories",
    "coupons": "coupons",
    "settings": "site_settings",
    "lab-reports": "lab_reports",
    "certifications": "certifications",
    "reviews": "reviews",
}


async def _audit(request: Request, action: str, entity_type: str,
                 entity_id: Optional[str] = None,
                 before: Optional[dict] = None, after: Optional[dict] = None,
                 summary: Optional[str] = None):
    from server import db
    actor = getattr(request.state, "user", None) or {}
    changes = None
    if before or after:
        changes = {}
        if before and after:
            keys = set(before.keys()) | set(after.keys())
            for k in keys:
                if k in ("updated_at", "created_at", "_id"):
                    continue
                if before.get(k) != after.get(k):
                    changes[k] = {"from": before.get(k), "to": after.get(k)}
            if not changes:
                changes = None
    await db.admin_audit.insert_one({
        "actor_id": actor.get("_id") if isinstance(actor, dict) else None,
        "actor_email": actor.get("email") if isinstance(actor, dict) else None,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "summary": summary,
        "changes": changes,
        "created_at": _now(),
    })


async def _admin_user_middleware(request: Request):
    """Populate request.state.user from the admin-required user for audit stamping."""
    from auth import get_current_user_optional
    request.state.user = await get_current_user_optional(request)
    return request.state.user


# Attach as an inner dependency without conflicting with the outer require_admin.
@admin_router.get("/collections/{name}")
async def admin_list(name: str, request: Request, limit: int = 500, skip: int = 0,
                     include_archived: bool = False, is_demo: Optional[bool] = None):
    await _admin_user_middleware(request)
    if name not in COLLECTIONS:
        raise HTTPException(404, "Unknown collection")
    db = _get_db()
    q: Dict[str, Any] = {}
    if not include_archived:
        q["status"] = {"$ne": "archived"}
    if is_demo is not None:
        q["is_demo"] = is_demo
    docs = await db[COLLECTIONS[name]].find(q).skip(skip).limit(limit).to_list(limit)
    return [_clean(d) for d in docs]


@admin_router.get("/collections/{name}/{doc_id}")
async def admin_get(name: str, doc_id: str, request: Request):
    await _admin_user_middleware(request)
    if name not in COLLECTIONS:
        raise HTTPException(404, "Unknown collection")
    db = _get_db()
    try:
        oid = ObjectId(doc_id)
    except Exception:
        raise HTTPException(400, "Invalid id")
    doc = await db[COLLECTIONS[name]].find_one({"_id": oid})
    if not doc:
        raise HTTPException(404, "Not found")
    return _clean(doc)


@admin_router.post("/collections/{name}")
async def admin_create(name: str, request: Request, payload: Dict[str, Any] = Body(...)):
    await _admin_user_middleware(request)
    if name not in COLLECTIONS:
        raise HTTPException(404, "Unknown collection")
    db = _get_db()
    payload.pop("_id", None)
    payload.pop("id", None)
    payload["created_at"] = _now()
    payload["updated_at"] = _now()
    payload.setdefault("is_demo", False)
    try:
        res = await db[COLLECTIONS[name]].insert_one(payload)
    except DuplicateKeyError as e:
        idx = e.details.get("keyPattern", {}) if hasattr(e, "details") and e.details else {}
        field = next(iter(idx.keys()), "field")
        raise HTTPException(409, f"Duplicate value for '{field}'")
    except Exception:
        raise HTTPException(400, "Could not create record")
    doc = await db[COLLECTIONS[name]].find_one({"_id": res.inserted_id})
    await _audit(request, "create", name, entity_id=str(res.inserted_id), after=dict(doc),
                 summary=f"Created {name} record")
    return _clean(doc)


@admin_router.put("/collections/{name}/{doc_id}")
async def admin_update(name: str, doc_id: str, request: Request, payload: Dict[str, Any] = Body(...)):
    await _admin_user_middleware(request)
    if name not in COLLECTIONS:
        raise HTTPException(404, "Unknown collection")
    db = _get_db()
    try:
        oid = ObjectId(doc_id)
    except Exception:
        raise HTTPException(400, "Invalid id")
    before = await db[COLLECTIONS[name]].find_one({"_id": oid})
    if not before:
        raise HTTPException(404, "Not found")
    payload.pop("_id", None)
    payload.pop("id", None)
    payload["updated_at"] = _now()
    await db[COLLECTIONS[name]].update_one({"_id": oid}, {"$set": payload})
    doc = await db[COLLECTIONS[name]].find_one({"_id": oid})
    await _audit(request, "update", name, entity_id=doc_id,
                 before=dict(before), after=dict(doc), summary=f"Updated {name} record")
    return _clean(doc)


@admin_router.post("/collections/{name}/{doc_id}/archive")
async def admin_archive(name: str, doc_id: str, request: Request):
    """Soft-delete: set status='archived' and archived_at."""
    await _admin_user_middleware(request)
    if name not in COLLECTIONS:
        raise HTTPException(404, "Unknown collection")
    db = _get_db()
    try:
        oid = ObjectId(doc_id)
    except Exception:
        raise HTTPException(400, "Invalid id")
    before = await db[COLLECTIONS[name]].find_one({"_id": oid})
    if not before:
        raise HTTPException(404, "Not found")
    now = _now()
    await db[COLLECTIONS[name]].update_one({"_id": oid},
                                            {"$set": {"status": "archived", "archived_at": now, "updated_at": now}})
    doc = await db[COLLECTIONS[name]].find_one({"_id": oid})
    await _audit(request, "archive", name, entity_id=doc_id, before=dict(before), after=dict(doc),
                 summary=f"Archived {name} record")
    return _clean(doc)


@admin_router.delete("/collections/{name}/{doc_id}")
async def admin_delete(name: str, doc_id: str, request: Request):
    """Hard-delete. Use `POST /admin/collections/{name}/{doc_id}/archive` for soft delete."""
    await _admin_user_middleware(request)
    if name not in COLLECTIONS:
        raise HTTPException(404, "Unknown collection")
    db = _get_db()
    try:
        oid = ObjectId(doc_id)
    except Exception:
        raise HTTPException(400, "Invalid id")
    before = await db[COLLECTIONS[name]].find_one({"_id": oid})
    res = await db[COLLECTIONS[name]].delete_one({"_id": oid})
    if before:
        await _audit(request, "delete", name, entity_id=doc_id, before=dict(before),
                     summary=f"Deleted {name} record")
    return {"deleted": res.deleted_count}


# ---------- Orders ----------
@admin_router.get("/orders")
async def admin_orders(request: Request):
    await _admin_user_middleware(request)
    db = _get_db()
    docs = await db.orders.find({}).sort("created_at", -1).limit(500).to_list(500)
    return [_clean(d) for d in docs]


@admin_router.put("/orders/{order_id}/status")
async def admin_update_order_status(order_id: str, request: Request, payload: Dict[str, Any] = Body(...)):
    await _admin_user_middleware(request)
    db = _get_db()
    try:
        oid = ObjectId(order_id)
    except Exception:
        raise HTTPException(400, "Invalid id")
    before = await db.orders.find_one({"_id": oid})
    if not before:
        raise HTTPException(404, "Not found")
    status = payload.get("status")
    payment_status = payload.get("payment_status")
    note = payload.get("note")
    update: Dict[str, Any] = {"updated_at": _now()}
    if status:
        update["status"] = status
    if payment_status:
        update["payment_status"] = payment_status
    event = {"status": status or payment_status or "note", "at": _now(), "note": note}
    await db.orders.update_one({"_id": oid}, {"$set": update, "$push": {"status_history": event}})
    doc = await db.orders.find_one({"_id": oid})
    await _audit(request, "status_change", "orders", entity_id=order_id,
                 before={"status": before.get("status"), "payment_status": before.get("payment_status")},
                 after={"status": doc.get("status"), "payment_status": doc.get("payment_status")},
                 summary=f"Order {doc.get('order_number')} → {doc.get('status')}")
    return _clean(doc)


# ---------- Audit ----------
@admin_router.get("/audit")
async def admin_audit_list(request: Request, limit: int = 200, entity_type: Optional[str] = None):
    await _admin_user_middleware(request)
    db = _get_db()
    q: Dict[str, Any] = {}
    if entity_type:
        q["entity_type"] = entity_type
    docs = await db.admin_audit.find(q).sort("created_at", -1).limit(limit).to_list(limit)
    return [_clean(d) for d in docs]


# ---------- Dashboard ----------
@admin_router.get("/dashboard")
async def admin_dashboard(request: Request):
    await _admin_user_middleware(request)
    db = _get_db()
    total_orders = await db.orders.count_documents({})
    pending_orders = await db.orders.count_documents({"status": {"$in": ["created", "confirmed", "processing", "packed"]}})
    total_customers = await db.users.count_documents({"role": "customer"})
    total_products = await db.products.count_documents({})
    total_articles = await db.articles.count_documents({})
    demo_products = await db.products.count_documents({"is_demo": True})

    pipeline = [
        {"$match": {"payment_status": {"$in": ["payment_verified"]}}},
        {"$group": {"_id": None, "revenue": {"$sum": "$total"}}},
    ]
    rev_agg = await db.orders.aggregate(pipeline).to_list(1)
    revenue = rev_agg[0]["revenue"] if rev_agg else 0

    prods = await db.products.find({}).to_list(500)
    low_stock = []
    for p in prods:
        for v in p.get("variants", []):
            if v.get("stock", 0) <= v.get("low_stock_threshold", 5):
                low_stock.append({"product": p.get("name"), "slug": p.get("slug"),
                                  "variant": v.get("label"), "stock": v.get("stock", 0)})

    recent = await db.orders.find({}).sort("created_at", -1).limit(5).to_list(5)
    return {
        "total_orders": total_orders,
        "pending_orders": pending_orders,
        "total_customers": total_customers,
        "total_products": total_products,
        "total_articles": total_articles,
        "demo_products": demo_products,
        "revenue_verified": revenue,
        "low_stock": low_stock[:20],
        "recent_orders": [_clean(o) for o in recent],
    }
