import test from "node:test";
import assert from "node:assert/strict";

import { calculateMatch } from "../backend/services/matching.js";

const lostItem = {
  item_type: "lost",
  name: "Black Samsung Phone",
  category: "Electronics",
  description: "Black Samsung phone with blue cover",
  location: "S-VYASA Campus",
};

const foundItem = {
  item_type: "found",
  name: "Samsung Smartphone",
  category: "Electronics",
  description: "Black phone with blue back cover",
  location: "S-VYASA Campus",
};

test("similar lost and found items produce a valid match", () => {
  const result = calculateMatch(lostItem, foundItem);

  assert.equal(result.eligible, true);
  assert.ok(result.score > 0 && result.score <= 100);
  assert.ok(["low", "medium", "high"].includes(result.confidence));
  assert.equal(result.requiresHumanReview, true);
});

test("two lost reports cannot be matched", () => {
  const result = calculateMatch(lostItem, {
    ...foundItem,
    item_type: "lost",
  });

  assert.equal(result.eligible, false);
  assert.equal(result.score, 0);
});

test("two found reports cannot be matched", () => {
  const result = calculateMatch(
    { ...lostItem, item_type: "found" },
    foundItem
  );

  assert.equal(result.eligible, false);
  assert.equal(result.score, 0);
});

test("unrelated items receive a lower score", () => {
  const unrelatedItem = {
    item_type: "found",
    name: "Red Water Bottle",
    category: "Other",
    description: "A red plastic bottle",
    location: "Main Gate",
  };

  const result = calculateMatch(lostItem, unrelatedItem);

  assert.equal(result.eligible, true);
  assert.ok(result.score < 67);
});
