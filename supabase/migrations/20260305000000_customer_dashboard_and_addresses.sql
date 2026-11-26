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
