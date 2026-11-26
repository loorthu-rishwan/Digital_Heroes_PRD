import React, { Suspense } from 'react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Badge } from '@/components/ui/Badge';
import { ProductCatalogView } from '@/components/products/ProductCatalogView';
import { getProducts, getDivisions } from '@/lib/catalogue/products';

export const metadata = {
  title: 'Print Products & Configurator | Digital Heroes',
  description: 'Parameter-driven products across six divisions with instant pricing.',
};

interface ProductsPageProps {
  searchParams: Promise<{ division?: string; search?: string }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const resolvedParams = await searchParams;
  const initialDivision = resolvedParams?.division;

  const [products, divisions] = await Promise.all([
    getProducts(),
    getDivisions(),
  ]);

  return (
    <div className="py-12 sm:py-16 bg-[#F5F3ED] min-h-[calc(100vh-80px)]">
      <Container>
        <SectionHeading
          eyebrow="PRODUCT CATALOGUE // 2026"
          title="Parameter-driven print catalogue."
          description="Explore high-tolerance print specifications across all six manufacturing divisions. Configure dimensions, materials, and volume tiers with live pricing."
          align="split"
          action={
            <div className="flex items-center gap-2">
              <Badge variant="orange" dot>
                6 DIVISIONS
              </Badge>
              <Badge variant="dark">
                24 SPECIFICATIONS
              </Badge>
            </div>
          }
        />

        <Suspense fallback={<div className="text-center py-12 font-mono text-sm text-stone-500">Loading catalogue...</div>}>
          <ProductCatalogView
            initialProducts={products}
            divisions={divisions}
            defaultDivisionSlug={initialDivision}
          />
        </Suspense>
      </Container>
    </div>
  );
}
