import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Clock } from 'lucide-react';
import { PRODUCT_DIVISIONS } from '@/config/products';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Badge } from '@/components/ui/Badge';

export function DivisionGrid() {
  return (
    <section id="divisions" className="py-20 bg-[#F5F3ED] border-b border-studio-border">
      <Container>
        {/* Section Heading */}
        <SectionHeading
          eyebrow="01 // OUR SIX DIVISIONS"
          title="Engineered for print. Under one roof."
          description="Six specialized manufacturing divisions powered by parameter-driven pricing, automated server-side preflight, and precision production machinery."
          align="split"
          action={
            <Link
              href="/divisions"
              className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider font-bold text-studio-black hover:text-studio-orange transition-colors"
            >
              <span>View Full Division Specs</span>
              <ArrowUpRight className="w-4 h-4 text-studio-orange" />
            </Link>
          }
        />

        {/* 6-Division Responsive Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {PRODUCT_DIVISIONS.map((division) => (
            <div
              key={division.id}
              className="group relative bg-white rounded-md border border-studio-border shadow-editorial hover:border-studio-orange/60 hover:shadow-lifted transition-all duration-300 flex flex-col justify-between overflow-hidden"
            >
              {/* Top Accent Bar on Hover */}
              <div className="h-1 w-full bg-studio-subtle group-hover:bg-studio-orange transition-colors" />

              <div className="p-6 sm:p-7 flex-1 flex flex-col">
                {/* Header Metadata */}
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-xs font-bold text-studio-orange tracking-widest uppercase">
                    [ DIV // 0{division.sortOrder} ]
                  </span>
                  <Badge variant="outline" size="sm">
                    {division.badge}
                  </Badge>
                </div>

                {/* Visual Graphic Representation Placeholder (Custom Inline Vector Graphics) */}
                <div className="relative w-full h-44 rounded bg-[#FAF8F5] border border-studio-border/70 mb-5 p-4 flex items-center justify-center overflow-hidden group-hover:bg-[#F5F1E8] transition-colors">
                  {/* Technical Background Lines */}
                  <div className="absolute inset-0 dense-grid opacity-30" />

                  {/* Division 1: Labels & Stickers Graphic */}
                  {division.slug === 'labels-stickers' && (
                    <div className="relative z-10 flex items-center justify-center">
                      <div className="w-24 h-24 rounded-full border-2 border-dashed border-studio-orange bg-white shadow-sm flex flex-col items-center justify-center p-2 transform group-hover:rotate-6 transition-transform">
                        <span className="font-mono text-[9px] text-studio-orange font-bold">KISS-CUT</span>
                        <span className="font-bold text-xs text-studio-black uppercase">VINYL</span>
                        <span className="font-mono text-[8px] text-stone-400">100µm</span>
                      </div>
                      <div className="w-16 h-16 rounded-md bg-studio-black text-white p-2 absolute -right-4 -bottom-1 shadow-md flex flex-col justify-center items-center transform -rotate-12 group-hover:rotate-0 transition-transform">
                        <span className="font-mono text-[8px] text-studio-orange">FOIL</span>
                        <span className="font-bold text-[10px]">GOLD</span>
                      </div>
                    </div>
                  )}

                  {/* Division 2: Race & Event Numbers Graphic */}
                  {division.slug === 'race-event-numbers' && (
                    <div className="relative z-10 w-44 h-28 bg-white border border-stone-300 shadow-sm rounded-sm p-3 flex flex-col justify-between transform group-hover:-translate-y-1 transition-transform">
                      <div className="flex justify-between items-center border-b border-stone-200 pb-1">
                        <span className="font-mono text-[8px] text-stone-500 font-bold">MARATHON 2026</span>
                        <div className="w-1.5 h-1.5 rounded-full bg-studio-orange" />
                      </div>
                      <div className="text-center font-mono font-black text-3xl tracking-tight text-studio-black">
                        42195
                      </div>
                      <div className="flex justify-between items-center pt-1 border-t border-stone-200">
                        <span className="font-mono text-[7px] text-stone-400">DUPONT TYVEK</span>
                        <span className="font-mono text-[8px] text-studio-orange font-semibold">WAVE A</span>
                      </div>
                    </div>
                  )}

                  {/* Division 3: MTB Boards Graphic */}
                  {division.slug === 'mtb-boards' && (
                    <div className="relative z-10 w-36 h-28 bg-studio-black rounded-b-xl border-2 border-studio-orange p-3 flex flex-col justify-between text-white shadow-md transform group-hover:scale-105 transition-transform">
                      <div className="flex justify-between items-center">
                        <span className="w-2 h-1 bg-white/40 rounded-full" />
                        <span className="font-mono text-[8px] text-studio-orange uppercase">ENDURO PRO</span>
                        <span className="w-2 h-1 bg-white/40 rounded-full" />
                      </div>
                      <div className="text-center font-mono font-black text-3xl text-white">
                        07
                      </div>
                      <div className="flex justify-between text-[7px] font-mono text-stone-400 border-t border-white/20 pt-1">
                        <span>1.2MM POLY</span>
                        <span>MUD-RELEASE</span>
                      </div>
                    </div>
                  )}

                  {/* Division 4: Stamps Graphic */}
                  {division.slug === 'stamps' && (
                    <div className="relative z-10 flex flex-col items-center transform group-hover:scale-105 transition-transform">
                      <div className="w-10 h-6 bg-amber-800 rounded-t-md shadow" />
                      <div className="w-24 h-12 bg-stone-800 rounded-sm shadow-md flex flex-col items-center justify-center p-2 border-t-2 border-amber-900">
                        <div className="border border-dashed border-studio-orange px-2 py-0.5 rounded text-center">
                          <span className="font-mono text-[9px] text-white font-bold tracking-widest uppercase">
                            APPROVED
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-[8px] text-studio-gray mt-1">FLASH 600 DPI</span>
                    </div>
                  )}

                  {/* Division 5: Trophies Graphic */}
                  {division.slug === 'trophies' && (
                    <div className="relative z-10 flex flex-col items-center transform group-hover:-translate-y-1 transition-transform">
                      <div className="w-20 h-24 bg-gradient-to-b from-white/90 to-sky-100/60 border border-sky-300 rounded-t-sm shadow-sm p-2 flex flex-col items-center justify-center backdrop-blur-sm">
                        <span className="w-4 h-4 rounded-full border border-studio-orange flex items-center justify-center text-[8px] text-studio-orange font-bold mb-1">
                          ★
                        </span>
                        <span className="font-mono text-[8px] text-stone-600 font-bold uppercase text-center">
                          EXCELLENCE<br />AWARD
                        </span>
                      </div>
                      <div className="w-24 h-6 bg-stone-900 rounded-sm flex items-center justify-center shadow">
                        <span className="font-mono text-[7px] text-amber-300 tracking-wider">
                          WALNUT BASE
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Division 6: Laser-Cut Work Graphic */}
                  {division.slug === 'laser-cut' && (
                    <div className="relative z-10 w-36 h-28 bg-[#FAF6EE] border border-amber-300 rounded shadow-sm p-3 flex flex-col justify-between transform group-hover:rotate-1 transition-transform">
                      <div className="flex justify-between items-center text-[7px] font-mono text-amber-800">
                        <span>CO2 VECTOR</span>
                        <span>±0.1MM</span>
                      </div>
                      <div className="border-2 border-dashed border-studio-orange p-2 text-center rounded">
                        <span className="font-mono font-bold text-xs text-studio-black uppercase">
                          CUSTOM CNC
                        </span>
                        <span className="block font-mono text-[8px] text-stone-500">BIRCH PLYWOOD</span>
                      </div>
                      <div className="flex justify-between text-[7px] font-mono text-stone-400">
                        <span>PASS 1: CUT</span>
                        <span>PASS 2: ETCH</span>
                      </div>
                    </div>
                  )}

                  {/* Bottom Technical Overlay Label */}
                  <div className="absolute bottom-1 right-2 font-mono text-[9px] text-stone-400">
                    {division.sampleSpecs.resolutionDpi} DPI
                  </div>
                </div>

                {/* Division Title & Tagline */}
                <h3 className="text-xl font-bold text-studio-black group-hover:text-studio-orange transition-colors mb-2">
                  {division.name}
                </h3>
                <p className="text-sm text-studio-gray leading-relaxed mb-4 flex-1">
                  {division.description}
                </p>

                {/* Highlights List */}
                <ul className="space-y-1.5 mb-6 text-xs text-studio-black border-t border-studio-border/60 pt-3">
                  {division.highlights.slice(0, 3).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-studio-orange shrink-0 mt-1" />
                      <span className="text-stone-700">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Bottom Card Footer */}
              <div className="px-6 py-4 bg-[#FAF8F5] border-t border-studio-border flex items-center justify-between text-xs font-mono">
                <span className="text-studio-gray flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-studio-orange" />
                  {division.leadTimeDays}d Lead Time
                </span>
                <Link
                  href={`/divisions#${division.slug}`}
                  className="font-bold text-studio-black group-hover:text-studio-orange flex items-center gap-1 transition-colors"
                >
                  <span>Configure & Price</span>
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
