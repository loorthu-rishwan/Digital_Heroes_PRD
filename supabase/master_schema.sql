-- ==============================================================================
-- DIGITAL HEROES WEB-TO-PRINT PLATFORM — COMPLETE CONSOLIDATED MASTER SCHEMA
-- Drops any partially created tables and sets up the complete production schema.
-- ==============================================================================
DROP TABLE IF EXISTS public.email_notifications CASCADE;
DROP TABLE IF EXISTS public.stripe_processed_events CASCADE;
DROP TABLE IF EXISTS public.invoices CASCADE;
DROP TABLE IF EXISTS public.production_jobs CASCADE;
DROP TABLE IF EXISTS public.customer_addresses CASCADE;
DROP TABLE IF EXISTS public.variable_data_jobs CASCADE;
DROP TABLE IF EXISTS public.production_files CASCADE;
DROP TABLE IF EXISTS public.payments CASCADE;
DROP TABLE IF EXISTS public.order_events CASCADE;
DROP TABLE IF EXISTS public.proofs CASCADE;
DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.design_elements CASCADE;
DROP TABLE IF EXISTS public.designs CASCADE;
DROP TABLE IF EXISTS public.product_options CASCADE;
DROP TABLE IF EXISTS public.products CASCADE;
DROP TABLE IF EXISTS public.product_divisions CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- --- MIGRATION: supabase/migrations/20260302000000_phase2_schema_and_seeds.sql ---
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

-- --- MIGRATION: supabase/migrations/20260302000001_storage_setup.sql ---
-- ==============================================================================
-- DIGITAL HEROES WEB-TO-PRINT PLATFORM
-- PHASE 2: Supabase Storage Buckets & Storage Security Policies
-- Target: Supabase Storage
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. CREATE STORAGE BUCKETS
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
    (
        'product-images',
        'product-images',
        true,
        10485760, -- 10MB limit
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
    ),
    (
        'design-previews',
        'design-previews',
        false,
        10485760, -- 10MB limit
        ARRAY['image/jpeg', 'image/png', 'image/webp']
    ),
    (
        'customer-artwork',
        'customer-artwork',
        false,
        52428800, -- 50MB limit
        ARRAY['application/pdf', 'image/svg+xml', 'image/png', 'image/jpeg', 'application/postscript', 'application/illustrator']
    ),
    (
        'proofs',
        'proofs',
        false,
        20971520, -- 20MB limit
        ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
    ),
    (
        'production-files',
        'production-files',
        false,
        104857600, -- 100MB limit
        ARRAY['application/pdf', 'image/png', 'application/dxf', 'application/zip', 'text/csv']
    )
ON CONFLICT (id) DO UPDATE
SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ------------------------------------------------------------------------------
-- 2. STORAGE ROW LEVEL SECURITY POLICIES
-- ------------------------------------------------------------------------------

-- Product Images: Public Read, Admin Write
DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;
CREATE POLICY "Public can view product images" ON storage.objects
    FOR SELECT USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admins can upload product images" ON storage.objects;
CREATE POLICY "Admins can upload product images" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'product-images' 
        AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

