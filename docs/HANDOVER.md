# Digital Heroes Web-to-Print Platform — Final Project Handover Document

This document serves as the formal handover specification for the **Digital Heroes Web-to-Print Platform**, summarizing system architecture, route directories, test credentials, production live-cutover procedures, and long-term maintenance instructions.

---

## 1. Executive Summary

Digital Heroes is an enterprise-grade commercial web-to-print e-commerce platform engineered specifically for six distinct printing divisions. The platform handles end-to-end commercial print operations: dynamic multi-parameter pricing with area and volume tier calculations, in-browser canvas artwork authoring, customer cart and checkout, pre-press proof review with monotonic versioning, automated raster/vector/CSV RIP generation, UK VAT statutory invoicing, and full role-based administration.

The project has achieved **100% completion across all 12 implementation phases**, validated by automated verification suites comprising 140 individual test assertions with zero failures.

---

## 2. Complete Application Route Directory

### 2.1 Public Storefront & Catalogue
| Route Path | Description & Functional Scope | Access Level |
|---|---|:---:|
| `/` | Store homepage: Hero banner, 6 commercial divisions, quick quote calculator, featured products, and customer testimonials. | Public |
| `/divisions` | Division directory: Comprehensive overview of all 6 commercial print divisions with specs. | Public |
| `/divisions/[slug]` | Division showcase: Filtered product listings belonging to the selected print division. | Public |
| `/products` | Master catalogue: Searchable, filterable catalogue of all 24 commercial print products. | Public |
| `/products/[slug]` | Product overview: High-res galleries, material specs, pricing matrices, and CTA buttons. | Public |
| `/products/[slug]/configure` | Dynamic Configurator: Real-time price calculation based on custom dimensions, materials, finishes, and quantities. | Public |
| `/products/[slug]/design` | In-Browser Editor: Fabric.js canvas artwork designer with bleed lines, text, shapes, and image upload. | Public |
| `/cart` | Shopping Cart: Review configured line items, edit quantities, inspect thumbnails, and subtotal calculation. | Public |
| `/checkout` | Checkout Page: Customer delivery address capture, server-side price recalculation, and payment launch. | Customer Auth / Guest |
| `/checkout/success` | Payment Confirmation: Displays order summary upon successful return from Stripe Checkout. | Public / Customer |
| `/checkout/cancelled` | Payment Cancelled: User-friendly recovery screen with direct "Retry Payment" functionality. | Public / Customer |

### 2.2 Customer Account & Order Management
| Route Path | Description & Functional Scope | Access Level |
|---|---|:---:|
| `/account` or `/dashboard` | Customer Account Dashboard: Quick links to active orders, saved designs, and addresses. | Customer Auth |
| `/account/orders` | Order History: List of all historical orders with statuses, dates, line items, and totals. | Customer Auth |
| `/account/orders/[orderNumber]` | Order Details: Full breakdown of order specs, line items, delivery status, and VAT invoice download. | Customer Auth |
| `/account/orders/[orderNumber]/proofs` | Proof Approval Interface: Review pre-press proofs, inspect operator notes, approve or request revisions. | Customer Auth |
| `/account/designs` | Saved Artwork Library: View, duplicate, edit, or re-order from previously saved Fabric.js canvas designs. | Customer Auth |
| `/account/addresses` | Address Book: Manage multiple billing and shipping addresses with default address selection. | Customer Auth |
| `/account/profile` | Profile Settings: Update account name, contact telephone, email preferences, and password. | Customer Auth |
| `/auth/login` | Customer Authentication: Sign-in via email and password. | Public |
| `/auth/register` | Customer Registration: New customer account creation with automatic profile trigger. | Public |
| `/auth/forgot-password` | Password Reset Request: Sends secure password reset link to user's email. | Public |
| `/auth/reset-password` | Password Reset Confirmation: Allows setting a new password via verification token. | Public |

