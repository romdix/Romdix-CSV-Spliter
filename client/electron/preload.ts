import { contextBridge, ipcRenderer, webUtils } from 'electron';

contextBridge.exposeInMainWorld('electron', {
    splitFile: (filePath: string, splitType: string, splitValue: number) =>
        ipcRenderer.invoke('split-file', { filePath, splitType, splitValue }),
    selectFile: () => ipcRenderer.invoke('select-file'),
    openFolder: (path: string) => ipcRenderer.invoke('open-folder', path),
    getFilePath: (file: File) => webUtils.getPathForFile(file),
    convertExcelToCSV: (filePath: string) => ipcRenderer.invoke('convert-excel-to-csv', { filePath })
});
