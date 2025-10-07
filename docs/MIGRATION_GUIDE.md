# Migration Guide: Server-Side to Client-Side Architecture

This document explains the changes made to refactor the application from a server-side architecture to a client-side architecture (like Cursor IDE).

## Summary of Changes

### Architecture Change

**Before (Server-Side):**
```
Frontend → Backend (LLM + Playwright MCP execution) → Response
```

**After (Client-Side):**
```
Frontend → Backend (LLM only) → Tool Calls
    ↓
Frontend executes tools via MCP Proxy
    ↓
Frontend → Backend with results → Next action
```

## Files Modified

### Backend Changes

#### `backend/main.py`
- **Removed**: Playwright MCP client initialization
- **Removed**: MCP session management
- **Removed**: Direct tool execution
- **Removed**: WebSocket endpoint
- **Removed**: `/api/query` endpoint
- **Added**: `/api/chat` endpoint that returns tool calls instead of executing them
- **Simplified**: Now only handles LLM interactions

**Key Changes:**
```python
# Before: Backend executed tools
response = await graph.ainvoke({"messages": [...]})

# After: Backend returns tool calls
response = await model_with_tools.ainvoke(messages)
# Returns: { "tool_calls": [...] }
```

### Frontend Changes

#### `frontend/package.json`
- **Added**: `@modelcontextprotocol/sdk` dependency

#### `frontend/src/types/index.ts`
- **Added**: `ToolCall` interface
- **Added**: `ToolResult` interface
- **Added**: `ChatMessage` interface
- **Added**: `ChatResponse` interface
- **Added**: `MCPTool` interface
- **Updated**: `Message` interface to support tool calls
- **Updated**: `QuerySidebarProps` to remove `isConnected`

#### `frontend/src/App.tsx`
- **Removed**: WebSocket connection logic
- **Removed**: WebSocket state management
- **Added**: `useAgentLoop` hook integration
- **Simplified**: Now just renders UI and delegates to the hook

#### `frontend/src/components/QuerySidebar.tsx`
- **Removed**: `isConnected` prop and related UI
- **Updated**: Status indicator to show "Client-Side Browser Automation"

### New Files Created

#### `frontend/src/services/llmService.ts`
Service for communicating with the backend LLM API.
- Sends chat messages with tools
- Receives tool calls from LLM
- Handles errors

#### `frontend/src/services/mcpClient.ts`
Direct MCP client implementation (for reference, not used in browser).

#### `frontend/src/services/mcpClientWorker.ts`
Worker-based MCP client that communicates with the MCP proxy.
- Fetches available tools
- Executes tools via HTTP API
- Handles tool execution results

#### `frontend/src/hooks/useAgentLoop.ts`
Core agent orchestration logic.
- Manages conversation history
- Implements the agent loop:
  1. Send query to LLM
  2. Receive tool calls
  3. Execute tools locally
  4. Send results back to LLM
  5. Repeat until final answer
- Handles errors and max iterations

#### `mcp-proxy.py`
HTTP proxy server that bridges the frontend to Playwright MCP.
- Runs on port 8001
- Provides `/mcp/tools` endpoint
- Provides `/mcp/execute` endpoint
- Manages persistent MCP session

#### `start_all.py`
Startup script that launches all three services.

## Data Flow Comparison

### Before (Server-Side)

```
User Query
    ↓
Frontend sends query via WebSocket
    ↓
Backend receives query
    ↓
Backend: LLM decides action
    ↓
Backend: Execute Playwright tool
    ↓
Backend: Send result to LLM
    ↓
Backend: Repeat until done
    ↓
Backend sends final response
    ↓
Frontend displays result
```

### After (Client-Side)

```
User Query
    ↓
Frontend: Initialize MCP client
    ↓
Frontend: Load available tools
    ↓
Frontend → Backend: Send query + tools
    ↓
Backend: LLM returns tool calls
    ↓
Frontend: Execute tools via MCP proxy
    ↓
MCP Proxy → Playwright MCP: Execute
    ↓
Frontend: Receive tool results
    ↓
Frontend → Backend: Send results + ask for next step
    ↓
Backend: LLM returns more tool calls OR final answer
    ↓
Frontend: Repeat until final answer
    ↓
Frontend: Display result
```

## Benefits of New Architecture

1. **Separation of Concerns**
   - Backend: Pure LLM processing
   - Frontend: Tool execution and orchestration
   - MCP Proxy: Bridge between browser and native tools

2. **Reduced Server Load**
   - Server doesn't execute browser automation
   - Tools run locally on client machine
   - Server only processes text (LLM calls)

3. **Better Scalability**
   - Backend can handle more concurrent users
   - Each client handles their own tool execution
   - No server-side browser instances needed

4. **Cursor-like Architecture**
   - Similar to how Cursor IDE works
   - LLM on cloud, tools on local machine
   - Better privacy (data doesn't leave client)

## Migration Steps for Users

1. **Install new dependencies**:
   ```bash
   cd frontend
   npm install
   ```

2. **Start all services**:
   ```bash
   python start_all.py
   ```

   Or manually:
   ```bash
   # Terminal 1
   python backend/main.py

   # Terminal 2
   python mcp-proxy.py

   # Terminal 3
   cd frontend && npm start
   ```

3. **Access the application**:
   - Frontend: http://localhost:3000
   - Backend: http://localhost:8000
   - MCP Proxy: http://localhost:8001

## Breaking Changes

1. **WebSocket removed**: The application no longer uses WebSocket. All communication is HTTP-based.

2. **API endpoints changed**:
   - Removed: `POST /api/query`
   - Removed: `WebSocket /ws`
   - Added: `POST /api/chat`

3. **MCP Proxy required**: You must now run the MCP proxy server (`mcp-proxy.py`) for tool execution.

4. **Three servers instead of two**: You now need to run:
   - Backend API (port 8000)
   - MCP Proxy (port 8001)
   - Frontend (port 3000)

## Testing the New Architecture

1. Start all services using `python start_all.py`
2. Open http://localhost:3000
3. Enter a test query: "Open google.com"
4. Watch the agent loop in action:
   - Status: "Thinking..."
   - Status: "Executing: browser_navigate"
   - Tool executed: browser_navigate
   - Result: Success message

## Troubleshooting

### Issue: MCP Proxy not connecting
**Solution**: Ensure Playwright MCP is installed globally:
```bash
npm install -g @playwright/mcp
```

### Issue: Tools not executing
**Solution**: Check all three servers are running and healthy:
```bash
curl http://localhost:8000/api/health
curl http://localhost:8001/health
```

### Issue: Frontend can't reach backend
**Solution**: Check CORS settings and ensure both servers are on localhost.

## Future Enhancements

1. **WebSocket for streaming**: Add WebSocket for real-time LLM streaming
2. **Better error handling**: More detailed error messages and recovery
3. **Tool result caching**: Cache tool results to avoid re-execution
4. **Multi-browser support**: Allow switching between browsers
5. **Session persistence**: Save and restore agent sessions

## Conclusion

The new client-side architecture provides better separation of concerns, reduced server load, and a more scalable solution. It follows the same pattern as modern AI IDEs like Cursor, where the LLM runs on the cloud but tools execute locally.
