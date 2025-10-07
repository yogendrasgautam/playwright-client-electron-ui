const { contextBridge, ipcRenderer } = require('electron');

/**
 * Preload script - Exposes secure IPC methods to the renderer process
 * This creates a bridge between the Electron main process and the React app
 */

// Expose protected methods that allow the renderer process to use
// ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electron', {
  /**
   * MCP-related IPC methods
   */
  mcp: {
    // Get list of available tools
    getTools: () => ipcRenderer.invoke('mcp:get-tools'),

    // Execute a tool
    executeTool: ({ tool, args }) =>
      ipcRenderer.invoke('mcp:execute-tool', { tool, args }),

    // Check if MCP is initialized
    isInitialized: () => ipcRenderer.invoke('mcp:is-initialized'),

    // Reinitialize MCP
    reinitialize: () => ipcRenderer.invoke('mcp:reinitialize'),

    // Listen for MCP ready event
    onReady: (callback) => {
      ipcRenderer.on('mcp:ready', (event, data) => callback(data));
    },

    // Listen for MCP errors
    onError: (callback) => {
      ipcRenderer.on('mcp:error', (event, data) => callback(data));
    },

    // Listen for MCP notifications
    onNotification: (callback) => {
      ipcRenderer.on('mcp:notification', (event, data) => callback(data));
    },

    // Listen for MCP exit events
    onExit: (callback) => {
      ipcRenderer.on('mcp:exit', (event, data) => callback(data));
    },

    // Remove listeners
    removeListener: (channel) => {
      ipcRenderer.removeAllListeners(channel);
    },
  },

  /**
   * Platform information
   */
  platform: process.platform,
  isElectron: true,
});

// Log that preload script has loaded
console.log('[Preload] Electron bridge initialized');
