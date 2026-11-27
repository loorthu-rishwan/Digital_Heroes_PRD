'use server';

import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { Database } from '@/types/database';
import {
  validateEmail,
  validatePassword,
  validateRegistrationData,
  validateLoginData,
} from '@/lib/validations/auth';
import { AuthActionResult } from '@/types/auth';

/**
 * Server Action: User Registration
 */
export async function signUpAction(formData: FormData): Promise<AuthActionResult> {
  const fullName = (formData.get('fullName') as string) || '';
  const email = (formData.get('email') as string) || '';
  const password = (formData.get('password') as string) || '';
  const confirmPassword = (formData.get('confirmPassword') as string) || '';
  const agreeTerms = formData.get('agreeTerms') === 'on' || formData.get('agreeTerms') === 'true';

  // 1. Server-side validation
  const validation = validateRegistrationData({
    fullName,
    email,
    password,
    confirmPassword,
    agreeTerms,
  });

  if (!validation.isValid) {
    return { success: false, error: validation.error };
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || supabaseUrl.includes('your-project-id') || supabaseUrl.includes('placeholder')) {
      return {
        success: false,
        error: 'Database not connected: NEXT_PUBLIC_SUPABASE_URL is missing or still using a placeholder in Vercel. Please add your real Supabase credentials in Vercel Environment Variables and redeploy.',
      };
    }

    const supabase = await createClient();

    // 2. Register user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    });

    if (authError) {
      // Map common Supabase Auth errors to user-friendly messages
      if (authError.message.toLowerCase().includes('already registered')) {
        return {
          success: false,
          error: 'An account with this email address already exists. Please sign in.',
        };
      }
      if (authError.message.toLowerCase().includes('fetch failed')) {
        return {
          success: false,
          error: 'Unable to reach your Supabase project (fetch failed). Please check your NEXT_PUBLIC_SUPABASE_URL in Vercel and ensure your Supabase project is active.',
        };
      }
      return { success: false, error: authError.message };
    }

    // 3. Ensure profile record exists in public.profiles (Safety fallback for DB trigger)
    if (authData.user) {
      const newProfile: Database['public']['Tables']['profiles']['Insert'] = {
        id: authData.user.id,
        email: authData.user.email || email.trim().toLowerCase(),
        full_name: fullName.trim(),
        role: 'customer', // Enforce customer role on registration
      };
      await supabase.from('profiles').insert(newProfile);
    }

    // Check if email confirmation is required by Supabase
    if (authData.session) {
      return {
        success: true,
        redirectTo: '/dashboard',
        message: 'Registration successful! Redirecting to your dashboard...',
      };
    } else {
      return {
        success: true,
        message:
          'Account created! Please check your email to verify your address before logging in.',
      };
    }
  } catch (err: unknown) {
    console.error('Sign up unexpected error:', err);
    return {
      success: false,
      error: 'Unable to connect to authentication server. Please check your network and try again.',
    };
  }
}

/**
 * Server Action: User Login
 */
export async function signInAction(formData: FormData): Promise<AuthActionResult> {
  const email = (formData.get('email') as string) || '';
  const password = (formData.get('password') as string) || '';
  const redirectTo = (formData.get('redirectTo') as string) || '';

  const validation = validateLoginData({ email, password });
  if (!validation.isValid) {
    return { success: false, error: validation.error };
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!supabaseUrl || supabaseUrl.includes('your-project-id') || supabaseUrl.includes('placeholder')) {
      return {
        success: false,
        error: 'Database not connected: NEXT_PUBLIC_SUPABASE_URL is missing or still using a placeholder in Vercel. Please add your real Supabase credentials in Vercel Environment Variables and redeploy.',
      };
    }

    const supabase = await createClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      if (error.message.toLowerCase().includes('invalid login credentials')) {
        return {
          success: false,
          error: 'Invalid email or password. Please verify your credentials and try again.',
        };
      }
      if (error.message.toLowerCase().includes('email not confirmed')) {
        return {
          success: false,
          error: 'Your email address has not been confirmed yet. Please check your inbox.',
        };
      }
      if (error.message.toLowerCase().includes('fetch failed')) {
        return {
          success: false,
          error: 'Unable to reach your Supabase project (fetch failed). Please check your NEXT_PUBLIC_SUPABASE_URL in Vercel.',
        };
      }
      return { success: false, error: error.message };
    }

    if (!data.user) {
      return { success: false, error: 'Authentication failed. Please try again.' };
    }

    // 4. Role check for appropriate dashboard routing
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    const role = profile?.role || 'customer';
    let destination = '/dashboard';

    if (role === 'admin') {
      destination = '/admin/dashboard';
    } else if (redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('/admin')) {
      destination = redirectTo;
    }

    return {
      success: true,
      redirectTo: destination,
    };
  } catch (err: unknown) {
    console.error('Sign in unexpected error:', err);
    return {
      success: false,
      error: 'Unable to connect to authentication service. Please try again shortly.',
    };
  }
}

/**
 * Server Action: User Sign Out
 */
export async function signOutAction(): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch (err) {
    console.error('Sign out error:', err);
  }
  redirect('/login');
}

/**
 * Server Action: Forgot Password / Request Reset
 */
export async function requestPasswordResetAction(
  formData: FormData
): Promise<AuthActionResult> {
  const email = (formData.get('email') as string) || '';

  const validation = validateEmail(email);
  if (!validation.isValid) {
    return { success: false, error: validation.error };
  }

  try {
    const supabase = await createClient();
    let siteUrl = 'http://localhost:3000';
    try {
      const headerList = await headers();
      const host = headerList.get('x-forwarded-host') || headerList.get('host');
      const proto = headerList.get('x-forwarded-proto') || 'https';
      if (host) {
        siteUrl = `${proto}://${host}`;
      }
    } catch {
      // outside request context fallback
    }
    if (siteUrl === 'http://localhost:3000') {
      if (process.env.NEXT_PUBLIC_SITE_URL && !process.env.NEXT_PUBLIC_SITE_URL.includes('localhost')) {
        siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
      } else if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
        siteUrl = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
      } else if (process.env.VERCEL_URL) {
        siteUrl = `https://${process.env.VERCEL_URL}`;
      }
    }
    const callbackUrl = `${siteUrl}/auth/callback?next=/reset-password`;

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      {
        redirectTo: callbackUrl,
      }
    );

    if (error) {
      return { success: false, error: error.message };
    }

    return {
      success: true,
      message:
        'If an account exists for this email address, a password reset link has been sent.',
    };
  } catch (err: unknown) {
    console.error('Password reset request error:', err);
    return {
      success: false,
      error: 'Failed to request password reset. Please try again later.',
    };
  }
}

/**
 * Server Action: Reset Password
 */
export async function updatePasswordAction(
  formData: FormData
): Promise<AuthActionResult> {
  const password = (formData.get('password') as string) || '';
  const confirmPassword = (formData.get('confirmPassword') as string) || '';

  const passwordCheck = validatePassword(password);
  if (!passwordCheck.isValid) {
    return { success: false, error: passwordCheck.error };
  }

  if (password !== confirmPassword) {
    return { success: false, error: 'Passwords do not match.' };
  }

  try {
    const supabase = await createClient();

    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return {
      success: true,
      message: 'Your password has been successfully updated. You can now sign in.',
      redirectTo: '/login?success=password_updated',
    };
  } catch (err: unknown) {
    console.error('Update password error:', err);
    return {
      success: false,
      error: 'Failed to update password. Your reset session may have expired.',
    };
  }
}