### 2.3 Administrator & Pre-Press Operations Portal
| Route Path | Description & Functional Scope | Access Level |
|---|---|:---:|
| `/admin` or `/admin/dashboard` | Executive KPI Dashboard: Total revenue, active orders count, pending proofs, and production queue. | Administrator (`role='admin'`) |
| `/admin/orders` | Order Queue Management: Searchable, filterable table of orders across all pipeline stages. | Administrator (`role='admin'`) |
| `/admin/orders/[orderId]` | Order Inspection & Mutator: View raw specs, customer files, advance order state, and view audit trail. | Administrator (`role='admin'`) |
| `/admin/orders/[orderId]/proofs` | Pre-Press Proof Publisher: Upload PDF/PNG proofs, attach notes, generate monotonic `v1`/`v2` proofs. | Administrator (`role='admin'`) |
| `/admin/proofs` | Proof Operations Queue: Global list of all proofs pending operator upload or customer response. | Administrator (`role='admin'`) |
| `/admin/production` | Production Job Queue: Line items cleared by the double-lock gate (`paid` + `approved`). | Administrator (`role='admin'`) |
| `/admin/production/jobs/[jobId]` | Automated RIP Studio: Generate 300 DPI PNG, vector PDF with bleed/crop marks, or variable-data CSV. | Administrator (`role='admin'`) |
| `/admin/payments` | Financial Ledger & VAT Center: Stripe transaction ledger with instant statutory UK VAT invoice download. | Administrator (`role='admin'`) |
| `/admin/customers` | Customer Directory: Search customer accounts, view lifetime orders, and audit customer history. | Administrator (`role='admin'`) |
| `/admin/activity` | Audit Trail & Event Logs: Chronological history of administrative actions and email notifications. | Administrator (`role='admin'`) |

### 2.4 API Route Endpoints
| API Route | HTTP Method | Description & Security Policy |
|---|:---:|---|
| `/api/pricing/calculate` | `POST` | Server-side pricing calculation endpoint with strict input schema validation. |
| `/api/cart/validate` | `POST` | Recomputes pricing for all cart line items against canonical database rules. |
| `/api/designs/save` | `POST` | Saves Fabric.js canvas JSON and uploads preview to private `designs` bucket. |
| `/api/webhooks/stripe` | `POST` | Stripe webhook receiver with raw signature verification and idempotency defense. |

---

## 3. Technology Stack & Component Architecture

| Layer | Technology | Version | Purpose in Platform |
|---|---|:---:|---|
| **Frontend Framework** | Next.js (App Router) | `15.1.7` | Hybrid server/client rendering, nested layouts, streaming, and server actions |
| **UI Library** | React | `19.0.0` | Declarative component UI engine with modern hooks and transitions |
| **Styling & Design System** | Tailwind CSS + Lucide Icons | `3.4.17` | Utility-first CSS framework with custom commercial print theme and icon set |
| **Canvas Design Editor** | Fabric.js | `6.5.4` | HTML5 interactive canvas editor for vector shapes, typography, and image compositing |
| **Raster RIP Engine** | Sharp | `0.35.5` | High-performance C++ native image processor generating 300 DPI production rasters |
| **Vector PDF Engine** | PDFKit | `0.21.0` | Precision vector PDF generator for bleed margins, trim crop marks, and VAT invoices |
| **Variable-Data Engine** | PapaParse | `5.7.1` | CSV parsing and serialization engine for variable-data runner bib manifests |
| **Database & Auth** | Supabase (PostgreSQL 15) | `2.48.1` | Relational database with Row Level Security (RLS) and JWT authentication |
| **Object Storage** | Supabase Storage | `2.48.1` | 4 private storage buckets (`designs`, `proofs`, `production-files`, `invoices`) |
| **Payment Gateway** | Stripe SDK + Stripe.js | `17.6.0` | Stripe Checkout sessions, webhooks, integer pence math, and refund handling |
| **Transactional Email** | Nodemailer | `10.6.1` | Responsive branded HTML email templates for order events and proof approvals |
| **Language & Tooling** | TypeScript | `5.7.3` | Strict type checking across full database schema, pricing, and API payloads |

---

## 4. Test Accounts & Evaluation Credentials

