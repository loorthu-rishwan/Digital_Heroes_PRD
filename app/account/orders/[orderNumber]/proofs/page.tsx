import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Metadata } from 'next';
import {
  ArrowLeft,
  Package,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireCustomer } from '@/lib/auth/server';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { CustomerProofViewer } from '@/components/proofs/CustomerProofViewer';
import { getProofVersionHistory, sanitizeProofForCustomer } from '@/lib/proofs/server';
import { formatDate } from '@/lib/utils/format';
import { CustomerProofView } from '@/types/proofs';

interface AccountOrderProofsPageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ item?: string }>;
}

export async function generateMetadata({ params }: AccountOrderProofsPageProps): Promise<Metadata> {
  const { orderNumber } = await params;
  return {
    title: `Artwork Proof Review: ${orderNumber} | Digital Heroes`,
    description: `Inspect pre-press proofs, verify version history, and approve artwork for manufacturing on order ${orderNumber}.`,
  };
}

export const dynamic = 'force-dynamic';

export default async function AccountOrderProofsPage({
  params,
  searchParams,
}: AccountOrderProofsPageProps) {
  const { orderNumber } = await params;
  const { item: queryItemId } = await searchParams;

  const session = await requireCustomer(`/account/orders/${orderNumber}/proofs`);
  const supabase = await createClient();

  // 1. Fetch Order and Line Items
  const { data: order, error } = await supabase
    .from('orders')
    .select(`
      id,
      order_number,
      user_id,
      status,
      payment_status,
      created_at,
      order_items (
        id,
        product_id,
        design_id,
        quantity,
        unit_price,
        line_total,
        configuration,
        created_at
      )
    `)
    .eq('order_number', orderNumber)
    .maybeSingle();

  if (error || !order) {
    notFound();
  }

  // Security check: Must belong to customer or admin
  if (order.user_id !== session.user.id && !session.isAdmin) {
    redirect('/account/orders');
  }

  const orderItems = (order.order_items || []) as Array<{
    id: string;
    product_id: string;
    design_id: string | null;
    quantity: number;
    unit_price: number | string;
    line_total: number | string;
    configuration: Record<string, unknown>;
    created_at: string;
  }>;

  // Selected item id (default to query or first item)
  const activeItemId = queryItemId || orderItems[0]?.id;
  const activeItem = orderItems.find((i) => i.id === activeItemId) || orderItems[0];

  // 2. Fetch sanitized proof history for the active line item
  let sanitizedCurrentProof: CustomerProofView | null = null;
  const sanitizedVersionHistory: CustomerProofView[] = [];

  if (activeItem) {
    const rawHistory = await getProofVersionHistory(activeItem.id);
    for (const raw of rawHistory) {
      const sanitized = await sanitizeProofForCustomer(raw);
      sanitizedVersionHistory.push(sanitized);
    }
    sanitizedCurrentProof = sanitizedVersionHistory[0] || null;
  }

  const activeCfg = (activeItem?.configuration || {}) as Record<string, unknown>;
  const activeProductName = (activeCfg.productName as string) || 'Custom Print Job';

  return (
    <div className="py-10 bg-[#F5F3ED] min-h-[calc(100vh-80px)]">
      <Container>
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href={`/account/orders/${orderNumber}`}
            className="inline-flex items-center gap-1.5 font-mono text-xs text-studio-gray hover:text-studio-black uppercase tracking-wider"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Order {orderNumber}</span>
          </Link>

          <span className="font-mono text-xs text-stone-500">
            Order Date: {formatDate(order.created_at)}
          </span>
        </div>

        {/* Section Heading */}
        <SectionHeading
          eyebrow="PRE-PRESS // CLIENT APPROVAL"
          title={`Artwork Proof Review: ${orderNumber}`}
          description="Review high-resolution pre-press digital proofs for your customized products before production printing begins."
          align="split"
          action={
            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded font-mono text-xs font-bold uppercase tracking-wider border ${
                  order.payment_status === 'paid'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                Payment: {order.payment_status}
              </span>
              <span className="px-3 py-1 rounded font-mono text-xs font-bold uppercase tracking-wider bg-stone-900 text-white">
                Status: {order.status}
              </span>
            </div>
          }
        />

        {/* Line Items Switcher Tabs (if order has multiple items) */}
        {orderItems.length > 1 && (
          <div className="mb-6 bg-white rounded-lg border border-studio-border p-2 flex gap-2 overflow-x-auto shadow-xs font-mono text-xs">
            {orderItems.map((item, index) => {
              const cfg = (item.configuration || {}) as Record<string, unknown>;
              const name = (cfg.productName as string) || `Print Item #${index + 1}`;
              const isSelected = item.id === activeItemId;

              return (
                <Link
                  key={item.id}
                  href={`/account/orders/${orderNumber}/proofs?item=${item.id}`}
                  className={`px-4 py-2 rounded font-bold whitespace-nowrap transition-colors flex items-center gap-2 ${
                    isSelected
                      ? 'bg-stone-900 text-white'
                      : 'hover:bg-stone-100 text-stone-600'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>{name}</span>
                </Link>
              );
            })}
          </div>
        )}

        {/* Proof Viewer & Approval Engine */}
        {activeItem ? (
          <CustomerProofViewer
            orderNumber={orderNumber}
            productName={activeProductName}
            orderItemId={activeItem.id}
            currentProof={sanitizedCurrentProof}
            versionHistory={sanitizedVersionHistory}
          />
        ) : (
          <div className="bg-white rounded-lg border border-studio-border p-8 text-center font-mono text-xs text-stone-500">
            No items found for this order.
          </div>
        )}
      </Container>
    </div>
  );
}
