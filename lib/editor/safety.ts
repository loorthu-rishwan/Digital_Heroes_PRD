/**
 * Digital Heroes Pre-Press Safety & Automated Preflight Auditor
 * Evaluates bleed compliance, safe zone margins, and raster resolution before saving.
 */

import * as fabric from 'fabric';
import { PrintBounds, PrintSafetyReport, PrintSafetyIssue } from '@/types/designs';
import { mmToPixels, pixelsToMm, calculateEffectiveDpi } from '@/lib/editor/math';

export function runPreflightAudit(
  canvas: fabric.Canvas | null,
  bounds: PrintBounds
): PrintSafetyReport {
  const issues: PrintSafetyIssue[] = [];
  let score = 100;

  if (!canvas) {
    return { valid: true, score: 100, issues: [] };
  }

  const objects = canvas.getObjects();

  // 1. Check if canvas is completely empty
  if (objects.length === 0) {
    issues.push({
      id: 'empty-canvas',
      type: 'empty_canvas',
      title: 'Blank Artwork Canvas',
      message: 'The canvas contains no artwork, text, or graphics. Please add elements before submitting.',
      severity: 'error',
    });
    return { valid: false, score: 0, issues };
  }

  const bleedPx = mmToPixels(bounds.bleedMm);
  const safeMarginPx = mmToPixels(bounds.safeZoneMm);
  const trimWidthPx = mmToPixels(bounds.widthMm);
  const trimHeightPx = mmToPixels(bounds.heightMm);

  const safeLeft = bleedPx + safeMarginPx;
  const safeTop = bleedPx + safeMarginPx;
  const safeRight = bleedPx + trimWidthPx - safeMarginPx;
  const safeBottom = bleedPx + trimHeightPx - safeMarginPx;

  const totalCanvasWidth = trimWidthPx + bleedPx * 2;
  const totalCanvasHeight = trimHeightPx + bleedPx * 2;

  // 2. Audit each object
  for (const obj of objects) {
    const rect = obj.getBoundingRect();

    // Check if object is outside full canvas bleed
    if (
      rect.left + rect.width < 0 ||
      rect.left > totalCanvasWidth ||
      rect.top + rect.height < 0 ||
      rect.top > totalCanvasHeight
    ) {
      issues.push({
        id: `outside-${Math.random().toString(36).substr(2, 4)}`,
        type: 'bleed_cut',
        title: 'Element Outside Printable Area',
        message: 'An element is placed completely outside the physical bleed boundary and will be clipped.',
        severity: 'warning',
      });
      score -= 15;
    }

    // Check if text elements breach safe margins
    if (obj.type === 'textbox' || obj instanceof fabric.Textbox) {
      const breachesLeft = rect.left < safeLeft;
      const breachesRight = rect.left + rect.width > safeRight;
      const breachesTop = rect.top < safeTop;
      const breachesBottom = rect.top + rect.height > safeBottom;

      if (breachesLeft || breachesRight || breachesTop || breachesBottom) {
        issues.push({
          id: `safe-breach-${Math.random().toString(36).substr(2, 4)}`,
          type: 'safe_margin',
          title: 'Text Too Close to Trim Edge',
          message: `Text "${(obj as fabric.Textbox).text?.substring(0, 20)}" extends beyond the ${bounds.safeZoneMm}mm safe zone margin and risks being cut during guillotine/die trimming.`,
          severity: 'warning',
        });
        score -= 10;
      }
    }

    // Check raster image resolution
    if (obj.type === 'image' || obj instanceof fabric.FabricImage) {
      const naturalW = (obj as fabric.FabricImage).getOriginalSize().width;
      const naturalH = (obj as fabric.FabricImage).getOriginalSize().height;
      const renderedW = obj.getScaledWidth();
      const renderedH = obj.getScaledHeight();

      const dpiInfo = calculateEffectiveDpi(
        naturalW,
        naturalH,
        pixelsToMm(renderedW),
        pixelsToMm(renderedH)
      );

      if (dpiInfo.isCritical) {
        issues.push({
          id: `crit-dpi-${Math.random().toString(36).substr(2, 4)}`,
          type: 'low_dpi',
          title: 'Critical Low Image Resolution',
          message: `An image is scaled to ${dpiInfo.averageDpi} DPI (minimum 150 DPI required). It will appear noticeably blurred or pixelated on the final print run.`,
          severity: 'error',
        });
        score -= 25;
      } else if (dpiInfo.isLowResolution) {
        issues.push({
          id: `low-dpi-${Math.random().toString(36).substr(2, 4)}`,
          type: 'low_dpi',
          title: 'Suboptimal Image Resolution',
          message: `An image has an effective print resolution of ${dpiInfo.averageDpi} DPI. For highest commercial sharpness, 300 DPI is recommended.`,
          severity: 'warning',
        });
        score -= 10;
      }
    }
  }

  const finalScore = Math.max(0, score);
  const hasErrors = issues.some((i) => i.severity === 'error');

  return {
    valid: !hasErrors,
    score: finalScore,
    issues,
  };
}
