import React from 'react';
import { Metadata } from 'next';
import { Palette, Plus, ArrowRight } from 'lucide-react';
import { requireCustomer } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/Button';
import { DesignCard } from '@/components/account/DesignCard';

export const metadata: Metadata = {
  title: 'Saved Designs | Digital Heroes Web-to-Print',
  description: 'Manage, preview, and reopen your saved print designs and visual artwork in the canvas editor.',
};

export const dynamic = 'force-dynamic';

export default async function AccountDesignsPage() {
  const session = await requireCustomer('/account/designs');
  const supabase = await createClient();

  const { data: designs } = await supabase
    .from('designs')
    .select('id, name, preview_url, status, updated_at, created_at, canvas_data')
    .eq('user_id', session.user.id)
    .neq('status', 'archived')
    .order('updated_at', { ascending: false });

  const hasDesigns = designs && designs.length > 0;

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] text-studio-orange font-bold uppercase tracking-wider block mb-1">
            [ ARTWORK STUDIO // SAVED TEMPLATES ]
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black">
            Saved Designs & Artwork
          </h1>
          <p className="font-mono text-xs text-stone-500 mt-1">
            Access previous layout files with calibrated bleed zones for instant reordering or editing.
          </p>
        </div>

        <Button
          href="/products"
          variant="primary"
          size="sm"
          icon={<Plus className="w-4 h-4" />}
        >
          Create New Design
        </Button>
      </div>

      {/* Grid or Empty State */}
      {!hasDesigns ? (
        <div className="bg-white rounded-lg border border-studio-border p-12 text-center shadow-sm space-y-4">
          <Palette className="w-12 h-12 text-stone-300 mx-auto" />
          <h3 className="text-lg font-bold text-studio-black">No Saved Designs Yet</h3>
          <p className="text-stone-500 font-mono text-xs max-w-md mx-auto">
            You haven&apos;t saved any custom designs yet. Open any catalogue product in the Fabric.js visual editor to build, customize, and save custom print artwork.
          </p>
          <div className="pt-2">
            <Button href="/products" variant="primary" size="md" icon={<ArrowRight className="w-4 h-4" />}>
              Explore Products to Design
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {designs.map((design) => (
            <DesignCard key={design.id} design={design} />
          ))}
        </div>
      )}
    </div>
  );
}
