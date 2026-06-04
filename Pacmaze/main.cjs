const { app, BrowserWindow, nativeImage } = require('electron');
const path = require('path');

// Menambahkan argumen stabilitas untuk mencegah crash pada Windows Portable & Sandbox
if (process.platform === 'win32') {
  app.commandLine.appendSwitch('no-sandbox');
  app.commandLine.appendSwitch('disable-gpu-sandbox');
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    title: 'PacMaze Jungle Escape',
    icon: nativeImage.createEmpty(),
    autoHideMenuBar: true, // Menyembunyikan menu bar agar terlihat seperti aplikasi game murni
  });

  // Load file index.html dari hasil build Vite (folder dist)
  win.loadFile(path.join(__dirname, 'dist', 'index.html'));

  // Opsional: Buka DevTools untuk pencarian error jika ada masalah
  // win.webContents.openDevTools();
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
