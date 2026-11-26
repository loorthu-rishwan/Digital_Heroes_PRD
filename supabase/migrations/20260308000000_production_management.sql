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
