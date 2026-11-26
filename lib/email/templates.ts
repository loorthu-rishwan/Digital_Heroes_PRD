import { EmailTemplateType } from '@/types/payments';

export interface EmailRenderResult {
  subject: string;
  html: string;
  text: string;
}

const BRAND_NAME = 'Digital Heroes';
const BRAND_COLOR = '#FF5500';
const BG_COLOR = '#FAF8F5';
const CARD_BG = '#FFFFFF';
const TEXT_DARK = '#111827';
const TEXT_MUTED = '#6B7280';
const BORDER_COLOR = '#E5E7EB';

/**
 * Base email layout wrapper providing unified responsive styling and header/footer
 */
function wrapLayout(contentHtml: string, previewText: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${BRAND_NAME}</title>
  <style>
    body { margin: 0; padding: 0; background-color: ${BG_COLOR}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: ${TEXT_DARK}; -webkit-font-smoothing: antialiased; }
    table { border-collapse: collapse; }
    .container { max-width: 600px; margin: 0 auto; background-color: ${CARD_BG}; border: 1px solid ${BORDER_COLOR}; border-radius: 8px; overflow: hidden; }
    .header { background-color: #111827; padding: 24px 32px; border-bottom: 4px solid ${BRAND_COLOR}; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 800; color: #FFFFFF; letter-spacing: 0.5px; }
    .header p { margin: 4px 0 0 0; font-size: 11px; color: #9CA3AF; text-transform: uppercase; letter-spacing: 1px; font-family: monospace; }
    .content { padding: 32px; }
    .footer { background-color: #F9FAFB; padding: 24px 32px; border-top: 1px solid ${BORDER_COLOR}; font-size: 11px; color: ${TEXT_MUTED}; line-height: 1.5; }
    .btn { display: inline-block; background-color: ${BRAND_COLOR}; color: #FFFFFF !important; text-decoration: none; font-weight: bold; font-size: 13px; font-family: monospace; padding: 12px 24px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px; margin: 16px 0; }
    .badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; font-family: monospace; text-transform: uppercase; }
    .badge-paid { background-color: #DEF7EC; color: #03543F; }
    .badge-pending { background-color: #FEF08A; color: #713F12; }
    .badge-failed { background-color: #FDE8E8; color: #9B1C1C; }
    .data-table { width: 100%; margin: 16px 0; border: 1px solid ${BORDER_COLOR}; border-radius: 4px; font-size: 12px; }
    .data-table th { background-color: #F3F4F6; padding: 8px 12px; text-align: left; font-size: 11px; font-family: monospace; color: ${TEXT_MUTED}; text-transform: uppercase; }
    .data-table td { padding: 10px 12px; border-top: 1px solid ${BORDER_COLOR}; }
  </style>
</head>
<body>
  <div style="display: none; max-height: 0px; overflow: hidden;">${previewText}</div>
  <table width="100%" cellpadding="0" cellspacing="0" style="padding: 24px 12px; background-color: ${BG_COLOR};">
    <tr>
      <td align="center">
        <div class="container">
          <div class="header">
            <h1>DIGITAL HEROES</h1>
            <p>Commercial Web-to-Print & Production</p>
          </div>
          <div class="content">
            ${contentHtml}
          </div>
          <div class="footer">
            <p style="margin: 0 0 8px 0; font-weight: bold; color: ${TEXT_DARK};">Digital Heroes Print Ltd</p>
            <p style="margin: 0 0 8px 0;">Unit 4, Studio Print Works, Manchester, M1 1DH | VAT Reg: GB 492 8812 34</p>
            <p style="margin: 0;">This is an automated transactional notification regarding your Digital Heroes account or work order.</p>
          </div>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Generates email content for any of the 9 supported notification types
 */
export function renderEmailTemplate(
  type: EmailTemplateType,
  data: Record<string, unknown>
): EmailRenderResult {
  const baseUrl = (data.baseUrl as string) || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const orderNumber = (data.orderNumber as string) || 'DH-ORDER';
  const customerName = (data.customerName as string) || 'Valued Customer';
  const total = data.total !== undefined ? `£${Number(data.total).toFixed(2)}` : '';
  const orderUrl = `${baseUrl}/account/orders/${orderNumber}`;

  switch (type) {
    case 'order_confirmation': {
      const subject = `Order Confirmed: ${orderNumber} - Digital Heroes`;
      const html = wrapLayout(
        `
        <h2 style="margin-top: 0; font-size: 18px; color: ${TEXT_DARK};">Thank you for your order, ${customerName}!</h2>
        <p style="color: ${TEXT_MUTED}; font-size: 13px; line-height: 1.6;">
          Your order <strong>${orderNumber}</strong> has been received and logged in our production queue.
        </p>
        <div style="background-color: #F8FAFC; border: 1px solid ${BORDER_COLOR}; border-radius: 6px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0 0 6px 0; font-size: 12px; font-family: monospace;"><strong>Order Number:</strong> ${orderNumber}</p>
          <p style="margin: 0 0 6px 0; font-size: 12px; font-family: monospace;"><strong>Order Total:</strong> ${total}</p>
          <p style="margin: 0; font-size: 12px; font-family: monospace;"><strong>Status:</strong> <span class="badge badge-pending">Order Placed</span></p>
        </div>
        <p style="font-size: 13px; color: ${TEXT_MUTED};">You can monitor order stages and download pre-press proofs directly in your customer dashboard.</p>
        <a href="${orderUrl}" class="btn">View Order Details</a>
        `,
        `Order ${orderNumber} confirmed. Total: ${total}.`
      );
      const text = `Thank you for your order, ${customerName}!\n\nOrder Number: ${orderNumber}\nTotal: ${total}\n\nView details: ${orderUrl}\n\nDigital Heroes Print Ltd`;
      return { subject, html, text };
    }

    case 'payment_success': {
      const invoiceNumber = (data.invoiceNumber as string) || '';
      const subject = `Payment Confirmed (£${total}): Order ${orderNumber}`;
      const invoiceUrl = `${baseUrl}/account/orders/${orderNumber}`;
      const html = wrapLayout(
        `
        <div style="text-align: center; margin-bottom: 24px;">
          <span class="badge badge-paid" style="font-size: 13px; padding: 6px 14px;">PAYMENT RECEIVED</span>
        </div>
        <h2 style="margin-top: 0; font-size: 18px; color: ${TEXT_DARK}; text-align: center;">Payment Successful!</h2>
        <p style="color: ${TEXT_MUTED}; font-size: 13px; line-height: 1.6; text-align: center;">
          We have received your payment of <strong>${total}</strong> for order <strong>${orderNumber}</strong>.
        </p>
        <div style="background-color: #F8FAFC; border: 1px solid ${BORDER_COLOR}; border-radius: 6px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0 0 6px 0; font-size: 12px; font-family: monospace;"><strong>Order:</strong> ${orderNumber}</p>
          <p style="margin: 0 0 6px 0; font-size: 12px; font-family: monospace;"><strong>Amount Paid:</strong> ${total} (inc. 20% UK VAT)</p>
          ${invoiceNumber ? `<p style="margin: 0 0 6px 0; font-size: 12px; font-family: monospace;"><strong>VAT Invoice:</strong> ${invoiceNumber}</p>` : ''}
          <p style="margin: 0; font-size: 12px; font-family: monospace;"><strong>Next Stage:</strong> Artwork Inspection & Proofing</p>
        </div>
        <div style="text-align: center;">
          <a href="${invoiceUrl}" class="btn">View Order & Download Invoice</a>
        </div>
        `,
        `Payment of ${total} confirmed for order ${orderNumber}.`
      );
      const text = `Payment Confirmed: Order ${orderNumber}\n\nAmount: ${total}\nInvoice: ${invoiceNumber}\n\nView order: ${invoiceUrl}\n\nDigital Heroes Print Ltd`;
      return { subject, html, text };
    }

    case 'payment_failed': {
      const reason = (data.failureReason as string) || 'Your card issuer declined the transaction.';
      const retryUrl = `${baseUrl}/checkout/cancelled?order_id=${data.orderId || ''}`;
      const subject = `Payment Action Required: Order ${orderNumber}`;
      const html = wrapLayout(
        `
        <div style="text-align: center; margin-bottom: 24px;">
          <span class="badge badge-failed" style="font-size: 13px; padding: 6px 14px;">PAYMENT DECLINED</span>
        </div>
        <h2 style="margin-top: 0; font-size: 18px; color: ${TEXT_DARK}; text-align: center;">Payment Attempt Failed</h2>
        <p style="color: ${TEXT_MUTED}; font-size: 13px; line-height: 1.6;">
          Hello ${customerName}, we were unable to process your card payment for order <strong>${orderNumber}</strong> (${total}).
        </p>
        <div style="background-color: #FFF5F5; border: 1px solid #FEB2B2; border-radius: 6px; padding: 16px; margin: 20px 0; color: #9B1C1C;">
          <p style="margin: 0 0 6px 0; font-size: 12px; font-family: monospace;"><strong>Reason:</strong> ${reason}</p>
          <p style="margin: 0; font-size: 12px;">Your order items and configuration are safely preserved.</p>
        </div>
        <p style="font-size: 13px; color: ${TEXT_MUTED};">Please verify your card details or try an alternative payment method to reserve your slot in the print queue.</p>
        <div style="text-align: center;">
          <a href="${retryUrl}" class="btn">Retry Payment Now</a>
        </div>
        `,
        `Payment declined for order ${orderNumber}. Please retry.`
      );
      const text = `Payment Failed: Order ${orderNumber}\nReason: ${reason}\n\nRetry payment: ${retryUrl}\n\nDigital Heroes Print Ltd`;
      return { subject, html, text };
    }

    case 'invoice_ready': {
      const invoiceNumber = (data.invoiceNumber as string) || 'DH-INV-XXXX';
      const downloadUrl = (data.downloadUrl as string) || `${baseUrl}/account/orders/${orderNumber}`;
      const subject = `Tax Invoice Available: ${invoiceNumber} (Order ${orderNumber})`;
      const html = wrapLayout(
        `
        <h2 style="margin-top: 0; font-size: 18px; color: ${TEXT_DARK};">Your VAT Invoice is Ready</h2>
        <p style="color: ${TEXT_MUTED}; font-size: 13px; line-height: 1.6;">
          Your statutory UK VAT invoice for order <strong>${orderNumber}</strong> has been generated and is ready for download.
        </p>
        <div style="background-color: #F8FAFC; border: 1px solid ${BORDER_COLOR}; border-radius: 6px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0 0 6px 0; font-size: 12px; font-family: monospace;"><strong>Invoice Number:</strong> ${invoiceNumber}</p>
          <p style="margin: 0 0 6px 0; font-size: 12px; font-family: monospace;"><strong>Total (Inc. 20% VAT):</strong> ${total}</p>
          <p style="margin: 0; font-size: 12px; font-family: monospace;"><strong>Status:</strong> <span class="badge badge-paid">PAID</span></p>
        </div>
        <a href="${downloadUrl}" class="btn">Download Tax Invoice (PDF)</a>
        `,
        `VAT Invoice ${invoiceNumber} for order ${orderNumber} is ready.`
      );
      const text = `VAT Invoice Ready: ${invoiceNumber} for order ${orderNumber}\nTotal: ${total}\n\nDownload: ${downloadUrl}\n\nDigital Heroes Print Ltd`;
      return { subject, html, text };
    }

    case 'proof_ready': {
      const version = data.version || 1;
      const proofUrl = `${baseUrl}/account/orders/${orderNumber}/proofs`;
      const subject = `Proof Ready for Review (v${version}): Order ${orderNumber}`;
      const html = wrapLayout(
        `
        <h2 style="margin-top: 0; font-size: 18px; color: ${TEXT_DARK};">Pre-Press Proof Ready for Sign-Off (v${version})</h2>
        <p style="color: ${TEXT_MUTED}; font-size: 13px; line-height: 1.6;">
          Our prepress department has rendered your digital proof for order <strong>${orderNumber}</strong>. Please review trim lines, bleed margins, and text accuracy before we proceed to print.
        </p>
        <div style="background-color: #F8FAFC; border: 1px solid ${BORDER_COLOR}; border-radius: 6px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0 0 6px 0; font-size: 12px; font-family: monospace;"><strong>Order:</strong> ${orderNumber}</p>
          <p style="margin: 0; font-size: 12px; font-family: monospace;"><strong>Proof Version:</strong> v${version}</p>
        </div>
        <a href="${proofUrl}" class="btn">Inspect & Approve Proof</a>
        `,
        `Digital proof v${version} for order ${orderNumber} is ready for review.`
      );
      const text = `Proof Ready for Review (v${version}): Order ${orderNumber}\n\nReview & approve: ${proofUrl}\n\nDigital Heroes Print Ltd`;
      return { subject, html, text };
    }

    case 'changes_requested': {
      const version = data.version || 1;
      const feedback = (data.feedback as string) || 'Customer requested modifications to layout.';
      const subject = `Changes Requested: Proof v${version} - Order ${orderNumber}`;
      const html = wrapLayout(
        `
        <h2 style="margin-top: 0; font-size: 18px; color: ${TEXT_DARK};">Proof Revision Requested</h2>
        <p style="color: ${TEXT_MUTED}; font-size: 13px; line-height: 1.6;">
          Modifications were requested for order <strong>${orderNumber}</strong> (v${version}).
        </p>
        <div style="background-color: #F8FAFC; border: 1px solid ${BORDER_COLOR}; border-radius: 6px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0 0 6px 0; font-size: 12px; font-family: monospace;"><strong>Customer Notes:</strong></p>
          <p style="margin: 0; font-size: 12px; font-style: italic; color: #4B5563;">"${feedback}"</p>
        </div>
        <p style="font-size: 13px; color: ${TEXT_MUTED};">Our prepress technicians will revise the artwork and upload an updated v${Number(version) + 1} proof shortly.</p>
        <a href="${orderUrl}" class="btn">View Order Status</a>
        `,
        `Revision requested on proof for order ${orderNumber}.`
      );
      const text = `Changes Requested: Order ${orderNumber}\nNotes: ${feedback}\n\nOrder link: ${orderUrl}\n\nDigital Heroes Print Ltd`;
      return { subject, html, text };
    }

    case 'proof_approved': {
      const version = data.version || 1;
      const subject = `Proof Approved (v${version}): Order ${orderNumber} Scheduled for Press`;
      const html = wrapLayout(
        `
        <div style="text-align: center; margin-bottom: 24px;">
          <span class="badge badge-paid" style="font-size: 13px; padding: 6px 14px;">PROOF APPROVED</span>
        </div>
        <h2 style="margin-top: 0; font-size: 18px; color: ${TEXT_DARK}; text-align: center;">Production Sign-Off Received</h2>
        <p style="color: ${TEXT_MUTED}; font-size: 13px; line-height: 1.6;">
          Thank you for approving proof <strong>v${version}</strong> for order <strong>${orderNumber}</strong>. High-resolution RIP imposition files have been generated and dispatched to the press floor.
        </p>
        <div style="background-color: #F8FAFC; border: 1px solid ${BORDER_COLOR}; border-radius: 6px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0 0 6px 0; font-size: 12px; font-family: monospace;"><strong>Order:</strong> ${orderNumber}</p>
          <p style="margin: 0; font-size: 12px; font-family: monospace;"><strong>Current Stage:</strong> In Production</p>
        </div>
        <a href="${orderUrl}" class="btn">Track Production Progress</a>
        `,
        `Proof v${version} approved for order ${orderNumber}. Sent to press.`
      );
      const text = `Proof Approved (v${version}): Order ${orderNumber}\n\nTrack production: ${orderUrl}\n\nDigital Heroes Print Ltd`;
      return { subject, html, text };
    }

    case 'status_update': {
      const statusTitle = (data.statusTitle as string) || 'Production Update';
      const statusMessage = (data.statusMessage as string) || 'Your order has advanced to the next production stage.';
      const subject = `Status Update: Order ${orderNumber} - ${statusTitle}`;
      const html = wrapLayout(
        `
        <h2 style="margin-top: 0; font-size: 18px; color: ${TEXT_DARK};">Order Update: ${statusTitle}</h2>
        <p style="color: ${TEXT_MUTED}; font-size: 13px; line-height: 1.6;">
          ${statusMessage}
        </p>
        <div style="background-color: #F8FAFC; border: 1px solid ${BORDER_COLOR}; border-radius: 6px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0 0 6px 0; font-size: 12px; font-family: monospace;"><strong>Order Number:</strong> ${orderNumber}</p>
          <p style="margin: 0; font-size: 12px; font-family: monospace;"><strong>Updated Status:</strong> ${statusTitle}</p>
        </div>
        <a href="${orderUrl}" class="btn">View Live Status</a>
        `,
        `Update on order ${orderNumber}: ${statusTitle}`
      );
      const text = `Status Update: Order ${orderNumber}\n${statusTitle}\n${statusMessage}\n\nDetails: ${orderUrl}\n\nDigital Heroes Print Ltd`;
      return { subject, html, text };
    }

    case 'production_completed': {
      const trackingNumber = (data.trackingNumber as string) || 'DH-TRK-PENDING';
      const courierName = (data.courierName as string) || 'Tracked UK Courier';
      const subject = `Order Dispatched: ${orderNumber} is on its way!`;
      const html = wrapLayout(
        `
        <div style="text-align: center; margin-bottom: 24px;">
          <span class="badge badge-paid" style="font-size: 13px; padding: 6px 14px;">DISPATCHED & COMPLETED</span>
        </div>
        <h2 style="margin-top: 0; font-size: 18px; color: ${TEXT_DARK}; text-align: center;">Your Print Order Has Dispatched!</h2>
        <p style="color: ${TEXT_MUTED}; font-size: 13px; line-height: 1.6;">
          Manufacturing and final pre-dispatch inspection for order <strong>${orderNumber}</strong> are complete. Your package has been handed over to our courier partner.
        </p>
        <div style="background-color: #F8FAFC; border: 1px solid ${BORDER_COLOR}; border-radius: 6px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0 0 6px 0; font-size: 12px; font-family: monospace;"><strong>Courier:</strong> ${courierName}</p>
          <p style="margin: 0; font-size: 12px; font-family: monospace;"><strong>Consignment Ref:</strong> ${trackingNumber}</p>
        </div>
        <a href="${orderUrl}" class="btn">Track Consignment</a>
        `,
        `Order ${orderNumber} has been dispatched via ${courierName}.`
      );
      const text = `Order Dispatched: ${orderNumber}\nCourier: ${courierName}\nTracking: ${trackingNumber}\n\nDetails: ${orderUrl}\n\nDigital Heroes Print Ltd`;
      return { subject, html, text };
    }

    default: {
      const subject = `Update regarding your Digital Heroes Order ${orderNumber}`;
      const html = wrapLayout(
        `<p style="font-size: 13px;">There is a new update regarding your order ${orderNumber}.</p><a href="${orderUrl}" class="btn">View Order</a>`,
        `Update on order ${orderNumber}`
      );
      const text = `Update on order ${orderNumber}: ${orderUrl}`;
      return { subject, html, text };
    }
  }
}
