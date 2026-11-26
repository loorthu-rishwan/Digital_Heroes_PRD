'use server';

import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth/server';
import { revalidatePath } from 'next/cache';

export interface UpdateProfileInput {
  fullName: string;
  phone: string;
  companyName: string;
}

export interface ProfileActionResult {
  success: boolean;
  error?: string;
  message?: string;
}

/**
 * Authoritatively updates customer profile in public.profiles.
 * Strictly prevents role modification or privilege escalation.
 */
export async function updateProfileAction(data: UpdateProfileInput): Promise<ProfileActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: 'You must be signed in to update your profile.' };
    }

    const fullName = data.fullName?.trim() || '';
    const phone = data.phone?.trim() || '';
    const companyName = data.companyName?.trim() || '';

    if (!fullName) {
      return { success: false, error: 'Full name cannot be empty.' };
    }

    const supabase = await createClient();

    // Whitelist update payload ONLY. Role is never permitted to be updated by customer.
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        phone: phone || null,
        company_name: companyName || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (updateError) {
      console.error('Profile update database error:', updateError);
      return { success: false, error: updateError.message || 'Database error updating profile.' };
    }

    // Also update Supabase auth metadata for consistency
    await supabase.auth.updateUser({
      data: {
        full_name: fullName,
        phone: phone || null,
        company_name: companyName || null,
      },
    });

    revalidatePath('/account');
    revalidatePath('/account/profile');

    return {
      success: true,
      message: 'Your account profile has been successfully updated.',
    };
  } catch (err: unknown) {
    console.error('Unhandled exception in updateProfileAction:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'An unexpected error occurred while saving profile.',
    };
  }
}
