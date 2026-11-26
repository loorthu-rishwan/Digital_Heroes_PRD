/**
 * Pre-Press & Production Dimension / Artwork Validator
 * Enforces industrial print tolerances: Bleed, Trim, Safe Zones, and 300 DPI pixel math.
 */

import { ProductionValidationResult } from '@/types/production';

export interface ValidationParams {
  widthMm: number;
  heightMm: number;
  bleedMm?: number;
  safeZoneMm?: number;
  dpi?: number;
  minWidthMm?: number;
  maxWidthMm?: number;
  minHeightMm?: number;
  maxHeightMm?: number;
}

export const MM_TO_INCH = 1 / 25.4;
export const MM_TO_POINTS = 72 / 25.4; // 1 mm in PDF points (~2.8346 pt)
export const DEFAULT_PRODUCTION_DPI = 300;
export const DEFAULT_BLEED_MM = 2.0;
export const DEFAULT_SAFE_ZONE_MM = 3.0;

/**
 * Validates print dimensions and calculates precise production boxes (Trim, Bleed, Safe Zone, and Pixels at 300 DPI).
 */
export function validateArtworkAndPrintParameters(params: ValidationParams): ProductionValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const widthMm = Number(params.widthMm);
  const heightMm = Number(params.heightMm);
  const bleedMm = params.bleedMm !== undefined ? Number(params.bleedMm) : DEFAULT_BLEED_MM;
  const safeZoneMm = params.safeZoneMm !== undefined ? Number(params.safeZoneMm) : DEFAULT_SAFE_ZONE_MM;
  const dpi = params.dpi && params.dpi > 0 ? Number(params.dpi) : DEFAULT_PRODUCTION_DPI;

  const minW = params.minWidthMm || 10;
  const maxW = params.maxWidthMm || 2500;
  const minH = params.minHeightMm || 10;
  const maxH = params.maxHeightMm || 2500;

  // 1. Physical dimension validity
  if (isNaN(widthMm) || widthMm <= 0) {
    errors.push(`Invalid physical trim width: ${params.widthMm}mm. Must be greater than 0.`);
  } else if (widthMm < minW) {
    errors.push(`Trim width ${widthMm}mm is below the minimum machine constraint of ${minW}mm.`);
  } else if (widthMm > maxW) {
    errors.push(`Trim width ${widthMm}mm exceeds maximum media bed limit of ${maxW}mm.`);
  }

  if (isNaN(heightMm) || heightMm <= 0) {
    errors.push(`Invalid physical trim height: ${params.heightMm}mm. Must be greater than 0.`);
  } else if (heightMm < minH) {
    errors.push(`Trim height ${heightMm}mm is below the minimum machine constraint of ${minH}mm.`);
  } else if (heightMm > maxH) {
    errors.push(`Trim height ${heightMm}mm exceeds maximum media bed limit of ${maxH}mm.`);
  }

  // 2. Bleed tolerances
  if (isNaN(bleedMm) || bleedMm < 0) {
    errors.push(`Bleed margin cannot be negative (${bleedMm}mm provided).`);
  } else if (bleedMm > 20) {
    warnings.push(`Unusually large bleed margin specified (${bleedMm}mm). Standard print bleed is 2–3mm.`);
  }

  // 3. Safe Zone tolerances
  if (isNaN(safeZoneMm) || safeZoneMm < 0) {
    errors.push(`Safe zone margin cannot be negative (${safeZoneMm}mm provided).`);
  } else if (widthMm > 0 && safeZoneMm * 2 >= widthMm) {
    errors.push(`Safe zone (${safeZoneMm * 2}mm total) exceeds or matches width (${widthMm}mm). No printable safe area.`);
  }

  // Calculate box dimensions
  const validWidth = Math.max(widthMm || 0, 1);
  const validHeight = Math.max(heightMm || 0, 1);
  const validBleed = Math.max(bleedMm || 0, 0);

  const bleedWidthMm = Number((validWidth + validBleed * 2).toFixed(2));
  const bleedHeightMm = Number((validHeight + validBleed * 2).toFixed(2));

  // Pixel calculations at target DPI: round(mm * (DPI / 25.4))
  const pixelWidthAt300Dpi = Math.round(bleedWidthMm * MM_TO_INCH * dpi);
  const pixelHeightAt300Dpi = Math.round(bleedHeightMm * MM_TO_INCH * dpi);

  const aspectRatio = Number((validWidth / validHeight).toFixed(4));

  if (aspectRatio > 20 || aspectRatio < 0.05) {
    warnings.push(`Extreme aspect ratio (${aspectRatio}) detected. Verify customer design orientation.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    dimensions: {
      trimWidthMm: validWidth,
      trimHeightMm: validHeight,
      bleedMm: validBleed,
      bleedWidthMm,
      bleedHeightMm,
      safeZoneMm: Math.max(safeZoneMm || 0, 0),
      targetDpi: dpi,
      pixelWidthAt300Dpi,
      pixelHeightAt300Dpi,
      aspectRatio,
    },
  };
}
