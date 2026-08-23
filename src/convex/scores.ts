import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Get top 100 scores sorted on the client or server
export const getLeaderboard = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("scores")
      .order("desc")
      .take(100);
  },
});

// Submit or update a user's high score
export const submitScore = mutation({
  args: {
    name: v.string(),
    userId: v.string(),
    deaths: v.number(),
    clearTime: v.number(),
    levelsCleared: v.number(),
  },
  handler: async (ctx, args) => {
    // Check if score record already exists for this userId
    const existing = await ctx.db
      .query("scores")
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .first();

    const timestamp = Date.now();

    if (existing) {
      // Update only if performance is better (more levels cleared, or same levels with fewer deaths/less time)
      const improved = 
        args.levelsCleared > existing.levelsCleared ||
        (args.levelsCleared === existing.levelsCleared && args.clearTime < existing.clearTime) ||
        (args.levelsCleared === existing.levelsCleared && args.clearTime === existing.clearTime && args.deaths < existing.deaths);

      if (improved) {
        await ctx.db.patch(existing._id, {
          name: args.name,
          deaths: args.deaths,
          clearTime: args.clearTime,
          levelsCleared: args.levelsCleared,
          timestamp,
        });
      }
    } else {
      // Insert new score record
      await ctx.db.insert("scores", {
        name: args.name,
        userId: args.userId,
        deaths: args.deaths,
        clearTime: args.clearTime,
        levelsCleared: args.levelsCleared,
        timestamp,
      });
    }
  },
});
