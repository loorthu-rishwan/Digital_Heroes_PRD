import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ProductForm } from '@/components/admin/ProductForm';

export const metadata: Metadata = {
  title: 'Create New Product | Digital Heroes Admin',
  description: 'Add a new commercial print SKU to the product catalogue.',
};

export const dynamic = 'force-dynamic';

export default async function AdminNewProductPage() {
  await requireAdmin('/admin/products/new');

  const admin = createAdminClient();
  const { data: divisions } = await admin
    .from('product_divisions')
    .select('id, name')
    .order('display_order', { ascending: true });

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-4xl w-full mx-auto space-y-6 font-mono text-xs">
      <div className="flex items-center justify-between">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 text-stone-600 hover:text-studio-black uppercase font-bold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Products</span>
        </Link>
      </div>

      <div className="pb-4 border-b border-studio-border">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full bg-studio-orange animate-pulse" />
          <span className="text-[10px] text-studio-orange font-bold uppercase tracking-wider">
            [ CATALOGUE MANAGEMENT ]
          </span>
        </div>
        <h1 className="text-2xl font-extrabold text-studio-black tracking-tight">
          Create New Print Product
        </h1>
        <p className="text-stone-500 mt-0.5 text-[11px]">
          Define product specifications, division placement, lead times, and base pricing.
        </p>
      </div>

      <ProductForm divisions={divisions || []} />
    </div>
  );
}
