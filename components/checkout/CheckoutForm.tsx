'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Lock,
  ArrowRight,
  AlertCircle,
  Truck,
  Building,
  MapPin,
  User,
  CreditCard,
  CheckCircle2,
  Package,
} from 'lucide-react';
import { useCart } from '@/lib/cart/useCart';
import { CheckoutFormData, Address, CustomerInfo } from '@/types/orders';
import { createOrderAction } from '@/lib/checkout/actions';
import { createStripeCheckoutSessionAction } from '@/lib/stripe/actions';
import { formatCurrency, formatDimension } from '@/lib/utils/format';

interface CheckoutFormProps {
  defaultCustomer: CustomerInfo;
}

export function CheckoutForm({ defaultCustomer }: CheckoutFormProps) {
  const router = useRouter();
  const { items, summary, isLoaded, clear } = useCart();

  // Stable idempotency key for this checkout session
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');

  useEffect(() => {
    const randomPart = Math.random().toString(36).substring(2, 10);
    setIdempotencyKey(`dh_checkout_${Date.now()}_${randomPart}`);
  }, []);

  // Form State
  const [customer, setCustomer] = useState<CustomerInfo>({
    fullName: defaultCustomer.fullName || '',
    email: defaultCustomer.email || '',
    phone: defaultCustomer.phone || '',
  });

  const [shippingAddress, setShippingAddress] = useState<Address>({
    fullName: defaultCustomer.fullName || '',
    company: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'United Kingdom',
    phone: defaultCustomer.phone || '',
  });

  const [useShippingAsBilling, setUseShippingAsBilling] = useState<boolean>(true);

  const [billingAddress, setBillingAddress] = useState<Address>({
    fullName: defaultCustomer.fullName || '',
    company: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'United Kingdom',
    phone: defaultCustomer.phone || '',
  });

  const [orderNotes, setOrderNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // If client loaded and cart is empty
  if (isLoaded && items.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-studio-border p-12 text-center max-w-xl mx-auto shadow-sm">
        <Package className="w-12 h-12 text-stone-300 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-studio-black mb-2">Your Shopping Cart is Empty</h2>
        <p className="text-stone-500 font-mono text-xs mb-6">
          You don&apos;t have any print items configured in your cart to check out.
        </p>
        <Link
          href="/products"
          className="inline-flex items-center gap-2 px-6 py-3 rounded bg-studio-orange text-white font-mono text-xs font-bold hover:bg-[#E04812] transition-colors"
        >
          <span>Explore Product Catalogue</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Basic client validation
    if (!customer.fullName.trim() || !customer.email.trim() || !customer.phone.trim()) {
      setFormError('Please complete all contact details.');
      return;
    }

    if (
      !shippingAddress.addressLine1.trim() ||
      !shippingAddress.city.trim() ||
      !shippingAddress.postalCode.trim()
    ) {
      setFormError('Please complete all required shipping address fields.');
      return;
    }

    if (!useShippingAsBilling) {
      if (
        !billingAddress.addressLine1.trim() ||
        !billingAddress.city.trim() ||
        !billingAddress.postalCode.trim()
      ) {
        setFormError('Please complete all required billing address fields.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const formData: CheckoutFormData = {
        customer,
        shippingAddress,
        billingAddress: useShippingAsBilling ? shippingAddress : billingAddress,
        useShippingAsBilling,
        orderNotes,
      };

      const result = await createOrderAction(formData, items, idempotencyKey);

      if (result.success && result.orderId) {
        // Clear client cart on successful order creation
        clear();

        // Connect to Stripe Checkout session
        const sessionResult = await createStripeCheckoutSessionAction(result.orderId);
        if (sessionResult.success && sessionResult.url) {
          window.location.href = sessionResult.url;
          return;
        }

        // Fallback to order confirmation if direct session redirect is unavailable
        router.push(`/order-confirmation/${result.orderNumber}`);
      } else {
        setFormError(result.error || 'Failed to submit order. Please check your information and try again.');
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error('Order submission error:', err);
      setFormError('A network or server error occurred. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Checkout Progress Header */}
      <div className="flex items-center justify-between border-b border-studio-border pb-4">
        <div>
          <span className="font-mono text-[11px] text-studio-orange font-bold uppercase tracking-wider">
            [ SECURE CHECKOUT // STAGE 02 ]
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black">
            Order Review & Delivery Details
          </h1>
        </div>

        <div className="hidden sm:flex items-center gap-2 font-mono text-xs text-stone-500">
          <Link href="/cart" className="hover:text-studio-black">Cart</Link>
          <span>→</span>
          <span className="font-bold text-studio-orange">Checkout</span>
          <span>→</span>
          <span>Confirmation</span>
        </div>
      </div>

      {formError && (
        <div className="p-4 rounded-md bg-rose-50 border border-rose-200 text-rose-800 font-mono text-xs flex items-start gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block">Submission Error:</span>
            <span>{formError}</span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ==================================================================== */}
        {/* LEFT: Checkout Input Sections                                       */}
        {/* ==================================================================== */}
        <div className="lg:col-span-7 space-y-8">
          {/* 1. Customer Contact Details */}
          <section className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
            <div className="flex items-center gap-2 pb-4 mb-4 border-b border-studio-border">
              <User className="w-5 h-5 text-studio-orange" />
              <h2 className="text-base font-bold text-studio-black">Customer Contact Information</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customer.fullName}
                  onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })}
                  placeholder="e.g. Alex Morgan"
                  className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                  Email Address (For Invoices & Proofs) *
                </label>
                <input
                  type="email"
                  required
                  value={customer.email}
                  onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                  placeholder="alex@example.com"
                  className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                  Contact Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  placeholder="+44 7123 456789"
                  className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                />
              </div>
            </div>
          </section>

          {/* 2. Shipping Address */}
          <section className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-studio-border">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-studio-orange" />
                <h2 className="text-base font-bold text-studio-black">Shipping & Dispatch Address</h2>
              </div>
              <span className="font-mono text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-bold uppercase">
                Tracked UK Courier
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                  Recipient Name *
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress.fullName}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, fullName: e.target.value })}
                  placeholder="Attention of..."
                  className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                  Company / Organization (Optional)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={shippingAddress.company || ''}
                    onChange={(e) => setShippingAddress({ ...shippingAddress, company: e.target.value })}
                    placeholder="Company Ltd"
                    className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                  />
                  <Building className="w-4 h-4 text-stone-400 absolute right-3 top-2.5 pointer-events-none" />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                  Address Line 1 *
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress.addressLine1}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, addressLine1: e.target.value })}
                  placeholder="Street address or P.O. Box"
                  className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                  Address Line 2 (Apartment, suite, unit, building)
                </label>
                <input
                  type="text"
                  value={shippingAddress.addressLine2 || ''}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, addressLine2: e.target.value })}
                  placeholder="Suite, unit, floor"
                  className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                  Town / City *
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress.city}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                  placeholder="e.g. Manchester"
                  className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                  County / Province
                </label>
                <input
                  type="text"
                  value={shippingAddress.state}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, state: e.target.value })}
                  placeholder="e.g. Greater Manchester"
                  className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                  Postcode / Postal Code *
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress.postalCode}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, postalCode: e.target.value })}
                  placeholder="e.g. M1 1AA"
                  className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                  Country *
                </label>
                <select
                  value={shippingAddress.country}
                  onChange={(e) => setShippingAddress({ ...shippingAddress, country: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                >
                  <option value="United Kingdom">United Kingdom</option>
                  <option value="Ireland">Ireland</option>
                  <option value="Germany">Germany</option>
                  <option value="France">France</option>
                  <option value="Netherlands">Netherlands</option>
                </select>
              </div>
            </div>
          </section>

          {/* 3. Billing Address */}
          <section className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
            <div className="flex items-center gap-2 pb-4 mb-4 border-b border-studio-border">
              <MapPin className="w-5 h-5 text-studio-orange" />
              <h2 className="text-base font-bold text-studio-black">Billing Address</h2>
            </div>

            <label className="flex items-center gap-3 p-3 rounded border border-stone-200 bg-stone-50 cursor-pointer mb-4 select-none">
              <input
                type="checkbox"
                checked={useShippingAsBilling}
                onChange={(e) => setUseShippingAsBilling(e.target.checked)}
                className="w-4 h-4 text-studio-orange rounded border-stone-300 focus:ring-studio-orange"
              />
              <span className="text-xs font-mono font-medium text-stone-800">
                Billing address is the same as shipping address
              </span>
            </label>

            {!useShippingAsBilling && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in duration-200 pt-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                    Billing Name / Entity *
                  </label>
                  <input
                    type="text"
                    required
                    value={billingAddress.fullName}
                    onChange={(e) => setBillingAddress({ ...billingAddress, fullName: e.target.value })}
                    placeholder="Full name or accounts payable"
                    className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                    Billing Address Line 1 *
                  </label>
                  <input
                    type="text"
                    required
                    value={billingAddress.addressLine1}
                    onChange={(e) => setBillingAddress({ ...billingAddress, addressLine1: e.target.value })}
                    placeholder="Street address"
                    className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                    Town / City *
                  </label>
                  <input
                    type="text"
                    required
                    value={billingAddress.city}
                    onChange={(e) => setBillingAddress({ ...billingAddress, city: e.target.value })}
                    placeholder="City"
                    className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                    Billing Postcode *
                  </label>
                  <input
                    type="text"
                    required
                    value={billingAddress.postalCode}
                    onChange={(e) => setBillingAddress({ ...billingAddress, postalCode: e.target.value })}
                    placeholder="Postcode"
                    className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
                  />
                </div>
              </div>
            )}
          </section>

          {/* 4. Production Notes */}
          <section className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
            <label className="block text-xs font-mono font-bold text-studio-black uppercase mb-1">
              Production Floor Instructions / Order Notes (Optional)
            </label>
            <p className="text-xs text-stone-500 font-mono mb-2">
              Add any special cutting notes, delivery access codes, or custom pre-press requirements for our press technicians.
            </p>
            <textarea
              rows={3}
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder="e.g. Please ensure 5mm rounded corners; leave package at reception if unattended."
              className="w-full p-3 rounded border border-studio-border bg-stone-50 text-xs font-mono focus:bg-white focus:outline-none focus:border-studio-orange"
            />
          </section>
        </div>

        {/* ==================================================================== */}
        {/* RIGHT: Authoritative Sticky Order Summary & Submission               */}
        {/* ==================================================================== */}
        <div className="lg:col-span-5 sticky top-24 space-y-6">
          <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
            <span className="font-mono text-[10px] text-studio-orange font-bold uppercase tracking-wider block mb-1">
              [ FINANCIAL SUMMARY ]
            </span>
            <h2 className="text-lg font-bold text-studio-black pb-3 border-b border-studio-border mb-4">
              Order Review ({summary.itemCount} Units)
            </h2>

            {/* Miniature Items List */}
            <div className="max-h-60 overflow-y-auto divide-y divide-stone-100 pr-1 mb-4">
              {items.map((it) => (
                <div key={it.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <div className="w-10 h-10 rounded bg-[#FAF8F5] border border-studio-border shrink-0 flex items-center justify-center overflow-hidden">
                      {it.designPreviewUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={it.designPreviewUrl}
                          alt={it.productName}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Package className="w-4 h-4 text-stone-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-studio-black truncate">{it.productName}</div>
                      <div className="text-[10px] font-mono text-stone-500">
                        {it.quantity.toLocaleString()} pcs &bull; {formatDimension(it.widthMm, it.heightMm)}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-bold text-studio-black shrink-0 text-right">
                    {formatCurrency(it.subtotal)}
                  </div>
                </div>
              ))}
            </div>

            {/* Financial Totals */}
            <div className="border-t border-studio-border pt-4 space-y-2 font-mono text-xs text-stone-600">
              <div className="flex justify-between">
                <span>Subtotal (Net):</span>
                <span className="font-bold text-studio-black">{formatCurrency(summary.subtotalNet)}</span>
              </div>

              {summary.discountTotal > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Volume Discounts:</span>
                  <span className="font-bold">-{formatCurrency(summary.discountTotal)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>UK VAT (20%):</span>
                <span>{formatCurrency(summary.vatTotal)}</span>
              </div>

              <div className="flex justify-between">
                <span>Standard Delivery:</span>
                <span className="text-emerald-700 font-bold uppercase">Free (0.00)</span>
              </div>

              <div className="flex justify-between items-baseline pt-3 border-t border-studio-border text-studio-black">
                <div>
                  <span className="text-sm font-extrabold block">Grand Total:</span>
                  <span className="text-[10px] text-stone-400">Includes 20% VAT</span>
                </div>
                <span className="text-2xl font-extrabold text-studio-orange">
                  {formatCurrency(summary.grandTotal)}
                </span>
              </div>
            </div>

            {/* Phase 11 Payment Gateway Notice */}
            <div className="mt-5 p-3 rounded bg-emerald-50/70 border border-emerald-200 font-mono text-[11px] text-emerald-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-emerald-800">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                Secure Stripe Payment Integration
              </div>
              <p className="text-[10px] leading-relaxed text-emerald-700">
                Encrypted end-to-end checkout with Visa, Mastercard, American Express, Apple Pay, and Google Pay. Instant UK VAT invoice generated upon confirmation.
              </p>
            </div>

            {/* Submission CTA */}
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full mt-6 py-4 px-6 rounded font-mono text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-md ${
                isSubmitting
                  ? 'bg-stone-300 text-stone-500 cursor-wait'
                  : 'bg-studio-orange text-white hover:bg-[#E04812] active:scale-[0.99]'
              }`}
            >
              <Lock className="w-4 h-4" />
              <span>
                {isSubmitting ? 'Securing Print Queue & Connecting...' : 'Proceed to Secure Payment'}
              </span>
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>

            {/* Preflight Guarantee Badges */}
            <div className="mt-4 pt-3 border-t border-stone-100 space-y-2 font-mono text-[10px] text-stone-500">
              <div className="flex items-center gap-1.5 text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Preflight proof inspection included with every run</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-studio-orange shrink-0" />
                <span>Zero price tampering: All numbers authoritatively verified</span>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
