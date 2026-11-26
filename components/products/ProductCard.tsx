'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Sliders, Clock, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ConfigurableProduct } from '@/types/products';
import { formatCurrency, formatDimension } from '@/lib/utils/format';
import { PRODUCT_DIVISIONS } from '@/config/products';

interface ProductCardProps {
  product: ConfigurableProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const division = PRODUCT_DIVISIONS.find((d) => d.slug === product.divisionSlug);

  return (
    <div className="group bg-white rounded-md border border-studio-border shadow-editorial hover:border-studio-orange hover:shadow-lifted transition-all flex flex-col justify-between overflow-hidden">
      <div className="p-6">
        {/* Top Badges */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <Badge variant="default" size="sm">
            {division?.name || product.divisionSlug}
          </Badge>
          <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-studio-orange">
            {product.isPopular && (
              <span className="flex items-center gap-1 text-[11px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                <Sparkles className="w-3 h-3" /> POPULAR
              </span>
            )}
            <span>FROM {formatCurrency(product.basePrice)}</span>
          </div>
        </div>

        {/* Product Title & Subtitle */}
        <h3 className="text-xl font-bold text-studio-black group-hover:text-studio-orange transition-colors mb-1">
          <Link href={`/products/${product.slug}`}>
            {product.name}
          </Link>
        </h3>
        <p className="text-xs text-studio-gray font-mono mb-3 line-clamp-1">
          {product.subtitle}
        </p>

        {/* Description */}
        <p className="text-sm text-stone-600 leading-relaxed mb-6 line-clamp-2">
          {product.description}
        </p>

        {/* Spec Strip */}
        <div className="space-y-2 py-3 border-y border-studio-border text-xs font-mono text-stone-700">
          <div className="flex justify-between items-center">
            <span className="text-stone-400">DEFAULT SPEC:</span>
            <span className="font-semibold text-stone-800">
              {formatDimension(
                product.dimensions.defaultWidthMm,
                product.dimensions.defaultHeightMm
              )}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-stone-400">LEAD TIME:</span>
            <span className="flex items-center gap-1 text-stone-700">
              <Clock className="w-3 h-3 text-studio-orange" />
              {product.leadTimeDays || 2} Days Dispatch
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-stone-400">VARIABLE DATA:</span>
            <span className={product.allowVariableData ? 'text-studio-orange font-bold' : 'text-stone-500'}>
              {product.allowVariableData ? 'CSV AUTOMATION' : 'STANDARD'}
            </span>
          </div>
        </div>

        {/* Volume break teaser */}
        {product.volumeDiscounts && product.volumeDiscounts.length > 0 && (
          <div className="mt-3 text-[11px] font-mono text-stone-500 flex items-center justify-between">
            <span>VOLUME SAVINGS:</span>
            <span className="text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
              Up to {product.volumeDiscounts[product.volumeDiscounts.length - 1].discountPercentage}% OFF
            </span>
          </div>
        )}
      </div>

      {/* Action Footer */}
      <div className="p-4 bg-[#FAF8F5] border-t border-studio-border flex items-center justify-between gap-3">
        <Link
          href={`/products/${product.slug}`}
          className="text-xs font-mono font-medium text-stone-600 hover:text-studio-black flex items-center gap-1 transition-colors"
        >
          View Specs
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
        <Link
          href={`/products/${product.slug}/configure`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-bold bg-studio-orange text-white hover:bg-[#E04812] transition-colors shadow-sm"
        >
          <Sliders className="w-3.5 h-3.5" />
          Configure & Quote
        </Link>
      </div>
    </div>
  );
}
