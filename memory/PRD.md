# Honique Farms — PRD

## Vision
A three-part digital home for Honique Farms — **SHOP • LEARN • TRACE** — grounded in Apiculture, Organic Farming and Sustainability. Premium, natural, transparent, mobile-first.

## Original problem statement (short)
Build/evolve Honique Farms into a premium, secure, fast, scalable, mobile-first e-commerce + educational + traceability platform. Phase 1 = Foundation + Store + Learn/Trace scaffolding. Real payments deferred (use dev COD / Payment Pending). JWT email+password auth, guest checkout supported. Demo content is explicitly placeholder and admin-editable. Never invent Honique Farms-specific facts.

## Architecture
- **Backend**: FastAPI + Motor (MongoDB async). Modules: `server.py`, `models.py`, `auth.py`, `routes_admin.py`, `seed.py`. All routes under `/api/...`. `slowapi` rate-limiting on auth endpoints.
- **Frontend**: React 18 + React Router 7 + Tailwind + shadcn/ui + `sonner` toasts. Contexts: `AuthContext`, `CartContext`.
- **DB**: MongoDB `honique_farms`. Collections: `users`, `categories`, `products`, `orders`, `articles`, `flora`, `bee_species`, `myths_facts`, `batches`, `field_stories`, `coupons`, `site_settings`, `contact_messages`, `login_attempts`, `password_reset_tokens`.
- **Auth**: JWT (HS256) + bcrypt; access + refresh tokens as httpOnly, SameSite=None, Secure cookies. Role-based admin gate on `/api/admin/*`. Guest checkout supported.
- **Design tokens**: Bone `#F9F6F0`, Bark `#2C2A29`, Moss `#2C4C3B`, Amber `#D97736`, Sand `#EAE3D9`. Fonts: Cormorant Garamond (display) + Outfit (body) + JetBrains Mono.

## Personas
1. **Casual shopper** — wants honey fast; needs speed, trust, simple checkout.
2. **Curious shopper** — wants to understand what they're buying (flora, bees, harvesting).
3. **Educator/journalist** — reads the Learn hub, cites references.
4. **Honique Farms admin** — manages products, batches, articles, orders.

## Core requirements (locked)
- Shop → Learn → Trace unified navigation.
- Server-authoritative pricing and totals (never trust client).
- Guest checkout works; account is optional.
- All content is admin-editable; nothing hardcoded in components.
- No invented company facts, lab numbers, certifications, or medical claims.

## Implemented in Phase 1 (Feb 2026)
- Homepage (hero, featured products, philosophy, myths, trace CTA, learn tease, final CTA)
- Shop page with type filter + product grid
- Product detail page with variants, tabs (About, Profile, Origin, Storage, FAQs)
- Cart (add/remove/qty, coupon input, server-priced totals)
- Guest checkout + Checkout Success + Track Order (public by order number)
- Learn hub with 7 categories: honey, bees, apiculture, challenges, sustainability, myths, field-journal
- Article template, Flora encyclopedia, Bee species encyclopedia, Myths & Facts
- Trace landing + `/trace/:batch-code` (batch → product/flora/bee/articles)
- Our Story, Sustainability, Contact, FAQ, Legal placeholders, 404
- Auth: register, login, forgot-password, account with orders
- Admin panel: Dashboard, Orders (status updater), CRUD for 10 collections (JSON editor for flexibility)
- Rate limiting on auth, brute-force lockout keyed on email, bcrypt hashing, JWT httpOnly cookies
- MongoDB indexes on unique slugs, order numbers, batch codes, email
- Design system: brand colors, Cormorant/Outfit fonts, grain hero texture, mobile-first responsive
- Seed data: 5 demo products with variants, 7 articles, 5 flora, 4 bee species, 8 myths/facts, 1 batch `HF-DEMO-001`, 1 field story, site settings

## Verified (testing agent, iteration 2)
- Backend: **23/23 pytest tests pass** — auth, catalog, learn, trace, cart pricing, guest checkout, order tracking, admin CRUD, admin order status update, brute-force lockout (429 after 5).
- Frontend: Home, Shop, Product Detail, Cart, Checkout end-to-end, Trace demo, Learn hub, Admin dashboard, Admin Products/Orders tables all verified in Playwright.

## Prioritized backlog (deferred)
### P0
- Real payment gateway (Razorpay/Stripe India, TBD by user)
- Editorial content: real Honique Farms articles, verified flora and bee species content, lab reports, product-specific claims
- Order confirmation email (Resend)

### P1
- QR code generator for batch codes + printable label workflow
- Google OAuth (Emergent-managed) alongside JWT
- Rich product image gallery (multiple images with zoom)
- Abandoned cart recovery
- Wishlist and Recently Viewed
- Inventory low-stock notifications
- Coupons UI (admin form, not JSON)
- Newsletter signup

### P2
- Multilingual (Telugu + Hindi)
- PWA/offline support
- Customer loyalty program / subscriptions
- Advanced analytics dashboard
- Reviews with verified-purchase moderation
- Field Journal author bio + rich media

## Config / credentials
- Admin: `admin@honique.local` / `Honique@Admin2026` (see `/app/memory/test_credentials.md`)
- Development payment: `cod_dev` (Payment Pending)
- Demo batch: `HF-DEMO-001` (visit `/trace/HF-DEMO-001`)

## Known limitations
- Guest orders trackable by order number alone. Recommend requiring email match if this becomes production-critical.
- Coupon logic supports percent/flat + min_order; expiry and usage caps not enforced.
- Stock decrement happens before order insert (rare failure could leave stock decremented); acceptable at current scale.
- Legal pages are placeholders — content needs to be supplied.
