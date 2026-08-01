"""Pydantic models for Honique Farms.

Fields are additive/optional to keep backward compatibility with existing
seeded/demo documents. New optional fields (is_demo, content_status,
published_at, archived_at, references[], media[]) support the CMS pass.
"""
from datetime import datetime, timezone
from typing import Any, List, Optional, Annotated, Literal
from bson import ObjectId
from pydantic import BaseModel, BeforeValidator, ConfigDict, EmailStr, Field


def _obj_id_to_str(v: Any) -> str:
    if isinstance(v, ObjectId):
        return str(v)
    if isinstance(v, str):
        return v
    return str(v)


PyObjectId = Annotated[str, BeforeValidator(_obj_id_to_str)]


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


class BaseDocument(BaseModel):
    model_config = ConfigDict(populate_by_name=True, arbitrary_types_allowed=True, extra="allow")

    id: Optional[PyObjectId] = Field(default=None, alias="_id")
    created_at: datetime = Field(default_factory=now_utc)
    updated_at: datetime = Field(default_factory=now_utc)
    # Distinguish seeded/demo documents from verified Honique Farms content.
    is_demo: bool = False
    # Editorial workflow states (used where relevant).
    content_status: Optional[Literal["draft", "reviewed", "published", "archived"]] = None
    published_at: Optional[str] = None
    archived_at: Optional[str] = None

    def to_mongo(self) -> dict:
        d = self.model_dump(by_alias=True, exclude_none=True)
        if "_id" in d and isinstance(d["_id"], str):
            try:
                d["_id"] = ObjectId(d["_id"])
            except Exception:
                d.pop("_id", None)
        for k in ("created_at", "updated_at"):
            if k in d and isinstance(d[k], datetime):
                d[k] = d[k].isoformat()
        return d

    @classmethod
    def from_mongo(cls, doc: dict):
        if not doc:
            return None
        d = dict(doc)
        if "_id" in d:
            d["_id"] = str(d["_id"])
        for k in ("created_at", "updated_at"):
            if k in d and isinstance(d[k], str):
                try:
                    d[k] = datetime.fromisoformat(d[k])
                except Exception:
                    pass
        return cls(**d)


# ---------- SHARED SUBMODELS ----------
class MediaItem(BaseModel):
    url: str
    kind: Literal["image", "video", "document"] = "image"
    alt: Optional[str] = None
    caption: Optional[str] = None
    order: int = 0
    featured: bool = False


class Reference(BaseModel):
    title: str
    author: Optional[str] = None
    organization: Optional[str] = None
    publication: Optional[str] = None
    year: Optional[str] = None
    url: Optional[str] = None
    notes: Optional[str] = None


