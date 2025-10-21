# Azure AI Search Migration (Optional)

This document provides guidance on migrating from ChromaDB to Azure AI Search for vector storage.

## Why Migrate to Azure AI Search?

**ChromaDB (Current)**:
- ✅ Free and self-hosted
- ✅ Simple setup
- ❌ Requires manual management and scaling
- ❌ Single point of failure (local instance)
- ❌ No built-in redundancy

**Azure AI Search**:
- ✅ Managed service (no infrastructure management)
- ✅ Automatic scaling and high availability
- ✅ 99.9% SLA
- ✅ Hybrid search (vector + keyword)
- ✅ Semantic ranking capabilities
- ❌ Costs ~$75/month (Basic tier)

## Prerequisites

1. Azure subscription
2. Azure CLI installed and configured

## Step 1: Create Azure AI Search Resource

```bash
# Create Azure AI Search resource
az search service create \
  --name software-agent-search \
  --resource-group software-agent-rg \
  --sku basic \
  --location eastus

# Get admin key
SEARCH_KEY=$(az search admin-key show \
  --resource-group software-agent-rg \
  --service-name software-agent-search \
  --query "primaryKey" -o tsv)

echo "Search Key: $SEARCH_KEY"
```

## Step 2: Update Environment Variables

Add to `.env`:
```bash
AZURE_SEARCH_ENDPOINT=https://software-agent-search.search.windows.net
AZURE_SEARCH_API_KEY=<your-admin-key>
AZURE_SEARCH_INDEX_NAME=code-index
```

## Step 3: Install Azure AI Search Package

Update `package.json`:
```json
{
  "dependencies": {
    "@azure/search-documents": "^12.0.0",
    "@langchain/community": "^0.3.53",
    ...
  }
}
```

Run:
```bash
npm install
```

## Step 4: Update Controllers

### langController.ts

Replace Chroma import and initialization:

**Before**:
```typescript
import { Chroma } from "@langchain/community/vectorstores/chroma";

const vectorStore = new Chroma(embeddings, {
  collectionName: "socket-collection",
  url: "http://localhost:8000",
  numDimensions: 1536,
});
```

**After**:
```typescript
import { AzureAISearchVectorStore } from "@langchain/community/vectorstores/azure_aisearch";

const vectorStore = await AzureAISearchVectorStore.fromExistingIndex(
  embeddings,
  {
    endpoint: process.env.AZURE_SEARCH_ENDPOINT!,
    key: process.env.AZURE_SEARCH_API_KEY!,
    indexName: process.env.AZURE_SEARCH_INDEX_NAME || "code-index",
  }
);
```

**Note**: The vector store initialization becomes async, so you may need to refactor the controller to handle this.

### indexingController.ts

Replace Chroma with Azure AI Search:

**Before**:
```typescript
import { Chroma } from "@langchain/community/vectorstores/chroma";

const vectorStore = new Chroma(embeddings, {
  collectionName: "socket-collection",
  url: "http://localhost:8000",
  numDimensions: 1536,
});

await vectorStore.addDocuments(docs);
```

**After**:
```typescript
import { AzureAISearchVectorStore } from "@langchain/community/vectorstores/azure_aisearch";

const vectorStore = await AzureAISearchVectorStore.fromDocuments(
  docs,
  embeddings,
  {
    endpoint: process.env.AZURE_SEARCH_ENDPOINT!,
    key: process.env.AZURE_SEARCH_API_KEY!,
    indexName: process.env.AZURE_SEARCH_INDEX_NAME || "code-index",
  }
);
```

## Step 5: Handle Async Initialization

Since Azure AI Search initialization is async, you need to refactor the controllers.

### Option 1: Lazy Initialization

```typescript
let vectorStorePromise: Promise<AzureAISearchVectorStore> | null = null;

async function getVectorStore() {
  if (!vectorStorePromise) {
    vectorStorePromise = AzureAISearchVectorStore.fromExistingIndex(
      embeddings,
      {
        endpoint: process.env.AZURE_SEARCH_ENDPOINT!,
        key: process.env.AZURE_SEARCH_API_KEY!,
        indexName: process.env.AZURE_SEARCH_INDEX_NAME || "code-index",
      }
    );
  }
  return vectorStorePromise;
}

export const langController = async (req: Request, res: Response) => {
  // ... existing code ...
  
  const vectorStore = await getVectorStore();
  const retrievedDocs = await vectorStore.similaritySearch(text);
  
  // ... rest of the code ...
};
```

