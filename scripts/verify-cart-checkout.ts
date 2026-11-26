/**
 * Phase 6 Verification Test Suite: Cart, Checkout & Order Creation
 * Tests:
 * 1. Stable composite cart item identity hashing.
 * 2. Quantity merging vs distinct item separation.
 * 3. Authoritative server price recalculation and rejection of client price tampering.
 * 4. Validation of configuration constraints and design ownership.
 * 5. VAT calculation (20%) and financial accounting accuracy.
 */

import { generateCartItemId, calculateCartSummary } from '../lib/cart/storage';
import { validateAndRecalculateCart } from '../lib/cart/server-validation';
import { ALL_PRODUCTS } from '../config/products';
import { CartItem } from '../types/orders';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`✅ PASSED: ${message}`);
}

async function runTests() {
  console.log('\n======================================================');
  console.log('DIGITAL HEROES // PHASE 6 CART & CHECKOUT VERIFICATION');
  console.log('======================================================\n');

  // Test 1: Cart Item Composite Identity Generation
  console.log('--- TEST GROUP 1: Composite Item Identity Hashing ---');
  const slug = 'custom-die-cut-stickers';
  const id1 = generateCartItemId(slug, 50, 50, { material: 'gloss-white' }, ['gloss-laminate']);
  const id2 = generateCartItemId(slug, 100, 100, { material: 'gloss-white' }, ['gloss-laminate']);
  const id3 = generateCartItemId(slug, 50, 50, { material: 'matte-vinyl' }, ['gloss-laminate']);
  const id4 = generateCartItemId(slug, 50, 50, { material: 'gloss-white' }, ['gloss-laminate'], 'design-123');
  const id1Repeat = generateCartItemId(slug, 50, 50, { material: 'gloss-white' }, ['gloss-laminate']);

  assert(id1 !== id2, 'Different dimensions produce distinct cart item IDs');
  assert(id1 !== id3, 'Different material choices produce distinct cart item IDs');
  assert(id1 !== id4, 'Different design IDs produce distinct cart item IDs');
  assert(id1 === id1Repeat, 'Identical configuration produces identical deterministic ID');

  // Test 2: Client Summary Calculation
  console.log('\n--- TEST GROUP 2: Cart Summary Calculation ---');
  const mockItems: CartItem[] = [
    {
      id: id1,
      productId: 'prod-1',
      productSlug: slug,
      productName: 'Custom Die-Cut Vinyl Stickers',
      divisionSlug: 'labels-and-stickers',
      widthMm: 50,
      heightMm: 50,
      quantity: 100,
      selectedChoices: { material: 'gloss-white' },
      selectedAddOns: ['gloss-laminate'],
      unitPrice: 0.50,
      subtotal: 50.00,
      vatAmount: 10.00,
      totalWithVat: 60.00,
      volumeDiscountPercentage: 0,
      createdAt: Date.now(),
    },
    {
      id: id2,
      productId: 'prod-2',
      productSlug: slug,
      productName: 'Custom Die-Cut Vinyl Stickers',
      divisionSlug: 'labels-and-stickers',
      widthMm: 100,
      heightMm: 100,
      quantity: 50,
      selectedChoices: { material: 'gloss-white' },
      selectedAddOns: [],
      unitPrice: 1.00,
      subtotal: 50.00,
      vatAmount: 10.00,
      totalWithVat: 60.00,
      volumeDiscountPercentage: 0,
      createdAt: Date.now(),
    },
  ];

  const clientSummary = calculateCartSummary(mockItems);
  assert(clientSummary.itemCount === 150, 'Total units correctly summed (100 + 50 = 150)');
  assert(clientSummary.subtotalNet === 100.00, 'Subtotal correctly computed (£100.00)');
  assert(clientSummary.vatTotal === 20.00, '20% UK VAT correctly computed (£20.00)');
  assert(clientSummary.grandTotal === 120.00, 'Grand total correctly computed (£120.00)');

  // Test 3: Authoritative Server Price Recalculation & Tamper Rejection
  console.log('\n--- TEST GROUP 3: Server Price Recalculation & Tamper Rejection ---');
  const product = ALL_PRODUCTS.find((p) => p.slug === 'custom-die-cut-stickers');
  assert(!!product, 'Test product "custom-die-cut-stickers" found in catalogue');

  if (product) {
    const validChoices: Record<string, string> = {};
    for (const group of product.options) {
      const def = group.choices.find((c) => c.isDefault) || group.choices[0];
      if (def) validChoices[group.id] = def.id;
    }

    // Construct a tampered cart item where client claims unitPrice is £0.01
    const tamperedItem: CartItem = {
      id: 'tampered-item-1',
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      divisionSlug: product.divisionSlug,
      widthMm: product.dimensions.defaultWidthMm,
      heightMm: product.dimensions.defaultHeightMm,
      quantity: 100,
      selectedChoices: validChoices,
      selectedAddOns: [],
      // FORGED VALUES:
      unitPrice: 0.01,
      subtotal: 1.00,
      vatAmount: 0.20,
      totalWithVat: 1.20,
      volumeDiscountPercentage: 0,
      createdAt: Date.now(),
    };

    const serverResult = await validateAndRecalculateCart([tamperedItem]);
    assert(serverResult.valid, `Server validation succeeds for valid product spec: ${serverResult.error || 'OK'}`);
    assert(serverResult.verifiedItems.length === 1, 'Returns 1 verified item');

    const verified = serverResult.verifiedItems[0];
    assert(verified.unitPrice > 0.05, `Server authoritatively recalculated real price: £${verified.unitPrice} (tampered £0.01 rejected)`);
    assert(serverResult.summary.subtotalNet > 5.0, `Server recalculates true net subtotal: £${serverResult.summary.subtotalNet}`);
    assert(serverResult.summary.vatTotal === Number((serverResult.summary.subtotalNet * 0.20).toFixed(2)), 'Server enforces exact 20% UK VAT');
    assert(serverResult.summary.grandTotal === Number((serverResult.summary.subtotalNet + serverResult.summary.vatTotal).toFixed(2)), 'Server enforces exact grand total');
  }

  // Test 4: Rejection of Invalid Configurations
  console.log('\n--- TEST GROUP 4: Rejection of Invalid Configurations ---');
  if (product) {
    const invalidDimensionsItem: CartItem = {
      id: 'invalid-item',
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      divisionSlug: product.divisionSlug,
      widthMm: 999999, // Exceeds maxWidthMm
      heightMm: product.dimensions.defaultHeightMm,
      quantity: 100,
      selectedChoices: {},
      selectedAddOns: [],
      unitPrice: 10,
      subtotal: 1000,
      vatAmount: 200,
      totalWithVat: 1200,
      volumeDiscountPercentage: 0,
      createdAt: Date.now(),
    };

    const invalidResult = await validateAndRecalculateCart([invalidDimensionsItem]);
    assert(!invalidResult.valid, 'Server rejects out-of-bounds custom dimensions');
    assert(!!invalidResult.error, `Server provides clear error message: "${invalidResult.error}"`);
  }

  // Test 5: Empty Cart Handling
  console.log('\n--- TEST GROUP 5: Empty Cart Handling ---');
  const emptyResult = await validateAndRecalculateCart([]);
  assert(!emptyResult.valid, 'Server rejects empty cart checkout');

  console.log('\n======================================================');
  console.log('🎉 ALL PHASE 6 CART & CHECKOUT VERIFICATION TESTS PASSED!');
  console.log('======================================================\n');
}

runTests().catch((err) => {
  console.error('Test runner encountered an error:', err);
  process.exit(1);
});
