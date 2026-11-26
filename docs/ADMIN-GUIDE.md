# Digital Heroes Web-to-Print Platform — Administrator & Operations Guide

This guide provides complete instructions for store managers, pre-press technicians, and production operators managing the Digital Heroes commercial web-to-print platform.

---

## 1. Accessing the Administration Portal

The Administration Portal is located at `/admin`.

### Role-Based Access Control (RBAC)
Access to the `/admin` route hierarchy is governed by strict server-side middleware and layout checks:
1. The user must be authenticated via Supabase Auth.
2. The user's record in `public.profiles` must have `role = 'admin'`.

Non-admin customers attempting to navigate to `/admin` are redirected to the homepage (`/`) or customer dashboard (`/account/orders`).

### Elevating a User to Admin
To grant administrator access to a staff member:
1. Have the user create an account via `/auth/register`.
2. In the Supabase Dashboard, navigate to **Table Editor > profiles**.
3. Locate the user's email or UUID.
4. Update the `role` column from `'customer'` to `'admin'`.
5. The user will immediately gain full administrative privileges on their next page load.

---

## 2. Admin Dashboard & Real-Time KPIs

Accessible at `/admin` and `/admin/dashboard`, the operational dashboard surfaces live performance indicators:

- **Total Revenue (Net & Gross):** Sum of all paid orders across all six commercial printing divisions.
- **Active Orders Queue:** Count of orders currently in `paid`, `artwork`, or `proof_pending` states.
- **Pending Proofs:** Count of proofs awaiting customer approval or operator revision.
- **Production Queue:** Count of approved line items ready for or currently undergoing print and finishing.
- **Recent Order Stream:** Instant visibility into the last 10 placed orders with customer names and division badges.

---

## 3. Order Management & Lifecycle Progression

Located at `/admin/orders`, this interface enables full lifecycle management across the print pipeline.

### Order Pipeline States
```
pending --------> paid --------> artwork --------> proof_pending --------> approved --------> production --------> dispatched --------> completed
   |               |                |                  |                                        |
   +---------------+----------------+------------------+----------------------------------------+---> cancelled
```

### Inspecting an Order (`/admin/orders/[id]`)
Clicking on any order reveals the full order specification:
1. **Header Details:** Order number, placed date, customer name, email, phone, and delivery address.
2. **Line Item Specifications:**
   - Product name and division badge.
   - Exact custom dimensions ($W \times H$ in millimeters).
   - Selected material, finish, shape, and variable-data parameters.
   - Quantity, unit price at time of order, subtotal, and tax.
3. **Artwork Preview & Download:** High-resolution preview of customer-uploaded or Fabric.js-saved artwork.
4. **Order Status Mutator:** Dropdown enabling staff to advance order status (e.g. from `paid` to `artwork`, or `production` to `dispatched` with tracking number).
5. **Audit Event Log:** Chronological timeline recording every status change, email dispatch, and payment event with user attribution and timestamp.

---

## 4. Pre-press Proof Generation & Customer Approval

Commercial print requires explicit proof sign-off prior to running physical presses. The proof workflow is managed at `/admin/orders/[id]/proofs` and `/admin/proofs`.

### Uploading a Pre-press Proof
1. Pre-press technicians prepare a print proof PDF or composite image showing artwork positioned within cut/bleed lines.
2. Under the order's **Proofs** tab, click **Upload New Proof**.
3. Select the proof file (PDF or PNG) and attach operator notes (e.g., *"Bleed verified at 3mm. CMYK profile converted to FOGRA39. Please verify spelling and finish specifications."*).
4. Click **Publish Proof**.

### Monotonic Versioning & Automated Invalidation
- The first proof published is automatically designated version `1` (`v1`).
- If a customer requests revisions (e.g., *"Please enlarge logo by 10%"*), the operator uploads a revised file, which automatically increments to `v2`.
- Any prior proofs are immediately marked as `superseded` or `rejected`. Only the latest active proof can be approved.
- Publishing a proof automatically transitions the order state to `proof_pending` and dispatches an alert email to the customer with a direct review link (`/account/orders/[orderNumber]/proofs`).

### Inspecting Customer Sign-off
When the customer approves the proof, the system records:
- Customer digital signature / confirmation name.
- Explicit approval timestamp (ISO UTC).
- IP address and user agent metadata.
- Automatic transition of order to `approved` state.

