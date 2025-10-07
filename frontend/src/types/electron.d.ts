/**
 * TypeScript declarations for Electron IPC exposed via preload script
 * This allows TypeScript to understand the window.electron API
 */

interface ElectronMCPAPI {
  getTools: () => Promise<Array<{
    name: string;
    description: string;
    inputSchema: {
      type: string;
      properties: Record<string, any>;
      required?: string[];
    };
  }>>;

  executeTool: (params: {
    tool: string;
    args: Record<string, any>;
  }) => Promise<{
    success: boolean;
    result?: any;
    error?: string;
  }>;

  isInitialized: () => Promise<boolean>;

  reinitialize: () => Promise<{ success: boolean }>;

  onReady: (callback: (data: { tools: any[] }) => void) => void;

  onError: (callback: (data: { message: string }) => void) => void;

  onNotification: (callback: (data: any) => void) => void;

  onExit: (callback: (data: { code: number }) => void) => void;

  removeListener: (channel: string) => void;
}

interface ElectronAPI {
  mcp: ElectronMCPAPI;
  platform: string;
  isElectron: boolean;
}

declare global {
  interface Window {
    electron?: ElectronAPI;
  }
}

export {};
