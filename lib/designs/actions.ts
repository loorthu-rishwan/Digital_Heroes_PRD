'use server';

import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth/server';
import { revalidatePath } from 'next/cache';

export interface DeleteDesignResult {
  success: boolean;
  error?: string;
  isArchived?: boolean;
}

/**
 * Safely deletes a customer design. If the design is referenced in submitted
 * historical orders, it is archived rather than deleted to protect audit logs.
 */
export async function deleteDesignAction(designId: string): Promise<DeleteDesignResult> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: 'You must be signed in to manage designs.' };
    }

    if (!designId?.trim()) {
      return { success: false, error: 'Invalid design ID.' };
    }

    const supabase = await createClient();

    // 1. Fetch design and verify ownership
    const { data: design, error: fetchError } = await supabase
      .from('designs')
      .select('id, user_id, preview_url, status')
      .eq('id', designId)
      .maybeSingle();

    if (fetchError || !design) {
      return { success: false, error: 'Design not found.' };
    }

    if (design.user_id !== user.id) {
      return { success: false, error: 'Unauthorized: You do not own this design.' };
    }

    // 2. Check if design is referenced by any order_items
    const { count: orderRefCount } = await supabase
      .from('order_items')
      .select('id', { count: 'exact', head: true })
      .eq('design_id', designId);

    if (orderRefCount && orderRefCount > 0) {
      // Archive design instead of deleting to protect production order history
      const { error: archiveError } = await supabase
        .from('designs')
        .update({ status: 'archived', updated_at: new Date().toISOString() })
        .eq('id', designId);

      if (archiveError) {
        return { success: false, error: 'Failed to archive historical design.' };
      }

      revalidatePath('/account/designs');
      revalidatePath('/account');
      return {
        success: true,
        isArchived: true,
        error:
          'This design is associated with past submitted orders and has been safely archived instead of permanently deleted.',
      };
    }

    // 3. Not referenced in any orders: Safe to delete permanently
    const { error: deleteError } = await supabase
      .from('designs')
      .delete()
      .eq('id', designId);

    if (deleteError) {
      return { success: false, error: deleteError.message || 'Failed to delete design.' };
    }

    // Clean up preview file from storage if applicable
    if (design.preview_url && !design.preview_url.startsWith('data:')) {
      try {
        const path = `${user.id}/${designId}.png`;
        await supabase.storage.from('design-previews').remove([path]);
      } catch {
        // Storage cleanup non-critical
      }
    }

    revalidatePath('/account/designs');
    revalidatePath('/account');
    return { success: true };
  } catch (err) {
    console.error('deleteDesignAction error:', err);
    return { success: false, error: 'An unexpected error occurred while deleting design.' };
  }
}
