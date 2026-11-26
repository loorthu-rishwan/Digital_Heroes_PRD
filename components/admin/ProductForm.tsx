'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Save, AlertCircle, CheckCircle2, Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { saveProductAction } from '@/lib/admin/product-actions';

interface ProductFormProps {
  productId?: string;
  initialData?: {
    name: string;
    slug: string;
    division_id: string;
    description: string;
    short_description?: string;
    base_price: number;
    min_quantity: number;
    lead_time_days: number;
    is_active: boolean;
    is_featured: boolean;
    image_url?: string;
  };
  divisions: Array<{
    id: string;
    name: string;
  }>;
}

export function ProductForm({ productId, initialData, divisions }: ProductFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialData?.name || '');
  const [slug, setSlug] = useState(initialData?.slug || '');
  const [divisionId, setDivisionId] = useState(initialData?.division_id || divisions[0]?.id || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [shortDescription, setShortDescription] = useState(initialData?.short_description || '');
  const [basePrice, setBasePrice] = useState(initialData?.base_price?.toString() || '15.00');
  const [minQuantity, setMinQuantity] = useState(initialData?.min_quantity?.toString() || '1');
  const [leadTimeDays, setLeadTimeDays] = useState(initialData?.lead_time_days?.toString() || '3');
  const [isActive, setIsActive] = useState(initialData ? initialData.is_active : true);
  const [isFeatured, setIsFeatured] = useState(initialData?.is_featured || false);
  const [imageUrl, setImageUrl] = useState(initialData?.image_url || '');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Auto-generate slug from name if creating new product and slug hasn't been manually set
  function handleNameChange(val: string) {
    setName(val);
    if (!productId && !initialData) {
      const generatedSlug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      setSlug(generatedSlug);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const formData = new FormData();
      if (productId) formData.set('productId', productId);
      formData.set('name', name);
      formData.set('slug', slug);
      formData.set('divisionId', divisionId);
      formData.set('description', description);
      formData.set('shortDescription', shortDescription);
      formData.set('basePrice', basePrice);
      formData.set('minQuantity', minQuantity);
      formData.set('leadTimeDays', leadTimeDays);
      formData.set('isActive', String(isActive));
      formData.set('isFeatured', String(isFeatured));
      formData.set('imageUrl', imageUrl);

      const res = await saveProductAction(formData);

      if (res.success) {
        setSuccess(res.message);
        setTimeout(() => {
          router.push('/admin/products');
          router.refresh();
        }, 800);
      } else {
        setError(res.message || 'Failed to save product.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-studio-border p-6 shadow-sm font-mono text-xs space-y-6">
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Name */}
        <div>
          <label className="block font-bold text-studio-black mb-1.5 uppercase">
            Product Title / Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            disabled={loading}
            placeholder="e.g. Holographic Die-Cut Stickers"
            className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
          />
        </div>

        {/* Slug */}
        <div>
          <label className="block font-bold text-studio-black mb-1.5 uppercase">
            URL Slug (Unique) *
          </label>
          <input
            type="text"
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            disabled={loading}
            placeholder="e.g. holographic-die-cut-stickers"
            className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
          />
        </div>

        {/* Division */}
        <div>
          <label className="block font-bold text-studio-black mb-1.5 uppercase">
            Division Division *
          </label>
          <select
            value={divisionId}
            onChange={(e) => setDivisionId(e.target.value)}
            disabled={loading}
            className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
          >
            {divisions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Base Price */}
        <div>
          <label className="block font-bold text-studio-black mb-1.5 uppercase">
            Base Unit Price (£ GBP) *
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            required
            value={basePrice}
            onChange={(e) => setBasePrice(e.target.value)}
            disabled={loading}
            className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
          />
        </div>

        {/* Minimum Quantity */}
        <div>
          <label className="block font-bold text-studio-black mb-1.5 uppercase">
            Minimum Order Quantity
          </label>
          <input
            type="number"
            min="1"
            required
            value={minQuantity}
            onChange={(e) => setMinQuantity(e.target.value)}
            disabled={loading}
            className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
          />
        </div>

        {/* Lead Time Days */}
        <div>
          <label className="block font-bold text-studio-black mb-1.5 uppercase">
            Lead Time (Business Days)
          </label>
          <input
            type="number"
            min="1"
            required
            value={leadTimeDays}
            onChange={(e) => setLeadTimeDays(e.target.value)}
            disabled={loading}
            className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
          />
        </div>

        {/* Image URL */}
        <div className="md:col-span-2">
          <label className="block font-bold text-studio-black mb-1.5 uppercase">
            Image URL / Asset Path
          </label>
          <input
            type="text"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            disabled={loading}
            placeholder="e.g. /images/products/holographic-stickers.jpg or https://..."
            className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
          />
        </div>

        {/* Short Description */}
        <div className="md:col-span-2">
          <label className="block font-bold text-studio-black mb-1.5 uppercase">
            Short Tagline
          </label>
          <input
            type="text"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            disabled={loading}
            placeholder="e.g. Rainbow iridescence with heavy-duty outdoor weatherproofing"
            className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
          />
        </div>

        {/* Full Description */}
        <div className="md:col-span-2">
          <label className="block font-bold text-studio-black mb-1.5 uppercase">
            Full Description
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={loading}
            placeholder="Comprehensive manufacturing description, substrate details, finish options, and press specs..."
            className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
          />
        </div>

        {/* Toggles */}
        <div className="md:col-span-2 flex items-center gap-6 pt-2">
          <label className="flex items-center gap-2 cursor-pointer font-bold text-studio-black uppercase">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              disabled={loading}
              className="w-4 h-4 text-studio-orange rounded border-stone-300 focus:ring-studio-orange"
            />
            <span>Active in Catalogue</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer font-bold text-studio-black uppercase">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              disabled={loading}
              className="w-4 h-4 text-studio-orange rounded border-stone-300 focus:ring-studio-orange"
            />
            <span>Featured Product</span>
          </label>
        </div>
      </div>

      <div className="pt-4 border-t border-studio-border flex items-center justify-between">
        <Link
          href="/admin/products"
          className="text-stone-500 hover:text-studio-black inline-flex items-center gap-1 font-bold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Cancel & Back</span>
        </Link>

        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={loading}
          icon={loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        >
          {loading ? 'Saving...' : productId ? 'Update Product' : 'Create Product'}
        </Button>
      </div>
    </form>
  );
}
