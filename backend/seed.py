"""Seed demo content for Honique Farms.

All records inserted here are demo/placeholder content and are flagged
`is_demo: True` so they cannot be mistaken for verified Honique Farms
information. Existing seeded rows without the flag are backfilled on startup
so the CMS/admin can filter them reliably.

Seeding is idempotent: repeated startup does NOT create duplicates.
Skipped entirely when `SKIP_SEED=1` (recommended for production).
"""
import os
from datetime import datetime, timezone, timedelta
from bson import ObjectId

from auth import hash_password, verify_password

DEMO_PRODUCT_IMG = "https://images.unsplash.com/photo-1645696675546-9c967235ad7b?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"
DEMO_HONEYCOMB = "https://images.unsplash.com/photo-1573697610008-4c72b4e9508f?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"
DEMO_APIARY = "https://images.unsplash.com/photo-1783089421912-325977d28a9f?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"
DEMO_FOREST = "https://images.unsplash.com/photo-1777377372424-279010baea36?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"
DEMO_BEE_MACRO = "https://images.pexels.com/photos/31853362/pexels-photo-31853362.jpeg?auto=compress&cs=tinysrgb&dpr=2&w=1200"
DEMO_BEE_FLOWER = "https://images.pexels.com/photos/29562511/pexels-photo-29562511.jpeg?auto=compress&cs=tinysrgb&dpr=2&w=1200"


def _now():
    return datetime.now(timezone.utc).isoformat()


async def seed_admin(db):
    email = os.environ.get("ADMIN_EMAIL", "admin@honique.local").lower()
    password = os.environ.get("ADMIN_PASSWORD", "Honique@Admin2026")
    existing = await db.users.find_one({"email": email})
    if not existing:
        await db.users.insert_one({
            "email": email,
            "name": "Honique Admin",
            "role": "admin",
            "password_hash": hash_password(password),
            "created_at": _now(),
            "updated_at": _now(),
        })
        return
    if not verify_password(password, existing.get("password_hash", "")):
        await db.users.update_one(
            {"email": email},
            {"$set": {"password_hash": hash_password(password), "role": "admin", "updated_at": _now()}},
        )


