import React from 'react';
import Link from 'next/link';
import { Mail, Phone } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { PRODUCT_DIVISIONS } from '@/config/products';
import { Container } from '@/components/ui/Container';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-studio-black text-white border-t border-stone-800 pt-16 pb-12">
      <Container>
        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-14 border-b border-stone-800">
          {/* Brand Info & Mission (Cols 1-4) */}
          <div className="lg:col-span-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className="font-mono font-extrabold text-2xl tracking-tighter uppercase text-white">
                  DIGITAL HEROES<span className="text-studio-orange">.</span>
                </span>
              </div>
              <p className="font-mono text-xs text-stone-400 uppercase tracking-widest mb-4">
                TRANSACTIONAL WEB-TO-PRINT PLATFORM
              </p>
              <p className="text-sm text-stone-300 leading-relaxed max-w-sm mb-6">
                A purpose-built print house running six specialized divisions under one owned roof.
                Engineered for makers, events, sports leagues, and enterprises requiring precision manufacturing.
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-sm bg-stone-900 border border-stone-800 font-mono text-xs text-stone-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span>SERVER-SIDE PRINT RIP // 300+ DPI</span>
              </div>
            </div>

            <div className="mt-8 font-mono text-xs text-stone-400">
              <p className="text-stone-300 font-semibold mb-1">STUDIO LOCATION:</p>
              <p>{siteConfig.contact.address.street}</p>
              <p>
                {siteConfig.contact.address.city}, {siteConfig.contact.address.postalCode}
              </p>
            </div>
          </div>

          {/* Division Links (Cols 5-7) */}
          <div className="lg:col-span-3">
            <h4 className="font-mono text-xs uppercase tracking-widest text-studio-orange font-bold mb-4">
              [ 01 // SIX DIVISIONS ]
            </h4>
            <ul className="space-y-2.5">
              {PRODUCT_DIVISIONS.map((div) => (
                <li key={div.id}>
                  <Link
                    href={`/divisions#${div.slug}`}
                    className="group inline-flex items-center text-sm text-stone-300 hover:text-white transition-colors"
                  >
                    <span className="font-mono text-[11px] text-stone-500 mr-2 group-hover:text-studio-orange transition-colors">
                      0{div.sortOrder}
                    </span>
                    <span>{div.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform & Navigation (Cols 8-9) */}
          <div className="lg:col-span-2">
            <h4 className="font-mono text-xs uppercase tracking-widest text-studio-orange font-bold mb-4">
              [ 02 // PLATFORM ]
            </h4>
            <ul className="space-y-2.5 text-sm text-stone-300">
              <li>
                <Link href="/products" className="hover:text-white transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/divisions" className="hover:text-white transition-colors">
                  Division Specs
                </Link>
              </li>
              <li>
                <Link href="/#gallery" className="hover:text-white transition-colors">
                  Live Work Gallery
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-white transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-white transition-colors">
                  Customer Dashboard
                </Link>
              </li>
              <li>
                <Link href="/admin/dashboard" className="hover:text-white transition-colors">
                  Production Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Direct Contact & Inquiries (Cols 10-12) */}
          <div className="lg:col-span-3">
            <h4 className="font-mono text-xs uppercase tracking-widest text-studio-orange font-bold mb-4">
              [ 03 // STUDIO CONTACT ]
            </h4>
            <div className="space-y-3 text-sm text-stone-300">
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className="flex items-center gap-2.5 hover:text-white transition-colors"
              >
                <Mail className="w-4 h-4 text-studio-orange shrink-0" />
                <span>{siteConfig.contact.email}</span>
              </a>
              <a
                href={`tel:${siteConfig.contact.phone}`}
                className="flex items-center gap-2.5 hover:text-white transition-colors"
              >
                <Phone className="w-4 h-4 text-studio-orange shrink-0" />
                <span>{siteConfig.contact.phone}</span>
              </a>
              <div className="pt-3">
                <span className="font-mono text-[11px] text-stone-500 block mb-1">
                  STUDIO OPERATING HOURS
                </span>
                <span className="text-xs text-stone-300 font-mono">
                  {siteConfig.contact.hours}
                </span>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-stone-800">
              <span className="font-mono text-[11px] text-stone-500 uppercase block mb-2">
                PRODUCTION GUARANTEES
              </span>
              <div className="flex flex-wrap gap-1.5">
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-stone-900 border border-stone-800 text-stone-400">
                  ISO-12647 PRINT
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-stone-900 border border-stone-800 text-stone-400">
                  DUPONT TYVEK
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-stone-900 border border-stone-800 text-stone-400">
                  SUB-MM LASER
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Metadata & Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-stone-400">
          <div>
            © {currentYear} {siteConfig.legalName} • {siteConfig.domain}
          </div>
          <div className="flex items-center gap-6">
            <span>{siteConfig.edition}</span>
            <span>•</span>
            <span className="text-emerald-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              SYSTEMS 100% OPERATIONAL
            </span>
          </div>
        </div>
      </Container>
    </footer>
  );
}
