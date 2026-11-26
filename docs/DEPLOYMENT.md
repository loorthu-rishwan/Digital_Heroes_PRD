# Digital Heroes Web-to-Print Platform — Production Deployment Guide

This guide details the end-to-end production deployment process for the Digital Heroes Web-to-Print platform using **Vercel** (Next.js 15 App Router frontend and API routes), **Supabase** (PostgreSQL, Auth, and Private Storage), and **Stripe** (Checkout and Webhook processing).

---

## 1. System Architecture & Prerequisites

The platform is designed as a cloud-native, serverless web-to-print application:

```
[ Customer Browser ]   ---- HTTPS ---->  [ Vercel Edge / Node.js Engine ]
[ Stripe Checkout  ]   <--- Webhook ---  [ Next.js 15 App Router Routes ]
                                                    |
                                      +-------------+-------------+
                                      |                           |
                                      v                           v
                           [ Supabase Database ]       [ Private Storage Buckets ]
                           (PostgreSQL 15 + RLS)       (designs, proofs, invoices,
                                                        production-files)
```

### Required Provider Accounts
1. **GitHub / GitLab / Bitbucket** account hosting the `digital-heroes-prt` repository.
2. **Vercel** account (Pro or Hobby).
3. **Supabase** account (Free or Pro tier).
4. **Stripe** account (Activated in Test Mode for evaluation).
5. **SMTP Provider** (e.g. SendGrid, Mailgun, Postmark, or AWS SES for transactional emails).

---

## 2. Supabase Production Setup

