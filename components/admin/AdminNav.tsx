'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Printer,
  FileCheck,
  CreditCard,
  Users,
  Layers,
  FolderTree,
  Activity,
  BarChart3,
  Settings,
  ExternalLink,
  Menu,
  X,
  ShieldAlert,
} from 'lucide-react';
import { SignOutButton } from '@/components/ui/SignOutButton';

interface AdminNavProps {
  adminEmail: string;
  adminName: string;
}

export function AdminNav({ adminEmail, adminName }: AdminNavProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: 'Overview', href: '/admin', icon: LayoutDashboard, exact: true },
    { label: 'Orders', href: '/admin/orders', icon: Package },
    { label: 'Payments', href: '/admin/payments', icon: CreditCard },
    { label: 'Production', href: '/admin/production', icon: Printer },
    { label: 'Proofs Hub', href: '/admin/proofs', icon: FileCheck },
    { label: 'Customers', href: '/admin/customers', icon: Users },
    { label: 'Products', href: '/admin/products', icon: Layers },
    { label: 'Divisions', href: '/admin/divisions', icon: FolderTree },
    { label: 'Activity Log', href: '/admin/activity', icon: Activity },
    { label: 'Reports', href: '/admin/reports', icon: BarChart3 },
    { label: 'Settings', href: '/admin/settings', icon: Settings },
  ];

  function isActive(itemHref: string, exact?: boolean) {
    if (exact) {
      return pathname === itemHref || pathname === '/admin/dashboard';
    }
    return pathname.startsWith(itemHref);
  }

  return (
    <>
      {/* MOBILE HEADER BAR */}
      <div className="lg:hidden bg-stone-900 text-white px-4 py-3 flex items-center justify-between border-b border-stone-800 sticky top-0 z-40 font-mono text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-studio-orange animate-pulse" />
          <span className="font-bold uppercase tracking-wider text-white">DH // ADMIN</span>
        </div>

        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 rounded hover:bg-stone-800 text-stone-300"
          aria-label="Toggle Navigation"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* MOBILE DRAWER */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex flex-col justify-end">
          <div className="bg-stone-900 border-t border-stone-800 p-5 rounded-t-xl max-h-[85vh] overflow-y-auto space-y-4 font-mono text-xs text-white">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <div>
                <div className="font-bold">{adminName}</div>
                <div className="text-[10px] text-stone-400">{adminEmail}</div>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 rounded hover:bg-stone-800 text-stone-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const active = isActive(item.href, item.exact);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded transition-colors font-bold ${
                      active
                        ? 'bg-studio-orange text-white'
                        : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-stone-800 flex items-center justify-between">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-stone-400 hover:text-white"
              >
                <span>Storefront</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <SignOutButton />
            </div>
          </div>
        </div>
      )}

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex w-64 bg-stone-900 text-white flex-col shrink-0 border-r border-stone-800 min-h-screen font-mono text-xs">
        {/* Brand Header */}
        <div className="p-5 border-b border-stone-800">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-studio-orange animate-pulse" />
            <span className="text-[10px] uppercase font-bold tracking-widest text-studio-orange">
              PRE-PRESS & OPERATIONS
            </span>
          </div>
          <Link href="/admin" className="text-base font-extrabold tracking-tight text-white block">
            Digital Heroes Admin
          </Link>
          <div className="text-[10px] text-stone-400 mt-0.5">Production Management Console</div>
        </div>

        {/* Administrator Profile Card */}
        <div className="p-4 mx-3 my-3 rounded bg-stone-800/60 border border-stone-800">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-stone-400 uppercase tracking-wider">Signed in as</span>
            <span className="px-1.5 py-0.2 rounded bg-studio-orange/20 text-studio-orange text-[9px] font-bold uppercase">
              Admin
            </span>
          </div>
          <div className="font-bold text-white truncate text-[11px]">{adminName}</div>
          <div className="text-[10px] text-stone-400 truncate">{adminEmail}</div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-2 space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.href, item.exact);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded transition-all font-bold ${
                  active
                    ? 'bg-studio-orange text-white shadow-xs'
                    : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-stone-400'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Footer Actions */}
        <div className="p-4 border-t border-stone-800 space-y-2">
          <Link
            href="/"
            className="flex items-center justify-between w-full px-3 py-2 rounded bg-stone-800/80 text-stone-300 hover:text-white hover:bg-stone-800 text-[11px] transition-colors"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
              <span>Customer Storefront</span>
            </span>
          </Link>

          <div className="pt-1">
            <SignOutButton />
          </div>
        </div>
      </aside>
    </>
  );
}
