import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { Database, UserRole } from '@/types/database';
import { Profile, CurrentUserSession } from '@/types/auth';

/**
 * Retrieves the currently authenticated Supabase user on the server.
 * Returns null if not authenticated or if Supabase is unconfigured.
 */
export async function getCurrentUser() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    return user;
  } catch (err) {
    console.error('Error getting current user:', err);
    return null;
  }
}

/**
 * Retrieves the user's public.profiles record from PostgreSQL.
 * If the profile does not exist yet (e.g. DB trigger delayed), lazily inserts a customer record.
 */
export async function getCurrentProfile(): Promise<Profile | null> {
  try {
    const user = await getCurrentUser();
    if (!user) return null;

    const admin = createAdminClient();
    const { data: profile, error } = await admin
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (!error && profile) {
      return profile;
    }

    // Lazy fallback: if profile missing, create default customer profile
    const fallbackProfile: Database['public']['Tables']['profiles']['Insert'] = {
      id: user.id,
      email: user.email || '',
      full_name: (user.user_metadata?.full_name as string) || '',
      role: 'customer',
    };

    const { data: newProfile, error: insertError } = await admin
      .from('profiles')
      .insert(fallbackProfile)
      .select('*')
      .single();

    if (!insertError && newProfile) {
      return newProfile;
    }

    return null;
  } catch (err) {
    console.error('Error fetching current profile:', err);
    return null;
  }
}

/**
 * Retrieves full session state including user and role.
 */
export async function getSessionState(): Promise<CurrentUserSession | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const profile = await getCurrentProfile();
  const role: UserRole = profile?.role || 'customer';

  return {
    user,
    profile,
    role,
    isAdmin: role === 'admin',
    isCustomer: role === 'customer',
  };
}

/**
 * Route protection: requires any authenticated user.
 * Redirects unauthenticated requests to /login.
 */
export async function requireAuth(redirectTo?: string) {
  const session = await getSessionState();
  if (!session) {
    const target = redirectTo ? `/login?redirectTo=${encodeURIComponent(redirectTo)}` : '/login';
    redirect(target);
  }
  return session;
}

/**
 * Route protection: requires an administrator.
 * Unauthenticated users -> /login.
 * Authenticated non-admins -> /dashboard?error=unauthorized.
 */
export async function requireAdmin(redirectTo?: string) {
  const session = await getSessionState();
  if (!session) {
    const target = redirectTo ? `/login?redirectTo=${encodeURIComponent(redirectTo)}` : '/login';
    redirect(target);
  }

  if (!session.isAdmin) {
    redirect('/dashboard?error=admin_access_required');
  }

  return session;
}

/**
 * Route protection: requires a customer or admin.
 */
export async function requireCustomer(redirectTo?: string) {
  return requireAuth(redirectTo);
}
