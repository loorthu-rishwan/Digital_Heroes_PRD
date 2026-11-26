/**
 * Generate actual sample print-ready files to disk for verification and physical inspection.
 */

import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { generateProductionPdf } from '../lib/production/pdf-generator';
import { generateProductionPng } from '../lib/production/png-generator';
import { validateAndProcessVariableDataCsv } from '../lib/production/variable-data';

async function main() {
  const outDir = path.resolve(__dirname, '../sample_output');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  console.log('Generating sample production artifacts to:', outDir);

  // 1. Generate Sample PDF
  const pdfResult = await generateProductionPdf({
    jobNumber: 'JOB-2026-SAMPLE-001',
    orderNumber: 'DH-2026-000101',
    productName: 'Custom MTB Downhill Number Board',
    quantity: 250,
    widthMm: 180,
    heightMm: 120,
    bleedMm: 2.0,
    safeZoneMm: 4.0,
    substrateNotes: '0.8mm Flexible Polypropylene Plate',
    customerName: 'Marcus Evans',
  });

  const pdfPath = path.join(outDir, 'sample_production_print.pdf');
  fs.writeFileSync(pdfPath, pdfResult.buffer);
  console.log(`✅ Sample PDF written to ${pdfPath} (${pdfResult.buffer.length} bytes)`);

  // 2. Generate Sample 300 DPI PNG
  const pngResult = await generateProductionPng({
    jobNumber: 'JOB-2026-SAMPLE-001',
    orderNumber: 'DH-2026-000101',
    productName: 'Custom MTB Downhill Number Board',
    widthMm: 180,
    heightMm: 120,
    bleedMm: 2.0,
    dpi: 300,
    withCutContour: true,
  });

  const pngPath = path.join(outDir, 'sample_production_300dpi.png');
  fs.writeFileSync(pngPath, pngResult.buffer);
  console.log(`✅ Sample PNG written to ${pngPath} (${pngResult.buffer.length} bytes)`);

  const meta = await sharp(pngResult.buffer).metadata();
  console.log(`   Dimensions: ${meta.width}x${meta.height}px @ ${meta.density} DPI, format: ${meta.format}`);

  // 3. Generate Sample Variable Data CSV
  const sampleCsvInput = `number,name,category,team
101,Marcus Evans,Elite Pro Men,Santa Cruz Syndicate
102,Rachel Atherton,Elite Pro Women,Continental Atherton
103,Finn Iles,Elite Pro Men,Specialized Gravity
104,Vali Höll,Elite Pro Women,RockShox Trek Race Team`;

  const csvResult = validateAndProcessVariableDataCsv(sampleCsvInput, {
    expectedQuantity: 4,
    containerWidthMm: 180,
  });

  const csvPath = path.join(outDir, 'sample_variable_data.csv');
  fs.writeFileSync(csvPath, csvResult.productionCsv);
  console.log(`✅ Sample CSV written to ${csvPath} (${csvResult.validRowCount} valid rows)`);
  console.log('\nSample file generation completed successfully!');
}

main().catch((err) => {
  console.error('Sample generation failed:', err);
  process.exit(1);
});
