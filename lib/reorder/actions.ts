'use server';

import { getCurrentUser } from '@/lib/auth/server';
import { getProductBySlug } from '@/lib/catalogue/products';
import { validateConfiguration } from '@/lib/pricing/calculator';
import { createClient } from '@/lib/supabase/server';
import { CartItem } from '@/types/orders';

export interface SkippedReorderItem {
  productName: string;
  reason: string;
}

export interface ReorderResult {
  success: boolean;
  eligibleItems: Array<
    Omit<
      CartItem,
      'id' | 'createdAt' | 'unitPrice' | 'subtotal' | 'vatAmount' | 'totalWithVat' | 'volumeDiscountPercentage'
    >
  >;
  skippedItems: SkippedReorderItem[];
  error?: string;
}

export async function prepareReorderAction(rawOrderItems: Array<Record<string, unknown>>): Promise<ReorderResult> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return {
        success: false,
        eligibleItems: [],
        skippedItems: [],
        error: 'You must be signed in to reorder items.',
      };
    }

    if (!rawOrderItems || rawOrderItems.length === 0) {
      return {
        success: false,
        eligibleItems: [],
        skippedItems: [],
        error: 'No order items to reorder.',
      };
    }

    const supabase = await createClient();
    const eligibleItems: ReorderResult['eligibleItems'] = [];
    const skippedItems: SkippedReorderItem[] = [];

    for (const item of rawOrderItems) {
      const cfg = (item.configuration || {}) as Record<string, unknown>;
      const productName = (cfg.productName as string) || 'Print Item';
      const productSlug = (cfg.productSlug as string) || '';

      if (!productSlug) {
        skippedItems.push({
          productName,
          reason: 'Item snapshot is missing product identifier.',
        });
        continue;
      }

      // 1. Retrieve current product from catalogue
      const product = await getProductBySlug(productSlug);
      if (!product) {
        skippedItems.push({
          productName,
          reason: 'This product specification has been retired or is currently unavailable.',
        });
        continue;
      }

      // 2. Validate geometry and options
      const widthMm = Number(cfg.widthMm) || product.dimensions.defaultWidthMm;
      const heightMm = Number(cfg.heightMm) || product.dimensions.defaultHeightMm;
      const quantity = Math.max(1, Number(item.quantity) || 100);
      const selectedChoices = (cfg.selectedChoices || {}) as Record<string, string>;
      const selectedAddOns = ((cfg.selectedAddOns as string[]) || []).filter(Boolean);

      const configInput = {
        widthMm,
        heightMm,
        quantity,
        selectedChoices,
        selectedAddOns,
      };

      const validation = validateConfiguration(product, configInput);
      if (!validation.valid) {
        skippedItems.push({
          productName: product.name,
          reason: `Previous specifications are no longer valid: ${validation.errors.join('; ')}`,
        });
        continue;
      }

      // 3. Verify design accessibility if attached
      let validDesignId: string | undefined = undefined;
      let validDesignName: string | undefined = cfg.designName as string | undefined;
      let validPreviewUrl: string | undefined = cfg.designPreviewUrl as string | undefined;

      if (item.design_id) {
        const { data: designRow } = await supabase
          .from('designs')
          .select('id, user_id, name, preview_url')
          .eq('id', item.design_id)
          .maybeSingle();

        if (designRow && designRow.user_id === user.id) {
          validDesignId = designRow.id;
          if (designRow.name) validDesignName = designRow.name;
          if (designRow.preview_url) validPreviewUrl = designRow.preview_url;
        } else {
          // Design was deleted or belongs to someone else; allow reordering specs without dead link
          validDesignId = undefined;
        }
      }

      eligibleItems.push({
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        divisionSlug: product.divisionSlug,
        widthMm,
        heightMm,
        quantity,
        selectedChoices,
        selectedAddOns,
        designId: validDesignId,
        designName: validDesignName,
        designPreviewUrl: validPreviewUrl,
      });
    }

    return {
      success: true,
      eligibleItems,
      skippedItems,
    };
  } catch (err) {
    console.error('Reorder error in prepareReorderAction:', err);
    return {
      success: false,
      eligibleItems: [],
      skippedItems: [],
      error: 'An unexpected error occurred while verifying items for reorder.',
    };
  }
}
