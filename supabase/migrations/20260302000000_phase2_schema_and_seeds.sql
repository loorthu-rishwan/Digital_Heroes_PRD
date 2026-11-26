-- ==============================================================================
-- DIGITAL HEROES WEB-TO-PRINT PLATFORM
-- PHASE 2: Comprehensive Database Schema, Trigger, RLS, Storage & Seeds
-- Target: Supabase (PostgreSQL 15+)
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. PROFILES TABLE (Linked to auth.users)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL,
    phone TEXT,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- ------------------------------------------------------------------------------
-- 2. PRODUCT DIVISIONS TABLE (The 6 Core Print Divisions)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_divisions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    image_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_product_divisions_slug ON public.product_divisions(slug);
CREATE INDEX IF NOT EXISTS idx_product_divisions_active ON public.product_divisions(is_active);

-- ------------------------------------------------------------------------------
-- 3. PRODUCTS TABLE (Parameter-driven print items)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    division_id UUID NOT NULL REFERENCES public.product_divisions(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    base_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    is_active BOOLEAN NOT NULL DEFAULT true,
    configuration_schema JSONB NOT NULL DEFAULT '{}'::jsonb,
    pricing_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_products_division_id ON public.products(division_id);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products(is_active);

-- ------------------------------------------------------------------------------
-- 4. DESIGNS TABLE (Saved customer artwork & templates)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.designs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    canvas_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    preview_url TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'saved', 'ordered', 'archived')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_designs_user_id ON public.designs(user_id);
CREATE INDEX IF NOT EXISTS idx_designs_product_id ON public.designs(product_id);

-- ------------------------------------------------------------------------------
-- 5. ORDERS TABLE (Master order pipeline)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number TEXT NOT NULL UNIQUE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'quote' CHECK (status IN ('quote', 'order', 'artwork', 'proof', 'production', 'completed', 'cancelled')),
    subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    discount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    tax NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    currency TEXT NOT NULL DEFAULT 'USD',
    payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'authorized', 'paid', 'failed', 'refunded')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_number ON public.orders(order_number);

-- ------------------------------------------------------------------------------
-- 6. ORDER ITEMS TABLE (Individual configured products in order)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    design_id UUID REFERENCES public.designs(id) ON DELETE SET NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    line_total NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON public.order_items(product_id);

-- ------------------------------------------------------------------------------
-- 7. PROOFS TABLE (Version-controlled approvals)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.proofs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_item_id UUID NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
    version INTEGER NOT NULL DEFAULT 1,
    proof_file_url TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'revision_requested')),
    customer_feedback TEXT,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_proofs_order_item_id ON public.proofs(order_item_id);
CREATE INDEX IF NOT EXISTS idx_proofs_version ON public.proofs(order_item_id, version);

-- ------------------------------------------------------------------------------
-- 8. PAYMENTS TABLE (Audit records)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
    provider TEXT NOT NULL DEFAULT 'stripe',
    provider_payment_id TEXT,
    amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    currency TEXT NOT NULL DEFAULT 'USD',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
    payment_method TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_provider_id ON public.payments(provider_payment_id);

