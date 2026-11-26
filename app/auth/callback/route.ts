import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * Supabase Auth Callback Handler
 * Exchanges auth code for an active user session during email confirmation and password reset.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') || '/dashboard';

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);

      if (!error) {
        // Forward user to their destination (e.g. /reset-password or /dashboard)
        const forwardedHost = request.headers.get('x-forwarded-host');
        const isLocalEnv = process.env.NODE_ENV === 'development';

        if (isLocalEnv) {
          return NextResponse.redirect(`${origin}${next}`);
        } else if (forwardedHost) {
          return NextResponse.redirect(`https://${forwardedHost}${next}`);
        } else {
          return NextResponse.redirect(`${origin}${next}`);
        }
      }
      console.error('Error exchanging code for session:', error.message);
    } catch (err) {
      console.error('Auth callback exception:', err);
    }
  }

  // Return the user to an error page or login with error query
  return NextResponse.redirect(`${origin}/login?error=auth_verification_failed`);
}
