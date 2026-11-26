# Digital Heroes — Commercial Web-to-Print E-Commerce Platform

Digital Heroes is an enterprise-grade web-to-print commercial printing platform built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS**, **Supabase (PostgreSQL 15 + RLS)**, **Fabric.js v6**, **Stripe**, **Sharp**, and **PDFKit**.

The platform powers six specialized printing divisions with dynamic multi-variable pricing, real-time in-browser artwork design, order management, prepress proof approval, automated RIP generation, UK VAT invoicing, and administrative controls.

---

## 1. Commercial Printing Divisions

Digital Heroes provides end-to-end configuration and production workflows across 6 specialized divisions:

1. **Labels & Stickers (`labels-stickers`):** Custom die-cut vinyl stickers, kiss-cut sticker sheets, holographic labels, and roll labels with gloss, matte, and soft-touch laminations.
2. **Race & Event Numbers (`race-event-numbers`):** Waterproof, tear-resistant Tyvek marathon bibs, cycling numbers with barcodes, and variable-data athlete names.
3. **MTB Bike Plate Boards (`mtb-boards`):** Heavy-duty rigid downhill bike number boards with zip-tie punch slots, impact resistance, and weatherproofing.
4. **Custom Stamps (`stamps`):** Self-inking office stamps, heavy-duty dater stamps, and pocket stamps with customizable ink pads and rubber dies.
5. **Trophies & Awards (`trophies`):** Laser-engraved crystal awards, metallic sports trophies, wooden plaques, and custom commemorative awards.
6. **Laser-Cut Acrylic & Wood (`laser-cut`):** Precision laser-cut architectural acrylic signage, custom wood business signs, and 3D layered corporate displays.

---

## 2. Key Architectural Features

- **Zero-Trust Instant Pricing Engine:** Client input is treated as untrusted. Server recalculates pricing based on exact custom surface area ($W \times H$), material base rates, finish multipliers, and 5 volume discount tiers. Exact integer pence math prevents rounding drift.
- **In-Browser Canvas Editor (Fabric.js v6):** Interactive vector and typography artwork designer with bleed lines, trim guides, layer management, image uploading, and JSON serialization.
- **Pre-Press Proof Workflow:** Operator-uploaded digital proofs with monotonic version numbering (`v1`, `v2`, etc.), customer change requests, audit timestamps, and automated prior-proof invalidation.
- **Automated Production RIP Engine:**
  - **300 DPI Rasters:** Precision pixel scaling via `sharp` for roll-to-roll and UV flatbed presses.
  - **Vector Print PDFs:** High-fidelity PDFs via `pdfkit` with +3.0mm bleed margins, guillotine trim crop marks, and slug metadata.
  - **Variable-Data CSV Manifests:** Dynamic sequence generator with shrink-to-fit typography calculations for runner bibs.
- **Strict Production Eligibility Gate:** Double-lock security gate requiring both `paid` order status and customer `approved` proof before physical production dispatch.
- **Stripe Payments & Webhook Idempotency:** Secure checkout with webhook signature verification, atomic state transitions, and defense against duplicate deliveries via `stripe_processed_events`.
- **Statutory UK VAT Invoicing:** Automated PDF invoice generation (`DH-INV-YYYY-XXXXXX`) complying with HMRC regulations (20% standard rate breakdown, registered company details).
- **Enterprise Security & Row Level Security (RLS):** All 11 PostgreSQL tables enforced with strict tenant isolation. Four private storage buckets with time-limited (1-hour) signed URLs. Service-role key isolated strictly to server environments.

---

## 3. Quick Start & Local Setup

### Prerequisites
- **Node.js:** v20.x or higher
- **Package Manager:** `npm`
- **Database:** Supabase project or local Supabase CLI instance
- **Payment Gateway:** Stripe account in Test Mode

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/your-org/digital-heroes-prt.git
cd digital-heroes-prt
npm.cmd install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and populate the values:
```bash
cp .env.example .env.local
```

Key variables required:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SITE_NAME="Digital Heroes"
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=placeholder-user
SMTP_PASS=placeholder-pass
EMAIL_FROM="Digital Heroes <orders@digitalheroes.example>"
```

### 3. Apply Supabase Database Migrations
Run the 10 migrations located in `supabase/migrations/` sequentially via the Supabase SQL Editor or Supabase CLI:
```bash
# Using Supabase CLI:
supabase db push
```

### 4. Run the Development Server
```bash
npm.cmd run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Production Build & Validation
```bash
# Type check without emitting files
npx.cmd tsc --noEmit

# Compile production Next.js build
npm.cmd run build
```

---

## 4. Test Suites & Verification Scripts

The application includes automated test suites covering all phases:

