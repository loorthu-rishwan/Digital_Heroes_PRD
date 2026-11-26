'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Palette,
  MapPin,
  User,
  ArrowUpRight,
} from 'lucide-react';
import { SignOutButton } from '@/components/ui/SignOutButton';
import { cn } from '@/lib/utils/cn';

const NAV_ITEMS = [
  {
    href: '/account',
    exact: true,
    label: 'Overview',
    icon: LayoutDashboard,
  },
  {
    href: '/account/orders',
    exact: false,
    label: 'My Orders',
    icon: Package,
  },
  {
    href: '/account/designs',
    exact: false,
    label: 'Saved Designs',
    icon: Palette,
  },
  {
    href: '/account/addresses',
    exact: false,
    label: 'Addresses',
    icon: MapPin,
  },
  {
    href: '/account/profile',
    exact: false,
    label: 'My Profile',
    icon: User,
  },
];

interface AccountNavProps {
  userEmail: string;
  userName: string;
}

export function AccountNav({ userEmail, userName }: AccountNavProps) {
  const pathname = usePathname();

  const isItemActive = (href: string, exact: boolean) => {
    if (exact) {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile Horizontal Navigation Tabs */}
      <div className="lg:hidden w-full overflow-x-auto pb-2 mb-6 border-b border-studio-border">
        <nav className="flex items-center gap-1.5 min-w-max px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2 rounded-md font-mono text-xs font-medium transition-all shrink-0',
                  active
                    ? 'bg-studio-black text-white shadow-sm'
                    : 'bg-white text-stone-600 hover:text-studio-black border border-studio-border'
                )}
              >
                <Icon className={cn('w-3.5 h-3.5', active ? 'text-studio-orange' : 'text-stone-400')} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Desktop Sidebar Navigation */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 space-y-6">
        {/* User Identity Box */}
        <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-studio-black text-white flex items-center justify-center font-mono font-bold text-sm shrink-0 border border-stone-800">
              {userName
                ? userName
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()
                : 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-sm text-studio-black truncate">{userName}</div>
              <div className="font-mono text-[11px] text-stone-500 truncate">{userEmail}</div>
            </div>
          </div>

          <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[10px] font-mono">
            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold uppercase border border-emerald-200">
              CUSTOMER // VERIFIED
            </span>
            <span className="text-stone-400">PRESS ACCOUNT</span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="bg-white rounded-lg border border-studio-border p-2 shadow-sm space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item.href, item.exact);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center justify-between px-3.5 py-2.5 rounded-md font-mono text-xs font-semibold transition-all group',
                  active
                    ? 'bg-studio-black text-white shadow-sm'
                    : 'text-stone-700 hover:bg-stone-50 hover:text-studio-black'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={cn(
                      'w-4 h-4 transition-colors',
                      active ? 'text-studio-orange' : 'text-stone-400 group-hover:text-studio-orange'
                    )}
                  />
                  <span>{item.label}</span>
                </div>
                {active && (
                  <span className="w-1.5 h-1.5 rounded-full bg-studio-orange" />
                )}
              </Link>
            );
          })}

          <div className="pt-2 mt-2 border-t border-stone-100">
            <div className="px-1 py-1">
              <SignOutButton
                variant="outline"
                className="w-full justify-center font-mono text-xs text-rose-700 border-rose-200 hover:bg-rose-50"
              />
            </div>
          </div>
        </nav>

        {/* Quick Help & Catalogue CTA */}
        <div className="bg-[#FAF8F5] rounded-lg border border-studio-border p-4 font-mono text-xs space-y-3">
          <div>
            <span className="text-[10px] text-studio-orange font-bold uppercase block mb-1">
              [ DIRECT PRINT ORDERING ]
            </span>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              Configure products across our 6 print divisions with instant volume pricing.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 font-bold text-studio-black hover:text-studio-orange transition-colors text-[11px]"
          >
            <span>Browse Print Catalogue</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </aside>
    </>
  );
}
