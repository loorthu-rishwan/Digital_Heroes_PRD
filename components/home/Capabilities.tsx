import React from 'react';
import { ShieldCheck, Cpu, Ruler, BarChart2, CheckCircle2 } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';

const CAPABILITIES = [
  {
    icon: Cpu,
    title: 'Server-Side RIP & Preflight',
    code: 'SPEC // 01',
    description:
      'High-resolution PDF and raster rendering processed directly on server clusters. Bleed margins, safe areas, and vector contours are validated before reaching the press floor.',
    stats: '300–1200 DPI Output',
  },
  {
    icon: BarChart2,
    title: 'CSV Variable-Data Merge Engine',
    code: 'SPEC // 02',
    description:
      'Upload a CSV with thousands of participant numbers, attendee names, barcodes, or serialized asset tags. Our engine automatically synthesizes tailored print files with shrink-to-fit typography.',
    stats: '10,000+ Records / Batch',
  },
  {
    icon: Ruler,
    title: 'Sub-Millimeter CNC & Laser Tolerances',
    code: 'SPEC // 03',
    description:
      'Dual CO2 and fiber laser systems operating within ±0.1mm accuracy across acrylic, hardwood plinths, and industrial plastics with flame-polished cut edges.',
    stats: '±0.1 mm Cutting Precision',
  },
  {
    icon: ShieldCheck,
    title: 'Versioned Proof & Approval Gate',
    code: 'SPEC // 04',
    description:
      'Full audit logs of customer approvals (v1, v2...). Production files remain cryptographically locked until formal proof sign-off, completely preventing misprints.',
    stats: '100% Sign-Off Audit Trail',
  },
];

export function Capabilities() {
  return (
    <section id="capabilities" className="py-20 bg-[#F5F3ED] border-b border-studio-border">
      <Container>
        <SectionHeading
          eyebrow="03 // STUDIO CAPABILITIES & QUALITY"
          title="Precision machinery. Modern software."
          description="Why Digital Heroes performs where generic storefronts fail: heavy manufacturing logic built directly into our transactional web-to-print platform."
          align="split"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.code}
                className="bg-white rounded-md border border-studio-border p-7 sm:p-8 flex flex-col justify-between hover:border-studio-orange/60 hover:shadow-editorial transition-all"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-xs font-bold text-studio-orange">
                      [{cap.code}]
                    </span>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-studio-subtle text-studio-black font-semibold uppercase">
                      {cap.stats}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-9 h-9 rounded bg-studio-subtle flex items-center justify-center text-studio-black">
                      <Icon className="w-5 h-5 text-studio-orange" />
                    </div>
                    <h3 className="text-xl font-bold text-studio-black">
                      {cap.title}
                    </h3>
                  </div>

                  <p className="text-sm text-studio-gray leading-relaxed mb-6">
                    {cap.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-studio-border flex items-center justify-between text-xs font-mono text-stone-500">
                  <span className="flex items-center gap-1.5 text-stone-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Production-Grade Quality Standard
                  </span>
                  <span>ISO-12647 COMPLIANT</span>
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
