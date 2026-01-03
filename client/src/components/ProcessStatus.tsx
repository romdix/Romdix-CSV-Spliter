import React from 'react';
import { Loader2, CheckCircle2, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ProcessStatusProps {
    isProcessing: boolean;
    result: any;
    error: string | null;
}

export const ProcessStatus: React.FC<ProcessStatusProps & { onReset: () => void }> = ({ isProcessing, result, error, onReset }) => {

    const handleOpenFolder = () => {
        if (result?.outputDir) {
            window.electron.openFolder(result.outputDir);
        }
    };

    return (
        <div className="w-full max-w-xl mx-auto mt-8 text-center">
            <AnimatePresence mode="wait">
                {isProcessing && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="flex flex-col items-center justify-center space-y-3"
                    >
                        <Loader2 className="animate-spin text-blue-600" size={32} />
                        <p className="font-medium text-slate-600">Processing your file...</p>
                    </motion.div>
                )}

                {error && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100"
                    >
                        {error}
                        <button
                            onClick={onReset}
                            className="block w-full mt-2 text-sm font-semibold underline"
                        >
                            Try Again
                        </button>
                    </motion.div>
                )}

                {result && !isProcessing && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="space-y-4"
                    >
                        <div className="p-6 bg-green-50 rounded-3xl border border-green-100">
                            <div className="flex flex-col items-center space-y-2">
                                <CheckCircle2 className="text-green-600" size={40} />
                                <h3 className="text-xl font-bold text-green-700">Success!</h3>
                                <p className="text-green-600">Created {result.fileCount} files.</p>
                                <p className="text-xs text-green-500 break-all">{result.outputDir}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={handleOpenFolder}
                                className="inline-flex items-center justify-center px-6 py-4 text-lg font-semibold text-white transition-all bg-blue-600 rounded-xl hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 active:scale-[0.98]"
                            >
                                <Download className="mr-2" size={24} />
                                Open Folder
                            </button>
                            <button
                                onClick={onReset}
                                className="inline-flex items-center justify-center px-6 py-4 text-lg font-semibold text-blue-600 transition-all bg-blue-50 border-2 border-blue-100 rounded-xl hover:bg-blue-100 hover:border-blue-200 active:scale-[0.98]"
                            >
                                Split Another
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
