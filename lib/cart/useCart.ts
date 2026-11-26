'use client';

import { useState, useEffect, useCallback } from 'react';
import { CartItem, CartSummary } from '@/types/orders';
import {
  getStoredCart,
  addItemToCart,
  updateCartQuantity,
  removeCartItem,
  clearCart,
  calculateCartSummary,
  CART_UPDATED_EVENT,
} from './storage';

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load cart on client mount
  useEffect(() => {
    const initial = getStoredCart();
    setItems(initial);
    setIsLoaded(true);

    const handleCartUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<{ items: CartItem[] }>;
      if (customEvent.detail?.items) {
        setItems(customEvent.detail.items);
      } else {
        setItems(getStoredCart());
      }
    };

    window.addEventListener(CART_UPDATED_EVENT, handleCartUpdate);
    window.addEventListener('storage', handleCartUpdate);

    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdate);
      window.removeEventListener('storage', handleCartUpdate);
    };
  }, []);

  const addItem = useCallback(
    (
      item: Omit<
        CartItem,
        'id' | 'createdAt' | 'unitPrice' | 'subtotal' | 'vatAmount' | 'totalWithVat' | 'volumeDiscountPercentage'
      >
    ) => {
      const { items: updated } = addItemToCart(item);
      setItems(updated);
    },
    []
  );

  const updateQuantity = useCallback((itemId: string, newQty: number) => {
    const updated = updateCartQuantity(itemId, newQty);
    setItems(updated);
  }, []);

  const removeItem = useCallback((itemId: string) => {
    const updated = removeCartItem(itemId);
    setItems(updated);
  }, []);

  const clear = useCallback(() => {
    clearCart();
    setItems([]);
  }, []);

  const summary: CartSummary = calculateCartSummary(items);

  return {
    items,
    itemCount: items.length,
    totalUnits: summary.itemCount,
    summary,
    isLoaded,
    addItem,
    updateQuantity,
    removeItem,
    clear,
  };
}
