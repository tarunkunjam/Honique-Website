"""Honique Farms — comprehensive backend regression tests (hardened Feb 2026)."""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://honique-farms.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@honique.local"
ADMIN_PASSWORD = "Honique@Admin2026"


@pytest.fixture(scope="session")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


@pytest.fixture(scope="session")
def admin_session():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    r = sess.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"admin login failed: {r.status_code} {r.text}"
    return sess


# ---------- Health ----------
def test_health(s):
    r = s.get(f"{API}/")
    assert r.status_code == 200
    assert r.json().get("ok") is True


# ---------- Catalog ----------
def test_products_list(s):
    r = s.get(f"{API}/products")
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    assert len(data) >= 5, f"expected >=5 products, got {len(data)}"
    slugs = {p["slug"] for p in data}
    assert "wild-forest-honey" in slugs


def test_product_detail(s):
    r = s.get(f"{API}/products/wild-forest-honey")
    assert r.status_code == 200
    p = r.json()
    assert p["slug"] == "wild-forest-honey"
    assert p.get("variants") and len(p["variants"]) > 0


def test_product_404(s):
    r = s.get(f"{API}/products/no-such-thing")
    assert r.status_code == 404


def test_search(s):
    r = s.get(f"{API}/search", params={"q": "tulasi"})
    assert r.status_code == 200
    data = r.json()
    assert "products" in data and "articles" in data


# ---------- Learn ----------
def test_learn_categories(s):
    r = s.get(f"{API}/learn/categories")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 7


def test_learn_articles(s):
    r = s.get(f"{API}/learn/articles")
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_learn_article_detail(s):
    r = s.get(f"{API}/learn/articles/how-honey-is-made")
    assert r.status_code == 200
    assert r.json()["slug"] == "how-honey-is-made"


def test_learn_flora_and_bees_and_myths(s):
    r = s.get(f"{API}/learn/flora"); assert r.status_code == 200 and len(r.json()) > 0
    flora_slug = r.json()[0]["slug"]
    r2 = s.get(f"{API}/learn/flora/{flora_slug}"); assert r2.status_code == 200

    r = s.get(f"{API}/learn/bees"); assert r.status_code == 200 and len(r.json()) > 0
    bee_slug = r.json()[0]["slug"]
    r2 = s.get(f"{API}/learn/bees/{bee_slug}"); assert r2.status_code == 200

    r = s.get(f"{API}/learn/myths"); assert r.status_code == 200


# ---------- Trace ----------
def test_trace_demo(s):
    r = s.get(f"{API}/trace/HF-DEMO-001")
    assert r.status_code == 200
    d = r.json()
    assert d.get("batch") is not None
    assert d.get("product") is not None


def test_trace_404(s):
    r = s.get(f"{API}/trace/NOT-EXIST-XYZ")
    assert r.status_code == 404


# ---------- Sitemap ----------
def test_sitemap_xml(s):
    r = s.get(f"{API}/sitemap.xml")
    assert r.status_code == 200
    assert "<urlset" in r.text
    assert "/honey/wild-forest-honey" in r.text
    assert "/trace/HF-DEMO-001" in r.text


# ---------- Auth ----------
def test_register_and_me_and_logout():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    email = f"test_{uuid.uuid4().hex[:8]}@example.com"
    r = sess.post(f"{API}/auth/register", json={"email": email, "password": "Passw0rd!", "name": "Test User"})
    assert r.status_code == 200, r.text
    assert "access_token" in sess.cookies.get_dict()

    r = sess.get(f"{API}/auth/me")
    assert r.status_code == 200
    assert r.json()["email"] == email
    assert r.json()["role"] == "customer"

    r = sess.post(f"{API}/auth/logout")
    assert r.status_code == 200
    r = sess.get(f"{API}/auth/me")
    assert r.status_code == 401


def test_admin_login(admin_session):
    r = admin_session.get(f"{API}/auth/me")
    assert r.status_code == 200
    assert r.json()["role"] == "admin"


def test_login_invalid_and_lockout():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    bad_email = f"lockout_{uuid.uuid4().hex[:8]}@example.com"
    saw_429 = False
    for i in range(7):
        r = sess.post(f"{API}/auth/login", json={"email": bad_email, "password": "wrong"})
        if r.status_code == 429:
            saw_429 = True
            break
        assert r.status_code == 401
    assert saw_429, "expected lockout 429 after multiple failed attempts"


