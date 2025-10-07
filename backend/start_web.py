#!/usr/bin/env python3
"""
Startup script for Playwright MCP Web Application Mode
This script starts all necessary servers for web mode:
1. Backend API server (port 8000) - Handles LLM requests
2. MCP Proxy server (port 8001) - Bridges frontend to Playwright MCP
3. Frontend React app (port 3000) - User interface

Note: For Electron desktop mode, use 'npm run dev' instead.
"""

import subprocess
import sys
import time
import os
from pathlib import Path

# Change to project root directory
SCRIPT_DIR = Path(__file__).parent.absolute()
PROJECT_ROOT = SCRIPT_DIR.parent
os.chdir(PROJECT_ROOT)

def print_banner():
    """Print a welcome banner"""
    banner = """
    ╔════════════════════════════════════════════════════════════╗
    ║  Playwright MCP - Web Application Mode                     ║
    ║  Starting all services...                                  ║
    ╚════════════════════════════════════════════════════════════╝
    """
    print(banner)

def check_dependencies():
    """Check if all required dependencies are installed"""
    print("Checking dependencies...")

    # Check Python dependencies
    try:
        import fastapi
        import uvicorn
        import langchain
        print("✓ Python dependencies installed")
    except ImportError as e:
        print(f"✗ Missing Python dependency: {e}")
        print("  Please run: pip install -r backend/requirements.txt")
        return False

    # Check if Node.js is available
    try:
        subprocess.run(["node", "--version"], capture_output=True, check=True)
        print("✓ Node.js installed")
    except (subprocess.CalledProcessError, FileNotFoundError):
        print("✗ Node.js not found")
        print("  Please install Node.js from https://nodejs.org/")
        return False

    # Check if frontend dependencies are installed
    frontend_node_modules = Path("frontend/node_modules")
    if not frontend_node_modules.exists():
        print("✗ Frontend dependencies not installed")
        print("  Please run: cd frontend && npm install")
        return False
    else:
        print("✓ Frontend dependencies installed")

    return True

def start_backend():
    """Start the backend API server"""
    print("\n[1/3] Starting Backend API Server (port 8000)...")
    backend_process = subprocess.Popen(
        [sys.executable, "backend/main.py"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True
    )
    time.sleep(2)  # Give it time to start
    print("✓ Backend API server started")
    return backend_process

def start_mcp_proxy():
    """Start the MCP proxy server"""
    print("\n[2/3] Starting MCP Proxy Server (port 8001)...")
    mcp_proxy_process = subprocess.Popen(
        [sys.executable, "backend/mcp_proxy.py"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True
    )
    time.sleep(2)  # Give it time to start
    print("✓ MCP Proxy server started")
    return mcp_proxy_process

def start_frontend():
    """Start the frontend React app"""
    print("\n[3/3] Starting Frontend React App (port 3000)...")
    print("This may take a moment...")

    frontend_process = subprocess.Popen(
        ["npm", "start"],
        cwd="frontend",
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        shell=True  # Required for Windows
    )
    time.sleep(5)  # Give it time to start
    print("✓ Frontend React app starting...")
    return frontend_process

def main():
    """Main function to orchestrate the startup"""
    print_banner()

    if not check_dependencies():
        print("\n✗ Dependency check failed. Please resolve the issues above.")
        sys.exit(1)

    print("\n" + "="*60)
    print("Starting all services...")
    print("="*60)

    processes = []

    try:
        # Start backend
        backend = start_backend()
        processes.append(("Backend API", backend))

        # Start MCP proxy
        mcp_proxy = start_mcp_proxy()
        processes.append(("MCP Proxy", mcp_proxy))

        # Start frontend
        frontend = start_frontend()
        processes.append(("Frontend", frontend))

        print("\n" + "="*60)
        print("All services started successfully!")
        print("="*60)
        print("\nAccess the application at:")
        print("  • Frontend:    http://localhost:3000")
        print("  • Backend API: http://localhost:8000")
        print("  • MCP Proxy:   http://localhost:8001")
        print("\nPress Ctrl+C to stop all services")
        print("="*60 + "\n")

        # Keep the script running and monitor processes
        while True:
            time.sleep(1)

            # Check if any process has died
            for name, proc in processes:
                if proc.poll() is not None:
                    print(f"\n✗ {name} has stopped unexpectedly!")
                    raise KeyboardInterrupt

    except KeyboardInterrupt:
        print("\n\nShutting down all services...")
        for name, proc in processes:
            print(f"Stopping {name}...")
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()

        print("All services stopped.")
        sys.exit(0)

if __name__ == "__main__":
    main()
