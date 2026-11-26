import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Sliders, ArrowLeft, Ruler } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { EditorWorkspace } from '@/components/editor/EditorWorkspace';
import { getProductBySlug } from '@/lib/catalogue/products';

interface DesignEditorPageProps {
  params: Promise<{ productSlug: string }>;
  searchParams: Promise<{
    width?: string;
    height?: string;
    qty?: string;
    options?: string;
    addons?: string;
    designId?: string;
    name?: string;
  }>;
}

export async function generateMetadata({ params }: DesignEditorPageProps) {
  const { productSlug } = await params;
  const product = await getProductBySlug(productSlug);
  if (!product) return { title: 'Design Editor | Digital Heroes' };

  return {
    title: `Design ${product.name} | Digital Heroes Studio`,
    description: `In-browser canvas editor for ${product.name}. Customize artwork, typography, and logos for commercial print production.`,
  };
}

export default async function DesignEditorPage({
  params,
  searchParams,
}: DesignEditorPageProps) {
  const { productSlug } = await params;
  const resolvedQuery = await searchParams;

  const product = await getProductBySlug(productSlug);
  if (!product) {
    notFound();
  }

  // Parse incoming parameters
  const rawWidth = resolvedQuery.width ? parseFloat(resolvedQuery.width) : null;
  const rawHeight = resolvedQuery.height ? parseFloat(resolvedQuery.height) : null;
  const quantity = resolvedQuery.qty ? parseInt(resolvedQuery.qty, 10) : 100;

  // Configuration check: Do not invent product dimensions
  const isWidthValid =
    rawWidth !== null &&
    !isNaN(rawWidth) &&
    rawWidth >= product.dimensions.minWidthMm &&
    rawWidth <= product.dimensions.maxWidthMm;

  const isHeightValid =
    rawHeight !== null &&
    !isNaN(rawHeight) &&
    rawHeight >= product.dimensions.minHeightMm &&
    rawHeight <= product.dimensions.maxHeightMm;

  // If parameters are missing or invalid, require customer to configure product first
  if (!isWidthValid || !isHeightValid) {
    return (
      <div className="min-h-[calc(100vh-80px)] bg-[#F5F3ED] py-16 flex items-center">
        <Container size="narrow">
          <div className="bg-white rounded-md border border-studio-border p-8 sm:p-12 shadow-editorial text-center space-y-6">
            <div className="w-14 h-14 rounded-full bg-orange-50 border border-orange-200 text-studio-orange flex items-center justify-center mx-auto">
              <Ruler className="w-7 h-7" />
            </div>

            <div>
              <span className="font-mono text-xs text-studio-orange font-bold uppercase tracking-wider block mb-1">
                [ CONFIGURATION REQUIRED ]
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black">
                Please Configure {product.name} First
              </h1>
              <p className="text-sm text-stone-600 mt-2 max-w-md mx-auto leading-relaxed">
                Commercial web-to-print manufacturing requires pre-calibrated physical width, height, and substrate selection before mounting the vector design canvas.
              </p>
            </div>

            <div className="p-4 bg-stone-50 rounded border border-stone-200 text-xs font-mono text-stone-700 text-left space-y-1.5">
              <div className="font-bold text-stone-900 mb-1">Permitted Dimension Constraints:</div>
              <div>• Width Range: {product.dimensions.minWidthMm}–{product.dimensions.maxWidthMm} mm</div>
              <div>• Height Range: {product.dimensions.minHeightMm}–{product.dimensions.maxHeightMm} mm</div>
              <div>• Default Specification: {product.dimensions.defaultWidthMm} × {product.dimensions.defaultHeightMm} mm</div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href={`/products/${product.slug}/configure`}
                className="w-full sm:w-auto px-6 py-3 rounded text-xs font-mono font-bold bg-studio-orange text-white hover:bg-[#E04812] transition-colors shadow-sm inline-flex items-center justify-center gap-2"
              >
                <Sliders className="w-4 h-4" />
                Configure Dimensions & Materials
              </Link>
              <Link
                href={`/products/${product.slug}`}
                className="w-full sm:w-auto px-5 py-3 rounded text-xs font-mono font-medium border border-studio-border bg-white text-stone-700 hover:text-studio-black transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                Product Details
              </Link>
            </div>
          </div>
        </Container>
      </div>
    );
  }

  // Parse option choices
  let selectedChoices: Record<string, string> = {};
  if (resolvedQuery.options) {
    try {
      selectedChoices = JSON.parse(resolvedQuery.options);
    } catch {
      // Fallback to default choices
    }
  }

  // Parse add-ons
  const selectedAddOns = resolvedQuery.addons ? resolvedQuery.addons.split(',').filter(Boolean) : [];

  return (
    <EditorWorkspace
      product={product}
      widthMm={rawWidth}
      heightMm={rawHeight}
      quantity={quantity}
      selectedChoices={selectedChoices}
      selectedAddOns={selectedAddOns}
      initialDesignId={resolvedQuery.designId}
      initialDesignName={resolvedQuery.name}
    />
  );
}