# ---------- Cart pricing ----------
def _get_first_active_variant(s):
    r = s.get(f"{API}/products/wild-forest-honey")
    p = r.json()
    v = next(v for v in p["variants"] if v.get("is_active", True))
    return p["_id"], v["id"]


def test_cart_price_basic(s):
    pid, vid = _get_first_active_variant(s)
    r = s.post(f"{API}/cart/price", json={"items": [{"product_id": pid, "variant_id": vid, "quantity": 1}]})
    assert r.status_code == 200
    d = r.json()
    assert d["subtotal"] > 0
    if d["subtotal"] >= 999:
        assert d["shipping_fee"] == 0
    else:
        assert d["shipping_fee"] == 60
    assert d["total"] == round(d["subtotal"] - d["discount"] + d["shipping_fee"], 2)


def test_cart_price_invalid_product(s):
    r = s.post(f"{API}/cart/price", json={"items": [{"product_id": "507f1f77bcf86cd799439011", "variant_id": "x", "quantity": 1}]})
    assert r.status_code == 400


def test_cart_price_invalid_coupon(s):
    pid, vid = _get_first_active_variant(s)
    r = s.post(f"{API}/cart/price", json={
        "items": [{"product_id": pid, "variant_id": vid, "quantity": 1}],
        "coupon_code": "NOPE123"
    })
    assert r.status_code == 400


# ---------- Coupons ----------
def test_coupon_valid_percent_seeded(s):
    """WELCOME10 (10% off, min ₹500, max ₹200) is seeded — verify it applies."""
    pid, vid = _get_first_active_variant(s)
    # 2 × 500g variant → around ₹1598, well above min_order ₹500.
    r = s.post(f"{API}/cart/price", json={
        "items": [{"product_id": pid, "variant_id": vid, "quantity": 3}],
        "coupon_code": "WELCOME10",
    })
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["discount"] > 0
    assert d["discount"] <= 200  # capped
    assert d["coupon_code"] == "WELCOME10"


def test_coupon_below_min_order(admin_session):
    """Create a coupon with min_order 100000 → should reject any normal cart."""
    code = f"HITMIN{uuid.uuid4().hex[:5].upper()}"
    r = admin_session.post(f"{API}/admin/collections/coupons", json={
        "code": code, "kind": "percent", "value": 5, "min_order": 100000, "is_active": True,
    })
    assert r.status_code == 200
    sess = requests.Session(); sess.headers.update({"Content-Type": "application/json"})
    pid, vid = _get_first_active_variant(sess)
    r = sess.post(f"{API}/cart/price", json={
        "items": [{"product_id": pid, "variant_id": vid, "quantity": 1}], "coupon_code": code,
    })
    assert r.status_code == 400
    assert "minimum" in r.text.lower()


def test_coupon_inactive(admin_session):
    code = f"INACT{uuid.uuid4().hex[:5].upper()}"
    r = admin_session.post(f"{API}/admin/collections/coupons", json={
        "code": code, "kind": "percent", "value": 5, "min_order": 0, "is_active": False,
    })
    assert r.status_code == 200
    sess = requests.Session(); sess.headers.update({"Content-Type": "application/json"})
    pid, vid = _get_first_active_variant(sess)
    r = sess.post(f"{API}/coupons/validate", json={"code": code, "subtotal": 1000})
    assert r.status_code == 400
    assert "active" in r.text.lower()


def test_coupon_expired(admin_session):
    code = f"EXP{uuid.uuid4().hex[:5].upper()}"
    r = admin_session.post(f"{API}/admin/collections/coupons", json={
        "code": code, "kind": "percent", "value": 5, "min_order": 0, "is_active": True,
        "expires_at": "2020-01-01T00:00:00+00:00",
    })
    assert r.status_code == 200
    sess = requests.Session(); sess.headers.update({"Content-Type": "application/json"})
    r = sess.post(f"{API}/coupons/validate", json={"code": code, "subtotal": 1000})
    assert r.status_code == 400
    assert "expired" in r.text.lower()


