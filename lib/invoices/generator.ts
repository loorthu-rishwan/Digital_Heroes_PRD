/**
 * Professional UK Statutory VAT Invoice Generator
 * Generates ISO A4 PDF invoices with full tax breakdown and company details using PDFKit.
 */

import PDFDocument from 'pdfkit';

export interface InvoiceLineItem {
  description: string;
  productName?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface InvoiceCustomerInfo {
  fullName: string;
  company?: string | null;
  email?: string | null;
  phone?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state?: string | null;
  postalCode: string;
  country: string;
}

export interface InvoicePdfData {
  invoiceNumber: string;
  orderNumber: string;
  invoiceDate: string;
  paymentMethod?: string;
  transactionId?: string;
  currency?: string;
  status?: string;
  customer: InvoiceCustomerInfo;
  items: InvoiceLineItem[];
  subtotal: number;
  discount?: number;
  tax: number;
  shipping?: number;
  total: number;
}

/**
 * Company details for UK VAT statutory compliance
 */
export const COMPANY_DETAILS = {
  legalName: 'Digital Heroes Print Ltd',
  tradingName: 'Digital Heroes',
  addressLine1: 'Unit 4, Studio Print Works',
  addressLine2: 'Printmaker Way',
  city: 'Manchester',
  postalCode: 'M1 1DH',
  country: 'United Kingdom',
  companyNumber: '12984021',
  vatNumber: 'GB 492 8812 34',
  email: 'billing@digitalheroes.example',
  phone: '+44 161 555 0199',
  website: 'https://digitalheroes.example',
};

/**
 * Formats a currency amount into GBP representation
 */
function formatGbp(amount: number): string {
  return `£${amount.toFixed(2)}`;
}

/**
 * Generates an authoritative VAT invoice PDF buffer.
 */
export async function generateInvoicePdf(data: InvoicePdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      // Standard A4 dimensions in PostScript points: 595.28 x 841.89
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        info: {
          Title: `Tax Invoice - ${data.invoiceNumber}`,
          Author: COMPANY_DETAILS.legalName,
          Subject: `VAT Invoice for Order ${data.orderNumber}`,
          Keywords: 'Invoice, VAT, Print, Digital Heroes',
          CreationDate: new Date(),
        },
      });

      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      const pageWidth = 595.28;
      const leftMargin = 40;
      const rightMargin = pageWidth - 40;
      const printableWidth = rightMargin - leftMargin;

      // ------------------------------------------------------------------------
      // 1. TOP HEADER & BRANDING
      // ------------------------------------------------------------------------
      // Top accent bar
      doc.rect(leftMargin, 35, printableWidth, 4).fill('#FF5500');

      // Title & Tagline
      doc
        .fontSize(22)
        .font('Helvetica-Bold')
        .fillColor('#111827')
        .text('DIGITAL HEROES', leftMargin, 55);

      doc
        .fontSize(8)
        .font('Helvetica')
        .fillColor('#6B7280')
        .text('COMMERCIAL PRINT & PRODUCTION HOUSE', leftMargin, 82);

      // VAT INVOICE Label
      doc
        .fontSize(16)
        .font('Helvetica-Bold')
        .fillColor('#111827')
        .text('TAX INVOICE', rightMargin - 150, 55, { width: 150, align: 'right' });

      // Company info right aligned
      doc
        .fontSize(8)
        .font('Helvetica')
        .fillColor('#4B5563')
        .text(COMPANY_DETAILS.legalName, rightMargin - 220, 78, { width: 220, align: 'right' })
        .text(`${COMPANY_DETAILS.addressLine1}, ${COMPANY_DETAILS.city} ${COMPANY_DETAILS.postalCode}`, {
          width: 220,
          align: 'right',
        })
        .text(`VAT Reg: ${COMPANY_DETAILS.vatNumber} | Co: ${COMPANY_DETAILS.companyNumber}`, {
          width: 220,
          align: 'right',
        })
        .text(COMPANY_DETAILS.email, { width: 220, align: 'right' });

      // Divider
      doc
        .strokeColor('#E5E7EB')
        .lineWidth(1)
        .moveTo(leftMargin, 125)
        .lineTo(rightMargin, 125)
        .stroke();

      // ------------------------------------------------------------------------
      // 2. INVOICE META & CUSTOMER DETAILS
      // ------------------------------------------------------------------------
      const detailsTop = 138;

      // Left column: BILL TO
      doc
        .fontSize(8)
        .font('Helvetica-Bold')
        .fillColor('#9CA3AF')
        .text('INVOICE TO', leftMargin, detailsTop);

      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .fillColor('#111827')
        .text(data.customer.fullName || 'Valued Customer', leftMargin, detailsTop + 14);

      let currentCustomerY = detailsTop + 28;
      doc.fontSize(8).font('Helvetica').fillColor('#4B5563');

      if (data.customer.company) {
        doc.text(data.customer.company, leftMargin, currentCustomerY);
        currentCustomerY += 12;
      }

      if (data.customer.addressLine1) {
        doc.text(data.customer.addressLine1, leftMargin, currentCustomerY);
        currentCustomerY += 12;
      }

      if (data.customer.addressLine2) {
        doc.text(data.customer.addressLine2, leftMargin, currentCustomerY);
        currentCustomerY += 12;
      }

      const cityStateZip = [data.customer.city, data.customer.state, data.customer.postalCode]
        .filter(Boolean)
        .join(', ');
      if (cityStateZip) {
        doc.text(cityStateZip, leftMargin, currentCustomerY);
        currentCustomerY += 12;
      }

      doc.text(data.customer.country || 'United Kingdom', leftMargin, currentCustomerY);
      currentCustomerY += 12;

      if (data.customer.email) {
        doc.text(data.customer.email, leftMargin, currentCustomerY);
      }

      // Right column: INVOICE REFERENCE BLOCK
      const metaRightX = rightMargin - 220;
      doc
        .fontSize(8)
        .font('Helvetica-Bold')
        .fillColor('#9CA3AF')
        .text('INVOICE DETAILS', metaRightX, detailsTop);

      const metaRow = (label: string, val: string, yPos: number, isBadge = false) => {
        doc.fontSize(8).font('Helvetica').fillColor('#6B7280').text(label, metaRightX, yPos);
        if (isBadge) {
          doc
            .fontSize(8)
            .font('Helvetica-Bold')
            .fillColor('#059669')
            .text(val, rightMargin - 110, yPos, { width: 110, align: 'right' });
        } else {
          doc
            .fontSize(8)
            .font('Helvetica-Bold')
            .fillColor('#111827')
            .text(val, rightMargin - 110, yPos, { width: 110, align: 'right' });
        }
      };

      metaRow('Invoice Number:', data.invoiceNumber, detailsTop + 14);
      metaRow('Invoice Date:', data.invoiceDate, detailsTop + 27);
      metaRow('Order Reference:', data.orderNumber, detailsTop + 40);
      metaRow('Payment Status:', (data.status || 'PAID').toUpperCase(), detailsTop + 53, true);
      metaRow('Payment Method:', data.paymentMethod || 'Credit/Debit Card (Stripe)', detailsTop + 66);
      if (data.transactionId) {
        metaRow('Tx Reference:', data.transactionId.substring(0, 18), detailsTop + 79);
      }

      // ------------------------------------------------------------------------
      // 3. LINE ITEMS TABLE
      // ------------------------------------------------------------------------
      const tableTop = 235;

      // Header background
      doc.rect(leftMargin, tableTop, printableWidth, 22).fill('#F3F4F6');

      // Header titles
      doc
        .fontSize(8)
        .font('Helvetica-Bold')
        .fillColor('#374151')
        .text('ITEM / SPECIFICATION', leftMargin + 10, tableTop + 6)
        .text('QTY', rightMargin - 190, tableTop + 6, { width: 40, align: 'center' })
        .text('UNIT PRICE', rightMargin - 130, tableTop + 6, { width: 60, align: 'right' })
        .text('TOTAL (NET)', rightMargin - 60, tableTop + 6, { width: 50, align: 'right' });

      let currentItemY = tableTop + 26;

      for (let i = 0; i < data.items.length; i++) {
        const item = data.items[i];
        const isEven = i % 2 === 1;

        if (isEven) {
          doc.rect(leftMargin, currentItemY - 2, printableWidth, 24).fill('#F9FAFB');
        }

        doc
          .fontSize(8)
          .font('Helvetica-Bold')
          .fillColor('#111827')
          .text(item.productName || item.description, leftMargin + 10, currentItemY, {
            width: printableWidth - 210,
          });

        if (item.productName && item.description && item.description !== item.productName) {
          doc
            .fontSize(7)
            .font('Helvetica')
            .fillColor('#6B7280')
            .text(item.description, leftMargin + 10, currentItemY + 10, {
              width: printableWidth - 210,
            });
        }

        doc
          .fontSize(8)
          .font('Helvetica')
          .fillColor('#374151')
          .text(item.quantity.toLocaleString(), rightMargin - 190, currentItemY + 2, {
            width: 40,
            align: 'center',
          })
          .text(formatGbp(item.unitPrice), rightMargin - 130, currentItemY + 2, {
            width: 60,
            align: 'right',
          })
          .font('Helvetica-Bold')
          .text(formatGbp(item.lineTotal), rightMargin - 60, currentItemY + 2, {
            width: 50,
            align: 'right',
          });

        currentItemY += 24;
      }

      // Bottom border of table
      doc
        .strokeColor('#E5E7EB')
        .lineWidth(1)
        .moveTo(leftMargin, currentItemY + 4)
        .lineTo(rightMargin, currentItemY + 4)
        .stroke();

      // ------------------------------------------------------------------------
      // 4. FINANCIAL SUMMARY BLOCK
      // ------------------------------------------------------------------------
      const summaryStartY = currentItemY + 16;
      const summaryLabelX = rightMargin - 200;

      const summaryLine = (label: string, value: string, yPos: number, isBold = false) => {
        doc
          .fontSize(8)
          .font(isBold ? 'Helvetica-Bold' : 'Helvetica')
          .fillColor('#4B5563')
          .text(label, summaryLabelX, yPos);

        doc
          .fontSize(8)
          .font(isBold ? 'Helvetica-Bold' : 'Helvetica')
          .fillColor('#111827')
          .text(value, rightMargin - 80, yPos, { width: 70, align: 'right' });
      };

      let sumY = summaryStartY;
      summaryLine('Subtotal (Net):', formatGbp(data.subtotal), sumY);
      sumY += 14;

      if (data.discount && data.discount > 0) {
        summaryLine('Volume Savings:', `-${formatGbp(data.discount)}`, sumY);
        sumY += 14;
      }

      summaryLine('UK VAT (20.0%):', formatGbp(data.tax), sumY);
      sumY += 14;

      const shippingVal = data.shipping && data.shipping > 0 ? formatGbp(data.shipping) : 'FREE';
      summaryLine('Tracked Delivery:', shippingVal, sumY);
      sumY += 18;

      // Grand Total Highlight
      doc
        .rect(summaryLabelX - 10, sumY - 4, rightMargin - summaryLabelX + 15, 26)
        .fill('#F3F4F6');

      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .fillColor('#111827')
        .text('GRAND TOTAL (INC VAT):', summaryLabelX, sumY + 3);

      doc
        .fontSize(11)
        .font('Helvetica-Bold')
        .fillColor('#FF5500')
        .text(formatGbp(data.total), rightMargin - 85, sumY + 2, { width: 75, align: 'right' });

      sumY += 34;
      summaryLine('Amount Paid:', formatGbp(data.total), sumY, true);
      sumY += 14;
      summaryLine('Balance Outstanding:', '£0.00', sumY);

      // ------------------------------------------------------------------------
      // 5. FOOTER STATUTORY NOTICE & ACCREDITATIONS
      // ------------------------------------------------------------------------
      const footerY = 740;

      doc
        .strokeColor('#E5E7EB')
        .lineWidth(1)
        .moveTo(leftMargin, footerY)
        .lineTo(rightMargin, footerY)
        .stroke();

      doc
        .fontSize(7)
        .font('Helvetica-Bold')
        .fillColor('#4B5563')
        .text('PAYMENT CONFIRMATION & TERMS', leftMargin, footerY + 10);

      doc
        .fontSize(7)
        .font('Helvetica')
        .fillColor('#6B7280')
        .text(
          'Payment has been received with thanks. Digital Heroes Print Ltd is registered in England and Wales. ' +
            'Standard commercial terms and preflight production conditions apply to this work order. ' +
            'For billing questions or corporate account support, please email billing@digitalheroes.example.',
          leftMargin,
          footerY + 22,
          { width: printableWidth, lineGap: 2 }
        );

      doc
        .fontSize(7)
        .font('Helvetica')
        .fillColor('#9CA3AF')
        .text(
          `Page 1 of 1  •  Tax Point: ${data.invoiceDate}  •  Auth Ref: ${data.invoiceNumber}`,
          leftMargin,
          footerY + 54,
          { width: printableWidth, align: 'center' }
        );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
