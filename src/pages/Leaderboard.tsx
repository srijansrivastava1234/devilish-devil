import React from "react";
import { motion } from "framer-motion";
import { Trophy, Clock, Skull, Calendar, Medal } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

interface ScoreRecord {
  _id: string;
  name: string;
  deaths: number;
  clearTime: number;
  levelsCleared: number;
  timestamp: number;
}

export default function Leaderboard() {
  const rawLeaderboard = useQuery(api.scores.getLeaderboard);

  // Helper to format high score in milliseconds to seconds
  const formatTime = (ms: number) => {
    return `${(ms / 1000).toFixed(2)}s`;
  };

  // Helper to format date
  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Sort scores robustly in memory
  // Sort criteria: 
  // 1. Levels Cleared (Descending)
  // 2. Clear Time (Ascending)
  // 3. Deaths (Ascending)
  const sortedScores = rawLeaderboard
    ? [...rawLeaderboard].sort((a, b) => {
        if (b.levelsCleared !== a.levelsCleared) {
          return b.levelsCleared - a.levelsCleared;
        }
        if (a.clearTime !== b.clearTime) {
          return a.clearTime - b.clearTime;
        }
        return a.deaths - b.deaths;
      })
    : [];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <div className="min-h-screen bg-devil-dark text-devil-light flex flex-col md:flex-row">
      <Sidebar />

      {/* Main Leaderboard Panel */}
      <main className="flex-1 p-6 md:p-10 max-w-5xl overflow-y-auto">
        <header className="mb-8">
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3 mb-2"
          >
            <span className="text-xs font-press-start bg-devil-card border border-devil-border text-devil-red px-2.5 py-1 rounded">
              GLOBAL RANKINGS
            </span>
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl font-extrabold tracking-tight text-white font-outfit"
          >
            👹 The Wall of Suffering
          </motion.h1>
          <p className="text-sm text-devil-muted mt-1 font-outfit">
            These players navigated all the traps and managed to escape the devil's arena.
          </p>
        </header>

        {/* Podium for top 3 */}
        {sortedScores.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8"
          >
            {/* 2nd Place */}
            {sortedScores[1] && (
              <Card className="bg-devil-card/50 border-devil-border relative order-2 md:order-1">
                <CardContent className="pt-6 text-center">
                  <Medal className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="font-press-start text-[10px] text-slate-300 mb-1">2ND PLACE</p>
                  <h3 className="text-lg font-bold text-white truncate">{sortedScores[1].name}</h3>
                  <div className="mt-3 space-y-1 text-xs text-devil-muted">
                    <p className="flex justify-between"><span>Cleared:</span> <span className="text-white font-bold">{sortedScores[1].levelsCleared}/7</span></p>
                    <p className="flex justify-between"><span>Deaths:</span> <span className="text-devil-red font-bold">{sortedScores[1].deaths}</span></p>
                    <p className="flex justify-between"><span>Time:</span> <span className="text-devil-green font-bold">{formatTime(sortedScores[1].clearTime)}</span></p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 1st Place */}
            {sortedScores[0] && (
              <Card className="bg-gradient-to-b from-devil-card to-devil-slate border-yellow-500/50 shadow-lg relative order-1 md:order-2 border-2 scale-105 md:translate-y-[-8px]">
                <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/5 rounded-full blur-xl pointer-events-none" />
                <CardContent className="pt-8 text-center">
                  <Trophy className="w-12 h-12 text-yellow-500 mx-auto mb-3 animate-pulse" />
                  <p className="font-press-start text-[11px] text-yellow-400 mb-1 tracking-wider">🏆 CHAMPION 🏆</p>
                  <h3 className="text-xl font-extrabold text-white truncate font-press-start text-xs mt-1">{sortedScores[0].name}</h3>
                  <div className="mt-4 space-y-1 text-sm text-devil-muted">
                    <p className="flex justify-between px-2"><span>Cleared:</span> <span className="text-white font-bold">{sortedScores[0].levelsCleared}/7</span></p>
                    <p className="flex justify-between px-2"><span>Deaths:</span> <span className="text-devil-red font-bold">{sortedScores[0].deaths}</span></p>
                    <p className="flex justify-between px-2"><span>Time:</span> <span className="text-devil-green font-bold font-press-start text-[10px]">{formatTime(sortedScores[0].clearTime)}</span></p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 3rd Place */}
            {sortedScores[2] && (
              <Card className="bg-devil-card/50 border-devil-border relative order-3">
                <CardContent className="pt-6 text-center">
                  <Medal className="w-10 h-10 text-amber-600 mx-auto mb-3" />
                  <p className="font-press-start text-[10px] text-amber-600 mb-1">3RD PLACE</p>
                  <h3 className="text-lg font-bold text-white truncate">{sortedScores[2].name}</h3>
                  <div className="mt-3 space-y-1 text-xs text-devil-muted">
                    <p className="flex justify-between"><span>Cleared:</span> <span className="text-white font-bold">{sortedScores[2].levelsCleared}/7</span></p>
                    <p className="flex justify-between"><span>Deaths:</span> <span className="text-devil-red font-bold">{sortedScores[2].deaths}</span></p>
                    <p className="flex justify-between"><span>Time:</span> <span className="text-devil-green font-bold">{formatTime(sortedScores[2].clearTime)}</span></p>
                  </div>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}

        {/* Leaderboard Table Card */}
        <Card className="border-devil-border bg-devil-card/40">
          <CardHeader>
            <CardTitle className="text-sm font-press-start text-white tracking-tight flex items-center gap-2">
              <span>👑 ALL RUNS</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Runs are updated in real time directly from Convex serverless sync.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {rawLeaderboard === undefined ? (
              <div className="py-20 flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-devil-red border-t-transparent rounded-full animate-spin" />
                <p className="font-press-start text-[10px] text-devil-muted">Connecting to database...</p>
              </div>
            ) : sortedScores.length === 0 ? (
              <div className="py-20 text-center text-devil-muted">
                <p className="font-press-start text-xs mb-2">NO RECORDS FOUND</p>
                <p className="text-xs">Be the first to clear all 7 levels and post a score!</p>
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-devil-card border-b border-devil-border font-press-start text-[8px] text-devil-muted uppercase">
                  <tr>
                    <th scope="col" className="px-6 py-4">Rank</th>
                    <th scope="col" className="px-6 py-4">Player</th>
                    <th scope="col" className="px-6 py-4 text-center">Stages</th>
                    <th scope="col" className="px-6 py-4 text-center">Deaths</th>
                    <th scope="col" className="px-6 py-4 text-right">Clear Time</th>
                    <th scope="col" className="px-6 py-4 text-right hidden sm:table-cell">Date Logged</th>
                  </tr>
                </thead>
                <motion.tbody 
                  variants={containerVariants}
                  initial="hidden"
                  animate="show"
                  className="divide-y divide-devil-border/30"
                >
                  {sortedScores.map((score, index) => (
                    <motion.tr 
                      key={score._id} 
                      variants={itemVariants}
                      className="hover:bg-devil-slate/20 transition-colors"
                    >
                      <td className="px-6 py-4 font-press-start text-[10px]">
                        {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `#${index + 1}`}
                      </td>
                      <td className="px-6 py-4 font-bold text-white">
                        {score.name}
                      </td>
                      <td className="px-6 py-4 text-center font-semibold text-devil-orange">
                        {score.levelsCleared} / 7
                      </td>
                      <td className="px-6 py-4 text-center text-devil-red font-semibold">
                        {score.deaths}
                      </td>
                      <td className="px-6 py-4 text-right font-press-start text-[9px] text-devil-green">
                        {formatTime(score.clearTime)}
                      </td>
                      <td className="px-6 py-4 text-right text-xs text-devil-muted hidden sm:table-cell">
                        {formatDate(score.timestamp)}
                      </td>
                    </motion.tr>
                  ))}
                </motion.tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
