"""
MCP Proxy Server
This server acts as a bridge between the browser-based frontend and the Playwright MCP server.
It runs locally and provides HTTP endpoints for the frontend to interact with MCP tools.
"""

import asyncio
import json
import logging
from typing import Any, Dict, List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from contextlib import AsyncExitStack
from langchain_mcp_adapters.client import MultiServerMCPClient
from langchain_mcp_adapters.tools import load_mcp_tools
from dotenv import load_dotenv

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="MCP Proxy Server")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ToolExecutionRequest(BaseModel):
    tool: str
    arguments: Dict[str, Any]


class ToolExecutionResponse(BaseModel):
    success: bool
    result: Any = None
    error: str = None


# Global variables for MCP client
mcp_client = None
mcp_session = None
session_exit_stack = None
tools = []


async def initialize_mcp_client():
    """Initialize the MCP client and session"""
    global mcp_client, mcp_session, session_exit_stack, tools

    try:
        load_dotenv()

        # Set up MCP client
        mcp_client = MultiServerMCPClient(
            {
                "playwright": {
                    "command": "npx",
                    "args": [
                        "@playwright/mcp",
                        "--browser",
                        "chrome",
                        "--timeout-action",
                        "30000",
                        "--timeout-navigation",
                        "30000",
                        "--viewport-size",
                        "1280x720",
                    ],
                    "transport": "stdio",
                }
            }
        )

        # Create a persistent session
        session_exit_stack = AsyncExitStack()
        await session_exit_stack.__aenter__()

        # Get persistent session for playwright server
        mcp_session = await session_exit_stack.enter_async_context(
            mcp_client.session("playwright")
        )

        # Load tools
        tools_list = await load_mcp_tools(mcp_session)
        tools = tools_list

        logger.info(f"Loaded {len(tools)} tools from Playwright MCP server")

    except Exception as e:
        logger.error(f"Error initializing MCP client: {e}")
        raise


@app.on_event("startup")
async def startup_event():
    """Initialize MCP client on startup"""
    await initialize_mcp_client()


@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup MCP session on shutdown"""
    global session_exit_stack

    if session_exit_stack:
        try:
            await session_exit_stack.__aexit__(None, None, None)
            logger.info("MCP session closed")
        except Exception as e:
            logger.error(f"Error closing session: {e}")


@app.get("/mcp/tools")
async def get_tools():
    """Get list of available MCP tools"""
    if not tools:
        raise HTTPException(status_code=503, detail="MCP client not initialized")

    # Convert tools to JSON-serializable format
    tools_json = []
    for tool in tools:
        # Extract tool schema
        tool_dict = {
            "name": tool.name,
            "description": tool.description,
            "inputSchema": {
                "type": "object",
                "properties": {},
                "required": [],
            },
        }

        # Try to extract schema from the tool
        if hasattr(tool, "args_schema") and tool.args_schema:
            try:
                # Try calling .schema() first (for Pydantic models)
                schema = tool.args_schema.schema()
            except AttributeError:
                # If it fails, it's already a dict
                schema = tool.args_schema

            tool_dict["inputSchema"] = {
                "type": "object",
                "properties": schema.get("properties", {}),
                "required": schema.get("required", []),
            }

        tools_json.append(tool_dict)

    return {"tools": tools_json}


@app.post("/mcp/execute", response_model=ToolExecutionResponse)
async def execute_tool(request: ToolExecutionRequest):
    """Execute an MCP tool"""
    if not mcp_session:
        raise HTTPException(status_code=503, detail="MCP session not initialized")

    try:
        logger.info(f"Executing tool: {request.tool} with args: {request.arguments}")

        # Call the tool through MCP session
        result = await mcp_session.call_tool(request.tool, request.arguments)

        logger.info(f"Tool {request.tool} executed successfully")

        # Convert result to string if needed
        result_str = str(result.content[0].text) if hasattr(result, "content") else str(result)

        return ToolExecutionResponse(success=True, result=result_str)

    except Exception as e:
        logger.error(f"Error executing tool {request.tool}: {e}")
        return ToolExecutionResponse(success=False, error=str(e))


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "mcp_initialized": mcp_session is not None,
        "tools_count": len(tools),
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8001)
