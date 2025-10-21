import { AzureChatOpenAI } from "@langchain/azure-openai";
import { AzureOpenAIEmbeddings } from "@langchain/azure-openai";

// Extract instance name from endpoint (remove https:// and .openai.azure.com)
const extractInstanceName = (endpoint: string | undefined): string => {
  if (!endpoint) return "";
  return endpoint.replace("https://", "").replace(".openai.azure.com", "");
};

async function testAzureOpenAI() {
  console.log("🔄 Testing Azure OpenAI connection...\n");

  // Validate environment variables
  const requiredEnvVars = [
    "AZURE_OPENAI_API_KEY",
    "AZURE_OPENAI_ENDPOINT",
    "AZURE_OPENAI_API_VERSION",
    "AZURE_OPENAI_DEPLOYMENT_NAME",
    "AZURE_OPENAI_EMBEDDINGS_DEPLOYMENT_NAME",
  ];

  const missingVars = requiredEnvVars.filter((varName) => !process.env[varName]);
  if (missingVars.length > 0) {
    console.error("❌ Missing required environment variables:");
    missingVars.forEach((varName) => console.error(`   - ${varName}`));
    console.error("\nPlease check your .env file and ensure all variables are set.");
    process.exit(1);
  }

  console.log("✅ All required environment variables are set\n");
  console.log("Configuration:");
  console.log(`   Endpoint: ${process.env.AZURE_OPENAI_ENDPOINT}`);
  console.log(
    `   Instance: ${extractInstanceName(process.env.AZURE_OPENAI_ENDPOINT)}`
  );
  console.log(`   Chat Deployment: ${process.env.AZURE_OPENAI_DEPLOYMENT_NAME}`);
  console.log(
    `   Embeddings Deployment: ${process.env.AZURE_OPENAI_EMBEDDINGS_DEPLOYMENT_NAME}`
  );
  console.log(`   API Version: ${process.env.AZURE_OPENAI_API_VERSION}\n`);

  try {
    // Test 1: Chat completion
    console.log("🔄 Test 1: Chat Completion Model");
    const model = new AzureChatOpenAI({
      azureOpenAIApiKey: process.env.AZURE_OPENAI_API_KEY,
      azureOpenAIApiInstanceName: extractInstanceName(
        process.env.AZURE_OPENAI_ENDPOINT
      ),
      azureOpenAIApiDeploymentName: process.env.AZURE_OPENAI_DEPLOYMENT_NAME,
      azureOpenAIApiVersion: process.env.AZURE_OPENAI_API_VERSION,
    });

    const response = await model.invoke(
      "Say 'Azure OpenAI is working!' in exactly 5 words."
    );
    console.log(`   Response: "${response.content}"`);
    console.log("   ✅ Chat completion test passed!\n");

    // Test 2: Embeddings
    console.log("🔄 Test 2: Embeddings Model");
    const embeddings = new AzureOpenAIEmbeddings({
      azureOpenAIApiKey: process.env.AZURE_OPENAI_API_KEY,
      azureOpenAIApiInstanceName: extractInstanceName(
        process.env.AZURE_OPENAI_ENDPOINT
      ),
      azureOpenAIApiDeploymentName:
        process.env.AZURE_OPENAI_EMBEDDINGS_DEPLOYMENT_NAME,
      azureOpenAIApiVersion: process.env.AZURE_OPENAI_API_VERSION,
    });

    const embedding = await embeddings.embedQuery("test query for embeddings");
    console.log(`   Embedding dimensions: ${embedding.length}`);
    console.log(`   First 5 values: [${embedding.slice(0, 5).join(", ")}...]`);
    console.log("   ✅ Embeddings test passed!\n");

    // Test 3: Streaming
    console.log("🔄 Test 3: Streaming Response");
    const stream = await model.stream("Count from 1 to 3 slowly.");
    let streamedContent = "";
    process.stdout.write("   Streamed: ");
    for await (const chunk of stream) {
      streamedContent += chunk.content;
      process.stdout.write(chunk.content);
    }
    console.log("\n   ✅ Streaming test passed!\n");

    console.log("🎉 All tests passed successfully!");
    console.log(
      "\n📝 Next steps:\n   1. Ensure ChromaDB is running on localhost:8000 (if using it)"
    );
    console.log("   2. Start the API server: npm start");
    console.log(
      "   3. Test the full integration with the VS Code extension\n"
    );
  } catch (error: any) {
    console.error("❌ Test failed with error:");
    console.error(`   ${error.message}\n`);

    if (error.message?.includes("404")) {
      console.error("💡 Troubleshooting tips:");
      console.error(
        "   - Check that your deployment names match exactly what's in Azure Portal"
      );
      console.error(
        "   - Verify the models are fully deployed (not in 'Creating' state)"
      );
      console.error("   - Confirm the API version is correct\n");
    } else if (error.message?.includes("401") || error.message?.includes("403")) {
      console.error("💡 Troubleshooting tips:");
      console.error("   - Verify your API key is correct");
      console.error("   - Check that the key hasn't expired");
      console.error(
        "   - Ensure there are no extra spaces or newlines in the .env file\n"
      );
    } else if (error.message?.includes("429")) {
      console.error("💡 Troubleshooting tips:");
      console.error("   - You've hit the rate limit");
      console.error("   - Check your quota in Azure Portal");
      console.error("   - Wait a few moments and try again\n");
    }

    process.exit(1);
  }
}

testAzureOpenAI().catch((error) => {
  console.error("❌ Unexpected error:", error);
  process.exit(1);
});
