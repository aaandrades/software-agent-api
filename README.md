# Software Agent API

A LangChain-powered API backend for the Morgan VS Code extension, providing AI-driven software engineering assistance using Azure OpenAI Service.

## 🚀 Next Steps After Migration

If you just migrated to Azure OpenAI, follow these steps:

1. **Create Azure Resources** (see [Setup](#setup) below)
2. **Configure `.env`** with your Azure credentials
3. **Test Connection**: `tsx test-azure.ts --env-file=.env`
4. **Start Services**: ChromaDB + API server
5. **Verify**: Test with VS Code extension

📖 **Related Project**: [VS Code Extension](https://github.com/aaandrades/software-agent-extension) - The client that uses this API

## Features

- 🤖 **Azure OpenAI Integration** - Leverages Azure OpenAI Service for chat completions
- 🔍 **Vector Search** - Semantic code search using Azure OpenAI embeddings
- 💾 **Vector Storage** - ChromaDB for local development (Azure AI Search optional)
- 📝 **Context-Aware Responses** - Retrieval-augmented generation (RAG) for code understanding
- 🔄 **Streaming Responses** - Real-time streaming of AI responses
- 📊 **Repository Indexing** - Automatic code indexing for improved context
- 🔐 **GitHub Integration** - GitHub API integration for repository management

## Architecture

```
┌─────────────────┐
│  VS Code        │
│  Extension      │
└────────┬────────┘
         │
         │ HTTP/REST
         │
┌────────▼────────┐      ┌──────────────────┐
│  Express API    │◄────►│  Azure OpenAI    │
│  (This Project) │      │  Service         │
└────────┬────────┘      └──────────────────┘
         │
         │
┌────────▼────────┐
│  ChromaDB       │
│  Vector Store   │
└─────────────────┘
```

## Prerequisites

### Required

- **Node.js** 22.x or higher
- **TypeScript** 5.9.2 or higher
- **Azure OpenAI Service** - Active Azure subscription with OpenAI service
- **ChromaDB** - Running instance (Docker recommended)

### Azure Resources Needed

1. **Azure OpenAI Service** with two deployments:
   - Chat completion model (e.g., GPT-4)
   - Embeddings model (e.g., text-embedding-3-small)

2. **Optional**: Azure AI Search (if not using ChromaDB)

## Setup

### 1. Clone and Install Dependencies

```bash
git clone <repository-url>
cd software-agent-api
npm install
```

### 2. Set Up Azure OpenAI

Follow the comprehensive guide in [`AZURE_MIGRATION_GUIDE.md`](./AZURE_MIGRATION_GUIDE.md) for detailed Azure setup instructions.

**Quick Start:**

```bash
# Login to Azure
az login

# Create resource group
az group create --name software-agent-rg --location eastus

# Create Azure OpenAI resource
az cognitiveservices account create \
  --name software-agent-openai \
  --resource-group software-agent-rg \
  --kind OpenAI \
  --sku S0 \
  --location eastus
```

Deploy two models in Azure Portal:
- **Chat Model**: Deploy `gpt-4` or `gpt-4-turbo` (deployment name: `gpt-4`)
- **Embeddings Model**: Deploy `text-embedding-3-small` (deployment name: `text-embedding-3-small`)

### 3. Configure Environment Variables

Copy `.env_sample` to `.env` and fill in your Azure credentials:

```bash
cp .env_sample .env
```

Edit `.env`:

```bash
# Azure OpenAI Configuration
AZURE_OPENAI_API_KEY=<your-azure-openai-key>
AZURE_OPENAI_ENDPOINT=https://<your-resource-name>.openai.azure.com
AZURE_OPENAI_API_VERSION=2024-02-15-preview
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-4
AZURE_OPENAI_EMBEDDINGS_DEPLOYMENT_NAME=text-embedding-3-small

# GitHub Integration
GITHUB_TOKEN=<your-github-token>
```

**Getting Azure Credentials:**

```bash
# Get endpoint and key
az cognitiveservices account show \
  --name software-agent-openai \
  --resource-group software-agent-rg \
  --query "properties.endpoint" -o tsv

az cognitiveservices account keys list \
  --name software-agent-openai \
  --resource-group software-agent-rg \
  --query "key1" -o tsv
```

### 4. Start ChromaDB

Using Docker (recommended):

```bash
docker run -d -p 8000:8000 chromadb/chroma
```

Or install locally:

```bash
pip install chromadb
chroma run --path ./chroma_data
```

### 5. Test Azure OpenAI Connection

Before starting the server, verify your Azure OpenAI setup:

```bash
tsx test-azure.ts --env-file=.env
```

This will test:
- ✅ Azure OpenAI chat completion
- ✅ Azure OpenAI embeddings
- ✅ Streaming responses

### 6. Start the Server

```bash
npm start
```

The API will be available at `http://localhost:2905`.

For development with auto-reload:

```bash
npm run watch
```

## API Endpoints

### POST `/api/agent`

Main agent endpoint for processing queries with context.

**Request:**
```json
{
  "text": "How do I implement authentication?",
  "thread_id": "unique-thread-id",
  "jiraDescription": "Optional Jira ticket context"
}
```

**Response:** Server-Sent Events (SSE) stream with AI response

### POST `/api/index-repo`

Index a repository for semantic search.

**Request:**
```json
{
  "repoPath": "/path/to/repository"
}
```

**Response:**
```json
{
  "message": "Indexing completed",
  "repoPath": "/path/to/repository",
  "collection": "socket-collection",
  "documents": 1523,
  "time_seconds": 45.2
}
```

## Project Structure

```
software-agent-api/
├── src/
│   ├── controller/
│   │   ├── langController.ts      # Main agent logic with RAG
│   │   └── indexingController.ts  # Repository indexing
│   ├── middleware/
│   │   └── validateData.ts        # Request validation
│   ├── routes/
│   │   └── langRoutes.ts          # API routes
│   ├── schemas/
│   │   └── index.ts               # Zod schemas
│   └── index.ts                   # Express server entry point
├── test-azure.ts                  # Azure OpenAI connection test
├── package.json
├── tsconfig.json
├── .env_sample                    # Environment variables template
└── README.md                      # This file
```

## Usage Example

```typescript
// Client example
const response = await fetch('http://localhost:2905/api/agent', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    text: 'Explain the authentication flow',
    thread_id: 'session-123'
  })
});

// Read streaming response
const reader = response.body.getReader();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  console.log(new TextDecoder().decode(value));
}
```

## Migration from OpenAI

If you're migrating from the original OpenAI implementation, see [`AZURE_MIGRATION_GUIDE.md`](./AZURE_MIGRATION_GUIDE.md) for:

- Step-by-step migration instructions
- Code comparison (before/after)
- Environment variable changes
- Troubleshooting tips

## Optional: Azure AI Search

For production deployments, consider migrating from ChromaDB to Azure AI Search for:

- Automatic scaling and high availability
- 99.9% SLA
- Hybrid search (vector + keyword)
- Managed service (no infrastructure)

See [`AZURE_AI_SEARCH_MIGRATION.md`](./AZURE_AI_SEARCH_MIGRATION.md) for migration instructions.

## Troubleshooting

### "Deployment not found" Error

- Verify deployment names in Azure Portal match your `.env` configuration
- Ensure models are fully deployed (not in "Creating" state)
- Check API version is correct

### "Invalid API Key" Error

- Verify API key in Azure Portal → Keys and Endpoint
- Ensure no extra spaces in `.env` file
- Try regenerating the key

### ChromaDB Connection Issues

- Verify ChromaDB is running: `curl http://localhost:8000/api/v1/heartbeat`
- Check Docker container: `docker ps | grep chroma`
- Restart ChromaDB if needed

### Rate Limiting

- Check your quota in Azure Portal → Quotas
- Request quota increase if needed
- Consider implementing response caching

## Development

### Scripts

- `npm start` - Start the server
- `npm run watch` - Start with auto-reload
- `tsx test-azure.ts --env-file=.env` - Test Azure OpenAI connection

### Adding New Features

1. Create controller in `src/controller/`
2. Add routes in `src/routes/`
3. Add validation in `src/middleware/`
4. Update `src/index.ts` to include routes

## Performance Optimization

- **Caching**: Implement Redis for frequent queries
- **Connection Pooling**: Reuse Azure OpenAI connections
- **Batch Processing**: Process multiple embeddings in parallel
- **Index Optimization**: Regular ChromaDB maintenance

## Security Best Practices

- Never commit `.env` file
- Rotate Azure OpenAI keys regularly
- Use Azure Managed Identity in production
- Implement rate limiting
- Validate all user inputs
- Use HTTPS in production

## Cost Optimization

### Azure OpenAI Costs

- **Chat Completions**: ~$0.01-0.03 per 1K tokens (depends on model)
- **Embeddings**: ~$0.0001 per 1K tokens
- **Strategy**: Cache responses, use appropriate models

### Azure AI Search (if used)

- **Basic tier**: ~$75/month
- **Standard tier**: Varies by usage
- **Strategy**: Use ChromaDB for development, AI Search for production

## Monitoring

Set up Azure Application Insights for:

- Request/response tracking
- Error monitoring
- Performance metrics
- Cost analysis

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

[Your License Here]

## Related Projects

- **[software-agent-extension](https://github.com/aaandrades/software-agent-extension)**: VS Code extension that uses this API
- **Morgan**: The AI assistant persona

## Support

- 📚 [Azure OpenAI Documentation](https://learn.microsoft.com/en-us/azure/ai-services/openai/)
- 📚 [LangChain Documentation](https://js.langchain.com/docs/)
- 📚 [ChromaDB Documentation](https://docs.trychroma.com/)

---

**Built with Azure OpenAI Service** 🚀
