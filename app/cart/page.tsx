import React from 'react';
import { Metadata } from 'next';
import { Container } from '@/components/ui/Container';
import { CartView } from '@/components/cart/CartView';

export const metadata: Metadata = {
  title: 'Shopping Cart | Digital Heroes Web-to-Print',
  description: 'Review your configured custom print items, artwork files, volume discounts, and calculate net totals with 20% UK VAT before proceeding to checkout.',
};

export default function CartPage() {
  return (
    <main className="min-h-screen py-10 sm:py-14 bg-[#F5F3ED]">
      <Container size="default">
        <CartView />
      </Container>
    </main>
  );
}
