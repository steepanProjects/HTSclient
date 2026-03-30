const { app, BrowserWindow, ipcMain, desktopCapturer, Tray, Menu } = require('electron');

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
    return false;
  });
}

function createTray() {
  tray = new Tray('icon.png');
  
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show App',
      click: () => {
        mainWindow.show();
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
        app.quit();
      }
    }
  ]);

  tray.setToolTip('HTS-Client - Running');
  tray.setContextMenu(contextMenu);
  
  tray.on('click', () => {
    mainWindow.show();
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
