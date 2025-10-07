import axios from "axios";
import { ChatMessage, ChatResponse, MCPTool } from "../types";

const API_BASE_URL = "http://localhost:8000";

/**
 * LLM Service for communicating with the backend
 */
class LLMService {
  /**
   * Send a chat request to the backend LLM
   */
  async chat(
    messages: ChatMessage[],
    tools: MCPTool[]
  ): Promise<ChatResponse> {
    try {
      // Convert MCPTool to the format expected by the backend
      const formattedTools = tools.map((tool) => ({
        type: "function",
        function: {
          name: tool.name,
          description: tool.description,
          parameters: tool.inputSchema,
        },
      }));

      const response = await axios.post<ChatResponse>(
        `${API_BASE_URL}/api/chat`,
        {
          messages: messages,
          tools: formattedTools,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error("Error calling LLM service:", error);
      throw error;
    }
  }

  /**
   * Generate a title for the user's query
   */
  async generateTitle(query: string): Promise<string> {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/generate-title`,
        { query },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (response.data.success && response.data.title) {
        return response.data.title;
      }

      // Fallback to a default title if generation fails
      return "Query Execution";
    } catch (error) {
      console.error("Error generating title:", error);
      return "Query Execution"; // Fallback title
    }
  }

  /**
   * Check health of the backend service
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/health`);
      return response.data.status === "healthy";
    } catch (error) {
      console.error("Health check failed:", error);
      return false;
    }
  }
}

export default LLMService;
