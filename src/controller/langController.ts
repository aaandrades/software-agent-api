import { Request, Response } from "express";
import { agentService } from "../services/agentService";
import { config } from "../config";

// ============================================================================
// Types
// ============================================================================

interface AgentRequest {
  text: string;
  thread_id: string;
  jiraDescription?: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Builds the user message with context and optional Jira description
 */
function buildUserMessage(
  text: string,
  context: string,
  jiraDescription?: string
): string {
  const parts = [`Question: ${text}`, `\nContext:\n${context}`];
  
  if (jiraDescription) {
    parts.push(`\n\nJira ticket:\n${jiraDescription}`);
  }
  
  return parts.join("");
}

/**
 * Validates the request body
 */
function validateRequest(body: unknown): body is AgentRequest {
  const req = body as AgentRequest;
  return Boolean(req.text && req.thread_id);
}

/**
 * Sets up streaming response headers
 */
function setupStreamingHeaders(res: Response): void {
  res.setHeader("Cache-Control", config.streaming.cacheControl);
  res.setHeader("Content-Type", config.streaming.contentType);
}

// ============================================================================
// Controller
// ============================================================================

export const langController = async (
  req: Request,
  res: Response
): Promise<void> => {
  // Validate request
  if (!validateRequest(req.body)) {
    res.status(400).json({
      error: "Both 'text' and 'thread_id' are required.",
    });
    return;
  }

  const { text, thread_id, jiraDescription } = req.body;
  console.log(`[${thread_id}] Query:`, text);

  try {
    // Retrieve relevant context from vector store
    const context = await agentService.retrieveContext({
      query: text,
      jiraDescription,
    });

    // Initialize thread if it doesn't exist
    if (!agentService.hasThread(thread_id)) {
      agentService.initializeThread(thread_id);
    }

    // Add user message to thread history
    const userMessage = buildUserMessage(text, context, jiraDescription);
    agentService.addUserMessage(thread_id, userMessage);

    // Setup streaming response
    setupStreamingHeaders(res);

    // Stream the AI response
    console.log("Streaming started");
    const fullMessage = await agentService.streamResponse(
      thread_id,
      (content) => res.write(content)
    );
    console.log("Streaming finished");

    // Store assistant's response in thread history
    agentService.addAssistantMessage(thread_id, fullMessage);

    res.end();
  } catch (error) {
    console.error(`[${thread_id}] Error:`, error);
    
    if (!res.headersSent) {
      res.status(500).json({
        error: "An error occurred while processing the response.",
        ...(config.env.isDevelopment && {
          details: error instanceof Error ? error.message : String(error),
        }),
      });
    }
  }
};
