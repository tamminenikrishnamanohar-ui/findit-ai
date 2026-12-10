// ========================================
// FINDIT AI — ITEM MATCHING ENGINE
// Explainable, rule-based matching MVP
// ========================================

function normalizeText(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1);
}

function calculateTextSimilarity(first = "", second = "") {
  const firstWords = new Set(normalizeText(first));
  const secondWords = new Set(normalizeText(second));

  if (firstWords.size === 0 || secondWords.size === 0) {
    return 0;
  }

  const intersection = [...firstWords].filter((word) =>
    secondWords.has(word)
  ).length;

  const union = new Set([...firstWords, ...secondWords]).size;

  return intersection / union;
}

function calculateMatch(lostItem, foundItem) {
  if (lostItem.item_type !== "lost" || foundItem.item_type !== "found") {
    return {
      eligible: false,
      score: 0,
      confidence: "none",
      reasons: ["Only lost reports can be compared with found reports."],
    };
  }

  const nameScore = calculateTextSimilarity(
    lostItem.name,
    foundItem.name
  );

  const categoryScore =
    lostItem.category?.toLowerCase() ===
    foundItem.category?.toLowerCase()
      ? 1
      : 0;

  const descriptionScore = calculateTextSimilarity(
    lostItem.description,
    foundItem.description
  );

  const locationScore = calculateTextSimilarity(
    lostItem.location,
    foundItem.location
  );

  const score =
    nameScore * 0.35 +
    categoryScore * 0.20 +
    descriptionScore * 0.25 +
    locationScore * 0.20;

  const percentage = Math.round(score * 100);

  const reasons = [];

  if (nameScore >= 0.25) {
    reasons.push("The item names share similar words.");
  }

  if (categoryScore === 1) {
    reasons.push("Both reports belong to the same category.");
  }

  if (descriptionScore >= 0.20) {
    reasons.push("The item descriptions contain matching details.");
  }

  if (locationScore >= 0.20) {
    reasons.push("The reported locations share similar words.");
  }

  if (reasons.length === 0) {
    reasons.push("There are not enough similarities to explain a strong match.");
  }

  let confidence = "low";

  if (percentage >= 75) {
    confidence = "high";
  } else if (percentage >= 45) {
    confidence = "medium";
  }

  return {
    eligible: true,
    score: percentage,
    confidence,
    reasons,
    factors: {
      name: Math.round(nameScore * 100),
      category: Math.round(categoryScore * 100),
      description: Math.round(descriptionScore * 100),
      location: Math.round(locationScore * 100),
    },
    requiresHumanReview: true,
  };
}

export {
  calculateTextSimilarity,
  calculateMatch,
};
