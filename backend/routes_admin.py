"""Admin CRUD routes for Honique Farms. All require admin role."""
from datetime import datetime, timezone
from typing import Optional, List, Any, Dict
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Body
from pymongo.errors import DuplicateKeyError
from pydantic import BaseModel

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
}


class GenericDoc(BaseModel):
    class Config:
        extra = "allow"


@admin_router.get("/collections/{name}")
async def admin_list(name: str, limit: int = 500, skip: int = 0):
    if name not in COLLECTIONS:
        raise HTTPException(404, "Unknown collection")
    db = _get_db()
    docs = await db[COLLECTIONS[name]].find({}).skip(skip).limit(limit).to_list(limit)
    return [_clean(d) for d in docs]


@admin_router.get("/collections/{name}/{doc_id}")
async def admin_get(name: str, doc_id: str):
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
async def admin_create(name: str, payload: Dict[str, Any] = Body(...)):
    if name not in COLLECTIONS:
        raise HTTPException(404, "Unknown collection")
    db = _get_db()
    payload.pop("_id", None)
    payload.pop("id", None)
    payload["created_at"] = _now()
    payload["updated_at"] = _now()
    try:
        res = await db[COLLECTIONS[name]].insert_one(payload)
    except DuplicateKeyError as e:
        # Extract offending field from index name, don't leak Mongo internals
        idx = e.details.get("keyPattern", {}) if hasattr(e, "details") and e.details else {}
        field = next(iter(idx.keys()), "field")
        raise HTTPException(409, f"Duplicate value for '{field}'")
    except Exception:
        raise HTTPException(400, "Could not create record")
    doc = await db[COLLECTIONS[name]].find_one({"_id": res.inserted_id})
    return _clean(doc)


@admin_router.put("/collections/{name}/{doc_id}")
async def admin_update(name: str, doc_id: str, payload: Dict[str, Any] = Body(...)):
    if name not in COLLECTIONS:
        raise HTTPException(404, "Unknown collection")
    db = _get_db()
    try:
        oid = ObjectId(doc_id)
    except Exception:
        raise HTTPException(400, "Invalid id")
    payload.pop("_id", None)
    payload.pop("id", None)
    payload["updated_at"] = _now()
    await db[COLLECTIONS[name]].update_one({"_id": oid}, {"$set": payload})
    doc = await db[COLLECTIONS[name]].find_one({"_id": oid})
    if not doc:
        raise HTTPException(404, "Not found")
    return _clean(doc)


@admin_router.delete("/collections/{name}/{doc_id}")
async def admin_delete(name: str, doc_id: str):
    if name not in COLLECTIONS:
        raise HTTPException(404, "Unknown collection")
    db = _get_db()
    try:
        oid = ObjectId(doc_id)
    except Exception:
        raise HTTPException(400, "Invalid id")
    res = await db[COLLECTIONS[name]].delete_one({"_id": oid})
    return {"deleted": res.deleted_count}


@admin_router.get("/orders")
async def admin_orders():
    db = _get_db()
    docs = await db.orders.find({}).sort("created_at", -1).limit(500).to_list(500)
    return [_clean(d) for d in docs]


@admin_router.put("/orders/{order_id}/status")
async def admin_update_order_status(order_id: str, payload: Dict[str, Any] = Body(...)):
    db = _get_db()
    try:
        oid = ObjectId(order_id)
    except Exception:
        raise HTTPException(400, "Invalid id")
    status = payload.get("status")
    payment_status = payload.get("payment_status")
    note = payload.get("note")
    update: Dict[str, Any] = {"updated_at": _now()}
    if status:
        update["status"] = status
    if payment_status:
        update["payment_status"] = payment_status
    event = {"status": status or payment_status or "note", "at": _now(), "note": note}
    await db.orders.update_one(
        {"_id": oid},
        {"$set": update, "$push": {"status_history": event}},
    )
    doc = await db.orders.find_one({"_id": oid})
    if not doc:
        raise HTTPException(404, "Not found")
    return _clean(doc)


@admin_router.get("/dashboard")
async def admin_dashboard():
    db = _get_db()
    total_orders = await db.orders.count_documents({})
    pending_orders = await db.orders.count_documents({"status": {"$in": ["created", "confirmed", "processing", "packed"]}})
    total_customers = await db.users.count_documents({"role": "customer"})
    total_products = await db.products.count_documents({})
    total_articles = await db.articles.count_documents({})

    # revenue - sum totals of paid orders
    pipeline = [
        {"$match": {"payment_status": {"$in": ["payment_verified"]}}},
        {"$group": {"_id": None, "revenue": {"$sum": "$total"}}},
    ]
    rev_agg = await db.orders.aggregate(pipeline).to_list(1)
    revenue = rev_agg[0]["revenue"] if rev_agg else 0

    # low stock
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
        "revenue_verified": revenue,
        "low_stock": low_stock[:20],
        "recent_orders": [_clean(o) for o in recent],
    }
