import React from 'react';
import { requireCustomer } from '@/lib/auth/server';
import { Container } from '@/components/ui/Container';
import { AccountNav } from '@/components/account/AccountNav';

export const dynamic = 'force-dynamic';

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireCustomer('/account');
  const userEmail = session.profile?.email || session.user.email || 'customer@digitalheroes.co.uk';
  const userName = session.profile?.full_name || 'Customer Account';

  return (
    <div className="py-8 sm:py-12 bg-[#F5F3ED] min-h-[calc(100vh-80px)]">
      <Container size="default">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <AccountNav userEmail={userEmail} userName={userName} />
          <main className="flex-1 w-full min-w-0">
            {children}
          </main>
        </div>
      </Container>
    </div>
  );
}