async def seed_content(db):
    """Idempotent seed. Every inserted record is tagged is_demo=True."""

    # Categories
    if await db.categories.count_documents({}) == 0:
        await db.categories.insert_many([
            {"name": "Honey", "slug": "honey", "display_order": 1, "is_active": True, "is_demo": True,
             "description": "Wild forest and apiary honeys.", "image": DEMO_PRODUCT_IMG,
             "created_at": _now(), "updated_at": _now()},
            {"name": "Farm Products", "slug": "farm-products", "display_order": 2, "is_active": True, "is_demo": True,
             "description": "Future farm products.", "created_at": _now(), "updated_at": _now()},
        ])

    # Flora
    flora_seed = [
        {"common_name": "Tulasi", "scientific_name": "Ocimum tenuiflorum", "slug": "tulasi",
         "description": "[DEMO] Tulasi is a widely cultivated aromatic plant.",
         "flowering_period": "[Placeholder — update via Admin]", "geographic_occurrence": "[Placeholder]",
         "why_bees_visit": "Foragers may visit Tulasi blossoms when abundantly available.",
         "honey_characteristics_note": "Herbal, floral notes commonly reported when Tulasi predominates.",
         "images": [DEMO_BEE_FLOWER], "related_product_slugs": ["tulasi-honey"], "status": "published"},
        {"common_name": "Mahua", "scientific_name": "Madhuca longifolia", "slug": "mahua",
         "description": "[DEMO] Mahua is a large deciduous tree.", "images": [DEMO_FOREST],
         "related_product_slugs": ["mahua-honey"], "status": "published"},
        {"common_name": "Karanj", "scientific_name": "Pongamia pinnata", "slug": "karanj",
         "description": "[DEMO] Karanj is a fast-growing legume tree.", "images": [DEMO_FOREST],
         "related_product_slugs": ["karanj-honey"], "status": "published"},
        {"common_name": "Multifloral Sources", "scientific_name": None, "slug": "multifloral",
         "description": "[DEMO] Honey drawn from many blooming species simultaneously.",
         "images": [DEMO_BEE_MACRO], "related_product_slugs": ["multifloral-honey"], "status": "published"},
        {"common_name": "Wild Forest Flora", "scientific_name": None, "slug": "wild-forest",
         "description": "[DEMO] Mixed forest flowering species.", "images": [DEMO_FOREST],
         "related_product_slugs": ["wild-forest-honey"], "status": "published"},
    ]
    for f in flora_seed:
        f["is_demo"] = True
        f["created_at"] = _now(); f["updated_at"] = _now()
        await db.flora.update_one({"slug": f["slug"]}, {"$setOnInsert": f}, upsert=True)

    # Bee species
    bees_seed = [
        {"scientific_name": "Apis cerana", "common_name": "Indian Hive Bee", "slug": "apis-cerana",
         "appearance": "[DEMO] Medium-sized honeybee.", "distribution": "Widely across Asia including India.",
         "nesting_behaviour": "Nests in cavities; commonly managed in traditional and modern hives.",
         "managed_vs_wild": "Managed in hives; also occurs in the wild.",
         "images": [DEMO_BEE_MACRO], "status": "published"},
        {"scientific_name": "Apis mellifera", "common_name": "European Honey Bee", "slug": "apis-mellifera",
         "appearance": "[DEMO] Slightly larger, commonly used in commercial apiculture.",
         "distribution": "Introduced widely across India for managed apiculture.",
         "nesting_behaviour": "Managed in Langstroth-type hives.",
         "managed_vs_wild": "Primarily managed.", "images": [DEMO_BEE_FLOWER], "status": "published"},
        {"scientific_name": "Apis dorsata", "common_name": "Giant Rock Bee", "slug": "apis-dorsata",
         "appearance": "[DEMO] Large-bodied honeybee.",
         "distribution": "Native across South & Southeast Asia.",
         "nesting_behaviour": "Builds single, open-air combs on cliffs and tall trees; not managed in bee boxes.",
         "managed_vs_wild": "Wild, open-nesting only. Cannot be housed in standard hives.",
         "images": [DEMO_FOREST], "status": "published"},
        {"scientific_name": "Apis florea", "common_name": "Dwarf Honey Bee", "slug": "apis-florea",
         "appearance": "[DEMO] The smallest honeybee.",
         "distribution": "South and Southeast Asia.",
         "nesting_behaviour": "Small single open combs, typically in shrubs.",
         "managed_vs_wild": "Wild, open-nesting only.", "images": [DEMO_BEE_MACRO], "status": "published"},
    ]
    for b in bees_seed:
        b["is_demo"] = True
        b["created_at"] = _now(); b["updated_at"] = _now()
        await db.bee_species.update_one({"slug": b["slug"]}, {"$setOnInsert": b}, upsert=True)

    # Products
    products_seed = [
        {"name": "Wild Forest Honey", "slug": "wild-forest-honey", "honey_type": "wild", "source_type": "wild",
         "short_description": "Multi-flora wild honey from forest ecosystems.",
         "description": "[DEMO] Placeholder description. Update this via Admin with verified Honique Farms details.",
         "primary_floral_source_slug": "wild-forest",
         "related_flora_slugs": ["wild-forest", "multifloral"],
         "bee_species_slugs": ["apis-dorsata", "apis-cerana"],
         "aroma": "[Placeholder]", "taste_profile": "[Placeholder]", "colour": "[Placeholder]",
         "storage_instructions": "Store in a cool, dry place. Avoid direct sunlight.",
         "featured": True, "display_order": 1,
         "images": [{"url": DEMO_PRODUCT_IMG, "alt": "Wild Forest Honey jar"}]},
        {"name": "Tulasi Honey", "slug": "tulasi-honey", "honey_type": "monofloral", "source_type": "apiary",
         "short_description": "Predominantly sourced from Tulasi blossoms.",
         "description": "[DEMO] Placeholder description.",
         "primary_floral_source_slug": "tulasi",
         "related_flora_slugs": ["tulasi"],
         "bee_species_slugs": ["apis-cerana", "apis-mellifera"],
         "featured": True, "display_order": 2,
         "images": [{"url": DEMO_HONEYCOMB, "alt": "Tulasi Honey"}]},
        {"name": "Mahua Honey", "slug": "mahua-honey", "honey_type": "monofloral", "source_type": "apiary",
         "short_description": "Predominantly sourced from Mahua flowering.",
         "description": "[DEMO] Placeholder description.",
         "primary_floral_source_slug": "mahua",
         "related_flora_slugs": ["mahua"],
         "bee_species_slugs": ["apis-cerana"],
         "display_order": 3,
         "images": [{"url": DEMO_PRODUCT_IMG, "alt": "Mahua Honey"}]},
        {"name": "Karanj Honey", "slug": "karanj-honey", "honey_type": "monofloral", "source_type": "apiary",
         "short_description": "Sourced predominantly from Karanj blooms.",
         "description": "[DEMO] Placeholder description.",
         "primary_floral_source_slug": "karanj",
         "related_flora_slugs": ["karanj"],
         "bee_species_slugs": ["apis-cerana"],
         "display_order": 4,
         "images": [{"url": DEMO_HONEYCOMB, "alt": "Karanj Honey"}]},
        {"name": "Multifloral Honey", "slug": "multifloral-honey", "honey_type": "multifloral", "source_type": "apiary",
         "short_description": "Multiple flowering sources across seasons.",
         "description": "[DEMO] Placeholder description.",
         "primary_floral_source_slug": "multifloral",
         "related_flora_slugs": ["multifloral"],
         "bee_species_slugs": ["apis-mellifera", "apis-cerana"],
         "display_order": 5,
         "images": [{"url": DEMO_PRODUCT_IMG, "alt": "Multifloral Honey"}]},
    ]
    for p in products_seed:
        existing = await db.products.find_one({"slug": p["slug"]})
        if existing:
            continue
        p["category_slug"] = "honey"
        p["status"] = "active"
        p["is_demo"] = True
        p["variants"] = [
            {"id": str(ObjectId()), "sku": f"{p['slug'][:3].upper()}-250", "weight_grams": 250,
             "label": "250 g", "mrp": 549, "price": 449, "stock": 25, "low_stock_threshold": 5, "is_active": True},
            {"id": str(ObjectId()), "sku": f"{p['slug'][:3].upper()}-500", "weight_grams": 500,
             "label": "500 g", "mrp": 999, "price": 799, "stock": 15, "low_stock_threshold": 5, "is_active": True},
        ]
        p["storage_instructions"] = p.get("storage_instructions", "Store in a cool, dry place. Avoid direct sunlight.")
        p["crystallization_note"] = "Natural crystallization can occur and is not a defect."
        p["related_article_slugs"] = ["how-honey-is-made", "why-honey-crystallizes"]
        p["created_at"] = _now(); p["updated_at"] = _now()
        await db.products.insert_one(p)

    # Batches
    if await db.batches.count_documents({}) == 0:
        await db.batches.insert_one({
            "batch_code": "HF-DEMO-001",
            "product_slug": "wild-forest-honey",
            "harvest_period": "[Placeholder]",
            "general_region": "[Placeholder region]",
            "floral_source_slug": "wild-forest",
            "bee_species_slug": "apis-dorsata",
            "harvesting_approach": "[Placeholder — responsible harvesting details to be added]",
            "packed_date": "[Placeholder]",
            "characteristics": "[Placeholder taste/aroma/colour notes]",
            "lab_note": "[Placeholder — lab report to be uploaded when available]",
            "story": "[Placeholder batch story. This is demo content editable via Admin.]",
            "media": [DEMO_FOREST, DEMO_APIARY],
            "related_article_slugs": ["how-honey-is-made"],
            "is_public": True, "status": "active", "is_demo": True,
            "created_at": _now(), "updated_at": _now(),
        })

    # Articles
    articles_seed = [
        {"title": "How Honey Is Made", "slug": "how-honey-is-made", "category_slug": "honey",
         "excerpt": "From flower to hive to jar — the natural pathway of honey.",
         "body": "[DEMO] Placeholder educational article. Bees collect nectar, process it in the hive, ripen it, and cap the comb. Detailed verified content will be added via Admin.",
         "cover_image": DEMO_BEE_FLOWER, "featured": True, "display_order": 1, "status": "published"},
        {"title": "Why Honey Crystallizes", "slug": "why-honey-crystallizes", "category_slug": "honey",
         "excerpt": "Crystallization is natural and varies by floral origin and temperature.",
         "body": "[DEMO] Placeholder article on crystallization.", "cover_image": DEMO_HONEYCOMB,
         "featured": True, "display_order": 2, "status": "published"},
        {"title": "Wild vs Apiary Honey", "slug": "wild-vs-apiary-honey", "category_slug": "honey",
         "excerpt": "Origin alone does not establish quality or purity.",
         "body": "[DEMO] Placeholder article.", "cover_image": DEMO_FOREST, "display_order": 3, "status": "published"},
        {"title": "What Is Apiculture?", "slug": "what-is-apiculture", "category_slug": "apiculture",
         "excerpt": "Bees make honey. Beekeepers manage colonies.",
         "body": "[DEMO] Placeholder article.", "cover_image": DEMO_APIARY, "featured": True,
         "display_order": 1, "status": "published"},
        {"title": "Inside the Colony", "slug": "inside-the-colony", "category_slug": "bees",
         "excerpt": "Queens, workers, drones and brood — the structure of a colony.",
         "body": "[DEMO] Placeholder article.", "cover_image": DEMO_BEE_MACRO, "featured": True,
         "display_order": 1, "status": "published"},
        {"title": "The Part of Beekeeping You Don't See", "slug": "beekeeping-challenges",
         "category_slug": "challenges",
         "excerpt": "Weather, nectar dearth, pests, colony losses — the honest side of beekeeping.",
         "body": "[DEMO] Placeholder article.", "cover_image": DEMO_APIARY, "featured": True,
         "display_order": 1, "status": "published"},
        {"title": "Harvest Honey. Preserve the Colony.", "slug": "colony-first-harvesting",
         "category_slug": "sustainability",
         "excerpt": "Responsible harvesting works with the colony, not against it.",
         "body": "[DEMO] Placeholder article.", "cover_image": DEMO_FOREST, "featured": True,
         "display_order": 1, "status": "published"},
    ]
    for a in articles_seed:
        a.setdefault("author", "Honique Farms")
        a["is_demo"] = True
        a["created_at"] = _now(); a["updated_at"] = _now()
        await db.articles.update_one({"slug": a["slug"]}, {"$setOnInsert": a}, upsert=True)

    # Myths & Facts
    if await db.myths_facts.count_documents({}) == 0:
        myths = [
            ("Beekeepers make honey.", "Bees make honey. Beekeepers manage colonies and harvest suitable surplus stores.", "apiculture"),
            ("Honeycomb contains only honey.", "Comb can contain honey, pollen, eggs, larvae, pupae and brood.", "bees"),
            ("Taking any amount of honey doesn't affect bees.", "Honey is a colony's food reserve and responsible harvesting considers colony needs.", "sustainability"),
            ("Wild honey is automatically superior to apiary honey.", "Origin alone does not establish quality or purity.", "honey"),
            ("Bees are trapped inside bee boxes.", "Managed foraging bees normally leave their hive freely and return after foraging.", "apiculture"),
            ("Tulasi honey means Tulasi flavour was added.", "Floral-source honey characteristics arise from nectar collected by bees; artificial flavouring is not required.", "honey"),
            ("Pure honey never crystallizes.", "Crystallization is a natural process and varies with composition, floral origin and temperature.", "honey"),
            ("Dark honey is always purer.", "Honey colour naturally varies and colour alone cannot prove purity.", "honey"),
        ]
        docs = []
        for i, (m, f, c) in enumerate(myths):
            docs.append({"myth": m, "fact": f, "category": c, "display_order": i, "is_active": True, "status": "published", "is_demo": True,
                         "created_at": _now(), "updated_at": _now()})
        await db.myths_facts.insert_many(docs)

    # Field stories
    if await db.field_stories.count_documents({}) == 0:
        await db.field_stories.insert_one({
            "title": "A Season of Learning",
            "slug": "a-season-of-learning",
            "date": "[Placeholder]",
            "general_region": "[Placeholder]",
            "situation": "[DEMO] Placeholder field observation.",
            "action": "[DEMO] Placeholder response taken by the team.",
            "outcome": "[DEMO] Placeholder outcome.",
            "lessons": "[DEMO] Placeholder lessons learned.",
            "body": "[DEMO] Placeholder field journal entry.",
            "cover_image": DEMO_APIARY,
            "media": [DEMO_APIARY, DEMO_FOREST],
            "status": "published", "is_demo": True,
            "created_at": _now(), "updated_at": _now(),
        })

    # Site settings
    if await db.site_settings.count_documents({}) == 0:
        settings_seed = [
            ("brand_name", "Honique Farms", "Business/brand name"),
            ("brand_tagline", "Honey shaped by flowers, forests and bees.", "Homepage hero tagline"),
            ("philosophy", "Harvest Honey. Preserve the Colony.", "Sustainability line"),
            ("contact_email", "[Placeholder — update with real Honique Farms contact]", "Public contact email"),
            ("contact_phone", "[Placeholder]", "Public contact phone"),
            ("whatsapp", "[Placeholder]", "WhatsApp number for customer service"),
            ("general_location", "[Placeholder region]", "General business location"),
            ("social_instagram", "", "Instagram profile URL"),
            ("social_youtube", "", "YouTube channel URL"),
            ("customer_service_hours", "[Placeholder]", "e.g. Mon–Sat 10:00–18:00 IST"),
            ("footer_note", "Honey shaped by flowers, forests and bees.", "Footer descriptor"),
        ]
        docs = [{"key": k, "value": v, "description": d, "is_demo": True,
                 "created_at": _now(), "updated_at": _now()} for k, v, d in settings_seed]
        await db.site_settings.insert_many(docs)

    # Demo coupon (idempotent by unique index on code)
    await db.coupons.update_one(
        {"code": "WELCOME10"},
        {"$setOnInsert": {
            "code": "WELCOME10", "kind": "percent", "value": 10, "min_order": 500,
            "max_discount": 200, "is_active": True, "usage_count": 0, "is_demo": True,
            "created_at": _now(), "updated_at": _now(),
        }},
        upsert=True,
    )

    # Backfill is_demo flag on any older seeded rows that predate this field.
    for coll in ("categories", "flora", "bee_species", "products", "batches",
                 "articles", "myths_facts", "field_stories", "site_settings", "coupons"):
        await db[coll].update_many({"is_demo": {"$exists": False}}, {"$set": {"is_demo": True}})


async def create_indexes(db):
    await db.users.create_index("email", unique=True)
    await db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.login_attempts.create_index("identifier")
    await db.products.create_index("slug", unique=True)
    await db.products.create_index("status")
    await db.products.create_index("category_slug")
    await db.products.create_index("featured")
    await db.categories.create_index("slug", unique=True)
    await db.articles.create_index("slug", unique=True)
    await db.articles.create_index("status")
    await db.articles.create_index("category_slug")
    await db.flora.create_index("slug", unique=True)
    await db.bee_species.create_index("slug", unique=True)
    await db.batches.create_index("batch_code", unique=True)
    await db.batches.create_index("product_slug")
    await db.orders.create_index("order_number", unique=True)
    await db.orders.create_index("user_id")
    await db.orders.create_index("guest_email")
    # Sparse unique on idempotency_key so many orders without a key don't collide.
    await db.orders.create_index("idempotency_key", unique=True, sparse=True)
    await db.coupons.create_index("code", unique=True)
    await db.site_settings.create_index("key", unique=True)
    await db.field_stories.create_index("slug", unique=True)
    await db.admin_audit.create_index("created_at")
    await db.admin_audit.create_index("entity_type")
