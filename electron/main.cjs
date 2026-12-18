const { app, BrowserWindow, session, shell } = require('electron');
const fs = require('fs');
const path = require('path');

function isTrustedOrigin(origin) {
  if (!origin) return false;
  return (
    origin.startsWith('file://') ||
    origin.startsWith('http://localhost') ||
    origin.startsWith('http://127.0.0.1')
  );
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: '全球全景探索地图 · World Explorer',
    backgroundColor: '#020617',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // 仅对本地可信源放行 geolocation 权限以支持定位
  session.defaultSession.setPermissionRequestHandler(
    (webContents, permission, callback) => {
      const origin = webContents.getURL();
      if (permission === 'geolocation' && isTrustedOrigin(origin)) {
        callback(true);
      } else {
        callback(false);
      }
    }
  );

  // 拦截新窗口外部链接，使用系统默认浏览器打开
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const distIndexPath = path.join(__dirname, '../dist/index.html');
  const devServerUrl =
    process.env.VITE_DEV_SERVER_URL ||
    (!app.isPackaged && !fs.existsSync(distIndexPath)
      ? 'http://localhost:5173'
      : null);

  // 拦截页面内跳离应用本体的导航请求，防止恶意或意外跳转
  win.webContents.on('will-navigate', (event, url) => {
    if (devServerUrl && url.startsWith(devServerUrl)) return;
    if (url.startsWith('file://')) return;
    event.preventDefault();
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
  });

  if (devServerUrl) {
    win.loadURL(devServerUrl);
  } else {
    win.loadFile(distIndexPath);
  }
}

app.whenReady().then(() => {
  // 清洗发往 ESPN API 的 User-Agent，去除 Electron 标识并补充 Referer，避免桌面端被 CDN 拦截
  session.defaultSession.webRequest.onBeforeSendHeaders(
    { urls: ['https://*.espn.com/*'] },
    (details, callback) => {
      const ua = (details.requestHeaders['User-Agent'] || '')
        .replace(/\s+world-explorer\/[^\s]+/gi, '')
        .replace(/\s+Electron\/[^\s]+/gi, '');
      callback({
        requestHeaders: {
          ...details.requestHeaders,
          ...(ua ? { 'User-Agent': ua } : {}),
          Referer: 'https://www.espn.com/',
        },
      });
    }
  );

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
