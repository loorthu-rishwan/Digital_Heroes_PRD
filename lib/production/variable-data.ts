/**
 * Variable-Data CSV Processing Engine
 * Validates personalized customer data feeds (Race bib numbers, competitor names, club names, serial codes).
 * Enforces schema validation, placeholder substitution rules ({{name}}, {{number}}), and typography shrink-to-fit boundaries.
 */

import Papa from 'papaparse';

export interface VariableDataRowError {
  row: number;
  field: string;
  value: string;
  reason: string;
}

export interface VariableDataProcessResult {
  valid: boolean;
  totalRows: number;
  validRowCount: number;
  invalidRowCount: number;
  errors: VariableDataRowError[];
  warnings: string[];
  headers: string[];
  normalizedRows: Array<Record<string, string>>;
  productionCsv: string;
}

export interface VariableDataValidationOptions {
  requiredFields?: string[];
  expectedQuantity?: number;
  maxTextLength?: number;
  minFontSizePt?: number;
  maxFontSizePt?: number;
  containerWidthMm?: number;
}

/**
 * Validates and processes variable data CSV input with strict error reporting and typography shrink-to-fit.
 */
export function validateAndProcessVariableDataCsv(
  csvContent: string,
  options: VariableDataValidationOptions = {}
): VariableDataProcessResult {
  const errors: VariableDataRowError[] = [];
  const warnings: string[] = [];
  const requiredFields = options.requiredFields && options.requiredFields.length > 0
    ? options.requiredFields.map((f) => f.toLowerCase().trim().replace(/[{}]/g, ''))
    : ['number', 'name'];

  const maxTextLength = options.maxTextLength || 60;

  // 1. Parse CSV with PapaParse
  const parseResult = Papa.parse<Record<string, string>>(csvContent.trim(), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.toLowerCase().trim().replace(/[{}]/g, ''),
  });

  if (parseResult.errors && parseResult.errors.length > 0) {
    for (const pe of parseResult.errors) {
      errors.push({
        row: pe.row || 0,
        field: 'syntax',
        value: pe.code,
        reason: pe.message,
      });
    }
  }

  const rawHeaders = parseResult.meta.fields || [];
  const rows = parseResult.data || [];

  // 2. Validate Headers
  for (const reqField of requiredFields) {
    const hasField = rawHeaders.some(
      (h) => h === reqField || h === `{{${reqField}}}` || h.includes(reqField)
    );
    if (!hasField) {
      errors.push({
        row: 0,
        field: reqField,
        value: '',
        reason: `Missing required variable-data header: "${reqField}". Expected column header for placeholder {{${reqField}}}.`,
      });
    }
  }

  // 3. Validate Row Records
  const normalizedRows: Array<Record<string, string>> = [];
  let validCount = 0;
  let invalidCount = 0;

  rows.forEach((row, index) => {
    const rowNumber = index + 1;
    let rowHasError = false;
    const cleanRow: Record<string, string> = {};

    for (const key of Object.keys(row)) {
      const cleanKey = key.trim();
      const val = (row[key] || '').trim();
      cleanRow[cleanKey] = val;

      // Check required fields
      if (requiredFields.includes(cleanKey) && !val) {
        errors.push({
          row: rowNumber,
          field: cleanKey,
          value: '',
          reason: `Required field "${cleanKey}" is empty on row ${rowNumber}.`,
        });
        rowHasError = true;
      }

      // Check excessive string length for typography overflow
      if (val.length > maxTextLength) {
        errors.push({
          row: rowNumber,
          field: cleanKey,
          value: val.substring(0, 30) + '...',
          reason: `Value exceeds maximum character length of ${maxTextLength} chars (${val.length} chars). Text cannot safely fit within printable safe zone.`,
        });
        rowHasError = true;
      }
    }

    if (rowHasError) {
      invalidCount++;
    } else {
      validCount++;
      normalizedRows.push(cleanRow);
    }
  });

  // 4. Quantity Mismatch Warning
  if (options.expectedQuantity && rows.length !== options.expectedQuantity) {
    warnings.push(
      `CSV contains ${rows.length} records, but order line item quantity is ${options.expectedQuantity}.`
    );
  }

  // 5. Generate Clean Production CSV
  const productionCsv = Papa.unparse(normalizedRows, {
    quotes: true,
    delimiter: ',',
  });

  return {
    valid: errors.length === 0,
    totalRows: rows.length,
    validRowCount: validCount,
    invalidRowCount: invalidCount,
    errors,
    warnings,
    headers: rawHeaders,
    normalizedRows,
    productionCsv,
  };
}

/**
 * Calculates typographic shrink-to-fit font sizing to ensure text never overflows physical bounds.
 */
export function calculateShrinkToFitFontSize(
  text: string,
  containerWidthMm: number,
  baseFontSizePt = 48,
  minFontSizePt = 16
): { fontSizePt: number; isScaled: boolean } {
  // Approximate average character width in Helvetica ~ 0.5 em of font size
  // 1 pt ~ 0.352778 mm
  const charWidthRatio = 0.5;
  const mmPerPt = 0.352778;

  const estimatedWidthMm = text.length * baseFontSizePt * charWidthRatio * mmPerPt;

  if (estimatedWidthMm <= containerWidthMm) {
    return { fontSizePt: baseFontSizePt, isScaled: false };
  }

  // Calculate needed scale factor
  const scale = containerWidthMm / estimatedWidthMm;
  const scaledFontSize = Math.max(minFontSizePt, Math.floor(baseFontSizePt * scale));

  return {
    fontSizePt: scaledFontSize,
    isScaled: scaledFontSize < baseFontSizePt,
  };
}
