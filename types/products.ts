/**
 * Digital Heroes Product & Division Types
 * Parameter-driven dynamic sizing, configuration schemas, and instant pricing models.
 */

export interface VolumeDiscountTier {
  minQuantity: number;
  discountPercentage: number;
  label?: string;
}

export interface DimensionConstraint {
  minWidthMm: number;
  maxWidthMm: number;
  minHeightMm: number;
  maxHeightMm: number;
  defaultWidthMm: number;
  defaultHeightMm: number;
  stepMm?: number;
}

export interface PresetDimension {
  id: string;
  name: string;
  widthMm: number;
  heightMm: number;
  isDefault?: boolean;
}

export interface ProductOptionChoice {
  id: string;
  name: string;
  description?: string;
  skuModifier?: string;
  priceMultiplier: number;
  priceFlatAdder: number;
  isDefault?: boolean;
}

export interface ProductOptionGroup {
  id: string;
  name: string;
  type: 'material' | 'finish' | 'adhesive' | 'corner' | 'ink_color' | 'mount' | 'custom';
  required: boolean;
  choices: ProductOptionChoice[];
}

export interface ProductAddOn {
  id: string;
  name: string;
  description: string;
  priceFlatAdder: number;
  priceMultiplier?: number;
  isDefault?: boolean;
}

export interface ProductDivisionConfig {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  sortOrder: number;
  leadTimeDays: number;
  badge: string;
  iconName: string;
  accentColor?: string;
  highlights: string[];
  materials: string[];
  recommendedUses: string[];
  sampleSpecs: {
    resolutionDpi: number;
    bleedMm: number;
    safeZoneMm: number;
    colorProfile: string;
  };
}

export type PricingModel = 'area_based' | 'fixed_size' | 'quantity_bracket' | 'perimeter_cut';

export interface ConfigurableProduct {
  id: string;
  divisionSlug: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  dimensions: DimensionConstraint;
  presetDimensions?: PresetDimension[];
  allowCustomDimensions?: boolean;
  pricingModel?: PricingModel;
  basePrice: number;
  pricePerSqMm: number;
  volumeDiscounts: VolumeDiscountTier[];
  options: ProductOptionGroup[];
  addOns?: ProductAddOn[];
  allowVariableData: boolean;
  bleedMm: number;
  safeZoneMm: number;
  images?: string[];
  leadTimeDays?: number;
  specifications?: Record<string, string>;
  isPopular?: boolean;
}

export interface SelectedConfiguration {
  widthMm: number;
  heightMm: number;
  quantity: number;
  orientation?: 'landscape' | 'portrait' | 'square';
  selectedChoices: Record<string, string>; // groupId -> choiceId
  selectedAddOns: string[]; // addOn ids
}

export interface CalculatedPricing {
  baseUnitRate: number;
  areaSqMm: number;
  areaPrice: number;
  optionsMultiplier: number;
  optionsFlatAdders: number;
  addOnsTotal: number;
  rawUnitPrice: number;
  volumeDiscountPercentage: number;
  discountedUnitPrice: number;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  totalWithVat: number;
  savingsAmount: number;
  nextTier?: {
    minQuantity: number;
    discountPercentage: number;
    additionalUnitsNeeded: number;
    potentialSavingsPercentage: number;
  } | null;
  leadTimeDays: number;
}
