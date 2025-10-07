# Playwright MCP Desktop - True Client-Side Architecture

A desktop application built with Electron that provides **true client-side** Playwright browser automation through MCP (Model Context Protocol). Unlike the web version, Playwright MCP runs directly on your local machine in the Electron main process.

## Architecture

### True Client-Side Execution

```
┌─────────────────────────────────────────────────┐
│              Electron Desktop App               │
│                                                 │
│  ┌───────────────┐        ┌─────────────────┐ │
│  │  React UI     │  IPC   │  Main Process   │ │
│  │  (Renderer)   │◄──────►│                 │ │
│  │               │        │  Playwright MCP │ │
│  └───────────────┘        │  (Local)        │ │
│                           └─────────────────┘ │
└─────────────────────────────────────────────────┘
                    │
                    ▼
         ┌─────────────────────┐
         │   Backend API       │
         │   (LLM Only)        │
         │   Port: 8000        │
         └─────────────────────┘
```

### Key Differences from Web Version

| Feature | Web Version | Electron Version |
|---------|------------|------------------|
| **Playwright Execution** | Server-side (via mcp-proxy) | Client-side (Electron main process) |
| **Browser Location** | Runs on server | Runs on user's machine |
| **MCP Communication** | HTTP to proxy | IPC (Inter-Process Communication) |
| **Deployment** | Web browser | Desktop application |
| **True Client-Side** | ❌ No (needs proxy) | ✅ Yes |

## Installation

### Prerequisites

- **Node.js 16+** (for Electron and frontend)
- **Python 3.8+** (for backend LLM API)
- **OpenAI API key** (for LLM)

### Setup Steps

1. **Install root dependencies (Electron)**:
   ```bash
   npm install
   ```

2. **Install frontend dependencies**:
   ```bash
   cd frontend
   npm install
   cd ..
   ```

3. **Install Python dependencies** (for LLM backend only):
   ```bash
   cd backend
   python -m venv .venv

   # Activate virtual environment
   # Windows:
   .venv\Scripts\activate
   # Mac/Linux:
   source .venv/bin/activate

   # Install dependencies
   pip install -r requirements.txt

   # Return to root
   cd ..
   ```

   > Note: Python is only needed for the LLM backend API. Electron and MCP run via Node.js.

4. **Install Playwright MCP** (if not auto-installed):
   ```bash
   npm install -g @playwright/mcp
   ```

5. **Set up environment variables**:
   Create `.env` file in project root:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   ```

## Running the Application

### Development Mode

#### Option 1: Start Backend + Electron (Recommended)

```bash
# Terminal 1: Start backend API
npm run backend

# Terminal 2: Start Electron app (will also start React dev server)
npm run electron:dev

# Or use concurrently (starts both):
npm run dev
```

#### Option 2: Manually start all services

```bash
# Terminal 1: Backend
python backend/main.py

# Terminal 2: Frontend dev server
cd frontend 
npm start

# Terminal 3: Electron
npm run electron:dev
```

The Electron app will:
- Load React UI from `http://localhost:3000` (dev server)
- Spawn Playwright MCP process locally
- Connect to backend API at `http://localhost:8000`

### Production Mode

1. **Build the frontend**:
   ```bash
   npm run frontend:build
   ```

2. **Start Electron** (loads from built files):
   ```bash
   npm start
   ```

3. **Backend must still run separately**:
   ```bash
   python backend/main.py
   ```

## Building Executables

### Build for Current Platform

```bash
npm run build
```

### Build for Specific Platforms

```bash
# Windows
npm run build:win

# macOS
npm run build:mac

# Linux
npm run build:linux
```

Output will be in `dist/` directory.

## How It Works

### 1. Electron Main Process

**File**: `electron/main.js`

- Creates the application window
- Initializes MCP Manager
- Sets up IPC handlers for frontend communication
- Manages Playwright MCP process lifecycle

### 2. MCP Manager

**File**: `electron/mcp-manager.js`

- Spawns Playwright MCP process: `npx @playwright/mcp`
- Communicates via stdio (standard input/output)
- Implements MCP JSON-RPC protocol
- Handles tool listing and execution

### 3. Preload Script

**File**: `electron/preload.js`

- Creates secure bridge between main and renderer processes
- Exposes `window.electron.mcp` API to React app
- Uses `contextBridge` for security

### 4. Electron MCP Client

**File**: `frontend/src/services/electronMcpClient.ts`

