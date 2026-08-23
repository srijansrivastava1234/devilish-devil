import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

export default defineSchema(
  {
    ...authTables,
    scores: defineTable({
      name: v.string(),
      userId: v.string(),
      deaths: v.number(),
      clearTime: v.number(),
      levelsCleared: v.number(),
      timestamp: v.number(),
    }),
    deaths: defineTable({
      levelIndex: v.number(),
      x: v.number(),
      y: v.number(),
      timestamp: v.number(),
    }),
  },
  { schemaValidation: false }
);
