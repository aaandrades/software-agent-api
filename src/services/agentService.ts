/**
 * AI Agent Service
 * 
 * Handles AI model initialization and interaction logic.
 */

import { ChatOpenAI } from "@langchain/openai";
import { OpenAIEmbeddings } from "@langchain/openai";
import { Chroma } from "@langchain/community/vectorstores/chroma";
import {
  BaseMessage,
  SystemMessage,
  HumanMessage,
  AIMessage,
} from "@langchain/core/messages";
import { config } from "../config";
import { AGENT_SYSTEM_PROMPT } from "../config/prompts";

// ============================================================================
// Types
// ============================================================================

interface ThreadHistory {
  [threadId: string]: BaseMessage[];
}

export interface RetrieveContextOptions {
  query: string;
  jiraDescription?: string;
}

// ============================================================================
// Singleton Instances
// ============================================================================

class AgentService {
  private model: ChatOpenAI;
  private embeddings: OpenAIEmbeddings;
  private vectorStore: Chroma;
  private threadHistories: ThreadHistory = {};

  constructor() {
    this.model = new ChatOpenAI({ model: config.model.name });
    
    this.embeddings = new OpenAIEmbeddings({
      model: config.model.embeddingModel,
    });

    this.vectorStore = new Chroma(this.embeddings, {
      collectionName: config.vectorStore.collectionName,
      url: config.vectorStore.url,
      numDimensions: config.vectorStore.numDimensions,
    });
  }

  /**
   * Retrieves relevant context from the vector store
   */
  async retrieveContext(options: RetrieveContextOptions): Promise<string> {
    const { query, jiraDescription } = options;
    const searchQuery = jiraDescription ? `${query} ${jiraDescription}` : query;
    
    const retrievedDocs = await this.vectorStore.similaritySearch(searchQuery);
    return retrievedDocs.map((doc) => doc.pageContent).join("\n");
  }

  /**
   * Initializes a new conversation thread
   */
  initializeThread(threadId: string): void {
    if (!this.threadHistories[threadId]) {
      this.threadHistories[threadId] = [new SystemMessage(AGENT_SYSTEM_PROMPT)];
    }
  }

  /**
   * Checks if a thread exists
   */
  hasThread(threadId: string): boolean {
    return Boolean(this.threadHistories[threadId]);
  }

  /**
   * Adds a user message to the thread
   */
  addUserMessage(threadId: string, message: string): void {
    this.threadHistories[threadId].push(new HumanMessage(message));
  }

  /**
   * Adds an assistant message to the thread
   */
  addAssistantMessage(threadId: string, message: string): void {
    this.threadHistories[threadId].push(new AIMessage(message));
  }

  /**
   * Streams a response from the AI model
   */
  async streamResponse(
    threadId: string,
    onChunk: (content: string) => void
  ): Promise<string> {
    const messages = this.threadHistories[threadId];
    const stream = await this.model.stream(messages);
    let fullMessage = "";

    for await (const chunk of stream) {
      const content = String(chunk.content || "");
      fullMessage += content;
      onChunk(content);
    }

    return fullMessage;
  }

  /**
   * Gets the vector store instance (for external use)
   */
  getVectorStore(): Chroma {
    return this.vectorStore;
  }
}

// Export singleton instance
export const agentService = new AgentService();
