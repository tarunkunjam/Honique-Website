"""Honique Farms — comprehensive backend regression tests."""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://honey-shop-31.preview.emergentagent.com").rstrip("/")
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
    # attempt 5 failures then expect 429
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
    # shipping: free if >=999 else 60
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


# ---------- Checkout (guest) ----------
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
    # No email → 404 (privacy)
    r2 = requests.get(f"{API}/orders/{on}")
    assert r2.status_code == 404
    # Wrong email → 404
    r2 = requests.get(f"{API}/orders/{on}", params={"email": "wrong@x.com"})
    assert r2.status_code == 404
    # Correct email → 200
    r2 = requests.get(f"{API}/orders/{on}", params={"email": guest_email})
    assert r2.status_code == 200
    assert r2.json()["order_number"] == on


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


# ---------- Admin gating ----------
def test_admin_dashboard_requires_admin(s):
    # guest
    r = requests.get(f"{API}/admin/dashboard")
    assert r.status_code == 401

    # customer
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    email = f"cust_{uuid.uuid4().hex[:6]}@example.com"
    sess.post(f"{API}/auth/register", json={"email": email, "password": "Passw0rd!", "name": "C"})
    r = sess.get(f"{API}/admin/dashboard")
    assert r.status_code == 403


def test_admin_dashboard_ok(admin_session):
    r = admin_session.get(f"{API}/admin/dashboard")
    assert r.status_code == 200
    d = r.json()
    for k in ["total_orders", "total_customers", "total_products"]:
        assert k in d


# ---------- Admin CRUD ----------
def test_admin_products_crud(admin_session):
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

    r = admin_session.delete(f"{API}/admin/collections/products/{pid}")
    assert r.status_code == 200
    assert r.json()["deleted"] == 1


def test_admin_update_order_status(admin_session):
    # create an order first via guest checkout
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
