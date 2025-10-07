import json
import logging
import time
from typing import List, Dict, Any, Optional
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from langchain.chat_models import init_chat_model
from dotenv import load_dotenv

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class Message(BaseModel):
    role: str
    content: str
    tool_calls: Optional[List[Dict[str, Any]]] = None
    tool_call_id: Optional[str] = None
    name: Optional[str] = None


class ChatRequest(BaseModel):
    messages: List[Message]
    tools: List[Dict[str, Any]]


class ChatResponse(BaseModel):
    success: bool
    message: str
    response: Optional[Dict[str, Any]] = None


# Global variables for LLM
model = None


async def initialize_llm():
    """Initialize the LLM model"""
    global model

    try:
        load_dotenv()

        # Initialize the model
        model = init_chat_model("gpt-4o-mini", model_provider="openai")

        logger.info("LLM model initialized successfully")

    except Exception as e:
        logger.error(f"Error initializing LLM: {e}")
        raise


@app.on_event("startup")
async def startup_event():
    """Initialize LLM on startup"""
    await initialize_llm()


@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Process chat messages and return LLM response with tool calls.
    The frontend will execute the tools and send results back.
    """
    start_time = time.time()

    try:
        if not model:
            return ChatResponse(
                success=False,
                message="LLM not initialized. Please try again."
            )

        logger.info(
            f"Processing chat with {len(request.messages)} messages and {len(request.tools)} tools")

        # Log each message for debugging
        for idx, msg in enumerate(request.messages, 1):
            content_preview = msg.content[:100] if msg.content else "(empty)"
            if msg.role == "tool":
                logger.info(
                    f"  [{idx}] tool response: {msg.name} - {content_preview}...")
            elif msg.tool_calls:
                tool_names = [tc.get("function", {}).get(
                    "name", "unknown") for tc in msg.tool_calls]
                logger.info(
                    f"  [{idx}] {msg.role}: (calling {len(msg.tool_calls)} tools: {', '.join(tool_names)})")
            else:
                logger.info(f"  [{idx}] {msg.role}: {content_preview}...")

        # Add system message to instruct LLM to use tools
        system_message = {
            "role": "system",
            "content": """You are a browser automation assistant with access to Playwright browser automation tools.

IMPORTANT INSTRUCTIONS:
1. When a user asks you to interact with websites or browsers, you MUST use the available browser automation tools
2. DO NOT provide manual instructions, links, or tell users to do things themselves
3. ALWAYS use the tools to complete browser-related tasks

Available tool categories:
- Navigation: browser_navigate (to visit URLs)
- Interaction: browser_click, browser_fill, browser_select
- Information: browser_screenshot, browser_content
- Waiting: browser_wait_for (for text to appear/disappear or short delays)

Examples of correct behavior:
- User: "navigate to google.com" → You: Use browser_navigate tool with url="https://google.com"
- User: "click the login button" → You: Use browser_click tool to click the button
- User: "take a screenshot" → You: Use browser_screenshot tool

WAITING BEST PRACTICES:
- When waiting for user actions or page loads, prefer using browser_wait_for with text/textGone parameters instead of time
- Example: browser_wait_for with text="Dashboard" instead of time=30
- Avoid long time-based waits (>10 seconds) - use element-based waits when possible
- For manual user actions (login, etc.), wait for specific text that appears after the action completes

NEVER say things like "I can't directly..." or "You can visit...". Instead, USE THE TOOLS to perform the action."""
        }

        # Convert request messages to LangChain format
        langchain_messages = [system_message]
        for msg in request.messages:
            message_dict = {
                "role": msg.role,
                "content": msg.content
            }

            # Add tool calls if present
            if msg.tool_calls:
                message_dict["tool_calls"] = msg.tool_calls

            # Add tool response metadata if present
            if msg.tool_call_id:
                message_dict["tool_call_id"] = msg.tool_call_id
            if msg.name:
                message_dict["name"] = msg.name

            langchain_messages.append(message_dict)

        # Bind tools to model
        model_with_tools = model.bind_tools(request.tools)

        # Log tools for debugging
        logger.info(
            f"Tools available to model: {[tool.get('function', {}).get('name', 'unknown') for tool in request.tools]}")

        # Invoke the model
        response = await model_with_tools.ainvoke(langchain_messages)

        # Convert response to dict format
        response_dict = {
            "role": "assistant",
            "content": response.content if hasattr(response, 'content') else "",
            "tool_calls": []
        }

        # Extract tool calls if present
        if hasattr(response, 'tool_calls') and response.tool_calls:
            response_dict["tool_calls"] = [
                {
                    "id": tc.get("id", f"call_{i}"),
                    "type": "function",
                    "function": {
                        "name": tc.get("name", ""),
                        "arguments": json.dumps(tc.get("args", {}))
                    }
                }
                for i, tc in enumerate(response.tool_calls)
            ]
            logger.info(
                f"Model returned {len(response.tool_calls)} tool calls: {[tc.get('name') for tc in response.tool_calls]}")
        else:
            logger.info(
                f"Model returned text response (no tool calls): {response.content[:1000] if response.content else 'empty'}")

        end_time = time.time()
        logger.info(f"Chat processed in {end_time - start_time:.2f}s")

        return ChatResponse(
            success=True,
            message="Chat processed successfully",
            response=response_dict
        )

    except Exception as e:
        end_time = time.time()
        processing_time = end_time - start_time
        logger.error(f"Error processing chat: {e}")
        import traceback
        traceback.print_exc()
        return ChatResponse(
            success=False,
            message=f"Error processing chat: {str(e)}"
        )


class TitleRequest(BaseModel):
    query: str


class TitleResponse(BaseModel):
    success: bool
    message: str
    title: Optional[str] = None


@app.post("/api/generate-title", response_model=TitleResponse)
async def generate_title(request: TitleRequest):
    """
    Generate a concise title for the user's query
    """
    try:
        if not model:
            return TitleResponse(
                success=False,
                message="LLM not initialized. Please try again."
            )

        # Create a prompt for title generation
        title_prompt = f"""Generate a concise 3-5 word title for this user query.
Only return the title, nothing else.

User query: {request.query}

Title:"""

        # Call the model
        response = await model.ainvoke([{"role": "user", "content": title_prompt}])

        # Extract the title
        title = response.content.strip() if hasattr(
            response, 'content') else "Untitled Query"

        # Ensure it's not too long
        if len(title) > 50:
            title = title[:47] + "..."

        logger.info(f"Generated title: {title}")

        return TitleResponse(
            success=True,
            message="Title generated successfully",
            title=title
        )

    except Exception as e:
        logger.error(f"Error generating title: {e}")
        import traceback
        traceback.print_exc()
        return TitleResponse(
            success=False,
            message=f"Error generating title: {str(e)}"
        )


@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "llm_initialized": model is not None
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
