const { app, BrowserWindow, ipcMain, desktopCapturer, Tray, Menu, nativeImage } = require('electron');
const path = require('path');

let mainWindow;
let screenshotInterval;
let tray = null;
const BACKEND_URL = 'https://webhook.site/39ba5deb-bfeb-47f7-8f77-6832195587b3'; // Change this to your backend URL

let config = {
  userId: '',
  teamId: '',
  count: 0
};

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 500,
    height: 400,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.loadFile('index.html');

  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      console.log('Application minimized to system tray. Monitoring continues in background.');
    }
  });
}

function createTray() {
  // Create a simple icon using nativeImage instead of file
  const iconPath = path.join(__dirname, 'icon.png');
  let trayIcon;
  
  try {
    trayIcon = nativeImage.createFromPath(iconPath);
    if (trayIcon.isEmpty()) {
      // Fallback: create a simple colored icon
      trayIcon = nativeImage.createEmpty();
    }
  } catch (e) {
    // Create empty icon as fallback
    trayIcon = nativeImage.createEmpty();
  }
  
  tray = new Tray(trayIcon);
  
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show App',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    {
      label: 'Status: Active',
      enabled: false
    },
    {
      type: 'separator'
    },
    {
      label: 'Quit',
      click: () => {
        app.isQuitting = true;
        if (screenshotInterval) {
          clearInterval(screenshotInterval);
        }
        app.quit();
      }
    }
  ]);

  tray.setToolTip('HTS-Client - Running');
  tray.setContextMenu(contextMenu);
  
  // Double-click to show window
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function startScreenshotService() {
  if (screenshotInterval) {
    clearInterval(screenshotInterval);
  }

  screenshotInterval = setInterval(async () => {
    try {
      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: 1920, height: 1080 }
      });

      if (sources.length > 0) {
        const screenshot = sources[0].thumbnail.toDataURL();
        const base64Image = screenshot.split(',')[1];
        
        config.count++;
        const timestamp = new Date().toISOString();

        const payload = {
          userID: config.userId,
          teamID: config.teamId,
          Image: base64Image,
          count: config.count,
          timestamp: timestamp
        };

        // Send to backend
        const axios = require('axios');
        await axios.post(BACKEND_URL, payload);
        
        console.log(`Screenshot ${config.count} sent successfully at ${timestamp}`);
        
        if (mainWindow) {
          mainWindow.webContents.send('status-update', { status: 'Active' });
        }
      }
    } catch (error) {
      console.error('Screenshot error:', error);
      
      if (mainWindow) {
        mainWindow.webContents.send('status-update', { status: 'Disconnected' });
      }
    }
  }, 60000); // 1 minute
}

ipcMain.on('save-config', (event, data) => {
  config.userId = data.userId;
  config.teamId = data.teamId;
  config.count = 0;

  startScreenshotService();
  
  if (mainWindow) {
    mainWindow.webContents.send('config-saved', config);
    mainWindow.webContents.send('status-update', { status: 'Active' });
  }
  
  console.log(`Monitoring started for User: ${config.userId}, Team: ${config.teamId}`);
});

app.on('ready', () => {
  createMainWindow();
  createTray();
});

app.on('window-all-closed', (e) => {
  e.preventDefault();
});

app.on('before-quit', () => {
  if (screenshotInterval) {
    clearInterval(screenshotInterval);
  }
});
