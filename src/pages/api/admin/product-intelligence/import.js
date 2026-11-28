import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../../lib/auth-options";
import { isAdminEmail } from "../../../../lib/admin";
import {
  getImportJobs,
  getImportJobById,
  updateImportJob,
  deleteImportJob,
  bulkDeleteImportJobs,
} from "../../../../lib/db/product-intelligence.js";
import { runImportJob } from "../../../../lib/product-intelligence/import-engine.js";

export default async function handler(req, res) {
  // Verify authentication
  const session = await getServerSession(req, res, authOptions);
  if (!session || !session.user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // Verify admin role
  if (!isAdminEmail(session.user.email)) {
    return res.status(403).json({ error: "Forbidden - Admin access required" });
  }

  const { id } = req.query;

  if (req.method === "GET") {
    try {
      if (id) {
        // Get single import job
        const job = await getImportJobById(id);
        if (!job) {
          return res.status(404).json({ error: "Import job not found" });
        }
        return res.status(200).json(job);
      } else {
        // Get all import jobs
        const { jobs, total, limit, skip } = await getImportJobs(
          req.query.filters || {},
          req.query.options || {}
        );
        return res.status(200).json({ jobs, total, limit, skip });
      }
    } catch (error) {
      console.error("Error fetching import jobs:", error);
      return res.status(500).json({ error: "Failed to fetch import jobs" });
    }
  }

  if (req.method === "POST") {
    try {
      const { action, jobIds } = req.body;

      if (action === "bulk_delete") {
        if (!jobIds || jobIds.length === 0) {
          return res.status(400).json({ error: "No job IDs provided" });
        }
        const deletedCount = await bulkDeleteImportJobs(jobIds);
        return res.status(200).json({ success: true, deletedCount });
      }

      // Run import job asynchronously
      const result = await runImportJob({
        ...req.body,
        createdBy: session.user.email,
      });

      return res.status(200).json(result);
    } catch (error) {
      console.error("Error processing import request:", error);
      return res.status(500).json({ error: "Failed to process request", details: error.message });
    }
  }

  if (req.method === "PATCH") {
    if (!id) {
      return res.status(400).json({ error: "Import job ID required" });
    }

    try {
      if (req.body.action === "cancel") {
        const job = await updateImportJob(id, { status: "cancelled", completedAt: new Date() });
        return res.status(200).json(job);
      }
      return res.status(400).json({ error: "Invalid action" });
    } catch (error) {
      console.error("Error updating import job:", error);
      return res.status(500).json({ error: "Failed to update import job" });
    }
  }

  if (req.method === "DELETE") {
    if (!id) {
      return res.status(400).json({ error: "Import job ID required" });
    }

    try {
      const deleted = await deleteImportJob(id);
      if (!deleted) {
        return res.status(404).json({ error: "Import job not found" });
      }
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error deleting import job:", error);
      return res.status(500).json({ error: "Failed to delete import job" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