class SEO(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    og_image: Optional[str] = None
    canonical: Optional[str] = None


# ---------- USERS ----------
class User(BaseDocument):
    email: EmailStr
    name: str
    role: str = "customer"  # customer | admin
    phone: Optional[str] = None
    password_hash: Optional[str] = None


class RegisterInput(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    name: str = Field(min_length=1, max_length=120)


class LoginInput(BaseModel):
    # Plain str + light regex to allow admin/service accounts with unusual TLDs (e.g. `.local`).
    email: str = Field(pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$", max_length=254)
    password: str


class ForgotPasswordInput(BaseModel):
    email: EmailStr


class ResetPasswordInput(BaseModel):
    token: str
    password: str = Field(min_length=8, max_length=128)


# ---------- CATALOG ----------
class Category(BaseDocument):
    name: str
    slug: str
    parent_slug: Optional[str] = None
    description: Optional[str] = None
    image: Optional[str] = None
    display_order: int = 0
    is_active: bool = True


class ProductVariant(BaseModel):
    id: str = Field(default_factory=lambda: str(ObjectId()))
    sku: str
    weight_grams: int
    label: str
    mrp: float
    price: float
    stock: int = 0
    low_stock_threshold: int = 5
    is_active: bool = True


class Product(BaseDocument):
    name: str
    slug: str
    category_slug: str = "honey"
    honey_type: Optional[str] = None  # wild | apiary | multifloral | monofloral
    short_description: Optional[str] = None
    description: Optional[str] = None
    # Origin
    primary_floral_source_slug: Optional[str] = None
    related_flora_slugs: List[str] = Field(default_factory=list)
    origin_region: Optional[str] = None
    harvest_period: Optional[str] = None
    source_type: Optional[str] = None  # wild | apiary | mixed
    # Bees
    bee_species_slugs: List[str] = Field(default_factory=list)
    # Sensory
    colour: Optional[str] = None
    aroma: Optional[str] = None
    taste_profile: Optional[str] = None
    texture: Optional[str] = None
    crystallization_note: Optional[str] = None
    natural_variation_note: Optional[str] = None
    # Characteristics
    moisture_pct: Optional[str] = None
    maturity_note: Optional[str] = None
    other_characteristics: Optional[str] = None
    # Harvest/Processing
    harvesting_method: Optional[str] = None
    extraction_method: Optional[str] = None
    filtration_note: Optional[str] = None
    heating_note: Optional[str] = None
    settling_note: Optional[str] = None
    bottling_note: Optional[str] = None
    processing_note: Optional[str] = None
    # Storage
    storage_instructions: Optional[str] = None
    shelf_life_note: Optional[str] = None
    # Quality
    nutrition_info: Optional[str] = None
    lab_info: Optional[str] = None
    lab_report_url: Optional[str] = None
    quality_notes: Optional[str] = None
    # Sustainability
    sustainability_note: Optional[str] = None
    colony_considerations: Optional[str] = None
    # Education / links
    faqs: List[dict] = Field(default_factory=list)  # [{q, a}]
    related_article_slugs: List[str] = Field(default_factory=list)
    related_bee_slugs: List[str] = Field(default_factory=list)
    related_myth_ids: List[str] = Field(default_factory=list)
    related_field_story_slugs: List[str] = Field(default_factory=list)
    related_product_slugs: List[str] = Field(default_factory=list)
    references: List[Reference] = Field(default_factory=list)
    # Media
    images: List[MediaItem] = Field(default_factory=list)
    media: List[MediaItem] = Field(default_factory=list)
    # Variants + commerce
    variants: List[ProductVariant] = Field(default_factory=list)
    # SEO
    seo: Optional[SEO] = None
    # Status / lifecycle
    status: str = "active"  # draft | active | archived
    availability: str = "available"  # available | coming_soon | seasonal | out_of_stock
    is_purchasable: bool = True
    featured: bool = False
    display_order: int = 0


class LabReport(BaseDocument):
    title: str
    product_slug: Optional[str] = None
    batch_code: Optional[str] = None
    lab_name: Optional[str] = None
    report_number: Optional[str] = None
    sample_date: Optional[str] = None
    report_date: Optional[str] = None
    test_type: Optional[str] = None
    parameters: Optional[str] = None
    results: Optional[str] = None
    notes: Optional[str] = None
    document_url: Optional[str] = None
    verification_status: str = "pending"  # pending | verified | rejected
    is_public: bool = False


class Certification(BaseDocument):
    name: str
    kind: Optional[str] = None  # certification | registration | training
    issuing_body: Optional[str] = None
    number: Optional[str] = None
    issue_date: Optional[str] = None
    expiry_date: Optional[str] = None
    document_url: Optional[str] = None
    verification_status: str = "pending"  # pending | verified | rejected | expired
    is_public: bool = False
    notes: Optional[str] = None


# ---------- BATCHES / TRACE ----------
class Batch(BaseDocument):
    batch_code: str
    product_slug: str
    harvest_period: Optional[str] = None
    general_region: Optional[str] = None
    floral_source_slug: Optional[str] = None
    bee_species_slug: Optional[str] = None
    harvesting_approach: Optional[str] = None
    processing_note: Optional[str] = None
    packed_date: Optional[str] = None
    colour: Optional[str] = None
    characteristics: Optional[str] = None
    lab_report_url: Optional[str] = None
    lab_note: Optional[str] = None
    story: Optional[str] = None
    media: List[str] = Field(default_factory=list)
    related_article_slugs: List[str] = Field(default_factory=list)
    related_flora_slugs: List[str] = Field(default_factory=list)
    related_bee_slugs: List[str] = Field(default_factory=list)
    references: List[Reference] = Field(default_factory=list)
    status: str = "active"  # active | archived
    is_public: bool = True


# ---------- LEARN CMS ----------
class Article(BaseDocument):
    title: str
    slug: str
    category_slug: str  # honey | bees | apiculture | challenges | sustainability | myths | field-journal
    subcategory: Optional[str] = None
    summary: Optional[str] = None
    excerpt: Optional[str] = None
    body: str
    cover_image: Optional[str] = None
    media: List[MediaItem] = Field(default_factory=list)
    author: Optional[str] = "Honique Farms"
    references: Any = None  # backward-compat: string OR List[Reference]
    related_product_slugs: List[str] = Field(default_factory=list)
    related_flora_slugs: List[str] = Field(default_factory=list)
    related_bee_slugs: List[str] = Field(default_factory=list)
    related_article_slugs: List[str] = Field(default_factory=list)
    related_myth_ids: List[str] = Field(default_factory=list)
    related_field_story_slugs: List[str] = Field(default_factory=list)
    seo: Optional[SEO] = None
    status: str = "published"  # draft | reviewed | published | archived
    featured: bool = False
    display_order: int = 0


class Flora(BaseDocument):
    common_name: str
    scientific_name: Optional[str] = None
    local_names: Optional[str] = None
    slug: str
    description: Optional[str] = None
    flowering_period: Optional[str] = None
    geographic_occurrence: Optional[str] = None
    nectar_note: Optional[str] = None
    pollen_note: Optional[str] = None
    why_bees_visit: Optional[str] = None
    honey_characteristics_note: Optional[str] = None
    seasonal_variation_note: Optional[str] = None
    images: List[str] = Field(default_factory=list)
    media: List[MediaItem] = Field(default_factory=list)
    related_product_slugs: List[str] = Field(default_factory=list)
    related_article_slugs: List[str] = Field(default_factory=list)
    references: Any = None
    seo: Optional[SEO] = None
    status: str = "published"


class BeeSpecies(BaseDocument):
    scientific_name: str
    common_name: str
    slug: str
    appearance: Optional[str] = None
    distribution: Optional[str] = None
    nesting_behaviour: Optional[str] = None
    colony_characteristics: Optional[str] = None
    managed_vs_wild: Optional[str] = None
    foraging_note: Optional[str] = None
    honey_production_note: Optional[str] = None
    ecological_role: Optional[str] = None
    limitations: Optional[str] = None
    images: List[str] = Field(default_factory=list)
    media: List[MediaItem] = Field(default_factory=list)
    related_article_slugs: List[str] = Field(default_factory=list)
    related_product_slugs: List[str] = Field(default_factory=list)
    references: Any = None
    seo: Optional[SEO] = None
    status: str = "published"


class MythFact(BaseDocument):
    myth: str
    fact: str
    explanation: Optional[str] = None
    category: Optional[str] = "general"  # honey | bees | apiculture | sustainability | general
    related_article_slugs: List[str] = Field(default_factory=list)
    related_product_slugs: List[str] = Field(default_factory=list)
    related_flora_slugs: List[str] = Field(default_factory=list)
    related_bee_slugs: List[str] = Field(default_factory=list)
    references: Any = None
    seo: Optional[SEO] = None
    status: str = "published"
    display_order: int = 0
    is_active: bool = True


class FieldStory(BaseDocument):
    title: str
    slug: str
    date: Optional[str] = None
    general_region: Optional[str] = None
    apiary_reference: Optional[str] = None
    situation: Optional[str] = None
    challenge: Optional[str] = None
    observation: Optional[str] = None
    action: Optional[str] = None
    outcome: Optional[str] = None
    lessons: Optional[str] = None
    body: Optional[str] = None
    cover_image: Optional[str] = None
    media: List[str] = Field(default_factory=list)
    related_product_slugs: List[str] = Field(default_factory=list)
    related_batch_codes: List[str] = Field(default_factory=list)
    related_flora_slugs: List[str] = Field(default_factory=list)
    related_bee_slugs: List[str] = Field(default_factory=list)
    related_article_slugs: List[str] = Field(default_factory=list)
    references: Any = None
    seo: Optional[SEO] = None
    status: str = "published"


# ---------- ORDERS ----------
class OrderItem(BaseModel):
    product_id: str
    product_slug: str
    product_name: str
    variant_id: str
    variant_label: str
    sku: str
    unit_price: float
    quantity: int
    line_total: float
    image: Optional[str] = None


class ShippingAddress(BaseModel):
    full_name: str
    phone: str
    email: EmailStr
    line1: str
    line2: Optional[str] = None
    city: str
    state: str
    postal_code: str
    country: str = "India"


class OrderStatusEvent(BaseModel):
    status: str
    at: datetime = Field(default_factory=now_utc)
    note: Optional[str] = None


class Order(BaseDocument):
    order_number: str
    user_id: Optional[str] = None
    guest_email: Optional[EmailStr] = None
    items: List[OrderItem]
    shipping_address: ShippingAddress
    subtotal: float
    shipping_fee: float = 0.0
    discount: float = 0.0
    tax: float = 0.0
    total: float
    coupon_code: Optional[str] = None
    payment_method: str = "cod_dev"
    payment_status: str = "payment_pending"
    status: str = "created"
    status_history: List[OrderStatusEvent] = Field(default_factory=list)
    notes: Optional[str] = None
    idempotency_key: Optional[str] = None


class CheckoutInput(BaseModel):
    items: List[dict]  # [{product_id, variant_id, quantity}]
    shipping_address: ShippingAddress
    coupon_code: Optional[str] = None
    notes: Optional[str] = None
    idempotency_key: Optional[str] = Field(default=None, max_length=128)


class Coupon(BaseDocument):
    code: str
    kind: str = "percent"  # percent | flat
    value: float
    min_order: float = 0.0
    max_discount: Optional[float] = None
    starts_at: Optional[str] = None  # ISO
    expires_at: Optional[str] = None
    usage_limit: Optional[int] = None
    usage_count: int = 0
    per_email_limit: Optional[int] = None
    applicable_product_slugs: List[str] = Field(default_factory=list)
    applicable_category_slugs: List[str] = Field(default_factory=list)
    is_active: bool = True


class SiteSetting(BaseDocument):
    key: str
    value: Any = None
    description: Optional[str] = None


# ---------- AUDIT ----------
class AuditLog(BaseDocument):
    actor_id: Optional[str] = None
    actor_email: Optional[str] = None
    action: str  # create | update | delete | archive | status_change
    entity_type: str  # collection name
    entity_id: Optional[str] = None
    summary: Optional[str] = None
    changes: Optional[dict] = None


# ---------- REVIEWS (future-ready stub) ----------
class Review(BaseDocument):
    product_slug: str
    order_number: Optional[str] = None
    user_id: Optional[str] = None
    author_name: Optional[str] = None
    rating: int = 5
    title: Optional[str] = None
    body: Optional[str] = None
    verified_purchase: bool = False
    status: str = "pending"  # pending | approved | rejected
