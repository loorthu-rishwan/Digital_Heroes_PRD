import { ProofStatus } from './database';

export interface ProofRecord {
  id: string;
  order_id: string;
  order_item_id: string;
  version: number;
  version_number: number;
  proof_file_url: string;
  file_path: string;
  preview_path: string | null;
  status: ProofStatus;
  customer_feedback: string | null;
  created_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  admin_instructions: string | null;
  internal_notes: string | null;
  rejection_reason: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

/**
 * Sanitized proof data safe to expose to customers.
 * internal_notes is strictly omitted for security.
 */
export interface CustomerProofView {
  id: string;
  order_id: string;
  order_item_id: string;
  version_number: number;
  file_path: string;
  preview_path: string | null;
  signed_url?: string;
  status: ProofStatus;
  customer_feedback: string | null;
  approved_at: string | null;
  admin_instructions: string | null;
  created_at: string;
  file_name?: string;
  file_size?: number;
  mime_type?: string;
}

/**
 * Full administrative proof view including internal staff notes.
 */
export interface AdminProofView extends CustomerProofView {
  internal_notes: string | null;
  created_by: string | null;
  approved_by: string | null;
  rejection_reason: string | null;
  metadata: Record<string, unknown>;
}

export interface ProofVersionSummary {
  id: string;
  version_number: number;
  status: ProofStatus;
  created_at: string;
  approved_at: string | null;
  customer_feedback: string | null;
  admin_instructions: string | null;
  file_path: string;
  signed_url?: string;
}

export interface ProofActionResponse {
  success: boolean;
  message: string;
  proofId?: string;
  versionNumber?: number;
  error?: string;
}
