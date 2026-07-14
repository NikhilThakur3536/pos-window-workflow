const { app, BrowserWindow, ipcMain, powerMonitor, Tray, Menu,shell,dialog } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const dns = require('dns');
const http = require('http');
const handler = require('serve-handler');
const { machineIdSync } = require('node-machine-id');
const fs = require('fs').promises
const fsSync = require('fs');
const os= require("os")
const { exec } = require("child_process");


app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');

const APP_NAME = 'Infooware POS';

const BASE_IMPORTS_PATH = 'C:\\ProgramData\\DesktopRetail\\imports';

// Offline & Online
let isOffline = false;

// Electron Related
let mainWindow;
let tray;
app.isQuiting = false;

const CACHE_CLEAR_INTERVAL = 30 * 60 * 1000;

// Local server variables
let server;
const PORT = 3001;

// Offline & Online - Logic

ipcMain.on('app-offline', () => {
    isOffline = true;
});

ipcMain.on('app-online', async () => {
    isOffline = false;
});

ipcMain.on('exit-app', () => {
    app.quit();
});

ipcMain.handle('select-file', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [
      { name: 'CSV Files', extensions: ['csv'] }
    ]
  });

  if (result.canceled) return null;

  return result.filePaths[0];
});



ipcMain.on('reload-app', async () => {
    const isDev = await import('electron-is-dev').then((module) => module.default);
    if (mainWindow && mainWindow.webContents) {
        mainWindow.loadURL(isDev ? 'http://localhost:3000' : `http://localhost:${PORT}`);
    }
});

ipcMain.handle('get-printers', async () => {
    const win = BrowserWindow.getFocusedWindow();
    if (!win) return [];
    
    try {
        const printers = await win.webContents.getPrintersAsync();
        return printers;
    } catch (error) {
        console.error('Error getting printers:', error);
        return [];
    }
});

// ipcMain.handle('print-pdf', async (event, pdfUrl, options = {}) => {
//     const win = BrowserWindow.getFocusedWindow();
//     if (!win) {
//         console.error('No focused window found');
//         return false;
//     }

//     try {
//         const printOptions = {
//             silent: options.silent ?? true,
//             printBackground: options.printBackground ?? true,
//             deviceName: options.deviceName,
//             copies: options.copies ?? 1,
//         };

//         await win.webContents.print(printOptions);
//         return true;
//     } catch (error) {
//         console.error('Printing error:', error);
//         return false;
//     }
// });

const tempDir = path.join(os.tmpdir(), 'label-prints');

if (!fsSync.existsSync(tempDir)) {
    fsSync.mkdirSync(tempDir, { recursive: true });
}

// ipcMain.handle('print-pdf', async (event, payload) => {
//     console.log(' IPC print-pdf RECEIVED');

//     const { buffer, deviceName, copies = 1, silent = true } = payload || {};
    
//     if (!buffer) {
//         console.error(' No buffer received');
//         return false;
//     }

//     const tempPath = path.join(tempDir, `label-${Date.now()}.pdf`);

//     try {
//         await fs.writeFile(tempPath, Buffer.from(buffer));
//         console.log('PDF saved to temp:', tempPath);

//         const printWin = new BrowserWindow({
//             show: false,
//             webPreferences: { 
//                 plugins: true,
//                 offscreen: false
//             }
//         });

//         console.log('Loading PDF...');
//         await printWin.loadURL(`file://${tempPath}`);

//         // === CRITICAL: Wait for PDF to be fully rendered ===
//         console.log('Waiting for PDF viewer to render...');
        
//         // Method 1: Multiple delays (most reliable for now)
//         await new Promise(resolve => setTimeout(resolve, 1200));

//         // Method 2: Better - listen for PDF ready event (if available)
//         // You can also try this:
//         // await new Promise(resolve => {
//         //   printWin.webContents.once('pdf-ready-to-print', resolve);
//         //   setTimeout(resolve, 2000); // fallback
//         // });

//         console.log('Generating final PDF for Desktop...');
//         const pdfData = await printWin.webContents.printToPDF({
//             printBackground: true,
//             pageSize: 'A4',
//             marginsType: 0,        // No margins
//         });

