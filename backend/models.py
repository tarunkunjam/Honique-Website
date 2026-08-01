"""Pydantic models for Honique Farms."""
from datetime import datetime, timezone
from typing import Any, List, Optional, Annotated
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
    model_config = ConfigDict(populate_by_name=True, arbitrary_types_allowed=True)

    id: Optional[PyObjectId] = Field(default=None, alias="_id")
    created_at: datetime = Field(default_factory=now_utc)
    updated_at: datetime = Field(default_factory=now_utc)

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
    # Use plain str + light regex to allow admin/service accounts with unusual TLDs (e.g. `.local`).
    email: str = Field(pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$", max_length=254)
    password: str


class ForgotPasswordInput(BaseModel):
    email: EmailStr


class ResetPasswordInput(BaseModel):
    token: str
    password: str = Field(min_length=8, max_length=128)


class Address(BaseDocument):
    user_id: Optional[str] = None
    full_name: str
    phone: str
    line1: str
    line2: Optional[str] = None
    city: str
    state: str
    postal_code: str
    country: str = "India"
    is_default: bool = False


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
    label: str  # e.g. "250 g"
    mrp: float
    price: float
    stock: int = 0
    low_stock_threshold: int = 5
    is_active: bool = True


class ProductImage(BaseModel):
    url: str
    alt: Optional[str] = None


class ProductSEO(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    og_image: Optional[str] = None


class Product(BaseDocument):
    name: str
    slug: str
    category_slug: str = "honey"
    honey_type: Optional[str] = None  # wild | apiary | multifloral | monofloral
    short_description: Optional[str] = None
    description: Optional[str] = None
    primary_floral_source_slug: Optional[str] = None
    related_flora_slugs: List[str] = Field(default_factory=list)
    origin_region: Optional[str] = None
    harvest_period: Optional[str] = None
    bee_species_slugs: List[str] = Field(default_factory=list)
    colour: Optional[str] = None
    aroma: Optional[str] = None
    taste_profile: Optional[str] = None
    texture: Optional[str] = None
    crystallization_note: Optional[str] = None
    harvesting_method: Optional[str] = None
    extraction_method: Optional[str] = None
    filtration_note: Optional[str] = None
    storage_instructions: Optional[str] = None
    nutrition_info: Optional[str] = None
    lab_info: Optional[str] = None
    sustainability_note: Optional[str] = None
    faqs: List[dict] = Field(default_factory=list)  # [{q, a}]
    related_article_slugs: List[str] = Field(default_factory=list)
    related_product_slugs: List[str] = Field(default_factory=list)
    images: List[ProductImage] = Field(default_factory=list)
    variants: List[ProductVariant] = Field(default_factory=list)
    seo: Optional[ProductSEO] = None
    status: str = "active"  # draft | active | archived
    featured: bool = False
    display_order: int = 0


# ---------- BATCHES / TRACE ----------
class Batch(BaseDocument):
    batch_code: str
    product_slug: str
    harvest_period: Optional[str] = None
    general_region: Optional[str] = None
    floral_source_slug: Optional[str] = None
    bee_species_slug: Optional[str] = None
    harvesting_approach: Optional[str] = None
    packed_date: Optional[str] = None
    characteristics: Optional[str] = None
    lab_report_url: Optional[str] = None
    lab_note: Optional[str] = None
    story: Optional[str] = None
    media: List[str] = Field(default_factory=list)
    related_article_slugs: List[str] = Field(default_factory=list)
    is_public: bool = True


# ---------- LEARN CMS ----------
class Article(BaseDocument):
    title: str
    slug: str
    category_slug: str  # honey | bees | apiculture | challenges | sustainability | myths | field-journal
    excerpt: Optional[str] = None
    body: str
    cover_image: Optional[str] = None
    author: Optional[str] = "Honique Farms"
    references: Optional[str] = None
    related_product_slugs: List[str] = Field(default_factory=list)
    related_flora_slugs: List[str] = Field(default_factory=list)
    related_bee_slugs: List[str] = Field(default_factory=list)
    seo: Optional[ProductSEO] = None
    status: str = "published"  # draft | reviewed | published
    featured: bool = False
    display_order: int = 0


class Flora(BaseDocument):
    common_name: str
    scientific_name: Optional[str] = None
    slug: str
    description: Optional[str] = None
    flowering_period: Optional[str] = None
    geographic_occurrence: Optional[str] = None
    why_bees_visit: Optional[str] = None
    honey_characteristics_note: Optional[str] = None
    images: List[str] = Field(default_factory=list)
    related_product_slugs: List[str] = Field(default_factory=list)
    references: Optional[str] = None
    status: str = "published"


class BeeSpecies(BaseDocument):
    scientific_name: str
    common_name: str
    slug: str
    appearance: Optional[str] = None
    distribution: Optional[str] = None
    nesting_behaviour: Optional[str] = None
    managed_vs_wild: Optional[str] = None
    honey_production_note: Optional[str] = None
    ecological_role: Optional[str] = None
    limitations: Optional[str] = None
    images: List[str] = Field(default_factory=list)
    references: Optional[str] = None
    status: str = "published"


class MythFact(BaseDocument):
    myth: str
    fact: str
    category: Optional[str] = "general"  # honey | bees | apiculture | general
    display_order: int = 0
    is_active: bool = True


class FieldStory(BaseDocument):
    title: str
    slug: str
    date: Optional[str] = None
    general_region: Optional[str] = None
    situation: Optional[str] = None
    action: Optional[str] = None
    outcome: Optional[str] = None
    lessons: Optional[str] = None
    body: Optional[str] = None
    cover_image: Optional[str] = None
    media: List[str] = Field(default_factory=list)
    related_product_slugs: List[str] = Field(default_factory=list)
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
    user_id: Optional[str] = None  # None for guest
    guest_email: Optional[EmailStr] = None
    items: List[OrderItem]
    shipping_address: ShippingAddress
    subtotal: float
    shipping_fee: float = 0.0
    discount: float = 0.0
    tax: float = 0.0
    total: float
    coupon_code: Optional[str] = None
    payment_method: str = "cod_dev"  # cod_dev only for phase 1
    payment_status: str = "payment_pending"  # payment_pending|payment_verified|payment_failed|refund_pending|refunded
    status: str = "created"  # created|confirmed|processing|packed|shipped|out_for_delivery|delivered|cancelled|return_requested|returned
    status_history: List[OrderStatusEvent] = Field(default_factory=list)
    notes: Optional[str] = None


class CheckoutInput(BaseModel):
    items: List[dict]  # [{product_id, variant_id, quantity}]
    shipping_address: ShippingAddress
    coupon_code: Optional[str] = None
    notes: Optional[str] = None


class Coupon(BaseDocument):
    code: str
    kind: str = "percent"  # percent | flat
    value: float
    min_order: float = 0.0
    max_discount: Optional[float] = None
    is_active: bool = True
    expires_at: Optional[str] = None


class SiteSetting(BaseDocument):
    key: str
    value: Any = None
    description: Optional[str] = None
