'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Sliders, Layers, MoveRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { calculatePrintPrice } from '@/lib/pricing/calculator';
import { formatCurrency } from '@/lib/utils/format';

export function Hero() {
  // Interactive live specimen dimensions on the hero card
  const [sampleWidth, setSampleWidth] = useState(75);
  const [sampleQty, setSampleQty] = useState(250);

  // Dynamic live price calculation for the hero mockup
  const pricing = calculatePrintPrice({
    widthMm: sampleWidth,
    heightMm: sampleWidth,
    quantity: sampleQty,
    basePrice: 12.0,
    pricePerSqMm: 0.0018,
    volumeDiscounts: [
      { minQuantity: 50, discountPercentage: 10 },
      { minQuantity: 100, discountPercentage: 20 },
      { minQuantity: 250, discountPercentage: 35 },
      { minQuantity: 500, discountPercentage: 45 },
    ],
  });

  return (
    <section className="relative overflow-hidden pt-10 pb-16 lg:pt-16 lg:pb-24 border-b border-studio-border bg-[#F5F3ED]">
      {/* Background Technical Grid Accent */}
      <div className="absolute inset-0 technical-grid opacity-60 pointer-events-none" />

      <Container className="relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Editorial Headline & Value Prop (Cols 1-7) */}
          <div className="lg:col-span-7 flex flex-col items-start">
            {/* Technical Eyebrow Badge */}
            <div className="flex flex-wrap items-center gap-2 mb-6">
              <Badge variant="dark">
                PRINT STUDIO // 2026 EDITION
              </Badge>
              <Badge variant="orange" dot>
                SIX SPECIALIZED DIVISIONS
              </Badge>
            </div>

            {/* Editorial Headline */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-[68px] font-extrabold tracking-tight text-studio-black leading-[1.08] mb-6">
              Print ideas.<br />
              <span className="text-studio-orange underline decoration-studio-orange/30 decoration-wavy decoration-2">
                Make them real.
              </span>
            </h1>

            {/* Supporting Text */}
            <p className="text-lg sm:text-xl text-studio-gray font-normal leading-relaxed max-w-xl mb-8">
              Custom labels, event numbers, trophies, signage and precision-made products.
              Designed your way. Produced with care.
            </p>

            {/* Primary Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto mb-10">
              <Button
                href="/divisions"
                variant="primary"
                size="lg"
                icon={<ArrowUpRight className="w-5 h-5" />}
              >
                Explore Our Divisions
              </Button>
              <Button
                href="/products"
                variant="outline"
                size="lg"
              >
                Start a Custom Order
              </Button>
            </div>

            {/* Editorial Feature Highlights */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-6 border-t border-studio-border w-full max-w-xl font-mono text-xs">
              <div>
                <span className="text-studio-orange font-bold block text-sm">300+ DPI</span>
                <span className="text-studio-gray uppercase tracking-wider">Hi-Res Pigment</span>
              </div>
              <div>
                <span className="text-studio-black font-bold block text-sm">±0.1 mm</span>
                <span className="text-studio-gray uppercase tracking-wider">Laser Tolerances</span>
              </div>
              <div>
                <span className="text-studio-black font-bold block text-sm">0 SKU BLOAT</span>
                <span className="text-studio-gray uppercase tracking-wider">Parametric Logic</span>
              </div>
            </div>
          </div>

          {/* Right Column: Physical Print Specimen / Interactive Preflight Proof (Cols 8-12) */}
          <div className="lg:col-span-5 w-full">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              {/* Corner Crop Marks for Printmaker Studio Look */}
              <div className="crop-mark-tl" />
              <div className="crop-mark-br" />

              {/* Physical Specimen Card */}
              <div className="relative bg-white rounded-md border border-studio-border shadow-lifted p-6 sm:p-7">
                {/* Specimen Header Metadata */}
                <div className="flex items-center justify-between border-b border-studio-border pb-4 mb-5">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-studio-orange" />
                    <span className="font-mono text-xs font-bold text-studio-black uppercase tracking-wider">
                      SPECIMEN NO. 01 // PRESS PROOF
                    </span>
                  </div>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-studio-subtle text-studio-gray uppercase">
                    CMYK / 300 DPI
                  </span>
                </div>

                {/* Simulated Die-Cut Canvas with Real Vector Bleed & Safe Guides */}
                <div className="relative w-full aspect-square bg-[#FBF9F5] rounded border border-dashed border-stone-300 p-6 flex flex-col items-center justify-center overflow-hidden mb-5">
                  {/* Bleed Margin Annotation */}
                  <div className="absolute top-2 left-2 font-mono text-[9px] text-studio-orange font-semibold tracking-wider">
                    [ BLEED: 2.0MM ]
                  </div>
                  <div className="absolute top-2 right-2 font-mono text-[9px] text-emerald-600 font-semibold tracking-wider">
                    [ SAFE ZONE ]
                  </div>

                  {/* Cut Contour Sample Shape */}
                  <div className="relative w-44 h-44 sm:w-48 sm:h-48 rounded-2xl bg-studio-black text-white p-5 flex flex-col justify-between shadow-editorial border-2 border-studio-orange">
                    <div className="flex items-start justify-between">
                      <span className="font-mono text-[10px] text-studio-orange font-bold uppercase tracking-wider">
                        DIE-CUT VINYL
                      </span>
                      <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-white/20 text-white uppercase">
                        UV MATTE
                      </span>
                    </div>

                    <div className="my-auto text-center">
                      <div className="font-black text-xl tracking-tight uppercase leading-none font-mono">
                        DIGITAL<br />HEROES
                      </div>
                      <div className="font-mono text-[9px] text-stone-300 tracking-widest uppercase mt-1">
                        PRECISION PRINTED
                      </div>
                    </div>

                    <div className="flex items-center justify-between font-mono text-[9px] text-stone-300 border-t border-white/20 pt-2">
                      <span>{sampleWidth} × {sampleWidth} MM</span>
                      <span>35% VOL DISC</span>
                    </div>
                  </div>

                  {/* CMYK Calibration Swatches at Bottom */}
                  <div className="absolute bottom-2 inset-x-4 flex items-center justify-center gap-1.5">
                    <span className="w-3.5 h-2 rounded-[1px] bg-[#00A0E9]" title="Cyan" />
                    <span className="w-3.5 h-2 rounded-[1px] bg-[#E4007F]" title="Magenta" />
                    <span className="w-3.5 h-2 rounded-[1px] bg-[#FFF100]" title="Yellow" />
                    <span className="w-3.5 h-2 rounded-[1px] bg-[#000000]" title="Black" />
                    <span className="w-3.5 h-2 rounded-[1px] bg-[#FF5A1F]" title="Spot Orange" />
                    <span className="ml-2 font-mono text-[9px] text-stone-400">CALIBRATED</span>
                  </div>
                </div>

                {/* Interactive Dynamic Sizing Controls */}
                <div className="space-y-3.5 pt-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-studio-gray flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-studio-orange" />
                      DIMENSIONS:
                    </span>
                    <div className="flex items-center gap-2">
                      {[50, 75, 100].map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSampleWidth(size)}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                            sampleWidth === size
                              ? 'bg-studio-black text-white'
                              : 'bg-studio-subtle text-studio-gray hover:text-studio-black'
                          }`}
                        >
                          {size}mm
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-studio-gray flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-studio-orange" />
                      QUANTITY:
                    </span>
                    <div className="flex items-center gap-2">
                      {[50, 100, 250, 500].map((qty) => (
                        <button
                          key={qty}
                          type="button"
                          onClick={() => setSampleQty(qty)}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                            sampleQty === qty
                              ? 'bg-studio-black text-white'
                              : 'bg-studio-subtle text-studio-gray hover:text-studio-black'
                          }`}
                        >
                          {qty}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Live Calculated Pricing Output */}
                  <div className="pt-3 border-t border-studio-border flex items-end justify-between">
                    <div>
                      <span className="font-mono text-[10px] uppercase text-studio-gray block">
                        INSTANT CALCULATED RATE:
                      </span>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black text-studio-black tracking-tight">
                          {formatCurrency(pricing.totalWithVat)}
                        </span>
                        <span className="font-mono text-xs text-studio-gray">
                          ({formatCurrency(pricing.discountedUnitPrice)}/ea)
                        </span>
                      </div>
                    </div>
                    <Link
                      href="/products"
                      className="font-mono text-xs font-bold text-studio-orange hover:text-[#E54E17] flex items-center gap-1 pb-1 group"
                    >
                      <span>Order Now</span>
                      <MoveRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