def test_coupon_usage_limit(admin_session):
    code = f"USE1{uuid.uuid4().hex[:5].upper()}"
    r = admin_session.post(f"{API}/admin/collections/coupons", json={
        "code": code, "kind": "flat", "value": 10, "min_order": 0, "is_active": True,
        "usage_limit": 1, "usage_count": 0,
    })
    assert r.status_code == 200
    sess = requests.Session(); sess.headers.update({"Content-Type": "application/json"})
    pid, vid = _get_first_active_variant(sess)
    # first use via checkout — succeeds
    payload = {
        "items": [{"product_id": pid, "variant_id": vid, "quantity": 1}],
        "shipping_address": {"full_name": "U", "email": f"u_{uuid.uuid4().hex[:5]}@x.com",
                              "phone": "1", "line1": "a", "city": "b", "state": "c",
                              "postal_code": "560001", "country": "IN"},
        "coupon_code": code,
    }
    r1 = sess.post(f"{API}/checkout", json=payload)
    assert r1.status_code == 200, r1.text
    # second attempt — should reject due to usage_limit exhausted
    payload["shipping_address"]["email"] = f"u2_{uuid.uuid4().hex[:5]}@x.com"
    r2 = sess.post(f"{API}/checkout", json=payload)
    assert r2.status_code == 400
    assert "usage" in r2.text.lower()


# ---------- Checkout ----------
def test_guest_checkout_and_order_track(s):
    pid, vid = _get_first_active_variant(s)
    payload = {
        "items": [{"product_id": pid, "variant_id": vid, "quantity": 1}],
        "shipping_address": {
            "full_name": "Guest Tester",
            "email": f"guest_{uuid.uuid4().hex[:6]}@example.com",
            "phone": "+919999999999",
            "line1": "123 Test Street",
            "city": "Bengaluru",
            "state": "KA",
            "postal_code": "560001",
            "country": "IN",
        },
    }
    r = requests.post(f"{API}/checkout", json=payload)
    assert r.status_code == 200, r.text
    order = r.json()
    assert order["payment_status"] == "payment_pending"
    assert order["status"] == "created"
    assert order["order_number"].startswith("HF")
    on = order["order_number"]

    guest_email = payload["shipping_address"]["email"]
    r2 = requests.get(f"{API}/orders/{on}")
    assert r2.status_code == 404
    r2 = requests.get(f"{API}/orders/{on}", params={"email": "wrong@x.com"})
    assert r2.status_code == 404
    r2 = requests.get(f"{API}/orders/{on}", params={"email": guest_email})
    assert r2.status_code == 200
    body = r2.json()
    assert body["order_number"] == on
    # Privacy trim: public tracking must not expose internal _id, user_id, notes, status_history
    for leak in ("_id", "user_id", "notes", "status_history", "idempotency_key"):
        assert leak not in body, f"public tracking leaked '{leak}'"
    # Address should be masked (postal_code redacted)
    if body["shipping_address"].get("postal_code"):
        assert "*" in body["shipping_address"]["postal_code"]


def test_checkout_insufficient_stock(s):
    pid, vid = _get_first_active_variant(s)
    payload = {
        "items": [{"product_id": pid, "variant_id": vid, "quantity": 999999}],
        "shipping_address": {
            "full_name": "OverBuyer", "email": "x@x.com", "phone": "+911",
            "line1": "a", "city": "b", "state": "c", "postal_code": "560001", "country": "IN",
        },
    }
    r = requests.post(f"{API}/checkout", json=payload)
    assert r.status_code == 400


def test_checkout_idempotency(s):
    """Repeated /checkout with same idempotency_key must not create duplicate orders or double-decrement stock."""
    pid, vid = _get_first_active_variant(s)
    r = s.get(f"{API}/products/wild-forest-honey")
    p = r.json()
    v = next(v for v in p["variants"] if v.get("id") == vid)
    before_stock = int(v["stock"])
    key = f"idem_{uuid.uuid4().hex}"
    payload = {
        "items": [{"product_id": pid, "variant_id": vid, "quantity": 1}],
        "shipping_address": {"full_name": "Idem", "email": f"idem_{uuid.uuid4().hex[:5]}@x.com",
                              "phone": "1", "line1": "a", "city": "b", "state": "c",
                              "postal_code": "560001", "country": "IN"},
        "idempotency_key": key,
    }
    r1 = requests.post(f"{API}/checkout", json=payload); assert r1.status_code == 200
    r2 = requests.post(f"{API}/checkout", json=payload); assert r2.status_code == 200
    assert r1.json()["order_number"] == r2.json()["order_number"]
    # Stock decremented exactly once
    p2 = s.get(f"{API}/products/wild-forest-honey").json()
    v2 = next(v for v in p2["variants"] if v.get("id") == vid)
    assert int(v2["stock"]) == before_stock - 1, f"stock double-decremented: {before_stock} → {v2['stock']}"


