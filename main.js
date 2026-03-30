const { app, BrowserWindow, ipcMain, desktopCapturer, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const axios = require('axios');

let mainWindow;
let screenshotInterval;
let tray = null;
const BACKEND_URL = 'https://ht-sdashboard.vercel.app/api/ingest'; // Change this to your backend URL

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

  // Take first screenshot immediately
  takeScreenshot();

  // Then take screenshots every 30 seconds
  screenshotInterval = setInterval(async () => {
    await takeScreenshot();
  }, 30000); // 30 seconds
}

async function takeScreenshot() {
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
        userId: config.userId,
        teamId: config.teamId,
        timestamp: timestamp,
        image: base64Image,
        countCycle: config.count
      };

      // Send to backend
      await axios.post(BACKEND_URL, payload);
      
      console.log(`Screenshot ${config.count} sent successfully at ${timestamp}`);
      
      if (mainWindow) {
        mainWindow.webContents.send('status-update', { status: 'Active' });
      }
    }
  } catch (error) {
    const errorMsg = error.response 
      ? `HTTP ${error.response.status}: ${JSON.stringify(error.response.data)}`
      : error.message;
    console.error('Screenshot error:', errorMsg);
    
    if (mainWindow) {
      mainWindow.webContents.send('status-update', { status: 'Disconnected' });
    }
  }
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
