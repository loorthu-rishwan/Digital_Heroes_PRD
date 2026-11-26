/**
 * Phase 10: Production Management & Print-Ready File Types
 */

import { OrderStatus, PaymentStatus } from './database';

export type ProductionJobStatus =
  | 'queued'
  | 'validating'
  | 'generating'
  | 'ready'
  | 'failed'
  | 'in_production'
  | 'completed'
  | 'cancelled';

export type ProductionFileType =
  | 'print_pdf'
  | 'preview_png'
  | 'variable_csv'
  | 'cut_contour';

export type GenerationStatus = 'ready' | 'superseded' | 'failed';

export interface ProductionValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  dimensions: {
    trimWidthMm: number;
    trimHeightMm: number;
    bleedMm: number;
    bleedWidthMm: number;
    bleedHeightMm: number;
    safeZoneMm: number;
    targetDpi: number;
    pixelWidthAt300Dpi: number;
    pixelHeightAt300Dpi: number;
    aspectRatio: number;
  };
}

export interface ProductionJobRecord {
  id: string;
  job_number: string;
  order_id: string;
  order_item_id: string;
  product_id: string | null;
  approved_proof_id: string | null;
  status: ProductionJobStatus;
  created_by: string | null;
  assigned_to: string | null;
  started_at: string | null;
  completed_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ProductionFileRecord {
  id: string;
  production_job_id: string | null;
  order_id: string;
  order_item_id: string | null;
  source_proof_id?: string | null;
  file_name: string;
  file_path: string;
  file_type: string;
  mime_type?: string | null;
  width_mm?: number | null;
  height_mm?: number | null;
  dpi?: number;
  bleed_mm?: number;
  generation_version: number;
  generation_status: GenerationStatus;
  file_size_bytes?: number | null;
  validation_result?: ProductionValidationResult | Record<string, unknown> | null;
  is_ready: boolean;
  created_at: string;
}

export interface VariableDataJobRecord {
  id: string;
  order_id: string;
  order_item_id?: string | null;
  production_job_id?: string | null;
  source_file_path: string;
  output_path: string | null;
  total_records: number;
  row_count?: number;
  valid_row_count?: number;
  invalid_row_count?: number;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  error_details?: Array<{ row: number; error: string }> | null;
  created_at: string;
  updated_at: string;
}

export interface ProductionJobDetailView {
  job: ProductionJobRecord;
  order: {
    id: string;
    order_number: string;
    status: OrderStatus;
    payment_status: PaymentStatus;
    customer_name: string;
    customer_email: string;
    created_at: string;
  };
  item: {
    id: string;
    product_name: string;
    quantity: number;
    unit_price: number;
    configuration: Record<string, unknown>;
    preview_url: string | null;
  };
  approvedProof: {
    id: string;
    version: number;
    proof_file_url: string;
    status: string;
    approved_at: string | null;
    approved_by: string | null;
    admin_instructions: string | null;
  } | null;
  files: ProductionFileRecord[];
  variableDataJob?: VariableDataJobRecord | null;
  downloadUrls: Record<string, string>; // fileId -> 1-hour signed URL
}
