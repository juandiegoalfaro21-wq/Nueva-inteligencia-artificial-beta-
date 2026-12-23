const { app, BrowserWindow, shell } = require('electron');

const DEFAULT_APP_URL = 'https://ais-pre-ropnd5kcrg42y2imqv6fnp-953952445980.us-east1.run.app';
const APP_URL = process.env.PRISMAFORGE_APP_URL || DEFAULT_APP_URL;

let parsedOrigin = '';
try {
  const parsed = new URL(APP_URL);
  if (parsed.protocol === 'https:') {
    parsedOrigin = parsed.origin;
  } else {
    throw new Error('Only HTTPS app URLs are permitted.');
  }
} catch (err) {
  console.error('Invalid PRISMAFORGE_APP_URL:', err.message);
  app.quit();
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    minHeight: 600,
    title: 'PrismaForge',
    backgroundColor: '#070b14',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });

  // Allow OAuth popups (Firebase Google Sign-In) and block unsafe schemes.
  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const target = new URL(url);
      if (target.protocol === 'https:') {
        if (
          target.origin === parsedOrigin ||
          target.hostname.endsWith('google.com') ||
          target.hostname.endsWith('firebaseapp.com')
        ) {
          return { action: 'allow' };
        }
        void shell.openExternal(url);
      }
    } catch {
      // Ignore malformed URLs
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    try {
      const target = new URL(url);
      if (
        target.origin !== parsedOrigin &&
        !target.hostname.endsWith('google.com') &&
        !target.hostname.endsWith('firebaseapp.com')
      ) {
        event.preventDefault();
        if (target.protocol === 'https:') {
          void shell.openExternal(url);
        }
      }
    } catch {
      event.preventDefault();
    }
  });

  void win.loadURL(APP_URL);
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