//         const savePath = path.join(os.homedir(), 'Desktop', `TEST-LABEL-${Date.now()}.pdf`);
//         await fs.writeFile(savePath, pdfData);

//         console.log('PDF saved to Desktop:', savePath);
//         require('child_process').exec(`start "" "${savePath}"`);

//         // Cleanup
//         printWin.close();
//         if (fsSync.existsSync(tempPath)) fsSync.unlinkSync(tempPath);

//         return true;

//     } catch (error) {
//         console.error('CRITICAL ERROR:', error);
//         return false;
//     }
// });

// ipcMain.handle('print-pdf', async (event, payload) => {
//     console.log('IPC print-pdf RECEIVED');

//     const { buffer, deviceName, copies = 1, silent = true } = payload || {};
    
//     if (!buffer) {
//         console.error('No buffer received');
//         return false;
//     }

//     const tempPath = path.join(tempDir, `label-${Date.now()}.pdf`);
//     let printWin = null;

//     try {
//         await fs.writeFile(tempPath, Buffer.from(buffer));

//         printWin = new BrowserWindow({
//             show: false,
//             webPreferences: { plugins: true }
//         });

//         await printWin.loadURL(`file://${tempPath}`);
//         await new Promise(resolve => setTimeout(resolve, 1200));

//         console.log(' Saving copy to Desktop...');
//         const pdfData = await printWin.webContents.printToPDF({
//             printBackground: true,
//             pageSize: 'A4',
//             marginsType: 0,
//         });

//         const savePath = path.join(os.homedir(), 'Desktop', `LABEL-${Date.now()}.pdf`);
//         await fs.writeFile(savePath, pdfData);
//         console.log(' PDF saved to Desktop:', savePath);

//         console.log(`Trying to print → ${deviceName || 'Default Printer'}`);
        
//         const printSuccess = await new Promise((resolve) => {
//             printWin.webContents.print({
//                 silent: silent,
//                 printBackground: true,
//                 deviceName: deviceName || undefined,
//                 copies: copies,
//                 marginsType: 0,
//             }, (success, failureReason) => {
//                 if (success) {
//                     console.log('Print job sent successfully!');
//                 } else {
//                     console.error(' Print failed:', failureReason || 'Unknown error');
//                 }
//                 resolve(success);
//             });
//         });

//         return printSuccess;

//     } catch (error) {
//         console.error('ERROR in print handler:', error);
//         return false;
//     } finally {
//         if (printWin) printWin.close();
//         if (fsSync.existsSync(tempPath)) fsSync.unlinkSync(tempPath);
//     }
// });

ipcMain.handle('print-pdf-from-url', async (_, payload) => {
    console.log('IPC print-pdf-from-url RECEIVED');

    const {
        url,
        deviceName,
        copies = 1,
        silent = true,
    } = payload || {};

    if (!url) {
        console.error('No PDF URL received');
        return false;
    }

    const tempPath = path.join(
        os.tmpdir(),
        `label-${Date.now()}.pdf`
    );

    let printWin = null;

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Failed to download PDF: ${response.status}`);
        }

        const arrayBuffer = await response.arrayBuffer();

        await fs.writeFile(
            tempPath,
            Buffer.from(arrayBuffer)
        );

        // Create hidden browser window
        printWin = new BrowserWindow({
            show: false,
            webPreferences: {
                plugins: true,
            },
        });

        await printWin.loadURL(`file://${tempPath}`);

        await new Promise((resolve) => setTimeout(resolve, 1200));

        console.log(`Printing on ${deviceName || 'Default Printer'}...`);

        const success = await new Promise((resolve) => {
            printWin.webContents.print(
                {
                    silent,
                    deviceName: deviceName || undefined,
                    printBackground: true,
                    copies,
                    marginsType: 0,
                },
                (success, failureReason) => {
                    if (success) {
                        console.log('Print job sent successfully!');
                    } else {
                        console.error('Print failed:', failureReason);
                    }

                    resolve(success);
                }
            );
        });

        return success;
    } catch (error) {
        console.error('Error printing PDF from URL:', error);
        return false;
    } finally {
        if (printWin) {
            printWin.close();
        }

        if (fsSync.existsSync(tempPath)) {
            fsSync.unlinkSync(tempPath);
        }
    }
});

