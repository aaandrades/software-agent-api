# Refactoring Comparison: Before & After

## langController.ts

### Before (149 lines)
```typescript
import { Request, Response } from "express";
import { ChatOpenAI } from "@langchain/openai";
import { OpenAIEmbeddings } from "@langchain/openai";
import { Chroma } from "@langchain/community/vectorstores/chroma";

const agentModel = new ChatOpenAI({ model: "gpt-5" });
const embeddings = new OpenAIEmbeddings({ model: "text-embedding-3-small" });
const vectorStore = new Chroma(embeddings, {
  collectionName: "socket-collection",
  url: "http://localhost:8000",
  numDimensions: 1536,
});

// 100+ line system prompt inline
const threadHistories: Record<string, any[]> = {};

export const langController = async (req: Request, res: Response) => {
  // 140+ lines of mixed concerns:
  // - HTTP validation
  // - Vector store queries
  // - Thread management
  // - Streaming logic
  // - Error handling
  let message: any = ""; // ❌ any type
  // ... lots of nested logic
};
```

### After (115 lines)
```typescript
import { Request, Response } from "express";
import { agentService } from "../services/agentService";
import { config } from "../config";

interface AgentRequest {
  text: string;
  thread_id: string;
  jiraDescription?: string;
}

// Clean helper functions
function buildUserMessage(text: string, context: string, jiraDescription?: string): string { ... }
function validateRequest(body: unknown): body is AgentRequest { ... }
function setupStreamingHeaders(res: Response): void { ... }

export const langController = async (req: Request, res: Response): Promise<void> => {
  if (!validateRequest(req.body)) { ... }
  
  const context = await agentService.retrieveContext({ query: text, jiraDescription });
  if (!agentService.hasThread(thread_id)) {
    agentService.initializeThread(thread_id);
  }
  
  agentService.addUserMessage(thread_id, buildUserMessage(text, context, jiraDescription));
  setupStreamingHeaders(res);
  
  const fullMessage = await agentService.streamResponse(thread_id, (content) => res.write(content));
  agentService.addAssistantMessage(thread_id, fullMessage);
  
  res.end();
};
```

**Improvements:**
- ✅ 23% less code
- ✅ No `any` types
- ✅ Clear separation of concerns
- ✅ All business logic moved to service
- ✅ Configuration externalized
- ✅ Better error handling

---

## indexingController.ts

### Before (100 lines)
```typescript
import { Request, Response } from "express";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { OpenAIEmbeddings } from "@langchain/openai";
import { Chroma } from "@langchain/community/vectorstores/chroma";
import fs from "fs";
import path from "path";
import { glob } from "glob";

export const indexingController = async (req: Request, res: Response) => {
  const { repoPath } = req.body;
  
  // Inline configuration
  const embeddings = new OpenAIEmbeddings({ model: "text-embedding-3-small" });
  const vectorStore = new Chroma(embeddings, { ... });
  
  // 80+ lines of:
  // - File system operations
  // - Text splitting
  // - Document processing
  // - Vector store updates
  let docs: { pageContent: string; metadata: any }[] = []; // ❌ any type
  
  for (const file of files) {
    // Nested loops and try-catch blocks
  }
};
```

### After (40 lines)
```typescript
import { Request, Response } from "express";
import { indexingService } from "../services/indexingService";

export const indexingController = async (req: Request, res: Response): Promise<void> => {
  const { repoPath } = req.body;

  if (!repoPath) {
    res.status(400).json({ error: "repoPath is required" });
    return;
  }

  console.log(`Starting indexing for: ${repoPath}`);

  const result = await indexingService.indexRepository(repoPath);

  if (result.success) {
    res.json({
      message: "Indexing completed successfully",
      repoPath: result.repoPath,
      collection: result.collection,
      documents: result.documentsIndexed,
      time_seconds: result.timeSeconds,
    });
  } else {
    res.status(400).json({ error: result.error });
  }
};
```

**Improvements:**
- ✅ 60% less code in controller
- ✅ All business logic in `indexingService`
- ✅ Single responsibility: HTTP handling only
- ✅ Easier to test and maintain
- ✅ Better error handling

---

## New Files Added

### `/src/config/index.ts` (39 lines)
Centralized configuration management:
```typescript
export const config = {
  server: { port: parseInt(process.env.PORT || "2905", 10) },
  model: {
    name: process.env.OPENAI_MODEL || "gpt-5",
    embeddingModel: process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small",
  },
  vectorStore: {
    collectionName: process.env.CHROMA_COLLECTION || "socket-collection",
    url: process.env.CHROMA_URL || "http://localhost:8000",
    numDimensions: parseInt(process.env.CHROMA_DIMENSIONS || "1536", 10),
  },
  // ...
};
```

### `/src/config/prompts.ts` (53 lines)
Separated system prompts for easy modification

### `/src/services/agentService.ts` (125 lines)
Business logic for AI agent:
- Thread management
- Context retrieval
- Message handling
- Response streaming

### `/src/services/indexingService.ts` (175 lines)
Business logic for indexing:
- File collection
- Document processing
- Vector store integration
- Error handling

---

## Architecture Comparison

### Before
```
Controllers (mixed concerns)
├── HTTP handling
├── Business logic
├── Data access
└── Configuration
```

### After
```
Controllers (HTTP only)
├── Request validation
├── Response formatting
└── Error handling
    ↓
Services (Business logic)
├── Agent operations
├── Indexing operations
└── Data processing
    ↓
Config (Settings)
├── Environment variables
├── Constants
└── Prompts
```

---

## Metrics

| Metric | Before | After | Improvement |
|--------|--------|-------|-------------|
| **langController.ts** | 149 lines | 115 lines | 23% reduction |
| **indexingController.ts** | 100 lines | 40 lines | 60% reduction |
| **Total `any` types** | 3 | 0 | 100% removed |
| **Service files** | 0 | 2 | ∞ increase 😄 |
| **Config files** | 0 | 2 | Centralized |
| **Testability** | Low | High | ⬆️⬆️⬆️ |
| **Type Safety** | Partial | Complete | ✅ |

---

## Code Quality Improvements

### Type Safety
- ✅ All `any` types replaced with proper interfaces
- ✅ LangChain message types used correctly
- ✅ Type guards for request validation

### Maintainability
- ✅ Single Responsibility Principle
- ✅ Dependency Injection ready
- ✅ Configuration-driven behavior

### Testability
- ✅ Services can be unit tested
- ✅ Controllers can be integration tested
- ✅ Mock-friendly architecture

### Documentation
- ✅ JSDoc comments on all functions
- ✅ Clear file organization
- ✅ Self-documenting code

---

## Developer Experience

### Before
- ❌ Hard to find where logic lives
- ❌ Configuration scattered everywhere
- ❌ Difficult to test
- ❌ Changes require touching multiple concerns

### After
- ✅ Clear separation of concerns
- ✅ One place for configuration
- ✅ Easy to write tests
- ✅ Changes are isolated to relevant layers
