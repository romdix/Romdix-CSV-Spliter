const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const xlsx = require('xlsx');
const archiver = require('archiver');

/**
 * Main function to route to specific split implementation
 */
async function splitFile(file, splitType, splitValue, outputDir) {
    const ext = path.extname(file.originalname).toLowerCase();
    const jobId = path.basename(file.filename, path.extname(file.filename));
    const jobDir = path.join(outputDir, jobId);

    if (!fs.existsSync(jobDir)) fs.mkdirSync(jobDir);

    let createdFiles = [];

    if (ext === '.csv') {
        createdFiles = await processCSV(file.path, splitType, splitValue, jobDir);
    } else if (ext === '.xlsx' || ext === '.xls') {
        createdFiles = await processExcel(file.path, splitType, splitValue, jobDir);
    } else {
        throw new Error('Unsupported file format');
    }

    // Create ZIP
    const zipPath = path.join(outputDir, `${jobId}.zip`);
    await createZip(jobDir, zipPath);

    // Initial file cleanup (optional, maybe later)

    return {
        jobId,
        downloadUrl: `/download/${jobId}.zip`, // Client can construct full URL
        fileCount: createdFiles.length
    };
}

async function processCSV(filePath, splitType, splitValue, outputDir) {
    return new Promise((resolve, reject) => {
        const results = [];
        let headers = null;
        let fileIndex = 1;
        let currentRowCount = 0;
        let currentSize = 0;
        let currentChunk = [];

        const writeChunk = () => {
            if (currentChunk.length === 0) return;

            const fileName = `split-${fileIndex}.csv`;
            const writePath = path.join(outputDir, fileName);
            const headerString = headers.join(',') + '\n';

            // Simple CSV stringify
            const dataString = currentChunk.map(row => {
                return headers.map(header => {
                    let val = row[header] || '';
                    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
                        val = `"${val.replace(/"/g, '""')}"`;
                    }
                    return val;
                }).join(',');
            }).join('\n') + '\n';

            fs.writeFileSync(writePath, headerString + dataString);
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

                // Estimate size (roughly)
                // This is a naive size check, for precise byte splitting we'd need raw stream handling, 
                // but for CSV text, row-based splitting with size estimate is often "good enough" for user intent.
                // A true byte split might break rows.
                if (splitType === 'size') {
                    const rowSize = JSON.stringify(data).length; // Rough estimate
                    currentSize += rowSize;
                    // splitValue is in bytes (assumed MB input from UI converted to bytes? or straight bytes)
                    // Let's assume input is Bytes.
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

async function processExcel(filePath, splitType, splitValue, outputDir) {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet);

    // If splitting by size, utilize estimation
    let rowsPerSplit = splitValue;
    if (splitType === 'size') {
        // Calculate average row size
        const sampleSize = Math.min(data.length, 100);
        let totalBytes = 0;
        for (let i = 0; i < sampleSize; i++) {
            totalBytes += JSON.stringify(data[i]).length;
        }
        const avgRowSize = totalBytes / sampleSize;
        // Adjust for Excel overhead (very rough heuristic)
        // .xlsx is zipped XML, so raw data size != file size. 
        // We'll aim for raw data content size as a proxy.
        rowsPerSplit = Math.floor(splitValue / avgRowSize);
        if (rowsPerSplit < 1) rowsPerSplit = 1;
    }

    const createdFiles = [];
    const totalRows = data.length;
    let fileIndex = 1;

    for (let i = 0; i < totalRows; i += rowsPerSplit) {
        const chunk = data.slice(i, i + rowsPerSplit);
        const newWb = xlsx.utils.book_new();
        const newWs = xlsx.utils.json_to_sheet(chunk);
        xlsx.utils.book_append_sheet(newWb, newWs, "Sheet1");

        const fileName = `split-${fileIndex}.xlsx`;
        const writePath = path.join(outputDir, fileName);
        xlsx.writeFile(newWb, writePath);
        createdFiles.push(fileName);
        fileIndex++;
    }

    return createdFiles;
}

function createZip(sourceDir, outPath) {
    return new Promise((resolve, reject) => {
        const output = fs.createWriteStream(outPath);
        const archive = archiver('zip', { zlib: { level: 9 } });

        output.on('close', () => resolve());
        archive.on('error', err => reject(err));

        archive.pipe(output);
        archive.directory(sourceDir, false);
        archive.finalize();
    });
}

module.exports = { splitFile };
