/**
 * Production File Storage & Secure Signed URL Provider
 * Manages encrypted private storage in the 'production-files' Supabase bucket.
 * Restricts access to authenticated administrators with 1-hour signed tokens.
 */

import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/server';
import { ProductionFileType } from '@/types/production';

export interface StoreFileParams {
  productionJobId: string;
  orderId: string;
  orderItemId: string;
  sourceProofId?: string | null;
  fileType: ProductionFileType;
  fileName: string;
  fileBuffer: Buffer;
  mimeType: string;
  widthMm?: number;
  heightMm?: number;
  dpi?: number;
  bleedMm?: number;
  generationVersion?: number;
  validationResult?: Record<string, unknown>;
}

export const PRODUCTION_STORAGE_BUCKET = 'production-files';

/**
 * Stores a generated production file in the private Supabase storage bucket and logs metadata.
 */
export async function storeProductionFile(params: StoreFileParams) {
  const admin = createAdminClient();
  const version = params.generationVersion || 1;
  const timestamp = Date.now();

  // Storage path format: {orderId}/{productionJobId}/v{version}_{fileType}_{timestamp}_{fileName}
  const cleanFileName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${params.orderId}/${params.productionJobId}/v${version}_${params.fileType}_${timestamp}_${cleanFileName}`;

  // 1. Upload Buffer to Supabase private storage
  const { error: uploadError } = await admin.storage
    .from(PRODUCTION_STORAGE_BUCKET)
    .upload(storagePath, params.fileBuffer, {
      contentType: params.mimeType,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Failed to upload ${params.fileType} to storage: ${uploadError.message}`);
  }

  // 2. Mark any previously active files of this type for this job as 'superseded'
  await admin
    .from('production_files')
    .update({ generation_status: 'superseded' })
    .eq('production_job_id', params.productionJobId)
    .eq('file_type', params.fileType)
    .eq('generation_status', 'ready');

  // 3. Insert new production file record
  const { data: fileRecord, error: insertError } = await admin
    .from('production_files')
    .insert({
      production_job_id: params.productionJobId,
      order_id: params.orderId,
      order_item_id: params.orderItemId,
      source_proof_id: params.sourceProofId || null,
      file_name: params.fileName,
      file_path: storagePath,
      file_type: params.fileType,
      mime_type: params.mimeType,
      width_mm: params.widthMm || null,
      height_mm: params.heightMm || null,
      dpi: params.dpi || 300,
      bleed_mm: params.bleedMm || 2.0,
      generation_version: version,
      generation_status: 'ready',
      file_size_bytes: params.fileBuffer.length,
      validation_result: params.validationResult as any,
      is_ready: true,
      is_unlocked: true,
    })
    .select('id, file_path, file_name')
    .single();

  if (insertError || !fileRecord) {
    throw new Error(`Failed to insert production file record: ${insertError?.message}`);
  }

  return {
    id: fileRecord.id,
    storagePath: fileRecord.file_path,
    fileName: fileRecord.file_name,
    fileSize: params.fileBuffer.length,
  };
}

/**
 * Generates an authenticated short-lived (1-hour) signed download URL for an internal production file.
 * Strictly verifies admin role.
 */
export async function getProductionFileSignedUrl(
  storagePath: string,
  expiresInSeconds = 3600
): Promise<string | null> {
  try {
    const session = await requireAdmin();
    if (!session || !session.isAdmin) {
      return null;
    }

    if (!storagePath) return null;

    const admin = createAdminClient();

    const { data, error } = await admin.storage
      .from(PRODUCTION_STORAGE_BUCKET)
      .createSignedUrl(storagePath, expiresInSeconds);

    if (error || !data?.signedUrl) {
      return null;
    }

    return data.signedUrl;
  } catch {
    return null;
  }
}
