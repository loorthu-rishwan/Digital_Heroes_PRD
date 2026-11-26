'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';

export interface CustomerActionResponse {
  success: boolean;
  message: string;
  error?: string;
}

/**
 * Toggles customer account active/deactivated state safely.
 * Strict safeguards: prevents admin from self-deactivating; never modifies account role.
 */
export async function toggleCustomerActiveStatusAction(
  customerId: string,
  targetActive: boolean,
  reason?: string
): Promise<CustomerActionResponse> {
  try {
    const session = await requireAdmin();
    if (!session || !session.isAdmin) {
      return { success: false, message: 'Unauthorized. Admin credentials required.', error: 'unauthorized' };
    }

    if (!customerId) {
      return { success: false, message: 'Missing customerId.', error: 'missing_customer_id' };
    }

    // Safety check: Cannot deactivate self
    if (customerId === session.user.id) {
      return {
        success: false,
        message: 'Security violation: You cannot deactivate your own administrative account.',
        error: 'self_deactivation_blocked',
      };
    }

    const admin = createAdminClient();

    const nowIso = new Date().toISOString();

    const { error: updateError } = await admin
      .from('profiles')
      .update({
        is_active: targetActive,
        deactivated_at: targetActive ? null : nowIso,
        deactivated_reason: targetActive ? null : (reason?.trim() || 'Deactivated by administrator'),
        updated_at: nowIso,
      })
      .eq('id', customerId);

    if (updateError) {
      console.error('Error updating customer active status:', updateError);
      return { success: false, message: `Database update failed: ${updateError.message}`, error: updateError.message };
    }

    revalidatePath('/admin/customers');
    revalidatePath(`/admin/customers/${customerId}`);

    return {
      success: true,
      message: targetActive
        ? 'Customer account successfully reinstated and marked active.'
        : 'Customer account successfully suspended/deactivated.',
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('Unhandled error in toggleCustomerActiveStatusAction:', err);
    return { success: false, message: `System error: ${errorMsg}`, error: errorMsg };
  }
}
