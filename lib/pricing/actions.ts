'use server';

import { getProductBySlug } from '@/lib/catalogue/products';
import { calculateProductPricing, validateConfiguration } from '@/lib/pricing/calculator';
import { SelectedConfiguration, CalculatedPricing } from '@/types/products';

export interface AuthoritativePriceResult {
  success: boolean;
  pricing?: CalculatedPricing;
  errors?: string[];
}

/**
 * Server action that authoritatively recalculates and validates product pricing.
 * Prevents client-side price tampering when submitting to checkout or cart.
 */
export async function calculateAuthoritativePriceAction(
  productSlug: string,
  config: SelectedConfiguration
): Promise<AuthoritativePriceResult> {
  const product = await getProductBySlug(productSlug);
  if (!product) {
    return {
      success: false,
      errors: [`Product "${productSlug}" not found or inactive.`],
    };
  }

  const validation = validateConfiguration(product, config);
  if (!validation.valid) {
    return {
      success: false,
      errors: validation.errors,
    };
  }

  const pricing = calculateProductPricing(product, config);

  return {
    success: true,
    pricing,
  };
}
