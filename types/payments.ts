import { PaymentStatus, InvoiceStatus, EmailNotificationStatus } from './database';
import { Address } from './orders';

export interface StripeCheckoutMetadata {
  order_id: string;
  order_number: string;
  user_id: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  provider: string;
  providerPaymentId?: string | null;
  providerSessionId?: string | null;
  providerPaymentIntentId?: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod?: string | null;
  paidAt?: string | null;
  failureReason?: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  // Joined fields for admin portal
  orderNumber?: string;
  customerEmail?: string;
  customerName?: string;
}

export interface InvoiceItemSnapshot {
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  productName?: string;
  dimensions?: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  orderId: string;
  userId: string;
  amount: number;
  taxAmount: number;
  currency: string;
  pdfStoragePath: string;
  status: InvoiceStatus;
  billingDetails: Address & { email?: string };
  lineItems: InvoiceItemSnapshot[];
  createdAt: string;
  updatedAt: string;
  downloadUrl?: string;
}

export type EmailTemplateType =
  | 'order_confirmation'
  | 'payment_success'
  | 'payment_failed'
  | 'invoice_ready'
  | 'proof_ready'
  | 'changes_requested'
  | 'proof_approved'
  | 'status_update'
  | 'production_completed';

export interface EmailNotificationRecord {
  id: string;
  customerId?: string | null;
  orderId?: string | null;
  notificationType: EmailTemplateType;
  recipient: string;
  subject: string;
  providerMessageId?: string | null;
  status: EmailNotificationStatus;
  errorMessage?: string | null;
  sentAt?: string | null;
  createdAt: string;
}

export interface SendEmailOptions {
  to: string;
  subject: string;
  template: EmailTemplateType;
  data: Record<string, unknown>;
  customerId?: string;
  orderId?: string;
}
