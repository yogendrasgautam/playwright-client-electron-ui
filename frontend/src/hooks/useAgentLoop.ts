import { useState, useCallback, useRef, useMemo } from "react";
import { ChatMessage, Message, MCPTool, QuerySession } from "../types";
import LLMService from "../services/llmService";
import MCPClientWorker from "../services/mcpClientWorker";
import ElectronMCPClient from "../services/electronMcpClient";

interface UseAgentLoopResult {
  sessions: QuerySession[];
  isProcessing: boolean;
  executeQuery: (query: string) => Promise<void>;
  clearSessions: () => void;
  toggleSession: (sessionId: string) => void;
}

/**
 * Hook for orchestrating the agent loop
 * This implements the flow: User Query -> LLM -> Tool Calls -> Execute Tools -> LLM -> Final Answer
 */
export const useAgentLoop = (): UseAgentLoopResult => {
  const [sessions, setSessions] = useState<QuerySession[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Initialize services once
  const llmService = useMemo(() => new LLMService(), []);

  // Use Electron MCP client if in Electron environment, otherwise use web worker
  const isElectron = typeof window !== "undefined" && window.electron?.isElectron;
  const mcpClient = useMemo(
    () => isElectron ? new ElectronMCPClient() : new MCPClientWorker(),
    [isElectron]
  );

  const conversationHistory = useRef<ChatMessage[]>([]);
  const tools = useRef<MCPTool[]>([]);
  const currentSessionId = useRef<string | null>(null);

  /**
   * Add a message to the current session
   */
  const addMessage = useCallback((partialMessage: Partial<Message>) => {
    if (!currentSessionId.current) return;

    const message: Message = {
      id: Date.now(),
      timestamp: new Date(),
      type: partialMessage.type || "status",
      ...partialMessage,
    };

    setSessions((prev) =>
      prev.map((session) =>
        session.id === currentSessionId.current
          ? { ...session, messages: [...session.messages, message] }
          : session
      )
    );
  }, []);

  /**
   * Toggle session expansion
   */
  const toggleSession = useCallback((sessionId: string) => {
    setSessions((prev) =>
      prev.map((session) =>
        session.id === sessionId
          ? { ...session, isExpanded: !session.isExpanded }
          : session
      )
    );
  }, []);

  /**
   * Mark current session as completed
   */
  const markSessionCompleted = useCallback(() => {
    if (!currentSessionId.current) return;

    setSessions((prev) =>
      prev.map((session) =>
        session.id === currentSessionId.current
          ? { ...session, isCompleted: true }
          : session
      )
    );
  }, []);

  /**
   * Initialize MCP client and load tools
   */
  const initializeMCP = useCallback(async () => {
    if (tools.current.length === 0) {
      try {
        console.log(`Initializing MCP client (${isElectron ? 'Electron' : 'Web Worker'})...`);
        await mcpClient.initialize();
        tools.current = mcpClient.getTools();
        console.log(`Loaded ${tools.current.length} tools:`, tools.current.map(t => t.name));
        console.log(`MCP client initialized successfully (running ${isElectron ? 'locally in Electron' : 'via proxy server'})`);
      } catch (error: any) {
        console.error("Failed to initialize MCP client:", error);
        addMessage({
          type: "error",
          message: isElectron
            ? `Failed to initialize browser automation (Electron): ${error.message || 'Unknown error'}`
            : `Failed to initialize browser automation (Proxy): ${error.message || 'Unknown error'}. Make sure mcp-proxy is running on port 8001.`,
        });
        throw error; // Re-throw to stop execution
      }
    }
  }, [mcpClient, isElectron, addMessage]);

  /**
   * Execute a single iteration of the agent loop
   */
  const executeIteration = useCallback(
    async (iteration: number = 0, maxIterations: number = 25): Promise<void> => {
      // Prevent infinite loops
      if (iteration >= maxIterations) {
        addMessage({
          type: "error",
          message: "Maximum iterations reached. Stopping to prevent infinite loop.",
        });
        markSessionCompleted();
        return;
      }

      try {
        // Call LLM with current conversation history
        addMessage({
          type: "status",
          message: `Thinking... (iteration ${iteration + 1})`,
        });

        console.log(`[Agent Loop] Calling LLM with ${conversationHistory.current.length} messages and ${tools.current.length} tools`);

        const response = await llmService.chat(
          conversationHistory.current,
          tools.current
        );

        if (!response.success || !response.response) {
          throw new Error(response.message || "Failed to get response from LLM");
        }

        const assistantMessage = response.response;
        console.log(`[Agent Loop] LLM response:`, {
          hasToolCalls: !!assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0,
          toolCallCount: assistantMessage.tool_calls?.length || 0,
          content: assistantMessage.content?.substring(0, 100) || "",
        });

        // Add assistant message to conversation history
        conversationHistory.current.push({
          role: "assistant",
          content: assistantMessage.content,
          tool_calls: assistantMessage.tool_calls,
        });

        // Check if there are tool calls
        if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
          // Execute each tool call
          for (const toolCall of assistantMessage.tool_calls) {
            const toolName = toolCall.function.name;
            const toolArgs = JSON.parse(toolCall.function.arguments);

            addMessage({
              type: "status",
              message: `Executing: ${toolName}`,
            });

            try {
              // Execute the tool via MCP client
              const toolResult = await mcpClient.executeTool(toolName, toolArgs);

              // Add tool result to conversation history
              conversationHistory.current.push({
                role: "tool",
                content: JSON.stringify(toolResult.result || toolResult),
                tool_call_id: toolCall.id,
                name: toolName,
              });

              addMessage({
                type: "tool",
                message: `Tool executed: ${toolName}`,
                // Result removed - keep UI clean, full result is in console
              });
            } catch (error: any) {
              console.error(`Tool execution failed for ${toolName}:`, error);

              // Add error as tool result
              conversationHistory.current.push({
                role: "tool",
                content: `Error: ${error.message || "Tool execution failed"}`,
                tool_call_id: toolCall.id,
                name: toolName,
              });

              addMessage({
                type: "error",
                message: `Tool ${toolName} failed: ${error.message}`,
              });
            }
          }

          // Continue the loop - let LLM process tool results
          await executeIteration(iteration + 1, maxIterations);
        } else {
          // No more tool calls - we have the final answer

          // Close browser after task completion
          try {
            await mcpClient.executeTool('browser_close', {});
            console.log('[Agent Loop] Browser closed successfully');
          } catch (error: any) {
            console.log('[Agent Loop] Browser close skipped:', error.message);
          }

          addMessage({
            type: "result",
            result: assistantMessage.content,
          });

          // Mark session as completed
          markSessionCompleted();
        }
      } catch (error: any) {
        console.error("Error in agent loop iteration:", error);
        addMessage({
          type: "error",
          message: `Error: ${error.message || "Unknown error occurred"}`,
        });
        // Mark session as completed even on error
        markSessionCompleted();
      }
    },
    [llmService, mcpClient, addMessage, markSessionCompleted]
  );

  /**
   * Execute a user query
   */
  const executeQuery = useCallback(
    async (query: string) => {
      if (isProcessing) {
        console.warn("Already processing a query");
        return;
      }

      setIsProcessing(true);

      try {
        // Initialize MCP client if needed
        await initializeMCP();

        // Generate title for the query
        const title = await llmService.generateTitle(query);

        // Create a new session
        const sessionId = `session-${Date.now()}`;
        currentSessionId.current = sessionId;

        const newSession: QuerySession = {
          id: sessionId,
          title,
          query,
          timestamp: new Date(),
          messages: [],
          isExpanded: true,
          isCompleted: false,
        };

        setSessions((prev) => [newSession, ...prev]);

        // Add user message to session
        addMessage({
          type: "user",
          message: query,
        });

        // Reset conversation history for new query
        conversationHistory.current = [
          {
            role: "user",
            content: query,
          },
        ];

        // Start the agent loop
        await executeIteration(0);
      } catch (error: any) {
        console.error("Error executing query:", error);
        addMessage({
          type: "error",
          message: `Error: ${error.message || "Failed to execute query"}`,
        });
        // Mark session as completed on error
        markSessionCompleted();
      } finally {
        setIsProcessing(false);
      }
    },
    [isProcessing, initializeMCP, llmService, addMessage, executeIteration, markSessionCompleted]
  );

  /**
   * Clear all sessions
   */
  const clearSessions = useCallback(() => {
    setSessions([]);
    conversationHistory.current = [];
    currentSessionId.current = null;
  }, []);

  return {
    sessions,
    isProcessing,
    executeQuery,
    clearSessions,
    toggleSession,
  };
};

export default useAgentLoop;
