import { redirect } from 'next/navigation';

/**
 * Route alias: /dashboard -> /account
 */
export default function DashboardRedirect() {
  redirect('/account');
}
