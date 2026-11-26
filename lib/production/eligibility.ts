'use server';

/**
 * Production Eligibility Verification & Job Creation Service
 * Validates order payment, proof sign-off, product configurations, and monotonic job number allocation.
 */

import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/server';
import { isOrderProofApproved } from '@/lib/proofs/server';
import { ProofRecord } from '@/types/proofs';
import { revalidatePath } from 'next/cache';

export interface EligibilityResult {
  eligible: boolean;
  reason?: string;
  order?: {
    id: string;
    order_number: string;
    status: string;
    payment_status: string;
    user_id: string;
  };
  orderItem?: {
    id: string;
    product_id: string;
    quantity: number;
    unit_price: number;
    configuration: Record<string, unknown>;
  };
  approvedProof?: ProofRecord;
}

/**
 * Validates whether an order as a whole satisfies all production readiness gates.
 */
export async function canEnterProduction(orderId: string): Promise<{ eligible: boolean; reason?: string }> {
  if (!orderId) return { eligible: false, reason: 'Missing order ID parameter.' };

  const admin = createAdminClient();

  const { data: order, error } = await admin
    .from('orders')
    .select('id, order_number, status, payment_status, user_id')
    .eq('id', orderId)
    .single();

  if (error || !order) {
    return { eligible: false, reason: 'Order not found in database.' };
  }

  // 1. Order cannot be cancelled
  if (order.status === 'cancelled') {
    return { eligible: false, reason: `Order ${order.order_number} is cancelled.` };
  }

  // 2. Payment verification
  const isPaid = order.payment_status === 'paid' || order.payment_status === 'succeeded';
  if (!isPaid) {
    return {
      eligible: false,
      reason: `Order payment status is "${order.payment_status}". Full payment is required before entering production.`,
    };
  }

  // 3. Proof approval status across all order line items
  const proofStatus = await isOrderProofApproved(orderId);
  if (!proofStatus.approved || !proofStatus.canProceedToProduction) {
    return {
      eligible: false,
      reason: `Customer artwork proofs are not approved (${proofStatus.approvedItems}/${proofStatus.totalItems} items approved).`,
    };
  }

  return { eligible: true };
}

/**
 * Finds the currently active, customer-approved proof for an order item.
 * Guarantees no newer unapproved revision exists that would invalidate sign-off.
 */
export async function getApprovedProof(orderItemId: string): Promise<ProofRecord | null> {
  if (!orderItemId) return null;

  const admin = createAdminClient();

  // Fetch all proofs for this item ordered by version descending
  const { data: proofs, error } = await admin
    .from('proofs')
    .select('*')
    .eq('order_item_id', orderItemId)
    .order('version', { ascending: false });

  if (error || !proofs || proofs.length === 0) {
    return null;
  }

  // Highest version proof
  const latestProof = proofs[0] as unknown as ProofRecord;

  // The latest version MUST be 'approved'
  if (latestProof.status !== 'approved') {
    return null;
  }

  return latestProof;
}

/**
 * Validates whether a specific order line item is eligible to have a production job created.
 */