For evaluating customer and administrator experiences, the following accounts can be created or elevated:

### 1. Customer Test Account
- **Role:** `customer`
- **Setup:** Register directly at `/auth/register` using any valid email format (e.g. `customer@digitalheroes.example`).
- **Capabilities:** Browse catalogue, configure products, design artwork, checkout via Stripe test mode, view orders, approve proofs, download VAT invoices.

### 2. Administrator Test Account
- **Role:** `admin`
- **Setup:**
  1. Register an account at `/auth/register` (e.g. `admin@digitalheroes.example`).
  2. Open Supabase Dashboard > **Table Editor** > `profiles`.
  3. Find the registered user and change `role` from `'customer'` to `'admin'`.
- **Capabilities:** Full access to `/admin`, order management, proof uploads, production RIP dispatch, financial ledger, and audit logs.

### 3. Stripe Test Card Details
When testing checkout on Stripe hosted pages:
- **Card Number:** `4242 4242 4242 4242`
- **Expiration:** Any future date (e.g. `12/28`)
- **CVC:** `123`
- **Postal Code:** Any UK postcode (e.g. `EC1A 1BB` or `SW1A 1AA`)

---

## 5. Live Stripe Payment Gateway Cutover Guide

When the client is ready to transition from **Stripe Test Mode** to **Live Production Processing**, follow this exact 5-step procedure:

### Step 1: Complete Stripe Account Verification
1. Ensure the business legal entity, bank payout details, and UK VAT registration numbers are verified in the [Stripe Dashboard](https://dashboard.stripe.com).

### Step 2: Retrieve Live API Keys
1. In Stripe Dashboard, toggle the switch from **Test Mode** to **Live Mode**.
2. Navigate to **Developers > API Keys**:
   - Copy **Live Secret Key**: starts with `sk_live_...`
   - Copy **Live Publishable Key**: starts with `pk_live_...`

### Step 3: Register Production Webhook Endpoint
1. In Live Mode, navigate to **Developers > Webhooks > Add destination**.
2. Set Endpoint URL to:
   ```
   https://your-production-domain.co.uk/api/webhooks/stripe
   ```
3. Subscribe to the 3 production events:
   - `checkout.session.completed`
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
4. Click **Add destination** and reveal the live signing secret: starts with `whsec_...`

### Step 4: Update Vercel Production Environment Variables
Update the production secrets in Vercel under **Project Settings > Environment Variables**:
- `STRIPE_SECRET_KEY` = `sk_live_...`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` = `pk_live_...`
- `STRIPE_WEBHOOK_SECRET` = `whsec_...`

*Do not change the Preview or Development environment variables; leave them with `sk_test_...` to allow continuous staging testing.*

### Step 5: Trigger Vercel Production Redeployment
1. Go to **Deployments** in Vercel.
2. Select the latest production commit, click `...` and choose **Redeploy**.
3. Conduct a live end-to-end smoke test using a real credit card for a £1.00 test product, verify payment receipt in Stripe, verify order transition to `paid`, and verify instant automated VAT invoice generation.

---

## 6. Long-Term Maintenance & Operational Guidance

### Database Backups
- Supabase provides automated daily backups with 7-day retention (Point-in-Time Recovery on Pro tiers).
- Prior to executing schema updates or bulk product catalogue imports, execute a manual backup via `pg_dump`.

### Storage Bucket Retention & Archiving
- Files in `production-files` (300 DPI rasters and large PDFs) may consume substantial storage over high-volume operations.
- Recommended policy: Archive completed production job files older than 90 days to cold storage (e.g. AWS S3 Glacier) while retaining `designs` and `invoices` indefinitely.

### Monitoring & Alerts
- **Vercel Analytics & Speed Insights:** Monitor Core Web Vitals and 500 error rates.
- **Stripe Webhook Health:** Set up email alerts in Stripe for any failed webhook delivery attempts.
- **Email Delivery Logs:** Regularly inspect the `public.email_notifications` table in Supabase to monitor bounce rates and delivery timestamps.
