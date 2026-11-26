import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import {
  AlertTriangle,
  ArrowLeft,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { createClient } from '@/lib/supabase/server';
import { requireCustomer } from '@/lib/auth/server';
import { RetryPaymentButton } from '@/components/checkout/RetryPaymentButton';
import { formatCurrency } from '@/lib/utils/format';

interface CheckoutCancelledPageProps {
  searchParams: Promise<{
    order_id?: string;
  }>;
}

export const metadata: Metadata = {
  title: 'Payment Cancelled | Digital Heroes Web-to-Print',
  description: 'Your payment was not completed. You can safely retry or update your order.',
};

export const dynamic = 'force-dynamic';

export default async function CheckoutCancelledPage({ searchParams }: CheckoutCancelledPageProps) {
  const { order_id } = await searchParams;
  const session = await requireCustomer(`/checkout/cancelled?order_id=${order_id || ''}`);

  if (!order_id) {
    redirect('/account/orders');
  }

  const supabase = await createClient();

  const { data: order, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', order_id)
    .maybeSingle();

  if (error || !order) {
    redirect('/account/orders');
  }

  const { data: orderItems } = await supabase
    .from('order_items')
    .select('*')
    .eq('order_id', order.id);

  const itemsCount = (orderItems || []).length;

  // Security check: Must belong to authenticated user (or user is admin)
  if (order.user_id !== session.user.id && !session.isAdmin) {
    redirect('/account/orders');
  }

  return (
    <main className="min-h-screen py-10 sm:py-16 bg-[#FAF8F5]">
      <Container size="default">
        <div className="max-w-2xl mx-auto bg-white rounded-xl border border-studio-border p-6 sm:p-10 shadow-sm">
          {/* Top Status Icon */}
          <div className="text-center pb-8 border-b border-studio-border">
            <div className="w-16 h-16 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-amber-600" />
            </div>

            <div className="font-mono text-xs font-bold text-amber-700 uppercase tracking-wider mb-1">
              [ STAGE 02 // PAYMENT INCOMPLETE ]
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black">
              Payment Was Not Completed
            </h1>

            <p className="text-stone-500 font-mono text-xs mt-2 max-w-md mx-auto">
              You cancelled or exited the checkout process before payment authorization was finalized.
            </p>
          </div>

          {/* Assurance Notice */}
          <div className="py-6 border-b border-studio-border">
            <div className="p-4 rounded-lg bg-stone-50 border border-stone-200 font-mono text-xs space-y-2 text-stone-700">
              <div className="font-bold flex items-center gap-2 text-studio-black">
                <ShieldAlert className="w-4 h-4 text-studio-orange shrink-0" />
                <span>Your Order & Custom Designs Are Safely Preserved</span>
              </div>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Order <strong className="text-studio-black">{order.order_number}</strong> is currently held in status{' '}
                <span className="font-bold uppercase text-amber-800">UNPAID</span>. You can complete payment at any time without having to reconfigure your dimensions or re-upload your artwork.
              </p>
            </div>
          </div>

          {/* Order Summary Snapshot */}
          <div className="py-6 border-b border-studio-border font-mono text-xs space-y-3">
            <h3 className="font-bold text-studio-black uppercase text-xs">Held Order Summary</h3>

            <div className="flex justify-between items-center text-stone-600">
              <span>Order Reference:</span>
              <span className="font-bold text-studio-black">{order.order_number}</span>
            </div>

            <div className="flex justify-between items-center text-stone-600">
              <span>Items in Order:</span>
              <span>{itemsCount} configured print jobs</span>
            </div>

            <div className="flex justify-between items-center text-stone-600">
              <span>Subtotal + VAT (20%):</span>
              <span className="font-bold text-studio-black">
                {formatCurrency(Number(order.total))} {order.currency || 'GBP'}
              </span>
            </div>
          </div>

          {/* Primary Action Button: Retry Payment */}
          <div className="pt-6 space-y-4">
            <RetryPaymentButton orderId={order.id} />

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 font-mono text-xs">
              <Link
                href={`/account/orders/${order.order_number}`}
                className="text-stone-600 hover:text-studio-black inline-flex items-center gap-1.5 transition-colors"
              >
                <span>View Order in Account</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>

              <Link
                href="/cart"
                className="text-stone-600 hover:text-studio-black inline-flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Shopping Cart</span>
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </main>
  );
}
