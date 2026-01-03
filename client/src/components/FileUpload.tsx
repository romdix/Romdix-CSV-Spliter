import React, { useRef, useState } from 'react';
import { Upload, FileSpreadsheet } from 'lucide-react';
import { clsx } from 'clsx';
import { motion } from 'framer-motion';

interface FileUploadProps {
    onFileSelect: (file: File) => void;
    selectedFile: File | null;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, selectedFile }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => {
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            validateAndSetFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            validateAndSetFile(e.target.files[0]);
        }
    };

    const validateAndSetFile = (file: File) => {
        const ext = file.name.split('.').pop()?.toLowerCase();
        if (['csv', 'xlsx', 'xls'].includes(ext || '')) {
            onFileSelect(file);
        } else {
            alert('Please select a valid CSV or Excel file.');
        }
    };

    return (
        <div className="w-full max-w-xl mx-auto">
            <motion.div
                layout
                onClick={() => inputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={clsx(
                    "relative border-2 border-dashed rounded-3xl p-12 text-center cursor-pointer transition-all duration-300 ease-out",
                    isDragging
                        ? "border-blue-500 bg-blue-50/50 scale-[1.02]"
                        : "border-slate-300 hover:border-slate-400 hover:bg-slate-50",
                    selectedFile ? "bg-blue-50/30 border-blue-400" : "bg-white"
                )}
            >
                <input
                    ref={inputRef}
                    type="file"
                    className="hidden"
                    accept=".csv, .xlsx, .xls"
                    onChange={handleChange}
                />

                <div className="flex flex-col items-center justify-center space-y-4">
                    <div className={clsx(
                        "p-4 rounded-full transition-colors duration-300",
                        selectedFile ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-500"
                    )}>
                        {selectedFile ? <FileSpreadsheet size={32} /> : <Upload size={32} />}
                    </div>

                    <div className="space-y-1">
                        <h3 className="text-lg font-semibold text-slate-700">
                            {selectedFile ? selectedFile.name : "Drop your file here"}
                        </h3>
                        <p className="text-sm text-slate-500">
                            {selectedFile
                                ? `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`
                                : "Supports .csv, .xlsx, .xls"}
                        </p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};