// ipcMain.handle('print-pdf', async (_, payload) => {
//     const {
//         url,
//         deviceName,
//         copies = 1,
//         silent = true,
//     } = payload || {};

//     if (!url) {
//         console.error('No PDF URL received');
//         return false;
//     }

//     const tempPath = path.join(
//         os.tmpdir(),
//         `label-${Date.now()}.pdf`
//     );

//     let printWin = null;

//     try {
//         // Download PDF from S3
//         const response = await fetch(url);

//         if (!response.ok) {
//             throw new Error(`Failed to download PDF: ${response.status}`);
//         }

//         const arrayBuffer = await response.arrayBuffer();

//         await fs.writeFile(
//             tempPath,
//             Buffer.from(arrayBuffer)
//         );

//         // Create hidden window
//         printWin = new BrowserWindow({
//             show: false,
//             webPreferences: {
//                 plugins: true,
//             },
//         });

//         await printWin.loadURL(`file://${tempPath}`);

//         // Wait for PDF viewer to load
//         await new Promise(resolve => setTimeout(resolve, 1200));

//         // Print
//         const success = await new Promise<boolean>((resolve) => {
//             printWin.webContents.print(
//                 {
//                     silent,
//                     deviceName: deviceName || undefined,
//                     printBackground: true,
//                     copies,
//                     marginsType: 0,
//                 },
//                 (success, failureReason) => {
//                     if (!success) {
//                         console.error(failureReason);
//                     }
//                     resolve(success);
//                 }
//             );
//         });

//         return success;
//     } catch (err) {
//         console.error(err);
//         return false;
//     } finally {
//         if (printWin) {
//             printWin.close();
//         }

//         if (fsSync.existsSync(tempPath)) {
//             fsSync.unlinkSync(tempPath);
//         }
//     }
// });

// ipcMain.handle("print-label", async (_, payload) => {
//     const {
//         type, // "pdf-url" | "pdf-buffer" | "zpl"
//         url,
//         buffer,
//         zpl,
//         deviceName,
//         copies = 1,
//         silent = true,
//     } = payload || {};

//     let tempPath = null;
//     let printWin = null;

//     try {
//         // -----------------------------
//         // ZPL PRINT
//         // -----------------------------
//         if (type === "zpl") {
//             if (!zpl) {
//                 throw new Error("Missing ZPL data");
//             }

//             await printZPL({
//                 printer: deviceName,
//                 zpl,
//                 copies,
//             });

//             return true;
//         }

//         // -----------------------------
//         // PDF BUFFER
//         // -----------------------------
//         if (type === "pdf-buffer") {
//             if (!buffer) {
//                 throw new Error("Missing PDF buffer");
//             }

//             tempPath = path.join(
//                 os.tmpdir(),
//                 `label-${Date.now()}.pdf`
//             );

//             await fs.writeFile(
//                 tempPath,
//                 Buffer.from(buffer)
//             );
//         }

//         // -----------------------------
//         // PDF URL
//         // -----------------------------
//         if (type === "pdf-url") {
//             if (!url) {
//                 throw new Error("Missing PDF URL");
//             }

//             tempPath = path.join(
//                 os.tmpdir(),
//                 `label-${Date.now()}.pdf`
//             );

//             const response = await fetch(url);

//             if (!response.ok) {
//                 throw new Error(
//                     `Unable to download PDF (${response.status})`
//                 );
//             }

//             const arrayBuffer = await response.arrayBuffer();

//             await fs.writeFile(
//                 tempPath,
//                 Buffer.from(arrayBuffer)
//             );
//         }

//         if (!tempPath) {
//             throw new Error("No PDF available for printing");
//         }

//         // -----------------------------
//         // Create hidden print window
//         // -----------------------------
//         printWin = new BrowserWindow({
//             show: false,
//             webPreferences: {
//                 plugins: true,
//             },
//         });

