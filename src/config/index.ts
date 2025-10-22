/**
 * Application Configuration
 * 
 * Centralized configuration management for the Software Agent API.
 * Environment variables are loaded from .env file.
 */

export const config = {
  // Server configuration
  server: {
    port: parseInt(process.env.PORT || "2905", 10),
  },

  // OpenAI model configuration
  model: {
    name: process.env.OPENAI_MODEL || "gpt-5",
    embeddingModel: process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small",
  },

  // ChromaDB vector store configuration
  vectorStore: {
    collectionName: process.env.CHROMA_COLLECTION || "socket-collection",
    url: process.env.CHROMA_URL || "http://localhost:8000",
    numDimensions: parseInt(process.env.CHROMA_DIMENSIONS || "1536", 10),
  },

  // Streaming configuration
  streaming: {
    contentType: "text/event-stream; charset=utf-8",
    cacheControl: "no-cache, no-transform",
  },

  // Environment
  env: {
    isDevelopment: process.env.NODE_ENV === "development",
    isProduction: process.env.NODE_ENV === "production",
  },
} as const;
