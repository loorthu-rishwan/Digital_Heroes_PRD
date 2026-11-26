import React from 'react';
import { Metadata } from 'next';
import { requireCustomer } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { ProfileForm } from '@/components/account/ProfileForm';

export const metadata: Metadata = {
  title: 'My Profile | Digital Heroes Web-to-Print',
  description: 'View and update your personal contact information, company name, and commercial account details.',
};

export const dynamic = 'force-dynamic';

export default async function AccountProfilePage() {
  const session = await requireCustomer('/account/profile');
  const supabase = await createClient();

  // Fresh profile fetch
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .single();

  const fullName = profile?.full_name || (session.user.user_metadata?.full_name as string) || '';
  const phone = profile?.phone || (session.user.user_metadata?.phone as string) || '';
  const companyName = profile?.company_name || (session.user.user_metadata?.company_name as string) || '';
  const email = profile?.email || session.user.email || '';
  const role = profile?.role || 'customer';

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-[10px] text-studio-orange font-bold uppercase tracking-wider block mb-1">
          [ ACCOUNT SETTINGS // PERSONAL IDENTITY ]
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black">
          My Account Profile
        </h1>
        <p className="font-mono text-xs text-stone-500 mt-1">
          Update your contact details, commercial organization name, and billing contact information.
        </p>
      </div>

      <ProfileForm
        initialFullName={fullName}
        initialPhone={phone}
        initialCompanyName={companyName}
        email={email}
        role={role}
      />
    </div>
  );
}
