# Quick Start: Electron Desktop App

Get the **true client-side** Playwright MCP Desktop app running in 3 steps!

## Prerequisites

- Node.js 16+
- Python 3.8+
- OpenAI API key

## Installation (One-Time Setup)

```bash
# 1. Install root dependencies (Electron)
npm install

# 2. Install frontend dependencies
cd frontend && npm install && cd ..

# 3. Install Python backend dependencies (for LLM backend only)
cd backend
python -m venv .venv
# Activate: Windows: .venv\Scripts\activate | Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
cd ..

# 4. Create .env file with your OpenAI API key
echo "OPENAI_API_KEY=your_key_here" > .env
```

## Running the App

### Quick Start (2 commands)

```bash
# Terminal 1: Start backend
npm run backend

# Terminal 2: Start Electron app in dev mode
npm run electron:dev
```

That's it! The Electron app will:
- Open a desktop window
- Start Playwright MCP locally (truly on your machine!)
- Load the React UI from dev server
- Connect to backend for LLM

### How to Use

1. **Enter a query** like: "navigate to google.com"
2. **Watch it execute** locally on your machine
3. **See results** in the UI

## What's Different from Web Version?

### Web Version (Browser)
- Needs `mcp-proxy.py` running on port 8001
- Playwright runs on server (via proxy)
- Works in any browser

### Electron Version (Desktop) ✅
- **No proxy needed!**
- Playwright runs **directly on your machine**
- True client-side execution (like Cursor IDE)
- Desktop app

## Verify It's Working

### Check Logs

**Backend Terminal**:
```
INFO:     Started server process
LLM model initialized successfully
```

**Electron Terminal**:
```
[MCP Manager] Spawning Playwright MCP process...
[MCP Manager] Loaded tools: browser_navigate, browser_click, ...
[Electron Main] MCP Manager initialized successfully
```

**Frontend Console** (in DevTools):
```
Initializing MCP client (Electron)...
Loaded 15 tools: browser_navigate, browser_click, ...
MCP client initialized successfully (running locally in Electron)
```

### Test Query

1. Enter: "navigate to example.com"
2. Should see:
   - Status: "Thinking..."
   - Status: "Executing: browser_navigate"
   - Tool executed: browser_navigate
   - Result: Success message

## Building for Distribution

### Development Build

```bash
npm run build
```

Creates executable in `dist/` folder.

### Platform-Specific Builds

```bash
npm run build:win   # Windows
npm run build:mac   # macOS
npm run build:linux # Linux
```

## Troubleshooting

### Issue: "Playwright MCP not found"

```bash
npm install -g @playwright/mcp
```

### Issue: "Backend not connecting"

1. Check backend is running on port 8000
2. Check `.env` has `OPENAI_API_KEY`
3. Try: `python backend/main.py`

### Issue: "MCP not initializing in Electron"

1. Check terminal logs for errors
2. Ensure `@playwright/mcp` is installed globally
3. Try reinstalling: `npm install -g @playwright/mcp`

## Architecture

```
┌─────────────────────────────────┐
│   Electron Desktop App          │
│                                 │
│  ┌─────────┐    IPC    ┌──────┐│
│  │ React   │◄─────────►│ Main ││
│  │ (UI)    │           │Process││
│  └─────────┘           │      ││
│                        │ MCP  ││ ← Runs HERE (client)
│                        └──────┘│
└─────────────────────────────────┘
            │
            ▼ HTTP
    ┌─────────────────┐
    │ Backend (LLM)   │
    │ Port: 8000      │
    └─────────────────┘
```

## Success! 🎉

You now have a **true client-side** Playwright automation app running locally on your machine, just like Cursor IDE!
