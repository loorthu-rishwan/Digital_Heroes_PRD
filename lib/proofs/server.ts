import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ProofRecord, CustomerProofView, AdminProofView } from '@/types/proofs';
import { ProofStatus } from '@/types/database';

export const ALLOWED_PROOF_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

export const MAX_PROOF_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export interface FileValidationResult {
  valid: boolean;
  mimeType?: string;
  extension?: string;
  error?: string;
}

/**
 * Validates file buffer magic bytes server-side.
 * Never trusts client-reported MIME types or extensions alone.
 */
export function validateProofFileBytes(buffer: Buffer): FileValidationResult {
  if (!buffer || buffer.length === 0) {
    return { valid: false, error: 'File is empty' };
  }

  if (buffer.length > MAX_PROOF_FILE_SIZE_BYTES) {
    return { valid: false, error: `File size exceeds the 20MB limit (size: ${(buffer.length / (1024 * 1024)).toFixed(1)}MB)` };
  }

  // 1. PDF Magic Bytes: %PDF- (0x25 0x50 0x44 0x46)
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return { valid: true, mimeType: 'application/pdf', extension: 'pdf' };
  }

  // 2. PNG Magic Bytes: \x89PNG\r\n\x1a\n (0x89 0x50 0x4E 0x47)
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4E &&
    buffer[3] === 0x47
  ) {
    return { valid: true, mimeType: 'image/png', extension: 'png' };
  }

  // 3. JPEG Magic Bytes: 0xFF 0xD8 0xFF
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { valid: true, mimeType: 'image/jpeg', extension: 'jpg' };
  }

  // 4. WebP Magic Bytes: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { valid: true, mimeType: 'image/webp', extension: 'webp' };
  }

  return {
    valid: false,
    error: 'Unsupported file format. Only true PDF, PNG, JPEG, or WEBP files are accepted for artwork proofs.',
  };
}

/**
 * Generates a short-lived authenticated signed URL for a file in the private 'proofs' storage bucket.
 * Default expiration is 1 hour (3600 seconds).
 */
export async function getSignedProofUrl(filePath: string, expiresIn = 3600): Promise<string | null> {
  if (!filePath) return null;

  try {
    const admin = createAdminClient();
    const cleanPath = filePath.replace(/^proofs\//, '');
    const { data, error } = await admin.storage.from('proofs').createSignedUrl(cleanPath, expiresIn);

    if (error || !data?.signedUrl) {
      console.warn(`Could not create signed URL for proof "${filePath}":`, error?.message);
      return null;
    }

    return data.signedUrl;
  } catch (err) {
    console.error('Error generating signed proof URL:', err);
    return null;
  }
}

/**
 * Retrieves the latest active proof for an order item.
 */
export async function getCurrentProof(orderItemId: string): Promise<ProofRecord | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('proofs')
      .select('*')
      .eq('order_item_id', orderItemId)
      .order('version_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    return data as unknown as ProofRecord;
  } catch (err) {
    console.error(`Error in getCurrentProof(${orderItemId}):`, err);
    return null;
  }
}

/**
 * Retrieves the full version history for an order item, ordered newest to oldest.
 */
export async function getProofVersionHistory(orderItemId: string): Promise<ProofRecord[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('proofs')
      .select('*')
      .eq('order_item_id', orderItemId)
      .order('version_number', { ascending: false });

    if (error || !data) return [];
    return data as unknown as ProofRecord[];
  } catch (err) {
    console.error(`Error in getProofVersionHistory(${orderItemId}):`, err);
    return [];
  }
}

/**
 * Sanitizes a proof record for customer viewing:
 * CRITICAL: Completely removes internal_notes.
 */
