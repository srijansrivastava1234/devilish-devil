import React, { useEffect } from "react";
import { useNavigate, Link } from "react-router";
import { motion } from "framer-motion";
import { Skull, Trophy, Play, Star, Calendar, Gamepad2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "@/components/Sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate("/auth");
    }
  }, [isAuthenticated, isLoading, navigate]);

  if (isLoading || !user) {
    return (
      <div className="min-height-screen bg-devil-dark flex items-center justify-center text-devil-light">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-devil-red border-t-transparent rounded-full animate-spin" />
          <p className="font-press-start text-[10px] text-devil-muted">Retrieving session...</p>
        </div>
      </div>
    );
  }

  // Helper to format high score (in milliseconds to seconds/minutes)
  const formatHighScore = (score: number) => {
    if (score === 0) return "N/A";
    const totalSeconds = (score / 1000).toFixed(2);
    return `${totalSeconds}s`;
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <div className="min-h-screen bg-devil-dark text-devil-light flex flex-col md:flex-row">
      <Sidebar />

      {/* Main Panel */}
      <main className="flex-1 p-6 md:p-10 max-w-5xl overflow-y-auto">
        <header className="mb-8">
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3 mb-2"
          >
            <span className="text-xs font-press-start bg-devil-card border border-devil-border text-devil-red px-2.5 py-1 rounded">
              DASHBOARD
            </span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl font-extrabold tracking-tight text-white font-outfit"
          >
            Welcome Back, <span className="text-devil-red font-black">{user.name}</span>
          </motion.h1>
          <p className="text-sm text-devil-muted mt-1 font-outfit">
            Ready to test your sanity? The devil is waiting for your next attempt.
          </p>
        </header>

        {/* Stats Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
        >
          {/* Stat 1 */}
          <motion.div variants={itemVariants}>
            <Card className="bg-devil-card border-devil-border h-full flex flex-col justify-between">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs flex items-center gap-1.5 font-bold uppercase tracking-wider">
                  <Skull size={14} className="text-devil-red" />
                  Total Deaths
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl md:text-3xl font-bold text-white font-press-start mt-1">
                  {user.stats.deaths}
                </p>
              </CardContent>
            </Card>
          </motion.div>

          {/* Stat 2 */}
          <motion.div variants={itemVariants}>
            <Card className="bg-devil-card border-devil-border h-full flex flex-col justify-between">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs flex items-center gap-1.5 font-bold uppercase tracking-wider">
                  <Trophy size={14} className="text-devil-green" />
                  Levels Cleared
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl md:text-3xl font-bold text-white font-press-start mt-1">
                  {user.stats.levelsCleared}
                </p>
              </CardContent>
            </Card>
          </motion.div>

          {/* Stat 3 */}
          <motion.div variants={itemVariants}>
            <Card className="bg-devil-card border-devil-border h-full flex flex-col justify-between">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs flex items-center gap-1.5 font-bold uppercase tracking-wider">
                  <Gamepad2 size={14} className="text-devil-orange" />
                  Games Started
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl md:text-3xl font-bold text-white font-press-start mt-1">
                  {user.stats.gamesPlayed}
                </p>
              </CardContent>
            </Card>
          </motion.div>

          {/* Stat 4 */}
          <motion.div variants={itemVariants}>
            <Card className="bg-devil-card border-devil-border h-full flex flex-col justify-between">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs flex items-center gap-1.5 font-bold uppercase tracking-wider">
                  <Star size={14} className="text-yellow-500" />
                  Best Clear
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl md:text-3xl font-bold text-white font-press-start mt-1">
                  {formatHighScore(user.stats.highScore)}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

        {/* CTA Play Section */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-8"
        >
          <Card className="bg-gradient-to-br from-devil-card to-devil-slate border-devil-border relative overflow-hidden group">
            {/* Glowing Accent */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-devil-red/10 rounded-full blur-3xl pointer-events-none group-hover:bg-devil-red/20 transition-colors" />

            <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 p-2">
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white font-press-start tracking-tight">
                  👹 READY FOR THE CHALLENGE?
                </h3>
                <p className="text-sm text-devil-muted max-w-xl">
                  Step into the 2D arena and navigate through spikes, control inversion fields, and vanishing block platform zones. Can you clear it under 30 seconds?
                </p>
              </div>

              <Link to="/play" className="w-full lg:w-auto">
                <Button size="lg" className="w-full lg:w-auto flex items-center justify-center gap-2 cursor-pointer font-press-start text-xs h-12 shadow-[0_4px_0_0_#b3303d]">
                  <Play size={14} fill="currentColor" />
                  <span>LAUNCH GAME</span>
                </Button>
              </Link>
            </div>
          </Card>
        </motion.div>

        {/* Rules & Guidelines Card */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="border-devil-border bg-devil-card/50">
            <CardHeader>
              <CardTitle className="text-xs uppercase tracking-wider text-devil-muted mb-2">
                Survival Guide (Game Instructions)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-devil-muted font-outfit">
              <div className="flex gap-4 items-start border-l-2 border-devil-red/40 pl-3">
                <span className="font-bold text-white min-w-[20px]">01.</span>
                <p>Move with <kbd className="px-1.5 py-0.5 rounded bg-devil-dark border border-devil-border text-xs text-white">A</kbd> / <kbd className="px-1.5 py-0.5 rounded bg-devil-dark border border-devil-border text-xs text-white">D</kbd> or the arrow keys <kbd className="px-1.5 py-0.5 rounded bg-devil-dark border border-devil-border text-xs text-white">←</kbd> / <kbd className="px-1.5 py-0.5 rounded bg-devil-dark border border-devil-border text-xs text-white">→</kbd>. Jump with <kbd className="px-1.5 py-0.5 rounded bg-devil-dark border border-devil-border text-xs text-white">W</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-devil-dark border border-devil-border text-xs text-white">Space</kbd>.</p>
              </div>
              <div className="flex gap-4 items-start border-l-2 border-devil-orange/40 pl-3">
                <span className="font-bold text-white min-w-[20px]">02.</span>
                <p><strong>Invert Zones</strong>: Stepping into glowing orange vertical columns will invert your horizontal movement inputs (pressing left will move you right, and vice versa).</p>
              </div>
              <div className="flex gap-4 items-start border-l-2 border-devil-red/40 pl-3">
                <span className="font-bold text-white min-w-[20px]">03.</span>
                <p><strong>Vanishing Blocks</strong>: Dark grey platforms will start flashing red and dissolve shortly after you land on them. Keep moving or fall into the spike pit!</p>
              </div>
              <div className="flex gap-4 items-start border-l-2 border-devil-green/40 pl-3">
                <span className="font-bold text-white min-w-[20px]">04.</span>
                <p><strong>Fake Exits</strong>: Beware the green door. It might trigger popup spike traps designed specifically to ruin your flawless run.</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
