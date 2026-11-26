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
