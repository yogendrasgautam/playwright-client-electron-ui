// Tool call types
export interface ToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string; // JSON string
  };
}

export interface ToolResult {
  tool_call_id: string;
  role: "tool";
  name: string;
  content: string;
}

// Chat message types
export interface ChatMessage {
  role: "user" | "assistant" | "tool";
  content: string;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
}

export interface ChatResponse {
  success: boolean;
  message: string;
  response?: {
    role: string;
    content: string;
    tool_calls?: ToolCall[];
  };
}

// MCP Tool definition
export interface MCPTool {
  name: string;
  description: string;
  inputSchema: {
    type: string;
    properties: Record<string, any>;
    required?: string[];
  };
}

// Legacy WebSocket types (for backward compatibility)
export interface WebSocketMessage {
  type: "query" | "status" | "result" | "error";
  query?: string;
  message?: string;
  result?: string;
}

// UI Message types
export interface Message {
  id: number;
  type: "status" | "result" | "error" | "user" | "assistant" | "tool";
  message?: string;
  query?: string;
  result?: string;
  timestamp: Date;
  toolCalls?: ToolCall[];
}

// Query Session types
export interface QuerySession {
  id: string;
  title: string;
  query: string;
  timestamp: Date;
  messages: Message[];
  isExpanded: boolean;
  isCompleted: boolean;
}

export interface QuerySidebarProps {
  onQuerySubmit: (query: string) => void;
  isProcessing: boolean;
}

export interface BrowserViewProps {
  messages: Message[];
  isProcessing: boolean;
}
