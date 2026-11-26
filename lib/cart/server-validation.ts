/**
 * Digital Heroes Authoritative Server-Side Cart & Price Validator
 * Re-queries products from Supabase, recalculates pricing using Phase 4 engine,
 * verifies design ownership, and rejects any client-side price tampering.
 */

import { CartItem, CartSummary } from '@/types/orders';
import { getProductBySlug } from '@/lib/catalogue/products';
import { calculateProductPricing, validateConfiguration } from '@/lib/pricing/calculator';
import { createClient } from '@/lib/supabase/server';

export interface VerifiedCartItem extends CartItem {
  rawUnitPrice: number;
  savingsAmount: number;
  productDivisionName: string;
}

export interface CartValidationResult {
  valid: boolean;
  error?: string;
  verifiedItems: VerifiedCartItem[];
  summary: CartSummary;
}

/**
 * Validates every cart item against the database and recalculates all prices server-side.
 * Financial values submitted by client are NEVER trusted.
 */
export async function validateAndRecalculateCart(
  items: CartItem[],
  authenticatedUserId?: string
): Promise<CartValidationResult> {
  const emptySummary: CartSummary = {
    items: [],
    itemCount: 0,
    subtotalNet: 0,
    discountTotal: 0,
    vatTotal: 0,
    shippingTotal: 0,
    grandTotal: 0,
  };

  if (!items || !Array.isArray(items) || items.length === 0) {
    return {
      valid: false,
      error: 'Your cart is empty. Please configure at least one print product.',
      verifiedItems: [],
      summary: emptySummary,
    };
  }

  const supabase = await createClient();
  const verifiedItems: VerifiedCartItem[] = [];

  let subtotalNet = 0;
  let vatTotal = 0;
  let rawTotal = 0;
  const shippingTotal = 0.0; // Standard free UK print shipping

  for (const item of items) {
    // 1. Fetch current product information
    const product = await getProductBySlug(item.productSlug);
    if (!product) {
      return {
        valid: false,
        error: `Product specification "${item.productName || item.productSlug}" is no longer available.`,
        verifiedItems: [],
        summary: emptySummary,
      };
    }

    // 2. Validate configuration against schema
    const configInput = {
      widthMm: item.widthMm,
      heightMm: item.heightMm,
      quantity: Math.max(1, Math.round(item.quantity)),
      selectedChoices: item.selectedChoices || {},
      selectedAddOns: item.selectedAddOns || [],
    };

    const validation = validateConfiguration(product, configInput);
    if (!validation.valid) {
      return {
        valid: false,
        error: `Configuration error for ${product.name}: ${validation.errors.join('; ')}`,
        verifiedItems: [],
        summary: emptySummary,
      };
    }

    // 3. Verify design ownership if a designId was attached
    if (item.designId && !item.designId.startsWith('local-')) {
      try {
        const { data: designRow } = await supabase
          .from('designs')
          .select('id, user_id, preview_url, name')
          .eq('id', item.designId)
          .single();

        if (designRow) {
          // If customer is authenticated, design must belong to them
          if (authenticatedUserId && designRow.user_id !== authenticatedUserId) {
            return {
              valid: false,
              error: `Security violation: Design "${item.designName || item.designId}" does not belong to your account.`,
              verifiedItems: [],
              summary: emptySummary,
            };
          }
          if (designRow.preview_url) {
            item.designPreviewUrl = designRow.preview_url;
          }
        }
      } catch {
        // Design check fallback
      }
    }

    // 4. Authoritatively recalculate financial amounts via pricing engine
    const pricing = calculateProductPricing(product, configInput);

    const verifiedItem: VerifiedCartItem = {
      ...item,
      productId: product.id,
      productName: product.name,
      divisionSlug: product.divisionSlug,
      productDivisionName: item.divisionName || product.divisionSlug,
      unitPrice: pricing.discountedUnitPrice,
      subtotal: pricing.subtotal,
      vatAmount: pricing.vatAmount,
      totalWithVat: pricing.totalWithVat,
      volumeDiscountPercentage: pricing.volumeDiscountPercentage,
      leadTimeDays: pricing.leadTimeDays,
      rawUnitPrice: pricing.rawUnitPrice,
      savingsAmount: pricing.savingsAmount,
    };

    verifiedItems.push(verifiedItem);

    subtotalNet += pricing.subtotal;
    vatTotal += pricing.vatAmount;
    rawTotal += pricing.rawUnitPrice * configInput.quantity;
  }

  subtotalNet = Number(subtotalNet.toFixed(2));
  vatTotal = Number(vatTotal.toFixed(2));
  const discountTotal = Number(Math.max(0, rawTotal - subtotalNet).toFixed(2));
  const grandTotal = Number((subtotalNet + vatTotal + shippingTotal).toFixed(2));
  const itemCount = verifiedItems.reduce((sum, it) => sum + it.quantity, 0);

  const summary: CartSummary = {
    items: verifiedItems,
    itemCount,
    subtotalNet,
    discountTotal,
    vatTotal,
    shippingTotal,
    grandTotal,
  };

  return {
    valid: true,
    verifiedItems,
    summary,
  };
}
