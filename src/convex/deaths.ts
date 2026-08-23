import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Log a death coordinate on a level
export const logDeath = mutation({
  args: {
    levelIndex: v.number(),
    x: v.number(),
    y: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("deaths", {
      levelIndex: args.levelIndex,
      x: args.x,
      y: args.y,
      timestamp: Date.now(),
    });
  },
});

// Retrieve death coordinates for a specific level
export const getDeaths = query({
  args: {
    levelIndex: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("deaths")
      .filter((q) => q.eq(q.field("levelIndex"), args.levelIndex))
      .order("desc")
      .take(500); // Limit to last 500 deaths to avoid overload
  },
});
