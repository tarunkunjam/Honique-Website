# Honique Farms — PRD & Development Log

## Original problem statement
Continue development of the existing restored Honique Farms project (SHOP • LEARN • TRACE) with a consolidated pre-launch engineering pass covering stabilization, hardening, CMS extension, admin UX, SEO/accessibility/performance, and testing — without redesigning the site or inventing verified content.

## Architecture
- **Frontend**: React 19 + React Router 7 + Tailwind 3 + shadcn/ui + Framer Motion + Sonner + Axios
- **Backend**: FastAPI + Motor (async MongoDB) + Pydantic 2 + slowapi + PyJWT + bcrypt
- **Database**: MongoDB, db `honique_farms`
- **Auth**: JWT httpOnly cookies (secure, samesite=none), brute-force lockout, rate limits
- **Design tokens**: Bone `#F9F6F0`, Bark `#2C2A29`, Moss `#2C4C3B`, Amber `#D97736`, Sand `#EAE3D9`; Cormorant Garamond + Outfit + JetBrains Mono

## User personas
- **Customer (guest)** — browses shop/learn, places guest orders, tracks orders with order-number + email
- **Customer (registered)** — same as above + persistent order history
- **Admin** — full CRUD on products, articles, flora, bees, myths, batches, field stories, coupons, orders, settings; audit trail; archive/soft-delete

## Core requirements (static)
- Server-authoritative pricing (integer paise), idempotent checkout, no client-trusted totals
- Coupon enforcement (dates, usage limits, per-email, applicable products, min/max)
- Guest order privacy — public tracking exposes only necessary information
- Admin-only mutations, gated server-side
- `is_demo` flag on all seeded content; verified content clearly separable
- Preserve visual identity and existing routes

## What's been implemented
### 2026-01 (previous session — recovered)
- Full SHOP / LEARN / TRACE public flows
- Admin dashboard + JSON-CRUD across 10 collections
- Auth + brute-force + rate limits
- 5 demo products, 7 articles, 5 flora, 4 bees, 8 myths, 1 batch, 1 field story

### 2026-02-01 (recovery)
- Extracted uploaded ZIP into `/app`
- Added missing env vars (JWT_SECRET, ADMIN_*, FRONTEND_URL), db `honique_farms`
- Installed `slowapi`
- 23/23 backend tests green against HTTPS preview

### 2026-02-01 (engineering pass — this session)
- Backend: checkout idempotency (`orders.idempotency_key` sparse-unique), integer-paise money, full coupon enforcement (starts_at/expires_at/usage_limit/per_email_limit/applicable_product_slugs), guest order privacy trim, atomic stock decrement + rollback, sitemap.xml, `/coupons/validate` public endpoint
- Admin: audit trail (`admin_audit`), archive/soft-delete endpoint, include-archived filter, DuplicateKeyError → clean 409
- CMS models: extended Product (harvest/processing/sensory/characteristics/storage/quality/sustainability/media/references/seo), Article (subcategory, summary, references, content_status), Flora / Bee / Myth / FieldStory / Batch — all additive
- Frontend: `usePageMeta` writes title + description + canonical + OG + Twitter + JSON-LD. Product PDP → JSON-LD Product with Offers; Article → JSON-LD Article. Legal pages → DRAFT banner + noindex. Extra product tabs (Harvest & Processing, Storage & Quality). Accessibility labels/roles on variant picker, quantity, breadcrumbs, error banners
- Content safety: every seeded record tagged `is_demo: True`, legacy rows backfilled, demo `WELCOME10` coupon seeded idempotently
- Tests: expanded to 31 (idempotency, coupons expiry/usage/inactive/min-order, guest privacy trim, audit trail, sitemap, seed idempotency) — 31/31 green

## Prioritized backlog
### P0 — Production blockers
1. Rotate `JWT_SECRET`; move admin off `admin@honique.local`
2. Payment gateway integration (Razorpay/Stripe)
3. Transactional email (Resend or similar) — order placed/confirmed/shipped/delivered/cancelled/refund
4. Replace all `[DEMO]` / `[Placeholder]` content with verified Honique Farms information
5. Real legal policies (privacy, terms, shipping, returns) + remove `noindex`
6. Real contact fields in Site Settings
7. `SKIP_SEED=1` on production backend

### P1 — Post-launch
- Public reviews (model stubbed already)
- QR-label generator for jars → `/trace/{code}`
- Abandoned-cart automation
- Loyalty / referral
- Google login (auth already extensible)
- PWA
- Advanced analytics

### P2 — Nice to have
- Rich-text WYSIWYG editor in Admin
- Multilingual support
- Subscription orders
- Media library / object storage integration

## Next tasks list
- Await verified Honique Farms content (products, articles, flora, bees, myths, sustainability content, field stories, business info, legal policies)
- Await payment provider selection to proceed with checkout activation
- Await email provider selection to activate transactional emails
