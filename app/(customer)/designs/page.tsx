import { redirect } from 'next/navigation';

/**
 * Route alias: /designs -> /account/designs
 */
export default function DesignsRedirect() {
  redirect('/account/designs');
}
