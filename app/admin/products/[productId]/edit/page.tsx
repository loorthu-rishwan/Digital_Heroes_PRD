import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ProductForm } from '@/components/admin/ProductForm';

interface AdminEditProductPageProps {
  params: Promise<{ productId: string }>;
}

export async function generateMetadata({ params }: AdminEditProductPageProps): Promise<Metadata> {
  const { productId } = await params;
  return {
    title: `Edit Product (${productId.slice(0, 8)}) | Digital Heroes Admin`,
    description: 'Update product catalogue specifications, pricing rules, and active status.',
  };
}

export const dynamic = 'force-dynamic';

export default async function AdminEditProductPage({ params }: AdminEditProductPageProps) {
  const { productId } = await params;
  await requireAdmin(`/admin/products/${productId}/edit`);

  const admin = createAdminClient();

  const [{ data: product, error }, { data: divisions }] = await Promise.all([
    admin.from('products').select('*').eq('id', productId).maybeSingle(),
    admin.from('product_divisions').select('id, name').order('display_order', { ascending: true }),
  ]);

  if (error || !product) {
    notFound();
  }

  const configSchema = (product.configuration_schema as Record<string, unknown>) || {};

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

        <span className="text-stone-400">
          Product ID: <code className="text-studio-black font-bold">{product.id}</code>
        </span>
      </div>

      <div className="pb-4 border-b border-studio-border">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full bg-studio-orange animate-pulse" />
          <span className="text-[10px] text-studio-orange font-bold uppercase tracking-wider">
            [ CATALOGUE MANAGEMENT ]
          </span>
        </div>
        <h1 className="text-2xl font-extrabold text-studio-black tracking-tight">
          Edit Product: {product.name}
        </h1>
        <p className="text-stone-500 mt-0.5 text-[11px]">
          Update pricing, division placement, lead times, or archive product safely.
        </p>
      </div>

      <ProductForm
        productId={product.id}
        initialData={{
          name: product.name,
          slug: product.slug,
          division_id: product.division_id,
          description: product.description || '',
          short_description: (configSchema.shortDescription as string) || undefined,
          base_price: Number(product.base_price) || 0,
          min_quantity: (configSchema.minQuantity as number) || 1,
          lead_time_days: (configSchema.leadTimeDays as number) || 3,
          is_active: product.is_active,
          is_featured: Boolean(configSchema.isFeatured),
          image_url: (configSchema.imageUrl as string) || undefined,
        }}
        divisions={divisions || []}
      />
    </div>
  );
}
