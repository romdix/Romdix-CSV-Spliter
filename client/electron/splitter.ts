import fs from 'fs';
import path from 'path';
import csv from 'csv-parser';
import xlsx from 'xlsx';
import archiver from 'archiver';
import ExcelJS from 'exceljs';

/**
 * Main function to route to specific split implementation
 */
export async function splitFile(filePath: string, splitType: 'rows' | 'size', splitValue: number, outputDir: string): Promise<{ jobId: string, fileCount: number, outputDir: string }> {
    const ext = path.extname(filePath).toLowerCase();
    const jobId = path.basename(filePath, path.extname(filePath)) + '-' + Date.now();
    const jobDir = path.join(outputDir, jobId);

    if (!fs.existsSync(jobDir)) fs.mkdirSync(jobDir, { recursive: true });

    let createdFiles: string[] = [];

    if (ext === '.csv') {
        createdFiles = await processCSV(filePath, splitType, splitValue, jobDir);
    } else if (ext === '.xlsx' || ext === '.xls') {
        createdFiles = await processExcel(filePath, splitType, splitValue, jobDir);
    } else {
        throw new Error('Unsupported file format');
    }

    return {
        jobId,
        fileCount: createdFiles.length,
        outputDir: jobDir
    };
}

async function processCSV(filePath: string, splitType: 'rows' | 'size', splitValue: number, outputDir: string): Promise<string[]> {
    return new Promise((resolve, reject) => {
        const results: string[] = [];
        let headers: string[] | null = null;
        let fileIndex = 1;
        let currentRowCount = 0;
        let currentSize = 0;
        let currentChunk: any[] = [];

        const writeChunk = () => {
            if (currentChunk.length === 0) return;

            const fileName = `split-${fileIndex}.csv`;
            const writePath = path.join(outputDir, fileName);

            if (headers) {
                const headerString = headers.join(',') + '\\n';
                // Simple CSV stringify
                const dataString = currentChunk.map(row => {
                    return headers!.map(header => {
                        let val = row[header] || '';
                        // Basic CSV escaping
                        if (typeof val === 'string' && (val.includes(',') || val.includes('"') || val.includes('\\n'))) {
                            val = `"${val.replace(/"/g, '""')}"`;
                        }
                        return val;
                    }).join(',');
                }).join('\\n') + '\\n';
                fs.writeFileSync(writePath, headerString + dataString);
            }

            results.push(fileName);
            fileIndex++;
            currentChunk = [];
            currentRowCount = 0;
            currentSize = 0;
        };

        fs.createReadStream(filePath)
            .pipe(csv())
            .on('headers', (h) => { headers = h; })
            .on('data', (data) => {
                currentChunk.push(data);
                currentRowCount++;

                if (splitType === 'size') {
                    // Improve estimation: use values length only, plus 1 for newline
                    const rowSize = Object.values(data).join(',').length + 1;
                    currentSize += rowSize;
                    if (currentSize >= splitValue) {
                        writeChunk();
                    }
                } else if (splitType === 'rows') {
                    if (currentRowCount >= splitValue) {
                        writeChunk();
                    }
                }
            })
            .on('end', () => {
                writeChunk(); // Write remaining
                resolve(results);
            })
            .on('error', reject);
    });
}

/**
 * Convert Excel file to CSV using streaming to handle large files
 */
export async function convertExcelToCSV(filePath: string, outputDir: string): Promise<{ csvPath: string, rowCount: number }> {
    console.log('[Excel->CSV] Streaming conversion starting:', filePath);

    const csvFileName = path.basename(filePath, path.extname(filePath)) + '.csv';
    const csvPath = path.join(outputDir, csvFileName);
    const writeStream = fs.createWriteStream(csvPath);

    // Write UTF-8 BOM for Excel compatibility
    writeStream.write('\uFEFF');

    let rowCount = 0;
    let maxColumns = 0;

    try {
        const workbookReader = new ExcelJS.stream.xlsx.WorkbookReader(filePath, {
            entries: 'emit',
            sharedStrings: 'cache',
            styles: 'ignore',
            hyperlinks: 'ignore'
        });

        for await (const worksheetReader of (workbookReader as any)) {
            console.log(`[Excel->CSV] Processing sheet`);

            for await (const row of (worksheetReader as any)) {
                // row.values is 1-indexed array of values
                const values = (row.values as any[]);
                if (!values || values.length <= 1) continue;

                if (rowCount === 0) {
                    maxColumns = values.length;
                }

                // Values start from index 1. Index 0 is undefined.
                // Ensure we handle sparse arrays and pad to maxColumns
                const rowValues = [];
                const len = Math.max(values.length, maxColumns);

                for (let i = 1; i < len; i++) {
                    const v = values[i];
                    if (v === null || v === undefined) {
                        rowValues.push('');
                        continue;
                    }

                    let text = '';
                    if (typeof v === 'object') {
                        if ((v as any).text) text = String((v as any).text);
                        else if ((v as any).result) text = String((v as any).result);
                        else if ((v as any).richText) text = (v as any).richText.map((rt: any) => rt.text).join('');
                        else if (v instanceof Date) text = v.toISOString();
                        else text = JSON.stringify(v);
                    } else {
                        text = String(v);
                    }

                    // Sanitize: Quote if contains delimiters or newlines
                    // Also strip the BOM if it exists in data by accident
                    text = text.replace(/\uFEFF/g, '');

                    if (text.includes(',') || text.includes('"') || text.includes('\n') || text.includes('\r')) {
                        rowValues.push(`"${text.replace(/"/g, '""')}"`);
                    } else {
                        rowValues.push(text);
                    }
                }

                writeStream.write(rowValues.join(',') + '\r\n');
                rowCount++;
            }
            break; // Currently only processing the first sheet with data
        }

        writeStream.end();

        // Wait for write stream to finish
        await new Promise<void>((resolve, reject) => {
            writeStream.on('finish', () => resolve());
            writeStream.on('error', reject);
        });

        const dataRows = Math.max(0, rowCount - 1); // Subtract header
        console.log(`[Excel->CSV] Successfully converted ${rowCount} total rows (${dataRows} data rows)`);
        console.log(`[Excel->CSV] File size: ${fs.statSync(csvPath).size} bytes`);

        return { csvPath, rowCount: dataRows };
    } catch (error: any) {
        writeStream.end();
        console.error('[Excel->CSV] Streaming conversion error:', error);
        throw new Error(`Streaming conversion failed: ${error.message}`);
    }
}

/**
 * Process Excel by converting to CSV first, then using CSV splitter
 * This avoids memory issues with large Excel files
 */
async function processExcel(filePath: string, splitType: 'rows' | 'size', splitValue: number, outputDir: string): Promise<string[]> {
    console.log('[Excel] Using hybrid approach: Excel -> CSV -> Split');

    try {
        // Step 1: Convert Excel to CSV
        const { csvPath, rowCount } = await convertExcelToCSV(filePath, outputDir);
        console.log('[Excel] Converted to CSV, now splitting...');

        // Step 2: Use CSV splitter (which streams and doesn't load everything into memory)
        const csvFiles = await processCSV(csvPath, splitType, splitValue, outputDir);

        // Step 3: Clean up temporary CSV file
        fs.unlinkSync(csvPath);
        console.log('[Excel] Cleaned up temp CSV file');

        console.log('[Excel] Created', csvFiles.length, 'CSV files from Excel');
        return csvFiles;

    } catch (error: any) {
        console.error('[Excel] Error processing file:', error);
        throw new Error(`Failed to process Excel file: ${error.message}`);
    }
}
