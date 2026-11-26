import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { getDivisions } from '@/lib/catalogue/products';

export const metadata = {
  title: 'Our Six Divisions & Specifications | Digital Heroes',
  description: 'Detailed specifications and production capabilities for all six print divisions.',
};

export default async function DivisionsPage() {
  const divisions = await getDivisions();

  return (
    <div className="py-12 sm:py-16 bg-[#F5F3ED] min-h-[calc(100vh-80px)]">
      <Container>
        <SectionHeading
          eyebrow="SIX DIVISIONS // ONE ROOF"
          title="Print divisions & technical specs."
          description="Every division runs specialized hardware with calibrated ICC colour profiles, automated file preflight, and precision finishing."
          align="split"
        />

        <div className="space-y-12">
          {divisions.map((div) => (
            <div
              key={div.id}
              id={div.slug}
              className="bg-white rounded-md border border-studio-border shadow-editorial p-6 sm:p-10 scroll-mt-28"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-studio-border">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-mono text-xs font-bold text-studio-orange">
                      [ DIVISION 0{div.sortOrder} ]
                    </span>
                    <Badge variant="dark" size="sm">
                      {div.badge}
                    </Badge>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-studio-black">
                    <Link href={`/divisions/${div.slug}`} className="hover:text-studio-orange transition-colors">
                      {div.name}
                    </Link>
                  </h2>
                  <p className="font-mono text-sm text-studio-orange mt-1">
                    {div.tagline}
                  </p>
                  <p className="text-sm text-stone-600 mt-3 max-w-2xl leading-relaxed">
                    {div.description}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row lg:flex-col sm:items-center lg:items-end gap-4 shrink-0">
                  <div className="text-left lg:text-right font-mono text-xs text-stone-500">
                    <span className="block font-bold text-studio-black">
                      LEAD TIME: {div.leadTimeDays} DAYS
                    </span>
                    <span>RESOLUTION: {div.sampleSpecs.resolutionDpi} DPI</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/divisions/${div.slug}`}
                      className="px-3 py-2 rounded text-xs font-mono font-medium border border-studio-border text-stone-700 hover:text-studio-black hover:border-stone-400 transition-colors inline-flex items-center gap-1"
                    >
                      Division Specs
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                    <Button
                      href={`/products?division=${div.slug}`}
                      variant="primary"
                      size="sm"
                      icon={<ArrowUpRight className="w-4 h-4" />}
                    >
                      View Products
                    </Button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8">
                <div>
                  <h4 className="font-mono text-xs uppercase tracking-wider text-studio-gray font-bold mb-3">
                    [ PRODUCTION HIGHLIGHTS ]
                  </h4>
                  <ul className="space-y-2 text-sm text-stone-700">
                    {div.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-studio-orange shrink-0 mt-1.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="font-mono text-xs uppercase tracking-wider text-studio-gray font-bold mb-3">
                    [ SUBSTRATES & MATERIALS ]
                  </h4>
                  <ul className="space-y-2 text-sm text-stone-700">
                    {div.materials.map((m, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-studio-black shrink-0 mt-1.5" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#FAF8F5] p-5 rounded border border-studio-border text-xs font-mono space-y-2.5">
                  <h4 className="uppercase tracking-wider text-studio-orange font-bold">
                    PRE-PRESS SPEC SHEET
                  </h4>
                  <div className="flex justify-between border-b border-stone-200 pb-1">
                    <span className="text-stone-500">COLOR SPACE:</span>
                    <span className="font-bold text-stone-800">
                      {div.sampleSpecs.colorProfile}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-stone-200 pb-1">
                    <span className="text-stone-500">BLEED MARGIN:</span>
                    <span className="font-bold text-stone-800">
                      {div.sampleSpecs.bleedMm} mm
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-stone-200 pb-1">
                    <span className="text-stone-500">SAFE ZONE:</span>
                    <span className="font-bold text-stone-800">
                      {div.sampleSpecs.safeZoneMm} mm
                    </span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="text-stone-500">TARGET DPI:</span>
                    <span className="font-bold text-studio-orange">
                      {div.sampleSpecs.resolutionDpi} DPI
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </div>
  );
}