//         await printWin.loadURL(`file://${tempPath}`);

//         // Wait for PDF to load
//         await new Promise((resolve) => setTimeout(resolve, 1500));

//         const success = await new Promise((resolve) => {
//             printWin.webContents.print(
//                 {
//                     silent,
//                     deviceName: deviceName || undefined,
//                     copies,
//                     printBackground: true,
//                     marginsType: 0,
//                 },
//                 (success, failureReason) => {
//                     if (!success) {
//                         console.error("Print Failed:", failureReason);
//                     }

//                     resolve(success);
//                 }
//             );
//         });

//         return success;
//     } catch (err) {
//         console.error("Print Error:", err);
//         return false;
//     } finally {
//         if (printWin && !printWin.isDestroyed()) {
//             printWin.close();
//         }

//         if (tempPath && fsSync.existsSync(tempPath)) {
//             try {
//                 fsSync.unlinkSync(tempPath);
//             } catch (err) {
//                 console.error("Failed to delete temp PDF:", err);
//             }
//         }
//     }
// });

// ipcMain.handle("print-label", async (_, payload) => {
//     const {
//         type, // "pdf-url" | "pdf-buffer" | "zpl"
//         url,
//         buffer,
//         zpl,
//         deviceName,
//         copies = 1,
//         silent = true,
//     } = payload || {};

//     let tempPath = null;
//     let printWin = null;

//     console.log("🖨️ [print-label] Received payload:", { 
//         type, 
//         hasZpl: !!zpl, 
//         hasUrl: !!url, 
//         hasBuffer: !!buffer,
//         deviceName,
//         copies,
//         silent 
//     });

//     try {
//         // -----------------------------
//         // ZPL PRINT
//         // -----------------------------
//         if (type === "zpl") {
//             console.log("📄 [ZPL] Starting ZPL print...");
//             if (!zpl) {
//                 throw new Error("Missing ZPL data");
//             }

//             console.log("📄 [ZPL] ZPL data length:", zpl.length);
//             console.log("📄 [ZPL] Sending to printer:", deviceName || "default");

//             await printZPL({
//                 printer: deviceName,
//                 zpl,
//                 copies,
//             });

//             console.log("✅ [ZPL] Print command sent successfully");
//             return true;
//         }

//         // -----------------------------
//         // PDF BUFFER
//         // -----------------------------
//         if (type === "pdf-buffer") {
//             console.log("📄 [PDF-BUFFER] Processing PDF buffer...");
//             if (!buffer) {
//                 throw new Error("Missing PDF buffer");
//             }

//             tempPath = path.join(
//                 os.tmpdir(),
//                 `label-${Date.now()}.pdf`
//             );

//             await fs.writeFile(tempPath, Buffer.from(buffer));
//             console.log("📄 [PDF-BUFFER] PDF saved to temp:", tempPath);
//         }

//         // -----------------------------
//         // PDF URL
//         // -----------------------------
//         if (type === "pdf-url") {
//             console.log("📄 [PDF-URL] Downloading PDF from:", url);
//             if (!url) {
//                 throw new Error("Missing PDF URL");
//             }

//             tempPath = path.join(
//                 os.tmpdir(),
//                 `label-${Date.now()}.pdf`
//             );

//             const response = await fetch(url);

//             if (!response.ok) {
//                 throw new Error(`Unable to download PDF (${response.status})`);
//             }

//             const arrayBuffer = await response.arrayBuffer();
//             await fs.writeFile(tempPath, Buffer.from(arrayBuffer));

//             console.log("📄 [PDF-URL] PDF downloaded and saved to:", tempPath);
//         }

//         if (!tempPath) {
//             throw new Error("No PDF available for printing");
//         }

//         console.log("🖨️ [PDF] Creating print window for:", tempPath);

//         // -----------------------------
//         // Create hidden print window
//         // -----------------------------
//         printWin = new BrowserWindow({
//             show: false,
//             webPreferences: {
//                 plugins: true,
//             },
//         });

