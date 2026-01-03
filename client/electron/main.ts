import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import path from 'path';
import { splitFile, convertExcelToCSV } from './splitter';
import isDev from 'electron-is-dev';

function createWindow() {
    const mainWindow = new BrowserWindow({
        width: 900,
        height: 700,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
        },
    });

    if (isDev) {
        mainWindow.loadURL('http://localhost:5173');
        mainWindow.webContents.openDevTools();
    } else {
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', function () {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') app.quit();
});

// IPC Handlers
ipcMain.handle('select-file', async () => {
    const result = await dialog.showOpenDialog({
        properties: ['openFile'],
        filters: [
            { name: 'Spreadsheets', extensions: ['csv', 'xlsx', 'xls'] }
        ]
    });
    return result.filePaths[0];
});

ipcMain.handle('split-file', async (event, { filePath, splitType, splitValue }) => {
    try {
        const outputDir = path.join(path.dirname(filePath), 'SplitResults');
        const result = await splitFile(filePath, splitType, splitValue, outputDir);
        return { success: true, ...result };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('open-folder', async (event, folderPath) => {
    await shell.openPath(folderPath);
});

ipcMain.handle('convert-excel-to-csv', async (event, { filePath }) => {
    try {
        const outputDir = path.dirname(filePath);
        const result = await convertExcelToCSV(filePath, outputDir);
        return { success: true, ...result };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
});
