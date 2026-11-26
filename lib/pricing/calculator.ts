/**
 * Digital Heroes Centralized Pricing Engine
 * Production-ready calculations for physical print manufacturing.
 * Supports area-based rates, fixed sizes, option multipliers, add-ons, volume breaks, and UK VAT.
 */

import {
  ConfigurableProduct,
  SelectedConfiguration,
  CalculatedPricing,
  ProductOptionChoice,
} from '@/types/products';
import { PricingBreakdown } from '@/types/orders';

export interface CalculationInput {
  widthMm: number;
  heightMm: number;
  quantity: number;
  basePrice: number;
  pricePerSqMm: number;
  selectedChoices?: ProductOptionChoice[];
  volumeDiscounts?: Array<{ minQuantity: number; discountPercentage: number }>;
  vatRate?: number;
}

/**
 * Legacy single-call calculation function to maintain 100% backward compatibility
 */
export function calculatePrintPrice(input: CalculationInput): PricingBreakdown {
  const {
    widthMm,
    heightMm,
    quantity,
    basePrice,
    pricePerSqMm,
    selectedChoices = [],
    volumeDiscounts = [],
    vatRate = 0.20,
  } = input;

  const clampedWidth = Math.max(10, widthMm);
  const clampedHeight = Math.max(10, heightMm);
  const clampedQuantity = Math.max(1, Math.round(quantity));
  const areaSqMm = clampedWidth * clampedHeight;
  const areaPrice = areaSqMm * pricePerSqMm;

  let optionsMultiplier = 1.0;
  let optionsFlatAdders = 0.0;

  for (const choice of selectedChoices) {
    if (choice.priceMultiplier && choice.priceMultiplier > 0) {
      optionsMultiplier *= choice.priceMultiplier;
    }
    if (choice.priceFlatAdder) {
      optionsFlatAdders += choice.priceFlatAdder;
    }
  }

  const rawUnitPrice = Math.max(
    0.05,
    (basePrice + areaPrice) * optionsMultiplier + optionsFlatAdders
  );

  const sortedDiscounts = [...volumeDiscounts].sort(
    (a, b) => b.minQuantity - a.minQuantity
  );

  let volumeDiscountPercentage = 0;
  for (const tier of sortedDiscounts) {
    if (clampedQuantity >= tier.minQuantity) {
      volumeDiscountPercentage = tier.discountPercentage;
      break;
    }
  }

  const discountFactor = 1 - volumeDiscountPercentage / 100;
  const discountedUnitPrice = Number((rawUnitPrice * discountFactor).toFixed(4));
  const subtotal = Number((discountedUnitPrice * clampedQuantity).toFixed(2));
  const vatAmount = Number((subtotal * vatRate).toFixed(2));
  const totalWithVat = Number((subtotal + vatAmount).toFixed(2));
  const savingsAmount = Number(
    ((rawUnitPrice * clampedQuantity) - subtotal).toFixed(2)
  );

  return {
    baseUnitRate: basePrice,
    areaSqMm,
    areaPrice: Number(areaPrice.toFixed(4)),
    optionsMultiplier,
    optionsFlatAdders,
    rawUnitPrice: Number(rawUnitPrice.toFixed(4)),
    volumeDiscountPercentage,
    discountedUnitPrice,
    subtotal,
    vatRate,
    vatAmount,
    totalWithVat,
    savingsAmount,
  };
}

/**
 * Full-featured product pricing calculator using product schema and user configuration.
 */
