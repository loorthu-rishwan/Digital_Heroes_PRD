/**
 * Digital Heroes Web-to-Print Design Types
 * Fabric.js canvas state, printable zone boundaries, history, and proof serialization.
 */

export interface PrintBounds {
  widthMm: number;
  heightMm: number;
  bleedMm: number;
  safeZoneMm: number;
  targetDpi: number; // e.g. 300 for commercial press print output
}

export type DesignElementType =
  | 'text'
  | 'curved-text'
  | 'image'
  | 'logo'
  | 'shape'
  | 'rect'
  | 'circle'
  | 'star'
  | 'line'
  | 'barcode'
  | 'qr-code';

export interface TextFittingRules {
  shrinkToFit: boolean;
  minFontSize: number;
  maxFontSize: number;
  horizontalTracking?: number;
  verticalAlign?: 'top' | 'middle' | 'bottom';
  textAlign?: 'left' | 'center' | 'right';
}

export interface DesignElementState {
  id: string;
  type: DesignElementType;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  rotationDeg: number;
  zIndex: number;
  fittingRules?: TextFittingRules;
  content?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string | number;
  fontStyle?: 'normal' | 'italic';
  fillColor?: string;
  strokeColor?: string;
  strokeWidthMm?: number;
  opacity?: number;
  isLocked?: boolean;
  src?: string;
}

export interface DesignCanvasSnapshot {
  version: string;
  bounds: PrintBounds;
  backgroundColor: string;
  fabricJson: Record<string, unknown>;
  elementsCount: number;
  thumbnailDataUrl?: string;
}

export interface DesignDocument {
  id: string;
  userId?: string;
  productId: string;
  productSlug: string;
  name: string;
  configuration: {
    widthMm: number;
    heightMm: number;
    quantity: number;
    selectedChoices: Record<string, string>;
    selectedAddOns: string[];
    subtotal?: number;
  };
  bounds: PrintBounds;
  canvasData: DesignCanvasSnapshot;
  previewUrl?: string | null;
  status: 'draft' | 'saved' | 'ordered' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface CuratedFont {
  family: string;
  name: string;
  category: 'sans-serif' | 'serif' | 'display' | 'monospace';
  googleFont?: string;
  weights: number[];
  isDefault?: boolean;
}

export interface PrintSafetyIssue {
  id: string;
  type: 'bleed_cut' | 'safe_margin' | 'low_dpi' | 'unsupported_font' | 'empty_canvas';
  title: string;
  message: string;
  severity: 'warning' | 'error';
  elementId?: string;
}

export interface PrintSafetyReport {
  valid: boolean;
  score: number; // 0 to 100
  issues: PrintSafetyIssue[];
}

export interface CanvasDisplaySettings {
  showBleed: boolean;
  showSafeZone: boolean;
  showDimensions: boolean;
  showGrid: boolean;
  snapToGrid: boolean;
  backgroundColor: string;
  zoom: number; // e.g. 1.0 for 100%
}
