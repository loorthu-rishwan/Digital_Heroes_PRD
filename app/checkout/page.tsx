import React from 'react';
import { Metadata } from 'next';
import { Container } from '@/components/ui/Container';
import { requireCustomer } from '@/lib/auth/server';
import { getCheckoutDefaultsAction } from '@/lib/checkout/actions';
import { CheckoutForm } from '@/components/checkout/CheckoutForm';

export const metadata: Metadata = {
  title: 'Secure Checkout | Digital Heroes Web-to-Print',
  description: 'Provide customer delivery details and submit your commercial print order into the Digital Heroes production queue.',
};

export default async function CheckoutPage() {
  // Enforce customer authentication for checkout; redirects unauthenticated visitors to /login
  await requireCustomer('/checkout');

  // Pre-fill user data
  const defaults = await getCheckoutDefaultsAction();

  return (
    <main className="min-h-screen py-10 sm:py-14 bg-[#F5F3ED]">
      <Container size="default">
        <CheckoutForm defaultCustomer={defaults.customer} />
      </Container>
    </main>
  );
}
