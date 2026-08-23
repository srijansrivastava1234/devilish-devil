import React, { useEffect, useState, useRef } from "react";
import { useNavigate, Link } from "react-router";
import { motion } from "framer-motion";
import { Skull, Trophy, Play, Star, Calendar, Gamepad2, ShieldCheck, Sparkles, Sliders } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "@/components/Sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

interface SkinConfig {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  req: string;
  color: string;
}

export default function Dashboard() {
  const { user, isAuthenticated, isLoading, updateStats } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"stats" | "wardrobe" | "heatmap">("stats");
  const [selectedHeatmapLevel, setSelectedHeatmapLevel] = useState<number>(0);

  // Fetch recent deaths for the selected heatmap level from Convex
  const deathData = useQuery(api.deaths.getDeaths, { levelIndex: selectedHeatmapLevel });

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate("/auth");
    }
  }, [isAuthenticated, isLoading, navigate]);

  // Skin Definitions & Unlocking Rules
  const skins: SkinConfig[] = [
    { id: "devil", name: "Devil", emoji: "👹", desc: "Your default form. Small horns and red skin.", req: "Unlocked by default.", color: "#ff4757" },
    { id: "angel", name: "Angel", emoji: "😇", desc: "A halo floating above a pure white box.", req: "Escape at least 2 stages.", color: "#f1f2f6" },
    { id: "ghost", name: "Ghost", emoji: "👻", desc: "A translucent cyan phantom.", req: "Die 50 times in total.", color: "#70a1ff" },
    { id: "knight", name: "Knight", emoji: "🛡️", desc: "Steel grey box with a gold visor slit.", req: "Escape at least 4 stages.", color: "#747d8c" },
    { id: "slime", name: "Slime", emoji: "🟢", desc: "Pulsing lime green slime box.", req: "Launch at least 5 games.", color: "#2ed573" },
    { id: "ninja", name: "Ninja", emoji: "🥷", desc: "Charcoal black box with red headband tails.", req: "Clear all levels in under 45s.", color: "#2f3542" },
    { id: "phoenix", name: "Phoenix", emoji: "🔥", desc: "Fiery orange box emitting particle sparks.", req: "Escape all 7 stages.", color: "#ff6348" },
  ];

  // Dynamic Skin Unlocking logic on mount/update
  useEffect(() => {
    if (!user) return;
    const newSkins = [...user.stats.unlockedSkins];
    let updated = false;

    // Check criteria
    if (user.stats.levelsCleared >= 2 && !newSkins.includes("angel")) {
      newSkins.push("angel");
      updated = true;
    }
    if (user.stats.deaths >= 50 && !newSkins.includes("ghost")) {
      newSkins.push("ghost");
      updated = true;
    }
    if (user.stats.levelsCleared >= 4 && !newSkins.includes("knight")) {
      newSkins.push("knight");
      updated = true;
    }
    if (user.stats.gamesPlayed >= 5 && !newSkins.includes("slime")) {
      newSkins.push("slime");
      updated = true;
    }
    if (user.stats.highScore > 0 && user.stats.highScore <= 45000 && !newSkins.includes("ninja")) {
      newSkins.push("ninja");
      updated = true;
    }
    if (user.stats.levelsCleared >= 7 && !newSkins.includes("phoenix")) {
      newSkins.push("phoenix");
      updated = true;
    }

    if (updated) {
      updateStats({ unlockedSkins: newSkins });
      toast.success("🏆 WARDROBE UNLOCKED! New skins are now available.");
    }
  }, [user?.stats.deaths, user?.stats.levelsCleared, user?.stats.gamesPlayed, user?.stats.highScore]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-devil-dark flex items-center justify-center text-devil-light">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-devil-red border-t-transparent rounded-full animate-spin" />
          <p className="font-press-start text-[10px] text-devil-muted">Retrieving session...</p>
        </div>
      </div>
    );
  }

  // Format high score time
  const formatHighScore = (score: number) => {
    if (score === 0) return "N/A";
    const totalSeconds = (score / 1000).toFixed(2);
    return `${totalSeconds}s`;
  };

  const handleEquipSkin = (skinId: string) => {
    if (!user.stats.unlockedSkins.includes(skinId)) {
      toast.error("Skin is locked!");
      return;
    }
    updateStats({ equippedSkin: skinId });
    toast.success(`Equipped ${skinId.toUpperCase()} skin!`);
  };

  // Mini-canvas renderer for selected level deaths heatmap
  const HeatmapCanvas = ({ levelIdx, deaths }: { levelIdx: number; deaths: any[] | undefined }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Level layout guides to map scaled drawings
      const levelDesigns = [
        // Level 0
        {
          platforms: [
            { x: 0, y: 400, w: 800, h: 50 },
            { x: 220, y: 310, w: 120, h: 20 },
            { x: 420, y: 240, w: 120, h: 20 },
            { x: 620, y: 170, w: 140, h: 20 },
          ],
        },
        // Level 1
        {
          platforms: [
            { x: 0, y: 400, w: 150, h: 50 },
            { x: 650, y: 400, w: 150, h: 50 },
            { x: 680, y: 180, w: 100, h: 20 },
          ],
        },
        // Level 2
        {
          platforms: [
            { x: 0, y: 400, w: 150, h: 50 },
            { x: 220, y: 320, w: 80, h: 20 },
            { x: 380, y: 240, w: 80, h: 20 },
            { x: 540, y: 160, w: 80, h: 20 },
            { x: 680, y: 100, w: 120, h: 350 },
          ],
        },
        // Level 3
        {
          platforms: [
            { x: 0, y: 400, w: 180, h: 50 },
            { x: 300, y: 400, w: 100, h: 20 },
            { x: 500, y: 50, w: 180, h: 30 },
            { x: 650, y: 400, w: 150, h: 50 },
          ],
        },
        // Level 4
        {
          platforms: [
            { x: 0, y: 400, w: 120, h: 50 },
            { x: 680, y: 150, w: 120, h: 300 },
          ],
        },
        // Level 5
        {
          platforms: [
            { x: 0, y: 150, w: 800, h: 20 },
            { x: 0, y: 300, w: 800, h: 20 },
            { x: 0, y: 0, w: 30, h: 450 },
            { x: 770, y: 0, w: 30, h: 450 },
            { x: 150, y: 220, w: 100, h: 10 },
            { x: 350, y: 220, w: 100, h: 10 },
            { x: 550, y: 220, w: 100, h: 10 },
          ],
        },
        // Level 6
        {
          platforms: [
            { x: 650, y: 130, w: 150, h: 320 },
            { x: 0, y: 400, w: 200, h: 50 },
          ],
        }
      ];

      const design = levelDesigns[levelIdx] || levelDesigns[0];
      const scale = 0.5; // Scale 800x450 -> 400x225

      // Draw guide floor
      ctx.fillStyle = "#1e222b";
      design.platforms.forEach(p => {
        ctx.fillRect(p.x * scale, p.y * scale, p.w * scale, p.h * scale);
      });

      // Draw red heatspots of death
      if (deaths) {
        deaths.forEach(d => {
          const dx = d.x * scale;
          const dy = d.y * scale;

          ctx.beginPath();
          ctx.arc(dx, dy, 5, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255, 71, 87, 0.35)";
          ctx.fill();

          ctx.beginPath();
          ctx.arc(dx, dy, 1.5, 0, Math.PI * 2);
          ctx.fillStyle = "#ff4757";
          ctx.fill();
        });
      }
    }, [levelIdx, deaths]);

    return (
      <canvas
        ref={canvasRef}
        width={400}
        height={225}
        className="w-full max-w-[400px] aspect-[800/450] block border border-devil-border rounded bg-devil-dark/60 shadow-inner"
      />
    );
  };

  return (
    <div className="min-h-screen bg-devil-dark text-devil-light flex flex-col md:flex-row">
      <Sidebar />

      {/* Main Panel */}
      <main className="flex-1 p-6 md:p-10 max-w-5xl overflow-y-auto">
        <header className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white font-outfit">
              Dashboard Panel
            </h1>
            <p className="text-sm text-devil-muted mt-1 font-outfit">
              Configure cosmetics, check achievements, and inspect global analytics.
            </p>
          </div>
          <Link to="/play">
            <Button size="lg" className="font-press-start text-[10px] shadow-[0_4px_0_0_#b3303d] cursor-pointer">
              Launch Game
            </Button>
          </Link>
        </header>

        {/* Tab Selection */}
        <div className="flex border-b border-devil-border mb-6">
          <button
            onClick={() => setActiveTab("stats")}
            className={`px-4 py-2 text-xs font-press-start border-b-2 transition-all cursor-pointer ${
              activeTab === "stats"
                ? "border-devil-red text-white"
                : "border-transparent text-devil-muted hover:text-devil-light"
            }`}
          >
            📊 Statistics
          </button>
          <button
            onClick={() => setActiveTab("wardrobe")}
            className={`px-4 py-2 text-xs font-press-start border-b-2 transition-all cursor-pointer ${
              activeTab === "wardrobe"
                ? "border-devil-red text-white"
                : "border-transparent text-devil-muted hover:text-devil-light"
            }`}
          >
            🎭 Wardrobe
          </button>
          <button
            onClick={() => setActiveTab("heatmap")}
            className={`px-4 py-2 text-xs font-press-start border-b-2 transition-all cursor-pointer ${
              activeTab === "heatmap"
                ? "border-devil-red text-white"
                : "border-transparent text-devil-muted hover:text-devil-light"
            }`}
          >
            🎯 Death Heatmap
          </button>
        </div>

        {/* Tab 1: Stats & Achievements */}
        {activeTab === "stats" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="bg-devil-card border-devil-border">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs flex items-center gap-1.5 font-bold uppercase">
                    <Skull size={14} className="text-devil-red" />
                    Total Deaths
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl md:text-3xl font-bold text-white font-press-start">{user.stats.deaths}</p>
                </CardContent>
              </Card>

              <Card className="bg-devil-card border-devil-border">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs flex items-center gap-1.5 font-bold uppercase">
                    <Trophy size={14} className="text-devil-green" />
                    Stages Escaped
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl md:text-3xl font-bold text-white font-press-start">{user.stats.levelsCleared} / 7</p>
                </CardContent>
              </Card>

              <Card className="bg-devil-card border-devil-border">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs flex items-center gap-1.5 font-bold uppercase">
                    <Gamepad2 size={14} className="text-devil-orange" />
                    Games Launched
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl md:text-3xl font-bold text-white font-press-start">{user.stats.gamesPlayed}</p>
                </CardContent>
              </Card>

              <Card className="bg-devil-card border-devil-border">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs flex items-center gap-1.5 font-bold uppercase">
                    <Star size={14} className="text-yellow-500" />
                    Best Speedrun
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl md:text-3xl font-bold text-white font-press-start">{formatHighScore(user.stats.highScore)}</p>
                </CardContent>
              </Card>
            </div>

            {/* Achievements Progress Card */}
            <Card className="border-devil-border bg-devil-card/50">
              <CardHeader>
                <CardTitle className="text-xs uppercase tracking-wider text-devil-muted">
                  Frustration Achievements
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Achievement 1 */}
                <div className="flex justify-between items-center text-sm border-b border-devil-border/30 pb-3">
                  <div>
                    <p className="font-bold text-white">First Step</p>
                    <p className="text-xs text-devil-muted">Escape the tutorial level (Level 1)</p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded font-semibold ${user.stats.levelsCleared >= 1 ? "bg-devil-green/10 text-devil-green" : "bg-devil-dark text-devil-muted"}`}>
                    {user.stats.levelsCleared >= 1 ? "✓ Cleared" : "Locked"}
                  </span>
                </div>

                {/* Achievement 2 */}
                <div className="flex justify-between items-center text-sm border-b border-devil-border/30 pb-3">
                  <div>
                    <p className="font-bold text-white">Halfway Sane</p>
                    <p className="text-xs text-devil-muted">Escape at least 4 stages of torture</p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded font-semibold ${user.stats.levelsCleared >= 4 ? "bg-devil-green/10 text-devil-green" : "bg-devil-dark text-devil-muted"}`}>
                    {user.stats.levelsCleared >= 4 ? "✓ Cleared" : `${user.stats.levelsCleared}/4`}
                  </span>
                </div>

                {/* Achievement 3 */}
                <div className="flex justify-between items-center text-sm border-b border-devil-border/30 pb-3">
                  <div>
                    <p className="font-bold text-white">The Stubborn Box</p>
                    <p className="text-xs text-devil-muted">Die 50 times in total</p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded font-semibold ${user.stats.deaths >= 50 ? "bg-devil-green/10 text-devil-green" : "bg-devil-dark text-devil-muted"}`}>
                    {user.stats.deaths >= 50 ? "✓ Met" : `${user.stats.deaths}/50`}
                  </span>
                </div>

                {/* Achievement 4 */}
                <div className="flex justify-between items-center text-sm pb-1">
                  <div>
                    <p className="font-bold text-white">Legendary Runner</p>
                    <p className="text-xs text-devil-muted">Escape all 7 stages of the platformer</p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded font-semibold ${user.stats.levelsCleared >= 7 ? "bg-devil-green/10 text-devil-green" : "bg-devil-dark text-devil-muted"}`}>
                    {user.stats.levelsCleared >= 7 ? "✓ Escape Complete" : `${user.stats.levelsCleared}/7`}
                  </span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Tab 2: Cosmetics Wardrobe */}
        {activeTab === "wardrobe" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {skins.map(skin => {
              const unlocked = user.stats.unlockedSkins.includes(skin.id);
              const equipped = user.stats.equippedSkin === skin.id;

              return (
                <Card 
                  key={skin.id}
                  className={`border-devil-border transition-all flex flex-col justify-between ${
                    equipped 
                      ? "bg-devil-red/10 border-devil-red" 
                      : unlocked 
                        ? "bg-devil-card/70 hover:bg-devil-card" 
                        : "bg-devil-card/30 opacity-60"
                  }`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{skin.emoji}</span>
                      <div>
                        <CardTitle className="text-white text-base flex items-center gap-2">
                          <span>{skin.name}</span>
                          {equipped && (
                            <span className="text-[8px] bg-devil-red text-white px-1.5 py-0.5 rounded font-press-start">
                              EQUIPPED
                            </span>
                          )}
                        </CardTitle>
                        <CardDescription className="text-xs mt-0.5">
                          {skin.desc}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-2 flex flex-col gap-3">
                    <div className="text-xs bg-devil-dark/50 p-2 rounded flex justify-between items-center">
                      <span className="text-devil-muted">Unlock:</span>
                      <span className={unlocked ? "text-devil-green font-semibold" : "text-devil-orange font-semibold"}>
                        {skin.req}
                      </span>
                    </div>

                    {unlocked ? (
                      <Button
                        variant={equipped ? "outline" : "default"}
                        disabled={equipped}
                        onClick={() => handleEquipSkin(skin.id)}
                        className={`w-full text-xs font-press-start h-9 cursor-pointer ${
                          equipped ? "border-devil-red text-devil-red hover:bg-transparent" : "shadow-[0_2px_0_0_#b3303d]"
                        }`}
                      >
                        {equipped ? "EQUIPPED" : "EQUIP SKIN"}
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        disabled
                        className="w-full text-xs font-press-start h-9 opacity-50 cursor-not-allowed"
                      >
                        🔒 LOCKED
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </motion.div>
        )}

        {/* Tab 3: Death Heatmap */}
        {activeTab === "heatmap" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col lg:flex-row gap-6 items-start justify-center"
          >
            {/* Control Panel */}
            <Card className="bg-devil-card border-devil-border w-full lg:max-w-xs">
              <CardHeader>
                <CardTitle className="text-sm font-press-start text-white">
                  📍 Heatmap Analytics
                </CardTitle>
                <CardDescription className="text-xs">
                  See where players die most frequently on each level.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-devil-muted block mb-1.5">
                    SELECT LEVEL:
                  </label>
                  <select
                    value={selectedHeatmapLevel}
                    onChange={(e) => setSelectedHeatmapLevel(Number(e.target.value))}
                    className="w-full bg-devil-dark border border-devil-border text-white text-xs p-2 rounded font-press-start cursor-pointer focus:outline-none focus:border-devil-red"
                  >
                    {Array.from({ length: 7 }).map((_, idx) => (
                      <option key={idx} value={idx}>
                        Stage {idx + 1}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-devil-dark/40 p-3 rounded space-y-1.5 text-xs text-devil-muted">
                  <p className="flex justify-between">
                    <span>Recorded Deaths:</span>
                    <span className="text-white font-bold">{deathData ? deathData.length : 0}</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Status:</span>
                    <span className="text-devil-green font-semibold">Live DB Connected</span>
                  </p>
                </div>

                <div className="text-xs text-devil-muted space-y-2 leading-relaxed">
                  <div className="flex gap-2 items-center">
                    <div className="w-3 h-3 rounded-full bg-devil-red animate-pulse" />
                    <span>Red spot: Death coordinate.</span>
                  </div>
                  <p>Density tells you where players get stuck. Use this to identify unfair spikes or difficult jumps!</p>
                </div>
              </CardContent>
            </Card>

            {/* Heatmap Visualizer */}
            <Card className="bg-devil-card border-devil-border flex-1 flex flex-col items-center justify-center p-6 w-full">
              <div className="text-center mb-4">
                <h3 className="text-base font-bold text-white font-press-start">
                  STAGE {selectedHeatmapLevel + 1} HEATMAP
                </h3>
                <p className="text-xs text-devil-muted mt-1">
                  Showing coordinates scaled from original 800x450 canvas.
                </p>
              </div>

              {deathData === undefined ? (
                <div className="w-[400px] h-[225px] flex flex-col items-center justify-center border border-devil-border bg-devil-dark/40 rounded gap-2 max-w-full">
                  <div className="w-6 h-6 border-2 border-devil-red border-t-transparent rounded-full animate-spin" />
                  <p className="font-press-start text-[8px] text-devil-muted">Querying death log...</p>
                </div>
              ) : (
                <HeatmapCanvas levelIdx={selectedHeatmapLevel} deaths={deathData} />
              )}
            </Card>
          </motion.div>
        )}
      </main>
    </div>
  );
}
