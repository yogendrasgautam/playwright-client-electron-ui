# Playwright MCP Browser Automation Application

A modern application that provides a user-friendly interface for browser automation using Playwright through the Model Context Protocol (MCP). Available in **two deployment modes**:

1. **Web Application**: Browser-based with React frontend, FastAPI backend, and MCP proxy
2. **Electron Desktop App**: True client-side execution with MCP running locally in Electron

> 💡 **Quick Links**:
> - [Electron Quick Start](docs/QUICKSTART_ELECTRON.md) - Get Electron app running fast
> - [Electron Details](docs/ELECTRON_README.md) - Complete Electron guide

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running the Application](#running-the-application)
- [NPM Scripts Reference](#npm-scripts-reference)
- [Project Structure](#project-structure)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)

## Architecture Overview

This application supports two deployment modes with different architectures:

### Mode 1: Web Application (Browser-Based)

```
Browser → React UI → HTTP (8000) → Backend LLM API
              ↓
         HTTP (8001)
              ↓
         MCP Proxy → Playwright MCP → Browser Automation
```

**Components:**
- Frontend (port 3000): React UI with agent loop
- Backend API (port 8000): LLM processing only
- MCP Proxy (port 8001): Bridges browser to Playwright
- Playwright MCP: Browser automation engine

**Use Cases:** Development, testing, web deployment

### Mode 2: Electron Desktop (True Client-Side)

```
Electron Window → Renderer (React)
                     ↓ (IPC)
                 Main Process → Playwright MCP → Browser Automation
                     ↓ (HTTP 8000)
                 Backend LLM API
```

**Components:**
- Electron: Desktop application wrapper
- Renderer: React UI (same as web)
- Main Process: Manages Playwright MCP via IPC
- Backend API (port 8000): LLM processing only
- Playwright MCP: Runs locally in Electron

**Use Cases:** Desktop distribution, true client-side execution

### Key Differences

| Feature | Web Mode | Electron Mode |
|---------|----------|---------------|
| **MCP Proxy** | Required (port 8001) | Not needed (IPC) |
| **Deployment** | Browser | Desktop app |
| **Playwright Location** | Server-side via proxy | Client-side in Electron |
| **Startup** | `npm run start:web` | `npm run dev` |

## Flow Diagram

```
1. User enters query in Frontend
   ↓
2. Frontend → Backend: Send query with available tools
   ↓
3. Backend LLM: Returns tool call (e.g., "browser_navigate")
   ↓
4. Frontend → MCP Proxy: Execute tool with arguments
   ↓
5. MCP Proxy → Playwright MCP: Execute browser action
   ↓
6. Playwright MCP returns result
   ↓
7. Frontend → Backend: Send tool result to LLM
   ↓
8. Backend LLM: Decides next action (more tools or final answer)
   ↓
9. Repeat steps 3-8 until final answer
   ↓
10. Display final answer to user
```

## Components

### Backend API Server (Port 8000)
- **Purpose**: Handles LLM requests only
- **Technology**: FastAPI + LangChain
- **Key Endpoints**:
  - `POST /api/chat` - Processes messages and returns tool calls
  - `GET /api/health` - Health check

### MCP Proxy Server (Port 8001)
- **Purpose**: Bridges frontend to Playwright MCP
- **Technology**: FastAPI + MCP SDK
- **Key Endpoints**:
  - `GET /mcp/tools` - Returns available Playwright tools
  - `POST /mcp/execute` - Executes a tool and returns result

### Frontend React App (Port 3000)
- **Purpose**: User interface and agent orchestration
- **Technology**: React + TypeScript
- **Key Components**:
  - `useAgentLoop` hook - Orchestrates the LLM ↔ Tool execution loop
  - `llmService` - Communicates with backend LLM
  - `mcpClientWorker` - Executes tools via MCP proxy
  - `QuerySidebar` - User input and message display
  - `BrowserView` - Displays automation results

## Prerequisites

- **Node.js 16+** - For frontend and Electron
- **Python 3.8+** - For backend LLM API
- **OpenAI API Key** - For LLM processing
- **Git** (optional) - For cloning the repository

## Installation

### Step-by-Step Setup

1. **Clone and navigate to the project directory**:

   ```bash
   git clone <repository-url>
   cd playwright-client
   ```

2. **Install root dependencies** (Electron and build tools):

   ```bash
   npm install
   ```

3. **Install frontend dependencies**:

   ```bash
   cd frontend
   npm install
   cd ..
   ```

4. **Install Python backend dependencies** (with virtual environment):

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

   # Return to project root
   cd ..
   ```

5. **Install Playwright MCP** (required for Electron mode):

   ```bash
   npm install -g @playwright/mcp
   ```

6. **Set up environment variables**:

   Create a `.env` file in the project root:
   ```bash
   echo "OPENAI_API_KEY=your_openai_api_key_here" > .env
   ```

   Or create manually:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   ```

## Running the Application

### Web Application Mode

**Important**: Activate the Python virtual environment before running!

#### Option 1: Using the startup script (Recommended)

```bash
# Activate virtual environment first
cd backend
# Windows:
.venv\Scripts\activate
# Mac/Linux:
source .venv/bin/activate
cd ..

# Start all services
npm run start:web
```

This will start all three services:
- Backend API (port 8000)
- MCP Proxy (port 8001)
- Frontend (port 3000)

**Access**: Open http://localhost:3000 in your browser

#### Option 2: Manual startup (3 terminals)

**Terminal 1 - Backend API:**
```bash
cd backend
# Windows: .venv\Scripts\activate | Mac/Linux: source .venv/bin/activate
.venv\Scripts\activate
python main.py
```

**Terminal 2 - MCP Proxy:**
```bash
cd backend
# Windows: .venv\Scripts\activate | Mac/Linux: source .venv/bin/activate
.venv\Scripts\activate
python mcp_proxy.py
```

**Terminal 3 - Frontend:**
```bash
cd frontend
npm start
```

**Access**:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- MCP Proxy: http://localhost:8001

### Electron Desktop Mode

**Important**: Activate the Python virtual environment before running!

#### Option 1: Using concurrently (Recommended)

```bash
# Activate virtual environment first
cd backend
# Windows: .venv\Scripts\activate | Mac/Linux: source .venv/bin/activate
.venv\Scripts\activate
cd ..

# Start both backend and Electron
npm run dev
```

This starts:
- Backend API (port 8000)
- Electron app with MCP running locally

**The Electron app will**:
- Open a desktop window
- Start Playwright MCP locally (on your machine!)
- Load React UI from dev server
- Connect to backend for LLM

#### Option 2: Two terminals

**Terminal 1 - Backend:**
```bash
cd backend
# Windows: .venv\Scripts\activate | Mac/Linux: source .venv/bin/activate
.venv\Scripts\activate
cd ..
npm run backend
```

**Terminal 2 - Electron:**
```bash
npm run electron:dev
```

> 📖 **See [Electron Quick Start](docs/QUICKSTART_ELECTRON.md) for detailed Electron guide**

## Usage

1. **Open the application** in your browser at http://localhost:3000
2. **Enter a natural language query** in the left sidebar text area
3. **Click "Execute Query"** to run the automation
4. **Watch the agent loop** as it:
   - Asks the LLM what to do
   - Executes tools locally via MCP
   - Sends results back to LLM
   - Repeats until task is complete
5. **View results** in the right panel and activity log

### Example Queries

- "Open google.com and search for 'playwright'"
- "Navigate to dev.mbodev.me and login"
- "Take a screenshot of the current page"
- "Click on the login button"
- "Fill out a form with test data"
- "Extract text from a specific element"

## Project Structure

```
playwright-client/
├── backend/
│   ├── main.py              # FastAPI server (LLM only)
│   ├── mcp_proxy.py         # MCP proxy server
│   ├── start_web.py         # Web mode startup script
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── QuerySidebar.tsx    # User input sidebar
│   │   │   └── BrowserView.tsx     # Results display
│   │   ├── hooks/
│   │   │   └── useAgentLoop.ts     # Agent orchestration
│   │   ├── services/
│   │   │   ├── llmService.ts       # Backend API client
│   │   │   ├── mcpClientWorker.ts  # MCP proxy client
│   │   │   └── electronMcpClient.ts # Electron MCP client
│   │   ├── types/
│   │   │   └── index.ts            # TypeScript types
│   │   ├── App.tsx                 # Main component
│   │   ├── App.css
│   │   ├── index.tsx
│   │   └── index.css
│   └── package.json
├── electron/
│   ├── main.js              # Electron main process
│   ├── mcp-manager.js       # MCP process manager
│   └── preload.js           # IPC bridge
├── docs/                   # Documentation
├── package.json            # Node.js scripts and dependencies
└── README.md
```

## API Documentation

### Backend API Endpoints

#### POST /api/chat
Process chat messages and return LLM response with tool calls.

**Request:**
```json
{
  "messages": [
    {
      "role": "user",
      "content": "Open google.com"
    }
  ],
  "tools": [
    {
      "type": "function",
      "function": {
        "name": "browser_navigate",
        "description": "Navigate to a URL",
        "parameters": {
          "type": "object",
          "properties": {
            "url": { "type": "string" }
          },
          "required": ["url"]
        }
      }
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "message": "Chat processed successfully",
  "response": {
    "role": "assistant",
    "content": "",
    "tool_calls": [
      {
        "id": "call_1",
        "type": "function",
        "function": {
          "name": "browser_navigate",
          "arguments": "{\"url\": \"https://google.com\"}"
        }
      }
    ]
  }
}
```

### MCP Proxy Endpoints

#### GET /mcp/tools
Get list of available Playwright MCP tools.

**Response:**
```json
{
  "tools": [
    {
      "name": "browser_navigate",
      "description": "Navigate to a URL",
      "inputSchema": {
        "type": "object",
        "properties": {
          "url": { "type": "string" }
        },
        "required": ["url"]
      }
    }
  ]
}
```

#### POST /mcp/execute
Execute a Playwright MCP tool.

**Request:**
```json
{
  "tool": "browser_navigate",
  "arguments": {
    "url": "https://google.com"
  }
}
```

**Response:**
```json
{
  "success": true,
  "result": "Navigated to https://google.com"
}
```

## Troubleshooting

### Virtual Environment Issues

**Problem**: `ModuleNotFoundError` when running Python scripts

**Solution**:
```bash
# Make sure virtual environment is activated
cd backend
# Windows:
.venv\Scripts\activate
# Mac/Linux:
source .venv/bin/activate

# Verify activation (should show .venv path):
which python  # Mac/Linux
where python  # Windows

# Reinstall dependencies if needed:
pip install -r requirements.txt
```

### Web Mode Issues

**Problem**: MCP Proxy connection failed (port 8001)

**Solutions**:
- Ensure all services started: `npm run start:web`
- Check Playwright MCP installed: `npm install -g @playwright/mcp`
- Verify port 8001 not in use: `netstat -ano | findstr :8001` (Windows)
- Check MCP proxy logs for errors

**Problem**: Backend API not responding (port 8000)

**Solutions**:
- Verify backend running and venv activated
- Check `.env` file has `OPENAI_API_KEY`
- Test endpoint: `curl http://localhost:8000/api/health`
- Check Python dependencies installed

### Electron Mode Issues

**Problem**: Electron won't start

**Solutions**:
- Ensure backend running separately: `npm run backend`
- Check electron dependencies: `npm install`
- Try: `npm run electron:dev`
- Check for port conflicts (backend on 8000)

**Problem**: MCP not initializing in Electron

**Solutions**:
- Install Playwright MCP globally: `npm install -g @playwright/mcp`
- Check Electron DevTools console for errors
- Try reinitializing from Electron menu

### Common Issues

**Problem**: Port already in use

**Solutions**:
```bash
# Find process using port (Windows):
netstat -ano | findstr :3000
taskkill /PID <process_id> /F

# Find process using port (Mac/Linux):
lsof -i :3000
kill -9 <PID>
```

**Problem**: Dependencies not installing

**Solutions**:
```bash
# Clear caches and reinstall:
rm -rf node_modules package-lock.json
npm install

# For Python:
cd backend
pip install --upgrade pip
pip install -r requirements.txt
```

**Problem**: IDE not recognizing Python interpreter

**Solutions**:
- VS Code: Select interpreter → `backend/.venv/Scripts/python.exe`
- PyCharm: Settings → Project → Python Interpreter → Add → `backend/.venv`

### Logs

- **Backend logs**: Terminal where you started `backend/main.py`
- **MCP Proxy logs**: Terminal where you started `mcp-proxy.py`
- **Frontend logs**: Browser developer console
- **Agent loop progress**: Visible in the left sidebar

## Development

### Adding New Features

1. **Backend**: Modify `backend/main.py` for new API endpoints
2. **MCP Proxy**: Update `mcp-proxy.py` for MCP-related changes
3. **Frontend**: Update React components in `frontend/src/`
4. **Agent Loop**: Modify `frontend/src/hooks/useAgentLoop.ts`

### Environment Variables

- `OPENAI_API_KEY`: Required for LangChain model initialization

## NPM Scripts Reference

| Command | Description | When to Use |
|---------|-------------|-------------|
| `npm run start:web` | Start all web mode services | Web development/deployment |
| `npm run dev` | Start Electron + backend | Electron development |
| `npm start` | Start Electron app only | Electron production |
| `npm run backend` | Start backend API only | Manual backend startup |
| `npm run mcp-proxy` | Start MCP proxy only | Manual web mode startup |
| `npm run frontend:start` | Start React dev server | Manual frontend startup |
| `npm run frontend:build` | Build React for production | Before Electron build |
| `npm run build` | Build Electron executable | Create distributable app |
| `npm run build:win` | Build for Windows | Windows distribution |
| `npm run build:mac` | Build for macOS | macOS distribution |
| `npm run build:linux` | Build for Linux | Linux distribution |

## Additional Documentation

- [Electron Quick Start](docs/QUICKSTART_ELECTRON.md) - Fast Electron setup
- [Electron Desktop Guide](docs/ELECTRON_README.md) - Complete Electron details
- [Migration Guide](docs/MIGRATION_GUIDE.md) - Migrating from old architectures

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - This project is for educational and development purposes.