//         await printWin.loadURL(`file://${tempPath}`);
//         console.log("🖨️ [PDF] PDF loaded into print window");

//         // Wait for PDF to load
//         await new Promise((resolve) => setTimeout(resolve, 1500));

//         const success = await new Promise((resolve) => {
//             printWin.webContents.print(
//                 {
//                     silent,
//                     deviceName: deviceName || undefined,
//                     copies,
//                     printBackground: true,
//                     marginsType: 0,
//                 },
//                 (success, failureReason) => {
//                     if (success) {
//                         console.log("✅ [PDF] Print job sent successfully");
//                     } else {
//                         console.error("❌ [PDF] Print failed:", failureReason);
//                     }
//                     resolve(success);
//                 }
//             );
//         });

//         return success;
//     } catch (err) {
//         console.error("❌ [print-label] Print Error:", err);
//         return false;
//     } finally {
//         if (printWin && !printWin.isDestroyed()) {
//             printWin.close();
//         }

//         if (tempPath && fsSync.existsSync(tempPath)) {
//             try {
//                 fsSync.unlinkSync(tempPath);
//                 console.log("🧹 [Cleanup] Temp file deleted");
//             } catch (err) {
//                 console.error("⚠️ [Cleanup] Failed to delete temp file:", err);
//             }
//         }
//     }
// });
// ipcMain.handle("print-label", async (_, payload) => {
//     const {
//         type,
//         url,
//         buffer,
//         zpl,
//         deviceName,
//         copies = 1,
//         silent = true,
//     } = payload || {};

//     let tempPath = null;
//     let printWin = null;

//     console.log("🖨️ [print-label] Received payload:", { 
//         type, 
//         hasZpl: !!zpl, 
//         hasUrl: !!url, 
//         hasBuffer: !!buffer,
//         deviceName: deviceName || "Default Printer",
//         copies,
//         silent 
//     });

//     try {
//         // -----------------------------
//         // ZPL PRINT
//         // -----------------------------
//         if (type === "zpl") {
//             console.log("📄 [ZPL] Starting ZPL print...");
//             if (!zpl) {
//                 throw new Error("Missing ZPL data");
//             }

//             console.log("📄 [ZPL] ZPL data length:", zpl.length);
//             console.log("📄 [ZPL] Sending to printer:", deviceName || "Default");

//             // Using BrowserWindow to print ZPL (since printZPL is not defined)
//             printWin = new BrowserWindow({
//                 show: false,
//                 webPreferences: { offscreen: true }
//             });

//             // Load ZPL content
//             await printWin.loadURL(`data:text/html,<html><body><pre>${zpl}</pre></body></html>`);

//             await new Promise(resolve => setTimeout(resolve, 1000));

//             const success = await new Promise((resolve) => {
//                 printWin.webContents.print({
//                     silent,
//                     deviceName: deviceName || undefined,
//                     copies,
//                     printBackground: true,
//                 }, (success, failureReason) => {
//                     if (success) {
//                         console.log("✅ [ZPL] Print job sent successfully");
//                     } else {
//                         console.error("❌ [ZPL] Print failed:", failureReason);
//                     }
//                     resolve(success);
//                 });
//             });

//             return success;
//         }

//         // -----------------------------
//         // PDF BUFFER & PDF URL (unchanged)
//         // -----------------------------
//         if (type === "pdf-buffer" || type === "pdf-url") {
//             if (type === "pdf-buffer") {
//                 console.log("📄 [PDF-BUFFER] Processing PDF buffer...");
//                 if (!buffer) throw new Error("Missing PDF buffer");

//                 tempPath = path.join(os.tmpdir(), `label-${Date.now()}.pdf`);
//                 await fs.writeFile(tempPath, Buffer.from(buffer));
//             } 
//             else if (type === "pdf-url") {
//                 console.log("📄 [PDF-URL] Downloading PDF from:", url);
//                 if (!url) throw new Error("Missing PDF URL");

//                 tempPath = path.join(os.tmpdir(), `label-${Date.now()}.pdf`);

//                 const response = await fetch(url);
//                 if (!response.ok) throw new Error(`Failed to download PDF (${response.status})`);