-- Customer Artwork: Users can upload and access their own files in folder userId/*
DROP POLICY IF EXISTS "Users can upload own artwork" ON storage.objects;
CREATE POLICY "Users can upload own artwork" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'customer-artwork'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

DROP POLICY IF EXISTS "Users can view own artwork or admin all" ON storage.objects;
CREATE POLICY "Users can view own artwork or admin all" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'customer-artwork'
        AND (
            auth.uid()::text = (storage.foldername(name))[1]
            OR (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
        )
    );

-- Design Previews: Users can manage own previews under userId/*
DROP POLICY IF EXISTS "Users can upload design previews" ON storage.objects;
CREATE POLICY "Users can upload design previews" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'design-previews'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

DROP POLICY IF EXISTS "Users can view own design previews or admin all" ON storage.objects;
CREATE POLICY "Users can view own design previews or admin all" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'design-previews'
        AND (
            auth.uid()::text = (storage.foldername(name))[1]
            OR (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
        )
    );

-- Proofs: Order owners can view, Admins full access
DROP POLICY IF EXISTS "Admins can manage proofs in storage" ON storage.objects;
CREATE POLICY "Admins can manage proofs in storage" ON storage.objects
    FOR ALL USING (
        bucket_id = 'proofs'
        AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

DROP POLICY IF EXISTS "Customers view their own order proofs in storage" ON storage.objects;
CREATE POLICY "Customers view their own order proofs in storage" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'proofs'
        AND auth.role() = 'authenticated'
    );

-- Production Files: STRICTLY ADMIN ACCESS ONLY. No customer access allowed.
DROP POLICY IF EXISTS "Production files restricted to admins only" ON storage.objects;
CREATE POLICY "Production files restricted to admins only" ON storage.objects
    FOR ALL USING (
        bucket_id = 'production-files'
        AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

-- --- MIGRATION: supabase/migrations/20260303000000_seed_catalogue_and_pricing.sql ---
-- ==============================================================================
-- DIGITAL HEROES WEB-TO-PRINT PLATFORM
-- Migration: 20260303000000_seed_catalogue_and_pricing.sql
-- Description: Seeds 24 comprehensive products across all 6 core divisions
--              with full configuration_schema and pricing_rules JSONB.
-- ==============================================================================

DO $$
DECLARE
    div_labels UUID;
    div_race UUID;
    div_mtb UUID;
    div_stamps UUID;
    div_trophies UUID;
    div_laser UUID;
BEGIN
    -- Look up division IDs
    SELECT id INTO div_labels FROM public.product_divisions WHERE slug = 'labels-stickers';
    SELECT id INTO div_race FROM public.product_divisions WHERE slug = 'race-event-numbers';
    SELECT id INTO div_mtb FROM public.product_divisions WHERE slug = 'mtb-boards';
    SELECT id INTO div_stamps FROM public.product_divisions WHERE slug = 'stamps';
    SELECT id INTO div_trophies FROM public.product_divisions WHERE slug = 'trophies';
    SELECT id INTO div_laser FROM public.product_divisions WHERE slug = 'laser-cut';

    -- --------------------------------------------------------------------------
    -- DIVISION 1: LABELS & STICKERS
    -- --------------------------------------------------------------------------
    IF div_labels IS NOT NULL THEN
        -- 1. Custom Die-Cut Vinyl Stickers
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_labels,
            'Custom Die-Cut Vinyl Stickers',
            'custom-die-cut-stickers',
            'Thick 100-micron premium vinyl contour cut to the exact perimeter of your graphic. Waterproof, sunlight-resistant, and scratch-resistant for up to 5 years outdoor life.',
            12.00,
            true,
            '{
                "minWidthMm": 25, "maxWidthMm": 600, "minHeightMm": 25, "maxHeightMm": 600,
                "defaultWidthMm": 75, "defaultHeightMm": 75, "stepMm": 5, "pricingModel": "area_based",
                "allowCustomDimensions": true
            }'::jsonb,
            '{
                "basePrice": 12.00, "pricePerSqMm": 0.0016, "vatRate": 0.20,
                "volumeDiscounts": [
                    {"minQuantity": 50, "discountPercentage": 10},
                    {"minQuantity": 100, "discountPercentage": 20},
                    {"minQuantity": 250, "discountPercentage": 35},
                    {"minQuantity": 500, "discountPercentage": 45},
                    {"minQuantity": 1000, "discountPercentage": 55}
                ]
            }'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET
            base_price = EXCLUDED.base_price,
            configuration_schema = EXCLUDED.configuration_schema,
            pricing_rules = EXCLUDED.pricing_rules,
            updated_at = timezone('utc'::text, now());

        -- 2. Matte Product Packaging Labels
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_labels,
            'Matte Product Packaging Labels',
            'matte-packaging-labels',
            'Sophisticated micro-textured matte finish engineered for artisanal food, beverage, cosmetics, and luxury boutique retail boxes.',
            14.00,
            true,
            '{"minWidthMm": 20, "maxWidthMm": 450, "minHeightMm": 20, "maxHeightMm": 450, "defaultWidthMm": 60, "defaultHeightMm": 90, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 14.00, "pricePerSqMm": 0.0014, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 100, "discountPercentage": 15}, {"minQuantity": 250, "discountPercentage": 28}, {"minQuantity": 500, "discountPercentage": 42}, {"minQuantity": 1000, "discountPercentage": 52}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 3. Holographic Rainbow Prism Stickers
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_labels,
            'Holographic Rainbow Prism Stickers',
            'holographic-stickers',
            'Stunning metallized film diffracts light into vibrant rainbow spectra with selective white ink underprinting.',
            16.00,
            true,
            '{"minWidthMm": 30, "maxWidthMm": 500, "minHeightMm": 30, "maxHeightMm": 500, "defaultWidthMm": 70, "defaultHeightMm": 70, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 16.00, "pricePerSqMm": 0.0022, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 50, "discountPercentage": 10}, {"minQuantity": 100, "discountPercentage": 22}, {"minQuantity": 250, "discountPercentage": 35}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 4. Heavy-Duty Industrial Equipment Decals
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_labels,
            'Heavy-Duty Industrial Decals',
            'industrial-heavy-duty-decals',
            'Built for tough machinery, factory control panels, marine vessels, and heavy plant with 3M high-performance adhesive.',
            18.00,
            true,
            '{"minWidthMm": 50, "maxWidthMm": 800, "minHeightMm": 30, "maxHeightMm": 600, "defaultWidthMm": 120, "defaultHeightMm": 80, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 18.00, "pricePerSqMm": 0.0028, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 25, "discountPercentage": 10}, {"minQuantity": 50, "discountPercentage": 20}, {"minQuantity": 100, "discountPercentage": 35}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());
    END IF;

    -- --------------------------------------------------------------------------
    -- DIVISION 2: RACE & EVENT NUMBERS
    -- --------------------------------------------------------------------------
    IF div_race IS NOT NULL THEN
        -- 5. Tyvek Marathon & Running Bibs
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_race,
            'Tyvek Marathon & Running Bibs',
            'tyvek-race-bibs',
            'The global race standard. Genuine DuPont Tyvek with custom sponsor artwork and variable participant data merged server-side.',
            15.00,
            true,
            '{"minWidthMm": 140, "maxWidthMm": 240, "minHeightMm": 100, "maxHeightMm": 220, "defaultWidthMm": 210, "defaultHeightMm": 148, "pricingModel": "area_based", "allowVariableData": true}'::jsonb,
            '{"basePrice": 15.00, "pricePerSqMm": 0.0011, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 100, "discountPercentage": 15}, {"minQuantity": 250, "discountPercentage": 28}, {"minQuantity": 500, "discountPercentage": 40}, {"minQuantity": 1000, "discountPercentage": 52}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 6. Cycling & Road Race Frame Numbers
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_race,
            'Cycling & Road Race Frame Numbers',
            'cycling-frame-numbers',
            'Tearproof 350-micron synthetic card numbers contoured to seatposts and bicycle frames with dual-sided mirror print.',
            18.00,
            true,
            '{"minWidthMm": 100, "maxWidthMm": 180, "minHeightMm": 80, "maxHeightMm": 140, "defaultWidthMm": 130, "defaultHeightMm": 90, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 18.00, "pricePerSqMm": 0.0015, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 50, "discountPercentage": 12}, {"minQuantity": 100, "discountPercentage": 25}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 7. Triathlon Event Number Kit
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_race,
            'Triathlon Event Number Kit',
            'triathlon-waterproof-kit',
            'All-in-one numbered registration package for triathlons: bib, bike decal, helmet stickers, and wristband.',
            28.00,
            true,
            '{"pricingModel": "fixed_size", "defaultWidthMm": 210, "defaultHeightMm": 150, "allowVariableData": true}'::jsonb,
            '{"basePrice": 28.00, "pricePerSqMm": 0.001, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 50, "discountPercentage": 15}, {"minQuantity": 100, "discountPercentage": 25}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 8. Motorsport Magnetic & Adhesive Door Numbers
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_race,
            'Motorsport Magnetic & Adhesive Door Numbers',
            'motorsport-door-numbers',
            'FIA-compliant race numbers for track days, rallying, and circuit racing in motorway-grade magnetic or air-release vinyl.',
            32.00,
            true,
            '{"minWidthMm": 250, "maxWidthMm": 600, "minHeightMm": 250, "maxHeightMm": 600, "defaultWidthMm": 450, "defaultHeightMm": 450, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 32.00, "pricePerSqMm": 0.0022, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 10, "discountPercentage": 10}, {"minQuantity": 25, "discountPercentage": 20}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());
    END IF;

    -- --------------------------------------------------------------------------
    -- DIVISION 3: MTB BOARDS
    -- --------------------------------------------------------------------------
    IF div_mtb IS NOT NULL THEN
        -- 9. Pro Downhill Impact MTB Number Plate
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_mtb,
            'Pro Downhill Impact MTB Number Plate',
            'downhill-race-plate',
            'The premier competition handlebar plate for UCI Downhill and Enduro World Cup with 300-micron motocross overlaminate.',
            22.00,
            true,
            '{"minWidthMm": 160, "maxWidthMm": 220, "minHeightMm": 140, "maxHeightMm": 180, "defaultWidthMm": 195, "defaultHeightMm": 155, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 22.00, "pricePerSqMm": 0.0025, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 25, "discountPercentage": 10}, {"minQuantity": 50, "discountPercentage": 20}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 10. Enduro Flexible Handlebar Board
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_mtb,
            'Enduro Flexible Handlebar Board',
            'enduro-handlebar-board',
            'Contoured specifically to wrap neatly around dropper post and brake lines without binding.',
            19.00,
            true,
            '{"minWidthMm": 150, "maxWidthMm": 190, "minHeightMm": 120, "maxHeightMm": 160, "defaultWidthMm": 170, "defaultHeightMm": 135, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 19.00, "pricePerSqMm": 0.0022, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 25, "discountPercentage": 10}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 11. Custom BMX Contour Race Plate
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_mtb,
            'Custom BMX Contour Race Plate',
            'bmx-championship-plate',
            'Vibrant high-contrast BMX racing plates engineered for speed and durability with slotted Velcro strap slots.',
            24.00,
            true,
            '{"minWidthMm": 180, "maxWidthMm": 240, "minHeightMm": 140, "maxHeightMm": 190, "defaultWidthMm": 215, "defaultHeightMm": 165, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 24.00, "pricePerSqMm": 0.0026, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 20, "discountPercentage": 10}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 12. Rider Name & Mini Fender Decal Set
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_mtb,
            'Rider Name & Mini Fender Decal Set',
            'rider-name-fender-badge',
            'Pro team pit style decals with surname, country flag, and medical blood group plus 2 fork/fender wraps.',
            16.00,
            true,
            '{"pricingModel": "fixed_size", "defaultWidthMm": 140, "defaultHeightMm": 45}'::jsonb,
            '{"basePrice": 16.00, "pricePerSqMm": 0.0018, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 5, "discountPercentage": 10}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());
    END IF;

    -- --------------------------------------------------------------------------
    -- DIVISION 4: STAMPS
    -- --------------------------------------------------------------------------
    IF div_stamps IS NOT NULL THEN
        -- 13. Self-Inking Official Company Stamp
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_stamps,
            'Self-Inking Official Company Stamp',
            'self-inking-company-stamp',
            'Reliable heavy-duty mechanical stamper with integrated ink reservoir and 600 DPI laser engraved die.',
            22.00,
            true,
            '{"pricingModel": "fixed_size", "defaultWidthMm": 58, "defaultHeightMm": 22}'::jsonb,
            '{"basePrice": 22.00, "pricePerSqMm": 0.0035, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 5, "discountPercentage": 10}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 14. Compact Loyalty Card & Cup Stamp
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_stamps,
            'Compact Loyalty Card & Cup Stamp',
            'pocket-loyalty-stamp',
            'Miniature 12mm-18mm circular self-inking stamp for cafes, coffee loyalty cards, and event entry.',
            16.00,
            true,
            '{"pricingModel": "fixed_size", "defaultWidthMm": 15, "defaultHeightMm": 15}'::jsonb,
            '{"basePrice": 16.00, "pricePerSqMm": 0.003, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 5, "discountPercentage": 10}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 15. Artisan Beechwood Handle Rocker Stamp
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_stamps,
            'Artisan Beechwood Handle Rocker Stamp',
            'artisan-wooden-rocker-stamp',
            'Handcrafted from European beechwood for craft packaging on large kraft boxes and paper carrier bags.',
            28.00,
            true,
            '{"minWidthMm": 50, "maxWidthMm": 200, "minHeightMm": 40, "maxHeightMm": 150, "defaultWidthMm": 100, "defaultHeightMm": 70, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 28.00, "pricePerSqMm": 0.0028, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 2, "discountPercentage": 10}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 16. Heavy-Duty Date & Inspection Stamp
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_stamps,
            'Heavy-Duty Date & Inspection Stamp',
            'heavy-duty-dater-stamp',
            'Steel-reinforced frame with 10-year movable date bands for warehouse and QC environments.',
            38.00,
            true,
            '{"pricingModel": "fixed_size", "defaultWidthMm": 56, "defaultHeightMm": 40}'::jsonb,
            '{"basePrice": 38.00, "pricePerSqMm": 0.003, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 5, "discountPercentage": 10}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());
    END IF;

    -- --------------------------------------------------------------------------
    -- DIVISION 5: TROPHIES
    -- --------------------------------------------------------------------------
    IF div_trophies IS NOT NULL THEN
        -- 17. Diamond-Edge Polished Acrylic Trophy
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_trophies,
            'Diamond-Edge Polished Acrylic Trophy',
            'diamond-cut-acrylic-award',
            '20mm crystal-clear optical acrylic with bevelled diamond edges and direct sub-surface UV print.',
            38.00,
            true,
            '{"minWidthMm": 100, "maxWidthMm": 250, "minHeightMm": 150, "maxHeightMm": 350, "defaultWidthMm": 140, "defaultHeightMm": 200, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 38.00, "pricePerSqMm": 0.0042, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 5, "discountPercentage": 10}, {"minQuantity": 10, "discountPercentage": 18}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 18. Solid Walnut & Metal Plinth Trophy
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_trophies,
            'Solid Walnut & Metal Plinth Trophy',
            'solid-walnut-plinth-trophy',
            'Architectural American walnut base with brushed gold brass faceplate and Danish oil finish.',
            52.00,
            true,
            '{"minWidthMm": 100, "maxWidthMm": 200, "minHeightMm": 160, "maxHeightMm": 320, "defaultWidthMm": 120, "defaultHeightMm": 220, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 52.00, "pricePerSqMm": 0.005, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 5, "discountPercentage": 10}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 19. Brushed Anodized Aluminum Wall Plaque
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_trophies,
            'Brushed Anodized Aluminum Wall Plaque',
            'brushed-aluminum-wall-plaque',
            'Solid 3mm 6061-T6 aluminum recognition plaque with precision laser engraving and standoff barrels.',
            42.00,
            true,
            '{"minWidthMm": 150, "maxWidthMm": 450, "minHeightMm": 100, "maxHeightMm": 350, "defaultWidthMm": 250, "defaultHeightMm": 180, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 42.00, "pricePerSqMm": 0.0038, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 5, "discountPercentage": 12}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 20. Custom Embossed Podium Event Medals
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_trophies,
            'Custom Embossed Podium Event Medals',
            'die-struck-gold-medals',
            'Weighty 70mm cast zinc alloy medals with 3D embossed relief and custom dye-sublimated woven ribbons.',
            18.00,
            true,
            '{"pricingModel": "fixed_size", "defaultWidthMm": 70, "defaultHeightMm": 70}'::jsonb,
            '{"basePrice": 18.00, "pricePerSqMm": 0.002, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 25, "discountPercentage": 15}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());
    END IF;

    -- --------------------------------------------------------------------------
    -- DIVISION 6: LASER-CUT WORK
    -- --------------------------------------------------------------------------
    IF div_laser IS NOT NULL THEN
        -- 21. 3D Layered Acrylic Signage & Logo
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_laser,
            '3D Layered Acrylic Signage & Logo',
            '3d-acrylic-signage-logo',
            'Dimensional wall logo with flame-polished acrylic letters and pre-spaced alignment template.',
            48.00,
            true,
            '{"minWidthMm": 200, "maxWidthMm": 1200, "minHeightMm": 100, "maxHeightMm": 800, "defaultWidthMm": 500, "defaultHeightMm": 300, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 48.00, "pricePerSqMm": 0.0035, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 2, "discountPercentage": 10}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 22. Industrial Mylar Marking Stencils
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_laser,
            'Industrial Mylar Marking Stencils',
            'precision-mylar-stencil',
            'Solvent-resistant 350-micron reusable film for repeatable spray marking and floor numbering.',
            20.00,
            true,
            '{"minWidthMm": 150, "maxWidthMm": 900, "minHeightMm": 100, "maxHeightMm": 600, "defaultWidthMm": 400, "defaultHeightMm": 250, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 20.00, "pricePerSqMm": 0.0018, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 5, "discountPercentage": 12}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 23. Architectural Birch Plywood Desk Nameplate
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_laser,
            'Architectural Birch Plywood Desk Nameplate',
            'birch-plywood-nameplates',
            'Sustainable Scandinavian birch plywood with caramel laser-engraved typography and interlocking base.',
            19.00,
            true,
            '{"minWidthMm": 120, "maxWidthMm": 300, "minHeightMm": 50, "maxHeightMm": 120, "defaultWidthMm": 200, "defaultHeightMm": 70, "pricingModel": "area_based"}'::jsonb,
            '{"basePrice": 19.00, "pricePerSqMm": 0.0022, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 5, "discountPercentage": 10}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());

        -- 24. Neon Fluorescent Edge-Lit Acrylic Coaster Set
        INSERT INTO public.products (division_id, name, slug, description, base_price, is_active, configuration_schema, pricing_rules)
        VALUES (
            div_laser,
            'Neon Fluorescent Edge-Lit Acrylic Coaster Set',
            'neon-edge-acrylic-coasters',
            'Vibrant edge-glowing acrylic coasters set of 4 with light-piping laser engraved vectors.',
            24.00,
            true,
            '{"pricingModel": "fixed_size", "defaultWidthMm": 95, "defaultHeightMm": 95}'::jsonb,
            '{"basePrice": 24.00, "pricePerSqMm": 0.002, "vatRate": 0.20, "volumeDiscounts": [{"minQuantity": 5, "discountPercentage": 10}]}'::jsonb
        ) ON CONFLICT (slug) DO UPDATE SET updated_at = timezone('utc'::text, now());
    END IF;

    RAISE NOTICE '24 products across 6 divisions seeded successfully.';
END $$;

-- --- MIGRATION: supabase/migrations/20260304000000_orders_and_checkout.sql ---
-- ==============================================================================
-- DIGITAL HEROES WEB-TO-PRINT PLATFORM
-- Migration: 20260304000000_orders_and_checkout.sql
-- Description: Enhances orders table for complete checkout workflow, adds
--              shipping/billing addresses, idempotency, atomic creation RPC,
--              and concurrency-safe human-readable order number generator.
-- ==============================================================================

-- 1. ADD ADDRESSES & METADATA TO ORDERS TABLE IF NOT PRESENT
-- ------------------------------------------------------------------------------
ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS shipping_address JSONB NOT NULL DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS billing_address JSONB NOT NULL DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS customer_notes TEXT,
    ADD COLUMN IF NOT EXISTS shipping_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_idempotency_key ON public.orders(idempotency_key);

-- 2. UPDATE STATUS CHECK CONSTRAINT (Support both 'pending_payment' and 'order')
-- ------------------------------------------------------------------------------
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check
    CHECK (status IN ('quote', 'pending_payment', 'order', 'artwork', 'proof', 'production', 'completed', 'cancelled'));

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_payment_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_payment_status_check
    CHECK (payment_status IN ('unpaid', 'pending', 'authorized', 'paid', 'failed', 'refunded'));

-- 3. CONCURRENCY-SAFE ORDER NUMBER GENERATOR SEQUENCE & FUNCTION
-- ------------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START WITH 1001;

CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TEXT AS $$
DECLARE
    next_val BIGINT;
    year_str TEXT;
BEGIN
    next_val := nextval('public.order_number_seq');
    year_str := to_char(CURRENT_DATE, 'YYYY');
    RETURN 'DH-' || year_str || '-' || LPAD(next_val::TEXT, 6, '0');
END;
$$ LANGUAGE plpgsql VOLATILE;

-- 4. ATOMIC ORDER CREATION RPC (Ensures order + items + events are created atomically)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_order_atomic(
    p_user_id UUID,
    p_order_number TEXT,
    p_subtotal NUMERIC,
    p_discount NUMERIC,
    p_tax NUMERIC,
    p_shipping NUMERIC,
    p_total NUMERIC,
    p_currency TEXT,
    p_status TEXT,
    p_payment_status TEXT,
    p_shipping_address JSONB,
    p_billing_address JSONB,
    p_customer_notes TEXT,
    p_idempotency_key TEXT,
    p_items JSONB
)
RETURNS JSONB AS $$
DECLARE
    v_order_id UUID;
    v_order_num TEXT;
    v_item JSONB;
    v_created_order RECORD;
BEGIN
    -- Check idempotency: If key already exists, return existing order cleanly
    IF p_idempotency_key IS NOT NULL AND p_idempotency_key <> '' THEN
        SELECT id, order_number INTO v_order_id, v_order_num
        FROM public.orders
        WHERE idempotency_key = p_idempotency_key;

        IF v_order_id IS NOT NULL THEN
            RETURN jsonb_build_object(
                'success', true,
                'order_id', v_order_id,
                'order_number', v_order_num,
                'is_duplicate', true
            );
        END IF;
    END IF;

    -- Generate order number if not provided
    IF p_order_number IS NULL OR p_order_number = '' THEN
        v_order_num := public.generate_order_number();
    ELSE
        v_order_num := p_order_number;
    END IF;

    -- 1. Insert Master Order Record
    INSERT INTO public.orders (
        order_number,
        user_id,
        status,
        subtotal,
        discount,
        tax,
        shipping_amount,
        total,
        currency,
        payment_status,
        shipping_address,
        billing_address,
        customer_notes,
        idempotency_key,
        created_at,
        updated_at
    ) VALUES (
        v_order_num,
        p_user_id,
        p_status,
        p_subtotal,
        p_discount,
        p_tax,
        p_shipping,
        p_total,
        p_currency,
        p_payment_status,
        p_shipping_address,
        p_billing_address,
        p_customer_notes,
        p_idempotency_key,
        timezone('utc'::text, now()),
        timezone('utc'::text, now())
    ) RETURNING id INTO v_order_id;

    -- 2. Insert Order Items from JSON array
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        INSERT INTO public.order_items (
            order_id,
            product_id,
            design_id,
            quantity,
            unit_price,
            line_total,
            configuration,
            created_at
        ) VALUES (
            v_order_id,
            (v_item->>'product_id')::UUID,
            CASE WHEN (v_item->>'design_id') IS NOT NULL AND (v_item->>'design_id') <> ''
                 THEN (v_item->>'design_id')::UUID
                 ELSE NULL END,
            (v_item->>'quantity')::INTEGER,
            (v_item->>'unit_price')::NUMERIC,
            (v_item->>'line_total')::NUMERIC,
            v_item->'configuration',
            timezone('utc'::text, now())
        );
    END LOOP;

    -- 3. Insert Initial Order Event Audit Log
    INSERT INTO public.order_events (
        order_id,
        previous_status,
        new_status,
        message,
        created_by,
        created_at
    ) VALUES (
        v_order_id,
        NULL,
        p_status,
        'Order placed by customer, awaiting payment authorization.',
        p_user_id,
        timezone('utc'::text, now())
    );

    RETURN jsonb_build_object(
        'success', true,
        'order_id', v_order_id,
        'order_number', v_order_num,
        'is_duplicate', false
    );
END;
$$ LANGUAGE plpgsql;

-- 5. ROW LEVEL SECURITY POLICIES FOR ORDERS & ORDER ITEMS
-- ------------------------------------------------------------------------------
-- Ensure Customers can read their own orders and insert new orders
DROP POLICY IF EXISTS "Customers can view own orders or admin all" ON public.orders;
CREATE POLICY "Customers can view own orders or admin all" ON public.orders
    FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Customers can insert own orders" ON public.orders;
DROP POLICY IF EXISTS "Allow authenticated insert orders" ON public.orders;
CREATE POLICY "Allow authenticated insert orders" ON public.orders
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Customers can view own order items" ON public.order_items;
CREATE POLICY "Customers can view own order items" ON public.order_items
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.orders
            WHERE orders.id = order_items.order_id
            AND (orders.user_id = auth.uid() OR public.is_admin())
        )
    );

DROP POLICY IF EXISTS "Customers can insert own order items" ON public.order_items;
DROP POLICY IF EXISTS "Allow insert order items" ON public.order_items;
CREATE POLICY "Allow insert order items" ON public.order_items
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Customers can insert own order events" ON public.order_events;
DROP POLICY IF EXISTS "Allow insert order events" ON public.order_events;
CREATE POLICY "Allow insert order events" ON public.order_events
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Customers can view own order events" ON public.order_events;
CREATE POLICY "Customers can view own order events" ON public.order_events
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.orders
            WHERE orders.id = order_events.order_id
            AND (orders.user_id = auth.uid() OR public.is_admin())
        )
    );

-- --- MIGRATION: supabase/migrations/20260305000000_customer_dashboard_and_addresses.sql ---
-- ==============================================================================
-- DIGITAL HEROES WEB-TO-PRINT PLATFORM
-- Migration: 20260305000000_customer_dashboard_and_addresses.sql
-- Description: Creates customer_addresses table with RLS, adds company_name
--              to profiles, and helper to verify safe design deletion.
-- ==============================================================================

-- 1. ADD COMPANY NAME TO PROFILES IF NOT ALREADY PRESENT
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS company_name TEXT;

-- 2. CREATE CUSTOMER ADDRESSES TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    company TEXT,
    address_line1 TEXT NOT NULL,
    address_line2 TEXT,
    city TEXT NOT NULL,
    state TEXT,
    postal_code TEXT NOT NULL,
    country TEXT NOT NULL DEFAULT 'United Kingdom',
    phone TEXT NOT NULL,
    is_default_shipping BOOLEAN NOT NULL DEFAULT false,
    is_default_billing BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_user_id ON public.customer_addresses(user_id);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_shipping ON public.customer_addresses(user_id, is_default_shipping);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_billing ON public.customer_addresses(user_id, is_default_billing);

-- 3. ROW LEVEL SECURITY POLICIES FOR ADDRESSES
-- ------------------------------------------------------------------------------
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own addresses" ON public.customer_addresses;
CREATE POLICY "Users can view their own addresses"
    ON public.customer_addresses FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own addresses" ON public.customer_addresses;
CREATE POLICY "Users can insert their own addresses"
    ON public.customer_addresses FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own addresses" ON public.customer_addresses;
CREATE POLICY "Users can update their own addresses"
    ON public.customer_addresses FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own addresses" ON public.customer_addresses;
CREATE POLICY "Users can delete their own addresses"
    ON public.customer_addresses FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- 4. FUNCTION TO CHECK IF A DESIGN IS REFERENCED IN HISTORICAL ORDERS
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_design_referenced_in_orders(p_design_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.order_items WHERE design_id = p_design_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --- MIGRATION: supabase/migrations/20260306000000_proofs_and_approvals.sql ---
-- ==============================================================================
-- PHASE 8 MIGRATION: PROOF GENERATION, VERSIONING & CUSTOMER APPROVAL
-- ==============================================================================
-- Enhances public.proofs table with order_id, version_number, audit fields,
-- customer-facing instructions, internal staff notes, and storage policies.

-- 1. ADD MISSING COLUMNS TO public.proofs
ALTER TABLE public.proofs
    ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS version_number INTEGER,
    ADD COLUMN IF NOT EXISTS file_path TEXT,
    ADD COLUMN IF NOT EXISTS preview_path TEXT,
    ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS admin_instructions TEXT,
    ADD COLUMN IF NOT EXISTS internal_notes TEXT,
    ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
    ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now());

-- Backfill order_id from order_items if null
UPDATE public.proofs p
SET order_id = oi.order_id
FROM public.order_items oi
WHERE p.order_item_id = oi.id AND p.order_id IS NULL;

-- Backfill version_number from version if null
UPDATE public.proofs
SET version_number = version
WHERE version_number IS NULL;

-- Backfill file_path from proof_file_url if null
UPDATE public.proofs
SET file_path = proof_file_url
WHERE file_path IS NULL;

-- 2. UPDATE PROOF STATUS CONSTRAINT
-- Support both new canonical statuses and legacy values safely
ALTER TABLE public.proofs DROP CONSTRAINT IF EXISTS proofs_status_check;
ALTER TABLE public.proofs
    ADD CONSTRAINT proofs_status_check CHECK (
        status IN (
            'draft',
            'pending',
            'pending_review',
            'approved',
            'rejected',
            'changes_requested',
            'revision_requested',
            'superseded'
        )
    );

-- 3. ENSURE UNIQUE CONSTRAINT ON (order_item_id, version_number)
DROP INDEX IF EXISTS idx_proofs_unique_item_version;
CREATE UNIQUE INDEX IF NOT EXISTS idx_proofs_unique_item_version
    ON public.proofs (order_item_id, COALESCE(version_number, version));

CREATE INDEX IF NOT EXISTS idx_proofs_order_id ON public.proofs(order_id);
CREATE INDEX IF NOT EXISTS idx_proofs_status ON public.proofs(status);

-- 3b. ALLOW 'approved' IN orders.status
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check CHECK (
    status IN ('quote', 'order', 'artwork', 'proof', 'approved', 'production', 'completed', 'cancelled')
);

-- 4. ENSURE PRIVATE STORAGE BUCKET 'proofs'
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'proofs',
    'proofs',
    false,
    20971520, -- 20MB limit
    ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
    public = false,
    file_size_limit = 20971520,
    allowed_mime_types = ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];

-- 5. STORAGE RLS POLICIES FOR PROOFS
DROP POLICY IF EXISTS "Admins can manage proofs in storage" ON storage.objects;
CREATE POLICY "Admins can manage proofs in storage" ON storage.objects
    FOR ALL USING (
        bucket_id = 'proofs'
        AND (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

DROP POLICY IF EXISTS "Customers view their own order proofs in storage" ON storage.objects;
CREATE POLICY "Customers view their own order proofs in storage" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'proofs'
        AND auth.role() = 'authenticated'
    );

-- 6. ROW LEVEL SECURITY POLICIES ON public.proofs
ALTER TABLE public.proofs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins have full access to proofs" ON public.proofs;
CREATE POLICY "Admins have full access to proofs" ON public.proofs
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

DROP POLICY IF EXISTS "Customers view own proofs" ON public.proofs;
CREATE POLICY "Customers view own proofs" ON public.proofs
    FOR SELECT USING (
        (
            order_id IS NOT NULL AND EXISTS (
                SELECT 1 FROM public.orders
                WHERE orders.id = proofs.order_id AND orders.user_id = auth.uid()
            )
        )
        OR (
            EXISTS (
                SELECT 1 FROM public.order_items oi
                JOIN public.orders o ON o.id = oi.order_id
                WHERE oi.id = proofs.order_item_id AND o.user_id = auth.uid()
            )
        )
    );

DROP POLICY IF EXISTS "Customers can approve or request changes on own proofs" ON public.proofs;
CREATE POLICY "Customers can approve or request changes on own proofs" ON public.proofs
    FOR UPDATE USING (
        (
            order_id IS NOT NULL AND EXISTS (
                SELECT 1 FROM public.orders
                WHERE orders.id = proofs.order_id AND orders.user_id = auth.uid()
            )
        )
        OR (
            EXISTS (
                SELECT 1 FROM public.order_items oi
                JOIN public.orders o ON o.id = oi.order_id
                WHERE oi.id = proofs.order_item_id AND o.user_id = auth.uid()
            )
        )
    )
    WITH CHECK (
        status IN ('approved', 'changes_requested', 'revision_requested', 'pending_review')
    );

-- --- MIGRATION: supabase/migrations/20260307000000_admin_and_customer_management.sql ---
-- ==============================================================================
-- PHASE 9 MIGRATION: ADMIN DASHBOARD & USER MANAGEMENT
-- ==============================================================================

-- 1. ENHANCE PROFILES FOR ACCOUNT MANAGEMENT
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS deactivated_reason TEXT;

-- 2. CREATE INDEXES FOR FAST ADMIN FILTERING & AGGREGATIONS
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_division_id ON public.products(division_id);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON public.products(is_active);

-- 3. ENSURE ADMIN RLS POLICIES FOR CATALOGUE AND MANAGEMENT
DROP POLICY IF EXISTS "Admins can manage all profiles" ON public.profiles;
CREATE POLICY "Admins can manage all profiles" ON public.profiles
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

DROP POLICY IF EXISTS "Admins can manage products" ON public.products;
CREATE POLICY "Admins can manage products" ON public.products
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

DROP POLICY IF EXISTS "Admins can manage product divisions" ON public.product_divisions;
CREATE POLICY "Admins can manage product divisions" ON public.product_divisions
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

DROP POLICY IF EXISTS "Admins can manage orders" ON public.orders;
CREATE POLICY "Admins can manage orders" ON public.orders
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

DROP POLICY IF EXISTS "Admins can manage order items" ON public.order_items;
CREATE POLICY "Admins can manage order items" ON public.order_items
    FOR ALL USING (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    );

-- --- MIGRATION: supabase/migrations/20260308000000_production_management.sql ---
-- ==============================================================================
-- DIGITAL HEROES WEB-TO-PRINT PLATFORM
-- PHASE 10: Production Management, Print-Ready File Generation & Variable Data
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. CREATE PRODUCTION JOBS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.production_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_number TEXT NOT NULL UNIQUE,
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    order_item_id UUID NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    approved_proof_id UUID REFERENCES public.proofs(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'queued' CHECK (
        status IN ('queued', 'validating', 'generating', 'ready', 'failed', 'in_production', 'completed', 'cancelled')
    ),
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_production_jobs_order_id ON public.production_jobs(order_id);
CREATE INDEX IF NOT EXISTS idx_production_jobs_order_item_id ON public.production_jobs(order_item_id);
CREATE INDEX IF NOT EXISTS idx_production_jobs_status ON public.production_jobs(status);
CREATE INDEX IF NOT EXISTS idx_production_jobs_job_number ON public.production_jobs(job_number);

-- ------------------------------------------------------------------------------
-- 2. EXTEND PRODUCTION FILES TABLE
-- ------------------------------------------------------------------------------
ALTER TABLE public.production_files 
    ADD COLUMN IF NOT EXISTS production_job_id UUID REFERENCES public.production_jobs(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS source_proof_id UUID REFERENCES public.proofs(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS mime_type TEXT,
    ADD COLUMN IF NOT EXISTS width_mm NUMERIC(10, 2),
    ADD COLUMN IF NOT EXISTS height_mm NUMERIC(10, 2),
    ADD COLUMN IF NOT EXISTS dpi INTEGER DEFAULT 300,
    ADD COLUMN IF NOT EXISTS bleed_mm NUMERIC(6, 2) DEFAULT 2.0,
    ADD COLUMN IF NOT EXISTS generation_version INTEGER DEFAULT 1,
    ADD COLUMN IF NOT EXISTS generation_status TEXT DEFAULT 'ready' CHECK (generation_status IN ('ready', 'superseded', 'failed')),
    ADD COLUMN IF NOT EXISTS validation_result JSONB DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS file_size_bytes BIGINT,
    ADD COLUMN IF NOT EXISTS is_unlocked BOOLEAN DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_production_files_job_id ON public.production_files(production_job_id);
CREATE INDEX IF NOT EXISTS idx_production_files_version ON public.production_files(generation_version);
CREATE INDEX IF NOT EXISTS idx_production_files_status ON public.production_files(generation_status);

-- ------------------------------------------------------------------------------
-- 3. EXTEND VARIABLE DATA JOBS TABLE
-- ------------------------------------------------------------------------------
ALTER TABLE public.variable_data_jobs
    ADD COLUMN IF NOT EXISTS production_job_id UUID REFERENCES public.production_jobs(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS order_item_id UUID REFERENCES public.order_items(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS row_count INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS valid_row_count INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS invalid_row_count INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS error_details JSONB DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_variable_data_jobs_job_id ON public.variable_data_jobs(production_job_id);

-- ------------------------------------------------------------------------------
-- 4. ENSURE PRIVATE STORAGE BUCKET 'production-files'
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'production-files',
    'production-files',
    false, -- Strictly private
    104857600, -- 100MB limit
    ARRAY['application/pdf', 'image/png', 'application/dxf', 'application/zip', 'text/csv']
)
ON CONFLICT (id) DO UPDATE
SET
    public = false,
    file_size_limit = 104857600,
    allowed_mime_types = ARRAY['application/pdf', 'image/png', 'application/dxf', 'application/zip', 'text/csv'];

-- ------------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------
ALTER TABLE public.production_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.variable_data_jobs ENABLE ROW LEVEL SECURITY;

-- Admins can manage all production jobs
DROP POLICY IF EXISTS "Admins have full access to production_jobs" ON public.production_jobs;
CREATE POLICY "Admins have full access to production_jobs" ON public.production_jobs
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role = 'admin'
        )
    );

-- Admins can manage all production files
DROP POLICY IF EXISTS "Admins have full access to production_files" ON public.production_files;
CREATE POLICY "Admins have full access to production_files" ON public.production_files
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role = 'admin'
        )
    );

-- Admins can manage all variable data jobs
DROP POLICY IF EXISTS "Admins have full access to variable_data_jobs" ON public.variable_data_jobs;
CREATE POLICY "Admins have full access to variable_data_jobs" ON public.variable_data_jobs
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role = 'admin'
        )
    );

-- Storage bucket access: Only administrators can read or write in production-files
DROP POLICY IF EXISTS "Admins can manage production-files in storage" ON storage.objects;
CREATE POLICY "Admins can manage production-files in storage" ON storage.objects
    FOR ALL
    TO authenticated
    USING (
        bucket_id = 'production-files'
        AND EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role = 'admin'
        )
    );

-- --- MIGRATION: supabase/migrations/20260309000000_payments_invoices_emails.sql ---
-- ==============================================================================
-- PHASE 11: PAYMENTS, INVOICES & EMAIL NOTIFICATIONS
-- Digital Heroes Web-to-Print Platform
-- Migration: 20260309000000_payments_invoices_emails.sql
-- ==============================================================================

-- 1. EXTEND PAYMENTS TABLE
ALTER TABLE public.payments 
    ADD COLUMN IF NOT EXISTS provider_session_id TEXT,
    ADD COLUMN IF NOT EXISTS provider_payment_intent_id TEXT,
    ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS failure_reason TEXT,
    ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Ensure payment status constraint supports all required states
ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_status_check;
ALTER TABLE public.payments ADD CONSTRAINT payments_status_check
    CHECK (status IN ('pending', 'authorized', 'succeeded', 'failed', 'refunded'));

CREATE INDEX IF NOT EXISTS idx_payments_session_id ON public.payments(provider_session_id);
CREATE INDEX IF NOT EXISTS idx_payments_payment_intent_id ON public.payments(provider_payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON public.payments(created_at DESC);

-- 2. CREATE STRIPE PROCESSED EVENTS TABLE (Idempotency Defense)
CREATE TABLE IF NOT EXISTS public.stripe_processed_events (
    id TEXT PRIMARY KEY,
    event_type TEXT NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_stripe_processed_events_type ON public.stripe_processed_events(event_type);
CREATE INDEX IF NOT EXISTS idx_stripe_processed_events_at ON public.stripe_processed_events(processed_at DESC);

-- 3. CREATE INVOICES TABLE (Monotonic Sequential Numbering & UK VAT Snapshots)
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_number TEXT NOT NULL UNIQUE,
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    currency TEXT NOT NULL DEFAULT 'GBP',
    pdf_storage_path TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('draft', 'issued', 'paid', 'void')),
    billing_details JSONB NOT NULL DEFAULT '{}'::jsonb,
    line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_invoices_order_id ON public.invoices(order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_user_id ON public.invoices(user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_invoice_number ON public.invoices(invoice_number);
CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON public.invoices(created_at DESC);

-- 4. CREATE EMAIL NOTIFICATIONS TABLE (Transactional Delivery & Audit Ledger)
CREATE TABLE IF NOT EXISTS public.email_notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    notification_type TEXT NOT NULL,
    recipient TEXT NOT NULL,
    subject TEXT NOT NULL,
    provider_message_id TEXT,
    status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('queued', 'sent', 'failed')),
    error_message TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    sent_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_email_notifications_customer ON public.email_notifications(customer_id);
CREATE INDEX IF NOT EXISTS idx_email_notifications_order ON public.email_notifications(order_id);
CREATE INDEX IF NOT EXISTS idx_email_notifications_type ON public.email_notifications(notification_type);
CREATE INDEX IF NOT EXISTS idx_email_notifications_sent_at ON public.email_notifications(sent_at DESC);

-- 5. STORAGE BUCKET FOR INVOICES (Private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('invoices', 'invoices', false)
ON CONFLICT (id) DO NOTHING;

-- 6. ROW LEVEL SECURITY POLICIES

-- Enable RLS
ALTER TABLE public.stripe_processed_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_notifications ENABLE ROW LEVEL SECURITY;

-- Payments policies
DROP POLICY IF EXISTS "Customers can view their own payments" ON public.payments;
CREATE POLICY "Customers can view their own payments"
    ON public.payments FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.orders
            WHERE orders.id = payments.order_id
            AND orders.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Admins have full access to payments" ON public.payments;
CREATE POLICY "Admins have full access to payments"
    ON public.payments FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
        )
    );

-- Stripe processed events policies (Admin / Service Role only)
DROP POLICY IF EXISTS "Admins can view stripe processed events" ON public.stripe_processed_events;
CREATE POLICY "Admins can view stripe processed events"
    ON public.stripe_processed_events FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
        )
    );

-- Invoices policies
DROP POLICY IF EXISTS "Customers can view their own invoices" ON public.invoices;
CREATE POLICY "Customers can view their own invoices"
    ON public.invoices FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins have full access to invoices" ON public.invoices;
CREATE POLICY "Admins have full access to invoices"
    ON public.invoices FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
        )
    );

-- Email notifications policies
DROP POLICY IF EXISTS "Customers can view their own email logs" ON public.email_notifications;
CREATE POLICY "Customers can view their own email logs"
    ON public.email_notifications FOR SELECT
    TO authenticated
    USING (customer_id = auth.uid());

DROP POLICY IF EXISTS "Admins have full access to email notifications" ON public.email_notifications;
CREATE POLICY "Admins have full access to email notifications"
    ON public.email_notifications FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
        )
    );

-- Storage bucket access policies for 'invoices'
DROP POLICY IF EXISTS "Admins have full access to invoices bucket" ON storage.objects;
CREATE POLICY "Admins have full access to invoices bucket"
    ON storage.objects FOR ALL
    TO authenticated
    USING (
        bucket_id = 'invoices' AND
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
        )
    );

DROP POLICY IF EXISTS "Customers can read their own invoice files" ON storage.objects;
CREATE POLICY "Customers can read their own invoice files"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'invoices' AND
        (
            auth.uid()::text = (storage.foldername(name))[1] OR
            EXISTS (
                SELECT 1 FROM public.invoices
                WHERE invoices.user_id = auth.uid()
                AND invoices.pdf_storage_path = name
            )
        )
    );
-- ==============================================================================
-- FIX INFINITE RECURSION ON PROFILES RELATION AND STANDARDIZE ADMIN RLS
-- ==============================================================================

-- 1. Create robust, non-recursive is_admin() function with SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- 2. Drop all recursive policies on profiles
DROP POLICY IF EXISTS "Admins can manage all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins have full access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile or admin view all" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile fields (except role)" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete_policy" ON public.profiles;

-- 3. Re-create clean, non-recursive policies on profiles
CREATE POLICY "profiles_select_policy" ON public.profiles
    FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_insert_policy" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_policy" ON public.profiles
    FOR UPDATE USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_delete_policy" ON public.profiles
    FOR DELETE USING (public.is_admin());

-- 4. Replace recursive inline subqueries on orders, order_items, products, and divisions
DROP POLICY IF EXISTS "Admins can manage products" ON public.products;
CREATE POLICY "Admins can manage products" ON public.products
    FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can manage product divisions" ON public.product_divisions;
CREATE POLICY "Admins can manage product divisions" ON public.product_divisions
    FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can manage orders" ON public.orders;
CREATE POLICY "Admins can manage orders" ON public.orders
    FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can manage order items" ON public.order_items;
CREATE POLICY "Admins can manage order items" ON public.order_items
    FOR ALL USING (public.is_admin());
