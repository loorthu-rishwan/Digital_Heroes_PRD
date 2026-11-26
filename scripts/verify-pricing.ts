/**
 * Digital Heroes Instant Pricing Engine Verification Test
 * Tests calculation boundaries, option multipliers, add-ons, VAT, and validation.
 */

import { ALL_PRODUCTS } from '../config/products';
import { calculateProductPricing, validateConfiguration } from '../lib/pricing/calculator';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  } else {
    console.log(`✅ PASSED: ${message}`);
  }
}

console.log('--- DIGITAL HEROES PRICING ENGINE VERIFICATION ---\n');

// 1. Retrieve test product: custom-die-cut-stickers
const stickers = ALL_PRODUCTS.find((p) => p.slug === 'custom-die-cut-stickers');
assert(!!stickers, 'Product custom-die-cut-stickers exists in product catalogue');

if (stickers) {
  // Test 1: Base calculation (75mm × 75mm = 5625 sq mm, area = 9.00, base = 12.00 => rawUnit = 21.00)
  const baseConfig = {
    widthMm: 75,
    heightMm: 75,
    quantity: 1,
    selectedChoices: {
      'opt-material': 'mat-white-vinyl',
      'opt-finish': 'finish-gloss',
      'opt-adhesive': 'adh-perm',
    },
    selectedAddOns: [],
  };

  const pricing1 = calculateProductPricing(stickers, baseConfig);
  assert(pricing1.areaSqMm === 5625, `Area matches 5625 mm² (got ${pricing1.areaSqMm})`);
  assert(pricing1.areaPrice === 9.00, `Area price is 9.00 (got ${pricing1.areaPrice})`);
  assert(pricing1.rawUnitPrice === 21.00, `Raw unit price is 21.00 (got ${pricing1.rawUnitPrice})`);
  assert(pricing1.volumeDiscountPercentage === 0, `No volume discount for 1 unit (got ${pricing1.volumeDiscountPercentage}%)`);
  assert(pricing1.subtotal === 21.00, `Subtotal is 21.00 (got ${pricing1.subtotal})`);
  assert(pricing1.vatAmount === 4.20, `VAT is 4.20 (got ${pricing1.vatAmount})`);
  assert(pricing1.totalWithVat === 25.20, `Total with VAT is 25.20 (got ${pricing1.totalWithVat})`);

  // Test 2: Volume discount boundaries (49 -> 0%, 50 -> 10%, 99 -> 10%, 100 -> 20%, 250 -> 35%, 500 -> 45%)
  const q49 = calculateProductPricing(stickers, { ...baseConfig, quantity: 49 });
  assert(q49.volumeDiscountPercentage === 0, `Quantity 49 gets 0% discount (got ${q49.volumeDiscountPercentage}%)`);

  const q50 = calculateProductPricing(stickers, { ...baseConfig, quantity: 50 });
  assert(q50.volumeDiscountPercentage === 10, `Quantity 50 gets 10% discount (got ${q50.volumeDiscountPercentage}%)`);
  assert(q50.discountedUnitPrice === 18.90, `Discounted unit price at 50 is 18.90 (got ${q50.discountedUnitPrice})`);

  const q99 = calculateProductPricing(stickers, { ...baseConfig, quantity: 99 });
  assert(q99.volumeDiscountPercentage === 10, `Quantity 99 gets 10% discount (got ${q99.volumeDiscountPercentage}%)`);

  const q100 = calculateProductPricing(stickers, { ...baseConfig, quantity: 100 });
  assert(q100.volumeDiscountPercentage === 20, `Quantity 100 gets 20% discount (got ${q100.volumeDiscountPercentage}%)`);

  const q250 = calculateProductPricing(stickers, { ...baseConfig, quantity: 250 });
  assert(q250.volumeDiscountPercentage === 35, `Quantity 250 gets 35% discount (got ${q250.volumeDiscountPercentage}%)`);

  const q500 = calculateProductPricing(stickers, { ...baseConfig, quantity: 500 });
  assert(q500.volumeDiscountPercentage === 45, `Quantity 500 gets 45% discount (got ${q500.volumeDiscountPercentage}%)`);

  // Test 3: Upsell next tier evaluation
  assert(!!q49.nextTier, 'Quantity 49 has nextTier populated');
  if (q49.nextTier) {
    assert(q49.nextTier.minQuantity === 50, `Next tier target is 50 (got ${q49.nextTier.minQuantity})`);
    assert(q49.nextTier.additionalUnitsNeeded === 1, `Additional units needed is 1 (got ${q49.nextTier.additionalUnitsNeeded})`);
    assert(q49.nextTier.discountPercentage === 10, `Next tier discount is 10% (got ${q49.nextTier.discountPercentage}%)`);
  }

  // Test 4: Option Multipliers & Add-ons
  const premiumConfig = {
    ...baseConfig,
    quantity: 100,
    selectedChoices: {
      'opt-material': 'mat-holographic', // 1.35 multiplier
      'opt-finish': 'finish-heavy-duty', // 1.30 multiplier + 2.50 flat adder
      'opt-adhesive': 'adh-perm',
    },
    selectedAddOns: ['addon-rush'], // +15.00
  };

  const premiumPricing = calculateProductPricing(stickers, premiumConfig);
  assert(premiumPricing.optionsMultiplier > 1.7, `Combined options multiplier is applied (>1.7)`);
  assert(premiumPricing.addOnsTotal === 15.00, `Add-ons total is 15.00 (got ${premiumPricing.addOnsTotal})`);
  assert(premiumPricing.leadTimeDays === 1, `Rush add-on reduced lead time to 1 day (got ${premiumPricing.leadTimeDays})`);

  // Test 5: Validation checks
  const validCheck = validateConfiguration(stickers, baseConfig);
  assert(validCheck.valid, 'Base configuration is valid');

  const invalidQty = validateConfiguration(stickers, { ...baseConfig, quantity: 0 });
  assert(!invalidQty.valid, '0 quantity fails validation');

  const invalidDimension = validateConfiguration(stickers, { ...baseConfig, widthMm: 10 });
  assert(!invalidDimension.valid, 'Below min width fails validation');
}

// Test 6: Fixed size product (self-inking-company-stamp)
const stamp = ALL_PRODUCTS.find((p) => p.slug === 'self-inking-company-stamp');
assert(!!stamp, 'Product self-inking-company-stamp exists');
if (stamp) {
  const stampPricing = calculateProductPricing(stamp, {
    widthMm: 58,
    heightMm: 22,
    quantity: 5,
    selectedChoices: {
      'opt-ink': 'ink-black',
      'opt-casing': 'case-black',
    },
    selectedAddOns: [],
  });
  assert(stampPricing.areaPrice === 0, `Fixed size product has 0 area rate addition (got ${stampPricing.areaPrice})`);
  assert(stampPricing.volumeDiscountPercentage === 10, `5 units gets 10% volume discount`);
}

console.log('\n✨ ALL PRICING VERIFICATION TESTS PASSED SUCCESSFULLY! ✨');
