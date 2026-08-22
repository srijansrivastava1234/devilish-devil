import React from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import { Skull, Gamepad2, ArrowRight, ShieldCheck, HelpCircle } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

export default function Landing() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <div className="min-height-screen bg-devil-dark game-grid-bg text-devil-light flex flex-col">
      {/* Header/Navbar */}
      <header className="border-b border-devil-border bg-devil-dark/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <span className="text-xl font-bold font-press-start text-devil-red group-hover:scale-105 transition-transform">
              👹 DEVILISH DEVIL
            </span>
          </Link>

          <nav className="flex items-center gap-4">
            {!isLoading && (
              <Link to={isAuthenticated ? "/dashboard" : "/auth"}>
                <Button variant="secondary" size="sm">
                  {isAuthenticated ? "Dashboard" : "Sign In"}
                </Button>
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col justify-center items-center px-4 py-20 text-center max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-4"
        >
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-devil-red/10 text-devil-red border border-devil-red/20 uppercase tracking-widest font-press-start">
            ⚠️ Frustration Engine v1.0
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.8 }}
          className="text-4xl md:text-6xl tracking-tight font-black font-press-start leading-tight text-white mb-6"
        >
          PREPARE TO <br />
          <span className="text-devil-red text-shadow-[0_0_20px_rgba(255,71,87,0.3)]">
            DIE REPEATEDLY
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="text-lg md:text-xl text-devil-muted max-w-2xl mb-10 leading-relaxed font-outfit"
        >
          A deceptively simple 2D platformer loaded with hidden traps, vanishing floors, 
          unpredictable popup spikes, and control-inverting zones designed to mock your reflexes.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          <Link to={isAuthenticated ? "/dashboard" : "/auth"}>
            <Button size="lg" className="flex items-center gap-2 cursor-pointer font-press-start text-xs h-14 px-8">
              <Gamepad2 size={16} />
              <span>{isAuthenticated ? "Go to Dashboard" : "Enter the Trap"}</span>
              <ArrowRight size={16} />
            </Button>
          </Link>
        </motion.div>

        {/* Features Preview List */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.8 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mt-24"
        >
          <div className="p-6 rounded-lg border border-devil-border bg-devil-card/50 flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-devil-red/10 flex items-center justify-center text-devil-red mb-4">
              <Skull size={24} />
            </div>
            <h3 className="font-bold tracking-tight text-white mb-2">Unfair Obstacles</h3>
            <p className="text-sm text-devil-muted">
              Spikes pop up out of nowhere, and the exits you see might just be traps waiting to spike you.
            </p>
          </div>

          <div className="p-6 rounded-lg border border-devil-border bg-devil-card/50 flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-devil-orange/10 flex items-center justify-center text-devil-orange mb-4">
              <Gamepad2 size={24} />
            </div>
            <h3 className="font-bold tracking-tight text-white mb-2">Shifting Controls</h3>
            <p className="text-sm text-devil-muted">
              Step into orange fields and suddenly left is right, right is left, and confusion reigns.
            </p>
          </div>

          <div className="p-6 rounded-lg border border-devil-border bg-devil-card/50 flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-devil-green/10 flex items-center justify-center text-devil-green mb-4">
              <ShieldCheck size={24} />
            </div>
            <h3 className="font-bold tracking-tight text-white mb-2">Persistent Stats</h3>
            <p className="text-sm text-devil-muted">
              Your deaths and successes are stored persistently so you can track your frustration levels.
            </p>
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="border-t border-devil-border bg-devil-dark/60 py-6 text-center text-xs text-devil-muted">
        <p>© 2026 Devilish Devil Engine. Play at your own psychological risk.</p>
      </footer>
    </div>
  );
}