```bash
# Pricing & Volume Tier Engine (Phase 4)
npx.cmd tsx scripts/verify-pricing.ts

# In-Browser Fabric.js Canvas Editor (Phase 5)
npx.cmd tsx scripts/verify-editor.ts

# Shopping Cart, Validation & Order Creation (Phase 6)
npx.cmd tsx scripts/verify-cart-checkout.ts

# Customer Account Portal & Order History (Phase 7)
npx.cmd tsx scripts/verify-phase7-dashboard.ts

# Pre-press Proof Versioning & Customer Sign-off (Phase 8)
npx.cmd tsx scripts/verify-phase8-proofs.ts

# Administrator Portal & Role-Based Access Control (Phase 9)
npx.cmd tsx scripts/verify-phase9-admin.ts

# Production RIP Engine: 300 DPI PNG, PDF Bleed, CSV Manifest (Phase 10)
npx.cmd tsx scripts/verify-phase10-production.ts

# Stripe Checkout, Webhooks, Idempotency & VAT Invoices (Phase 11)
npx.cmd tsx scripts/verify-phase11-payments.ts

# Master End-to-End System Audit (Phase 12)
npx.cmd tsx scripts/verify-phase12-e2e.ts
```

All 9 test suites pass **100% green** across 140 individual test assertions.

---

## 5. Complete Documentation Suite

Detailed operational, architectural, and deployment documentation is available in the `docs/` directory:

- [docs/TESTING.md](file:///d:/Digital-hero-prt/docs/TESTING.md) — Comprehensive QA report, 25-step customer journey matrix, administrator workflows, and security audit.
- [docs/DEPLOYMENT.md](file:///d:/Digital-hero-prt/docs/DEPLOYMENT.md) — Production deployment instructions for Vercel, Supabase, and Stripe in live environments.
- [docs/ADMIN-GUIDE.md](file:///d:/Digital-hero-prt/docs/ADMIN-GUIDE.md) — Administrator guide for store managers, pre-press operators, and production staff.
- [docs/HANDOVER.md](file:///d:/Digital-hero-prt/docs/HANDOVER.md) — Final handover document covering system architecture, routing directory, test credentials, and Stripe live cutover.

---

## 6. Directory Structure Overview

```
digital-heroes-prt/
├── app/                              # Next.js 15 App Router directory
│   ├── (auth)/                       # Authentication routes (login, register, reset)
│   ├── (customer)/                   # Customer account routes (orders, designs, profile)
│   ├── (store)/                      # Public catalogue & division storefront
│   ├── account/                      # Customer portal (addresses, orders, proofs)
│   ├── admin/                        # Administrator management portal
│   │   ├── orders/                   # Order pipeline & detail views
│   │   ├── payments/                 # Financial ledger & VAT invoices
│   │   ├── production/               # Production jobs & RIP generators
│   │   └── proofs/                   # Pre-press proof approval queue
│   ├── api/                          # Server API routes
│   │   ├── cart/validate/            # Server-side cart recalculation
│   │   ├── pricing/calculate/        # Canonical pricing endpoint
│   │   └── webhooks/stripe/          # Stripe webhook handler
│   ├── cart/                         # Shopping cart review page
│   └── checkout/                     # Checkout, success, and cancelled recovery
├── components/                       # Modular UI components
│   ├── cart/                         # Cart drawer, items, and price summary
│   ├── checkout/                     # Address capture, Stripe button, retry
│   ├── configurator/                 # Live dynamic pricing configurator
│   ├── editor/                       # Fabric.js canvas artwork editor
│   ├── layout/                       # Header, navigation, footer, division bar
│   ├── orders/                       # Customer and admin order card views
│   ├── proofs/                       # Proof viewer and approval modals
│   └── ui/                           # Base design system primitives (buttons, modals)
├── config/                           # Business configurations
│   ├── divisions.ts                  # 6 commercial printing divisions
│   └── products.ts                   # 24 catalogue products & specifications
├── docs/                             # Project documentation suite
│   ├── ADMIN-GUIDE.md                # Operations & administrative manual
│   ├── DEPLOYMENT.md                 # Production deployment & Vercel guide
│   ├── HANDOVER.md                   # System handover & Stripe cutover guide
│   └── TESTING.md                    # QA verification matrix & test results
├── lib/                              # Core business logic & server libraries
│   ├── auth/                         # Supabase authentication helpers
│   ├── email/                        # Nodemailer templates & service
│   ├── invoices/                     # PDFKit statutory VAT invoice generator
│   ├── pricing/                      # Instant pricing engine & tier math
│   ├── production/                   # RIP generators (Sharp, PDFKit, PapaParse)
│   ├── proofs/                       # Proof versioning & approval helpers
│   ├── stripe/                       # Stripe Checkout & server actions
│   └── supabase/                     # Client, server, and service-role SDK instances
├── scripts/                          # Automated verification test suites (Phases 4–12)
├── supabase/migrations/              # 10 sequential PostgreSQL schema migrations
├── types/                            # Strict TypeScript definitions
├── next.config.ts                    # Next.js configuration & serverExternalPackages
├── vercel.json                       # Vercel deployment & security headers
└── package.json                      # Dependencies and npm scripts
```

---

## 7. License & Rights

Digital Heroes Web-to-Print Platform &copy; 2026. All rights reserved.
