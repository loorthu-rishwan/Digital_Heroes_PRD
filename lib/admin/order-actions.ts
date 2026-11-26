'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isOrderProofApproved } from '@/lib/proofs/server';
import { OrderStatus } from '@/types/database';

export interface OrderStatusUpdateResult {
  success: boolean;
  message: string;
  error?: string;
}

// Strictly defined allowed transitions
export const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  quote: ['order', 'cancelled'],
  order: ['artwork', 'proof', 'cancelled'],
  artwork: ['proof', 'cancelled'],
  proof: ['approved', 'artwork', 'cancelled'],
  approved: ['production', 'cancelled'],
  production: ['completed', 'cancelled'],
  completed: [], // Terminal state
  cancelled: [], // Terminal state
};

/**
 * Validates and executes an administrative order status change.
 * Enforces production gate checks, audit event creation, and financial immutability.
 */
export async function updateOrderStatusAction(
  orderId: string,
  newStatus: OrderStatus,
  notes?: string
): Promise<OrderStatusUpdateResult> {
  try {
    const session = await requireAdmin();
    if (!session || !session.isAdmin) {
      return { success: false, message: 'Unauthorized. Admin credentials required.', error: 'unauthorized' };
    }

    if (!orderId || !newStatus) {
      return { success: false, message: 'Missing orderId or target status.', error: 'missing_parameters' };
    }

    const admin = createAdminClient();

    // 1. Fetch current order state
    const { data: rawOrder, error: fetchError } = await admin
      .from('orders')
      .select('id, order_number, status, payment_status')
      .eq('id', orderId)
      .single();

    if (fetchError || !rawOrder) {
      return { success: false, message: 'Order record not found.', error: 'not_found' };
    }

    const currentStatus = rawOrder.status as OrderStatus;

    if (currentStatus === newStatus) {
      return { success: false, message: `Order is already in status "${newStatus}".`, error: 'no_change' };
    }

    // 2. Validate allowed status transition
    const allowedTargets = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
    if (!allowedTargets.includes(newStatus)) {
      return {
        success: false,
        message: `Invalid state transition: Cannot change status directly from "${currentStatus}" to "${newStatus}".`,
        error: 'invalid_transition',
      };
    }

    // 3. Strict Production Gate Check when transitioning to 'production'
    if (newStatus === 'production') {
      const gateStatus = await isOrderProofApproved(orderId);

      if (!gateStatus.approved) {
        return {
          success: false,
          message: `Cannot advance to production: Only ${gateStatus.approvedItems}/${gateStatus.totalItems} items have customer-approved proofs.`,
          error: 'proofs_not_approved',
        };
      }

      if (gateStatus.unpaid) {
        return {
          success: false,
          message: 'Cannot advance to production: Order payment is unconfirmed/pending. Orders must be paid prior to press floor release.',
          error: 'payment_unconfirmed',
        };
      }
    }

    const nowIso = new Date().toISOString();

    // 4. Update the order status
    const { error: updateError } = await admin
      .from('orders')
      .update({
        status: newStatus,
        updated_at: nowIso,
      })
      .eq('id', orderId);

    if (updateError) {
      console.error('Failed to update order status:', updateError);
      return { success: false, message: `Database update failed: ${updateError.message}`, error: updateError.message };
    }

    // 5. Append audit event to order_events
    const eventMessage = notes?.trim()
      ? `Admin changed status from "${currentStatus}" to "${newStatus}": ${notes.trim()}`
      : `Admin changed status from "${currentStatus}" to "${newStatus}".`;

    await admin.from('order_events').insert({
      order_id: orderId,
      previous_status: currentStatus,
      new_status: newStatus,
      message: eventMessage,
      created_by: session.user.id,
      created_at: nowIso,
    });

    // Revalidate affected routes
    revalidatePath('/admin');
    revalidatePath('/admin/orders');
    revalidatePath(`/admin/orders/${orderId}`);
    revalidatePath(`/admin/orders/${orderId}/proofs`);
    if (rawOrder.order_number) {
      revalidatePath(`/account/orders/${rawOrder.order_number}`);
      revalidatePath(`/account/orders/${rawOrder.order_number}/proofs`);
    }

    return {
      success: true,
      message: `Order status successfully updated to "${newStatus}".`,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('Error in updateOrderStatusAction:', err);
    return { success: false, message: `System error: ${errorMsg}`, error: errorMsg };
  }
}
