import { Request, Response } from "express";
import { indexingService } from "../services/indexingService";

/**
 * Controller for repository indexing operations
 */
export const indexingController = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { repoPath } = req.body;

  // Validate request
  if (!repoPath) {
    res.status(400).json({ error: "repoPath is required" });
    return;
  }

  console.log(`Starting indexing for: ${repoPath}`);

  try {
    // Index the repository
    const result = await indexingService.indexRepository(repoPath);

    // Return appropriate response
    if (result.success) {
      res.json({
        message: "Indexing completed successfully",
        repoPath: result.repoPath,
        collection: result.collection,
        documents: result.documentsIndexed,
        time_seconds: result.timeSeconds,
      });
    } else {
      res.status(400).json({
        error: result.error || "Indexing failed",
        repoPath: result.repoPath,
      });
    }
  } catch (error) {
    console.error("Indexing error:", error);
    res.status(500).json({
      error: "An error occurred during indexing",
      details: error instanceof Error ? error.message : String(error),
    });
  }
};
