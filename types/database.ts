/**
 * Supabase Database Type Definitions
 * Aligned with Supabase JS SDK 2.x GenericSchema (including Relationships array)
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = 'customer' | 'admin';

export type OrderStatus =
  | 'quote'
  | 'order'
  | 'artwork'
  | 'proof'
  | 'approved'
  | 'production'
  | 'completed'
  | 'cancelled';

export type ProofStatus =
  | 'draft'
  | 'pending'
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'changes_requested'
  | 'revision_requested'
  | 'superseded';

export type PaymentStatus = 'pending' | 'authorized' | 'paid' | 'succeeded' | 'failed' | 'refunded';

export type InvoiceStatus = 'draft' | 'issued' | 'paid' | 'void';

export type EmailNotificationStatus = 'queued' | 'sent' | 'failed';

export type VariableDataStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          phone: string | null;
          company_name: string | null;
          avatar_url: string | null;
          role: UserRole;
          is_active: boolean;
          deactivated_at: string | null;
          deactivated_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          email: string;
          phone?: string | null;
          company_name?: string | null;
          avatar_url?: string | null;
          role?: UserRole;
          is_active?: boolean;
          deactivated_at?: string | null;
          deactivated_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          phone?: string | null;
          company_name?: string | null;
          avatar_url?: string | null;
          role?: UserRole;
          is_active?: boolean;
          deactivated_at?: string | null;
          deactivated_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_divisions: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string;
          image_url: string | null;
          is_active: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description: string;
          image_url?: string | null;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string;
          image_url?: string | null;
          is_active?: boolean;
          display_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          division_id: string;
          name: string;
          slug: string;
          description: string | null;
          base_price: number;
          is_active: boolean;
          configuration_schema: Json;
          pricing_rules: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          division_id: string;
          name: string;
          slug: string;
          description?: string | null;
          base_price?: number;
          is_active?: boolean;
          configuration_schema?: Json;
          pricing_rules?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          division_id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          base_price?: number;
          is_active?: boolean;
          configuration_schema?: Json;
          pricing_rules?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          user_id: string;
          status: OrderStatus;
          subtotal: number;
          discount: number;
          tax: number;
          shipping_amount: number;
          total: number;
          currency: string;
          payment_status: PaymentStatus;
          shipping_address: Json;
          billing_address: Json;
          customer_notes: string | null;
          idempotency_key: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number?: string;
          user_id: string;
          status?: OrderStatus;
          subtotal?: number;
          discount?: number;
          tax?: number;
          shipping_amount?: number;
          total?: number;
          currency?: string;
          payment_status?: PaymentStatus;
          shipping_address?: Json;
          billing_address?: Json;
          customer_notes?: string | null;
          idempotency_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_number?: string;
          user_id?: string;
          status?: OrderStatus;
          subtotal?: number;
          discount?: number;
          tax?: number;
          shipping_amount?: number;
          total?: number;
          currency?: string;
          payment_status?: PaymentStatus;
          shipping_address?: Json;
          billing_address?: Json;
          customer_notes?: string | null;
          idempotency_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string;
          design_id: string | null;
          quantity: number;
          unit_price: number;
          line_total: number;
          configuration: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id: string;
          design_id?: string | null;
          quantity: number;
          unit_price?: number;
          line_total?: number;
          configuration?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_id?: string;
          design_id?: string | null;
          quantity?: number;
          unit_price?: number;
          line_total?: number;
          configuration?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      designs: {
        Row: {
          id: string;
          user_id: string;
          product_id: string | null;
          name: string;
          canvas_data: Json;
          preview_url: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          product_id?: string | null;
          name: string;
          canvas_data?: Json;
          preview_url?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          product_id?: string | null;
          name?: string;
          canvas_data?: Json;
          preview_url?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      proofs: {
        Row: {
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
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          order_item_id: string;
          version?: number;
          version_number?: number;
          proof_file_url?: string;
          file_path: string;
          preview_path?: string | null;
          status?: ProofStatus;
          customer_feedback?: string | null;
          created_by?: string | null;
          approved_by?: string | null;
          approved_at?: string | null;
          admin_instructions?: string | null;
          internal_notes?: string | null;
          rejection_reason?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          order_item_id?: string;
          version?: number;
          version_number?: number;
          proof_file_url?: string;
          file_path?: string;
          preview_path?: string | null;
          status?: ProofStatus;
          customer_feedback?: string | null;
          created_by?: string | null;
          approved_by?: string | null;
          approved_at?: string | null;
          admin_instructions?: string | null;
          internal_notes?: string | null;
          rejection_reason?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          order_id: string;
          provider: string;
          provider_payment_id: string | null;
          provider_session_id: string | null;
          provider_payment_intent_id: string | null;
          amount: number;
          currency: string;
          status: PaymentStatus;
          payment_method: string | null;
          paid_at: string | null;
          failure_reason: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          provider?: string;
          provider_payment_id?: string | null;
          provider_session_id?: string | null;
          provider_payment_intent_id?: string | null;
          amount: number;
          currency?: string;
          status?: PaymentStatus;
          payment_method?: string | null;
          paid_at?: string | null;
          failure_reason?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          provider?: string;
          provider_payment_id?: string | null;
          provider_session_id?: string | null;
          provider_payment_intent_id?: string | null;
          amount?: number;
          currency?: string;
          status?: PaymentStatus;
          payment_method?: string | null;
          paid_at?: string | null;
          failure_reason?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      stripe_processed_events: {
        Row: {
          id: string;
          event_type: string;
          processed_at: string;
          metadata: Json;
        };
        Insert: {
          id: string;
          event_type: string;
          processed_at?: string;
          metadata?: Json;
        };
        Update: {
          id?: string;
          event_type?: string;
          processed_at?: string;
          metadata?: Json;
        };
        Relationships: [];
      };
      invoices: {
        Row: {
          id: string;
          invoice_number: string;
          order_id: string;
          user_id: string;
          amount: number;
          tax_amount: number;
          currency: string;
          pdf_storage_path: string;
          status: InvoiceStatus;
          billing_details: Json;
          line_items: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          invoice_number: string;
          order_id: string;
          user_id: string;
          amount: number;
          tax_amount: number;
          currency?: string;
          pdf_storage_path: string;
          status?: InvoiceStatus;
          billing_details?: Json;
          line_items?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          invoice_number?: string;
          order_id?: string;
          user_id?: string;
          amount?: number;
          tax_amount?: number;
          currency?: string;
          pdf_storage_path?: string;
          status?: InvoiceStatus;
          billing_details?: Json;
          line_items?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      email_notifications: {
        Row: {
          id: string;
          customer_id: string | null;
          order_id: string | null;
          notification_type: string;
          recipient: string;
          subject: string;
          provider_message_id: string | null;
          status: EmailNotificationStatus;
          error_message: string | null;
          metadata: Json;
          sent_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id?: string | null;
          order_id?: string | null;
          notification_type: string;
          recipient: string;
          subject: string;
          provider_message_id?: string | null;
          status?: EmailNotificationStatus;
          error_message?: string | null;
          metadata?: Json;
          sent_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          customer_id?: string | null;
          order_id?: string | null;
          notification_type?: string;
          recipient?: string;
          subject?: string;
          provider_message_id?: string | null;
          status?: EmailNotificationStatus;
          error_message?: string | null;
          metadata?: Json;
          sent_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      production_jobs: {
        Row: {
          id: string;
          job_number: string;
          order_id: string;
          order_item_id: string;
          product_id: string | null;
          approved_proof_id: string | null;
          status: string;
          created_by: string | null;
          assigned_to: string | null;
          started_at: string | null;
          completed_at: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          job_number: string;
          order_id: string;
          order_item_id: string;
          product_id?: string | null;
          approved_proof_id?: string | null;
          status?: string;
          created_by?: string | null;
          assigned_to?: string | null;
          started_at?: string | null;
          completed_at?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          job_number?: string;
          order_id?: string;
          order_item_id?: string;
          product_id?: string | null;
          approved_proof_id?: string | null;
          status?: string;
          created_by?: string | null;
          assigned_to?: string | null;
          started_at?: string | null;
          completed_at?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      production_files: {
        Row: {
          id: string;
          order_id: string;
          order_item_id: string | null;
          production_job_id: string | null;
          source_proof_id: string | null;
          file_name: string;
          file_path: string;
          file_type: string;
          mime_type: string | null;
          width_mm: number | null;
          height_mm: number | null;
          dpi: number | null;
          bleed_mm: number | null;
          generation_version: number;
          generation_status: string;
          file_size_bytes: number | null;
          validation_result: Json | null;
          is_ready: boolean;
          is_unlocked: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          order_item_id?: string | null;
          production_job_id?: string | null;
          source_proof_id?: string | null;
          file_name: string;
          file_path: string;
          file_type: string;
          mime_type?: string | null;
          width_mm?: number | null;
          height_mm?: number | null;
          dpi?: number | null;
          bleed_mm?: number | null;
          generation_version?: number;
          generation_status?: string;
          file_size_bytes?: number | null;
          validation_result?: Json | null;
          is_ready?: boolean;
          is_unlocked?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          order_item_id?: string | null;
          production_job_id?: string | null;
          source_proof_id?: string | null;
          file_name?: string;
          file_path?: string;
          file_type?: string;
          mime_type?: string | null;
          width_mm?: number | null;
          height_mm?: number | null;
          dpi?: number | null;
          bleed_mm?: number | null;
          generation_version?: number;
          generation_status?: string;
          file_size_bytes?: number | null;
          validation_result?: Json | null;
          is_ready?: boolean;
          is_unlocked?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      order_events: {
        Row: {
          id: string;
          order_id: string;
          previous_status: string | null;
          new_status: string;
          message: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          previous_status?: string | null;
          new_status: string;
          message: string;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          previous_status?: string | null;
          new_status?: string;
          message?: string;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      variable_data_jobs: {
        Row: {
          id: string;
          order_id: string;
          order_item_id: string | null;
          production_job_id: string | null;
          source_file_path: string;
          total_records: number;
          row_count: number;
          valid_row_count: number;
          invalid_row_count: number;
          status: VariableDataStatus;
          output_path: string | null;
          error_details: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          order_item_id?: string | null;
          production_job_id?: string | null;
          source_file_path: string;
          total_records?: number;
          row_count?: number;
          valid_row_count?: number;
          invalid_row_count?: number;
          status?: VariableDataStatus;
          output_path?: string | null;
          error_details?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          order_item_id?: string | null;
          production_job_id?: string | null;
          source_file_path?: string;
          total_records?: number;
          row_count?: number;
          valid_row_count?: number;
          invalid_row_count?: number;
          status?: VariableDataStatus;
          output_path?: string | null;
          error_details?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      customer_addresses: {
        Row: {
          id: string;
          user_id: string;
          full_name: string;
          company: string | null;
          address_line1: string;
          address_line2: string | null;
          city: string;
          state: string | null;
          postal_code: string;
          country: string;
          phone: string;
          is_default_shipping: boolean;
          is_default_billing: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          full_name: string;
          company?: string | null;
          address_line1: string;
          address_line2?: string | null;
          city: string;
          state?: string | null;
          postal_code: string;
          country?: string;
          phone: string;
          is_default_shipping?: boolean;
          is_default_billing?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          full_name?: string;
          company?: string | null;
          address_line1?: string;
          address_line2?: string | null;
          city?: string;
          state?: string | null;
          postal_code?: string;
          country?: string;
          phone?: string;
          is_default_shipping?: boolean;
          is_default_billing?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      set_admin_role_by_email: {
        Args: { admin_email: string };
        Returns: void;
      };
    };
    Enums: {
      user_role: UserRole;
      order_status: OrderStatus;
      proof_status: ProofStatus;
      payment_status: PaymentStatus;
      invoice_status: InvoiceStatus;
      email_notification_status: EmailNotificationStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}
