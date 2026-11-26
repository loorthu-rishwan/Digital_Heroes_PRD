/**
 * Digital Heroes Design Editor Unit & Verification Test
 * Verifies canvas dimension math, DPI resolution calculation, SVG sanitization,
 * file upload validation, and undo/redo history management.
 */

import {
  mmToPixels,
  pixelsToMm,
  calculateCanvasPixelDimensions,
  calculateEffectiveDpi,
  calculateFitZoom,
} from '../lib/editor/math';
import { sanitizeSvgString, validateUploadedFile, MAX_UPLOAD_SIZE_BYTES } from '../lib/editor/sanitize';
import { CanvasHistoryManager } from '../lib/editor/history';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  } else {
    console.log(`✅ PASSED: ${message}`);
  }
}

console.log('--- DIGITAL HEROES PHASE 5 EDITOR VERIFICATION ---\n');

// 1. Physical Dimension Conversion Math
console.log('[1] Testing Physical Millimeter to Screen Pixel Conversions:');
const pxFor1Inch = mmToPixels(25.4);
assert(Math.abs(pxFor1Inch - 96) < 0.01, `25.4mm equals exactly 96px at 96 DPI (got ${pxFor1Inch})`);

const mmFor96Px = pixelsToMm(96);
assert(Math.abs(mmFor96Px - 25.4) < 0.01, `96px equals exactly 25.4mm at 96 DPI (got ${mmFor96Px})`);

const dims = calculateCanvasPixelDimensions(75, 75, 2.0);
assert(dims.trimWidthPx > 280 && dims.trimWidthPx < 285, `75mm trim width in pixels is ~283.46px (got ${dims.trimWidthPx})`);
assert(dims.bleedOffsetPx > 7.5 && dims.bleedOffsetPx < 7.6, `2mm bleed offset is ~7.56px (got ${dims.bleedOffsetPx})`);
assert(dims.totalWidthPx === dims.trimWidthPx + dims.bleedOffsetPx * 2, 'Total canvas width equals trim + dual bleed margins');

// 2. Optimal Zoom Fit
console.log('\n[2] Testing Viewport Fit Zoom Calculation:');
const fitZoom = calculateFitZoom(dims.totalWidthPx, dims.totalHeightPx, 800, 600);
assert(fitZoom > 1.2 && fitZoom < 2.0, `Calculated reasonable scale factor inside 800x600 viewport (got ${fitZoom})`);

// 3. Image DPI & Resolution Quality Assessment
console.log('\n[3] Testing Effective Print DPI Calculations:');
// 4 inches = 101.6 mm. 1200px / 4 inches = 300 DPI
const highRes = calculateEffectiveDpi(1200, 1200, 101.6, 101.6);
assert(highRes.averageDpi === 300, `1200px over 101.6mm equals 300 DPI (got ${highRes.averageDpi})`);
assert(highRes.isCommercialPrintReady, '300 DPI flagged as commercial print ready');
assert(!highRes.isLowResolution, '300 DPI not flagged as low resolution');

// 4 inches = 101.6 mm. 400px / 4 inches = 100 DPI
const lowRes = calculateEffectiveDpi(400, 400, 101.6, 101.6);
assert(lowRes.averageDpi === 100, `400px over 101.6mm equals 100 DPI (got ${lowRes.averageDpi})`);
assert(lowRes.isLowResolution, '100 DPI correctly flagged as low resolution warning (<150 DPI)');
assert(!lowRes.isCritical, '100 DPI is not critical error (>72 DPI)');

// 4 inches = 101.6 mm. 200px / 4 inches = 50 DPI
const critRes = calculateEffectiveDpi(200, 200, 101.6, 101.6);
assert(critRes.isCritical, '50 DPI correctly flagged as critical error (<72 DPI)');

// 4. SVG Sanitization
console.log('\n[4] Testing SVG Security Sanitization:');
const maliciousSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" onload="alert('pwned')">
    <script>alert('xss');</script>
    <circle cx="50" cy="50" r="40" fill="red" onclick="malicious()" />
    <a href="javascript:alert(1)">Click me</a>
  </svg>
`;

const cleanedSvg = sanitizeSvgString(maliciousSvg);
assert(!cleanedSvg.includes('<script>'), '<script> tags completely stripped');
assert(!cleanedSvg.includes('alert('), 'JavaScript alert invocations completely stripped');
assert(!cleanedSvg.includes('onload'), 'Inline onload handlers stripped');
assert(!cleanedSvg.includes('onclick'), 'Inline onclick handlers stripped');
assert(!cleanedSvg.includes('javascript:'), 'javascript: URI schemes stripped');
assert(cleanedSvg.includes('<circle'), 'Legitimate SVG vector graphic elements preserved');

// 5. Upload File Validation
console.log('\n[5] Testing File Upload Constraints:');
const validPng = validateUploadedFile({ name: 'logo.png', size: 1024 * 1024, type: 'image/png' });
assert(validPng.valid, 'Valid 1MB PNG accepted');

const validSvg = validateUploadedFile({ name: 'badge.svg', size: 20000, type: 'image/svg+xml' });
assert(validSvg.valid && !!validSvg.isSvg, 'Valid SVG recognized and accepted');

const oversized = validateUploadedFile({ name: 'huge.jpg', size: MAX_UPLOAD_SIZE_BYTES + 500, type: 'image/jpeg' });
assert(!oversized.valid, 'File exceeding 15MB rejected with clear error');

const pdfFile = validateUploadedFile({ name: 'artwork.pdf', size: 10000, type: 'application/pdf' });
assert(!pdfFile.valid, 'PDF flagged with conversion instruction message');

// 6. Canvas History Manager (Undo / Redo)
console.log('\n[6] Testing Canvas Undo / Redo History:');
let notifyCount = 0;
const history = new CanvasHistoryManager(5, () => {
  notifyCount++;
});

assert(!history.canUndo(), 'Initial history cannot undo');
assert(!history.canRedo(), 'Initial history cannot redo');

history.pushState('{"objects":[{"type":"rect"}]}', true);
assert(!history.canUndo(), 'Single state cannot undo');

history.pushState('{"objects":[{"type":"rect"},{"type":"text"}]}', true);
assert(history.canUndo(), 'Second state enables undo');

const undoneState = history.undo();
assert(undoneState === '{"objects":[{"type":"rect"}]}', 'Undoing restores previous state snapshot');
assert(history.canRedo(), 'Undoing enables redo');

const redoneState = history.redo();
assert(redoneState === '{"objects":[{"type":"rect"},{"type":"text"}]}', 'Redoing restores forward state snapshot');

console.log('\n✨ ALL PHASE 5 EDITOR VERIFICATION TESTS PASSED SUCCESSFULLY! ✨');
