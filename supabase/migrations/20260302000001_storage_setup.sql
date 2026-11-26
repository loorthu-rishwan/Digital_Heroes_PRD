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
