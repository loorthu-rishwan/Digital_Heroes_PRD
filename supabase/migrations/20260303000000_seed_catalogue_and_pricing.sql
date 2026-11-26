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
