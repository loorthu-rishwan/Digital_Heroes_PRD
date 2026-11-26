-- ==============================================================================
-- DIGITAL HEROES WEB-TO-PRINT PLATFORM
-- Initial Database Migration (Foundational Schema)
-- Version: 1.0 (March 2026)
-- Target: Supabase (PostgreSQL 15+)
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. USER PROFILES & ROLES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    full_name TEXT,
    company_name TEXT,
    phone TEXT,
    billing_address JSONB,
    shipping_address JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Index for role-based queries
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- ------------------------------------------------------------------------------
-- 2. PRODUCT DIVISIONS (The 6 Core Print Divisions)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_divisions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    tagline TEXT,
    description TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    features TEXT[] NOT NULL DEFAULT '{}',
    lead_time_days INTEGER NOT NULL DEFAULT 3,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_product_divisions_slug ON public.product_divisions(slug);

-- ------------------------------------------------------------------------------
-- 3. PRODUCTS (Parameter-driven, dynamic sizing)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    division_id UUID NOT NULL REFERENCES public.product_divisions(id) ON DELETE RESTRICT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT,
    min_quantity INTEGER NOT NULL DEFAULT 1,
    max_quantity INTEGER,
    min_width_mm NUMERIC(8, 2) NOT NULL DEFAULT 10.0,
    max_width_mm NUMERIC(8, 2) NOT NULL DEFAULT 2000.0,
    min_height_mm NUMERIC(8, 2) NOT NULL DEFAULT 10.0,
    max_height_mm NUMERIC(8, 2) NOT NULL DEFAULT 2000.0,
    base_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    price_per_sq_mm NUMERIC(10, 6) NOT NULL DEFAULT 0.000000,
    volume_discount_tier JSONB NOT NULL DEFAULT '[]'::jsonb,
    allow_variable_data BOOLEAN NOT NULL DEFAULT false,
    bleed_mm NUMERIC(4, 2) NOT NULL DEFAULT 2.0,
    safe_zone_mm NUMERIC(4, 2) NOT NULL DEFAULT 3.0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_products_division_id ON public.products(division_id);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);

-- ------------------------------------------------------------------------------
-- 4. PRODUCT OPTIONS (Materials, finishes, adhesives, mounts)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_options (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    option_type TEXT NOT NULL, -- 'material', 'finish', 'adhesive', 'corner', 'ink_color', 'mount'
    name TEXT NOT NULL,
    sku_modifier TEXT,
    price_multiplier NUMERIC(6, 4) NOT NULL DEFAULT 1.0000,
    price_flat_adder NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    is_default BOOLEAN NOT NULL DEFAULT false,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_product_options_product_id ON public.product_options(product_id);

-- ------------------------------------------------------------------------------
-- 5. DESIGNS (Web-to-print artwork states)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.designs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    canvas_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    preview_url TEXT,
    width_mm NUMERIC(8, 2) NOT NULL,
    height_mm NUMERIC(8, 2) NOT NULL,
    bleed_mm NUMERIC(4, 2) NOT NULL DEFAULT 2.0,
    safe_zone_mm NUMERIC(4, 2) NOT NULL DEFAULT 3.0,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'saved', 'ordered', 'archived')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_designs_user_id ON public.designs(user_id);
CREATE INDEX IF NOT EXISTS idx_designs_product_id ON public.designs(product_id);

-- ------------------------------------------------------------------------------
-- 6. DESIGN ELEMENTS (Individual objects for fitting & variable placeholders)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.design_elements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    design_id UUID NOT NULL REFERENCES public.designs(id) ON DELETE CASCADE,
    element_type TEXT NOT NULL CHECK (element_type IN ('text', 'image', 'shape', 'barcode', 'variable_placeholder')),
    properties JSONB NOT NULL DEFAULT '{}'::jsonb,
    layer_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_design_elements_design_id ON public.design_elements(design_id);

-- ------------------------------------------------------------------------------
-- 7. ORDERS (Pipeline: quote -> order -> artwork -> proof -> production -> completed)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number TEXT NOT NULL UNIQUE,
    customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'quote' CHECK (status IN ('quote', 'order', 'artwork', 'proof', 'production', 'completed', 'cancelled')),
    total_ex_tax NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_inc_tax NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    currency TEXT NOT NULL DEFAULT 'USD',
    shipping_method TEXT,
    shipping_address JSONB,
    billing_address JSONB,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON public.orders(order_number);

-- ------------------------------------------------------------------------------
-- 8. ORDER ITEMS (Product, dimensions, options, saved design reference)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    design_id UUID REFERENCES public.designs(id) ON DELETE SET NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    width_mm NUMERIC(8, 2) NOT NULL,
    height_mm NUMERIC(8, 2) NOT NULL,
    selected_options JSONB NOT NULL DEFAULT '{}'::jsonb,
    unit_price NUMERIC(10, 2) NOT NULL,
    line_total NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);

