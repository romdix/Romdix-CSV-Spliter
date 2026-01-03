import React from 'react';
import { Rows, HardDrive } from 'lucide-react';
import { clsx } from 'clsx';

interface SplitOptionsProps {
    splitType: 'rows' | 'size';
    splitValue: number;
    setSplitType: (type: 'rows' | 'size') => void;
    setSplitValue: (val: number) => void;
    fileType: string;
}

export const SplitOptions: React.FC<SplitOptionsProps> = ({
    splitType,
    splitValue,
    setSplitType,
    setSplitValue,
    fileType
}) => {
    return (
        <div className="w-full max-w-xl mx-auto mt-8 space-y-6">
            <div className="grid grid-cols-2 gap-4 p-1 bg-slate-100/80 rounded-2xl">
                <button
                    onClick={() => setSplitType('rows')}
                    className={clsx(
                        "flex items-center justify-center gap-2 py-3 rounded-xl font-medium transition-all duration-200",
                        splitType === 'rows'
                            ? "bg-white text-slate-800 shadow-sm"
                            : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
                    )}
                >
                    <Rows size={18} />
                    <span>Split by Rows</span>
                </button>
                <button
                    onClick={() => setSplitType('size')}
                    className={clsx(
                        "flex items-center justify-center gap-2 py-3 rounded-xl font-medium transition-all duration-200",
                        splitType === 'size'
                            ? "bg-white text-slate-800 shadow-sm"
                            : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
                    )}
                >
                    <HardDrive size={18} />
                    <span>Split by Size</span>
                </button>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                    {splitType === 'rows' ? 'Number of rows per file' : 'Target file size (MB)'}
                </label>
                <input
                    type="number"
                    min="1"
                    value={splitValue}
                    onChange={(e) => setSplitValue(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                />

                {fileType.includes('xls') && splitType === 'size' && (
                    <div className="mt-3 text-xs text-amber-600 bg-amber-50 p-2 rounded-lg">
                        Note: Splitting Excel files by size is an approximation based on row data.
                    </div>
                )}
            </div>
        </div>
    );
};