export function calculateProductPricing(
  product: ConfigurableProduct,
  config: SelectedConfiguration
): CalculatedPricing {
  const vatRate = 0.20; // 20% UK standard VAT
  const clampedQuantity = Math.max(1, Math.round(config.quantity || 1));

  // Determine clamped dimensions
  let widthMm = config.widthMm;
  let heightMm = config.heightMm;

  if (product.pricingModel === 'fixed_size') {
    // Look up preset if available
    const preset = product.presetDimensions?.find(
      (p) => p.widthMm === widthMm && p.heightMm === heightMm
    );
    if (!preset && product.presetDimensions && product.presetDimensions.length > 0) {
      widthMm = product.presetDimensions[0].widthMm;
      heightMm = product.presetDimensions[0].heightMm;
    }
  } else {
    widthMm = Math.max(
      product.dimensions.minWidthMm,
      Math.min(product.dimensions.maxWidthMm, widthMm || product.dimensions.defaultWidthMm)
    );
    heightMm = Math.max(
      product.dimensions.minHeightMm,
      Math.min(product.dimensions.maxHeightMm, heightMm || product.dimensions.defaultHeightMm)
    );
  }

  const areaSqMm = widthMm * heightMm;
  const areaPrice =
    product.pricingModel === 'fixed_size'
      ? 0
      : Number((areaSqMm * (product.pricePerSqMm || 0)).toFixed(4));

  // Evaluate selected option choices
  let optionsMultiplier = 1.0;
  let optionsFlatAdders = 0.0;

  for (const group of product.options) {
    const chosenId = config.selectedChoices?.[group.id];
    const choice =
      group.choices.find((c) => c.id === chosenId) ||
      group.choices.find((c) => c.isDefault) ||
      group.choices[0];

    if (choice) {
      if (choice.priceMultiplier && choice.priceMultiplier > 0) {
        optionsMultiplier *= choice.priceMultiplier;
      }
      if (choice.priceFlatAdder) {
        optionsFlatAdders += choice.priceFlatAdder;
      }
    }
  }

  // Evaluate selected add-ons
  let addOnsTotal = 0.0;
  if (product.addOns && config.selectedAddOns) {
    for (const addonId of config.selectedAddOns) {
      const addon = product.addOns.find((a) => a.id === addonId);
      if (addon) {
        addOnsTotal += addon.priceFlatAdder;
      }
    }
  }

  // Base raw unit price before volume scaling
  const rawUnitPrice = Math.max(
    0.10,
    Number(
      ((product.basePrice + areaPrice) * optionsMultiplier + optionsFlatAdders).toFixed(4)
    )
  );

  // Volume discount calculation
  const sortedTiers = [...(product.volumeDiscounts || [])].sort(
    (a, b) => b.minQuantity - a.minQuantity
  );

  let volumeDiscountPercentage = 0;
  for (const tier of sortedTiers) {
    if (clampedQuantity >= tier.minQuantity) {
      volumeDiscountPercentage = tier.discountPercentage;
      break;
    }
  }

  // Identify next tier for volume upsell
  // Find tiers with minQuantity > clampedQuantity, sorted ascending
  const upcomingTiers = [...(product.volumeDiscounts || [])]
    .filter((t) => t.minQuantity > clampedQuantity)
    .sort((a, b) => a.minQuantity - b.minQuantity);

  let nextTier = null;
  if (upcomingTiers.length > 0) {
    const target = upcomingTiers[0];
    nextTier = {
      minQuantity: target.minQuantity,
      discountPercentage: target.discountPercentage,
      additionalUnitsNeeded: target.minQuantity - clampedQuantity,
      potentialSavingsPercentage: target.discountPercentage - volumeDiscountPercentage,
    };
  }

  const discountFactor = 1 - volumeDiscountPercentage / 100;
  const discountedUnitPrice = Number((rawUnitPrice * discountFactor).toFixed(4));
  const subtotal = Number((discountedUnitPrice * clampedQuantity + addOnsTotal).toFixed(2));
  const vatAmount = Number((subtotal * vatRate).toFixed(2));
  const totalWithVat = Number((subtotal + vatAmount).toFixed(2));
  const savingsAmount = Number(
    ((rawUnitPrice * clampedQuantity) - (discountedUnitPrice * clampedQuantity)).toFixed(2)
  );

  // Lead time evaluation
  let leadTimeDays = product.leadTimeDays || 3;
  if (config.selectedAddOns?.some((id) => id.includes('rush'))) {
    leadTimeDays = Math.max(1, leadTimeDays - 1);
  }

  return {
    baseUnitRate: product.basePrice,
    areaSqMm,
    areaPrice,
    optionsMultiplier: Number(optionsMultiplier.toFixed(3)),
    optionsFlatAdders: Number(optionsFlatAdders.toFixed(2)),
    addOnsTotal: Number(addOnsTotal.toFixed(2)),
    rawUnitPrice,
    volumeDiscountPercentage,
    discountedUnitPrice,
    subtotal,
    vatRate,
    vatAmount,
    totalWithVat,
    savingsAmount,
    nextTier,
    leadTimeDays,
  };
}

/**
 * Validates a configuration before submitting to cart or visual designer.
 */
export function validateConfiguration(
  product: ConfigurableProduct,
  config: SelectedConfiguration
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!config.quantity || config.quantity < 1) {
    errors.push('Quantity must be at least 1.');
  }
  if (config.quantity > 500000) {
    errors.push('Maximum online order quantity is 500,000 units.');
  }

  if (product.pricingModel !== 'fixed_size') {
    if (config.widthMm < product.dimensions.minWidthMm) {
      errors.push(`Width must be at least ${product.dimensions.minWidthMm} mm.`);
    }
    if (config.widthMm > product.dimensions.maxWidthMm) {
      errors.push(`Width cannot exceed ${product.dimensions.maxWidthMm} mm.`);
    }
    if (config.heightMm < product.dimensions.minHeightMm) {
      errors.push(`Height must be at least ${product.dimensions.minHeightMm} mm.`);
    }
    if (config.heightMm > product.dimensions.maxHeightMm) {
      errors.push(`Height cannot exceed ${product.dimensions.maxHeightMm} mm.`);
    }
  }

  for (const group of product.options) {
    if (group.required) {
      const chosen = config.selectedChoices?.[group.id];
      if (!chosen) {
        errors.push(`Please select an option for ${group.name}.`);
      } else if (!group.choices.some((c) => c.id === chosen)) {
        errors.push(`Invalid selection for ${group.name}.`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
