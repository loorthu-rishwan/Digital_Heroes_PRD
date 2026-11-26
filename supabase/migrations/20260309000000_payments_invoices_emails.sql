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