-- ------------------------------------------------------------------------------
-- 9. PROOFS (Version-controlled approvals: v1, v2...)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.proofs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    order_item_id UUID NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL DEFAULT 1,
    proof_image_url TEXT NOT NULL,
    pdf_preview_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'revision_requested')),
    customer_feedback TEXT,
    approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_proofs_order_id ON public.proofs(order_id);
CREATE INDEX IF NOT EXISTS idx_proofs_item_version ON public.proofs(order_item_id, version_number);

-- ------------------------------------------------------------------------------
-- 10. PAYMENTS (Transactional records)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
    provider TEXT NOT NULL DEFAULT 'stripe',
    payment_intent_id TEXT,
    amount NUMERIC(10, 2) NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
    receipt_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_intent_id ON public.payments(payment_intent_id);

-- ------------------------------------------------------------------------------
-- 11. PRODUCTION FILES (High-res RIP outputs, unlocked only on proof approval)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.production_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    order_item_id UUID NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
    file_type TEXT NOT NULL CHECK (file_type IN ('print_pdf_hires', 'cut_contour_dxf', 'csv_merged_zip', 'preview_png')),
    file_name TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    file_size_bytes BIGINT,
    dpi INTEGER NOT NULL DEFAULT 300,
    bleed_mm NUMERIC(4, 2) NOT NULL DEFAULT 2.0,
    is_unlocked BOOLEAN NOT NULL DEFAULT false,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_production_files_order_id ON public.production_files(order_id);
CREATE INDEX IF NOT EXISTS idx_production_files_unlocked ON public.production_files(is_unlocked);

-- ------------------------------------------------------------------------------
-- 12. ORDER EVENTS (Audit log / Timeline tracking)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    event_type TEXT NOT NULL,
    old_status TEXT,
    new_status TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_order_events_order_id ON public.order_events(order_id);

-- ------------------------------------------------------------------------------
-- 13. VARIABLE DATA JOBS (CSV-based race bibs, batch numbering)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.variable_data_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    order_item_id UUID NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
    csv_storage_path TEXT NOT NULL,
    total_rows INTEGER NOT NULL DEFAULT 0,
    processed_rows INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
    column_mapping JSONB NOT NULL DEFAULT '{}'::jsonb,
    output_archive_path TEXT,
    error_log TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_variable_data_jobs_order_id ON public.variable_data_jobs(order_id);

-- ------------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_elements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.variable_data_jobs ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles: Users can view & update their own profile; admins can view all
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

-- Product Catalog: Publicly readable by all
CREATE POLICY "Divisions are publicly readable" ON public.product_divisions
    FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Products are publicly readable" ON public.products
    FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Product options are publicly readable" ON public.product_options
    FOR SELECT USING (true);

-- Admin manage catalog
CREATE POLICY "Admins manage divisions" ON public.product_divisions
    FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage products" ON public.products
    FOR ALL USING (public.is_admin());
CREATE POLICY "Admins manage product options" ON public.product_options
    FOR ALL USING (public.is_admin());

-- Designs: Users manage their own designs
CREATE POLICY "Users view own designs" ON public.designs
    FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users create own designs" ON public.designs
    FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own designs" ON public.designs
    FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own designs" ON public.designs
    FOR DELETE USING (auth.uid() = user_id);

-- Orders: Customers view own orders; Admins view all
CREATE POLICY "Customers view own orders" ON public.orders
    FOR SELECT USING (auth.uid() = customer_id OR public.is_admin());
CREATE POLICY "Customers create own orders" ON public.orders
    FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "Admins manage all orders" ON public.orders
    FOR ALL USING (public.is_admin());

-- Order Items
CREATE POLICY "Customers view own order items" ON public.order_items
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_items.order_id AND orders.customer_id = auth.uid())
        OR public.is_admin()
    );

-- Proofs: Customers view & approve their own proofs; Admins full control
CREATE POLICY "Customers view own proofs" ON public.proofs
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.orders WHERE orders.id = proofs.order_id AND orders.customer_id = auth.uid())
        OR public.is_admin()
    );
CREATE POLICY "Customers approve own proofs" ON public.proofs
    FOR UPDATE USING (
        EXISTS (SELECT 1 FROM public.orders WHERE orders.id = proofs.order_id AND orders.customer_id = auth.uid())
    );

-- Production Files: STRICTLY internal/admin. Customers CANNOT access raw production files!
CREATE POLICY "Admins manage production files" ON public.production_files
    FOR ALL USING (public.is_admin());

-- Variable data jobs: Admin internal only
CREATE POLICY "Admins manage variable data jobs" ON public.variable_data_jobs
    FOR ALL USING (public.is_admin());