-- ------------------------------------------------------------------------------
-- 9. PRODUCTION FILES TABLE (Restricted print-ready RIP assets)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.production_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    order_item_id UUID REFERENCES public.order_items(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_type TEXT NOT NULL,
    is_ready BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_production_files_order_id ON public.production_files(order_id);
CREATE INDEX IF NOT EXISTS idx_production_files_ready ON public.production_files(is_ready);

-- ------------------------------------------------------------------------------
-- 10. ORDER EVENTS TABLE (Timeline audit log)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    previous_status TEXT,
    new_status TEXT NOT NULL,
    message TEXT NOT NULL,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_order_events_order_id ON public.order_events(order_id);

-- ------------------------------------------------------------------------------
-- 11. VARIABLE DATA JOBS TABLE (Batch CSV Merge)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.variable_data_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    source_file_path TEXT NOT NULL,
    total_records INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
    output_path TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_variable_data_jobs_order_id ON public.variable_data_jobs(order_id);

-- ------------------------------------------------------------------------------
-- 12. AUTOMATED PROFILE CREATION DATABASE TRIGGER
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        new.id,
        COALESCE(new.email, ''),
        COALESCE(new.raw_user_meta_data->>'full_name', ''),
        'customer' -- ALWAYS default customer. Never allow admin via metadata
    )
    ON CONFLICT (id) DO UPDATE
    SET 
        email = EXCLUDED.email,
        full_name = CASE WHEN profiles.full_name = '' THEN EXCLUDED.full_name ELSE profiles.full_name END;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-create trigger safely
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ------------------------------------------------------------------------------
-- 13. SEED THE SIX CORE PRINT DIVISIONS (Safe against duplicate insertion)
-- ------------------------------------------------------------------------------
INSERT INTO public.product_divisions (name, slug, description, image_url, is_active, display_order)
VALUES
    (
        'Labels & Stickers',
        'labels-stickers',
        'Die-cut vinyl, roll labels, and high-tack adhesives for packaging and industrial branding.',
        '/images/divisions/labels.svg',
        true,
        1
    ),
    (
        'Race & Event Numbers',
        'race-event-numbers',
        'Tear-resistant DuPont Tyvek bibs with automated CSV variable numbering and barcodes.',
        '/images/divisions/race-numbers.svg',
        true,
        2
    ),
    (
        'MTB Boards',
        'mtb-boards',
        'High-impact polymer handlebar & frame number plates for downhill and enduro competitions.',
        '/images/divisions/mtb-boards.svg',
        true,
        3
    ),
    (
        'Stamps',
        'stamps',
        'Pre-inked, self-inking, and heirloom wooden handle stamps with laser-engraved rubber dies.',
        '/images/divisions/stamps.svg',
        true,
        4
    ),
    (
        'Trophies',
        'trophies',
        'Bespoke diamond-polished cast acrylic, timber plinths, and laser-engraved metal plaques.',
        '/images/divisions/trophies.svg',
        true,
        5
    ),
    (
        'Laser-Cut Work',
        'laser-cut',
        'Sub-millimeter CNC & CO2 laser cutting in birch plywood, acrylic, and industrial stencils.',
        '/images/divisions/laser-cut.svg',
        true,
        6
    )
ON CONFLICT (slug) DO UPDATE
SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    image_url = EXCLUDED.image_url,
    is_active = EXCLUDED.is_active,
    display_order = EXCLUDED.display_order,
    updated_at = timezone('utc'::text, now());

-- ------------------------------------------------------------------------------
-- 14. ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.variable_data_jobs ENABLE ROW LEVEL SECURITY;

-- Helper function: Is current authenticated user an admin?
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --- PROFILES POLICIES ---
DROP POLICY IF EXISTS "Users can view own profile or admin view all" ON public.profiles;
CREATE POLICY "Users can view own profile or admin view all" ON public.profiles
    FOR SELECT USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update own profile fields (except role)" ON public.profiles;
CREATE POLICY "Users can update own profile fields (except role)" ON public.profiles
    FOR UPDATE USING (auth.uid() = id)
    WITH CHECK (
        auth.uid() = id 
        AND (role = (SELECT role FROM public.profiles WHERE id = auth.uid()))
    );

DROP POLICY IF EXISTS "Admins have full access to profiles" ON public.profiles;
CREATE POLICY "Admins have full access to profiles" ON public.profiles
    FOR ALL USING (public.is_admin());

-- --- PRODUCT DIVISIONS POLICIES ---
DROP POLICY IF EXISTS "Public can view active divisions" ON public.product_divisions;
CREATE POLICY "Public can view active divisions" ON public.product_divisions
    FOR SELECT USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage divisions" ON public.product_divisions;
CREATE POLICY "Admins can manage divisions" ON public.product_divisions
    FOR ALL USING (public.is_admin());

-- --- PRODUCTS POLICIES ---
DROP POLICY IF EXISTS "Public can view active products" ON public.products;
CREATE POLICY "Public can view active products" ON public.products
    FOR SELECT USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage products" ON public.products;
CREATE POLICY "Admins can manage products" ON public.products
    FOR ALL USING (public.is_admin());

