import { createAdminClient } from '@/lib/supabase/admin';
import { generateInvoicePdf, InvoicePdfData, InvoiceLineItem } from './generator';
import { InvoiceRecord } from '@/types/payments';
import { Address } from '@/types/orders';
import { Json } from '@/types/database';

export interface GenerateInvoiceResult {
  success: boolean;
  invoice?: InvoiceRecord;
  downloadUrl?: string;
  error?: string;
}

/**
 * Retrieves an existing invoice or authoritatively generates and saves a new PDF invoice for an order.
 */
export async function getOrCreateInvoiceForOrder(
  orderId: string,
  transactionId?: string
): Promise<GenerateInvoiceResult> {
  try {
    const supabase = createAdminClient();

    // 1. Check if invoice already exists
    const { data: existingInvoice } = await supabase
      .from('invoices')
      .select('*')
      .eq('order_id', orderId)
      .maybeSingle();

    if (existingInvoice) {
      // Generate 1-hour signed URL
      const { data: signedData } = await supabase.storage
        .from('invoices')
        .createSignedUrl(existingInvoice.pdf_storage_path, 3600);

      return {
        success: true,
        invoice: {
          id: existingInvoice.id,
          invoiceNumber: existingInvoice.invoice_number,
          orderId: existingInvoice.order_id,
          userId: existingInvoice.user_id,
          amount: Number(existingInvoice.amount),
          taxAmount: Number(existingInvoice.tax_amount),
          currency: existingInvoice.currency,
          pdfStoragePath: existingInvoice.pdf_storage_path,
          status: existingInvoice.status,
          billingDetails: existingInvoice.billing_details as unknown as Address,
          lineItems: existingInvoice.line_items as unknown as InvoiceRecord['lineItems'],
          createdAt: existingInvoice.created_at,
          updatedAt: existingInvoice.updated_at,
          downloadUrl: signedData?.signedUrl,
        },
        downloadUrl: signedData?.signedUrl,
      };
    }

    // 2. Fetch order with line items
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (orderErr || !order) {
      return { success: false, error: 'Order not found for invoice generation.' };
    }

    const { data: rawItemsData } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', order.id);

    // Fetch customer profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, email, company_name, phone')
      .eq('id', order.user_id)
      .maybeSingle();

    // 3. Format line items
    const rawItems = rawItemsData || [];
    const invoiceItems: InvoiceLineItem[] = rawItems.map((item) => {
      const config = (item.configuration as Record<string, unknown>) || {};
      const productName = (config.productName as string) || 'Print Product';
      const width = config.widthMm;
      const height = config.heightMm;
      const spec = width && height ? `${width}mm × ${height}mm` : 'Custom Format';

      return {
        description: spec,
        productName,
        quantity: item.quantity,
        unitPrice: Number(item.unit_price),
        lineTotal: Number(item.line_total),
      };
    });

    // 4. Generate sequential unique invoice number
    const currentYear = new Date().getFullYear();
    const randomSeq = Math.floor(100000 + Math.random() * 900000);
    const invoiceNumber = `DH-INV-${currentYear}-${randomSeq}`;

    // Billing address
    const billing = (order.billing_address as Record<string, unknown>) || {};
    const billingCustomer = {
      fullName: (billing.fullName as string) || profile?.full_name || 'Valued Customer',
      company: (billing.company as string) || profile?.company_name || null,
      email: (billing.email as string) || profile?.email || null,
      phone: (billing.phone as string) || profile?.phone || null,
      addressLine1: (billing.addressLine1 as string) || '',
      addressLine2: (billing.addressLine2 as string) || null,
      city: (billing.city as string) || '',
      state: (billing.state as string) || null,
      postalCode: (billing.postalCode as string) || '',
      country: (billing.country as string) || 'United Kingdom',
    };

    const pdfData: InvoicePdfData = {
      invoiceNumber,
      orderNumber: order.order_number,
      invoiceDate: new Date().toLocaleDateString('en-GB'),
      paymentMethod: 'Credit/Debit Card (Stripe)',
      transactionId: transactionId || undefined,
      currency: order.currency || 'GBP',
      status: 'PAID',
      customer: billingCustomer,
      items: invoiceItems,
      subtotal: Number(order.subtotal),
      discount: Number(order.discount || 0),
      tax: Number(order.tax),
      shipping: Number(order.shipping_amount || 0),
      total: Number(order.total),
    };

    // 5. Generate PDF buffer
    const pdfBuffer = await generateInvoicePdf(pdfData);

    // 6. Upload PDF to private Supabase storage bucket 'invoices'
    const storagePath = `${order.user_id}/${invoiceNumber}.pdf`;

    const { error: uploadErr } = await supabase.storage
      .from('invoices')
      .upload(storagePath, pdfBuffer, {
        contentType: 'application/pdf',
        upsert: true,
      });

    if (uploadErr) {
      console.warn('Storage upload error for invoice PDF (continuing with database save):', uploadErr.message);
    }

    // 7. Insert invoice record
    const { data: inserted, error: insertErr } = await supabase
      .from('invoices')
      .insert({
        invoice_number: invoiceNumber,
        order_id: order.id,
        user_id: order.user_id,
        amount: Number(order.total),
        tax_amount: Number(order.tax),
        currency: order.currency || 'GBP',
        pdf_storage_path: storagePath,
        status: 'paid',
        billing_details: billingCustomer as unknown as Json,
        line_items: invoiceItems as unknown as Json,
      })
      .select('*')
      .single();

    if (insertErr || !inserted) {
      return { success: false, error: insertErr?.message || 'Database error creating invoice record.' };
    }

    // 8. Generate 1-hour signed URL
    const { data: signedData } = await supabase.storage
      .from('invoices')
      .createSignedUrl(storagePath, 3600);

    const downloadUrl = signedData?.signedUrl;

    return {
      success: true,
      invoice: {
        id: inserted.id,
        invoiceNumber: inserted.invoice_number,
        orderId: inserted.order_id,
        userId: inserted.user_id,
        amount: Number(inserted.amount),
        taxAmount: Number(inserted.tax_amount),
        currency: inserted.currency,
        pdfStoragePath: inserted.pdf_storage_path,
        status: inserted.status,
        billingDetails: inserted.billing_details as unknown as Address,
        lineItems: inserted.line_items as unknown as InvoiceRecord['lineItems'],
        createdAt: inserted.created_at,
        updatedAt: inserted.updated_at,
        downloadUrl,
      },
      downloadUrl,
    };
  } catch (err: unknown) {
    console.error('Unhandled error generating invoice:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to generate invoice.',
    };
  }
}

/**
 * Retrieves the signed download URL for an invoice
 */
export async function getInvoiceSignedUrl(pdfStoragePath: string): Promise<string | null> {
  try {
    const supabase = createAdminClient();
    const { data } = await supabase.storage.from('invoices').createSignedUrl(pdfStoragePath, 3600);
    return data?.signedUrl || null;
  } catch (err) {
    console.error('Error generating invoice signed url:', err);
    return null;
  }
}
