'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowUpRight, ChevronRight, ShoppingCart } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { PRODUCT_DIVISIONS } from '@/config/products';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils/cn';
import { useCart } from '@/lib/cart/useCart';

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const { totalUnits } = useCart();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile drawer on route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-50 w-full transition-all duration-200 border-b',
          scrolled
            ? 'bg-[#F5F3ED]/95 backdrop-blur-md border-studio-border/80 shadow-sm'
            : 'bg-[#F5F3ED] border-studio-border'
        )}
      >
        {/* Top Technical Metadata Bar */}
        <div className="hidden lg:block border-b border-studio-border/60 bg-[#EBE7DC]/60 py-1 px-6 text-[11px] font-mono uppercase tracking-wider text-studio-gray">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-studio-black font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                PRESS FLOOR // ACTIVE
              </span>
              <span>•</span>
              <span>6 DIVISIONS UNDER ONE ROOF</span>
              <span>•</span>
              <span>PREFLIGHT 300+ DPI GUARANTEE</span>
            </div>
            <div className="flex items-center gap-4">
              <span>LEAD TIME: 2-4 DAYS</span>
              <span>•</span>
              <Link href="/account" className="text-studio-black hover:text-studio-orange transition-colors font-bold">
                [MY ACCOUNT]
              </Link>
              <span>•</span>
              <Link href="/admin/dashboard" className="text-studio-black hover:text-studio-orange transition-colors">
                [STAFF PORTAL]
              </Link>
            </div>
          </div>
        </div>

        {/* Main Navigation Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 sm:h-20 flex items-center justify-between">
          {/* Brand Wordmark */}
          <Link href="/" className="group flex items-center gap-3">
            <div className="flex flex-col">
              <span className="font-extrabold text-xl sm:text-2xl tracking-tighter text-studio-black uppercase font-mono group-hover:text-studio-orange transition-colors">
                DIGITAL HEROES<span className="text-studio-orange">.</span>
              </span>
              <span className="font-mono text-[9px] tracking-widest text-studio-gray uppercase font-semibold -mt-1">
                WEB-TO-PRINT STUDIO // EST. 2026
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            {siteConfig.navigation.main.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    'text-sm font-medium transition-colors hover:text-studio-orange relative py-1',
                    isActive ? 'text-studio-orange font-semibold' : 'text-studio-black'
                  )}
                >
                  {item.name}
                  {item.badge && (
                    <span className="ml-1.5 font-mono text-[10px] px-1.5 py-0.2 bg-studio-subtle text-studio-gray rounded-sm uppercase tracking-wide">
                      {item.badge}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-studio-orange" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Shopping Cart Pill */}
            <Link
              href="/cart"
              className="relative p-2 rounded text-studio-black hover:text-studio-orange hover:bg-studio-subtle transition-colors flex items-center justify-center"
              aria-label={`Shopping cart with ${totalUnits} items`}
            >
              <ShoppingCart className="w-5 h-5" />
              {totalUnits > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-studio-orange text-[10px] font-mono font-bold text-white shadow-sm animate-in zoom-in-50 duration-200">
                  {totalUnits > 99 ? '99+' : totalUnits}
                </span>
              )}
            </Link>

            <div className="hidden sm:flex items-center gap-2">
              <Button href="/login" variant="ghost" size="sm">
                Sign In
              </Button>
              <Button
                href="/products"
                variant="primary"
                size="sm"
                icon={<ArrowUpRight className="w-4 h-4" />}
              >
                Get Started
              </Button>
            </div>
          </div>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded text-studio-black hover:bg-studio-subtle focus:outline-none focus:ring-2 focus:ring-studio-orange"
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-studio-bg pt-20 px-6 pb-10 overflow-y-auto animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="border-b border-studio-border pb-4 mb-6">
            <span className="font-mono text-xs uppercase tracking-wider text-studio-gray">
              Platform Navigation
            </span>
            <div className="mt-4 flex flex-col space-y-3">
              {siteConfig.navigation.main.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className="text-lg font-bold text-studio-black hover:text-studio-orange py-1 flex items-center justify-between"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>{item.name}</span>
                  {item.badge ? (
                    <span className="font-mono text-xs px-2 py-0.5 bg-studio-subtle text-studio-gray rounded">
                      {item.badge}
                    </span>
                  ) : (
                    <ChevronRight className="w-4 h-4 text-studio-gray" />
                  )}
                </Link>
              ))}
            </div>
          </div>

          {/* Six Divisions Quick Links */}
          <div className="border-b border-studio-border pb-6 mb-6">
            <span className="font-mono text-xs uppercase tracking-wider text-studio-gray">
              Our 6 Print Divisions
            </span>
            <div className="mt-3 grid grid-cols-1 gap-2">
              {PRODUCT_DIVISIONS.map((div) => (
                <Link
                  key={div.id}
                  href={`/divisions#${div.slug}`}
                  className="p-2.5 rounded bg-white border border-studio-border text-sm font-medium text-studio-black hover:border-studio-orange hover:text-studio-orange flex items-center justify-between"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>{div.name}</span>
                  <span className="font-mono text-[10px] text-studio-gray">
                    {div.sampleSpecs.resolutionDpi} DPI
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Auth Actions in Mobile */}
          <div className="space-y-3 pt-2">
            <Link
              href="/account"
              className="p-2.5 rounded bg-white border border-studio-border text-sm font-medium text-studio-black hover:border-studio-orange hover:text-studio-orange flex items-center justify-between"
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="font-bold text-xs uppercase font-mono text-studio-black">
                Customer Account & Orders
              </span>
              <span className="font-mono text-xs text-studio-orange">→</span>
            </Link>

            <Button
              href="/products"
              variant="primary"
              size="lg"
              className="w-full"
              icon={<ArrowUpRight className="w-4 h-4" />}
            >
              Start Custom Order
            </Button>
            <div className="grid grid-cols-2 gap-3">
              <Button href="/login" variant="outline" size="md" className="w-full">
                Sign In
              </Button>
              <Button href="/register" variant="outline" size="md" className="w-full">
                Register
              </Button>
            </div>
            <Link
              href="/admin/dashboard"
              className="block text-center pt-2 font-mono text-xs text-studio-gray hover:text-studio-black uppercase tracking-wider"
              onClick={() => setMobileMenuOpen(false)}
            >
              Staff Production Console →
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
