# Azure AI Stack Migration Guide

This guide outlines the steps to migrate the **software-agent-api** and **software-agent-extension** projects from OpenAI to Azure OpenAI Service.

## Overview

### Current Stack
- **LLM Provider**: OpenAI (GPT-5)
- **Embeddings**: OpenAI text-embedding-3-small
- **Vector Store**: ChromaDB (local instance at localhost:8000)
- **Framework**: LangChain + LangGraph

### Target Azure Stack
- **LLM Provider**: Azure OpenAI Service
- **Embeddings**: Azure OpenAI Embeddings (text-embedding-3-small or ada-002)
- **Vector Store**: ChromaDB (keep) OR Azure AI Search (optional upgrade)
- **Framework**: LangChain with Azure OpenAI integration

## Prerequisites

### 1. Azure OpenAI Service Setup

You need to create the following Azure resources:

#### Create Azure OpenAI Resource
```bash
# Login to Azure
az login

# Create resource group (if needed)
az group create --name software-agent-rg --location eastus

# Create Azure OpenAI resource
az cognitiveservices account create \
  --name software-agent-openai \
  --resource-group software-agent-rg \
  --kind OpenAI \
  --sku S0 \
  --location eastus
```

#### Deploy Models

You need to deploy two models:

1. **Chat Completion Model** (GPT-4 or GPT-4 Turbo)
   - Deployment Name: `gpt-4`
   - Model: `gpt-4` or `gpt-4-turbo`

2. **Embeddings Model**
   - Deployment Name: `text-embedding-3-small`
   - Model: `text-embedding-3-small` or `text-embedding-ada-002`

You can deploy via Azure Portal or CLI:
```bash
# Get endpoint and key
ENDPOINT=$(az cognitiveservices account show \
  --name software-agent-openai \
  --resource-group software-agent-rg \
  --query "properties.endpoint" -o tsv)

KEY=$(az cognitiveservices account keys list \
  --name software-agent-openai \
  --resource-group software-agent-rg \
  --query "key1" -o tsv)
```

#### Get Configuration Values

After deploying models, note down:
- **Endpoint**: `https://software-agent-openai.openai.azure.com/`
- **API Key**: From Azure Portal or CLI
- **API Version**: `2024-02-15-preview` (or latest)
- **Deployment Names**: 
  - Chat: `gpt-4`
  - Embeddings: `text-embedding-3-small`

### 2. Optional: Azure AI Search Setup

If you want to replace ChromaDB with Azure AI Search:

```bash
# Create Azure AI Search resource
az search service create \
  --name software-agent-search \
  --resource-group software-agent-rg \
  --sku basic \
  --location eastus

# Get admin key
az search admin-key show \
  --resource-group software-agent-rg \
  --service-name software-agent-search
```

## Migration Steps

### Step 1: Update Dependencies

**File**: `software-agent-api/package.json`

Replace OpenAI package with Azure OpenAI:
```json
{
  "dependencies": {
    "@langchain/azure-openai": "^0.1.0",  // NEW
    "@langchain/community": "^0.3.53",
    "@langchain/core": "^0.3.70",
    "@langchain/langgraph": "^0.4.4",
    // Remove: "@langchain/openai": "^0.6.7",
    ...
  }
}
```

For Azure AI Search (optional):
```json
{
  "dependencies": {
    "@azure/search-documents": "^12.0.0",
    ...
  }
}
```

Run:
```bash
cd software-agent-api
npm install
```

### Step 2: Update Environment Variables

**File**: `software-agent-api/.env_sample` → `.env`

Replace:
```bash
# OLD
OPENAI_API_KEY=keykeykeykey

# NEW - Azure OpenAI
AZURE_OPENAI_API_KEY=your-azure-openai-key
AZURE_OPENAI_ENDPOINT=https://software-agent-openai.openai.azure.com
AZURE_OPENAI_API_VERSION=2024-02-15-preview
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-4
AZURE_OPENAI_EMBEDDINGS_DEPLOYMENT_NAME=text-embedding-3-small

# Keep existing
GITHUB_TOKEN=keykeykeykey

# Optional - Azure AI Search
AZURE_SEARCH_ENDPOINT=https://software-agent-search.search.windows.net
AZURE_SEARCH_API_KEY=your-search-admin-key
AZURE_SEARCH_INDEX_NAME=code-index
```

