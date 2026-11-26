import { redirect } from 'next/navigation';

interface OrderRedirectProps {
  params: Promise<{ orderNumber: string }>;
}

/**
 * Route alias: /orders/[orderNumber] -> /account/orders/[orderNumber]
 */
export default async function OrderRedirect({ params }: OrderRedirectProps) {
  const { orderNumber } = await params;
  redirect(`/account/orders/${orderNumber}`);
}
