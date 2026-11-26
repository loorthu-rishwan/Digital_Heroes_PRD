import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { ProductConfigurator } from '@/components/products/ProductConfigurator';
import { getProductBySlug, getDivisionBySlug } from '@/lib/catalogue/products';

interface ConfigurePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ConfigurePageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return { title: 'Product Not Found | Digital Heroes' };
  }

  return {
    title: `Configure ${product.name} | Digital Heroes`,
    description: `Instant pricing and specification configurator for ${product.name}. Calculate unit rates, volume discounts, and material options.`,
  };
}

export default async function ConfigurePage({ params }: ConfigurePageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const { division } = await getDivisionBySlug(product.divisionSlug);

  return (
    <div className="py-10 sm:py-14 bg-[#F5F3ED] min-h-[calc(100vh-80px)]">
      <Container>
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs font-mono text-stone-500 mb-6">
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
          <Link
            href={`/products/${product.slug}`}
            className="hover:text-studio-black transition-colors truncate max-w-xs"
          >
            {product.name.toUpperCase()}
          </Link>
          <span>/</span>
          <span className="text-studio-orange font-bold">CONFIGURE & QUOTE</span>
        </div>

        {/* Page Header */}
        <div className="bg-white rounded-md border border-studio-border p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="default" size="sm">
                  {division?.name || product.divisionSlug}
                </Badge>
                <span className="font-mono text-xs text-studio-orange font-bold">
                  [ PARAMETER-DRIVEN CONFIGURATOR ]
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black tracking-tight">
                Configure {product.name}
              </h1>
              <p className="font-mono text-xs text-stone-500 mt-1">
                Customize dimensions, substrate materials, protective finishes, and volume runs with live recalculation.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                href={`/products/${product.slug}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-mono font-medium border border-studio-border text-stone-700 hover:text-studio-black hover:border-stone-400 bg-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                View Full Specs
              </Link>
            </div>
          </div>
        </div>

        {/* Configurator Engine */}
        <ProductConfigurator product={product} />
      </Container>
    </div>
  );
}
