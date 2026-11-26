import React from 'react';
import { Metadata } from 'next';
import { requireCustomer } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { AddressesManager } from '@/components/account/AddressesManager';

export const metadata: Metadata = {
  title: 'Delivery Addresses | Digital Heroes Web-to-Print',
  description: 'Manage your saved delivery destinations and billing addresses for fast commercial checkout.',
};

export const dynamic = 'force-dynamic';

export default async function AccountAddressesPage() {
  const session = await requireCustomer('/account/addresses');
  const supabase = await createClient();

  const { data: addresses } = await supabase
    .from('customer_addresses')
    .select('*')
    .eq('user_id', session.user.id)
    .order('is_default_shipping', { ascending: false })
    .order('created_at', { ascending: false });

  return <AddressesManager initialAddresses={addresses || []} />;
}
