import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Building,
  Calendar,
  Package,
  Layers,
  MapPin,
  CheckCircle2,
  XCircle,
  ExternalLink,
  CreditCard,
} from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/server';
import { CustomerStatusToggle } from '@/components/admin/CustomerStatusToggle';
import { formatCurrency, formatDate } from '@/lib/utils/format';

interface AdminCustomerDetailsPageProps {
  params: Promise<{ customerId: string }>;
}

export async function generateMetadata({ params }: AdminCustomerDetailsPageProps): Promise<Metadata> {
  const { customerId } = await params;
  return {
    title: `Customer Profile (${customerId.slice(0, 8)}) | Digital Heroes Admin`,
    description: 'Inspect customer profile details, lifetime orders, spending, and manage account status.',
  };
}

export const dynamic = 'force-dynamic';

export default async function AdminCustomerDetailsPage({ params }: AdminCustomerDetailsPageProps) {
  const { customerId } = await params;
  await requireAdmin(`/admin/customers/${customerId}`);

  const admin = createAdminClient();

  // 1. Fetch customer profile, orders, addresses, and saved designs
  const [
    { data: profile, error: profileError },
    { data: ordersData },
    { data: addressesData },
    { count: savedDesignsCount },
  ] = await Promise.all([
    admin.from('profiles').select('*').eq('id', customerId).maybeSingle(),
    admin
      .from('orders')
      .select('id, order_number, status, payment_status, total, created_at')
      .eq('user_id', customerId)
      .order('created_at', { ascending: false }),
    admin.from('customer_addresses').select('*').eq('user_id', customerId),
    admin.from('designs').select('*', { count: 'exact', head: true }).eq('user_id', customerId),
  ]);

  if (profileError || !profile) {
    notFound();
  }

  const orders = ordersData || [];
  const addresses = addressesData || [];

  // Strictly only paid orders count towards customer spending!
  const paidOrders = orders.filter(
    (o) => o.payment_status === 'paid' || o.payment_status === 'succeeded'
  );
  const totalPaidSpending = paidOrders.reduce((acc, curr) => acc + (Number(curr.total) || 0), 0);

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-6 font-mono text-xs">
      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/customers"
          className="inline-flex items-center gap-1.5 text-stone-600 hover:text-studio-black uppercase font-bold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Customers Directory</span>
        </Link>

        <span className="text-stone-400">
          User ID: <code className="text-studio-black font-bold">{profile.id}</code>
        </span>
      </div>

      {/* Header Profile Card */}
      <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-studio-border">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-full bg-stone-900 text-white font-bold text-lg flex items-center justify-center shrink-0">
              {(profile.full_name || 'C').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold text-studio-orange uppercase tracking-wider text-[11px]">
                  [ COMMERCIAL ACCOUNT ]
                </span>
                {profile.is_active !== false ? (
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold uppercase text-[9px]">
                    Active
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-bold uppercase text-[9px]">
                    Suspended
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-extrabold text-studio-black tracking-tight">
                {profile.full_name || 'Customer Account'}
              </h1>
              <p className="text-stone-500 mt-0.5 text-[11px]">
                Registered on {formatDate(profile.created_at)} &bull; Role: {profile.role}
              </p>
            </div>
          </div>

          <div>
            <CustomerStatusToggle
              customerId={profile.id}
              isActive={profile.is_active !== false}
              customerName={profile.full_name || profile.email}
            />
          </div>
        </div>

        {/* Contact and Key Metrics Grid */}
        <div className="pt-4 grid grid-cols-1 sm:grid-cols-4 gap-4 text-stone-600">
          <div>
            <span className="font-bold text-studio-black block mb-0.5 uppercase text-[10px]">
              Email Address
            </span>
            <div className="font-bold text-studio-black flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-stone-400" />
              <span>{profile.email}</span>
            </div>
          </div>

          <div>
            <span className="font-bold text-studio-black block mb-0.5 uppercase text-[10px]">
              Telephone Contact
            </span>
            <div className="text-stone-700 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-stone-400" />
              <span>{profile.phone || 'None provided'}</span>
            </div>
          </div>

          <div>
            <span className="font-bold text-studio-black block mb-0.5 uppercase text-[10px]">
              Company Name
            </span>
            <div className="text-stone-700 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-stone-400" />
              <span>{profile.company_name || 'Individual Account'}</span>
            </div>
          </div>

          <div>
            <span className="font-bold text-studio-black block mb-0.5 uppercase text-[10px]">
              Collected Lifetime Spending
            </span>
            <div className="text-base font-extrabold text-emerald-800">
              {formatCurrency(totalPaidSpending)}
            </div>
            <div className="text-[10px] text-stone-400">
              From {paidOrders.length} confirmed paid {paidOrders.length === 1 ? 'order' : 'orders'}
            </div>
          </div>
        </div>
      </div>

      {/* Two-Column Grid: Left (Orders History) vs Right (Saved Addresses & Designs) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Orders History (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-lg border border-studio-border p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-studio-border">
            <h2 className="text-sm font-bold text-studio-black uppercase flex items-center gap-2">
              <Package className="w-4 h-4 text-studio-orange" />
              <span>Customer Order History ({orders.length})</span>
            </h2>
          </div>

          {orders.length === 0 ? (
            <div className="py-8 text-center text-stone-400">
              This customer has not placed any orders yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left divide-y divide-stone-100">
                <thead className="bg-[#FAF8F5] text-stone-400 uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">Order Number</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Total</th>
                    <th className="py-2.5 px-3">Payment</th>
                    <th className="py-2.5 px-3">Stage</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-50">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-stone-50 transition-colors">
                      <td className="py-3 px-3 font-bold text-studio-black">
                        <Link
                          href={`/admin/orders/${ord.id}`}
                          className="hover:text-studio-orange hover:underline"
                        >
                          {ord.order_number}
                        </Link>
                      </td>
                      <td className="py-3 px-3 text-stone-500 whitespace-nowrap">
                        {formatDate(ord.created_at)}
                      </td>
                      <td className="py-3 px-3 font-bold text-studio-black">
                        {formatCurrency(Number(ord.total))}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            ord.payment_status === 'paid'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {ord.payment_status}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-stone-100 text-stone-700 border border-stone-200">
                          {ord.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <Link
                          href={`/admin/orders/${ord.id}`}
                          className="text-studio-orange hover:underline font-bold text-[11px]"
                        >
                          View Order
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Info: Saved Addresses & Canvas Assets (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Saved Addresses */}
          <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-studio-black pb-2 border-b border-studio-border uppercase flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-studio-orange" />
              <span>Saved Shipping Addresses ({addresses.length})</span>
            </h3>

            {addresses.length === 0 ? (
              <div className="p-3 text-stone-400 text-center bg-stone-50 rounded">
                No delivery addresses saved.
              </div>
            ) : (
              <div className="space-y-2.5">
                {addresses.map((addr) => (
                  <div key={addr.id} className="p-3 rounded bg-[#FAF8F5] border border-stone-200">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-studio-black uppercase text-[10px]">
                        {addr.is_default_shipping ? 'Default Shipping' : addr.is_default_billing ? 'Default Billing' : 'Address'}
                      </span>
                      {(addr.is_default_shipping || addr.is_default_billing) && (
                        <span className="px-1.5 py-0.2 rounded bg-studio-orange/10 text-studio-orange text-[9px] font-bold uppercase">
                          Default
                        </span>
                      )}
                    </div>
                    <div className="text-stone-600 text-[11px]">
                      <div>{addr.address_line1}</div>
                      {addr.address_line2 && <div>{addr.address_line2}</div>}
                      <div>
                        {addr.city}, {addr.state} {addr.postal_code}
                      </div>
                      <div className="text-stone-400 text-[10px]">{addr.country}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Saved Design Assets Metric */}
          <div className="bg-white rounded-lg border border-studio-border p-5 shadow-sm space-y-2">
            <h3 className="text-xs font-bold text-studio-black pb-2 border-b border-studio-border uppercase flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-studio-orange" />
              <span>Studio Visual Assets</span>
            </h3>
            <div className="text-stone-600 text-[11px]">
              Customer has <strong className="text-studio-black">{savedDesignsCount || 0}</strong> active design canvas drafts in Fabric.js editor storage.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
