import React, { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router";
import { Skull, Trophy, RotateCcw, AlertTriangle, Play, HelpCircle } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Sidebar } from "@/components/Sidebar";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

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
  vanishing: VanishingPlatform[];
}

export default function PlayPage() {
  const { user, isAuthenticated, isLoading, updateStats } = useAuth();
  const navigate = useNavigate();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const requestRef = useRef<number | null>(null);

  // Game States
  const [levelIndex, setLevelIndex] = useState(0);
  const [deathCount, setDeathCount] = useState(0);
  const [status, setStatus] = useState<"NORMAL" | "INVERTED">("NORMAL");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [timerVal, setTimerVal] = useState(0);

  // Refs for tracking mutable game state in loop without causing re-renders
  const gameActiveRef = useRef(false);
  const keysRef = useRef({ left: false, right: false, up: false });
  const deathsSessionRef = useRef(0);
  const currentLvlIdxRef = useRef(0);
  const startTimeRef = useRef(0);
  const elapsedMsRef = useRef(0);

  const levelsRef = useRef<LevelData[]>([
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
      vanishing: [],
    },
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
      fakeExit: null,
      realExit: { x: 710, y: 130, w: 30, h: 50, unlocked: true },
    }
  ]);

  const playerRef = useRef({
    x: 50,
    y: 350,
    width: 24,
    height: 28,
    vx: 0,
    vy: 0,
    speed: 4,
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

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate("/auth");
    }
  }, [isAuthenticated, isLoading, navigate]);

  // Track initial game play start
  useEffect(() => {
    if (user) {
      updateStats({ gamesPlayed: user.stats.gamesPlayed + 1 });
      deathsSessionRef.current = 0;
      currentLvlIdxRef.current = 0;
      setLevelIndex(0);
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

  const getLvlData = () => {
    return levelsRef.current[currentLvlIdxRef.current];
  };

  const resetLevelState = () => {
    const lvl = getLvlData();
    playerRef.current.x = lvl.spawn.x;
    playerRef.current.y = lvl.spawn.y;
    playerRef.current.vx = 0;
    playerRef.current.vy = 0;
    playerRef.current.isGrounded = false;
    particlesRef.current = [];
    setStatus("NORMAL");

    // Reset popup spikes & vanishing platforms
    lvl.spikes.forEach(s => {
      if (s.hidden) s.active = false;
    });
    lvl.vanishing.forEach(v => {
      v.timer = -1;
      v.vanished = false;
    });
  };

  const handlePlayerKill = (reason = "Killed by trap!") => {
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
        // If stepping on vanishing platform, trigger its dissolve timer
        const player = playerRef.current;
        if (
          player.x + player.width > v.x &&
          player.x < v.x + v.w &&
          Math.abs((player.y + player.height) - v.y) < 5
        ) {
          if (v.timer === -1) v.timer = 25; // Dissolve after ~25 frames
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
        if (player.vy > 0) {
          player.y = p.y - player.height;
          player.vy = 0;
          player.isGrounded = true;
        } else if (player.vy < 0) {
          player.y = p.y + p.h;
          player.vy = 0;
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

    if (controlsInverted) {
      moveDir = -moveDir;
      setStatus("INVERTED");
    } else {
      setStatus("NORMAL");
    }

    player.vx = moveDir * player.speed;

    // Jump
    if (keysRef.current.up && player.isGrounded) {
      player.vy = player.jumpPower;
      player.isGrounded = false;
      addParticles(player.x + player.width / 2, player.y + player.height, '#ffffff', 5);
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

    // Fall in Void
    if (player.y > CANVAS_HEIGHT + 50) {
      handlePlayerKill("Fell into the void!");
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
        if (currentLvlIdxRef.current < levelsRef.current.length - 1) {
          currentLvlIdxRef.current += 1;
          setLevelIndex(currentLvlIdxRef.current);
          toast.success("LEVEL 1 CLEARED!");
          resetLevelState();
        } else {
          // Game Completed Victory
          gameActiveRef.current = false;
          setIsVictory(true);
          setIsPlaying(false);
          elapsedMsRef.current = Date.now() - startTimeRef.current;

          // Sync clear & high score
          if (user) {
            const currentCleared = user.stats.levelsCleared + 2;
            const updatedHighScore =
              user.stats.highScore === 0 || elapsedMsRef.current < user.stats.highScore
                ? elapsedMsRef.current
                : user.stats.highScore;

            updateStats({
              levelsCleared: currentCleared,
              highScore: updatedHighScore,
            });
            toast.success("🏆 VICTORY! Stats updated.");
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
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    const lvl = getLvlData();

    // Render Invert Zone Overlay
    lvl.invertZones.forEach(z => {
      ctx.fillStyle = "rgba(255, 165, 2, 0.1)";
      ctx.fillRect(z.x, z.y, z.w, z.h);
      ctx.strokeStyle = "rgba(255, 165, 2, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(z.x, z.y, z.w, z.h);
    });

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

    // Draw Player
    const player = playerRef.current;
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x, player.y, player.width, player.height);

    // Player Eyes (shows looking direction)
    ctx.fillStyle = "#ffffff";
    const eyeDir = keysRef.current.right ? 2 : keysRef.current.left ? -2 : 0;
    ctx.fillRect(player.x + 4 + eyeDir, player.y + 6, 5, 5);
    ctx.fillRect(player.x + 13 + eyeDir, player.y + 6, 5, 5);

    // Draw Particles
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

  const startGame = () => {
    // Reset levels object mutable parameters
    levelsRef.current = [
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
        vanishing: [],
      },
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
        fakeExit: null,
        realExit: { x: 710, y: 130, w: 30, h: 50, unlocked: true },
      }
    ];

    setIsPlaying(true);
    setIsVictory(false);
    setLevelIndex(0);
    currentLvlIdxRef.current = 0;
    setDeathCount(0);
    deathsSessionRef.current = 0;
    gameActiveRef.current = true;
    startTimeRef.current = Date.now();

    resetLevelState();

    setTimeout(() => {
      // Start loop on next tick
      requestRef.current = requestAnimationFrame(gameLoop);
    }, 50);
  };

  const stopGameLoop = () => {
    gameActiveRef.current = false;
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
  };

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      stopGameLoop();
    };
  }, []);

  return (
    <div className="min-h-screen bg-devil-dark text-devil-light flex flex-col md:flex-row">
      <Sidebar />

      {/* Play Container */}
      <main className="flex-1 p-4 md:p-8 flex flex-col items-center justify-center">
        {/* Game Stats Header */}
        <div className="w-full max-w-[800px] flex items-center justify-between mb-4 bg-devil-card border border-devil-border px-4 py-3 rounded-lg font-press-start text-[10px] md:text-xs">
          <div className="flex items-center gap-1 text-white">
            <span>LEVEL:</span>
            <span className="text-devil-red">{levelIndex + 1}</span>
          </div>

          <div className="flex items-center gap-1.5 text-devil-red animate-pulse">
            <Skull size={14} />
            <span>DEATHS:</span>
            <span>{deathCount}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span>STATUS:</span>
            <span
              className={
                status === "INVERTED" ? "text-devil-orange animate-bounce" : "text-devil-green"
              }
            >
              {status}
            </span>
          </div>

          <div className="text-devil-muted">
            <span>TIME:</span>
            <span className="text-white ml-1">{(timerVal / 1000).toFixed(1)}s</span>
          </div>
        </div>

        {/* Game Screen Canvas area */}
        <div className="relative border-4 border-devil-border rounded-lg bg-devil-slate shadow-xl overflow-hidden max-w-[800px] w-full aspect-[800/450]">
          {!isPlaying && !isVictory && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/85 p-6 text-center">
              <span className="text-3xl mb-4">👺</span>
              <h2 className="font-press-start text-white text-base md:text-xl mb-4 tracking-tight">
                LAUNCH THE TORTURE
              </h2>
              <p className="text-sm text-devil-muted max-w-sm mb-6 leading-relaxed">
                Step into Level 1. Look out for the hidden spikes and vanishing boards.
              </p>
              <Button size="lg" className="font-press-start text-xs cursor-pointer shadow-[0_4px_0_0_#b3303d]" onClick={startGame}>
                START GAME
              </Button>
            </div>
          )}

          {isVictory && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-devil-dark/95 p-6 text-center animate-fade-in">
              <span className="text-5xl mb-4 animate-bounce">🏆</span>
              <h2 className="font-press-start text-devil-green text-lg md:text-2xl mb-4">
                VICTORY ACHIEVED!
              </h2>
              <p className="text-sm text-devil-muted max-w-sm mb-6 leading-relaxed font-outfit">
                You survived the inverted controls, trick exits, and popups.
              </p>

              <div className="grid grid-cols-2 gap-4 w-full max-w-xs mb-8">
                <div className="p-3 bg-devil-card border border-devil-border rounded">
                  <p className="text-xs text-devil-muted font-semibold mb-1">Clear Time</p>
                  <p className="font-press-start text-white text-sm">{(elapsedMsRef.current / 1000).toFixed(2)}s</p>
                </div>
                <div className="p-3 bg-devil-card border border-devil-border rounded">
                  <p className="text-xs text-devil-muted font-semibold mb-1">Total Deaths</p>
                  <p className="font-press-start text-devil-red text-sm">{deathCount}</p>
                </div>
              </div>

              <div className="flex gap-4">
                <Link to="/dashboard">
                  <Button variant="secondary" className="cursor-pointer">
                    Back to Panel
                  </Button>
                </Link>
                <Button className="cursor-pointer font-press-start text-xs shadow-[0_4px_0_0_#b3303d]" onClick={startGame}>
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
        <div className="mt-4 text-center text-xs text-devil-muted max-w-[800px] w-full flex items-center justify-between px-2">
          <p className="flex items-center gap-1 leading-normal">
            🎮 <span>Move:</span> <kbd className="px-1 py-0.5 rounded bg-devil-card text-[10px] text-white border border-devil-border">A</kbd> / <kbd className="px-1 py-0.5 rounded bg-devil-card text-[10px] text-white border border-devil-border">D</kbd> or <kbd className="px-1 py-0.5 rounded bg-devil-card text-[10px] text-white border border-devil-border">←</kbd> / <kbd className="px-1 py-0.5 rounded bg-devil-card text-[10px] text-white border border-devil-border">→</kbd>
            <span className="ml-2">Jump:</span> <kbd className="px-1 py-0.5 rounded bg-devil-card text-[10px] text-white border border-devil-border">W</kbd> / <kbd className="px-1 py-0.5 rounded bg-devil-card text-[10px] text-white border border-devil-border">Space</kbd>
            <span className="ml-2">Reset:</span> <kbd className="px-1 py-0.5 rounded bg-devil-card text-[10px] text-white border border-devil-border">R</kbd>
          </p>
          <button
            onClick={() => {
              if (isPlaying) {
                toast("Level reset successfully.");
                resetLevelState();
              }
            }}
            disabled={!isPlaying}
            className="flex items-center gap-1 bg-devil-card hover:bg-devil-slate border border-devil-border text-devil-light text-[10px] px-2 py-1 rounded cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
          >
            <RotateCcw size={10} />
            <span>Force Reset</span>
          </button>
        </div>
      </main>
    </div>
  );
}
