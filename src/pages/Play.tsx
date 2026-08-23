import React, { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router";
import { Skull, Trophy, RotateCcw, AlertTriangle, Play, HelpCircle, Volume2, VolumeX, ArrowRight } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "@/components/Sidebar";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { audioManager } from "@/lib/audio";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

// Game Constants
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 450;

interface Spike {
  x: number;
  y: number;
  w: number;
  h: number;
  hidden: boolean;
  active: boolean;
  triggerX?: number;
}

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface VanishingPlatform extends Platform {
  timer: number;
  vanished: boolean;
}

interface InvertZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface GravityZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Exit {
  x: number;
  y: number;
  w: number;
  h: number;
  unlocked: boolean;
  triggered?: boolean;
}

interface LevelData {
  spawn: { x: number; y: number };
  platforms: Platform[];
  spikes: Spike[];
  fakeExit: Exit | null;
  realExit: Exit;
  invertZones: InvertZone[];
  gravityZones?: GravityZone[];
  vanishing: VanishingPlatform[];
}

export default function PlayPage() {
  const { user, isAuthenticated, isLoading, updateStats } = useAuth();
  const navigate = useNavigate();

  // Convex Mutations
  const logDeathMutation = useMutation(api.deaths.logDeath);
  const submitScoreMutation = useMutation(api.scores.submitScore);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const requestRef = useRef<number | null>(null);

  // Game States
  const [levelIndex, setLevelIndex] = useState(0);
  const [deathCount, setDeathCount] = useState(0);
  const [status, setStatus] = useState<"NORMAL" | "INVERTED" | "GRAVITY" | "CHAOS">("NORMAL");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [timerVal, setTimerVal] = useState(0);
  const [muted, setMuted] = useState(audioManager.isMuted());

  // Sandbox properties (for level creator sandbox testing)
  const [isSandboxMode, setIsSandboxMode] = useState(false);
  const [sandboxLevel, setSandboxLevel] = useState<LevelData | null>(null);

  // Refs for tracking mutable game state in loop without causing re-renders
  const gameActiveRef = useRef(false);
  const keysRef = useRef({ left: false, right: false, up: false });
  const deathsSessionRef = useRef(0);
  const currentLvlIdxRef = useRef(0);
  const startTimeRef = useRef(0);
  const elapsedMsRef = useRef(0);

  // 7 Levels Configuration
  const levelsRef = useRef<LevelData[]>([
    // Level 0: Intro to spikes and fake exit
    {
      spawn: { x: 50, y: 350 },
      platforms: [
        { x: 0, y: 400, w: 800, h: 50 },
        { x: 220, y: 310, w: 120, h: 20 },
        { x: 420, y: 240, w: 120, h: 20 },
        { x: 620, y: 170, w: 140, h: 20 },
      ],
      spikes: [
        { x: 260, y: 380, w: 40, h: 20, hidden: true, triggerX: 230, active: false },
        { x: 460, y: 380, w: 40, h: 20, hidden: false, active: true },
      ],
      fakeExit: { x: 700, y: 120, w: 30, h: 50, unlocked: true, triggered: false },
      realExit: { x: 50, y: 150, w: 30, h: 50, unlocked: false },
      invertZones: [],
      gravityZones: [],
      vanishing: [],
    },
    // Level 1: Intro to vanishing blocks and invert zones
    {
      spawn: { x: 40, y: 350 },
      platforms: [
        { x: 0, y: 400, w: 150, h: 50 },
        { x: 650, y: 400, w: 150, h: 50 },
        { x: 680, y: 180, w: 100, h: 20 },
      ],
      vanishing: [
        { x: 200, y: 340, w: 100, h: 20, timer: -1, vanished: false },
        { x: 350, y: 280, w: 100, h: 20, timer: -1, vanished: false },
        { x: 500, y: 220, w: 100, h: 20, timer: -1, vanished: false },
      ],
      spikes: [
        { x: 150, y: 430, w: 500, h: 20, hidden: false, active: true },
      ],
      invertZones: [
        { x: 300, y: 0, w: 200, h: 450 }
      ],
      gravityZones: [],
      fakeExit: null,
      realExit: { x: 710, y: 130, w: 30, h: 50, unlocked: true },
    },
    // Level 2: Inversion Gauntlet
    {
      spawn: { x: 50, y: 350 },
      platforms: [
        { x: 0, y: 400, w: 150, h: 50 },
        { x: 220, y: 320, w: 80, h: 20 },
        { x: 380, y: 240, w: 80, h: 20 },
        { x: 540, y: 160, w: 80, h: 20 },
        { x: 680, y: 100, w: 120, h: 350 },
      ],
      spikes: [
        { x: 150, y: 430, w: 530, h: 20, hidden: false, active: true },
        { x: 240, y: 300, w: 40, h: 20, hidden: true, triggerX: 245, active: false },
        { x: 400, y: 220, w: 40, h: 20, hidden: true, triggerX: 405, active: false },
      ],
      invertZones: [
        { x: 200, y: 0, w: 120, h: 450 },
        { x: 500, y: 0, w: 120, h: 450 }
      ],
      gravityZones: [],
      vanishing: [],
      fakeExit: null,
      realExit: { x: 730, y: 50, w: 30, h: 50, unlocked: true },
    },
    // Level 3: Gravity Reversal Intro
    {
      spawn: { x: 50, y: 350 },
      platforms: [
        { x: 0, y: 400, w: 180, h: 50 },
        { x: 300, y: 400, w: 100, h: 20 },
        { x: 500, y: 50, w: 180, h: 30 }, // ceiling platform
        { x: 650, y: 400, w: 150, h: 50 },
      ],
      spikes: [
        { x: 180, y: 430, w: 470, h: 20, hidden: false, active: true },
        { x: 540, y: 80, w: 60, h: 20, hidden: false, active: true }, // ceiling spikes
      ],
      invertZones: [],
      gravityZones: [
        { x: 280, y: 0, w: 150, h: 450 }
      ],
      vanishing: [],
      fakeExit: null,
      realExit: { x: 710, y: 350, w: 30, h: 50, unlocked: true },
    },
    // Level 4: Mixed Pain
    {
      spawn: { x: 40, y: 350 },
      platforms: [
        { x: 0, y: 400, w: 120, h: 50 },
        { x: 680, y: 150, w: 120, h: 300 },
      ],
      vanishing: [
        { x: 150, y: 320, w: 100, h: 20, timer: -1, vanished: false },
        { x: 300, y: 240, w: 100, h: 20, timer: -1, vanished: false },
        { x: 450, y: 160, w: 100, h: 20, timer: -1, vanished: false },
      ],
      spikes: [
        { x: 120, y: 430, w: 560, h: 20, hidden: false, active: true },
      ],
      invertZones: [
        { x: 140, y: 0, w: 120, h: 450 }
      ],
      gravityZones: [
        { x: 430, y: 0, w: 140, h: 450 }
      ],
      fakeExit: null,
      realExit: { x: 730, y: 100, w: 30, h: 50, unlocked: true },
    },
    // Level 5: The Obstacle Tunnel
    {
      spawn: { x: 40, y: 220 },
      platforms: [
        { x: 0, y: 150, w: 800, h: 20 }, // ceiling block
        { x: 0, y: 300, w: 800, h: 20 }, // floor block
        { x: 0, y: 0, w: 30, h: 450 }, // left wall
        { x: 770, y: 0, w: 30, h: 450 }, // right wall
        { x: 150, y: 220, w: 100, h: 10 },
        { x: 350, y: 220, w: 100, h: 10 },
        { x: 550, y: 220, w: 100, h: 10 },
      ],
      spikes: [
        { x: 30, y: 170, w: 740, h: 10, hidden: false, active: true }, // ceiling spikes
        { x: 30, y: 280, w: 740, h: 10, hidden: false, active: true }, // floor spikes
      ],
      invertZones: [
        { x: 250, y: 150, w: 100, h: 150 }
      ],
      gravityZones: [
        { x: 450, y: 150, w: 100, h: 150 }
      ],
      vanishing: [],
      fakeExit: null,
      realExit: { x: 730, y: 200, w: 30, h: 50, unlocked: true },
    },
    // Level 6: The Grand Finale
    {
      spawn: { x: 700, y: 80 },
      platforms: [
        { x: 650, y: 130, w: 150, h: 320 },
        { x: 0, y: 400, w: 200, h: 50 },
      ],
      vanishing: [
        { x: 500, y: 200, w: 100, h: 20, timer: -1, vanished: false },
        { x: 350, y: 280, w: 100, h: 20, timer: -1, vanished: false },
        { x: 200, y: 350, w: 100, h: 20, timer: -1, vanished: false },
      ],
      spikes: [
        { x: 200, y: 430, w: 450, h: 20, hidden: false, active: true },
      ],
      invertZones: [
        { x: 320, y: 0, w: 150, h: 450 }
      ],
      gravityZones: [
        { x: 180, y: 0, w: 140, h: 450 }
      ],
      fakeExit: { x: 50, y: 350, w: 30, h: 50, unlocked: true, triggered: false },
      realExit: { x: 720, y: 80, w: 30, h: 50, unlocked: false },
    }
  ]);

  const playerRef = useRef({
    x: 50,
    y: 350,
    width: 24,
    height: 28,
    vx: 0,
    vy: 0,
    speed: 4.2,
    jumpPower: -9.5,
    gravity: 0.45,
    isGrounded: false,
    color: '#ff4757',
  });

  interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    color: string;
    life: number;
  }
  const particlesRef = useRef<Particle[]>([]);

  // Check Sandbox details on load
  useEffect(() => {
    const sandboxRaw = localStorage.getItem("devil_sandbox_level");
    if (sandboxRaw) {
      try {
        const parsed = JSON.parse(sandboxRaw) as LevelData;
        setSandboxLevel(parsed);
      } catch (e) {
        console.error("Error reading sandbox level", e);
      }
    }
  }, []);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate("/auth");
    }
  }, [isAuthenticated, isLoading, navigate]);

  // Track initial gamesPlayed update
  useEffect(() => {
    if (user) {
      updateStats({ gamesPlayed: user.stats.gamesPlayed + 1 });
      deathsSessionRef.current = 0;
      setDeathCount(0);
    }
  }, []);

  const addParticles = (x: number, y: number, color: string, count = 12) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        radius: Math.random() * 4 + 2,
        color: color,
        life: 30,
      });
    }
  };

  const getLvlData = (): LevelData => {
    if (isSandboxMode && sandboxLevel) {
      return sandboxLevel;
    }
    return levelsRef.current[currentLvlIdxRef.current];
  };

  const resetLevelState = () => {
    const lvl = getLvlData();
    playerRef.current.x = lvl.spawn.x;
    playerRef.current.y = lvl.spawn.y;
    playerRef.current.vx = 0;
    playerRef.current.vy = 0;
    playerRef.current.isGrounded = false;
    playerRef.current.gravity = 0.45; // Reset gravity to normal
    particlesRef.current = [];
    setStatus("NORMAL");

    // Reset popup spikes & vanishing platforms
    lvl.spikes.forEach(s => {
      if (s.hidden) s.active = false;
    });
    // Remove injected trap spikes from fake exits
    if (lvl.fakeExit && lvl.fakeExit.triggered) {
      lvl.fakeExit.triggered = false;
      lvl.realExit.unlocked = false;
      // Filter out any runtime-injected spikes (those placed during trigger)
      lvl.spikes = lvl.spikes.slice(0, 2); // Initial spikes count
    }
    lvl.vanishing.forEach(v => {
      v.timer = -1;
      v.vanished = false;
    });
  };

  const handlePlayerKill = async (reason = "Killed by trap!") => {
    audioManager.playDeath();
    deathsSessionRef.current += 1;
    setDeathCount(deathsSessionRef.current);
    
    // Sync deaths back to persistent store
    if (user) {
      updateStats({ deaths: user.stats.deaths + 1 });
    }

    addParticles(
      playerRef.current.x + playerRef.current.width / 2,
      playerRef.current.y + playerRef.current.height / 2,
      '#ff4757',
      20
    );

    // Save to Convex Database
    try {
      await logDeathMutation({
        levelIndex: isSandboxMode ? -1 : currentLvlIdxRef.current,
        x: playerRef.current.x,
        y: playerRef.current.y,
      });
    } catch (e) {
      console.warn("Failed to log death to database:", e);
    }

    toast.error(reason, { duration: 1500 });
    resetLevelState();
  };

  // Keyboard Event Handlers
  const handleKeyDown = (e: KeyboardEvent) => {
    if (!gameActiveRef.current) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') keysRef.current.up = true;
    if (e.key === 'r' || e.key === 'R') {
      toast("Level restarted!");
      resetLevelState();
    }
  };

  const handleKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') keysRef.current.up = false;
  };

  const checkHorizontalCollisions = (lvl: LevelData) => {
    const allPlatforms = [...lvl.platforms];
    lvl.vanishing.forEach(v => {
      if (!v.vanished) allPlatforms.push(v);
    });

    const player = playerRef.current;
    allPlatforms.forEach(p => {
      if (
        player.x < p.x + p.w &&
        player.x + player.width > p.x &&
        player.y < p.y + p.h &&
        player.y + player.height > p.y
      ) {
        if (player.vx > 0) player.x = p.x - player.width;
        else if (player.vx < 0) player.x = p.x + p.w;
      }
    });
  };

  const checkVerticalCollisions = (lvl: LevelData) => {
    const allPlatforms = [...lvl.platforms];
    
    // Process vanishing block triggers
    lvl.vanishing.forEach(v => {
      if (!v.vanished) {
        allPlatforms.push(v);
        const player = playerRef.current;
        
        // Checking contact (normal or reversed gravity contact)
        const isGravityReversed = player.gravity < 0;
        const standingOnVanishing = !isGravityReversed 
          ? (player.x + player.width > v.x && player.x < v.x + v.w && Math.abs((player.y + player.height) - v.y) < 5)
          : (player.x + player.width > v.x && player.x < v.x + v.w && Math.abs(player.y - (v.y + v.h)) < 5);

        if (standingOnVanishing) {
          if (v.timer === -1) v.timer = 30; // Dissolve timer (frames)
        }
      }

      if (v.timer > 0) {
        v.timer--;
        if (v.timer === 0) {
          v.vanished = true;
          addParticles(v.x + v.w / 2, v.y + v.h / 2, '#747d8c', 10);
        }
      }
    });

    const player = playerRef.current;
    allPlatforms.forEach(p => {
      if (
        player.x < p.x + p.w &&
        player.x + player.width > p.x &&
        player.y < p.y + p.h &&
        player.y + player.height > p.y
      ) {
        const isGravityReversed = player.gravity < 0;
        
        if (!isGravityReversed) {
          // Normal gravity: land on top of platform
          if (player.vy > 0) {
            player.y = p.y - player.height;
            player.vy = 0;
            player.isGrounded = true;
          } else if (player.vy < 0) {
            player.y = p.y + p.h;
            player.vy = 0;
          }
        } else {
          // Reversed gravity: fall upward, land on underside of platforms (ceiling)
          if (player.vy < 0) {
            player.y = p.y + p.h;
            player.vy = 0;
            player.isGrounded = true;
          } else if (player.vy > 0) {
            player.y = p.y - player.height;
            player.vy = 0;
          }
        }
      }
    });
  };

  const updatePhysics = () => {
    if (!gameActiveRef.current) return;
    const lvl = getLvlData();
    const player = playerRef.current;

    // Movement Direction
    let moveDir = 0;
    if (keysRef.current.left) moveDir -= 1;
    if (keysRef.current.right) moveDir += 1;

    // Invert Zone Logic
    let controlsInverted = false;
    lvl.invertZones.forEach(z => {
      if (
        player.x + player.width > z.x &&
        player.x < z.x + z.w &&
        player.y + player.height > z.y &&
        player.y < z.y + z.h
      ) {
        controlsInverted = true;
      }
    });

    // Gravity Reversal Zone Logic
    let inGravityZone = false;
    if (lvl.gravityZones) {
      lvl.gravityZones.forEach(z => {
        if (
          player.x + player.width > z.x &&
          player.x < z.x + z.w &&
          player.y + player.height > z.y &&
          player.y < z.y + z.h
        ) {
          inGravityZone = true;
        }
      });
    }

    // Toggle Gravity Factor
    if (inGravityZone) {
      if (player.gravity > 0) {
        audioManager.playZone();
      }
      player.gravity = -0.45;
    } else {
      if (player.gravity < 0) {
        audioManager.playZone();
      }
      player.gravity = 0.45;
    }

    // Update status text
    let statusText: "NORMAL" | "INVERTED" | "GRAVITY" | "CHAOS" = "NORMAL";
    if (controlsInverted && inGravityZone) statusText = "CHAOS";
    else if (controlsInverted) statusText = "INVERTED";
    else if (inGravityZone) statusText = "GRAVITY";
    setStatus(statusText);

    if (controlsInverted) {
      moveDir = -moveDir;
    }

    player.vx = moveDir * player.speed;

    // Jump
    if (keysRef.current.up && player.isGrounded) {
      const isGravityReversed = player.gravity < 0;
      // If gravity reversed, push DOWNWARD
      player.vy = isGravityReversed ? -player.jumpPower : player.jumpPower;
      player.isGrounded = false;
      addParticles(
        player.x + player.width / 2, 
        isGravityReversed ? player.y : player.y + player.height, 
        '#ffffff', 
        5
      );
      audioManager.playJump();
    }

    // Apply Gravity
    player.vy += player.gravity;

    // Move X & Check Collisions
    player.x += player.vx;
    checkHorizontalCollisions(lvl);

    // Move Y & Check Collisions
    player.y += player.vy;
    player.isGrounded = false;
    checkVerticalCollisions(lvl);

    // Fall in Void / Ceiling Abyss
    if (player.y > CANVAS_HEIGHT + 50 || player.y < -50) {
      handlePlayerKill("Fell into the abyss!");
    }

    // Check Spikes
    lvl.spikes.forEach(s => {
      // Proximity spike trigger
      if (s.hidden && !s.active && s.triggerX) {
        if (Math.abs(player.x - s.triggerX) < 40) {
          s.active = true;
          addParticles(s.x + s.w / 2, s.y, '#ffa502', 8);
          toast.warning("SPIKE SURPRISE!");
        }
      }

      if (s.active) {
        if (
          player.x + player.width > s.x &&
          player.x < s.x + s.w &&
          player.y + player.height > s.y &&
          player.y < s.y + s.h
        ) {
          handlePlayerKill();
        }
      }
    });

    // Check Fake Exit
    if (lvl.fakeExit) {
      const f = lvl.fakeExit;
      if (
        player.x + player.width > f.x &&
        player.x < f.x + f.w &&
        player.y + player.height > f.y &&
        player.y < f.y + f.h
      ) {
        if (!f.triggered) {
          f.triggered = true;
          // Spawn spikes directly under player
          lvl.spikes.push({
            x: player.x - 10,
            y: player.y,
            w: 40,
            h: 20,
            hidden: false,
            active: true,
          });
          // Unlock the real door
          lvl.realExit.unlocked = true;
          handlePlayerKill("IT'S A TRAP! Find the real exit!");
        }
      }
    }

    // Check Real Exit Clear
    const r = lvl.realExit;
    if (r.unlocked) {
      if (
        player.x + player.width > r.x &&
        player.x < r.x + r.w &&
        player.y + player.height > r.y &&
        player.y < r.y + r.h
      ) {
        audioManager.playClear();

        if (isSandboxMode) {
          gameActiveRef.current = false;
          setIsVictory(true);
          setIsPlaying(false);
          elapsedMsRef.current = Date.now() - startTimeRef.current;
          toast.success("🏆 SANDBOX CLEARED!");
          return;
        }

        if (currentLvlIdxRef.current < levelsRef.current.length - 1) {
          currentLvlIdxRef.current += 1;
          setLevelIndex(currentLvlIdxRef.current);
          toast.success(`LEVEL ${currentLvlIdxRef.current} CLEARED!`);
          resetLevelState();
        } else {
          // Game Completed Victory (All 7 Levels cleared)
          gameActiveRef.current = false;
          setIsVictory(true);
          setIsPlaying(false);
          elapsedMsRef.current = Date.now() - startTimeRef.current;

          // Sync clear & high score
          if (user) {
            const currentCleared = Math.max(user.stats.levelsCleared, 7);
            const updatedHighScore =
              user.stats.highScore === 0 || elapsedMsRef.current < user.stats.highScore
                ? elapsedMsRef.current
                : user.stats.highScore;

            // Unlock Phoenix Skin automatically for clearing the game!
            const newSkins = [...user.stats.unlockedSkins];
            if (!newSkins.includes("phoenix")) {
              newSkins.push("phoenix");
              toast.success("🔥 UNLOCKED SKIN: Phoenix Skin available in Wardrobe!");
            }

            updateStats({
              levelsCleared: currentCleared,
              highScore: updatedHighScore,
              unlockedSkins: newSkins,
            });

            // Submit Score to Convex Database Leaderboard
            submitScoreMutation({
              name: user.name,
              userId: user._id,
              deaths: deathsSessionRef.current,
              clearTime: elapsedMsRef.current,
              levelsCleared: 7,
            }).then(() => {
              toast.success("🏆 Leaderboard score updated!");
            }).catch(err => {
              console.warn("Failed to upload to Convex:", err);
            });
          }
        }
      }
    }

    // Update Particles
    particlesRef.current.forEach((p, idx) => {
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      if (p.life <= 0) {
        particlesRef.current.splice(idx, 1);
      }
    });

    // Spawn cosmetic trail particles if equipped skin is Phoenix
    if (user?.stats.equippedSkin === "phoenix" && Math.random() < 0.4) {
      particlesRef.current.push({
        x: player.x + Math.random() * player.width,
        y: player.y + player.height / 2,
        vx: (Math.random() - 0.5) * 1.5 - player.vx * 0.1,
        vy: (Math.random() - 0.5) * 1.5 + (player.gravity < 0 ? 1 : -1),
        radius: Math.random() * 3 + 1,
        color: Math.random() < 0.5 ? "#ffa502" : "#ff4757",
        life: 15,
      });
    }
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    const lvl = getLvlData();

    // Render Invert Zone Overlay (Orange glow)
    lvl.invertZones.forEach(z => {
      ctx.fillStyle = "rgba(255, 165, 2, 0.08)";
      ctx.fillRect(z.x, z.y, z.w, z.h);
      ctx.strokeStyle = "rgba(255, 165, 2, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(z.x, z.y, z.w, z.h);
      
      // Floating invert indicators
      ctx.fillStyle = "rgba(255, 165, 2, 0.15)";
      ctx.font = "8px 'Press Start 2P'";
      ctx.textAlign = "center";
      ctx.fillText("INVERT", z.x + z.w / 2, z.y + 40);
    });

    // Render Gravity Reversal Zone Overlay (Purple glow with arrows)
    if (lvl.gravityZones) {
      lvl.gravityZones.forEach(z => {
        ctx.fillStyle = "rgba(165, 2, 255, 0.08)";
        ctx.fillRect(z.x, z.y, z.w, z.h);
        ctx.strokeStyle = "rgba(165, 2, 255, 0.25)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(z.x, z.y, z.w, z.h);

        // Arrows moving up
        ctx.fillStyle = "rgba(165, 2, 255, 0.15)";
        ctx.font = "8px 'Press Start 2P'";
        ctx.textAlign = "center";
        ctx.fillText("GRAVITY ↑", z.x + z.w / 2, z.y + 40);
      });
    }

    // Draw Platforms
    ctx.fillStyle = "#2f3542";
    lvl.platforms.forEach(p => {
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#70a1ff";
      ctx.fillRect(p.x, p.y, p.w, 4); // Highlight top edge
      ctx.fillStyle = "#2f3542";
    });

    // Draw Vanishing Platforms
    lvl.vanishing.forEach(v => {
      if (!v.vanished) {
        ctx.fillStyle = v.timer > 0 ? "#ff6b81" : "#747d8c";
        ctx.fillRect(v.x, v.y, v.w, v.h);
        ctx.fillStyle = v.timer > 0 ? "#ff4757" : "#a4b0be";
        ctx.fillRect(v.x, v.y, v.w, 4);
      }
    });

    // Draw Spikes
    lvl.spikes.forEach(s => {
      if (s.active) {
        ctx.fillStyle = "#ff4757";
        const spikeW = 10;
        const count = Math.floor(s.w / spikeW);
        for (let i = 0; i < count; i++) {
          ctx.beginPath();
          ctx.moveTo(s.x + i * spikeW, s.y + s.h);
          ctx.lineTo(s.x + i * spikeW + spikeW / 2, s.y);
          ctx.lineTo(s.x + (i + 1) * spikeW, s.y + s.h);
          ctx.closePath();
          ctx.fill();
        }
      }
    });

    // Draw Fake Exit
    if (lvl.fakeExit) {
      const f = lvl.fakeExit;
      ctx.fillStyle = "#2ed573";
      ctx.fillRect(f.x, f.y, f.w, f.h);
      ctx.fillStyle = "#ffffff";
      ctx.font = "8px 'Press Start 2P'";
      ctx.textAlign = "center";
      ctx.fillText("EXIT?", f.x + f.w / 2, f.y - 12);
    }

    // Draw Real Exit
    const r = lvl.realExit;
    if (r.unlocked) {
      ctx.fillStyle = "#ffa502";
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = "#ffffff";
      ctx.font = "8px 'Press Start 2P'";
      ctx.textAlign = "center";
      ctx.fillText("REAL EXIT", r.x + r.w / 2, r.y - 12);
    }

    // Draw Player square based on custom equipped skin
    const player = playerRef.current;
    const equippedSkin = user?.stats.equippedSkin || "devil";

    ctx.save();
    
    // Draw based on equipped skin type
    switch (equippedSkin) {
      case "angel":
        // White square
        ctx.fillStyle = "#f1f2f6";
        ctx.fillRect(player.x, player.y, player.width, player.height);
        // Golden halo above
        ctx.strokeStyle = "#eccc68";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(player.x + player.width / 2, player.y - 5, 8, 3, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;

      case "ghost":
        // Cyan semi-transparent square
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = "#70a1ff";
        ctx.fillRect(player.x, player.y, player.width, player.height);
        break;

      case "knight":
        // Metallic dark grey
        ctx.fillStyle = "#747d8c";
        ctx.fillRect(player.x, player.y, player.width, player.height);
        // Golden helmet visor strip
        ctx.fillStyle = "#ffa502";
        ctx.fillRect(player.x, player.y + 10, player.width, 4);
        break;

      case "slime":
        // Pulsing lime green translucent slime
        const pulse = Math.sin(Date.now() / 150) * 1.5;
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = "#2ed573";
        ctx.fillRect(player.x - pulse, player.y + pulse, player.width + pulse * 2, player.height - pulse);
        break;

      case "ninja":
        // Charcoal black square
        ctx.fillStyle = "#2f3542";
        ctx.fillRect(player.x, player.y, player.width, player.height);
        // Red headband strip across eyes
        ctx.fillStyle = "#ff4757";
        ctx.fillRect(player.x, player.y + 6, player.width, 5);
        // Headband tail
        const headDir = keysRef.current.right ? -4 : keysRef.current.left ? 4 : 0;
        ctx.beginPath();
        ctx.moveTo(player.x + (headDir > 0 ? 0 : player.width), player.y + 8);
        ctx.lineTo(player.x + (headDir > 0 ? 0 : player.width) + headDir, player.y + 16);
        ctx.strokeStyle = "#ff4757";
        ctx.lineWidth = 3;
        ctx.stroke();
        break;

      case "phoenix":
        // Fire orange square
        ctx.fillStyle = "#ff6348";
        ctx.fillRect(player.x, player.y, player.width, player.height);
        // Glowing red borders
        ctx.strokeStyle = "#ff4757";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(player.x, player.y, player.width, player.height);
        break;

      case "devil":
      default:
        // Default red devil
        ctx.fillStyle = "#ff4757";
        ctx.fillRect(player.x, player.y, player.width, player.height);
        // Devil Horns (two black triangles on top)
        ctx.fillStyle = "#2f3542";
        ctx.beginPath();
        ctx.moveTo(player.x + 2, player.y);
        ctx.lineTo(player.x + 6, player.y - 5);
        ctx.lineTo(player.x + 8, player.y);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(player.x + player.width - 2, player.y);
        ctx.lineTo(player.x + player.width - 6, player.y - 5);
        ctx.lineTo(player.x + player.width - 8, player.y);
        ctx.closePath();
        ctx.fill();
        break;
    }

    ctx.restore();

    // Draw Player Eyes (shows direction, flips upside down if gravity reversed)
    const isGravityReversed = player.gravity < 0;
    ctx.fillStyle = "#ffffff";
    const eyeDir = keysRef.current.right ? 2.5 : keysRef.current.left ? -2.5 : 0;
    const eyeY = isGravityReversed ? player.height - 11 : 6;
    
    ctx.fillRect(player.x + 4 + eyeDir, player.y + eyeY, 5, 5);
    ctx.fillRect(player.x + 13 + eyeDir, player.y + eyeY, 5, 5);

    // Render Particles
    particlesRef.current.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  const gameLoop = () => {
    if (!gameActiveRef.current) return;

    // Update timer
    const elapsed = Date.now() - startTimeRef.current;
    setTimerVal(elapsed);

    updatePhysics();

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (ctx) {
      draw(ctx);
    }

    requestRef.current = requestAnimationFrame(gameLoop);
  };

  const startLevel = (idx: number) => {
    setIsSandboxMode(false);
    setIsPlaying(true);
    setIsVictory(false);
    setLevelIndex(idx);
    currentLvlIdxRef.current = idx;
    setDeathCount(0);
    deathsSessionRef.current = 0;
    gameActiveRef.current = true;
    startTimeRef.current = Date.now();

    resetLevelState();
    audioManager.playClick();
    audioManager.startBGM();

    setTimeout(() => {
      requestRef.current = requestAnimationFrame(gameLoop);
    }, 50);
  };

  const startSandboxTest = () => {
    if (!sandboxLevel) {
      toast.error("Create and save a level in Editor first!");
      return;
    }
    setIsSandboxMode(true);
    setIsPlaying(true);
    setIsVictory(false);
    setLevelIndex(-1);
    setDeathCount(0);
    deathsSessionRef.current = 0;
    gameActiveRef.current = true;
    startTimeRef.current = Date.now();

    resetLevelState();
    audioManager.playClick();
    audioManager.startBGM();

    setTimeout(() => {
      requestRef.current = requestAnimationFrame(gameLoop);
    }, 50);
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    audioManager.setMuted(nextMuted);
    toast(nextMuted ? "Volume muted" : "Volume unmuted");
  };

  const stopGameLoop = () => {
    gameActiveRef.current = false;
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
    audioManager.stopBGM();
  };

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      stopGameLoop();
    };
  }, [sandboxLevel, isSandboxMode]);

  return (
    <div className="min-h-screen bg-devil-dark text-devil-light flex flex-col md:flex-row">
      <Sidebar />

      {/* Play Container */}
      <main className="flex-1 p-4 md:p-8 flex flex-col items-center justify-center">
        {/* Game Stats Header */}
        <div className="w-full max-w-[800px] flex items-center justify-between mb-4 bg-devil-card border border-devil-border px-4 py-3 rounded-lg font-press-start text-[9px] md:text-xs">
          <div className="flex items-center gap-1 text-white">
            <span>LEVEL:</span>
            <span className="text-devil-red">{isSandboxMode ? "SANDBOX" : levelIndex + 1}</span>
          </div>

          <div className="flex items-center gap-1.5 text-devil-red">
            <Skull size={14} />
            <span>DEATHS:</span>
            <span>{deathCount}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span>STATUS:</span>
            <span
              className={
                status === "INVERTED" 
                  ? "text-devil-orange animate-pulse" 
                  : status === "GRAVITY" 
                    ? "text-purple-400 animate-bounce" 
                    : status === "CHAOS" 
                      ? "text-red-400 font-extrabold animate-bounce" 
                      : "text-devil-green"
              }
            >
              {status}
            </span>
          </div>

          <div className="text-devil-muted flex items-center gap-4">
            <div>
              <span>TIME:</span>
              <span className="text-white ml-1">{(timerVal / 1000).toFixed(1)}s</span>
            </div>
            
            {/* Audio Toggle Button */}
            <button 
              onClick={toggleMute}
              className="text-devil-muted hover:text-white transition-colors cursor-pointer"
              title={muted ? "Unmute" : "Mute"}
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </div>
        </div>

        {/* Game Screen Canvas area */}
        <div className="relative border-4 border-devil-border rounded-lg bg-devil-slate shadow-xl overflow-hidden max-w-[800px] w-full aspect-[800/450]">
          {!isPlaying && !isVictory && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/90 p-6 text-center overflow-y-auto">
              <span className="text-3xl mb-1">👺</span>
              <h2 className="font-press-start text-white text-base md:text-lg mb-3 tracking-tight">
                SELECT AN AREA OF TORTURE
              </h2>
              
              <p className="text-xs text-devil-muted max-w-sm mb-4 leading-relaxed font-outfit">
                Skins are customizable on the dashboard. Clear levels to unlock further stages!
              </p>

              {/* Sandbox Run Option */}
              {sandboxLevel && (
                <div className="mb-4">
                  <Button 
                    variant="outline" 
                    onClick={startSandboxTest}
                    className="font-press-start text-[10px] h-9 border-purple-500 text-purple-400 hover:bg-purple-950/20 cursor-pointer"
                  >
                    🚀 RUN CUSTOM SANDBOX LEVEL
                  </Button>
                </div>
              )}

              {/* Levels Selection Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-2xl mb-6">
                {Array.from({ length: 7 }).map((_, idx) => {
                  const unlocked = user ? (idx <= user.stats.levelsCleared) : idx === 0;
                  
                  return (
                    <button
                      key={idx}
                      disabled={!unlocked}
                      onClick={() => startLevel(idx)}
                      className={`p-3 rounded-lg border text-center font-press-start text-[10px] flex flex-col items-center justify-center transition-all ${
                        unlocked 
                          ? "bg-devil-card border-devil-border hover:border-devil-red text-white cursor-pointer hover:scale-105" 
                          : "bg-devil-dark/60 border-devil-border/30 text-devil-muted opacity-50 cursor-not-allowed"
                      }`}
                    >
                      <span className="text-[8px] text-devil-muted mb-1">STAGE</span>
                      <span className={`text-base font-black ${unlocked ? "text-devil-red" : "text-devil-muted"}`}>
                        {idx + 1}
                      </span>
                      {idx === 6 && unlocked && <span className="text-[7px] text-yellow-500 mt-1">FINAL</span>}
                      {!unlocked && <span className="text-[8px] text-devil-muted mt-1">🔒 LOCKED</span>}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-4">
                <Link to="/dashboard">
                  <Button variant="secondary" className="cursor-pointer font-press-start text-[10px]">
                    Back to Panel
                  </Button>
                </Link>
                <Button 
                  className="font-press-start text-[10px] cursor-pointer shadow-[0_3px_0_0_#b3303d]" 
                  onClick={() => startLevel(0)}
                >
                  START FROM STAGE 1
                </Button>
              </div>
            </div>
          )}

          {isVictory && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-devil-dark/95 p-6 text-center animate-fade-in">
              <span className="text-5xl mb-4 animate-bounce">🏆</span>
              <h2 className="font-press-start text-devil-green text-lg md:text-2xl mb-4">
                {isSandboxMode ? "SANDBOX RUN COMPLETE!" : "VICTORY ACHIEVED!"}
              </h2>
              <p className="text-sm text-devil-muted max-w-sm mb-6 leading-relaxed font-outfit">
                {isSandboxMode 
                  ? "Your custom sandbox level has been successfully completed!" 
                  : "You cleared all 7 stages of torture! The legendary Phoenix Skin has been unlocked."
                }
              </p>

              <div className="grid grid-cols-2 gap-4 w-full max-w-xs mb-8">
                <div className="p-3 bg-devil-card border border-devil-border rounded">
                  <p className="text-xs text-devil-muted font-semibold mb-1">Clear Time</p>
                  <p className="font-press-start text-white text-sm">{(elapsedMsRef.current / 1000).toFixed(2)}s</p>
                </div>
                <div className="p-3 bg-devil-card border border-devil-border rounded">
                  <p className="text-xs text-devil-muted font-semibold mb-1">Session Deaths</p>
                  <p className="font-press-start text-devil-red text-sm">{deathCount}</p>
                </div>
              </div>

              <div className="flex gap-4">
                <Link to={isSandboxMode ? "/editor" : "/dashboard"}>
                  <Button variant="secondary" className="cursor-pointer">
                    {isSandboxMode ? "Back to Editor" : "Back to Panel"}
                  </Button>
                </Link>
                <Button 
                  className="cursor-pointer font-press-start text-xs shadow-[0_4px_0_0_#b3303d]" 
                  onClick={() => {
                    if (isSandboxMode) {
                      startSandboxTest();
                    } else {
                      startLevel(0);
                    }
                  }}
                >
                  PLAY AGAIN
                </Button>
              </div>
            </div>
          )}

          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="w-full h-full block bg-devil-slate"
          />
        </div>

        {/* Bottom Hint Controls */}
        <div className="mt-4 text-center text-xs text-devil-muted max-w-[800px] w-full flex flex-col sm:flex-row items-center justify-between gap-3 px-2">
          <p className="flex flex-wrap items-center gap-1.5 leading-normal">
            🎮 <span>Move:</span> <kbd className="px-1 py-0.5 rounded bg-devil-card text-[9px] text-white border border-devil-border">A</kbd>/<kbd className="px-1 py-0.5 rounded bg-devil-card text-[9px] text-white border border-devil-border">D</kbd> or <kbd className="px-1 py-0.5 rounded bg-devil-card text-[9px] text-white border border-devil-border">←</kbd>/<kbd className="px-1 py-0.5 rounded bg-devil-card text-[9px] text-white border border-devil-border">→</kbd>
            <span className="ml-1">Jump:</span> <kbd className="px-1 py-0.5 rounded bg-devil-card text-[9px] text-white border border-devil-border">W</kbd>/<kbd className="px-1 py-0.5 rounded bg-devil-card text-[9px] text-white border border-devil-border">Space</kbd>
            <span className="ml-1">Reset:</span> <kbd className="px-1 py-0.5 rounded bg-devil-card text-[9px] text-white border border-devil-border">R</kbd>
          </p>
          <div className="flex gap-2">
            {!isSandboxMode && isPlaying && (
              <button
                onClick={() => {
                  stopGameLoop();
                  setIsPlaying(false);
                  setIsVictory(false);
                }}
                className="flex items-center gap-1 bg-devil-card hover:bg-devil-slate border border-devil-border text-devil-light text-[9px] px-2 py-1 rounded cursor-pointer"
              >
                <span>Menu Selection</span>
              </button>
            )}
            <button
              onClick={() => {
                if (isPlaying) {
                  toast("Level reset!");
                  resetLevelState();
                }
              }}
              disabled={!isPlaying}
              className="flex items-center gap-1 bg-devil-card hover:bg-devil-slate border border-devil-border text-devil-light text-[9px] px-2 py-1 rounded cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              <RotateCcw size={10} />
              <span>Force Reset</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
