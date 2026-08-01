"""Seed Honique Farms content.

Contains the REAL Honique Farms product line (Multiflora, Tulasi Flora, Wild
Forest) with the exact variant weights and prices supplied by the founder,
plus Mahua and Karanj as `coming_soon` (visible on Shop, not purchasable),
plus real site settings (contact, address, hours, brand pillars, free-
shipping threshold), founder info and an editorial-status educational
skeleton.

Idempotency rules:
- Products/articles/flora/bees/settings inserted here are upserted so the
  spec drives them on every restart. If the Admin later flips `is_demo: false`
  on a record (i.e. verifies/customizes it) the seed leaves that record alone.
- Skipped entirely when `SKIP_SEED=1` (recommended for production).
"""
import os
from datetime import datetime, timezone

from bson import ObjectId
from auth import hash_password, verify_password

# ---- Media placeholders (Admin can replace via media manager later) ----
IMG_MULTI = "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=1200&q=80"
IMG_TULASI = "https://images.unsplash.com/photo-1587049633312-d628ae50a8ae?auto=format&fit=crop&w=1200&q=80"
IMG_WILD = "https://images.unsplash.com/photo-1573697610008-4c72b4e9508f?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"
IMG_MAHUA = "https://images.unsplash.com/photo-1587049422060-15c239ee38d1?auto=format&fit=crop&w=1200&q=80"
IMG_KARANJ = "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=1200&q=80"
IMG_APIARY = "https://images.unsplash.com/photo-1783089421912-325977d28a9f?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"
IMG_FOREST = "https://images.unsplash.com/photo-1777377372424-279010baea36?crop=entropy&cs=srgb&fm=jpg&w=1200&q=85"
IMG_BEE_MACRO = "https://images.pexels.com/photos/31853362/pexels-photo-31853362.jpeg?auto=compress&cs=tinysrgb&w=1200"
IMG_BEE_FLOWER = "https://images.pexels.com/photos/29562511/pexels-photo-29562511.jpeg?auto=compress&cs=tinysrgb&w=1200"


def _now():
    return datetime.now(timezone.utc).isoformat()


async def seed_admin(db):
    email = os.environ.get("ADMIN_EMAIL", "admin@honique.local").lower()
    password = os.environ.get("ADMIN_PASSWORD", "Honique@Admin2026")
    existing = await db.users.find_one({"email": email})
    if not existing:
        await db.users.insert_one({
            "email": email, "name": "Honique Admin", "role": "admin",
            "password_hash": hash_password(password),
            "created_at": _now(), "updated_at": _now(),
        })
        return
    if not verify_password(password, existing.get("password_hash", "")):
        await db.users.update_one({"email": email},
            {"$set": {"password_hash": hash_password(password), "role": "admin", "updated_at": _now()}})


async def _upsert_seeded(db, collection, filter_q, spec):
    """Upsert a seeded record. Respects Admin edits: if an existing record has
    is_demo=false (i.e. Admin verified/customized it), we don't overwrite."""
    existing = await db[collection].find_one(filter_q)
    if existing and not existing.get("is_demo", True):
        return  # Admin has taken ownership of this record
    spec = dict(spec)
    spec["is_demo"] = True
    spec["updated_at"] = _now()
    if existing:
        await db[collection].update_one(filter_q, {"$set": spec})
    else:
        spec["created_at"] = _now()
        await db[collection].insert_one(spec)


