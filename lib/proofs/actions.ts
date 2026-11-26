'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin, requireCustomer } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { validateProofFileBytes } from './server';
import { ProofActionResponse } from '@/types/proofs';

/**
 * Server action for studio administrators to upload an artwork proof version.
 * Handles file validation, storage upload, version incrementing, and event logging.
 */
export async function createProofVersionAction(formData: FormData): Promise<ProofActionResponse> {
  try {
    const session = await requireAdmin();
    if (!session || !session.isAdmin) {
      return { success: false, message: 'Unauthorized. Admin credentials required.', error: 'unauthorized' };
    }

    const orderId = formData.get('orderId') as string;
    const orderItemId = formData.get('orderItemId') as string;
    const adminInstructions = (formData.get('adminInstructions') as string) || '';
    const internalNotes = (formData.get('internalNotes') as string) || '';
    const file = formData.get('proofFile') as File | null;

    if (!orderId || !orderItemId) {
      return { success: false, message: 'Missing orderId or orderItemId', error: 'invalid_parameters' };
    }

    if (!file || file.size === 0) {
      return { success: false, message: 'Please select a valid proof file to upload.', error: 'missing_file' };
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Strict server-side content verification (magic bytes)
    const validation = validateProofFileBytes(buffer);
    if (!validation.valid || !validation.extension) {
      return {
        success: false,
        message: validation.error || 'Invalid file format. Upload PDF, PNG, or JPEG.',
        error: 'invalid_file_format',
      };
    }

    const admin = createAdminClient();

    // 1. Fetch current max version number for this order item
    const { data: existingVersions, error: versionFetchError } = await admin
      .from('proofs')
      .select('version_number, version')
      .eq('order_item_id', orderItemId)
      .order('version_number', { ascending: false });

    if (versionFetchError) {
      console.error('Error fetching existing proof versions:', versionFetchError);
    }

    let nextVersion = 1;
    if (existingVersions && existingVersions.length > 0) {
      const highest = Math.max(
        ...existingVersions.map((v) => Number(v.version_number || v.version || 0))
      );
      nextVersion = highest + 1;
    }

    // 2. Upload file to Supabase private 'proofs' storage bucket
    const cleanFileName = `v${nextVersion}_${Date.now()}.${validation.extension}`;
    const storagePath = `${orderId}/${orderItemId}/${cleanFileName}`;

    const { error: uploadError } = await admin.storage
      .from('proofs')
      .upload(storagePath, buffer, {
        contentType: validation.mimeType,
        upsert: true,
      });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      return {
        success: false,
        message: `Failed to upload file to storage: ${uploadError.message}`,
        error: uploadError.message,
      };
    }

    // 3. Invalidate/supersede all previous active proofs for this item
    await admin
      .from('proofs')
      .update({
        status: 'superseded',
        updated_at: new Date().toISOString(),
      })
      .eq('order_item_id', orderItemId)
      .in('status', ['pending', 'pending_review', 'approved', 'changes_requested', 'revision_requested']);

    // 4. Insert the new version record
    const { data: newProof, error: insertError } = await admin
      .from('proofs')
      .insert({
        order_id: orderId,
        order_item_id: orderItemId,
        version: nextVersion,
        version_number: nextVersion,
        file_path: storagePath,
        proof_file_url: storagePath,
        preview_path: validation.mimeType?.startsWith('image/') ? storagePath : null,
        status: 'pending_review',
        admin_instructions: adminInstructions.trim() || null,
        internal_notes: internalNotes.trim() || null,
        created_by: session.user.id,
        metadata: {
          original_name: file.name,
          size_bytes: file.size,
          mime_type: validation.mimeType,
          uploaded_at: new Date().toISOString(),
        },
      })
      .select('id, version_number')
      .single();

    if (insertError || !newProof) {
      console.error('Database insert error for proof:', insertError);
      return {
        success: false,
        message: `Failed to register proof record: ${insertError?.message}`,
        error: insertError?.message,
      };
    }

    // 5. Append audit event to order_events
    await admin.from('order_events').insert({
      order_id: orderId,
      previous_status: 'order',
      new_status: 'proof',
      message: `Artwork proof Version ${nextVersion} uploaded by prepress studio (${file.name}). Awaiting customer review.`,
      created_by: session.user.id,
    });

    // 6. Update order status to 'proof' if it is currently 'order' or 'artwork'
    const { data: orderData } = await admin.from('orders').select('status, order_number').eq('id', orderId).single();
    if (orderData && (orderData.status === 'order' || orderData.status === 'artwork')) {
      await admin.from('orders').update({ status: 'proof', updated_at: new Date().toISOString() }).eq('id', orderId);
    }

    // Revalidate affected routes
    revalidatePath(`/admin/orders/${orderId}/proofs`);
    if (orderData?.order_number) {
      revalidatePath(`/account/orders/${orderData.order_number}`);
      revalidatePath(`/account/orders/${orderData.order_number}/proofs`);
    }

    return {
      success: true,
      message: `Artwork Proof Version ${nextVersion} successfully published for customer review.`,
      proofId: newProof.id,
      versionNumber: nextVersion,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('Unhandled error in createProofVersionAction:', err);
    return { success: false, message: `System error: ${errorMsg}`, error: errorMsg };
  }
}

/**
 * Server action for customers to approve an active artwork proof.
 */
export async function approveProofAction(proofId: string, orderNumber: string): Promise<ProofActionResponse> {
  try {
    const session = await requireCustomer();
    if (!session?.user) {
      return { success: false, message: 'Authentication required to approve proofs.', error: 'unauthenticated' };
    }

    const admin = createAdminClient();

    // 1. Fetch the proof and order details
    const { data: proof, error: proofError } = await admin
      .from('proofs')
      .select('*')
      .eq('id', proofId)
      .single();

    if (proofError || !proof) {
      return { success: false, message: 'Proof record not found.', error: 'not_found' };
    }

    const { data: order, error: orderError } = await admin
      .from('orders')
      .select('id, user_id, order_number, status')
      .eq('id', proof.order_id)
      .single();

    if (orderError || !order) {
      return { success: false, message: 'Associated order not found.', error: 'order_not_found' };
    }

    // Security check: Must belong to authenticated customer (or admin)
    if (order.user_id !== session.user.id && !session.isAdmin) {
      return { success: false, message: 'Unauthorized. You do not own this order.', error: 'forbidden' };
    }

    // Cannot approve an already superseded proof
    if (proof.status === 'superseded') {
      return {
        success: false,
        message: 'This proof version has been superseded by a newer revision. Please review the latest version.',
        error: 'proof_superseded',
      };
    }

    // Ensure it is indeed the latest version for this item
    const { data: latestProof } = await admin
      .from('proofs')
      .select('id, version_number')
      .eq('order_item_id', proof.order_item_id)
      .order('version_number', { ascending: false })
      .limit(1)
      .single();

    if (latestProof && latestProof.id !== proof.id) {
      return {
        success: false,
        message: 'You can only approve the newest proof revision (Version ' + latestProof.version_number + ').',
        error: 'outdated_version',
      };
    }

    const nowIso = new Date().toISOString();

    // 2. Mark proof as approved
    const { error: updateError } = await admin
      .from('proofs')
      .update({
        status: 'approved',
        approved_at: nowIso,
        approved_by: session.user.id,
        updated_at: nowIso,
      })
      .eq('id', proofId);

    if (updateError) {
      console.error('Error approving proof:', updateError);
      return { success: false, message: 'Failed to record approval in database.', error: updateError.message };
    }

    // 3. Record order audit event
    await admin.from('order_events').insert({
      order_id: order.id,
      previous_status: 'proof',
      new_status: 'approved',
      message: `Customer approved artwork proof Version ${proof.version_number} for production.`,
      created_by: session.user.id,
    });

    // 4. Check if all items in this order are now approved
    const { data: orderItems } = await admin
      .from('order_items')
      .select('id')
      .eq('order_id', order.id);

    if (orderItems && orderItems.length > 0) {
      let allItemsApproved = true;
      for (const item of orderItems) {
        const { data: itemLatest } = await admin
          .from('proofs')
          .select('status')
          .eq('order_item_id', item.id)
          .order('version_number', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!itemLatest || itemLatest.status !== 'approved') {
          allItemsApproved = false;
          break;
        }
      }

      if (allItemsApproved && order.status === 'proof') {
        // All items approved! Advance order status to 'approved'
        await admin.from('orders').update({
          status: 'approved',
          updated_at: nowIso,
        }).eq('id', order.id);
      }
    }

    // Revalidate paths
    revalidatePath(`/account/orders/${orderNumber}`);
    revalidatePath(`/account/orders/${orderNumber}/proofs`);
    revalidatePath(`/admin/orders/${order.id}/proofs`);

    return {
      success: true,
      message: `Artwork proof Version ${proof.version_number} approved successfully. Thank you!`,
      proofId,
      versionNumber: proof.version_number,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('Unhandled error in approveProofAction:', err);
    return { success: false, message: `System error: ${errorMsg}`, error: errorMsg };
  }
}

/**
 * Server action for customers to request changes on an artwork proof.
 */
export async function requestProofChangesAction(
  proofId: string,
  orderNumber: string,
  feedback: string
): Promise<ProofActionResponse> {
  try {
    const session = await requireCustomer();
    if (!session?.user) {
      return { success: false, message: 'Authentication required.', error: 'unauthenticated' };
    }

    const trimmedFeedback = (feedback || '').trim();
    if (trimmedFeedback.length < 5) {
      return {
        success: false,
        message: 'Please provide descriptive feedback (at least 5 characters) explaining what adjustments are required.',
        error: 'feedback_too_short',
      };
    }

    const admin = createAdminClient();

    // 1. Fetch the proof and order
    const { data: proof, error: proofError } = await admin
      .from('proofs')
      .select('*')
      .eq('id', proofId)
      .single();

    if (proofError || !proof) {
      return { success: false, message: 'Proof record not found.', error: 'not_found' };
    }

    const { data: order, error: orderError } = await admin
      .from('orders')
      .select('id, user_id, order_number, status')
      .eq('id', proof.order_id)
      .single();

    if (orderError || !order) {
      return { success: false, message: 'Order not found.', error: 'order_not_found' };
    }

    if (order.user_id !== session.user.id && !session.isAdmin) {
      return { success: false, message: 'Unauthorized. You do not own this order.', error: 'forbidden' };
    }

    const nowIso = new Date().toISOString();

    // 2. Update proof status to 'changes_requested' and store customer feedback
    const { error: updateError } = await admin
      .from('proofs')
      .update({
        status: 'changes_requested',
        customer_feedback: trimmedFeedback,
        rejection_reason: trimmedFeedback,
        updated_at: nowIso,
      })
      .eq('id', proofId);

    if (updateError) {
      console.error('Error updating proof with requested changes:', updateError);
      return { success: false, message: 'Failed to record changes in database.', error: updateError.message };
    }

    // 3. Log event in order_events
    await admin.from('order_events').insert({
      order_id: order.id,
      previous_status: 'proof',
      new_status: 'changes_requested',
      message: `Customer requested changes on Proof v${proof.version_number}: "${trimmedFeedback}"`,
      created_by: session.user.id,
    });

    // 4. Flag order status to 'artwork' or 'proof' for prepress attention
    await admin.from('orders').update({
      status: 'artwork',
      updated_at: nowIso,
    }).eq('id', order.id);

    // Revalidate paths
    revalidatePath(`/account/orders/${orderNumber}`);
    revalidatePath(`/account/orders/${orderNumber}/proofs`);
    revalidatePath(`/admin/orders/${order.id}/proofs`);

    return {
      success: true,
      message: 'Correction request submitted. Our studio prepress team will revise your artwork proof accordingly.',
      proofId,
      versionNumber: proof.version_number,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('Unhandled error in requestProofChangesAction:', err);
    return { success: false, message: `System error: ${errorMsg}`, error: errorMsg };
  }
}
