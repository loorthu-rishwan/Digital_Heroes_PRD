/**
 * Digital Heroes Cart Storage & Client-Side Identity Architecture
 * Manages localStorage persistence, unique composite item identity,
 * and cross-tab/cross-component synchronization via CustomEvents.
 */

import { CartItem, CartSummary } from '@/types/orders';
import { ALL_PRODUCTS } from '@/config/products';
import { calculateProductPricing } from '@/lib/pricing/calculator';

export const CART_STORAGE_KEY = 'digital_heroes_cart_v1';
export const CART_UPDATED_EVENT = 'dh_cart_updated';

/**
 * Generates a stable deterministic composite ID for a cart item.
 * Guarantees distinct line items for different configurations or designs.
 */
export function generateCartItemId(
  productSlug: string,
  widthMm: number,
  heightMm: number,
  selectedChoices: Record<string, string>,
  selectedAddOns: string[] = [],
  designId?: string
): string {
  // Sort choice keys deterministically
  const sortedChoices = Object.keys(selectedChoices || {})
    .sort()
    .map((k) => `${k}:${selectedChoices[k]}`)
    .join('|');

  const sortedAddOns = [...(selectedAddOns || [])].sort().join('|');
  const designPart = designId && designId.trim() ? designId.trim() : 'nodesign';

  const rawKey = `${productSlug}__${widthMm}x${heightMm}__${sortedChoices}__${sortedAddOns}__${designPart}`;

  // Simple string hash for cleaner ID
  let hash = 0;
  for (let i = 0; i < rawKey.length; i++) {
    hash = (hash << 5) - hash + rawKey.charCodeAt(i);
    hash |= 0;
  }

  return `item_${Math.abs(hash).toString(36)}_${rawKey.substring(0, 18).replace(/[^a-zA-Z0-9]/g, '')}`;
}

/**
 * Read current cart from localStorage
 */
export function getStoredCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Save cart to localStorage and dispatch update event
 */
export function setStoredCart(items: CartItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(
      new CustomEvent(CART_UPDATED_EVENT, {
        detail: { items, count: items.reduce((sum, it) => sum + it.quantity, 0) },
      })
    );
  } catch {
    // Storage quota or privacy mode error
  }
}

/**
 * Add an item to the cart. If identical configuration exists, merges quantity.
 * Otherwise, adds as a distinct item.
 */
export function addItemToCart(
  item: Omit<
    CartItem,
    'id' | 'createdAt' | 'unitPrice' | 'subtotal' | 'vatAmount' | 'totalWithVat' | 'volumeDiscountPercentage'
  >
): { items: CartItem[]; addedItem: CartItem } {
  const currentItems = getStoredCart();

  const stableId = generateCartItemId(
    item.productSlug,
    item.widthMm,
    item.heightMm,
    item.selectedChoices,
    item.selectedAddOns,
    item.designId
  );

  // Recalculate client pricing estimate
  const product = ALL_PRODUCTS.find((p) => p.slug === item.productSlug);
  const initialQty = Math.max(1, item.quantity || 1);

  let unitPrice = 0;
  let subtotal = 0;
  let vatAmount = 0;
  let totalWithVat = 0;
  let volumeDiscountPercentage = 0;

  if (product) {
    const pricing = calculateProductPricing(product, {
      widthMm: item.widthMm,
      heightMm: item.heightMm,
      quantity: initialQty,
      selectedChoices: item.selectedChoices,
      selectedAddOns: item.selectedAddOns,
    });
    unitPrice = pricing.discountedUnitPrice;
    subtotal = pricing.subtotal;
    vatAmount = pricing.vatAmount;
    totalWithVat = pricing.totalWithVat;
    volumeDiscountPercentage = pricing.volumeDiscountPercentage;
  }

  const existingIndex = currentItems.findIndex((it) => it.id === stableId);

  let updatedItems: CartItem[];
  let resolvedItem: CartItem;

  if (existingIndex >= 0) {
    // Item with exact same configuration & design already in cart -> increment quantity
    const existing = currentItems[existingIndex];
    const newQty = existing.quantity + initialQty;

    // Recalculate price for new combined quantity
    if (product) {
      const newPricing = calculateProductPricing(product, {
        widthMm: item.widthMm,
        heightMm: item.heightMm,
        quantity: newQty,
        selectedChoices: item.selectedChoices,
        selectedAddOns: item.selectedAddOns,
      });
      unitPrice = newPricing.discountedUnitPrice;
      subtotal = newPricing.subtotal;
      vatAmount = newPricing.vatAmount;
      totalWithVat = newPricing.totalWithVat;
      volumeDiscountPercentage = newPricing.volumeDiscountPercentage;
    }

    resolvedItem = {
      ...existing,
      quantity: newQty,
      unitPrice,
      subtotal,
      vatAmount,
      totalWithVat,
      volumeDiscountPercentage,
    };

    updatedItems = [...currentItems];
    updatedItems[existingIndex] = resolvedItem;
  } else {
    // New distinct item
    resolvedItem = {
      ...item,
      id: stableId,
      quantity: initialQty,
      unitPrice,
      subtotal,
      vatAmount,
      totalWithVat,
      volumeDiscountPercentage,
      createdAt: Date.now(),
    };
    updatedItems = [resolvedItem, ...currentItems];
  }

  setStoredCart(updatedItems);
  return { items: updatedItems, addedItem: resolvedItem };
}

