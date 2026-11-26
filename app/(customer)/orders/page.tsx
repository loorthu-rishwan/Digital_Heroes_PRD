import { redirect } from 'next/navigation';

/**
 * Route alias: /orders -> /account/orders
 */
export default function OrdersRedirect() {
  redirect('/account/orders');
}
