export { };

declare global {
    interface Window {
        electron: {
            splitFile: (filePath: string, splitType: string, splitValue: number) => Promise<any>;
            selectFile: () => Promise<string>;
            openFolder: (path: string) => Promise<void>;
            getFilePath: (file: File) => string;
            convertExcelToCSV: (filePath: string) => Promise<any>;
        };
    }
}
