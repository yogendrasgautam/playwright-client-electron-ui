const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const MCPManager = require('./mcp-manager');

let mainWindow = null;
let mcpManager = null;

/**
 * Create the main application window
 */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Load the React app
  if (process.env.NODE_ENV === 'development') {
    // In development, load from dev server
    mainWindow.loadURL('http://localhost:3000');
    // DevTools disabled - use Ctrl+Shift+I to open manually if needed
    // mainWindow.webContents.openDevTools();
  } else {
    // In production, load from built files
    mainWindow.loadFile(path.join(__dirname, '../frontend/build/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

/**
 * Initialize MCP Manager
 */
async function initializeMCP() {
  try {
    console.log('[Electron Main] Initializing MCP Manager...');
    mcpManager = new MCPManager();
    await mcpManager.initialize();
    console.log('[Electron Main] MCP Manager initialized successfully');

    // Notify renderer that MCP is ready
    if (mainWindow) {
      mainWindow.webContents.send('mcp:ready', {
        tools: mcpManager.getTools(),
      });
    }
  } catch (error) {
    console.error('[Electron Main] Failed to initialize MCP:', error);
    // Notify renderer of error
    if (mainWindow) {
      mainWindow.webContents.send('mcp:error', {
        message: error.message,
      });
    }
  }
}

// App lifecycle events
app.whenReady().then(async () => {
  createWindow();
  await initializeMCP();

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

app.on('before-quit', async () => {
  if (mcpManager) {
    await mcpManager.shutdown();
  }
});

// IPC Handlers

/**
 * Get list of available MCP tools
 */
ipcMain.handle('mcp:get-tools', async () => {
  if (!mcpManager || !mcpManager.isInitialized) {
    throw new Error('MCP Manager not initialized');
  }

  return mcpManager.getTools();
});

/**
 * Execute an MCP tool
 */
ipcMain.handle('mcp:execute-tool', async (event, { tool, args }) => {
  if (!mcpManager || !mcpManager.isInitialized) {
    throw new Error('MCP Manager not initialized');
  }

  try {
    const result = await mcpManager.executeTool(tool, args);
    return {
      success: true,
      result,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
});

/**
 * Check MCP initialization status
 */
ipcMain.handle('mcp:is-initialized', async () => {
  return mcpManager ? mcpManager.isInitialized : false;
});

/**
 * Reinitialize MCP (if needed)
 */
ipcMain.handle('mcp:reinitialize', async () => {
  if (mcpManager) {
    await mcpManager.shutdown();
  }
  await initializeMCP();
  return { success: true };
});

// Listen for MCP notifications
if (mcpManager) {
  mcpManager.on('notification', (notification) => {
    if (mainWindow) {
      mainWindow.webContents.send('mcp:notification', notification);
    }
  });

  mcpManager.on('exit', (code) => {
    console.log(`[Electron Main] MCP process exited with code ${code}`);
    if (mainWindow) {
      mainWindow.webContents.send('mcp:exit', { code });
    }
  });
}
