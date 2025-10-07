import { MCPTool } from "../types";

/**
 * Worker-based MCP Client for Playwright browser automation
 * This uses a Web Worker to communicate with a local MCP proxy server
 *
 * Architecture:
 * Frontend App -> MCPClientWorker -> MCP Proxy Server -> Playwright MCP
 */
class MCPClientWorker {
  private worker: Worker | null = null;
  private tools: MCPTool[] = [];
  private isInitialized: boolean = false;
  private pendingRequests: Map<
    string,
    { resolve: (value: any) => void; reject: (error: any) => void }
  > = new Map();

  /**
   * Initialize the MCP client worker
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log("MCP client worker already initialized");
      return;
    }

    try {
      console.log("Initializing MCP client worker...");

      // For now, we'll use a simple API-based approach
      // Fetch tools from a local MCP proxy endpoint
      const response = await fetch("http://localhost:8001/mcp/tools");
      if (!response.ok) {
        throw new Error(
          `Failed to fetch tools: ${response.status} ${response.statusText}`
        );
      }

      const data = await response.json();
      this.tools = data.tools;

      console.log(`Loaded ${this.tools.length} tools from MCP proxy`);

      // Validate that tools were loaded
      if (this.tools.length === 0) {
        throw new Error(
          "No tools loaded from MCP proxy. Please ensure:\n" +
          "1. MCP proxy server is running (http://localhost:8001)\n" +
          "2. Playwright MCP is installed: npm install -g @playwright/mcp\n" +
          "3. Check MCP proxy logs for errors"
        );
      }

      this.isInitialized = true;
      console.log("MCP client worker initialized successfully with tools:",
        this.tools.map(t => t.name).join(", "));
    } catch (error) {
      console.error("Failed to initialize MCP client worker:", error);
      this.isInitialized = false;
      throw error; // Re-throw to let caller handle the error
    }
  }

  /**
   * Get list of available tools
   */
  getTools(): MCPTool[] {
    return this.tools;
  }

  /**
   * Execute a tool with given arguments
   */
  async executeTool(toolName: string, args: Record<string, any>): Promise<any> {
    if (!this.isInitialized) {
      throw new Error("MCP client worker not initialized");
    }

    try {
      console.log(`Executing tool: ${toolName}`, args);

      // Call the MCP proxy endpoint to execute the tool
      const response = await fetch("http://localhost:8001/mcp/execute", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tool: toolName,
          arguments: args,
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Tool execution failed: ${response.status} ${response.statusText}`
        );
      }

      const result = await response.json();
      console.log(`Tool ${toolName} executed successfully`, result);

      return result;
    } catch (error) {
      console.error(`Failed to execute tool ${toolName}:`, error);
      throw error;
    }
  }

  /**
   * Close the MCP client worker
   */
  async close(): Promise<void> {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.isInitialized = false;
      console.log("MCP client worker closed");
    }
  }
}

export default MCPClientWorker;
