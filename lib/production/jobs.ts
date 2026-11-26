/**
 * Production Job Orchestration & Status Lifecycle Service
 * Coordinates automated file generation, validation gates, retry mechanisms, and state transitions.
 */

'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ProductionJobStatus, ProductionJobRecord } from '@/types/production';
import { validateArtworkAndPrintParameters } from './validation';
import { generateProductionPdf } from './pdf-generator';
import { generateProductionPng } from './png-generator';
import { validateAndProcessVariableDataCsv } from './variable-data';
import { storeProductionFile } from './storage';

export const ALLOWED_PRODUCTION_TRANSITIONS: Record<ProductionJobStatus, ProductionJobStatus[]> = {
  queued: ['validating', 'generating', 'cancelled'],
  validating: ['generating', 'failed', 'cancelled'],
  generating: ['ready', 'failed', 'cancelled'],
  ready: ['in_production', 'generating', 'cancelled'],
  failed: ['generating', 'validating', 'cancelled'],
  in_production: ['completed', 'cancelled'],
  completed: [], // Terminal
  cancelled: [], // Terminal
};

/**
 * Executes or retries the complete print-ready production pipeline for a job.
 */
export async function executeProductionJob(jobId: string) {
  try {
    const session = await requireAdmin();
    if (!session || !session.isAdmin) {
      return { success: false, message: 'Unauthorized.', error: 'unauthorized' };
    }

    if (!jobId) {
      return { success: false, message: 'Missing jobId.', error: 'missing_job_id' };
    }

    const admin = createAdminClient();

    // 1. Fetch complete Job record
    const { data: rawJob, error: jobError } = await admin
      .from('production_jobs')
      .select(`
        *,
        orders:order_id(id, order_number, status, payment_status, profiles:user_id(full_name, email)),
        order_items:order_item_id(id, product_id, quantity, unit_price, configuration),
        proofs:approved_proof_id(*),
        products:product_id(name, slug, division_id)
      `)
      .eq('id', jobId)
      .single();

    if (jobError || !rawJob) {
      return { success: false, message: 'Production job not found.', error: 'not_found' };
    }

    const job = rawJob as unknown as ProductionJobRecord & {
      orders: { id: string; order_number: string; status: string; payment_status: string; profiles: { full_name: string; email: string } };
      order_items: { id: string; product_id: string; quantity: number; unit_price: number; configuration: Record<string, unknown> };
      proofs: { id: string; version: number; file_path: string; status: string } | null;
      products: { name: string; slug: string; division_id: string } | null;
    };

    // 2. Set Status to 'validating'
    await admin
      .from('production_jobs')
      .update({ status: 'validating', started_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq('id', jobId);

    const config = job.order_items.configuration || {};
    const widthMm = Number(config.widthMm || config.width_mm || 100);
    const heightMm = Number(config.heightMm || config.height_mm || 100);
    const bleedMm = Number(config.bleedMm || config.bleed_mm || 2.0);
    const safeZoneMm = 3.0;
    const quantity = job.order_items.quantity || 1;
    const productName = job.products?.name || (config.productName as string) || 'Custom Print Product';
    const substrateNotes = (config.materialName as string) || (config.selectedChoices ? JSON.stringify(config.selectedChoices) : undefined);

    // 3. Pre-Press Parameters Validation
    const validation = validateArtworkAndPrintParameters({
      widthMm,
      heightMm,
      bleedMm,
      safeZoneMm,
      dpi: 300,
    });

    if (!validation.valid) {
      const errorMsg = `Pre-press validation failed: ${validation.errors.join('; ')}`;
      await admin
        .from('production_jobs')
        .update({
          status: 'failed',
          metadata: { ...job.metadata, last_error: errorMsg, validation_errors: validation.errors },
          updated_at: new Date().toISOString(),
        })
        .eq('id', jobId);

      return { success: false, message: errorMsg, errors: validation.errors };
    }

    // 4. Set Status to 'generating'
    await admin
      .from('production_jobs')
      .update({ status: 'generating', updated_at: new Date().toISOString() })
      .eq('id', jobId);

    // Determine current generation version
    const { count: existingFilesCount } = await admin
      .from('production_files')
      .select('*', { count: 'exact', head: true })
      .eq('production_job_id', jobId)
      .eq('file_type', 'print_pdf');

    const nextVersion = (existingFilesCount || 0) + 1;

    // Fetch artwork buffer from approved proof if file_path exists
    let proofBuffer: Buffer | null = null;
    if (job.proofs?.file_path) {
      try {
        const { data: downloadedProof } = await admin.storage
          .from('proofs')
          .download(job.proofs.file_path);

        if (downloadedProof) {
          proofBuffer = Buffer.from(await downloadedProof.arrayBuffer());
        }
      } catch {
        // Fall back to vector placeholder if storage file not loaded
        proofBuffer = null;
      }
    }

    // 5. Generate Print-Ready PDF via PDFKit
    const pdfResult = await generateProductionPdf({
      jobNumber: job.job_number,
      orderNumber: job.orders.order_number,
      productName,
      quantity,
      widthMm,
      heightMm,
      bleedMm,
      safeZoneMm,
      artworkBuffer: proofBuffer,
      substrateNotes,
      customerName: job.orders.profiles?.full_name,
    });

    const storedPdf = await storeProductionFile({
      productionJobId: jobId,
      orderId: job.order_id,
      orderItemId: job.order_item_id,
      sourceProofId: job.approved_proof_id,
      fileType: 'print_pdf',
      fileName: `${job.job_number}_v${nextVersion}_print_ready.pdf`,
      fileBuffer: pdfResult.buffer,
      mimeType: 'application/pdf',
      widthMm: pdfResult.pageWidthMm,
      heightMm: pdfResult.pageHeightMm,
      dpi: 300,
      bleedMm,
      generationVersion: nextVersion,
      validationResult: validation as any,
    });

    // 6. Generate High-Res 300 DPI PNG via Sharp
    const pngResult = await generateProductionPng({
      jobNumber: job.job_number,
      orderNumber: job.orders.order_number,
      productName,
      widthMm,
      heightMm,
      bleedMm,
      safeZoneMm,
      dpi: 300,
      withCutContour: true,
      artworkBuffer: proofBuffer,
    });

    const storedPng = await storeProductionFile({
      productionJobId: jobId,
      orderId: job.order_id,
      orderItemId: job.order_item_id,
      sourceProofId: job.approved_proof_id,
      fileType: 'preview_png',
      fileName: `${job.job_number}_v${nextVersion}_hires_300dpi.png`,
      fileBuffer: pngResult.buffer,
      mimeType: 'image/png',
      widthMm,
      heightMm,
      dpi: 300,
      bleedMm,
      generationVersion: nextVersion,
      validationResult: validation as any,
    });

    // 7. Check Variable Data Processing (if order item contains CSV data or race bib mapping)
    let storedCsv = null;
    const rawCsvData = (config.csvData as string) || (config.variable_data as string) || null;
    if (rawCsvData) {
      const csvResult = validateAndProcessVariableDataCsv(rawCsvData, {
        expectedQuantity: quantity,
        containerWidthMm: widthMm,
      });

      const csvBuffer = Buffer.from(csvResult.productionCsv, 'utf-8');
      storedCsv = await storeProductionFile({
        productionJobId: jobId,
        orderId: job.order_id,
        orderItemId: job.order_item_id,
        sourceProofId: job.approved_proof_id,
        fileType: 'variable_csv',
        fileName: `${job.job_number}_v${nextVersion}_merged_data.csv`,
        fileBuffer: csvBuffer,
        mimeType: 'text/csv',
        generationVersion: nextVersion,
        validationResult: {
          valid: csvResult.valid,
          totalRows: csvResult.totalRows,
          validRows: csvResult.validRowCount,
          invalidRows: csvResult.invalidRowCount,
        },
      });

      // Update or insert variable_data_jobs table
      await admin.from('variable_data_jobs').insert({
        order_id: job.order_id,
        order_item_id: job.order_item_id,
        production_job_id: jobId,
        source_file_path: storedCsv.storagePath,
        output_path: storedCsv.storagePath,
        total_records: csvResult.totalRows,
        row_count: csvResult.totalRows,
        valid_row_count: csvResult.validRowCount,
        invalid_row_count: csvResult.invalidRowCount,
        status: csvResult.valid ? 'completed' : 'failed',
        error_details: csvResult.errors as any,
      });
    }

    // 8. Update Job Status to 'ready'
    await admin
      .from('production_jobs')
      .update({
        status: 'ready',
        metadata: {
          ...job.metadata,
          generation_version: nextVersion,
          last_generated_at: new Date().toISOString(),
          pdf_file_id: storedPdf.id,
          png_file_id: storedPng.id,
          csv_file_id: storedCsv?.id || null,
        },
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId);

    // 9. Log audit event
    await admin.from('order_events').insert({
      order_id: job.order_id,
      previous_status: 'production',
      new_status: 'production',
      message: `Production Job ${job.job_number} print files generated successfully (v${nextVersion}: PDF ${Math.round(pdfResult.fileSize / 1024)}KB, PNG 300 DPI, status: ready).`,
      created_by: session.user.id,
    });

    revalidatePath(`/admin/production/jobs/${jobId}`);
    revalidatePath('/admin/production');
    revalidatePath(`/admin/orders/${job.order_id}`);

    return {
      success: true,
      message: `Production Job ${job.job_number} files successfully generated (v${nextVersion}).`,
      version: nextVersion,
      files: {
        pdf: storedPdf,
        png: storedPng,
        csv: storedCsv,
      },
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return { success: false, message: `Generation failed: ${errorMsg}`, error: errorMsg };
  }
}

/**
 * Server action to update production job status following strictly allowed state transitions.
 */
export async function updateProductionJobStatusAction(
  jobId: string,
  newStatus: ProductionJobStatus,
  notes?: string
) {
  try {
    const session = await requireAdmin();
    if (!session || !session.isAdmin) {
      return { success: false, message: 'Unauthorized.', error: 'unauthorized' };
    }

    if (!jobId || !newStatus) {
      return { success: false, message: 'Missing parameters.', error: 'missing_params' };
    }

    const admin = createAdminClient();

    // 1. Fetch current job
    const { data: job, error: fetchError } = await admin
      .from('production_jobs')
      .select('id, job_number, order_id, status')
      .eq('id', jobId)
      .single();

    if (fetchError || !job) {
      return { success: false, message: 'Job not found.', error: 'not_found' };
    }

    const currentStatus = job.status as ProductionJobStatus;

    // 2. Validate transition
    const allowed = ALLOWED_PRODUCTION_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(newStatus)) {
      return {
        success: false,
        message: `Invalid state transition: Cannot change production job from "${currentStatus}" to "${newStatus}".`,
        error: 'invalid_transition',
      };
    }

    // 3. Pre-condition checks
    if (newStatus === 'in_production') {
      // Must have ready files
      const { data: readyFiles } = await admin
        .from('production_files')
        .select('id')
        .eq('production_job_id', jobId)
        .eq('generation_status', 'ready');

      if (!readyFiles || readyFiles.length === 0) {
        return {
          success: false,
          message: 'Cannot advance to "in_production": Print-ready PDF and PNG files must be generated first.',
          error: 'missing_production_files',
        };
      }
    }

    const nowIso = new Date().toISOString();
    const updatePayload: Record<string, unknown> = {
      status: newStatus,
      updated_at: nowIso,
    };

    if (newStatus === 'in_production') {
      updatePayload.started_at = nowIso;
    } else if (newStatus === 'completed') {
      updatePayload.completed_at = nowIso;
    }

    const { error: updateError } = await admin
      .from('production_jobs')
      .update(updatePayload as any)
      .eq('id', jobId);

    if (updateError) {
      return { success: false, message: `Database update failed: ${updateError.message}`, error: updateError.message };
    }

    // 4. Log audit event
    await admin.from('order_events').insert({
      order_id: job.order_id,
      previous_status: currentStatus,
      new_status: newStatus,
      message: `Production Job ${job.job_number} status updated: ${currentStatus} → ${newStatus}.${notes ? ` Notes: ${notes}` : ''}`,
      created_by: session.user.id,
    });

    revalidatePath(`/admin/production/jobs/${jobId}`);
    revalidatePath('/admin/production');
    revalidatePath(`/admin/orders/${job.order_id}`);

    return {
      success: true,
      message: `Job ${job.job_number} status changed to "${newStatus}".`,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return { success: false, message: errorMsg, error: errorMsg };
  }
}