### Step 2.1: Create New Supabase Project
1. Log in to [Supabase Console](https://supabase.com/dashboard).
2. Click **New Project**, choose your organization, name the project `digital-heroes-prod`, set a strong database password, and select your target region (e.g., `London (eu-west-2)` for UK operations).

### Step 2.2: Apply Database Migrations
Run the 10 migrations sequentially in the Supabase SQL Editor (or using Supabase CLI via `supabase db push`):

1. `supabase/migrations/20260301000000_initial_schema.sql` — Profiles, roles, audit triggers.
2. `supabase/migrations/20260302000000_phase2_schema_and_seeds.sql` — Base enum types, core schemas.
3. `supabase/migrations/20260302000001_storage_setup.sql` — Storage bucket configuration & RLS policies.
4. `supabase/migrations/20260303000000_seed_catalogue_and_pricing.sql` — 6 divisions, 24 catalogue products, pricing matrices.
5. `supabase/migrations/20260304000000_orders_and_checkout.sql` — `orders`, `order_items`, `order_events`.
6. `supabase/migrations/20260305000000_customer_dashboard_and_addresses.sql` — `customer_addresses`, user preference schema.
7. `supabase/migrations/20260306000000_proofs_and_approvals.sql` — `proofs`, revision notes, monotonic versioning.
8. `supabase/migrations/20260307000000_admin_and_customer_management.sql` — Admin views, customer activity indices.
9. `supabase/migrations/20260308000000_production_management.sql` — `production_jobs`, print specifications, RIP queue.
10. `supabase/migrations/20260309000000_payments_invoices_emails.sql` — `stripe_processed_events`, `email_notifications`.

### Step 2.3: Verify Private Storage Buckets
Ensure the following 4 private storage buckets are initialized in **Storage > Buckets**:
- `designs` — Private bucket storing user-saved Fabric.js canvas JSON and raster previews.
- `proofs` — Private bucket storing pre-press operator PDF/PNG proof files.
- `production-files` — Private bucket storing 300 DPI RIP files, vector PDFs, and variable-data CSVs.
- `invoices` — Private bucket storing statutory VAT invoices (`DH-INV-YYYY-XXXXXX`).

*Note:* All buckets must have **Public Access = Disabled**. The application serves files strictly via short-lived (1-hour) signed URLs.

### Step 2.4: Supabase Authentication Configuration
1. Go to **Authentication > URL Configuration**.
2. Set **Site URL** to: `https://your-vercel-domain.vercel.app` (or custom domain).
3. Under **Redirect URLs**, add:
   - `https://your-vercel-domain.vercel.app/auth/callback`
   - `http://localhost:3000/auth/callback` (for local development)
4. In **Authentication > Email Templates**, adjust branding as required.

---

## 3. Stripe Payment Gateway Setup

### Step 3.1: Obtain Stripe API Keys
1. Log in to the [Stripe Dashboard](https://dashboard.stripe.com).
2. Toggle into **Test Mode** (orange badge in top right).
3. Navigate to **Developers > API Keys**:
   - Copy **Publishable key** (`pk_test_...`)
   - Copy **Secret key** (`sk_test_...`)

### Step 3.2: Configure Webhook Endpoint
1. Go to **Developers > Webhooks > Add destination**.
2. Set **Endpoint URL** to:
   ```
   https://your-vercel-domain.vercel.app/api/webhooks/stripe
   ```
3. Under **Select events to listen to**, choose:
   - `checkout.session.completed`
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
4. Click **Add destination**.
5. Reveal the **Signing secret** (`whsec_...`) and save it for Vercel configuration.

---

## 4. Vercel Deployment Configuration

### Step 4.1: Import Project into Vercel
1. Log in to [Vercel Dashboard](https://vercel.com).
2. Click **Add New > Project**, and select the `digital-heroes-prt` repository.
3. Configure project settings:
   - **Framework Preset:** Next.js
   - **Root Directory:** `./`
   - **Build Command:** `npm run build` (or `next build`)
   - **Output Directory:** `.next`
   - **Node.js Version:** `20.x` or higher

### Step 4.2: Environment Variables Configuration
Configure the following environment variables in Vercel under **Settings > Environment Variables**:

| Variable Name | Required Scope | Description / Example Value |
|---|:---:|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Production & Preview | `https://xxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production & Preview | Public anonymous JWT key from Supabase API settings |
| `SUPABASE_SERVICE_ROLE_KEY` | Production & Preview (Server only) | Secret service-role key with administrative privileges |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Production & Preview | Stripe publishable key (`pk_test_...`) |
| `STRIPE_SECRET_KEY` | Production & Preview (Server only) | Stripe secret API key (`sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Production & Preview (Server only) | Stripe webhook signing secret (`whsec_...`) |
| `NEXT_PUBLIC_SITE_URL` | Production & Preview | `https://your-vercel-domain.vercel.app` (no trailing slash) |
| `NEXT_PUBLIC_SITE_NAME` | Production & Preview | `"Digital Heroes"` |
| `SMTP_HOST` | Production & Preview | e.g. `smtp.sendgrid.net` or `smtp.ethereal.email` |
| `SMTP_PORT` | Production & Preview | `587` |
| `SMTP_USER` | Production & Preview | SMTP account username |
| `SMTP_PASS` | Production & Preview | SMTP account password / API key |
| `EMAIL_FROM` | Production & Preview | `"Digital Heroes <orders@yourdomain.co.uk>"` |

### Step 4.3: Deploy
Click **Deploy**. Vercel will install dependencies, execute `next build`, and deploy edge functions.

---

## 5. Security & Build Optimizations

### External Server Packages (`next.config.ts`)
The platform uses high-performance CJS modules for raster rendering, PDF generation, and mail sending:
- `pdfkit` (Vector PDF proof and invoice generation)
- `sharp` (High-resolution 300 DPI RIP rasterization)
- `nodemailer` (SMTP transport)

These are explicitly declared in `next.config.ts`:
```typescript
const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['pdfkit', 'sharp', 'nodemailer'],
};
```
This prevents Webpack from attempting to bundle native binary modules at client build time.

### Security Headers (`vercel.json`)
Every HTTP response includes strict enterprise security headers:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY` (prevents clickjacking)
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

---

## 6. Post-Deployment Verification Checklist

Once deployed, complete this 7-step smoke test:

1. **Homepage & Navigation:**
   - [ ] Visit `https://your-domain.vercel.app/`
   - [ ] Verify 6 product divisions load with correct images and badge tags.
2. **Dynamic Configurator:**
   - [ ] Open `/products/custom-die-cut-stickers/configure`
   - [ ] Verify live price recalculates upon changing quantity (e.g., 100 -> 500) and dimensions.
3. **Canvas Editor:**
   - [ ] Launch `/products/custom-die-cut-stickers/design`
   - [ ] Add text and a shape, click "Save Design", ensure design is stored in `designs` bucket.
4. **Checkout & Stripe Redirect:**
   - [ ] Add item to cart, proceed to `/checkout`, enter shipping details, and click "Pay with Stripe".
   - [ ] Ensure seamless redirect to Stripe Checkout session.
5. **Webhook & Order Status Update:**
   - [ ] Complete payment in Stripe test mode with `4242 4242 4242 4242`.
   - [ ] In Stripe Dashboard > Webhooks, verify event `checkout.session.completed` delivered HTTP 200.
   - [ ] In Supabase `orders` table, verify order status transitioned from `pending` to `paid`.
6. **Customer Portal & VAT Invoice:**
   - [ ] Log in as customer, visit `/account/orders`, verify order card shows `Paid`.
   - [ ] Click "Download Invoice", verify statutory PDF invoice (`DH-INV-YYYY-XXXXXX`) downloads.
7. **Admin Portal & Production RIP:**
   - [ ] Log in as admin user, visit `/admin/production`.
   - [ ] Verify the paid order line item appears in the production queue.
   - [ ] Generate 300 DPI PNG, vector PDF, and CSV manifest. Download and verify file fidelity.

---

## 7. Rollback & Disaster Recovery Procedures

### Instant Vercel Rollback
If a defect is detected in a new release:
1. Go to **Vercel Dashboard > Project > Deployments**.
2. Locate the previous stable deployment.
3. Click the three dots `...` and select **Promote to Production**.
4. Traffic is rerouted instantly with zero downtime.

### Database Backup & Restore
1. Supabase automatically creates daily point-in-time backups (PITB).
2. For manual backup before major migrations:
   ```bash
   # Dump production schema and data
   pg_dump "postgres://postgres:[PASSWORD]@[HOST]:5432/postgres" > backup_$(date +%Y%m%d).sql
   ```
