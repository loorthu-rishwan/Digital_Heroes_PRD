/**
 * Server-Side High-Resolution 300 DPI PNG Generator
 * Uses Sharp for high-fidelity raster composition, transparent backgrounds, bleed extension, and cut contour layers.
 */

import sharp from 'sharp';
import { validateArtworkAndPrintParameters, DEFAULT_BLEED_MM, DEFAULT_SAFE_ZONE_MM } from './validation';

export interface GeneratePngParams {
  jobNumber: string;
  orderNumber: string;
  productName: string;
  widthMm: number;
  heightMm: number;
  bleedMm?: number;
  safeZoneMm?: number;
  dpi?: number;
  transparentBackground?: boolean;
  withCutContour?: boolean;
  artworkBuffer?: Buffer | null;
}

export interface GeneratedPngResult {
  buffer: Buffer;
  fileSize: number;
  widthPx: number;
  heightPx: number;
  dpi: number;
  trimWidthMm: number;
  trimHeightMm: number;
  bleedMm: number;
}

/**
 * Generates an uncompressed or high-quality 300 DPI PNG buffer conforming to industrial print specs.
 */
export async function generateProductionPng(params: GeneratePngParams): Promise<GeneratedPngResult> {
  const bleedMm = params.bleedMm !== undefined ? params.bleedMm : DEFAULT_BLEED_MM;
  const safeZoneMm = params.safeZoneMm !== undefined ? params.safeZoneMm : DEFAULT_SAFE_ZONE_MM;
  const dpi = params.dpi && params.dpi > 0 ? params.dpi : 300;

  const validation = validateArtworkAndPrintParameters({
    widthMm: params.widthMm,
    heightMm: params.heightMm,
    bleedMm,
    safeZoneMm,
    dpi,
  });

  if (!validation.valid) {
    throw new Error(`Production PNG generation failed validation: ${validation.errors.join('; ')}`);
  }

  const { pixelWidthAt300Dpi, pixelHeightAt300Dpi, trimWidthMm, trimHeightMm } = validation.dimensions;

  // Trim pixel offsets
  const bleedPxX = Math.round(bleedMm * (dpi / 25.4));
  const bleedPxY = Math.round(bleedMm * (dpi / 25.4));
  const trimPxW = pixelWidthAt300Dpi - bleedPxX * 2;
  const trimPxH = pixelHeightAt300Dpi - bleedPxY * 2;

  let outputBuffer: Buffer;

  if (params.artworkBuffer && params.artworkBuffer.length > 0) {
    // Resize customer artwork buffer to match target print dimensions while preserving aspect ratio
    const resizedArtwork = await sharp(params.artworkBuffer)
      .resize(pixelWidthAt300Dpi, pixelHeightAt300Dpi, {
        fit: 'contain',
        background: params.transparentBackground
          ? { r: 0, g: 0, b: 0, alpha: 0 }
          : { r: 255, g: 255, b: 255, alpha: 1 },
      })
      .png()
      .toBuffer();

    if (params.withCutContour) {
      // Composite a 1px optical registration cut-contour line (Magenta #FF00FF) around the trim perimeter
      const contourSvg = Buffer.from(`
        <svg width="${pixelWidthAt300Dpi}" height="${pixelHeightAt300Dpi}" xmlns="http://www.w3.org/2000/svg">
          <rect x="${bleedPxX}" y="${bleedPxY}" width="${trimPxW}" height="${trimPxH}" 
                fill="none" stroke="#FF00FF" stroke-width="2" stroke-dasharray="4,2" />
        </svg>
      `);

      outputBuffer = await sharp(resizedArtwork)
        .composite([{ input: contourSvg, top: 0, left: 0 }])
        .withMetadata({ density: dpi })
        .png({ compressionLevel: 9 })
        .toBuffer();
    } else {
      outputBuffer = await sharp(resizedArtwork)
        .withMetadata({ density: dpi })
        .png({ compressionLevel: 9 })
        .toBuffer();
    }
  } else {
    // Generate clean SVG vector rasterization matching exact print specs
    const bgFill = params.transparentBackground ? 'none' : '#FFFFFF';
    const svgContent = `
      <svg width="${pixelWidthAt300Dpi}" height="${pixelHeightAt300Dpi}" viewBox="0 0 ${pixelWidthAt300Dpi} ${pixelHeightAt300Dpi}" xmlns="http://www.w3.org/2000/svg">
        <rect width="${pixelWidthAt300Dpi}" height="${pixelHeightAt300Dpi}" fill="${bgFill}" />
        
        <!-- Trim Border (Light Grey) -->
        <rect x="${bleedPxX}" y="${bleedPxY}" width="${trimPxW}" height="${trimPxH}" 
              fill="#F8FAFC" stroke="#94A3B8" stroke-width="2" />
              
        <!-- Optional Cut Contour Magenta Line -->
        ${
          params.withCutContour
            ? `<rect x="${bleedPxX}" y="${bleedPxY}" width="${trimPxW}" height="${trimPxH}" fill="none" stroke="#FF00FF" stroke-width="2" />`
            : ''
        }

        <!-- Information Typography -->
        <text x="${pixelWidthAt300Dpi / 2}" y="${pixelHeightAt300Dpi / 2 - 30}" 
              font-family="Arial, sans-serif" font-size="${Math.max(24, Math.round(pixelWidthAt300Dpi * 0.04))}" 
              font-weight="bold" fill="#0F172A" text-anchor="middle">
          ${escapeXml(params.productName)}
        </text>

        <text x="${pixelWidthAt300Dpi / 2}" y="${pixelHeightAt300Dpi / 2 + 30}" 
              font-family="Arial, sans-serif" font-size="${Math.max(16, Math.round(pixelWidthAt300Dpi * 0.025))}" 
              fill="#475569" text-anchor="middle">
          ${trimWidthMm}mm × ${trimHeightMm}mm  •  300 DPI  •  ${params.jobNumber}
        </text>
      </svg>
    `;

    outputBuffer = await sharp(Buffer.from(svgContent))
      .withMetadata({ density: dpi })
      .png({ compressionLevel: 9 })
      .toBuffer();
  }

  return {
    buffer: outputBuffer,
    fileSize: outputBuffer.length,
    widthPx: pixelWidthAt300Dpi,
    heightPx: pixelHeightAt300Dpi,
    dpi,
    trimWidthMm,
    trimHeightMm,
    bleedMm,
  };
}

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case '\'':
        return '&apos;';
      case '"':
        return '&quot;';
      default:
        return c;
    }
  });
}