### Step 3: Update Code Files

#### File: `src/controller/langController.ts`

**Before**:
```typescript
import { ChatOpenAI } from "@langchain/openai";
import { OpenAIEmbeddings } from "@langchain/openai";

const agentModel = new ChatOpenAI({ model: "gpt-5" });
const embeddings = new OpenAIEmbeddings({
  model: "text-embedding-3-small",
});
```

**After**:
```typescript
import { AzureChatOpenAI } from "@langchain/azure-openai";
import { AzureOpenAIEmbeddings } from "@langchain/azure-openai";

const agentModel = new AzureChatOpenAI({
  azureOpenAIApiKey: process.env.AZURE_OPENAI_API_KEY,
  azureOpenAIApiInstanceName: process.env.AZURE_OPENAI_ENDPOINT?.replace('https://', '').replace('.openai.azure.com', ''),
  azureOpenAIApiDeploymentName: process.env.AZURE_OPENAI_DEPLOYMENT_NAME,
  azureOpenAIApiVersion: process.env.AZURE_OPENAI_API_VERSION,
});

const embeddings = new AzureOpenAIEmbeddings({
  azureOpenAIApiKey: process.env.AZURE_OPENAI_API_KEY,
  azureOpenAIApiInstanceName: process.env.AZURE_OPENAI_ENDPOINT?.replace('https://', '').replace('.openai.azure.com', ''),
  azureOpenAIApiDeploymentName: process.env.AZURE_OPENAI_EMBEDDINGS_DEPLOYMENT_NAME,
  azureOpenAIApiVersion: process.env.AZURE_OPENAI_API_VERSION,
});
```

#### File: `src/controller/indexingController.ts`

**Before**:
```typescript
import { OpenAIEmbeddings } from "@langchain/openai";

const embeddings = new OpenAIEmbeddings({
  model: "text-embedding-3-small",
});
```

**After**:
```typescript
import { AzureOpenAIEmbeddings } from "@langchain/azure-openai";

const embeddings = new AzureOpenAIEmbeddings({
  azureOpenAIApiKey: process.env.AZURE_OPENAI_API_KEY,
  azureOpenAIApiInstanceName: process.env.AZURE_OPENAI_ENDPOINT?.replace('https://', '').replace('.openai.azure.com', ''),
  azureOpenAIApiDeploymentName: process.env.AZURE_OPENAI_EMBEDDINGS_DEPLOYMENT_NAME,
  azureOpenAIApiVersion: process.env.AZURE_OPENAI_API_VERSION,
});
```

### Step 4: (Optional) Migrate to Azure AI Search

If you want to replace ChromaDB with Azure AI Search, update both controllers:

**langController.ts**:
```typescript
import { AzureAISearchVectorStore } from "@langchain/community/vectorstores/azure_aisearch";

const vectorStore = new AzureAISearchVectorStore(embeddings, {
  endpoint: process.env.AZURE_SEARCH_ENDPOINT!,
  key: process.env.AZURE_SEARCH_API_KEY!,
  indexName: process.env.AZURE_SEARCH_INDEX_NAME || "code-index",
});
```

**indexingController.ts** - same changes apply.

### Step 5: Testing

Create a test script to verify the migration:

**File**: `software-agent-api/test-azure.ts`

