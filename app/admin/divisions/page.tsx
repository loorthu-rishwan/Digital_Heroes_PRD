import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  FolderTree,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Package,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { DivisionEditModal } from '@/components/admin/DivisionEditModal';

export const metadata: Metadata = {
  title: 'Product Division Management | Digital Heroes Admin',
  description: 'Manage the six commercial print product divisions and navigation structure.',
};

export const dynamic = 'force-dynamic';

export default async function AdminDivisionsPage() {
  await requireAdmin('/admin/divisions');

  const admin = createAdminClient();

  const [{ data: divisions }, { data: products }] = await Promise.all([
    admin.from('product_divisions').select('*').order('display_order', { ascending: true }),
    admin.from('products').select('id, division_id'),
  ]);

  // Compute product counts per division
  const productCounts: Record<string, number> = {};
  if (products) {
    for (const p of products) {
      productCounts[p.division_id] = (productCounts[p.division_id] || 0) + 1;
    }
  }

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-6 font-mono text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-studio-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-studio-orange animate-pulse" />
            <span className="text-[10px] text-studio-orange font-bold uppercase tracking-wider">
              [ SPECIALIZED PRINT HOUSES ]
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-studio-black tracking-tight">
            Product Divisions ({divisions?.length || 6})
          </h1>
          <p className="text-stone-500 mt-0.5 text-[11px]">
            The 6 core manufacturing families of Digital Heroes Web-to-Print
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {divisions?.map((div) => {
          const count = productCounts[div.id] || 0;

          return (
            <div
              key={div.id}
              className="bg-white rounded-lg border border-studio-border p-5 shadow-sm space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-stone-900 text-white font-bold text-[10px]">
                    Rank #{div.display_order}
                  </span>
                  {div.is_active ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[10px] uppercase">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Active</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-rose-700 font-bold text-[10px] uppercase">
                      <XCircle className="w-3 h-3" />
                      <span>Hidden</span>
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-base text-studio-black">{div.name}</h3>
                <div className="text-[11px] text-stone-500 font-bold">
                  Slug: <code className="text-studio-orange">{div.slug}</code>
                </div>
                <p className="text-stone-600 line-clamp-3 text-[11px]">
                  {div.description}
                </p>
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-stone-500 text-[11px]">
                  <Package className="w-3.5 h-3.5 text-studio-orange" />
                  <span>{count} products</span>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/divisions/${div.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded hover:bg-stone-100 text-stone-400 hover:text-studio-black"
                    title="View division in storefront"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                  <DivisionEditModal division={div} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
