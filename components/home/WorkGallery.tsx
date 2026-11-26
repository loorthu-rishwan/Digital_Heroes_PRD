'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Badge } from '@/components/ui/Badge';

const GALLERY_ITEMS = [
  {
    id: 'gal-1',
    title: 'Holographic Die-Cut Beverage Decals',
    division: 'Labels & Stickers',
    specs: '75 × 75 mm • 50µm Foil • Rainbow Gloss',
    clientType: 'Craft Brewery',
    accent: '#FF5A1F',
  },
  {
    id: 'gal-2',
    title: 'Ultra-Endurance Marathon Chest Bibs',
    division: 'Race & Event Numbers',
    specs: '210 × 150 mm • Tyvek 75gsm • CSV Barcode',
    clientType: 'National Athletics',
    accent: '#171717',
  },
  {
    id: 'gal-3',
    title: 'World Cup Enduro Downhill Number Plates',
    division: 'MTB Boards',
    specs: '1.2mm Impact Polymer • CNC Zip Slots',
    clientType: 'Downhill League',
    accent: '#FF5A1F',
  },
  {
    id: 'gal-4',
    title: 'Official Notary Pre-Inked Flash Stamp',
    division: 'Stamps',
    specs: '50 × 30 mm • 600 DPI Polymer • Blue Pigment',
    clientType: 'Legal Chambers',
    accent: '#77766F',
  },
  {
    id: 'gal-5',
    title: 'Precision Cut Acrylic & Walnut Trophy',
    division: 'Trophies',
    specs: '20mm Cast Acrylic • FSC Walnut Base',
    clientType: 'Design Biennale',
    accent: '#171717',
  },
  {
    id: 'gal-6',
    title: 'Architectural Birch Plywood Retail Signage',
    division: 'Laser-Cut Work',
    specs: '600 × 400 mm • 9mm Birch • Vector Relief',
    clientType: 'Retail Flagship',
    accent: '#FF5A1F',
  },
];

export function WorkGallery() {
  const [activeFilter, setActiveFilter] = useState('All');

  const categories = ['All', 'Labels & Stickers', 'Race & Event Numbers', 'MTB Boards', 'Stamps', 'Trophies', 'Laser-Cut Work'];

  const filteredItems =
    activeFilter === 'All'
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.division === activeFilter);

  return (
    <section id="gallery" className="py-20 bg-white border-b border-studio-border">
      <Container>
        <SectionHeading
          eyebrow="04 // LIVE WORK GALLERY"
          title="Real print work. Verified tolerances."
          description="Explore physical specimens produced on our shop floor across all six divisions. Every piece is fabricated to exact client vector specifications."
          align="split"
        />

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-10 overflow-x-auto pb-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveFilter(cat)}
              className={`px-3.5 py-1.5 rounded text-xs font-mono transition-colors uppercase tracking-wider ${
                activeFilter === cat
                  ? 'bg-studio-black text-white font-bold'
                  : 'bg-studio-subtle text-studio-gray hover:text-studio-black hover:bg-stone-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Gallery Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-[#FAF8F5] border border-studio-border rounded-md overflow-hidden hover:border-studio-orange hover:shadow-editorial transition-all group flex flex-col justify-between"
            >
              {/* Top Visual Graphic Placeholder */}
              <div className="h-48 bg-[#F3EFE6] border-b border-studio-border p-6 flex flex-col justify-between relative overflow-hidden group-hover:bg-[#ECE6D8] transition-colors">
                <div className="absolute inset-0 dense-grid opacity-25" />
                
                <div className="relative z-10 flex items-center justify-between">
                  <Badge variant="dark" size="sm">
                    {item.division}
                  </Badge>
                  <span className="font-mono text-[10px] text-studio-gray uppercase font-semibold">
                    {item.clientType}
                  </span>
                </div>

                <div className="relative z-10 my-auto text-center">
                  <span className="font-mono text-xs uppercase text-studio-black font-extrabold tracking-wider block">
                    [ PRODUCTION SPECIMEN ]
                  </span>
                  <span className="font-mono text-[11px] text-studio-orange font-semibold">
                    PRESS AUDITED // 300 DPI
                  </span>
                </div>

                <div className="relative z-10 font-mono text-[10px] text-stone-500 border-t border-stone-300 pt-1 flex justify-between">
                  <span>CMYK + SPOT</span>
                  <span>VERIFIED TOLERANCE</span>
                </div>
              </div>

              {/* Bottom Metadata */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-base text-studio-black group-hover:text-studio-orange transition-colors mb-1.5">
                    {item.title}
                  </h4>
                  <p className="font-mono text-xs text-studio-gray">
                    {item.specs}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-studio-border/70 flex items-center justify-between">
                  <span className="font-mono text-[10px] text-studio-gray uppercase">
                    STATUS: DISPATCHED
                  </span>
                  <Link
                    href="/products"
                    className="font-mono text-xs font-bold text-studio-black hover:text-studio-orange flex items-center gap-1"
                  >
                    <span>Configure Similar</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