-- --- DESIGNS POLICIES ---
DROP POLICY IF EXISTS "Customers can view own designs or admin all" ON public.designs;
CREATE POLICY "Customers can view own designs or admin all" ON public.designs
    FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Customers can create own designs" ON public.designs;
CREATE POLICY "Customers can create own designs" ON public.designs
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Customers can update own designs" ON public.designs;
CREATE POLICY "Customers can update own designs" ON public.designs
    FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Customers can delete own designs" ON public.designs;
CREATE POLICY "Customers can delete own designs" ON public.designs
    FOR DELETE USING (auth.uid() = user_id);

-- --- ORDERS POLICIES ---
DROP POLICY IF EXISTS "Customers can view own orders or admin all" ON public.orders;
CREATE POLICY "Customers can view own orders or admin all" ON public.orders
    FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Customers can create own orders" ON public.orders;
CREATE POLICY "Customers can create own orders" ON public.orders
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can update and delete orders" ON public.orders;
CREATE POLICY "Admins can update and delete orders" ON public.orders
    FOR ALL USING (public.is_admin());

-- --- ORDER ITEMS POLICIES ---
DROP POLICY IF EXISTS "Customers can view own order items" ON public.order_items;
CREATE POLICY "Customers can view own order items" ON public.order_items
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid())
        OR public.is_admin()
    );

DROP POLICY IF EXISTS "Customers can create own order items" ON public.order_items;
CREATE POLICY "Customers can create own order items" ON public.order_items
    FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid())
        OR public.is_admin()
    );

-- --- PROOFS POLICIES ---
DROP POLICY IF EXISTS "Customers can view proofs for their orders" ON public.proofs;
CREATE POLICY "Customers can view proofs for their orders" ON public.proofs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.order_items 
            JOIN public.orders ON orders.id = order_items.order_id
            WHERE order_items.id = proofs.order_item_id AND orders.user_id = auth.uid()
        )
        OR public.is_admin()
    );

DROP POLICY IF EXISTS "Admins manage proofs" ON public.proofs;
CREATE POLICY "Admins manage proofs" ON public.proofs
    FOR ALL USING (public.is_admin());

-- --- PAYMENTS POLICIES ---
DROP POLICY IF EXISTS "Customers can view own payments" ON public.payments;
CREATE POLICY "Customers can view own payments" ON public.payments
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.orders WHERE orders.id = payments.order_id AND orders.user_id = auth.uid())
        OR public.is_admin()
    );

DROP POLICY IF EXISTS "Admins manage payments" ON public.payments;
CREATE POLICY "Admins manage payments" ON public.payments
    FOR ALL USING (public.is_admin());

-- --- PRODUCTION FILES (CRITICAL: CUSTOMER FORBIDDEN) ---
DROP POLICY IF EXISTS "Production files strictly admin only" ON public.production_files;
CREATE POLICY "Production files strictly admin only" ON public.production_files
    FOR ALL USING (public.is_admin());

-- --- VARIABLE DATA JOBS ---
DROP POLICY IF EXISTS "Variable data jobs admin only" ON public.variable_data_jobs;
CREATE POLICY "Variable data jobs admin only" ON public.variable_data_jobs
    FOR ALL USING (public.is_admin());

-- --- ORDER EVENTS ---
DROP POLICY IF EXISTS "Customers view own order events" ON public.order_events;
CREATE POLICY "Customers view own order events" ON public.order_events
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_events.order_id AND orders.user_id = auth.uid())
        OR public.is_admin()
    );

-- ------------------------------------------------------------------------------
-- 15. INITIAL ADMIN ROLE ASSIGNMENT PROCEDURE
-- ------------------------------------------------------------------------------
-- To promote an authenticated user to admin safely from the Supabase SQL editor:
-- SELECT public.set_admin_role_by_email('admin@digitalheroes.co.in');
CREATE OR REPLACE FUNCTION public.set_admin_role_by_email(admin_email TEXT)
RETURNS VOID AS $$
BEGIN
    UPDATE public.profiles
    SET role = 'admin', updated_at = timezone('utc'::text, now())
    WHERE email = admin_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
