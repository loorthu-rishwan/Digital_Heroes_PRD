import React from 'react';
import Link from 'next/link';
import {
  Settings,
  Building2,
  Clock,
  Receipt,
  Hash,
  Database,
  HardDrive,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Info,
  Server,
  Lock,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requireAdmin('/admin/settings');

  // Defined studio storage buckets with security specifications
  const storageBuckets = [
    {
      id: 'product-images',
      name: 'Product Catalogue Imagery',
      access: 'Public',
      maxSize: '10 MB',
      types: 'JPEG, PNG, WebP, SVG',
      usage: 'Storefront catalogue listings and division hero graphics',
      status: 'Active / Healthy',
    },
    {
      id: 'design-previews',
      name: 'Design Previews',
      access: 'Private (RLS)',
      maxSize: '10 MB',
      types: 'JPEG, PNG, WebP',
      usage: 'Fabric.js customer design canvas thumbnails and snapshot previews',
      status: 'Active / Healthy',
    },
    {
      id: 'customer-artwork',
      name: 'Customer Artwork Vault',
      access: 'Private (RLS)',
      maxSize: '50 MB',
      types: 'PDF, SVG, PNG, EPS, AI',
      usage: 'Original vector and raster client-uploaded asset files',
      status: 'Active / Healthy',
    },
    {
      id: 'proofs',
      name: 'Pre-Press Proofs',
      access: 'Private (Signed URLs)',
      maxSize: '20 MB',
      types: 'PDF, PNG, WebP',
      usage: 'Versioned artwork approval proofs with 1-hour secure signing tokens',
      status: 'Active / Healthy',
    },
    {
      id: 'production-files',
      name: 'Production Print RIP & DXF',
      access: 'Private (Admin Only)',
      maxSize: '100 MB',
      types: 'PDF, PNG, DXF, ZIP, CSV',
      usage: 'High-res RIP output, laser toolpaths, and variable data packages',
      status: 'Active / Healthy',
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8 font-mono">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-studio-orange" />
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-stone-900">
              Studio & System Settings
            </h1>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Global print studio configuration, tax parameters, order sequencing, and storage health.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            System Operational
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 1. STUDIO IDENTITY & PRODUCTION FACILITY */}
        <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
            <Building2 className="w-4 h-4 text-stone-700" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-stone-900">
              Print Studio Identity & Facility
            </h2>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="text-stone-400 uppercase tracking-widest text-[10px] block mb-1">
                Trading Entity Name
              </label>
              <div className="p-2.5 bg-stone-50 border border-stone-200 rounded font-bold text-stone-800">
                Digital Heroes Print House Ltd.
              </div>
            </div>

            <div>
              <label className="text-stone-400 uppercase tracking-widest text-[10px] block mb-1">
                Production Works & Dispatch Address
              </label>
              <div className="p-2.5 bg-stone-50 border border-stone-200 rounded text-stone-700 space-y-0.5">
                <p className="font-semibold text-stone-900">Digital Heroes Web-to-Print Facility</p>
                <p>Unit 4, Riverside Industrial Park</p>
                <p>Canal Way, Bristol, BS1 6XG</p>
                <p className="text-stone-500">United Kingdom</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-stone-400 uppercase tracking-widest text-[10px] block mb-1">
                  Customer Support Email
                </label>
                <div className="p-2 bg-stone-50 border border-stone-200 rounded text-stone-800">
                  support@digitalheroes.co.uk
                </div>
              </div>

              <div>
                <label className="text-stone-400 uppercase tracking-widest text-[10px] block mb-1">
                  Pre-Press Enquiries
                </label>
                <div className="p-2 bg-stone-50 border border-stone-200 rounded text-stone-800">
                  prepress@digitalheroes.co.uk
                </div>
              </div>
            </div>

            <div>
              <label className="text-stone-400 uppercase tracking-widest text-[10px] block mb-1">
                Studio Dispatch Phone
              </label>
              <div className="p-2 bg-stone-50 border border-stone-200 rounded text-stone-800">
                +44 (0) 117 900 1234
              </div>
            </div>
          </div>
        </div>

        {/* 2. PRODUCTION TIMELINES & FULFILLMENT POLICIES */}
        <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
            <Clock className="w-4 h-4 text-stone-700" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-stone-900">
              Turnaround & Production Cutoffs
            </h2>
          </div>

          <div className="space-y-4 text-xs">
            <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-lg flex items-start gap-2.5 text-amber-900">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">
                Production lead times strictly begin only once customer has formally accepted and signed off their pre-press proof version.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-2.5 bg-stone-50 border border-stone-200 rounded">
                <div>
                  <div className="font-bold text-stone-900">Standard Production Lead Time</div>
                  <div className="text-[11px] text-stone-500">Labels, Stickers, Numbers, Laser Work</div>
                </div>
                <div className="px-2.5 py-1 bg-stone-200 text-stone-800 rounded font-bold text-xs">
                  3–5 Business Days
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-stone-50 border border-stone-200 rounded">
                <div>
                  <div className="font-bold text-stone-900">Express Priority Dispatch</div>
                  <div className="text-[11px] text-stone-500">Rush orders & event deadlines</div>
                </div>
                <div className="px-2.5 py-1 bg-amber-100 text-amber-900 rounded font-bold text-xs">
                  1–2 Business Days
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-stone-50 border border-stone-200 rounded">
                <div>
                  <div className="font-bold text-stone-900">Same-Day Proof Cutoff</div>
                  <div className="text-[11px] text-stone-500">Daily pre-press artwork review cutoff</div>
                </div>
                <div className="px-2.5 py-1 bg-stone-200 text-stone-800 rounded font-bold text-xs">
                  11:00 AM GMT
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. TAX & FISCAL CONFIGURATION */}
        <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
            <Receipt className="w-4 h-4 text-stone-700" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-stone-900">
              Tax, Currency & VAT Parameters
            </h2>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-stone-400 uppercase tracking-widest text-[10px] block mb-1">
                  Base Billing Currency
                </label>
                <div className="p-2.5 bg-stone-50 border border-stone-200 rounded font-bold text-stone-900 flex items-center justify-between">
                  <span>British Pound</span>
                  <span className="font-mono text-xs bg-stone-200 px-1.5 py-0.5 rounded">GBP (£)</span>
                </div>
              </div>

              <div>
                <label className="text-stone-400 uppercase tracking-widest text-[10px] block mb-1">
                  UK VAT Standard Rate
                </label>
                <div className="p-2.5 bg-stone-50 border border-stone-200 rounded font-bold text-stone-900 flex items-center justify-between">
                  <span>20.00%</span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded font-bold">Standard</span>
                </div>
              </div>
            </div>

            <div>
              <label className="text-stone-400 uppercase tracking-widest text-[10px] block mb-1">
                HM Revenue & Customs VAT ID
              </label>
              <div className="p-2.5 bg-stone-50 border border-stone-200 rounded font-bold text-stone-900">
                GB 982 7311 04
              </div>
            </div>

            <div className="p-3 bg-stone-50 border border-stone-200 rounded text-stone-600 space-y-1 text-[11px]">
              <div className="font-bold text-stone-800">Automated Financial Calculation Formula:</div>
              <div>• Subtotal = Sum of line-item unit price × quantity</div>
              <div>• VAT Amount = (Subtotal + Shipping) × 0.20</div>
              <div>• Total Amount = Subtotal + Shipping + VAT Amount</div>
            </div>
          </div>
        </div>

        {/* 4. ORDER SEQUENCING & REFERENCE NUMBERING */}
        <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
            <Hash className="w-4 h-4 text-stone-700" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-stone-900">
              Order Sequencing Format
            </h2>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="text-stone-400 uppercase tracking-widest text-[10px] block mb-1">
                Monotonic Identifier Format
              </label>
              <div className="p-2.5 bg-stone-900 text-emerald-400 rounded font-mono text-sm tracking-widest font-bold">
                DH-{'{YYYY}'}-{'{6-DIGIT-SEQUENCE}'}
              </div>
            </div>

            <div className="space-y-2 text-stone-600 text-[11px]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Example: <code className="bg-stone-100 px-1 py-0.5 rounded text-stone-900 font-bold">DH-2026-000101</code></span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Sequenced automatically via PostgreSQL atomic counter with concurrency lock.</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Resets annually or maintains continuous audit trail across business years.</span>
              </div>
            </div>

            <div className="pt-2 border-t border-stone-100">
              <label className="text-stone-400 uppercase tracking-widest text-[10px] block mb-1">
                Proof Versioning Scheme
              </label>
              <div className="p-2 bg-stone-50 border border-stone-200 rounded text-stone-800 font-mono">
                v1, v2, v3... (Monotonically increments per order line-item)
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. STORAGE BUCKET HEALTH & SECURITY POLICIES */}
      <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-100 pb-4">
          <div className="flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-studio-orange" />
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-stone-900">
                Supabase Storage Buckets Health & Access Policies
              </h2>
              <p className="text-xs text-stone-500">
                Encrypted cloud object storage with Row Level Security (RLS) enforcement.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-stone-100 text-stone-700 font-bold">
              <Database className="w-3.5 h-3.5 text-stone-500" />
              5 Active Storage Buckets
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 text-[10px] uppercase tracking-wider text-stone-500">
                <th className="py-2.5 px-3">Bucket Identifier</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Access Level</th>
                <th className="py-2.5 px-3">Max File Size</th>
                <th className="py-2.5 px-3">Allowed Formats</th>
                <th className="py-2.5 px-3">Usage Purpose</th>
                <th className="py-2.5 px-3 text-right">Health Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {storageBuckets.map((bucket) => (
                <tr key={bucket.id} className="hover:bg-stone-50/50">
                  <td className="py-3 px-3 font-mono font-bold text-stone-900">
                    {bucket.id}
                  </td>
                  <td className="py-3 px-3 text-stone-800 font-medium">
                    {bucket.name}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                        bucket.access.includes('Public')
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      <Lock className="w-2.5 h-2.5" />
                      {bucket.access}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-stone-600 font-mono">
                    {bucket.maxSize}
                  </td>
                  <td className="py-3 px-3 text-stone-500 font-mono text-[11px]">
                    {bucket.types}
                  </td>
                  <td className="py-3 px-3 text-stone-600 text-[11px] max-w-xs">
                    {bucket.usage}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                      {bucket.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. ADMIN SYSTEM ARCHITECTURE & PRIVILEGE MODEL */}
      <div className="bg-stone-900 text-white rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-stone-800 pb-3">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">
            Security & Role Enforcement Architecture
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-stone-300">
          <div className="p-3 bg-stone-800/80 rounded border border-stone-700 space-y-1.5">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-amber-400" />
              Server Guardrail
            </div>
            <p className="text-[11px] text-stone-400 leading-relaxed">
              Every route under <code className="text-white">/admin/*</code> is protected at layout level by <code className="text-amber-300">requireAdmin()</code>. Non-admin users are immediately redirected.
            </p>
          </div>

          <div className="p-3 bg-stone-800/80 rounded border border-stone-700 space-y-1.5">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-blue-400" />
              Row Level Security
            </div>
            <p className="text-[11px] text-stone-400 leading-relaxed">
              PostgreSQL RLS policies restrict order manipulation, customer profile viewing, and proof creation directly at the database engine level.
            </p>
          </div>

          <div className="p-3 bg-stone-800/80 rounded border border-stone-700 space-y-1.5">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-emerald-400" />
              Financial Strictness
            </div>
            <p className="text-[11px] text-stone-400 leading-relaxed">
              Revenue reports and customer lifetime values strictly tally paid orders (<code className="text-white">payment_status = &apos;paid&apos;</code>), excluding quotes, unpaid, and cancelled orders.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