/**
 * Updates an item's quantity in the cart and recalculates client-side pricing estimates.
 */
export function updateCartQuantity(itemId: string, newQuantity: number): CartItem[] {
  const currentItems = getStoredCart();
  const clampedQty = Math.max(1, Math.round(newQuantity));

  const updatedItems = currentItems.map((item) => {
    if (item.id !== itemId) return item;

    const product = ALL_PRODUCTS.find((p) => p.slug === item.productSlug);
    if (!product) {
      return { ...item, quantity: clampedQty };
    }

    const pricing = calculateProductPricing(product, {
      widthMm: item.widthMm,
      heightMm: item.heightMm,
      quantity: clampedQty,
      selectedChoices: item.selectedChoices,
      selectedAddOns: item.selectedAddOns,
    });

    return {
      ...item,
      quantity: clampedQty,
      unitPrice: pricing.discountedUnitPrice,
      subtotal: pricing.subtotal,
      vatAmount: pricing.vatAmount,
      totalWithVat: pricing.totalWithVat,
      volumeDiscountPercentage: pricing.volumeDiscountPercentage,
    };
  });

  setStoredCart(updatedItems);
  return updatedItems;
}

/**
 * Removes an item from the cart by its ID.
 */
export function removeCartItem(itemId: string): CartItem[] {
  const currentItems = getStoredCart();
  const filtered = currentItems.filter((it) => it.id !== itemId);
  setStoredCart(filtered);
  return filtered;
}

/**
 * Clears all items from the cart.
 */
export function clearCart(): void {
  setStoredCart([]);
}

/**
 * Calculates complete cart financial breakdown (client estimate).
 */
export function calculateCartSummary(items: CartItem[]): CartSummary {
  const subtotalNet = Number(items.reduce((sum, it) => sum + (it.subtotal || 0), 0).toFixed(2));
  const vatTotal = Number(items.reduce((sum, it) => sum + (it.vatAmount || 0), 0).toFixed(2));
  const shippingTotal = 0.0; // Standard free shipping or calculated at checkout
  const grandTotal = Number((subtotalNet + vatTotal + shippingTotal).toFixed(2));

  // Estimate total savings from volume breaks
  const rawTotal = items.reduce((sum, it) => {
    const product = ALL_PRODUCTS.find((p) => p.slug === it.productSlug);
    if (!product) return sum + (it.subtotal || 0);
    const p = calculateProductPricing(product, {
      widthMm: it.widthMm,
      heightMm: it.heightMm,
      quantity: it.quantity,
      selectedChoices: it.selectedChoices,
      selectedAddOns: it.selectedAddOns,
    });
    return sum + (p.rawUnitPrice * it.quantity);
  }, 0);

  const discountTotal = Number(Math.max(0, rawTotal - subtotalNet).toFixed(2));
  const itemCount = items.reduce((sum, it) => sum + it.quantity, 0);

  return {
    items,
    itemCount,
    subtotalNet,
    discountTotal,
    vatTotal,
    shippingTotal,
    grandTotal,
  };
}
