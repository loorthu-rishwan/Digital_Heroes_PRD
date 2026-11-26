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
CREATE POLICY "Customers can insert own orders" ON public.orders
    FOR INSERT WITH CHECK (auth.uid() = user_id);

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
CREATE POLICY "Customers can insert own order items" ON public.order_items
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.orders
            WHERE orders.id = order_items.order_id
            AND orders.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Customers can view own order events" ON public.order_events;
CREATE POLICY "Customers can view own order events" ON public.order_events
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.orders
            WHERE orders.id = order_events.order_id
            AND (orders.user_id = auth.uid() OR public.is_admin())
        )
    );
