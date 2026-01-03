import { useState } from 'react';
import { FileUpload } from './components/FileUpload';
import { SplitOptions } from './components/SplitOptions';
import { ProcessStatus } from './components/ProcessStatus';
import { motion } from 'framer-motion';

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [splitType, setSplitType] = useState<'rows' | 'size'>('rows');
  const [splitValue, setSplitValue] = useState<number>(100);

  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleProcess = async () => {
    if (!file) return;

    // Warn for large Excel files
    const isExcel = file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls');
    const fileSizeMB = file.size / (1024 * 1024);

    if (isExcel && fileSizeMB > 50) {
      const proceed = confirm(
        `Warning: This Excel file is ${fileSizeMB.toFixed(1)}MB. ` +
        `Large Excel files may cause the app to freeze or crash.\n\n` +
        `Recommendation: Use "Convert to CSV" first, then split the CSV file.\n\n` +
        `Do you want to proceed anyway?`
      );
      if (!proceed) return;
    }

    setIsProcessing(true);
    setError(null);
    setResult(null);

    // Convert MB to bytes if size split
    let val = splitValue;
    if (splitType === 'size') {
      val = splitValue * 1024 * 1024; // MB to Bytes
    }

    try {
      // Use webUtils via preload to get the path securely
      const filePath = window.electron.getFilePath(file);

      if (!filePath) {
        throw new Error("File path not found. Please re-select the file.");
      }

      console.log('Sending to electron:', filePath, splitType, val);
      const data = await window.electron.splitFile(filePath, splitType, val);

      if (!data.success) throw new Error(data.error || 'Failed to process');

      setResult(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Something went wrong');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConvert = async () => {
    if (!file) return;

    const isExcel = file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls');
    if (!isExcel) {
      setError('Please select an Excel file (.xlsx or .xls) to convert.');
      return;
    }

    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > 50) {
      const proceed = confirm(
        `Warning: This Excel file is ${fileSizeMB.toFixed(1)}MB. ` +
        `Conversion may take a while or fail for very large files.\n\n` +
        `Do you want to proceed?`
      );
      if (!proceed) return;
    }

    setIsProcessing(true);
    setError(null);
    setResult(null);

    try {
      const filePath = window.electron.getFilePath(file);

      if (!filePath) {
        throw new Error("File path not found. Please re-select the file.");
      }

      console.log('Converting Excel to CSV:', filePath);
      const data = await window.electron.convertExcelToCSV(filePath);

      if (!data.success) throw new Error(data.error || 'Failed to convert');

      setResult({
        success: true,
        fileCount: 1,
        outputDir: data.csvPath.substring(0, data.csvPath.lastIndexOf('\\')),
        message: `Converted to CSV: ${data.csvPath.split('\\').pop()}`
      });
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Conversion failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight">
            Romdix <span className="text-blue-600">CSV Splitter</span>
          </h1>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto">
            Effortlessly split large Excel and CSV files into manageable chunks by row count or file size.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 p-8 md:p-12 border border-slate-100"
        >
          <FileUpload
            selectedFile={file}
            onFileSelect={(f) => {
              setFile(f);
              setResult(null);
              setError(null);
            }}
          />

          {file && !result && !isProcessing && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
            >
              <SplitOptions
                splitType={splitType}
                splitValue={splitValue}
                setSplitType={setSplitType}
                setSplitValue={setSplitValue}
                fileType={file.name}
              />

              <div className="mt-8 flex flex-col gap-4">
                <div className="flex justify-center gap-4">
                  <button
                    onClick={handleProcess}
                    className="px-8 py-4 bg-slate-900 text-white text-lg font-semibold rounded-2xl hover:bg-slate-800 hover:scale-105 active:scale-95 transition-all duration-200 shadow-lg shadow-slate-900/20"
                  >
                    Split File Now
                  </button>
                  {(file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')) && (
                    <button
                      onClick={handleConvert}
                      className="px-8 py-4 bg-blue-600 text-white text-lg font-semibold rounded-2xl hover:bg-blue-700 hover:scale-105 active:scale-95 transition-all duration-200 shadow-lg shadow-blue-600/20"
                    >
                      Convert to CSV
                    </button>
                  )}
                </div>
                {(file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')) && file.size > 50 * 1024 * 1024 && (
                  <p className="text-sm text-orange-600 text-center">
                    ⚠️ Large Excel file detected ({(file.size / (1024 * 1024)).toFixed(1)}MB). Consider converting to CSV first.
                  </p>
                )}
              </div>
            </motion.div>
          )}

          <ProcessStatus
            isProcessing={isProcessing}
            result={result}
            error={error}
            onReset={() => {
              setFile(null);
              setResult(null);
              setError(null);
            }}
          />
        </motion.div>
      </div>
    </div>
  );
}

export default App;