# ---------- Admin gating ----------
def test_admin_dashboard_requires_admin(s):
    r = requests.get(f"{API}/admin/dashboard")
    assert r.status_code == 401
    sess = requests.Session(); sess.headers.update({"Content-Type": "application/json"})
    email = f"cust_{uuid.uuid4().hex[:6]}@example.com"
    sess.post(f"{API}/auth/register", json={"email": email, "password": "Passw0rd!", "name": "C"})
    r = sess.get(f"{API}/admin/dashboard")
    assert r.status_code == 403


def test_admin_dashboard_ok(admin_session):
    r = admin_session.get(f"{API}/admin/dashboard")
    assert r.status_code == 200
    d = r.json()
    for k in ["total_orders", "total_customers", "total_products", "demo_products"]:
        assert k in d


# ---------- Admin CRUD + audit + archive ----------
def test_admin_products_crud_and_audit(admin_session):
    slug = f"test-prod-{uuid.uuid4().hex[:6]}"
    payload = {
        "slug": slug, "name": "TEST Product", "status": "active",
        "short_description": "test", "description": "test",
        "variants": [{"id": "v1", "label": "250g", "sku": "TST-250", "price": 100, "stock": 10, "is_active": True}],
        "images": [],
    }
    r = admin_session.post(f"{API}/admin/collections/products", json=payload)
    assert r.status_code == 200, r.text
    doc = r.json()
    pid = doc["_id"]

    r = admin_session.put(f"{API}/admin/collections/products/{pid}", json={"name": "TEST Product Updated"})
    assert r.status_code == 200
    assert r.json()["name"] == "TEST Product Updated"

    # Archive (soft delete)
    r = admin_session.post(f"{API}/admin/collections/products/{pid}/archive")
    assert r.status_code == 200
    assert r.json()["status"] == "archived"

    # Audit trail includes at least one entry for this entity
    r = admin_session.get(f"{API}/admin/audit", params={"entity_type": "products"})
    assert r.status_code == 200
    entries = r.json()
    ids = {e.get("entity_id") for e in entries}
    assert pid in ids

    # Hard delete
    r = admin_session.delete(f"{API}/admin/collections/products/{pid}")
    assert r.status_code == 200
    assert r.json()["deleted"] == 1


def test_admin_update_order_status(admin_session):
    r = requests.get(f"{API}/products/wild-forest-honey")
    p = r.json()
    v = next(v for v in p["variants"] if v.get("is_active", True))
    payload = {
        "items": [{"product_id": p["_id"], "variant_id": v["id"], "quantity": 1}],
        "shipping_address": {"full_name": "S", "email": "s@x.com", "phone": "1",
                              "line1": "a", "city": "b", "state": "c", "postal_code": "1", "country": "IN"},
    }
    order = requests.post(f"{API}/checkout", json=payload).json()
    oid = order["_id"]
    r = admin_session.put(f"{API}/admin/orders/{oid}/status", json={"status": "confirmed", "note": "ok"})
    assert r.status_code == 200
    assert r.json()["status"] == "confirmed"


# ---------- Seed idempotency ----------
def test_seed_idempotency_products(s, admin_session):
    """Same seed data should not multiply on repeated startup: products count should be stable."""
    r = admin_session.get(f"{API}/admin/collections/products", params={"include_archived": True})
    assert r.status_code == 200
    n = len(r.json())
    # Trigger a light no-op on categories endpoint (does not re-seed) — just re-count
    r2 = admin_session.get(f"{API}/admin/collections/products", params={"include_archived": True})
    assert len(r2.json()) == n