### Option 2: Initialize on Server Start

In `src/index.ts`:

```typescript
import express from "express";
import bodyParser from "body-parser";
import langRoutes from "./routes/langRoutes";
import { initializeVectorStore } from "./controller/langController";

const app = express();
const PORT = 2905;

app.use(bodyParser.json());
app.use("/api", langRoutes);

// Initialize vector store before starting server
async function startServer() {
  try {
    await initializeVectorStore();
    console.log("✅ Vector store initialized");
    
    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ Failed to initialize server:", error);
    process.exit(1);
  }
}

startServer();
```

## Step 6: Migrate Existing Data

If you have existing data in ChromaDB, you need to migrate it:

```typescript
// migration-script.ts
import { Chroma } from "@langchain/community/vectorstores/chroma";
import { AzureAISearchVectorStore } from "@langchain/community/vectorstores/azure_aisearch";
import { AzureOpenAIEmbeddings } from "@langchain/azure-openai";

async function migrateData() {
  const embeddings = new AzureOpenAIEmbeddings({
    // ... config
  });

  // Connect to ChromaDB
  const chromaStore = new Chroma(embeddings, {
    collectionName: "socket-collection",
    url: "http://localhost:8000",
  });

  // Get all documents from Chroma
  const docs = await chromaStore.similaritySearch("", 10000);
  
  console.log(`Found ${docs.length} documents in ChromaDB`);

  // Create Azure AI Search index and add documents
  await AzureAISearchVectorStore.fromDocuments(docs, embeddings, {
    endpoint: process.env.AZURE_SEARCH_ENDPOINT!,
    key: process.env.AZURE_SEARCH_API_KEY!,
    indexName: process.env.AZURE_SEARCH_INDEX_NAME || "code-index",
  });

  console.log(`✅ Migrated ${docs.length} documents to Azure AI Search`);
}

migrateData().catch(console.error);
```

## Step 7: Test the Migration

Create a test script:

```typescript
// test-azure-search.ts
import { AzureAISearchVectorStore } from "@langchain/community/vectorstores/azure_aisearch";
import { AzureOpenAIEmbeddings } from "@langchain/azure-openai";

async function testAzureSearch() {
  const embeddings = new AzureOpenAIEmbeddings({
    // ... config from .env
  });

  // Test connection
  const vectorStore = await AzureAISearchVectorStore.fromExistingIndex(
    embeddings,
    {
      endpoint: process.env.AZURE_SEARCH_ENDPOINT!,
      key: process.env.AZURE_SEARCH_API_KEY!,
      indexName: process.env.AZURE_SEARCH_INDEX_NAME || "code-index",
    }
  );

  // Test search
  const results = await vectorStore.similaritySearch("test query", 5);
  console.log(`Found ${results.length} results`);
  
  console.log("✅ Azure AI Search is working!");
}

testAzureSearch().catch(console.error);
```

## Cost Optimization Tips

1. **Use Basic tier for development**: ~$75/month
2. **Scale to Standard for production**: Based on usage
3. **Monitor query volume**: Set up alerts in Azure Portal
4. **Implement caching**: Cache frequent queries in your API layer
5. **Use hybrid search wisely**: Vector search is more expensive than keyword search

## Rollback to ChromaDB

If you need to rollback:

1. Restore the original imports
2. Remove Azure AI Search environment variables
3. Start ChromaDB: `docker run -p 8000:8000 chromadb/chroma`
4. Re-index your codebase using the indexing endpoint

## Performance Comparison

| Feature | ChromaDB | Azure AI Search |
|---------|----------|-----------------|
| Setup Time | 5 minutes | 10-15 minutes |
| Query Latency | ~50-100ms (local) | ~100-200ms (network) |
| Scalability | Manual | Automatic |
| High Availability | No | Yes (99.9% SLA) |
| Hybrid Search | No | Yes |
| Cost | Free | ~$75/month (Basic) |

## Conclusion

Azure AI Search is recommended if:
- You need production-grade reliability
- You want automatic scaling
- You need hybrid search capabilities
- You prefer managed services

Stick with ChromaDB if:
- You're in development/testing phase
- Cost is a primary concern
- You need complete control over the infrastructure
- You have low query volume
