# Architecture Overview

## Request Flow

```
Client Request
    │
    ↓
┌───────────────────────────────────┐
│  Express Server (index.ts)        │
│  Port: 2905                       │
└───────────────────────────────────┘
    │
    ↓
┌───────────────────────────────────┐
│  Routes (langRoutes.ts)           │
│  - POST /api/agent                │
│  - POST /api/index-repo           │
└───────────────────────────────────┘
    │
    ↓
┌───────────────────────────────────┐
│  Middleware (validateData.ts)     │
│  - Schema validation (Zod)        │
└───────────────────────────────────┘
    │
    ↓
┌────────────────────────────────────────────────────┐
│                   Controllers                       │
├────────────────────────────────────────────────────┤
│  langController.ts       │  indexingController.ts  │
│  - Validate request      │  - Validate request     │
│  - Call service          │  - Call service         │
│  - Format response       │  - Format response      │
│  - Handle errors         │  - Handle errors        │
└────────────────────────────────────────────────────┘
    │                               │
    ↓                               ↓
┌─────────────────────┐    ┌─────────────────────┐
│  agentService.ts    │    │  indexingService.ts │
├─────────────────────┤    ├─────────────────────┤
│ • retrieveContext() │    │ • indexRepository() │
│ • initializeThread()│    │ • collectFiles()    │
│ • addUserMessage()  │    │ • processFile()     │
│ • streamResponse()  │    │ • validatePath()    │
└─────────────────────┘    └─────────────────────┘
    │                               │
    ├───────────────┬───────────────┤
    ↓               ↓               ↓
┌──────────┐  ┌──────────┐  ┌──────────┐
│ OpenAI   │  │ ChromaDB │  │  File    │
│  GPT-5   │  │  Vector  │  │ System   │
│Embeddings│  │  Store   │  │          │
└──────────┘  └──────────┘  └──────────┘
```

## Layer Responsibilities

### 🌐 Controllers (HTTP Layer)
**Purpose:** Handle HTTP requests and responses
```typescript
✓ Request validation
✓ Response formatting
✓ HTTP status codes
✓ Error handling
✗ Business logic
✗ Data access
✗ Configuration
```

### 🎯 Services (Business Logic Layer)
**Purpose:** Implement core business logic
```typescript
✓ Business operations
✓ Data processing
✓ External API calls
✓ State management
✗ HTTP concerns
✗ Request/response formatting
```

### ⚙️ Config (Configuration Layer)
**Purpose:** Centralize settings and constants
```typescript
✓ Environment variables
✓ Configuration objects
✓ System prompts
✓ Constants
✗ Business logic
✗ Data processing
```

## File Structure

```
software-agent-api/
│
├── src/
│   ├── index.ts                    # 🚀 Server entry point
│   │
│   ├── config/                     # ⚙️ Configuration
│   │   ├── index.ts                # Environment & settings
│   │   └── prompts.ts              # System prompts
│   │
│   ├── services/                   # 🎯 Business Logic
│   │   ├── agentService.ts         # AI agent operations
│   │   └── indexingService.ts     # Repository indexing
│   │
│   ├── controller/                 # 🌐 HTTP Handlers
│   │   ├── langController.ts       # Agent endpoint
│   │   └── indexingController.ts   # Indexing endpoint
│   │
│   ├── middleware/                 # 🔒 Request Processing
│   │   └── validateData.ts         # Schema validation
│   │
│   ├── routes/                     # 🛣️ API Routes
│   │   └── langRoutes.ts           # Route definitions
│   │
│   └── schemas/                    # 📋 Validation Schemas
│       └── index.ts                # Zod schemas
│
├── .env                            # 🔐 Environment variables
├── package.json                    # 📦 Dependencies
├── tsconfig.json                   # 🔧 TypeScript config
│
└── Documentation/
    ├── REFACTORING.md              # Refactoring summary
    ├── BEFORE_AFTER.md             # Comparison
    └── ARCHITECTURE.md             # This file
```

## Data Flow Example: Chat Request

```
1. Client sends POST /api/agent
   {
     "text": "How do I implement authentication?",
     "thread_id": "user-123",
     "jiraDescription": "AUTH-456"
   }

2. Express Router → validateData middleware
   ✓ Validates schema using Zod

3. langController receives request
   ✓ Validates required fields
   ✓ Calls agentService.retrieveContext()

4. agentService.retrieveContext()
   ✓ Queries ChromaDB vector store
   ✓ Returns relevant code snippets

5. langController continues
   ✓ Checks if thread exists
   ✓ Calls agentService.initializeThread() if needed
   ✓ Calls agentService.addUserMessage()

6. agentService processes message
   ✓ Adds SystemMessage (if new thread)
   ✓ Adds HumanMessage with context

7. langController streams response
   ✓ Sets SSE headers
   ✓ Calls agentService.streamResponse()

8. agentService.streamResponse()
   ✓ Streams from OpenAI GPT-5
   ✓ Writes chunks to response
   ✓ Returns full message

9. langController finalizes
   ✓ Calls agentService.addAssistantMessage()
   ✓ Ends response stream

10. Client receives streamed response
```

## Design Patterns Used

### 1. **Service Layer Pattern**
Separates business logic from presentation layer
```typescript
// Controller delegates to service
const result = await agentService.streamResponse(threadId, callback);
```

### 2. **Singleton Pattern**
Single instance of services shared across requests
```typescript
export const agentService = new AgentService();
```

### 3. **Factory Pattern**
Services create complex objects (messages, documents)
```typescript
new SystemMessage(AGENT_SYSTEM_PROMPT)
new HumanMessage(userMessage)
```

### 4. **Strategy Pattern**
Different processing strategies for different file types
```typescript
async processFile(filePath: string): Promise<Document[]>
```

### 5. **Dependency Injection (Ready)**
Services can be easily mocked for testing
```typescript
// Easy to replace with mock in tests
const mockService = new MockAgentService();
```

## Benefits of This Architecture

### 🧪 Testability
- Unit test services independently
- Mock external dependencies
- Integration test controllers

### 🔧 Maintainability
- Changes isolated to specific layers
- Easy to locate functionality
- Clear responsibilities

### 📈 Scalability
- Add new endpoints easily
- Extend services without touching controllers
- Configure via environment

### 🚀 Developer Experience
- Clear project structure
- Self-documenting code
- Type-safe throughout

### 🐛 Debugging
- Clear stack traces
- Isolated error handling
- Comprehensive logging points

## Next Steps for Enhancement

1. **Add Unit Tests**
   ```typescript
   describe('AgentService', () => {
     it('should initialize thread correctly', () => { ... });
   });
   ```

2. **Add API Documentation**
   - OpenAPI/Swagger spec
   - Example requests/responses
   - Error code documentation

3. **Add Monitoring**
   - Request logging
   - Performance metrics
   - Error tracking

4. **Add Caching**
   - Redis for thread history
   - Cache similar queries
   - Rate limiting

5. **Add Authentication**
   - JWT tokens
   - API keys
   - Role-based access
