import React from 'react';
import { Sliders, PenTool, CheckSquare, Printer, Truck } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';

const STEPS = [
  {
    step: '01',
    title: 'Configure',
    subtitle: 'Parameters & Pricing',
    description:
      'Select your exact dimensions down to the millimeter, substrate materials, and desired quantities. Our pricing engine recalculates live with volume discounts.',
    icon: Sliders,
    spec: 'DYNAMIC SIZING // NO SKU BLOAT',
  },
  {
    step: '02',
    title: 'Design',
    subtitle: 'Constrained Canvas',
    description:
      'Design directly in-browser inside guaranteed printable zones with bleed and safe margins, or upload print-ready vector PDF/AI files.',
    icon: PenTool,
    spec: 'FABRIC.JS // VECTOR PREFLIGHT',
  },
  {
    step: '03',
    title: 'Approve',
    subtitle: 'Versioned Proof',
    description:
      'Inspect high-resolution visual proofs (v1, v2...). Request adjustments or approve with a single click. Production files unlock only once approved.',
    icon: CheckSquare,
    spec: 'VERSION AUDIT // APPROVAL GATE',
  },
  {
    step: '04',
    title: 'Print',
    subtitle: 'Precision Manufacturing',
    description:
      'Our server-side RIP engine generates 300+ DPI press files and merged CSV variable data for immediate output on industrial pigment presses and lasers.',
    icon: Printer,
    spec: '300 DPI // CSV VARIABLE MERGE',
  },
  {
    step: '05',
    title: 'Deliver',
    subtitle: 'Quality Inspected',
    description:
      'Every order passes hand inspection, is securely packaged in moisture-barrier cartons, and dispatched with end-to-end tracking to your doorstep.',
    icon: Truck,
    spec: 'FAST DISPATCH // CARRIER TRACKING',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 bg-white border-b border-studio-border">
      <Container>
        <SectionHeading
          eyebrow="02 // THE PRODUCTION PIPELINE"
          title="From digital concept to press floor in five steps."
          description="A transparent, reliable production workflow designed to eliminate costly print errors, missed deadlines, and unprintable artwork files."
          align="left"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {STEPS.map((item) => {
            const IconComponent = item.icon;
            return (
              <div
                key={item.step}
                className="relative bg-[#FAF8F5] border border-studio-border rounded-md p-6 flex flex-col justify-between hover:border-studio-orange hover:shadow-editorial transition-all duration-200 group"
              >
                {/* Step Number & Connector Line */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-2xl font-black text-studio-orange">
                      {item.step}
                    </span>
                    <div className="w-8 h-8 rounded-full bg-white border border-studio-border flex items-center justify-center text-studio-black group-hover:bg-studio-orange group-hover:text-white group-hover:border-studio-orange transition-colors">
                      <IconComponent className="w-4 h-4" />
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-studio-black">
                    {item.title}
                  </h3>
                  <span className="font-mono text-[11px] text-studio-gray uppercase tracking-wider block mb-3">
                    {item.subtitle}
                  </span>

                  <p className="text-xs text-stone-600 leading-relaxed mb-6">
                    {item.description}
                  </p>
                </div>

                {/* Bottom Technical Tag */}
                <div className="pt-3 border-t border-studio-border/70">
                  <span className="font-mono text-[9px] text-studio-gray font-semibold tracking-wider block">
                    {item.spec}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