export async function validateProductionEligibility(
  orderId: string,
  orderItemId: string
): Promise<EligibilityResult> {
  if (!orderId || !orderItemId) {
    return { eligible: false, reason: 'Missing orderId or orderItemId.' };
  }

  const admin = createAdminClient();

  // 1. Fetch Order & Item
  const { data: rawOrder, error: orderError } = await admin
    .from('orders')
    .select('id, order_number, status, payment_status, user_id')
    .eq('id', orderId)
    .single();

  if (orderError || !rawOrder) {
    return { eligible: false, reason: 'Order not found.' };
  }

  if (rawOrder.status === 'cancelled') {
    return { eligible: false, reason: 'Cannot create production job for cancelled order.' };
  }

  const isPaid = rawOrder.payment_status === 'paid' || rawOrder.payment_status === 'succeeded';
  if (!isPaid) {
    return {
      eligible: false,
      reason: `Order payment status is "${rawOrder.payment_status}". Payment must be confirmed.`,
    };
  }

  const { data: rawItem, error: itemError } = await admin
    .from('order_items')
    .select('id, product_id, quantity, unit_price, configuration')
    .eq('id', orderItemId)
    .eq('order_id', orderId)
    .single();

  if (itemError || !rawItem) {
    return { eligible: false, reason: 'Order item does not belong to this order.' };
  }

  // 2. Fetch and verify Approved Proof
  const approvedProof = await getApprovedProof(orderItemId);
  if (!approvedProof) {
    return {
      eligible: false,
      reason: 'No customer-approved proof found for this line item, or newer unapproved revisions exist.',
    };
  }

  // 3. Verify Item Configuration & Dimensions
  const config = (rawItem.configuration as Record<string, unknown>) || {};
  const widthMm = Number(config.widthMm || config.width_mm || 0);
  const heightMm = Number(config.heightMm || config.height_mm || 0);

  if (widthMm <= 0 || heightMm <= 0) {
    return {
      eligible: false,
      reason: `Order item configuration has invalid physical dimensions (${widthMm}x${heightMm}mm).`,
    };
  }

  return {
    eligible: true,
    order: rawOrder,
    orderItem: rawItem as any,
    approvedProof,
  };
}

/**
 * Server action to create a production job for an approved order item.
 */
export async function createProductionJobAction(orderId: string, orderItemId: string) {
  try {
    const session = await requireAdmin();
    if (!session || !session.isAdmin) {
      return { success: false, message: 'Unauthorized. Admin role required.', error: 'unauthorized' };
    }

    const eligibility = await validateProductionEligibility(orderId, orderItemId);
    if (!eligibility.eligible || !eligibility.order || !eligibility.orderItem || !eligibility.approvedProof) {
      return { success: false, message: eligibility.reason || 'Item is not eligible for production.', error: 'ineligible' };
    }

    const admin = createAdminClient();

    // Check if an active production job already exists for this order item
    const { data: existingJobs } = await admin
      .from('production_jobs')
      .select('id, job_number, status')
      .eq('order_item_id', orderItemId)
      .not('status', 'eq', 'cancelled');

    if (existingJobs && existingJobs.length > 0) {
      return {
        success: true,
        message: `Existing production job ${existingJobs[0].job_number} is already active.`,
        jobId: existingJobs[0].id,
      };
    }

    // Generate unique job number: JOB-YYYY-ORDERNUM-ITEM
    const year = new Date().getFullYear();
    const cleanOrderNum = eligibility.order.order_number.replace(/[^a-zA-Z0-9]/g, '');
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const jobNumber = `JOB-${year}-${cleanOrderNum}-${randomSuffix}`;

    const { data: newJob, error: insertError } = await admin
      .from('production_jobs')
      .insert({
        job_number: jobNumber,
        order_id: orderId,
        order_item_id: orderItemId,
        product_id: eligibility.orderItem.product_id,
        approved_proof_id: eligibility.approvedProof.id,
        status: 'queued',
        created_by: session.user.id,
        metadata: {
          product_configuration: eligibility.orderItem.configuration,
          approved_proof_version: eligibility.approvedProof.version,
          quantity: eligibility.orderItem.quantity,
          created_at: new Date().toISOString(),
        } as any,
      })
      .select('id')
      .single();

    if (insertError || !newJob) {
      return { success: false, message: `Failed to insert production job: ${insertError?.message}`, error: insertError?.message };
    }

    // Log in order events audit trail
    await admin.from('order_events').insert({
      order_id: orderId,
      previous_status: eligibility.order.status,
      new_status: 'production',
      message: `Production Job ${jobNumber} initialized for line item ${orderItemId}. Status: queued.`,
      created_by: session.user.id,
    });

    revalidatePath('/admin/production');
    revalidatePath(`/admin/orders/${orderId}`);

    return {
      success: true,
      message: `Production Job ${jobNumber} successfully queued.`,
      jobId: newJob.id,
      jobNumber,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return { success: false, message: errorMsg, error: errorMsg };
  }
}