export async function sanitizeProofForCustomer(proof: ProofRecord): Promise<CustomerProofView> {
  const signedUrl = await getSignedProofUrl(proof.file_path);

  return {
    id: proof.id,
    order_id: proof.order_id,
    order_item_id: proof.order_item_id,
    version_number: proof.version_number || proof.version || 1,
    file_path: proof.file_path,
    preview_path: proof.preview_path,
    signed_url: signedUrl || undefined,
    status: proof.status,
    customer_feedback: proof.customer_feedback,
    approved_at: proof.approved_at,
    admin_instructions: proof.admin_instructions,
    created_at: proof.created_at,
  };
}

/**
 * Prepares an administrative view with signed URL and all metadata intact.
 */
export async function prepareAdminProofView(proof: ProofRecord): Promise<AdminProofView> {
  const signedUrl = await getSignedProofUrl(proof.file_path);

  return {
    id: proof.id,
    order_id: proof.order_id,
    order_item_id: proof.order_item_id,
    version_number: proof.version_number || proof.version || 1,
    file_path: proof.file_path,
    preview_path: proof.preview_path,
    signed_url: signedUrl || undefined,
    status: proof.status,
    customer_feedback: proof.customer_feedback,
    approved_at: proof.approved_at,
    admin_instructions: proof.admin_instructions,
    internal_notes: proof.internal_notes,
    created_by: proof.created_by,
    approved_by: proof.approved_by,
    rejection_reason: proof.rejection_reason,
    metadata: proof.metadata || {},
    created_at: proof.created_at,
  };
}

/**
 * Checks whether an individual order item has an approved latest proof.
 */
export async function isProofApprovedForProduction(orderItemId: string): Promise<boolean> {
  const current = await getCurrentProof(orderItemId);
  if (!current) return false;
  return current.status === 'approved' && !!current.approved_at;
}

export interface OrderProductionProofStatus {
  approved: boolean;
  totalItems: number;
  approvedItems: number;
  unpaid: boolean;
  canProceedToProduction: boolean;
  itemsStatus: Array<{
    orderItemId: string;
    productName: string;
    hasProof: boolean;
    versionNumber?: number;
    status: ProofStatus | 'no_proof';
  }>;
}

/**
 * Checks the full production eligibility of an order:
 * 1. Every line item must have an approved latest proof.
 * 2. Order payment must NOT be pending/unpaid.
 */
export async function isOrderProofApproved(orderId: string): Promise<OrderProductionProofStatus> {
  const admin = createAdminClient();

  const { data: order } = await admin
    .from('orders')
    .select('id, payment_status, order_items(id, configuration)')
    .eq('id', orderId)
    .single();

  if (!order) {
    return {
      approved: false,
      totalItems: 0,
      approvedItems: 0,
      unpaid: true,
      canProceedToProduction: false,
      itemsStatus: [],
    };
  }

  const rawOrder = order as unknown as {
    id: string;
    payment_status: string;
    order_items?: Array<{ id: string; configuration: Record<string, unknown> }>;
  };

  const items = rawOrder.order_items || [];
  const isPaid = rawOrder.payment_status === 'paid' || rawOrder.payment_status === 'succeeded';

  const itemsStatus: OrderProductionProofStatus['itemsStatus'] = [];
  let approvedCount = 0;

  for (const item of items) {
    const current = await getCurrentProof(item.id);
    const cfg = item.configuration || {};
    const productName = (cfg.productName as string) || 'Print Item';

    if (current && current.status === 'approved') {
      approvedCount++;
      itemsStatus.push({
        orderItemId: item.id,
        productName,
        hasProof: true,
        versionNumber: current.version_number,
        status: 'approved',
      });
    } else {
      itemsStatus.push({
        orderItemId: item.id,
        productName,
        hasProof: !!current,
        versionNumber: current?.version_number,
        status: current ? current.status : 'no_proof',
      });
    }
  }

  const allApproved = items.length > 0 && approvedCount === items.length;

  return {
    approved: allApproved,
    totalItems: items.length,
    approvedItems: approvedCount,
    unpaid: !isPaid,
    canProceedToProduction: allApproved && isPaid,
    itemsStatus,
  };
}
