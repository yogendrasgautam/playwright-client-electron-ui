import { MCPTool } from "../types";

/**
 * Electron MCP Client
 * Communicates with Playwright MCP via Electron IPC
 * This runs MCP truly on the client side (not in browser, but in Electron's main process)
 */
class ElectronMCPClient {
  private tools: MCPTool[] = [];
  private isInitialized: boolean = false;
  private initPromise: Promise<void> | null = null;

  /**
   * Check if running in Electron environment
   */
  isElectronEnvironment(): boolean {
    return typeof window !== "undefined" && window.electron?.isElectron === true;
  }

  /**
   * Initialize the MCP client
   * Waits for MCP to be ready in the main process
   */
  async initialize(): Promise<void> {
    // Return existing initialization if in progress
    if (this.initPromise) {
      return this.initPromise;
    }

    // Return immediately if already initialized
    if (this.isInitialized) {
      console.log("[Electron MCP Client] Already initialized");
      return;
    }

    // Check if in Electron environment
    if (!this.isElectronEnvironment()) {
      throw new Error(
        "Not running in Electron environment. Please use the Electron app or mcp-proxy fallback."
      );
    }

    this.initPromise = this._doInitialize();
    return this.initPromise;
  }

  private async _doInitialize(): Promise<void> {
    try {
      console.log("[Electron MCP Client] Initializing...");

      // Set up MCP event listeners
      this.setupEventListeners();

      // Check if MCP is already initialized
      const isReady = await window.electron!.mcp.isInitialized();

      if (isReady) {
        // Get tools immediately if already ready
        this.tools = await window.electron!.mcp.getTools();
        console.log(
          `[Electron MCP Client] Loaded ${this.tools.length} tools:`,
          this.tools.map((t) => t.name)
        );
        this.isInitialized = true;
      } else {
        // Wait for MCP ready event
        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error("MCP initialization timeout"));
          }, 30000); // 30 second timeout

          window.electron!.mcp.onReady((data) => {
            clearTimeout(timeout);
            this.tools = data.tools;
            console.log(
              `[Electron MCP Client] MCP ready with ${this.tools.length} tools:`,
              this.tools.map((t: any) => t.name)
            );
            this.isInitialized = true;
            resolve();
          });

          window.electron!.mcp.onError((data) => {
            clearTimeout(timeout);
            reject(new Error(`MCP initialization failed: ${data.message}`));
          });
        });
      }

      console.log("[Electron MCP Client] Initialization complete");
    } catch (error) {
      console.error("[Electron MCP Client] Initialization failed:", error);
      this.initPromise = null;
      throw error;
    }
  }

  /**
   * Set up event listeners for MCP events
   */
  private setupEventListeners(): void {
    if (!window.electron) return;

    // Listen for MCP exit events
    window.electron.mcp.onExit((data) => {
      console.warn(
        `[Electron MCP Client] MCP process exited with code ${data.code}`
      );
      this.isInitialized = false;
      this.tools = [];
    });

    // Listen for MCP notifications
    window.electron.mcp.onNotification((notification) => {
      console.log("[Electron MCP Client] Notification:", notification);
    });
  }

  /**
   * Get list of available tools
   */
  getTools(): MCPTool[] {
    return this.tools;
  }

  /**
   * Execute a tool
   */
  async executeTool(toolName: string, args: Record<string, any>): Promise<any> {
    if (!this.isInitialized) {
      throw new Error("Electron MCP Client not initialized");
    }

    if (!window.electron) {
      throw new Error("Electron API not available");
    }

    try {
      console.log(`[Electron MCP Client] Executing tool: ${toolName}`, args);

      const result = await window.electron.mcp.executeTool({
        tool: toolName,
        args,
      });

      if (!result.success) {
        throw new Error(result.error || "Tool execution failed");
      }

      console.log(
        `[Electron MCP Client] Tool ${toolName} executed successfully`,
        result.result
      );

      return result.result;
    } catch (error) {
      console.error(`[Electron MCP Client] Tool ${toolName} failed:`, error);
      throw error;
    }
  }

  /**
   * Reinitialize MCP if needed
   */
  async reinitialize(): Promise<void> {
    if (!window.electron) {
      throw new Error("Electron API not available");
    }

    console.log("[Electron MCP Client] Reinitializing...");
    this.isInitialized = false;
    this.tools = [];
    this.initPromise = null;

    await window.electron.mcp.reinitialize();
    await this.initialize();
  }

  /**
   * Clean up event listeners
   */
  cleanup(): void {
    if (!window.electron) return;

    window.electron.mcp.removeListener("mcp:ready");
    window.electron.mcp.removeListener("mcp:error");
    window.electron.mcp.removeListener("mcp:exit");
    window.electron.mcp.removeListener("mcp:notification");
  }
}

export default ElectronMCPClient;
