import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { ProductCard } from '@/components/products/ProductCard';
import { getDivisionBySlug, getDivisions } from '@/lib/catalogue/products';

interface DivisionPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: DivisionPageProps) {
  const { slug } = await params;
  const { division } = await getDivisionBySlug(slug);
  if (!division) {
    return { title: 'Division Not Found | Digital Heroes' };
  }
  return {
    title: `${division.name} | Digital Heroes`,
    description: division.description,
  };
}

export default async function DivisionDetailPage({ params }: DivisionPageProps) {
  const { slug } = await params;
  const { division, products } = await getDivisionBySlug(slug);

  if (!division) {
    notFound();
  }

  const allDivisions = await getDivisions();
  const otherDivisions = allDivisions.filter((d) => d.slug !== slug);

  return (
    <div className="py-12 sm:py-16 bg-[#F5F3ED] min-h-[calc(100vh-80px)]">
      <Container>
        {/* Back Link */}
        <div className="mb-6">
          <Link
            href="/divisions"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-stone-600 hover:text-studio-black transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            BACK TO ALL DIVISIONS
          </Link>
        </div>

        {/* Division Hero Header */}
        <div className="bg-white rounded-md border border-studio-border p-8 sm:p-12 shadow-editorial mb-12">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-8 border-b border-studio-border">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="font-mono text-xs font-bold text-studio-orange">
                  {`[ DIVISION 0${division.sortOrder} // PRODUCTION DIVISION ]`}
                </span>
                <Badge variant="dark" size="sm">
                  {division.badge}
                </Badge>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-studio-black tracking-tight mb-3">
                {division.name}
              </h1>
              <p className="font-mono text-base text-studio-orange font-semibold">
                {division.tagline}
              </p>
              <p className="text-stone-600 max-w-3xl mt-4 leading-relaxed">
                {division.description}
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-studio-border p-6 rounded-md font-mono text-xs space-y-3 shrink-0 lg:w-72">
              <div className="text-stone-400 uppercase text-[10px] tracking-wider font-bold">
                DIVISION OVERVIEW
              </div>
              <div className="flex justify-between border-b border-stone-200 pb-2">
                <span className="text-stone-500">DISPATCH LEAD TIME:</span>
                <span className="font-bold text-studio-black">{division.leadTimeDays} Days</span>
              </div>
              <div className="flex justify-between border-b border-stone-200 pb-2">
                <span className="text-stone-500">NATIVE RESOLUTION:</span>
                <span className="font-bold text-studio-black">{division.sampleSpecs.resolutionDpi} DPI</span>
              </div>
              <div className="flex justify-between border-b border-stone-200 pb-2">
                <span className="text-stone-500">BLEED TOLERANCE:</span>
                <span className="font-bold text-studio-black">{division.sampleSpecs.bleedMm} mm</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-stone-500">COLOR SPACE:</span>
                <span className="font-bold text-studio-orange">{division.sampleSpecs.colorProfile}</span>
              </div>
            </div>
          </div>

          {/* Division Capabilities Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8">
            <div>
              <h3 className="font-mono text-xs uppercase tracking-wider text-studio-gray font-bold mb-3">
                [ KEY HIGHLIGHTS ]
              </h3>
              <ul className="space-y-2 text-sm text-stone-700">
                {division.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-studio-orange shrink-0 mt-1.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs uppercase tracking-wider text-studio-gray font-bold mb-3">
                [ SUBSTRATES & FINISHES ]
              </h3>
              <ul className="space-y-2 text-sm text-stone-700">
                {division.materials.map((m, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-studio-black shrink-0 mt-1.5" />
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs uppercase tracking-wider text-studio-gray font-bold mb-3">
                [ RECOMMENDED APPLICATIONS ]
              </h3>
              <ul className="space-y-2 text-sm text-stone-700">
                {division.recommendedUses.map((u, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{u}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Division Products Grid */}
        <div className="mb-16">
          <div className="flex items-center justify-between mb-8 pb-4 border-b border-studio-border">
            <div>
              <div className="font-mono text-xs font-bold text-studio-orange uppercase">
                [ DIVISION SPECIFICATIONS ]
              </div>
              <h2 className="text-2xl font-bold text-studio-black">
                Configurable Products in {division.name}
              </h2>
            </div>
            <span className="font-mono text-xs text-stone-500">
              {products.length} AVAILABLE CONFIGURATIONS
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>

        {/* Explore Other Divisions */}
        <div className="border-t border-studio-border pt-12">
          <h3 className="font-mono text-xs uppercase tracking-wider text-studio-gray font-bold mb-6">
            [ EXPLORE OTHER DIVISIONS ]
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {otherDivisions.map((other) => (
              <Link
                key={other.id}
                href={`/divisions/${other.slug}`}
                className="p-4 bg-white rounded border border-studio-border hover:border-studio-orange hover:shadow-sm transition-all text-left"
              >
                <div className="font-mono text-[10px] text-stone-400 mb-1">
                  DIV 0{other.sortOrder}
                </div>
                <div className="text-xs font-bold text-studio-black line-clamp-1">
                  {other.name}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </Container>
    </div>
  );
}
