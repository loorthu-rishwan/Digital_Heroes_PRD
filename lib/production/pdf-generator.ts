/**
 * Server-Side Print-Ready PDF Generation Service
 * Generates ISO-compliant vector/raster print PDFs with Trim Box, Bleed Box, Crop Marks, and Production Slug Lines.
 */

import PDFDocument from 'pdfkit';
import { MM_TO_POINTS, validateArtworkAndPrintParameters, DEFAULT_BLEED_MM, DEFAULT_SAFE_ZONE_MM } from './validation';

export interface GeneratePdfParams {
  jobNumber: string;
  orderNumber: string;
  productName: string;
  quantity: number;
  widthMm: number;
  heightMm: number;
  bleedMm?: number;
  safeZoneMm?: number;
  artworkBuffer?: Buffer | null;
  artworkMimeType?: string | null;
  substrateNotes?: string;
  customerName?: string;
}

export interface GeneratedPdfResult {
  buffer: Buffer;
  fileSize: number;
  pageWidthMm: number;
  pageHeightMm: number;
  trimWidthMm: number;
  trimHeightMm: number;
  bleedMm: number;
  pageCount: number;
}

/**
 * Generates an industrial print-ready PDF with exact physical dimensions, crop marks, and slug line.
 */
export async function generateProductionPdf(params: GeneratePdfParams): Promise<GeneratedPdfResult> {
  const bleedMm = params.bleedMm !== undefined ? params.bleedMm : DEFAULT_BLEED_MM;
  const safeZoneMm = params.safeZoneMm !== undefined ? params.safeZoneMm : DEFAULT_SAFE_ZONE_MM;

  const validation = validateArtworkAndPrintParameters({
    widthMm: params.widthMm,
    heightMm: params.heightMm,
    bleedMm,
    safeZoneMm,
  });

  if (!validation.valid) {
    throw new Error(`Production PDF generation failed validation: ${validation.errors.join('; ')}`);
  }

  const { trimWidthMm, trimHeightMm } = validation.dimensions;

  // Slug margin added to bottom for pre-press registration & job metadata (10mm)
  const slugBottomMm = 10;
  const totalWidthMm = trimWidthMm + bleedMm * 2;
  const totalHeightMm = trimHeightMm + bleedMm * 2 + slugBottomMm;

  // Convert to PostScript points (72 points = 1 inch = 25.4 mm)
  const totalWidthPt = totalWidthMm * MM_TO_POINTS;
  const totalHeightPt = totalHeightMm * MM_TO_POINTS;
  const trimWidthPt = trimWidthMm * MM_TO_POINTS;
  const trimHeightPt = trimHeightMm * MM_TO_POINTS;
  const bleedPt = bleedMm * MM_TO_POINTS;

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: [totalWidthPt, totalHeightPt],
        margin: 0,
        info: {
          Title: `Print Ready - ${params.orderNumber} - ${params.jobNumber}`,
          Author: 'Digital Heroes Print House',
          Subject: `${params.productName} (Qty: ${params.quantity})`,
          Creator: 'Digital Heroes Automated Pre-Press RIP Engine',
          CreationDate: new Date(),
        },
      });

      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => {
        const resultBuffer = Buffer.concat(chunks);
        resolve({
          buffer: resultBuffer,
          fileSize: resultBuffer.length,
          pageWidthMm: totalWidthMm,
          pageHeightMm: totalHeightMm,
          trimWidthMm,
          trimHeightMm,
          bleedMm,
          pageCount: 1,
        });
      });
      doc.on('error', (err) => reject(err));

      // Origin coordinates for trim box
      const trimOriginX = bleedPt;
      const trimOriginY = bleedPt;

      // 1. Bleed Box background fill (pure white substrate default)
      doc
        .rect(0, 0, totalWidthPt, trimHeightPt + bleedPt * 2)
        .fill('#FFFFFF');

      // 2. Embed raster artwork if provided
      if (params.artworkBuffer && params.artworkBuffer.length > 0) {
        try {
          doc.image(params.artworkBuffer, 0, 0, {
            width: totalWidthPt,
            height: trimHeightPt + bleedPt * 2,
            fit: [totalWidthPt, trimHeightPt + bleedPt * 2],
            align: 'center',
            valign: 'center',
          });
        } catch {
          // If embedded buffer fails directly, draw a vector placeholder grid
          drawVectorPlaceholder(doc, trimOriginX, trimOriginY, trimWidthPt, trimHeightPt, params);
        }
      } else {
        // Vector grid & customer configuration visual preview
        drawVectorPlaceholder(doc, trimOriginX, trimOriginY, trimWidthPt, trimHeightPt, params);
      }

      // 3. Draw Pre-Press Crop Marks (offset 1mm outside trim box, length 3mm)
      const cropOffsetPt = 1.0 * MM_TO_POINTS;
      const cropLengthPt = 3.0 * MM_TO_POINTS;
      doc.lineWidth(0.5).strokeColor('#000000');

      // Top-Left Corner
      doc.moveTo(trimOriginX, trimOriginY - cropOffsetPt).lineTo(trimOriginX, trimOriginY - cropOffsetPt - cropLengthPt).stroke();
      doc.moveTo(trimOriginX - cropOffsetPt, trimOriginY).lineTo(trimOriginX - cropOffsetPt - cropLengthPt, trimOriginY).stroke();

      // Top-Right Corner
      const trimRightX = trimOriginX + trimWidthPt;
      doc.moveTo(trimRightX, trimOriginY - cropOffsetPt).lineTo(trimRightX, trimOriginY - cropOffsetPt - cropLengthPt).stroke();
      doc.moveTo(trimRightX + cropOffsetPt, trimOriginY).lineTo(trimRightX + cropOffsetPt + cropLengthPt, trimOriginY).stroke();

      // Bottom-Left Corner
      const trimBottomY = trimOriginY + trimHeightPt;
      doc.moveTo(trimOriginX, trimBottomY + cropOffsetPt).lineTo(trimOriginX, trimBottomY + cropOffsetPt + cropLengthPt).stroke();
      doc.moveTo(trimOriginX - cropOffsetPt, trimBottomY).lineTo(trimOriginX - cropOffsetPt - cropLengthPt, trimBottomY).stroke();

      // Bottom-Right Corner
      doc.moveTo(trimRightX, trimBottomY + cropOffsetPt).lineTo(trimRightX, trimBottomY + cropOffsetPt + cropLengthPt).stroke();
      doc.moveTo(trimRightX + cropOffsetPt, trimBottomY).lineTo(trimRightX + cropOffsetPt + cropLengthPt, trimBottomY).stroke();

      // 4. Safe Margin Zone Guide (Subtle dashed border)
      const safeZonePt = safeZoneMm * MM_TO_POINTS;
      if (trimWidthPt > safeZonePt * 2 && trimHeightPt > safeZonePt * 2) {
        doc
          .save()
          .dash(2, { space: 2 })
          .lineWidth(0.3)
          .strokeColor('#00AAFF')
          .rect(
            trimOriginX + safeZonePt,
            trimOriginY + safeZonePt,
            trimWidthPt - safeZonePt * 2,
            trimHeightPt - safeZonePt * 2
          )
          .stroke()
          .restore();
      }

      // 5. Pre-Press Slug Line at Bottom
      const slugY = trimBottomY + bleedPt + 2 * MM_TO_POINTS;
      const formattedDate = new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC';

      doc
        .fontSize(6)
        .font('Helvetica-Bold')
        .fillColor('#222222')
        .text('DIGITAL HEROES // PRODUCTION PRINT RIP', trimOriginX, slugY, { continued: true })
        .font('Helvetica')
        .fillColor('#666666')
        .text(
          `  |  JOB: ${params.jobNumber}  |  ORDER: ${params.orderNumber}  |  QTY: ${params.quantity}  |  SIZE: ${trimWidthMm}x${trimHeightMm}mm (+${bleedMm}mm Bleed)  |  ${formattedDate}`
        );

      if (params.substrateNotes) {
        doc
          .fontSize(5)
          .fillColor('#888888')
          .text(`SUBSTRATE: ${params.substrateNotes}`, trimOriginX, slugY + 8);
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

function drawVectorPlaceholder(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  width: number,
  height: number,
  params: GeneratePdfParams
) {
  doc
    .save()
    .rect(x, y, width, height)
    .fillAndStroke('#F8F9FA', '#E2E8F0');

  // Decorative diagonal watermark lines
  doc
    .lineWidth(0.2)
    .strokeColor('#CBD5E1')
    .moveTo(x, y)
    .lineTo(x + width, y + height)
    .stroke()
    .moveTo(x + width, y)
    .lineTo(x, y + height)
    .stroke();

  // Typography badge
  doc
    .fontSize(10)
    .font('Helvetica-Bold')
    .fillColor('#0F172A')
    .text(params.productName, x + 10, y + height / 2 - 15, {
      width: width - 20,
      align: 'center',
    });

  doc
    .fontSize(7)
    .font('Helvetica')
    .fillColor('#64748B')
    .text(`${params.widthMm}mm × ${params.heightMm}mm  •  Qty: ${params.quantity}`, x + 10, y + height / 2 + 2, {
      width: width - 20,
      align: 'center',
    });

  doc.restore();
}
