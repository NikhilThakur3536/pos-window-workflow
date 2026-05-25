const { app, BrowserWindow, ipcMain, powerMonitor, Tray, Menu } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const dns = require('dns');
const http = require('http');
const handler = require('serve-handler');
const { machineIdSync } = require('node-machine-id');

app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');

const APP_NAME = 'Infooware POS';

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

ipcMain.on('reload-app', async () => {
    const isDev = await import('electron-is-dev').then((module) => module.default);
    if (mainWindow && mainWindow.webContents) {
        mainWindow.loadURL(isDev ? 'http://localhost:3000' : `http://localhost:${PORT}`);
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
