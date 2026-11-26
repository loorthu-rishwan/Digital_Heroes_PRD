import React from 'react';
import { requireAdmin } from '@/lib/auth/server';
import { AdminNav } from '@/components/admin/AdminNav';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Enforce server-side Admin authentication across ALL /admin/* sub-routes
  const session = await requireAdmin('/admin');

  const adminEmail = session.profile?.email || session.user.email || 'admin@digitalheroes.co.in';
  const adminName = session.profile?.full_name || 'Studio Administrator';

  return (
    <div className="min-h-screen bg-[#F5F3ED] flex flex-col lg:flex-row">
      {/* Sidebar Navigation */}
      <AdminNav adminEmail={adminEmail} adminName={adminName} />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