---

## 5. Production Management & RIP Generation

Located at `/admin/production` and `/admin/production/jobs/[id]`, the Production Portal bridges the web application with digital presses, UV flatbed printers, laser cutters, and cutting plotters.

### Strict Production Eligibility Gate
To prevent accidental press runs of unpaid or unapproved orders, the production engine enforces a double-lock eligibility rule:
$$\text{Production Eligible} \iff (\text{Order Status} = \text{'paid'}) \land (\text{Proof Status} = \text{'approved'})$$

Line items failing either condition are visually flagged with status warnings and blocked from dispatch to the RIP queue.

### Generating Print-Ready RIP Files
Operators can trigger three automated raster and vector output formats:

#### 1. 300 DPI High-Resolution Raster PNG
- **Engine:** `sharp`
- **Output:** Native 300 DPI RGB/CMYK raster image scaled exactly to real-world millimeters:
  $$\text{Pixel Width} = \text{round}\left(\frac{\text{Width mm}}{25.4} \times 300\right)$$
  $$\text{Pixel Height} = \text{round}\left(\frac{\text{Height mm}}{25.4} \times 300\right)$$
- **Target Presses:** Roland / Mimaki roll-to-roll vinyl printers, flatbed UV printers.

#### 2. Vector PDF with 3mm Bleed, Crop Marks & Slugs
- **Engine:** `pdfkit`
- **Output:** Press-ready PDF including:
  - Trim box set to exact product dimensions.
  - Bleed box extended by +3.0mm on all four sides.
  - Trim crop corner marks for guillotine cutters.
  - Information slug margin showing: Order Number, Customer Name, Division, Material, Finish, and Quantity.
- **Target Presses:** Digital presses, commercial guillotines, flatbed digital cutters (Zünd / Kongsberg).

#### 3. Variable-Data CSV Manifest (Race Numbers & Barcodes)
- **Engine:** `papaparse` + dynamic typography engine.
- **Output:** Structured CSV manifest containing:
  - Sequential number sequences (e.g. 1 to 500).
  - Variable runner names and emergency contact details.
  - Dynamic `shrink-to-fit` font sizes (pt) computed so long names never clip outside bib borders.
- **Target Software:** CorelDRAW, InDesign Data Merge, BarTender.

### Production Job Status Lifecycle
Operators advance job tickets through production stages:
- `queued` $\rightarrow$ `ripped` $\rightarrow$ `printing` $\rightarrow$ `finishing` $\rightarrow$ `shipped`

---

## 6. Financial Ledger & Statutory VAT Invoices

Located at `/admin/payments`, this module provides full audit visibility over Stripe transactions and UK tax compliance.

### Transaction Ledger Features
- **Stripe Reconciliation:** Direct cross-referencing between Digital Heroes internal order numbers (`DH-YYYY-XXXXXX`) and Stripe PaymentIntent IDs (`pi_...`) or Checkout Session IDs (`cs_...`).
- **Financial Breakdown:** Subtotal (Net), VAT (20.0%), Shipping, and Grand Total.
- **Search & Filter:** Search by customer email, order number, Stripe reference, or date range.

### Downloading Statutory UK VAT Invoices
Every completed order automatically generates an official PDF VAT invoice:
- Sequential invoice numbering: `DH-INV-YYYY-XXXXXX`.
- Digital Heroes registered company header, VAT registration number (`GB 123 4567 89`), and contact details.
- Itemized product line items with quantities, net unit prices, and line subtotals.
- Statutory UK VAT summary breakdown table:
  - 20.0% Standard Rate Net Base
  - 20.0% Standard Rate VAT Amount
  - Total Gross Due
- Downloadable directly by administrators from `/admin/payments` and `/admin/orders/[id]` via secure, short-lived signed URLs.

---

## 7. Customer Directory & Audit Logging

### Customer Directory (`/admin/customers`)
- Search customer accounts by name or email.
- View lifetime value (LTV), total orders placed, registration date, and saved shipping addresses.
- Direct link to inspect all orders placed by that customer.

### Activity & Audit Log (`/admin/activity`)
The platform maintains an immutable audit log recording:
- Administrative status overrides.
- Pre-press proof uploads, approvals, and rejections.
- Production RIP generation events.
- Transactional email dispatch history from `public.email_notifications` (recipient, template type, subject, timestamp, and status).
