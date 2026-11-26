import { redirect } from 'next/navigation';

/**
 * Route alias: /profile -> /account/profile
 */
export default function ProfileRedirect() {
  redirect('/account/profile');
}
