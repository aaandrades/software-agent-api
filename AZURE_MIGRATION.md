# Azure OpenAI Migration Guide

## ✅ Migration Complete!

Your API has been successfully migrated from OpenAI to Azure OpenAI.

## 🔧 Configuration Required

Before running the API, you need to configure your Azure OpenAI credentials in the `.env` file:

```env
# Azure OpenAI Configuration
AZURE_OPENAI_API_KEY=your-azure-openai-api-key-here
AZURE_OPENAI_INSTANCE_NAME=your-instance-name
AZURE_OPENAI_ENDPOINT=https://your-instance-name.openai.azure.com
AZURE_OPENAI_DEPLOYMENT_NAME=your-chat-deployment-name
AZURE_OPENAI_EMBEDDINGS_DEPLOYMENT_NAME=your-embeddings-deployment-name
AZURE_OPENAI_API_VERSION=2024-08-01-preview
```

## 📋 How to Get Your Azure OpenAI Credentials

### 1. Azure OpenAI API Key
- Go to [Azure Portal](https://portal.azure.com)
- Navigate to your Azure OpenAI resource
- Click on **"Keys and Endpoint"** in the left menu
- Copy **Key 1** or **Key 2**

### 2. Instance Name
- This is the name of your Azure OpenAI resource
- Example: If your endpoint is `https://my-openai.openai.azure.com`, then your instance name is `my-openai`

### 3. Endpoint
- Found in the same **"Keys and Endpoint"** page
- Format: `https://[your-instance-name].openai.azure.com`

### 4. Deployment Names
You need to create two deployments in Azure OpenAI:

#### Chat Deployment (for the AI agent)
- Go to Azure OpenAI Studio: https://oai.azure.com/
- Navigate to **Deployments**
- Click **Create new deployment**
- Choose a model like **gpt-4**, **gpt-4o**, or **gpt-35-turbo**
- Give it a deployment name (e.g., `gpt-4-deployment`)
- Use this name for `AZURE_OPENAI_DEPLOYMENT_NAME`

#### Embeddings Deployment (for vector search)
- Create another deployment
- Choose an embeddings model like **text-embedding-ada-002** or **text-embedding-3-small**
- Give it a deployment name (e.g., `embeddings-deployment`)
- Use this name for `AZURE_OPENAI_EMBEDDINGS_DEPLOYMENT_NAME`

### 5. API Version
- Use `2024-08-01-preview` (default in the config)
- Or check [Azure OpenAI API versions](https://learn.microsoft.com/en-us/azure/ai-services/openai/reference) for the latest

## 🚀 Starting the Server

Once you've configured the `.env` file:

```bash
# Install dependencies (if not already done)
npm install

# Start the server
npm run watch
```

The server will start on `http://localhost:2905`

## 📊 What Changed

### Code Changes
- ✅ Migrated from `@langchain/openai` (OpenAI) to Azure OpenAI classes
- ✅ Updated `langController.ts` to use `AzureChatOpenAI`
- ✅ Updated `indexingController.ts` to use `AzureOpenAIEmbeddings`
- ✅ Updated environment variables to Azure-specific format

### Package Changes
- ✅ Added `@langchain/openai@^0.6.7` (contains Azure OpenAI support)
- ✅ Kept `@langchain/azure-openai` for compatibility (deprecated but working)

## 🧪 Testing the API

### Test the Agent Endpoint
```bash
curl -X POST http://localhost:2905/api/agent \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Hello, how are you?",
    "thread_id": "test-thread-1"
  }'
```

### Test the Indexing Endpoint
```bash
curl -X POST http://localhost:2905/api/index-repo \
  -H "Content-Type: application/json" \
  -d '{
    "repoPath": "/path/to/your/repository"
  }'
```

## ⚠️ Prerequisites

1. **Azure OpenAI Resource**: You need an active Azure OpenAI resource
2. **Deployments Created**: Both chat and embeddings deployments must be created
3. **ChromaDB Running**: The vector store still uses ChromaDB
   ```bash
   docker run -p 8000:8000 chromadb/chroma
   ```

## 🔄 Optional: Migrate to Azure AI Search

Currently, the API uses ChromaDB for vector storage. You can optionally migrate to Azure AI Search:

1. Create an Azure AI Search resource
2. Update the vector store initialization to use Azure AI Search
3. Configure in `.env`:
   ```env
   AZURE_SEARCH_ENDPOINT=https://your-search-service.search.windows.net
   AZURE_SEARCH_API_KEY=your-search-admin-key
   AZURE_SEARCH_INDEX_NAME=code-index
   ```

## 📚 Resources

- [Azure OpenAI Documentation](https://learn.microsoft.com/en-us/azure/ai-services/openai/)
- [LangChain Azure OpenAI Integration](https://js.langchain.com/docs/integrations/chat/azure)
- [Azure OpenAI Pricing](https://azure.microsoft.com/en-us/pricing/details/cognitive-services/openai-service/)

## 🐛 Troubleshooting

### Error: "Cannot find module '@langchain/openai'"
Run: `npm install`

### Error: "Invalid API key"
- Check that `AZURE_OPENAI_API_KEY` is correct
- Verify you're using the key from Azure Portal, not OpenAI

### Error: "Deployment not found"
- Verify deployment names match exactly in Azure OpenAI Studio
- Check that deployments are in "Succeeded" state

### Error: "Connection refused on port 8000"
- Start ChromaDB: `docker run -p 8000:8000 chromadb/chroma`

## ✨ Benefits of Azure OpenAI

- ✅ **Enterprise Security**: SOC 2, HIPAA, ISO compliance
- ✅ **Data Privacy**: Your data stays in your Azure tenant
- ✅ **SLA Support**: 99.9% uptime guarantee
- ✅ **Regional Deployment**: Deploy in your preferred region
- ✅ **Cost Management**: Better cost controls and budgeting