async def seed_content(db):
    # -------------------- CATEGORIES --------------------
    for c in [
        {"slug": "honey", "name": "Honey", "display_order": 1, "is_active": True,
         "description": "Our honey collection."},
        {"slug": "farm-products", "name": "Farm Products", "display_order": 2, "is_active": False,
         "description": "Future farm products — apiculture beyond honey."},
    ]:
        await _upsert_seeded(db, "categories", {"slug": c["slug"]}, c)

    # -------------------- FLORA --------------------
    flora = [
        {"slug": "tulasi", "common_name": "Tulasi", "scientific_name": "Ocimum tenuiflorum",
         "local_names": "Holy Basil",
         "description": "Tulasi (Holy Basil) is a widely cultivated aromatic plant. When placed near Tulasi flowering areas, colonies may forage from Tulasi as a dominant floral resource — bees remain free to forage on other available species too.",
         "why_bees_visit": "Nectar and pollen when Tulasi is flowering nearby.",
         "images": [IMG_BEE_FLOWER], "related_product_slugs": ["tulasi-flora-honey"], "status": "published"},
        {"slug": "mahua", "common_name": "Mahua", "scientific_name": "Madhuca longifolia",
         "description": "Mahua is a large deciduous tree native to central and southern India. Details specific to Honique Farms will be added by Admin when verified.",
         "images": [IMG_MAHUA], "related_product_slugs": ["mahua-honey"], "status": "published"},
        {"slug": "karanj", "common_name": "Karanj", "scientific_name": "Pongamia pinnata",
         "description": "Karanj is a fast-growing legume tree. Details specific to Honique Farms will be added by Admin when verified.",
         "images": [IMG_FOREST], "related_product_slugs": ["karanj-honey"], "status": "published"},
        {"slug": "wild-forest", "common_name": "Wild Forest Flora", "scientific_name": None,
         "description": "Mixed flowering species across the forest environments where native forest honey foragers locate wild colonies.",
         "images": [IMG_FOREST], "related_product_slugs": ["wild-forest-honey"], "status": "published"},
        {"slug": "multifloral", "common_name": "Multifloral Sources", "scientific_name": None,
         "description": "When bees forage from many available flowering species during a season, the resulting honey is described as multifloral.",
         "images": [IMG_BEE_MACRO], "related_product_slugs": ["multiflora-honey"], "status": "published"},
    ]
    for f in flora:
        await _upsert_seeded(db, "flora", {"slug": f["slug"]}, f)

    # -------------------- BEE SPECIES --------------------
    bees = [
        {"slug": "apis-mellifera", "common_name": "European Honey Bee", "scientific_name": "Apis mellifera",
         "managed_vs_wild": "Managed — currently used in Honique Farms apiaries.",
         "distribution": "Introduced widely across India for managed apiculture.",
         "nesting_behaviour": "Housed in Langstroth-type hives.",
         "images": [IMG_BEE_FLOWER], "status": "published"},
        {"slug": "apis-cerana-indica", "common_name": "Indian Hive Bee", "scientific_name": "Apis cerana indica",
         "managed_vs_wild": "Managed and wild — native across South and Southeast Asia.",
         "nesting_behaviour": "Nests in cavities; commonly managed in traditional and modern hives.",
         "images": [IMG_BEE_MACRO], "status": "published"},
        {"slug": "apis-dorsata", "common_name": "Giant Rock Bee", "scientific_name": "Apis dorsata",
         "managed_vs_wild": "Primarily wild — cannot be housed in standard bee boxes.",
         "nesting_behaviour": "Builds single, open-air combs on cliffs and tall trees.",
         "images": [IMG_FOREST], "status": "published"},
        {"slug": "apis-florea", "common_name": "Dwarf Honey Bee", "scientific_name": "Apis florea",
         "managed_vs_wild": "Primarily wild — open-nesting only.",
         "nesting_behaviour": "Small single open combs, usually in shrubs.",
         "images": [IMG_BEE_MACRO], "status": "published"},
        {"slug": "stingless-bees", "common_name": "Stingless Bees", "scientific_name": "Tetragonula spp.",
         "managed_vs_wild": "Can be kept traditionally; produce small amounts of honey.",
         "nesting_behaviour": "Small colonies in wood cavities.",
         "status": "published"},
    ]
    for b in bees:
        await _upsert_seeded(db, "bee_species", {"slug": b["slug"]}, b)

    # -------------------- PRODUCTS (REAL DATA) --------------------
    def _v(sku, grams, price):
        return {"id": f"{sku}", "sku": sku, "weight_grams": grams,
                "label": (f"{grams} g" if grams < 1000 else "1 kg"),
                "mrp": price, "price": price, "stock": 40, "low_stock_threshold": 5, "is_active": True}

    products = [
        {"slug": "multiflora-honey", "name": "Multiflora Honey",
         "category_slug": "honey", "honey_type": "multifloral", "source_type": "apiary",
         "short_description": "Apiary honey from mixed flowering sources. Bees forage naturally — the character reflects the season.",
         "description": "Multiflora Honey is produced at Honique Farms apiaries. Bees forage naturally from mixed available floral resources, so nectar originates from many species rather than a single intentionally dominant one. Because floral environments and seasons change, colour, aroma, taste and texture may naturally vary. That variation is a feature of honest apiary honey — not a defect.",
         "primary_floral_source_slug": "multifloral",
         "related_flora_slugs": ["multifloral"],
         "bee_species_slugs": ["apis-mellifera"],
         "natural_variation_note": "Colour, aroma, taste and texture may vary batch to batch.",
         "crystallization_note": "Natural crystallization can occur and is not a defect.",
         "harvesting_method": "Managed apiary — harvest mature honey; brood frames are protected; sufficient food is left for the colony.",
         "extraction_method": "Honey extractor",
         "filtration_note": "Traditional filtration (primarily removes wax/comb particles).",
         "heating_note": "No intentional heating during our current extraction and bottling process.",
         "settling_note": "Natural settling before bottling.",
         "storage_instructions": "Store in a cool, dry place. Avoid direct sunlight.",
         "shelf_life_note": "Best-before two years from packed date (see label).",
         "sustainability_note": "The colony comes before the harvest — food reserves and brood are considered before extraction.",
         "images": [{"url": IMG_MULTI, "alt": "Multiflora Honey"}],
         "variants": [_v("MULTI-120", 120, 110), _v("MULTI-225", 225, 200),
                      _v("MULTI-500", 500, 400), _v("MULTI-1000", 1000, 800)],
         "faqs": [
             {"q": "Why does this honey vary between batches?",
              "a": "Bees forage naturally on whatever is blooming — season, weather and flora shape each batch."},
             {"q": "Is any heat applied?",
              "a": "No intentional heating is applied during our current extraction and bottling process."},
         ],
         "featured": True, "display_order": 1, "status": "active",
         "is_purchasable": True, "availability": "available"},

        {"slug": "tulasi-flora-honey", "name": "Tulasi Flora Honey",
         "category_slug": "honey", "honey_type": "monofloral", "source_type": "apiary",
         "short_description": "Apiary honey produced with colonies positioned where Tulasi is a dominant floral resource during flowering.",
         "description": "Tulasi Flora Honey is produced at Honique Farms apiaries where colonies are positioned near Tulasi flowering areas. Bees remain free to forage naturally — we describe Tulasi as a dominant floral resource during the flowering period rather than claiming bees collect only Tulasi nectar. Floral origin may be supported through field observations and testing.",
         "primary_floral_source_slug": "tulasi",
         "related_flora_slugs": ["tulasi"],
         "bee_species_slugs": ["apis-mellifera"],
         "harvesting_method": "Managed apiary — harvest mature honey; brood is protected; food reserves considered.",
         "extraction_method": "Honey extractor",
         "filtration_note": "Traditional double filtration (primarily removes wax/comb particles).",
         "heating_note": "No intentional heating during our current extraction and bottling process.",
         "storage_instructions": "Store in a cool, dry place. Avoid direct sunlight.",
         "shelf_life_note": "Best-before two years from packed date (see label).",
         "natural_variation_note": "Colour, aroma, taste and texture may vary. Please do not expect a fixed profile.",
         "images": [{"url": IMG_TULASI, "alt": "Tulasi Flora Honey"}],
         "variants": [_v("TUL-120", 120, 120), _v("TUL-225", 225, 220),
                      _v("TUL-500", 500, 450), _v("TUL-1000", 1000, 900)],
         "faqs": [
             {"q": "Do bees only collect Tulasi nectar?",
              "a": "No — bees forage freely. Colonies are positioned where Tulasi is a dominant floral resource during flowering."},
         ],
         "featured": True, "display_order": 2, "status": "active",
         "is_purchasable": True, "availability": "available"},

        {"slug": "wild-forest-honey", "name": "Wild Forest Honey",
         "category_slug": "honey", "honey_type": "wild", "source_type": "wild",
         "short_description": "Wild forest honey from naturally occurring open bee colonies, collected in partnership with native forest honey foragers.",
         "description": "Wild Forest Honey originates from naturally occurring wild/open bee colonies in forest environments. These colonies are not placed by Honique Farms in conventional managed bee boxes. Honique Farms works with experienced native forest honey foragers with the objective of encouraging responsible harvesting practices.",
         "primary_floral_source_slug": "wild-forest",
         "related_flora_slugs": ["wild-forest"],
         "bee_species_slugs": [],
         "harvesting_method": "Colony is inspected before harvesting (strength, brood, stores). Harvest targets honey-bearing portions; brood-containing portions are avoided where identifiable. The entire nest is not intentionally removed. Sometimes harvesting does not occur. Honique Farms prefers not to repeatedly harvest the same known wild colony and, wherever possible, no more than once per year.",
         "extraction_method": "Honey-bearing wild comb is pressed (not centrifuged).",
         "filtration_note": "Filtration primarily removes larger physical materials such as wax and comb particles. Exact mesh/material is not fixed.",
         "heating_note": "No intentional heating.",
         "settling_note": "Allowed to settle naturally for at least one month before bottling.",
         "natural_variation_note": "Wild Forest Honey has no permanent colour, aroma, taste, texture or crystallization pattern. Variation depends on floral sources, season, weather and other conditions.",
         "storage_instructions": "Store in a cool, dry place. Avoid direct sunlight.",
         "shelf_life_note": "Best-before two years from packed date (see label).",
         "sustainability_note": "Responsible harvesting sometimes means walking away without collecting honey.",
         "colony_considerations": "Sufficient resources are left for the colony; remaining nest structure and colony are left in place; unnecessary disturbance is minimised.",
         "images": [{"url": IMG_WILD, "alt": "Wild Forest Honey"}],
         "variants": [_v("WILD-500", 500, 500), _v("WILD-1000", 1000, 1000)],
         "faqs": [
             {"q": "Is the whole nest taken?",
              "a": "No. Honey-bearing portions are targeted; brood-containing portions are avoided where identifiable. Remaining nest structure and colony are left in place."},
             {"q": "Is the honey centrifuged?",
              "a": "No — the wild comb is pressed."},
         ],
         "featured": True, "display_order": 3, "status": "active",
         "is_purchasable": True, "availability": "available"},

        # ---- Coming soon (visible on shop, NOT purchasable) ----
        {"slug": "mahua-honey", "name": "Mahua Honey",
         "category_slug": "honey", "honey_type": "monofloral", "source_type": "apiary",
         "short_description": "Coming soon. Details specific to Honique Farms will be added by Admin when verified.",
         "description": "Mahua Honey is planned as a future Honique Farms product. Details will be added by Admin when verified.",
         "primary_floral_source_slug": "mahua",
         "related_flora_slugs": ["mahua"],
         "bee_species_slugs": [],
         "images": [{"url": IMG_MAHUA, "alt": "Mahua Honey (coming soon)"}],
         "variants": [], "featured": False, "display_order": 4, "status": "active",
         "is_purchasable": False, "availability": "coming_soon"},

        {"slug": "karanj-honey", "name": "Karanj Honey",
         "category_slug": "honey", "honey_type": "monofloral", "source_type": "apiary",
         "short_description": "Coming soon. Many details are currently incomplete and will be added by Admin when verified.",
         "description": "Karanj Honey is planned as a future Honique Farms product.",
         "primary_floral_source_slug": "karanj",
         "related_flora_slugs": ["karanj"],
         "bee_species_slugs": [],
         "images": [{"url": IMG_KARANJ, "alt": "Karanj Honey (coming soon)"}],
         "variants": [], "featured": False, "display_order": 5, "status": "active",
         "is_purchasable": False, "availability": "coming_soon"},
    ]
    for p in products:
        await _upsert_seeded(db, "products", {"slug": p["slug"]}, p)

    # -------------------- ARTICLES (skeleton) --------------------
    articles = [
        {"slug": "how-honey-is-made", "category_slug": "honey", "title": "How Honey Is Made",
         "excerpt": "From flower to hive to jar — the natural pathway of honey.",
         "body": "Bees collect nectar from flowers, process it inside the hive, evaporate excess moisture and cap the ripened honey in wax cells. Detailed educational content will be added by Admin.",
         "cover_image": IMG_BEE_FLOWER, "featured": True, "display_order": 1, "status": "published"},
        {"slug": "not-all-honey-is-the-same", "category_slug": "honey", "title": "Not All Honey Is the Same",
         "excerpt": "Natural honey varies with floral source, season, weather and location.",
         "body": "Wild Forest Honey does not have one permanent colour, aroma, taste or texture. Variation is a feature of real natural honey, not a defect.",
         "cover_image": IMG_WILD, "featured": True, "display_order": 2, "status": "published"},
        {"slug": "wild-vs-apiary-honey", "category_slug": "honey", "title": "Wild vs Apiary Honey",
         "excerpt": "Wild honey isn't automatically better. Apiculture isn't automatically sustainable. The method matters.",
         "body": "This is a placeholder article. Real Honique Farms educational content will be added by Admin.",
         "cover_image": IMG_FOREST, "display_order": 3, "status": "published"},
        {"slug": "what-is-apiculture", "category_slug": "apiculture", "title": "What Is Apiculture?",
         "excerpt": "Bees make honey. Beekeepers manage colonies.",
         "body": "This is a placeholder article. Real Honique Farms educational content will be added by Admin.",
         "cover_image": IMG_APIARY, "featured": True, "display_order": 1, "status": "published"},
        {"slug": "inside-the-colony", "category_slug": "bees", "title": "Inside the Colony",
         "excerpt": "Queen, workers, drones and brood — the structure of a colony.",
         "body": "Placeholder article. Detailed content to be added by Admin.",
         "cover_image": IMG_BEE_MACRO, "featured": True, "display_order": 1, "status": "published"},
        {"slug": "beekeeping-challenges", "category_slug": "challenges",
         "title": "The Part of Beekeeping You Don't See",
         "excerpt": "Weather, nectar dearth, pests, colony losses — the honest side of beekeeping.",
         "body": "Placeholder article. Detailed Honique Farms field experience will be added by Admin.",
         "cover_image": IMG_APIARY, "featured": True, "display_order": 1, "status": "published"},
        {"slug": "colony-first-harvesting", "category_slug": "sustainability",
         "title": "Colony First. Harvest Second.",
         "excerpt": "Responsible harvesting can sometimes mean walking away.",
         "body": "Placeholder article. Detailed Honique Farms sustainability content will be added by Admin.",
         "cover_image": IMG_FOREST, "featured": True, "display_order": 1, "status": "published"},
    ]
    for a in articles:
        a["author"] = "Honique Farms"
        await _upsert_seeded(db, "articles", {"slug": a["slug"]}, a)

    # -------------------- MYTHS & FACTS --------------------
    myths = [
        ("Beekeepers make honey.", "Bees make honey. Beekeepers manage colonies and harvest suitable surplus stores.", "apiculture"),
        ("Bees are trapped inside bee boxes.", "Managed foraging bees leave the hive freely and return after foraging.", "apiculture"),
        ("Tulasi honey means Tulasi flavour is added.", "Floral-source honey characteristics arise from nectar collected by bees; nothing is added.", "honey"),
        ("Pure honey never crystallizes.", "Crystallization is natural and varies with composition, floral origin and temperature.", "honey"),
        ("Dark honey is always purer.", "Colour naturally varies and colour alone cannot prove purity.", "honey"),
        ("Wild honey is automatically superior.", "Origin alone does not establish quality. Method matters more than label.", "honey"),
        ("Taking honey doesn't affect bees.", "Honey is a colony's food reserve. Responsible harvesting considers colony needs.", "sustainability"),
        ("All bee species can be kept in bee boxes.", "Apis dorsata and Apis florea are wild, open-nesting species and are not conventionally managed in hives.", "bees"),
    ]
    for i, (m, f, c) in enumerate(myths):
        await _upsert_seeded(db, "myths_facts", {"myth": m}, {
            "myth": m, "fact": f, "category": c, "display_order": i, "is_active": True, "status": "published"
        })

    # -------------------- BATCH (demo) --------------------
    await _upsert_seeded(db, "batches", {"batch_code": "HF-DEMO-001"}, {
        "batch_code": "HF-DEMO-001",
        "product_slug": "wild-forest-honey",
        "harvest_period": "[Placeholder — add via Admin]",
        "general_region": "East Godavari region, Andhra Pradesh",
        "floral_source_slug": "wild-forest",
        "bee_species_slug": None,  # Only set when confirmed for a specific batch
        "harvesting_approach": "Native forest honey foragers located a wild colony; the colony was inspected before harvest and honey-bearing portions were targeted. The remaining nest structure was left in place.",
        "processing_note": "Comb pressed → filtration → natural settling for at least one month → bottling.",
        "packed_date": "[Placeholder]",
        "characteristics": "[Placeholder — batch-specific sensory observations]",
        "lab_note": "[Placeholder — public lab report will be uploaded when available]",
        "story": "Demo batch record. Real Honique Farms batches will be added by Admin.",
        "media": [IMG_FOREST, IMG_APIARY],
        "related_article_slugs": ["not-all-honey-is-the-same", "colony-first-harvesting"],
        "is_public": True, "status": "active",
    })

    # -------------------- FIELD JOURNAL (demo entry) --------------------
    await _upsert_seeded(db, "field_stories", {"slug": "cctv-after-the-theft"}, {
        "title": "After the theft: closer monitoring",
        "slug": "cctv-after-the-theft",
        "date": "[Placeholder]",
        "general_region": "Honique Farms apiary",
        "situation": "A theft incident occurred at one of the apiaries.",
        "action": "Response included closer monitoring/security and CCTV installation.",
        "outcome": "Improved apiary security posture.",
        "lessons": "Beekeeping is not only about the bees. Practical apiary security matters too.",
        "body": "Real Honique Farms field entries will be added by Admin. This is a demo entry.",
        "cover_image": IMG_APIARY, "status": "published",
    })

    # -------------------- SITE SETTINGS (REAL contact info) --------------------
    settings = [
        ("brand_name", "Honique Farms"),
        ("brand_short_name", "Honique"),
        ("brand_tagline", "From Nature, With Care."),
        ("honey_campaign_line", "Hive to Home."),
        ("brand_pillars", "Apiculture • Organic Farming • Sustainability"),
        ("home_hero_headline", "Don't Just Trust the Label. See the Journey."),
        ("home_hero_supporting", "Honique Farms doesn't ask you to trust words on a label alone. See where our honey comes from, how it is produced and how it reaches your home."),
        ("contact_email", "honiquefarms@gmail.com"),
        ("contact_phone", "8500001065"),
        ("whatsapp", "8500001065"),
        ("instagram_handle", "thehonique"),
        ("instagram_url", "https://instagram.com/thehonique"),
        ("customer_service_hours", "9:00 AM – 6:00 PM, Monday – Sunday"),
        ("address_line1", "Addateegala"),
        ("address_line2", "East Agency, Polavaram District"),
        ("address_state", "Andhra Pradesh"),
        ("address_pincode", "533428"),
        ("address_country", "India"),
        ("free_shipping_threshold", 1000),
        ("dispatch_target", "Within 24 hours"),
        ("shipping_coverage", "Local delivery • Andhra Pradesh • All-India shipping"),
        ("footer_note", "From Nature, With Care."),
        ("founder_name", "Sai Tharun Kunjam"),
        ("founder_title", "Founder, Honique Farms"),
        ("business_type", "Proprietorship"),
        ("brand_started_year", "2024"),
        ("implementation_year", "2025"),
    ]
    for k, v in settings:
        await _upsert_seeded(db, "site_settings", {"key": k}, {"key": k, "value": v})

    # Demo coupon — allowed to exist for development but Admin can remove.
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

    # Clean up records from prior seed schema no longer in the spec.
    for old_slug in ("tulasi-honey", "multifloral-honey"):
        await db.products.delete_one({"slug": old_slug, "is_demo": True})
    for old_myth in ("Honeycomb contains only honey.",):
        await db.myths_facts.delete_one({"myth": old_myth, "is_demo": True})


async def create_indexes(db):
    await db.users.create_index("email", unique=True)
    await db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.login_attempts.create_index("identifier")
    await db.products.create_index("slug", unique=True)
    await db.products.create_index("status")
    await db.products.create_index("category_slug")
    await db.products.create_index("featured")
    await db.products.create_index("availability")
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
    await db.orders.create_index("idempotency_key", unique=True, sparse=True)
    await db.coupons.create_index("code", unique=True)
    await db.site_settings.create_index("key", unique=True)
    await db.field_stories.create_index("slug", unique=True)
    await db.admin_audit.create_index("created_at")
    await db.admin_audit.create_index("entity_type")
    await db.lab_reports.create_index("batch_code")
    await db.lab_reports.create_index("is_public")
    await db.certifications.create_index("name")
