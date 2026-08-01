# Honique Farms — PRD & Development Log

## Original problem statement
Turn the existing Honique Farms project into a production-ready, admin-managed website combining Shop, Learn, Trace, real founder story, sustainability and future expansion — with the real product line, real contact info, real address, real founder, and a CMS/Admin practical for a non-technical owner. Preserve the current premium natural design.

## Architecture
- **Frontend**: React 19 + React Router 7 + Tailwind 3 + shadcn/ui + Framer Motion + Sonner + Axios
- **Backend**: FastAPI + Motor (async MongoDB) + Pydantic 2 + slowapi + PyJWT + bcrypt
- **Database**: MongoDB, db `honique_farms`
- **Auth**: JWT httpOnly cookies (secure, samesite=none), brute-force lockout, rate limits
- **Design tokens**: Bone / Bark / Moss / Amber / Sand; Cormorant Garamond + Outfit + JetBrains Mono

## Brand facts (single source of truth, editable via Site Settings)
- Business: Honique Farms (Proprietorship)
- Founder: Sai Tharun Kunjam
- Tagline: "From Nature, With Care." · Honey campaign: "Hive to Home."
- Brand pillars: Apiculture • Organic Farming • Sustainability
- Homepage headline: "Don't Just Trust the Label. See the Journey."
- Phone / WhatsApp: 8500001065 · Email: honiquefarms@gmail.com · Instagram: @thehonique
- Address: Addateegala, East Agency, Polavaram District, Andhra Pradesh — 533428
- Support hours: 9 AM–6 PM, Mon–Sun
- Free-shipping threshold: ₹1000 (editable)

## Current products (available for purchase)
- Multiflora Honey — 120g₹110 · 225g₹200 · 500g₹400 · 1kg₹800 (Apis mellifera, honey extractor, traditional filtration, no heat)
- Tulasi Flora Honey — 120g₹120 · 225g₹220 · 500g₹450 · 1kg₹900 (colonies positioned near Tulasi; double filtration)
- Wild Forest Honey — 500g₹500 · 1kg₹1000 (native forest honey foragers; comb pressed; ≥1 month settling)

## Coming soon (visible on Shop, not purchasable — server enforced)
- Mahua Honey · Karanj Honey

## What's been implemented (2026-02-01 — this session)
- Full seed replacement with real Honique Farms data (products, contact, address, founder, hours, brand pillars, tagline)
- New homepage with all 11 sections from the spec (hero, current collection, why, hive-to-home, natural variation, meet-the-bees/flora, challenges, responsible wild honey, learn, trace, vision, myths)
- New Our Story (founder + transparency principle) · New Sustainability (colony-first) · New Contact (with click-to-call/email/WhatsApp/Instagram) · New Vision page (`/vision`)
- Footer rebuilt to render all real contact info from Site Settings
- Product page handles coming-soon status (no Buy button, no empty variant picker; blocks server-side too)
- Backend: `is_purchasable`/`availability` fields + server-side purchase block for coming_soon
- Free-shipping threshold read from Site Settings (with paise-safe fallback)
- New collections in Admin: lab-reports, certifications, reviews
- All 31 backend tests still pass; new coming-soon block verified
- Idempotent seed respects Admin edits (skips records with `is_demo: false`)

## Prioritized backlog
### P0 — Production blockers
1. Payment gateway (Razorpay/Stripe) — checkout still `payment_pending`/dev COD
2. Transactional email (Resend) — no order emails yet
3. Rotate `JWT_SECRET`; add real production admin (current `admin@honique.local` is dev only)
4. Real legal policies (privacy, terms, shipping, returns) + remove `noindex`
5. Media manager & object storage — Admin currently pastes URLs
6. Set `SKIP_SEED=1` on production backend
7. Founder photo upload

### P1 — Post-launch
- Verified-purchase reviews UI (model stubbed)
- QR-label generator for jars → `/trace/{code}`
- Structured Admin editors for every collection (currently JSON-driven for most)
- Preview mode for drafts
- Telugu localization
- SMS notifications, subscriptions, loyalty
- Advanced dashboard analytics
- Homepage section CMS (drag-to-reorder)

### P2 — Nice to have
- Rich-text editor
- Real-time inventory alerts
- Native app / PWA
