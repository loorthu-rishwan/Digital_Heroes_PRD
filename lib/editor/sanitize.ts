/**
 * Digital Heroes SVG & File Upload Sanitizer
 * Strips XSS vectors, scripts, and event handlers from SVG markup.
 * Validates uploaded file types, sizes, and MIME constraints.
 */

export const MAX_UPLOAD_SIZE_BYTES = 15 * 1024 * 1024; // 15 Megabytes

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml',
] as const;

/**
 * Validates an uploaded file prior to reading or storing.
 */
export function validateUploadedFile(file: { name: string; size: number; type: string }): {
  valid: boolean;
  error?: string;
  isSvg?: boolean;
} {
  if (!file) {
    return { valid: false, error: 'No file was provided.' };
  }

  // 1. File size check
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File size (${sizeMb}MB) exceeds the 15MB limit. Please optimize or downscale your artwork.`,
    };
  }

  // 2. MIME type verification
  const lowerType = file.type.toLowerCase();
  const lowerName = file.name.toLowerCase();

  const isSvg =
    lowerType === 'image/svg+xml' || lowerName.endsWith('.svg');

  const isAllowedImage =
    ALLOWED_IMAGE_MIME_TYPES.includes(lowerType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]) ||
    lowerName.endsWith('.png') ||
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.webp') ||
    lowerName.endsWith('.svg');

  if (!isAllowedImage) {
    if (lowerName.endsWith('.pdf') || lowerType === 'application/pdf') {
      return {
        valid: false,
        error:
          'PDF artwork is accepted for offline pre-press proofing, but direct in-browser canvas editing requires a high-resolution PNG, JPEG, or vector SVG export.',
      };
    }
    if (lowerName.endsWith('.ai') || lowerName.endsWith('.eps')) {
      return {
        valid: false,
        error:
          'Adobe Illustrator (.ai/.eps) files require conversion to SVG or high-resolution PNG before direct canvas placement.',
      };
    }
    return {
      valid: false,
      error: 'Unsupported format. Please upload a high-resolution PNG, JPEG, WebP, or SVG file.',
    };
  }

  return { valid: true, isSvg };
}

/**
 * Sanitizes an SVG string removing script tags, inline event attributes,
 * and dangerous xlink:href javascript: URIs.
 */
export function sanitizeSvgString(rawSvg: string): string {
  if (!rawSvg || typeof rawSvg !== 'string') {
    return '';
  }

  let cleaned = rawSvg;

  // 1. Remove <script> tags and contents (case-insensitive, multi-line)
  cleaned = cleaned.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

  // 2. Remove standard inline event attributes (onload, onerror, onclick, etc.)
  cleaned = cleaned.replace(/\s+on[a-z]+\s*=\s*(["'][^"']*["']|[^\s>]+)/gi, '');

  // 3. Remove javascript: links in href or xlink:href
  cleaned = cleaned.replace(/(href|xlink:href)\s*=\s*["']\s*javascript:[^"']*["']/gi, '');

  // 4. Remove dangerous XML external entity / DTD declarations
  cleaned = cleaned.replace(/<!DOCTYPE[^>]*>/gi, '');
  cleaned = cleaned.replace(/<!ENTITY[^>]*>/gi, '');

  // 5. Ensure svg root element exists
  if (!cleaned.includes('<svg') || !cleaned.includes('</svg>')) {
    throw new Error('Invalid SVG markup: missing root <svg> tags.');
  }

  return cleaned;
}
