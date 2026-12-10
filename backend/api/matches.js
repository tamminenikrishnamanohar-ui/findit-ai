import { Router } from "express";
import { z } from "zod";

import { authenticateUser } from "../middleware/auth.js";
import { calculateMatch } from "../services/matching.js";

const router = Router();

const uuidSchema = z.string().uuid();

router.get("/:itemId", authenticateUser, async (req, res) => {
  try {
    const validation = uuidSchema.safeParse(req.params.itemId);

    if (!validation.success) {
      return res.status(400).json({
        error: "A valid item ID is required.",
      });
    }

    const { user, userSupabase } = req;

    // Retrieve the requesting user's own active report.
    const { data: sourceItem, error: sourceError } =
      await userSupabase
        .from("items")
        .select(
          "id, user_id, name, description, category, item_type, location, status"
        )
        .eq("id", validation.data)
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle();

    if (sourceError) {
      console.error("Source item query failed:", sourceError.message);

      return res.status(500).json({
        error: "Unable to retrieve your item.",
      });
    }

    if (!sourceItem) {
      return res.status(404).json({
        error: "Active item not found or you do not own this report.",
      });
    }

    const oppositeType =
      sourceItem.item_type === "lost" ? "found" : "lost";

    // Retrieve active reports of the opposite type.
    const { data: candidateItems, error: candidateError } =
      await userSupabase
        .from("items")
        .select(
          "id, name, description, category, item_type, location, created_at"
        )
        .eq("item_type", oppositeType)
        .eq("status", "active")
        .limit(100);

    if (candidateError) {
      console.error("Candidate query failed:", candidateError.message);

      return res.status(500).json({
        error: "Unable to retrieve potential matches.",
      });
    }

    // The matching engine expects lost item first and found item second.
    const matches = (candidateItems ?? [])
      .map((candidate) => {
        const lostItem =
          sourceItem.item_type === "lost" ? sourceItem : candidate;

        const foundItem =
          sourceItem.item_type === "found" ? sourceItem : candidate;

        const result = calculateMatch(lostItem, foundItem);

        return {
          item: {
            id: candidate.id,
            name: candidate.name,
            category: candidate.category,
            location: candidate.location,
            item_type: candidate.item_type,
            created_at: candidate.created_at,
          },
          ...result,
        };
      })
      .filter((match) => match.eligible)
      .sort((a, b) => b.score - a.score);

    return res.status(200).json({
      success: true,
      sourceItemId: sourceItem.id,
      totalCandidates: candidateItems?.length ?? 0,
      totalMatches: matches.length,
      requiresHumanReview: true,
      matches,
    });
  } catch (error) {
    console.error("Matching API error:", error.message);

    return res.status(500).json({
      error: "An unexpected error occurred while finding matches.",
    });
  }
});

export default router;
