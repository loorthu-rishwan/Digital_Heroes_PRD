'use client';

import React from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  ArrowRight,
  ArrowLeft,
  Trash2,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useCart } from '@/lib/cart/useCart';
import { CartItemCard } from './CartItemCard';
import { formatCurrency } from '@/lib/utils/format';

export function CartView() {
  const { items, summary, totalUnits, isLoaded, updateQuantity, removeItem, clear } = useCart();

  if (!isLoaded) {
    return (
      <div className="py-16 text-center font-mono text-sm text-stone-500">
        Loading shopping cart...
      </div>
    );
  }

  // Empty Cart State
  if (items.length === 0) {
    return (
      <div className="bg-white rounded-md border border-studio-border p-12 sm:p-16 text-center shadow-editorial">
        <div className="w-16 h-16 rounded-full bg-stone-100 border border-stone-200 text-stone-400 flex items-center justify-center mx-auto mb-4">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <span className="font-mono text-xs text-studio-orange font-bold uppercase tracking-wider block mb-1">
          [ EMPTY ORDER ]
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-studio-black mb-2">
          Your Shopping Cart is Empty
        </h2>
        <p className="text-sm text-stone-500 max-w-md mx-auto mb-8 leading-relaxed">
          You haven&apos;t added any configured print specifications yet. Explore our six manufacturing divisions and configure your custom run with instant pricing.
        </p>

        <Link
          href="/products"
          className="inline-flex items-center gap-2 px-6 py-3.5 rounded text-xs font-mono font-bold bg-studio-orange text-white hover:bg-[#E04812] transition-colors shadow-sm"
        >
          <span>Explore 24 Print Specifications</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Cart Items List */}
      <div className="lg:col-span-8 space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-studio-border">
          <div className="font-mono text-xs text-stone-500">
            SHOWING <strong className="text-studio-black">{items.length}</strong> ITEMS //{' '}
            <strong className="text-studio-black">{totalUnits.toLocaleString()}</strong> TOTAL UNITS
          </div>
          <button
            type="button"
            onClick={clear}
            className="text-xs font-mono text-stone-400 hover:text-rose-600 transition-colors flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Cart
          </button>
        </div>

        {/* Item Cards */}
        <div className="space-y-4">
          {items.map((item) => (
            <CartItemCard
              key={item.id}
              item={item}
              onUpdateQuantity={updateQuantity}
              onRemove={removeItem}
            />
          ))}
        </div>

        {/* Actions & Confidence Strip */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs">
          <Link
            href="/products"
            className="text-stone-600 hover:text-studio-black flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Continue Shopping</span>
          </Link>
          <div className="text-stone-400 text-[11px]">
            PRICES RE-CALCULATED ON SERVER PRIOR TO FINAL CHARGE
          </div>
        </div>

        {/* Studio Quality Assurance */}
        <div className="bg-[#FAF8F5] rounded border border-studio-border p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs text-stone-600">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-studio-black block">Pre-Press Proof Guarantee</span>
              <span className="text-[11px] text-stone-500 leading-tight">
                Every configured file is pre-flighted by automated Rip software before plate production.
              </span>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Truck className="w-4 h-4 text-studio-orange shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-studio-black block">Tracked Dispatch</span>
              <span className="text-[11px] text-stone-500 leading-tight">
                Securely packaged in heavy-gauge moisture resistant cartons with courier tracking.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Sticky Financial Summary */}
      <div className="lg:col-span-4 sticky top-24">
        <div className="bg-white rounded-md border border-studio-border p-6 shadow-editorial space-y-6">
          <div className="pb-4 border-b border-studio-border">
            <span className="font-mono text-[10px] text-studio-orange font-bold uppercase block">
              [ FINANCIAL SUMMARY ]
            </span>
            <h2 className="text-xl font-bold text-studio-black">Order Overview</h2>
          </div>

          {/* Line items summary breakdown */}
          <div className="space-y-3 font-mono text-xs text-stone-600">
            <div className="flex justify-between">
              <span>Subtotal (Net):</span>
              <span className="font-bold text-studio-black">
                {formatCurrency(summary.subtotalNet)}
              </span>
            </div>

            {summary.discountTotal > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1.5 rounded">
                <span>Volume Discount Savings:</span>
                <span>-{formatCurrency(summary.discountTotal)}</span>
              </div>
            )}

            <div className="flex justify-between">
              <span>UK VAT (20%):</span>
              <span className="font-bold text-studio-black">
                {formatCurrency(summary.vatTotal)}
              </span>
            </div>

            <div className="flex justify-between items-center text-stone-700">
              <span className="flex items-center gap-1">
                <span>Standard UK Courier:</span>
              </span>
              <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px]">
                FREE
              </span>
            </div>

            <div className="pt-3 border-t border-studio-border flex justify-between items-baseline">
              <div>
                <span className="text-base font-extrabold text-studio-black block">Grand Total:</span>
                <span className="text-[10px] text-stone-400">Includes VAT & Delivery</span>
              </div>
              <span className="text-2xl font-black text-studio-orange">
                {formatCurrency(summary.grandTotal)}
              </span>
            </div>
          </div>

          {/* Checkout CTA */}
          <Link
            href="/checkout"
            className="w-full py-3.5 px-4 rounded text-xs font-mono font-bold bg-studio-orange text-white hover:bg-[#E04812] transition-colors shadow-sm flex items-center justify-center gap-2"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <div className="text-center font-mono text-[11px] text-stone-400">
            ACCOUNT REQUIRED AT CHECKOUT FOR ORDER TRACKING
          </div>
        </div>
      </div>
    </div>
  );
}