- Frontend service that uses Electron IPC
- Communicates with main process to execute tools
- Truly runs Playwright on client machine

### 5. Agent Loop

**File**: `frontend/src/hooks/useAgentLoop.ts`

- Detects if running in Electron or browser
- Uses `ElectronMCPClient` in Electron
- Falls back to `MCPClientWorker` (proxy) in browser

## Architecture Flow

1. **User enters query** in React UI
2. **Frontend → Backend**: Send query with tools list
3. **Backend LLM**: Returns tool calls
4. **Frontend → Electron IPC**: Send tool execution request
5. **Main Process → MCP**: Execute Playwright tool locally
6. **MCP → Main Process**: Return result
7. **Main Process → Frontend**: Send result via IPC
8. **Frontend → Backend**: Send tool result to LLM
9. **Repeat** until final answer

## Available Scripts

### Root Package Scripts

```json
{
  "start": "electron .",                    // Run Electron app
  "dev": "concurrently backend & electron", // Dev mode
  "electron:dev": "NODE_ENV=development electron .",
  "frontend:start": "cd frontend && npm start",
  "frontend:build": "cd frontend && npm run build",
  "backend": "python backend/main.py",
  "build": "npm run frontend:build && electron-builder",
  "build:win": "...",
  "build:mac": "...",
  "build:linux": "..."
}
```

## IPC API Reference

### Methods (Renderer → Main)

```typescript
// Get list of tools
window.electron.mcp.getTools()
  → Promise<MCPTool[]>

// Execute a tool
window.electron.mcp.executeTool({ tool, args })
  → Promise<{ success: boolean; result?: any; error?: string }>

// Check initialization status
window.electron.mcp.isInitialized()
  → Promise<boolean>

// Reinitialize MCP
window.electron.mcp.reinitialize()
  → Promise<{ success: boolean }>
```

### Events (Main → Renderer)

```typescript
// MCP ready event
window.electron.mcp.onReady((data) => { ... })

// MCP error event
window.electron.mcp.onError((data) => { ... })

// MCP notifications
window.electron.mcp.onNotification((data) => { ... })

// MCP exit event
window.electron.mcp.onExit((data) => { ... })
```

## Debugging

### Enable DevTools

DevTools are automatically opened in development mode.

### View Logs

- **Main Process**: Check terminal where Electron was started
- **Renderer Process**: Check DevTools console
- **MCP Process**: Logged in main process stderr

### Common Issues

1. **MCP not initializing**:
   ```bash
   # Ensure Playwright MCP is installed
   npm install -g @playwright/mcp

   # Check if it runs
   npx @playwright/mcp --help
   ```

2. **IPC errors**:
   - Check that preload script is loaded
   - Verify `contextIsolation: true` in main.js
   - Check DevTools console for errors

3. **Backend not connecting**:
   - Ensure backend is running on port 8000
   - Check `.env` file has OPENAI_API_KEY

## Comparison: Web vs Electron

### Web Version (Browser + Proxy)
```
Browser → HTTP → MCP Proxy (localhost:8001) → Playwright MCP
                     ↑
              Still runs on server
```

### Electron Version (True Client-Side)
```
Electron Renderer → IPC → Electron Main → Playwright MCP
                                  ↑
                     Truly runs on client!
```

## Development Workflow

### Frontend Changes

1. Make changes in `frontend/src/`
2. React dev server auto-reloads
3. Electron will reflect changes immediately

### Main Process Changes

1. Make changes in `electron/`
2. Restart Electron: `npm run electron:dev`

### Backend Changes

1. Make changes in `backend/main.py`
2. Restart backend: `npm run backend`

## Distribution

### Package for Users

```bash
npm run build
```

This creates:
- **Windows**: `dist/Playwright MCP Desktop Setup.exe`
- **macOS**: `dist/Playwright MCP Desktop.dmg`
- **Linux**: `dist/Playwright MCP Desktop.AppImage`

Users can install and run without:
- Installing Python
- Running backend separately (if bundled)
- Setting up MCP proxy

### Future: Bundle Backend

To create a fully standalone app, you can:
1. Package Python backend with PyInstaller
2. Bundle in Electron app
3. Start backend from Electron main process

## License

MIT

## Conclusion

This Electron version provides **true client-side** Playwright execution, matching the architecture of modern AI IDEs like Cursor. The browser automation runs directly on the user's machine, not on a remote server.

**Key Achievement**: Playwright MCP now runs in the Electron main process, executing browser actions locally on the client machine! 🎉