//                 const arrayBuffer = await response.arrayBuffer();
//                 await fs.writeFile(tempPath, Buffer.from(arrayBuffer));
//             }

//             console.log("📄 PDF saved to temp:", tempPath);

//             printWin = new BrowserWindow({ show: false, webPreferences: { plugins: true } });
//             await printWin.loadURL(`file://${tempPath}`);
//             await new Promise(resolve => setTimeout(resolve, 1500));

//             const success = await new Promise((resolve) => {
//                 printWin.webContents.print({
//                     silent,
//                     deviceName: deviceName || undefined,
//                     copies,
//                     printBackground: true,
//                     marginsType: 0,
//                 }, (success, failureReason) => {
//                     if (success) console.log("✅ [PDF] Print job sent successfully");
//                     else console.error("❌ [PDF] Print failed:", failureReason);
//                     resolve(success);
//                 });
//             });

//             return success;
//         }

//         throw new Error("Invalid print type");

//     } catch (err) {
//         console.error("❌ [print-label] Print Error:", err);
//         return false;
//     } finally {
//         if (printWin && !printWin.isDestroyed()) {
//             printWin.close();
//         }

//         if (tempPath && fsSync.existsSync(tempPath)) {
//             try {
//                 fsSync.unlinkSync(tempPath);
//                 console.log("🧹 Temp file deleted");
//             } catch (e) {
//                 console.error("⚠️ Failed to delete temp file");
//             }
//         }
//     }
// });
const ZPL_PRINTER_SHARE = '\\\\localhost\\ZDesigner ZD421-203dpi ZPL';

async function sendZplWindows(zpl, printerShareName) {
    const tempPath = path.join(os.tmpdir(), `label-${Date.now()}.zpl`);
    await fs.writeFile(tempPath, zpl, 'utf8');

    return new Promise((resolve) => {
        exec(`copy /b "${tempPath}" "${printerShareName}"`, (err) => {
            fs.unlink(tempPath).catch(() => {});
            if (err) {
                console.error('ZPL print error:', err);
                resolve(false);
            } else {
                console.log('ZPL sent via copy /b');
                resolve(true);
            }
        });
    });
}

ipcMain.handle("print-label", async (_, payload) => {
    const {
        type,
        url,
        buffer,
        zpl,
        deviceName,
        copies = 1,
        silent = true,
    } = payload || {};

    let tempPath = null;
    let printWin = null;

    console.log("🖨️ [print-label] Received payload:", { 
        type, 
        hasZpl: !!zpl, 
        hasUrl: !!url, 
        hasBuffer: !!buffer,
        deviceName: deviceName || "Default Printer",
        copies,
        silent 
    });

    try {
        if (type === "zpl") {
            console.log(" [ZPL] Starting ZPL print...");
            if (!zpl) {
                throw new Error("Missing ZPL data");
            }

            console.log(" [ZPL] ZPL data length:", zpl.length);
            console.log(" [ZPL] Sending to printer share:", ZPL_PRINTER_SHARE);

            let allSucceeded = true;
            for (let i = 0; i < copies; i++) {
                const ok = await sendZplWindows(zpl, ZPL_PRINTER_SHARE);
                if (ok) {
                    console.log(` [ZPL] Copy ${i + 1}/${copies} sent successfully`);
                } else {
                    console.error(`[ZPL] Copy ${i + 1}/${copies} failed`);
                    allSucceeded = false;
                }
            }

            return allSucceeded;
        }
        if (type === "pdf-buffer" || type === "pdf-url") {
            if (type === "pdf-buffer") {
                console.log("📄 [PDF-BUFFER] Processing PDF buffer...");
                if (!buffer) throw new Error("Missing PDF buffer");

                tempPath = path.join(os.tmpdir(), `label-${Date.now()}.pdf`);
                await fs.writeFile(tempPath, Buffer.from(buffer));
            } 
            else if (type === "pdf-url") {
                console.log("📄 [PDF-URL] Downloading PDF from:", url);
                if (!url) throw new Error("Missing PDF URL");

                tempPath = path.join(os.tmpdir(), `label-${Date.now()}.pdf`);

                const response = await fetch(url);
                if (!response.ok) throw new Error(`Failed to download PDF (${response.status})`);

                const arrayBuffer = await response.arrayBuffer();
                await fs.writeFile(tempPath, Buffer.from(arrayBuffer));
            }

            console.log("📄 PDF saved to temp:", tempPath);

            printWin = new BrowserWindow({ show: false, webPreferences: { plugins: true } });
            await printWin.loadURL(`file://${tempPath}`);
            await new Promise(resolve => setTimeout(resolve, 1500));

            const success = await new Promise((resolve) => {
                printWin.webContents.print({
                    silent,
                    deviceName: deviceName || undefined,
                    copies,
                    printBackground: true,
                    marginsType: 0,
                }, (success, failureReason) => {
                    if (success) console.log("✅ [PDF] Print job sent successfully");
                    else console.error("❌ [PDF] Print failed:", failureReason);
                    resolve(success);
                });
            });

            return success;
        }

        throw new Error("Invalid print type");

    } catch (err) {
        console.error("❌ [print-label] Print Error:", err);
        return false;
    } finally {
        if (printWin && !printWin.isDestroyed()) {
            printWin.close();
        }

        if (tempPath && fsSync.existsSync(tempPath)) {
            try {
                fsSync.unlinkSync(tempPath);
                console.log("🧹 Temp file deleted");
            } catch (e) {
                console.error("⚠️ Failed to delete temp file");
            }
        }
    }
});


