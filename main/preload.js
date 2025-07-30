const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    // Internet Connection
    notifyOffline: () => ipcRenderer.send('app-offline'),
    notifyOnline: () => ipcRenderer.send('app-online'),

    // Sleep Mode
    onSleepMode: (callback) => ipcRenderer.on('windows-sleep-mode', (_, value) => callback(value)),
    removeSleepModeListeners: () => ipcRenderer.removeAllListeners('windows-sleep-mode'),

    // Exit App
    exitApp: () => ipcRenderer.send('exit-app'),

    // Reload App
    reloadApp: () => ipcRenderer.send('reload-app'),
});