```typescript
import { AzureChatOpenAI } from "@langchain/azure-openai";
import { AzureOpenAIEmbeddings } from "@langchain/azure-openai";

async function testAzureOpenAI() {
  console.log("Testing Azure OpenAI connection...");
  
  const model = new AzureChatOpenAI({
    azureOpenAIApiKey: process.env.AZURE_OPENAI_API_KEY,
    azureOpenAIApiInstanceName: process.env.AZURE_OPENAI_ENDPOINT?.replace('https://', '').replace('.openai.azure.com', ''),
    azureOpenAIApiDeploymentName: process.env.AZURE_OPENAI_DEPLOYMENT_NAME,
    azureOpenAIApiVersion: process.env.AZURE_OPENAI_API_VERSION,
  });

  const response = await model.invoke("Say 'Azure OpenAI is working!'");
  console.log("Chat response:", response.content);

  const embeddings = new AzureOpenAIEmbeddings({
    azureOpenAIApiKey: process.env.AZURE_OPENAI_API_KEY,
    azureOpenAIApiInstanceName: process.env.AZURE_OPENAI_ENDPOINT?.replace('https://', '').replace('.openai.azure.com', ''),
    azureOpenAIApiDeploymentName: process.env.AZURE_OPENAI_EMBEDDINGS_DEPLOYMENT_NAME,
    azureOpenAIApiVersion: process.env.AZURE_OPENAI_API_VERSION,
  });

  const embedding = await embeddings.embedQuery("test query");
  console.log("Embeddings dimensions:", embedding.length);
  console.log("✅ All tests passed!");
}

testAzureOpenAI().catch(console.error);
```

Run:
```bash
tsx test-azure.ts --env-file=.env
```

### Step 6: Update VS Code Extension

The **software-agent-extension** doesn't need code changes since it communicates with the API. However, update the README to reflect Azure usage.

## Cost Considerations

### OpenAI vs Azure OpenAI Pricing

Azure OpenAI typically offers:
- **Enterprise features**: Private network, data residency, compliance
- **Pricing**: Similar to OpenAI but with committed usage discounts
- **SLA**: 99.9% uptime guarantee

### Vector Store Comparison

**ChromaDB (Current)**:
- Free, self-hosted
- Requires local instance management
- No automatic scaling

**Azure AI Search (Optional)**:
- Managed service with automatic scaling
- Basic tier: ~$75/month
- Includes vector search, hybrid search, semantic ranking

## Rollback Plan

If you need to rollback to OpenAI:

1. Restore `package.json` dependencies
2. Restore `.env` with `OPENAI_API_KEY`
3. Restore original controller imports
4. Run `npm install`

Keep a backup of the original files before migration.

## Common Issues

### 1. "Deployment not found" Error
- Verify deployment names in Azure Portal match `.env` configuration
- Ensure models are fully deployed (not in "Creating" state)

### 2. "Invalid API Key" Error
- Check API key in Azure Portal → Keys and Endpoint
- Ensure no extra spaces in `.env` file

### 3. "Model not available" Error
- Azure OpenAI has regional availability limitations
- Try different region or different model (e.g., gpt-35-turbo instead of gpt-4)

### 4. Rate Limiting
- Azure OpenAI has different rate limits than OpenAI
- Check quota in Azure Portal → Quotas
- Request quota increase if needed

## Support Resources

- [Azure OpenAI Service Documentation](https://learn.microsoft.com/en-us/azure/ai-services/openai/)
- [LangChain Azure OpenAI Integration](https://js.langchain.com/docs/integrations/chat/azure)
- [Azure AI Search Documentation](https://learn.microsoft.com/en-us/azure/search/)

## Next Steps

After migration:
1. Monitor Azure OpenAI usage and costs in Azure Portal
2. Set up alerts for quota limits
3. Consider implementing response caching to reduce costs
4. Explore Azure AI Content Safety for moderation
5. Consider Azure Application Insights for monitoring

---

**Migration Checklist**:
- [ ] Azure OpenAI resource created
- [ ] Models deployed (chat + embeddings)
- [ ] Environment variables updated
- [ ] Dependencies updated (`npm install`)
- [ ] Code files updated
- [ ] Test script passes
- [ ] API server starts without errors
- [ ] VS Code extension connects successfully
- [ ] End-to-end test (query → response)
- [ ] Documentation updated