function checkInternetConnection() {
    return new Promise((resolve) => {
        dns.lookup('google.com', (err) => {
            if (err) {
                isOffline = true;
                resolve(false);
            } else {
                isOffline = false;
                resolve(true);
            }
        });
    });
}

async function createWindow() {
    const isDev = await import('electron-is-dev').then((module) => module.default);

    // mainWindow = new BrowserWindow({
    //     width: 800,
    //     height: 600,
    //     show: false,
    //     simpleFullscreen: true,
    //     title: APP_NAME,
    //     icon: path.join(__dirname, '..', 'icons', 'icon.ico'),
    //     webPreferences: {
    //         nodeIntegration: false,
    //         contextIsolation: true,
    //         preload: path.join(__dirname, 'preload.js'),
    //         webSecurity: true,
    //     },
    //     skipTaskbar: false,
    //     minimizable: true,
    //     closable: true,
    // });
    mainWindow = new BrowserWindow({
        show: false,

        width: 1920,
        height: 1080,

        minWidth: 1200,
        minHeight: 700,

        autoHideMenuBar: false,
        backgroundColor: '#ffffff',
        resizable:true,
        minimizable:true,
        maximizable:true,

        title: APP_NAME,
        icon: path.join(__dirname, '..', 'icons', 'icon.ico'),

        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js'),
            webSecurity: true,
        },
        skipTaskbar:false,
        minimizable:true,
        closable:true,
    });

    mainWindow.maximize();


    if (isDev) {
        mainWindow.loadURL('http://localhost:3000');
    } else {
        const publicDirectory = path.join(__dirname, '../out');
        server = http.createServer((request, response) => {
            return handler(request, response, {
                public: publicDirectory,
                rewrites: [{ source: '**', destination: '/index.html' }],
            });
        });

        server.listen(PORT, () => {
            mainWindow.loadURL(`http://localhost:${PORT}`);
        });
    }

    setInterval(() => {
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.session.clearCache().then(() => {
                console.log('Cache cleared at:: ', new Date().toLocaleTimeString());
            });
        }
    }, CACHE_CLEAR_INTERVAL);

    // mainWindow.once('ready-to-show', async () => {
    //     mainWindow.maximize();

    //     mainWindow.show();
    //     mainWindow.focus();
    //     mainWindow.setAlwaysOnTop(true);
    //     mainWindow.setAlwaysOnTop(false);

    //     await checkInternetConnection();
    // });

    mainWindow.once('ready-to-show', async () => {
        mainWindow.show();
        mainWindow.focus();

        mainWindow.setAlwaysOnTop(true);
        mainWindow.setAlwaysOnTop(false);

        await checkInternetConnection();
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    mainWindow.on('close', () => {
        app.isQuiting = true;
        app.quit();
    });

    // mainWindow.on('close', (event) => {
    //     if (!app.isQuiting) {
    //         event.preventDefault();
    //         mainWindow.hide();

    //         if (tray) {
    //             tray.displayBalloon({
    //                 iconType: 'info',
    //                 title: APP_NAME,
    //                 content: 'App is still running in the background. Right-click the tray icon to access options.',
    //             });
    //         }

    //         return false;
    //     }
    // });

    mainWindow.webContents.on('crashed', () => {
        console.error('Window crashed, attempting to reload...');
        if (!mainWindow.isDestroyed()) {
            mainWindow.reload();
        }
    });

    mainWindow.webContents.on('unresponsive', () => {
        console.warn('Window became unresponsive');
    });

    mainWindow.webContents.on('responsive', () => {
        console.log('Window became responsive again');
    });

    if (isDev) {
        mainWindow.webContents.openDevTools();
    }
}

function createTray() {
    const iconPath = path.join(__dirname, '..', 'icons', 'icon.png');
    tray = new Tray(iconPath);

    const contextMenu = Menu.buildFromTemplate([
        {
            label: 'Show App',
            click: () => {
                mainWindow.show();
                mainWindow.focus();
            },
        },
        {
            label: 'Quit App',
            click: () => {
                app.isQuiting = true;
                app.quit();
            },
        },
    ]);

    tray.setToolTip(APP_NAME);
    tray.setContextMenu(contextMenu);

    tray.on('click', () => {
        mainWindow.show();
        mainWindow.focus();
    });
}

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
    app.quit();
} else {
    app.on('second-instance', () => {
        if (mainWindow) {
            if (mainWindow.isMinimized()) {
                mainWindow.restore();
            }

            if (!mainWindow.isVisible()) {
                mainWindow.show();
            }

            mainWindow.focus();

            if (process.platform === 'win32') {
                mainWindow.setAlwaysOnTop(true);
                mainWindow.setAlwaysOnTop(false);
                mainWindow.showInactive();
                mainWindow.show();
            }
        } else {
            createWindow();
        }
    });

    app.on('ready', async () => {
        // await createDefaultFolders();
        await createWindow();
        // createTray();

        powerMonitor.on('suspend', () => {
            mainWindow.webContents.send('windows-sleep-mode', true);
        });

        powerMonitor.on('resume', async () => {
            const isDev = await import('electron-is-dev').then((mod) => mod.default);

            const execPath = isDev ? process.argv[0] : process.execPath;
            const args = isDev ? [path.join(__dirname, '..')] : [];

            setTimeout(() => {
                try {
                    spawn(execPath, args, {
                        detached: true,
                        stdio: 'ignore',
                    }).unref();

                    setTimeout(() => {
                        mainWindow.webContents.send('windows-sleep-mode', false);
                    }, 5000);
                } catch (err) {
                    console.error('Failed to relaunch app:', err);
                } finally {
                    app.quit();
                }
            }, 1000);
        });
    });

    app.on('window-all-closed', () => {
        if (process.platform !== 'darwin') {
            app.quit();
        }
    });

    app.on('will-quit', () => {
        if (server) {
            server.close(() => {});
        }
    });

    app.on('activate', () => {
        if (mainWindow === null) {
            createWindow();
        }
    });
}

async function clearRendererStorage() {
    if (mainWindow && !mainWindow.isDestroyed()) {
        try {
            await mainWindow.webContents.session.clearStorageData({
                storages: ['localStorage'],
            });
        } catch (error) {
            console.error('Error clearing storage:', error);
        }
    }
}

app.on('will-uninstall', async (event) => {
    event.preventDefault();
    try {
        await clearRendererStorage();
    } catch (error) {
        console.error('Error clearing renderer storage:', error);
    }
    event.continue();
});

ipcMain.handle('get-device-id', async () => {
    return machineIdSync(true);
});
