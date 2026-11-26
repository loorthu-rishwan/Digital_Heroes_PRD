import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  Sliders,
  Clock,
  Layers,
  ShieldCheck,
  Package,
} from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { getProductBySlug, getDivisionBySlug } from '@/lib/catalogue/products';
import { formatCurrency, formatDimension } from '@/lib/utils/format';

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return { title: 'Product Not Found | Digital Heroes' };
  }
  return {
    title: `${product.name} | Digital Heroes`,
    description: product.description,
  };
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const { division } = await getDivisionBySlug(product.divisionSlug);

  return (
    <div className="py-12 sm:py-16 bg-[#F5F3ED] min-h-[calc(100vh-80px)]">
      <Container>
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs font-mono text-stone-500 mb-8">
          <Link href="/products" className="hover:text-studio-black transition-colors">
            PRODUCTS
          </Link>
          <span>/</span>
          {division && (
            <>
              <Link
                href={`/divisions/${division.slug}`}
                className="hover:text-studio-black transition-colors"
              >
                {division.name.toUpperCase()}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-studio-orange font-bold truncate">{product.name.toUpperCase()}</span>
        </div>

        {/* Product Overview Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 bg-white rounded-md border border-studio-border p-6 sm:p-10 shadow-editorial mb-12">
          {/* Left Column: Visual Representation & Core Info */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Badge variant="default" size="sm">
                  {division?.name || product.divisionSlug}
                </Badge>
                {product.isPopular && (
                  <Badge variant="orange" size="sm" dot>
                    POPULAR SPEC
                  </Badge>
                )}
                {product.allowVariableData && (
                  <Badge variant="dark" size="sm">
                    CSV MERGE READY
                  </Badge>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-studio-black tracking-tight mb-2">
                {product.name}
              </h1>
              <p className="font-mono text-sm text-studio-orange font-semibold">
                {product.subtitle}
              </p>
            </div>

            <p className="text-stone-700 leading-relaxed text-base">
              {product.description}
            </p>

            {/* Spec Highlights Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-6 border-y border-studio-border font-mono text-xs">
              <div>
                <span className="text-stone-400 block mb-1">DEFAULT SIZE:</span>
                <span className="font-bold text-studio-black">
                  {formatDimension(product.dimensions.defaultWidthMm, product.dimensions.defaultHeightMm)}
                </span>
              </div>
              <div>
                <span className="text-stone-400 block mb-1">DISPATCH SPEED:</span>
                <span className="font-bold text-studio-black flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-studio-orange" />
                  {product.leadTimeDays || 3} Business Days
                </span>
              </div>
              <div>
                <span className="text-stone-400 block mb-1">PRICING MODEL:</span>
                <span className="font-bold text-studio-black uppercase">
                  {product.pricingModel === 'fixed_size' ? 'Preset Sizes' : 'Continuous Area'}
                </span>
              </div>
            </div>

            {/* Configurable Options Preview */}
            {product.options && product.options.length > 0 && (
              <div>
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-studio-gray mb-3">
                  [ AVAILABLE SPECIFICATION OPTIONS ]
                </h3>
                <div className="space-y-3">
                  {product.options.map((opt) => (
                    <div key={opt.id} className="bg-stone-50 p-3 rounded border border-stone-200">
                      <div className="text-xs font-bold text-studio-black mb-1 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-studio-orange" />
                        {opt.name} ({opt.choices.length} options)
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {opt.choices.map((c) => (
                          <span
                            key={c.id}
                            className="text-[11px] font-mono bg-white border border-stone-200 px-2 py-0.5 rounded text-stone-700"
                          >
                            {c.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Instant Pricing Anchor & Action Card */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-[#FAF8F5] rounded-md border border-studio-border p-6 sm:p-8">
            <div className="space-y-6">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-stone-400 font-bold block mb-1">
                  STARTING BASE SPECIFICATION
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-extrabold text-studio-black">
                    {formatCurrency(product.basePrice)}
                  </span>
                  <span className="text-xs font-mono text-stone-500">excl. VAT / setup base</span>
                </div>
              </div>

              {/* Volume Discount Table */}
              {product.volumeDiscounts && product.volumeDiscounts.length > 0 && (
                <div className="bg-white rounded border border-studio-border p-4">
                  <div className="text-xs font-mono font-bold text-studio-black mb-2 flex items-center justify-between">
                    <span>VOLUME BREAK SAVINGS</span>
                    <span className="text-studio-orange">TIERED PRICING</span>
                  </div>
                  <div className="space-y-1.5 text-xs font-mono">
                    {product.volumeDiscounts.map((tier, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-center py-1 border-b border-stone-100 last:border-0"
                      >
                        <span className="text-stone-600">{tier.minQuantity}+ units</span>
                        <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          {tier.discountPercentage}% OFF
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Pre-press Assurance */}
              <div className="space-y-2 text-xs font-mono text-stone-600">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Free automated preflight artwork verification</span>
                </div>
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-emerald-600" />
                  <span>Tracked courier delivery with weatherproof packaging</span>
                </div>
              </div>
            </div>

            {/* CTAs */}
            <div className="pt-6 mt-6 border-t border-studio-border space-y-3">
              <Link
                href={`/products/${product.slug}/configure`}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded text-sm font-mono font-bold bg-studio-orange text-white hover:bg-[#E04812] transition-colors shadow-sm"
              >
                <Sliders className="w-4 h-4" />
                Customize This Product & Live Quote
              </Link>
              <div className="text-center font-mono text-[11px] text-stone-400">
                NO ACCOUNT REQUIRED TO CALCULATE INSTANT QUOTES
              </div>
            </div>
          </div>
        </div>

        {/* Technical Specifications Deep Dive */}
        {product.specifications && Object.keys(product.specifications).length > 0 && (
          <div className="bg-white rounded-md border border-studio-border p-8 shadow-editorial mb-12">
            <h2 className="text-xl font-bold text-studio-black mb-4">
              Technical Manufacturing Specifications
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
              {Object.entries(product.specifications).map(([key, value]) => (
                <div
                  key={key}
                  className="flex justify-between items-center p-3 bg-stone-50 rounded border border-stone-200"
                >
                  <span className="text-stone-500 uppercase">{key}:</span>
                  <span className="font-bold text-studio-black text-right">{value}</span>
                </div>
              ))}
              <div className="flex justify-between items-center p-3 bg-stone-50 rounded border border-stone-200">
                <span className="text-stone-500 uppercase">BLEED TOLERANCE:</span>
                <span className="font-bold text-studio-black">{product.bleedMm} mm</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-stone-50 rounded border border-stone-200">
                <span className="text-stone-500 uppercase">SAFE MARGIN:</span>
                <span className="font-bold text-studio-black">{product.safeZoneMm} mm</span>
              </div>
            </div>
          </div>
        )}
      </Container>
    </div>
  );
}
