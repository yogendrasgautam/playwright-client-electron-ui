const { spawn } = require('child_process');
const { EventEmitter } = require('events');

/**
 * MCP Manager - Manages the Playwright MCP process
 * Handles spawning, communication, and lifecycle of the MCP server
 */
class MCPManager extends EventEmitter {
  constructor() {
    super();
    this.mcpProcess = null;
    this.tools = [];
    this.isInitialized = false;
    this.messageBuffer = '';
    this.pendingRequests = new Map();
    this.requestId = 0;
  }

  /**
   * Initialize and spawn the Playwright MCP process
   */
  async initialize() {
    if (this.isInitialized) {
      console.log('[MCP Manager] Already initialized');
      return;
    }

    return new Promise((resolve, reject) => {
      try {
        console.log('[MCP Manager] Spawning Playwright MCP process...');

        // Spawn the MCP process
        // Use shell: true on Windows to find npx.cmd
        this.mcpProcess = spawn('npx', [
          '@playwright/mcp',
          '--browser',
          'chrome',
          '--timeout-action',
          '30000',
          '--timeout-navigation',
          '30000',
          '--viewport-size',
          '1280x720',
        ], {
          shell: true  // Required on Windows to find npx.cmd
        });

        // Handle stdout (MCP protocol messages)
        this.mcpProcess.stdout.on('data', (data) => {
          this.handleMCPOutput(data);
        });

        // Handle stderr (errors and logs)
        this.mcpProcess.stderr.on('data', (data) => {
          console.error('[MCP Process] Error:', data.toString());
        });

        // Handle process exit
        this.mcpProcess.on('exit', (code) => {
          console.log(`[MCP Process] Exited with code ${code}`);
          this.isInitialized = false;
          this.emit('exit', code);
        });

        // Handle process errors
        this.mcpProcess.on('error', (error) => {
          console.error('[MCP Process] Spawn error:', error);
          reject(error);
        });

        // Request tool list after a short delay (let MCP initialize)
        setTimeout(async () => {
          try {
            await this.requestToolList();
            this.isInitialized = true;
            console.log(`[MCP Manager] Initialized with ${this.tools.length} tools`);
            resolve();
          } catch (error) {
            reject(error);
          }
        }, 1000);
      } catch (error) {
        console.error('[MCP Manager] Initialization error:', error);
        reject(error);
      }
    });
  }

  /**
   * Handle output from MCP process
   */
  handleMCPOutput(data) {
    this.messageBuffer += data.toString();

    // Split by newlines to handle multiple messages
    const messages = this.messageBuffer.split('\n');

    // Keep the last incomplete message in the buffer
    this.messageBuffer = messages.pop() || '';

    // Process complete messages
    for (const message of messages) {
      if (message.trim()) {
        try {
          const parsed = JSON.parse(message);
          this.handleMCPMessage(parsed);
        } catch (error) {
          console.error('[MCP Manager] Failed to parse message:', message, error);
        }
      }
    }
  }

  /**
   * Handle parsed MCP protocol message
   */
  handleMCPMessage(message) {
    // Handle responses to our requests
    if (message.id !== undefined && this.pendingRequests.has(message.id)) {
      const { resolve, reject } = this.pendingRequests.get(message.id);
      this.pendingRequests.delete(message.id);

      if (message.error) {
        reject(new Error(message.error.message || 'MCP request failed'));
      } else {
        resolve(message.result);
      }
    }

    // Handle notifications
    if (message.method && !message.id) {
      this.emit('notification', message);
    }
  }

  /**
   * Send a request to the MCP process
   */
  sendRequest(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.requestId;
      const request = {
        jsonrpc: '2.0',
        id,
        method,
        params,
      };

      this.pendingRequests.set(id, { resolve, reject });

      // Send to MCP process via stdin
      this.mcpProcess.stdin.write(JSON.stringify(request) + '\n');

      // Timeout after 120 seconds to allow long-running tools like browser_wait_for
      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error(`MCP request timeout: ${method}`));
        }
      }, 120000);
    });
  }

  /**
   * Request list of available tools from MCP
   */
  async requestToolList() {
    try {
      const result = await this.sendRequest('tools/list');
      this.tools = result.tools || [];
      console.log('[MCP Manager] Loaded tools:', this.tools.map((t) => t.name).join(', '));
      return this.tools;
    } catch (error) {
      console.error('[MCP Manager] Failed to get tool list:', error);
      throw error;
    }
  }

  /**
   * Execute a tool
   */
  async executeTool(toolName, args) {
    if (!this.isInitialized) {
      throw new Error('MCP Manager not initialized');
    }

    try {
      console.log(`[MCP Manager] Executing tool: ${toolName}`, args);
      const result = await this.sendRequest('tools/call', {
        name: toolName,
        arguments: args,
      });
      console.log(`[MCP Manager] Tool ${toolName} result:`, result);
      return result;
    } catch (error) {
      console.error(`[MCP Manager] Tool ${toolName} failed:`, error);
      throw error;
    }
  }

  /**
   * Get list of available tools
   */
  getTools() {
    return this.tools;
  }

  /**
   * Shutdown the MCP process
   */
  async shutdown() {
    if (this.mcpProcess) {
      console.log('[MCP Manager] Shutting down MCP process...');
      this.mcpProcess.kill();
      this.mcpProcess = null;
      this.isInitialized = false;
    }
  }
}

module.exports = MCPManager;
