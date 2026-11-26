/**
 * Digital Heroes Canvas & Physical Dimension Conversion Math
 * Converts physical millimeters to screen display pixels and calculates resolution DPI.
 */

// Standard CSS screen density: 96 pixels per inch
export const SCREEN_DPI = 96;
export const MM_PER_INCH = 25.4;
export const PIXELS_PER_MM = SCREEN_DPI / MM_PER_INCH; // ~3.779527 px per mm

/**
 * Converts millimeters to screen display pixels at standard CSS DPI.
 */
export function mmToPixels(mm: number, dpi: number = SCREEN_DPI): number {
  return Number(((mm / MM_PER_INCH) * dpi).toFixed(2));
}

/**
 * Converts screen display pixels to physical millimeters.
 */
export function pixelsToMm(pixels: number, dpi: number = SCREEN_DPI): number {
  return Number(((pixels / dpi) * MM_PER_INCH).toFixed(2));
}

/**
 * Calculates the bounding box in pixels including the trim area and bleed area.
 */
export function calculateCanvasPixelDimensions(
  widthMm: number,
  heightMm: number,
  bleedMm: number = 2.0
): {
  totalWidthPx: number;
  totalHeightPx: number;
  trimWidthPx: number;
  trimHeightPx: number;
  bleedWidthPx: number;
  bleedOffsetPx: number;
} {
  const trimWidthPx = mmToPixels(widthMm);
  const trimHeightPx = mmToPixels(heightMm);
  const bleedOffsetPx = mmToPixels(bleedMm);

  // Total canvas includes bleed on all 4 edges (left, right, top, bottom)
  const totalWidthPx = trimWidthPx + bleedOffsetPx * 2;
  const totalHeightPx = trimHeightPx + bleedOffsetPx * 2;

  return {
    totalWidthPx,
    totalHeightPx,
    trimWidthPx,
    trimHeightPx,
    bleedWidthPx: bleedOffsetPx * 2,
    bleedOffsetPx,
  };
}

/**
 * Calculates the optimal zoom level to fit the entire canvas inside the viewport with padding.
 */
export function calculateFitZoom(
  canvasWidthPx: number,
  canvasHeightPx: number,
  viewportWidthPx: number,
  viewportHeightPx: number,
  paddingPx: number = 48
): number {
  if (canvasWidthPx <= 0 || canvasHeightPx <= 0 || viewportWidthPx <= 0 || viewportHeightPx <= 0) {
    return 1.0;
  }

  const availableWidth = Math.max(100, viewportWidthPx - paddingPx * 2);
  const availableHeight = Math.max(100, viewportHeightPx - paddingPx * 2);

  const scaleX = availableWidth / canvasWidthPx;
  const scaleY = availableHeight / canvasHeightPx;

  // Use the smaller scale to ensure entire canvas fits without scroll clipping
  const fitScale = Math.min(scaleX, scaleY);

  // Clamp between 20% (0.2) and 250% (2.5) for comfortable editing
  return Number(Math.max(0.2, Math.min(2.5, fitScale)).toFixed(2));
}

/**
 * Calculates effective Dots Per Inch (DPI) of an uploaded raster image
 * based on its natural pixel dimensions and its footprint in physical millimeters.
 */
export function calculateEffectiveDpi(
  naturalWidthPx: number,
  naturalHeightPx: number,
  renderedWidthMm: number,
  renderedHeightMm: number
): {
  effectiveDpiX: number;
  effectiveDpiY: number;
  averageDpi: number;
  isAcceptable: boolean; // >= 150 DPI
  isCommercialPrintReady: boolean; // >= 300 DPI
  isLowResolution: boolean; // < 150 DPI
  isCritical: boolean; // < 72 DPI
} {
  const widthInches = renderedWidthMm / MM_PER_INCH;
  const heightInches = renderedHeightMm / MM_PER_INCH;

  const effectiveDpiX = widthInches > 0 ? Math.round(naturalWidthPx / widthInches) : 0;
  const effectiveDpiY = heightInches > 0 ? Math.round(naturalHeightPx / heightInches) : 0;
  const averageDpi = Math.round((effectiveDpiX + effectiveDpiY) / 2);

  return {
    effectiveDpiX,
    effectiveDpiY,
    averageDpi,
    isAcceptable: averageDpi >= 150,
    isCommercialPrintReady: averageDpi >= 300,
    isLowResolution: averageDpi < 150,
    isCritical: averageDpi < 72,
  };
}

/**
 * Curated list of commercially usable Google & Web fonts.
 * Clean typography suitable for print reproduction across stickers, plates, bibs, and laser work.
 */
export const CURATED_FONTS = [
  {
    family: 'Inter',
    name: 'Inter (Modern Sans)',
    category: 'sans-serif',
    weights: [400, 600, 700, 900],
    isDefault: true,
  },
  {
    family: 'Montserrat',
    name: 'Montserrat (Geometric)',
    category: 'sans-serif',
    weights: [400, 700, 900],
  },
  {
    family: 'Oswald',
    name: 'Oswald (Condensed Bold)',
    category: 'sans-serif',
    weights: [500, 700],
  },
  {
    family: 'Playfair Display',
    name: 'Playfair Display (Editorial Serif)',
    category: 'serif',
    weights: [400, 700, 900],
  },
  {
    family: 'Roboto Mono',
    name: 'Roboto Mono (Technical)',
    category: 'monospace',
    weights: [400, 700],
  },
  {
    family: 'Bebas Neue',
    name: 'Bebas Neue (Racing / Bibs)',
    category: 'display',
    weights: [400],
  },
  {
    family: 'Outfit',
    name: 'Outfit (Clean Studio)',
    category: 'sans-serif',
    weights: [400, 600, 800],
  },
  {
    family: 'Merriweather',
    name: 'Merriweather (Classic Serif)',
    category: 'serif',
    weights: [400, 700],
  },
] as const;

/**
 * Digital Heroes Curated Brand & Commercial Print Color Presets
 */
export const COLOR_PRESETS = [
  { name: 'Studio Orange', hex: '#FF5A1F' },
  { name: 'Jet Black', hex: '#171717' },
  { name: 'Arctic White', hex: '#FFFFFF' },
  { name: 'Cool Slate', hex: '#77766F' },
  { name: 'Racing Crimson', hex: '#E11D48' },
  { name: 'Electric Gold', hex: '#F59E0B' },
  { name: 'Podium Emerald', hex: '#10B981' },
  { name: 'Cobalt Cyan', hex: '#0284C7' },
  { name: 'Deep Violet', hex: '#7C3AED' },
  { name: 'Champagne Brass', hex: '#D4AF37' },
];
