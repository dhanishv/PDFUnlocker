const { app, BrowserWindow } = require('electron')
const path = require('path')


let registerAllHandlers
try {
  registerAllHandlers = require('./ipc').registerAllHandlers
} catch (e) {
  console.error('[main] Failed to load IPC handlers:', e)
  process.exit(1)
}

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 720,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      sandbox: false
    }
  })

  win.loadFile(path.join(__dirname, '../renderer/index.html'))
  
  // Auto-open devtools in development only
  if (!app.isPackaged) {
    win.webContents.openDevTools({ mode: 'detach' }) // 'detach' opens as separate window
    // 'right' | 'bottom' to dock instead
  }
}

app.whenReady().then(() => {
  registerAllHandlers()
  createWindow()
})

// Quit when all windows are closed (except on macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
