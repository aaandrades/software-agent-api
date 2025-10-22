/**
 * Indexing Service
 * 
 * Handles repository indexing and document processing for the vector store.
 */

import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { Document } from "@langchain/core/documents";
import fs from "fs";
import path from "path";
import { glob } from "glob";
import { agentService } from "./agentService";

// ============================================================================
// Configuration
// ============================================================================

const INDEXING_CONFIG = {
  // Files and directories to ignore during indexing
  ignorePatterns: [
    "**/node_modules/**",
    "**/.git/**",
    "**/dist/**",
    "**/build/**",
    "**/.next/**",
    "**/coverage/**",
    "**/*.png",
    "**/*.jpg",
    "**/*.jpeg",
    "**/*.gif",
    "**/*.svg",
    "**/*.pdf",
    "**/*.ico",
    "**/*.woff",
    "**/*.woff2",
    "**/*.ttf",
    "**/*.eot",
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
  ] as string[],
  
  // Text splitting configuration
  splitter: {
    chunkSize: 1000,
    chunkOverlap: 200,
  },
};

// ============================================================================
// Types
// ============================================================================

export interface IndexingResult {
  success: boolean;
  repoPath: string;
  collection: string;
  documentsIndexed: number;
  timeSeconds: number;
  error?: string;
}

// ============================================================================
// Service
// ============================================================================

class IndexingService {
  private splitter: RecursiveCharacterTextSplitter;

  constructor() {
    this.splitter = new RecursiveCharacterTextSplitter({
      chunkSize: INDEXING_CONFIG.splitter.chunkSize,
      chunkOverlap: INDEXING_CONFIG.splitter.chunkOverlap,
    });
  }

  /**
   * Validates that the repository path exists
   */
  validateRepoPath(repoPath: string): boolean {
    return fs.existsSync(repoPath);
  }

  /**
   * Collects all indexable files from the repository
   */
  collectFiles(repoPath: string): string[] {
    return glob.sync("**/*", {
      cwd: repoPath,
      nodir: true,
      ignore: INDEXING_CONFIG.ignorePatterns,
    });
  }

  /**
   * Processes a single file and returns document chunks
   */
  async processFile(
    filePath: string,
    repoPath: string
  ): Promise<Document[]> {
    try {
      const content = fs.readFileSync(filePath, "utf-8");
      
      // Skip empty files
      if (!content.trim()) {
        return [];
      }

      const relativePath = path.relative(repoPath, filePath);
      const splits = await this.splitter.createDocuments(
        [content],
        [{ source: filePath, relativePath }]
      );

      return splits;
    } catch (error) {
      // Skip files that can't be read as text
      return [];
    }
  }

  /**
   * Indexes an entire repository into the vector store
   */
  async indexRepository(repoPath: string): Promise<IndexingResult> {
    const startTime = Date.now();

    try {
      // Validate repository path
      if (!this.validateRepoPath(repoPath)) {
        return {
          success: false,
          repoPath,
          collection: "",
          documentsIndexed: 0,
          timeSeconds: 0,
          error: "Provided repoPath does not exist",
        };
      }

      // Collect all files
      const files = this.collectFiles(repoPath);
      console.log(`Found ${files.length} files to process`);

      // Process all files
      const allDocs: Document[] = [];
      for (const file of files) {
        const filePath = path.join(repoPath, file);
        const docs = await this.processFile(filePath, repoPath);
        allDocs.push(...docs);
      }

      console.log(
        `Splitting codebase into ${allDocs.length} chunks`
      );

      // Store in vector database
      const vectorStore = agentService.getVectorStore();
      await vectorStore.addDocuments(allDocs);

      const endTime = Date.now();
      const duration = (endTime - startTime) / 1000;

      return {
        success: true,
        repoPath,
        collection: "socket-collection",
        documentsIndexed: allDocs.length,
        timeSeconds: duration,
      };
    } catch (error) {
      const endTime = Date.now();
      const duration = (endTime - startTime) / 1000;

      return {
        success: false,
        repoPath,
        collection: "socket-collection",
        documentsIndexed: 0,
        timeSeconds: duration,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}

// Export singleton instance
export const indexingService = new IndexingService();
