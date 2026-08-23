import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router";
import { Hammer, Play, Trash2, Save, FolderOpen, AlertTriangle, ArrowLeft } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { audioManager } from "@/lib/audio";

// Editor Grid Constants
const COLS = 20; // 20 * 40 = 800
const ROWS = 15; // 15 * 30 = 450
const CELL_W = 40;
const CELL_H = 30;

type Tool = "spawn" | "platform" | "vanishing" | "spike" | "invert" | "gravity" | "exit" | "eraser";

interface GridItem {
  type: Tool;
  col: number;
  row: number;
}

export default function LevelEditor() {
  const navigate = useNavigate();
  const [activeTool, setActiveTool] = useState<Tool>("platform");
  const [gridItems, setGridItems] = useState<GridItem[]>([
    // Default floor platform blocks
    ...Array.from({ length: COLS }).map((_, i) => ({ type: "platform" as Tool, col: i, row: 14 })),
    // Default Spawn flag position
    { type: "spawn" as Tool, col: 1, row: 12 },
    // Default Exit door position
    { type: "exit" as Tool, col: 18, row: 12 }
  ]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Redraw Canvas on tool or grid change
  useEffect(() => {
    drawGrid();
  }, [gridItems, activeTool]);

  const drawGrid = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Grid Lines
    ctx.strokeStyle = "#383d47";
    ctx.lineWidth = 0.5;
    for (let c = 0; c <= COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * CELL_W, 0);
      ctx.lineTo(c * CELL_W, canvas.height);
      ctx.stroke();
    }
    for (let r = 0; r <= ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * CELL_H);
      ctx.lineTo(canvas.width, r * CELL_H);
      ctx.stroke();
    }

    // Draw Placed Items
    gridItems.forEach(item => {
      const x = item.col * CELL_W;
      const y = item.row * CELL_H;

      ctx.save();
      switch (item.type) {
        case "platform":
          ctx.fillStyle = "#2f3542";
          ctx.fillRect(x, y, CELL_W, CELL_H);
          ctx.fillStyle = "#70a1ff";
          ctx.fillRect(x, y, CELL_W, 3); // top border
          break;

        case "vanishing":
          ctx.fillStyle = "#747d8c";
          ctx.fillRect(x, y, CELL_W, CELL_H);
          ctx.fillStyle = "#a4b0be";
          ctx.fillRect(x, y, CELL_W, 3); // top border
          // draw dashes inside
          ctx.strokeStyle = "#2f3542";
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 4, y + 4, CELL_W - 8, CELL_H - 8);
          break;

        case "spike":
          ctx.fillStyle = "#ff4757";
          const spikeW = 10;
          const spikeH = 15;
          const count = CELL_W / spikeW;
          for (let i = 0; i < count; i++) {
            ctx.beginPath();
            ctx.moveTo(x + i * spikeW, y + CELL_H);
            ctx.lineTo(x + i * spikeW + spikeW / 2, y + CELL_H - spikeH);
            ctx.lineTo(x + (i + 1) * spikeW, y + CELL_H);
            ctx.closePath();
            ctx.fill();
          }
          break;

        case "invert":
          ctx.fillStyle = "rgba(255, 165, 2, 0.15)";
          ctx.fillRect(x, y, CELL_W, CELL_H);
          ctx.strokeStyle = "rgba(255, 165, 2, 0.4)";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x, y, CELL_W, CELL_H);
          break;

        case "gravity":
          ctx.fillStyle = "rgba(165, 2, 255, 0.15)";
          ctx.fillRect(x, y, CELL_W, CELL_H);
          ctx.strokeStyle = "rgba(165, 2, 255, 0.4)";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x, y, CELL_W, CELL_H);
          break;

        case "spawn":
          // Draw green circle flag
          ctx.fillStyle = "#2ed573";
          ctx.beginPath();
          ctx.arc(x + CELL_W / 2, y + CELL_H / 2, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "8px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("S", x + CELL_W / 2, y + CELL_H / 2);
          break;

        case "exit":
          // Draw gold door
          ctx.fillStyle = "#ffa502";
          ctx.fillRect(x + 5, y + 2, CELL_W - 10, CELL_H - 2);
          ctx.fillStyle = "#ffffff";
          ctx.font = "8px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("EXIT", x + CELL_W / 2, y + 15);
          break;
      }
      ctx.restore();
    });
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Scale coordinates in case canvas size is stretched
    const xRatio = canvas.width / rect.width;
    const yRatio = canvas.height / rect.height;
    
    const col = Math.floor((clickX * xRatio) / CELL_W);
    const row = Math.floor((clickY * yRatio) / CELL_H);

    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;

    audioManager.playClick();

    // Spawn and exit should only occur once in level
    if (activeTool === "spawn" || activeTool === "exit") {
      const filtered = gridItems.filter(item => item.type !== activeTool && !(item.col === col && item.row === row));
      setGridItems([...filtered, { type: activeTool, col, row }]);
      return;
    }

    // Eraser Tool
    if (activeTool === "eraser") {
      const filtered = gridItems.filter(item => !(item.col === col && item.row === row));
      setGridItems(filtered);
      return;
    }

    // Other blocks (toggle place or overwrite)
    const exists = gridItems.some(item => item.col === col && item.row === row);
    if (exists) {
      // Replace item
      const filtered = gridItems.filter(item => !(item.col === col && item.row === row));
      setGridItems([...filtered, { type: activeTool, col, row }]);
    } else {
      // Place new item
      setGridItems([...gridItems, { type: activeTool, col, row }]);
    }
  };

  const clearCanvas = () => {
    audioManager.playClick();
    setGridItems([
      ...Array.from({ length: COLS }).map((_, i) => ({ type: "platform" as Tool, col: i, row: 14 })),
      { type: "spawn" as Tool, col: 1, row: 12 },
      { type: "exit" as Tool, col: 18, row: 12 }
    ]);
    toast.success("Editor reset successfully!");
  };

  const getFullLevelJSON = () => {
    // Generate compatible LevelData schema format
    const spawnItem = gridItems.find(i => i.type === "spawn") || { col: 1, row: 12 };
    const exitItem = gridItems.find(i => i.type === "exit") || { col: 18, row: 12 };

    const platforms = gridItems
      .filter(i => i.type === "platform")
      .map(i => ({ x: i.col * CELL_W, y: i.row * CELL_H, w: CELL_W, h: CELL_H }));

    const vanishing = gridItems
      .filter(i => i.type === "vanishing")
      .map(i => ({ x: i.col * CELL_W, y: i.row * CELL_H, w: CELL_W, h: CELL_H, timer: -1, vanished: false }));

    const spikes = gridItems
      .filter(i => i.type === "spike")
      .map(i => ({ x: i.col * CELL_W, y: i.row * CELL_H, w: CELL_W, h: CELL_H, hidden: false, active: true }));

    // Invert zones and Gravity zones need full height or custom boundaries
    // We group consecutive columns or just map cells directly
    const invertZones = gridItems
      .filter(i => i.type === "invert")
      .map(i => ({ x: i.col * CELL_W, y: i.row * CELL_H, w: CELL_W, h: CELL_H }));

    const gravityZones = gridItems
      .filter(i => i.type === "gravity")
      .map(i => ({ x: i.col * CELL_W, y: i.row * CELL_H, w: CELL_W, h: CELL_H }));

    return {
      spawn: { x: spawnItem.col * CELL_W + 5, y: spawnItem.row * CELL_H },
      platforms,
      vanishing,
      spikes,
      invertZones,
      gravityZones,
      fakeExit: null,
      realExit: { x: exitItem.col * CELL_W + 5, y: exitItem.row * CELL_H, w: 30, h: 50, unlocked: true }
    };
  };

  const saveLevel = () => {
    audioManager.playClick();
    const levelJSON = getFullLevelJSON();
    localStorage.setItem("devil_sandbox_level", JSON.stringify(levelJSON));
    toast.success("Level saved to Sandbox! Ready to play.");
  };

  const saveAndPlay = () => {
    audioManager.playClick();
    const levelJSON = getFullLevelJSON();
    localStorage.setItem("devil_sandbox_level", JSON.stringify(levelJSON));
    toast.success("Level compiled! Opening Play screen...");
    navigate("/play");
  };

  return (
    <div className="min-h-screen bg-devil-dark text-devil-light flex flex-col md:flex-row">
      <Sidebar />

      {/* Main Designer Area */}
      <main className="flex-1 p-4 md:p-8 flex flex-col items-center justify-center">
        {/* Editor Settings / Toolbar */}
        <div className="w-full max-w-[800px] mb-4 bg-devil-card border border-devil-border p-4 rounded-lg">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2 font-outfit">
                <Hammer className="text-devil-red" size={20} />
                <span>Custom Level Designer</span>
              </h1>
              <p className="text-xs text-devil-muted mt-0.5 font-outfit">
                Construct your own stage of torture. Grid size is calibrated to 20x15.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <Button variant="secondary" size="sm" onClick={clearCanvas} className="cursor-pointer gap-1 text-xs">
                <Trash2 size={14} />
                <span>Clear</span>
              </Button>
              <Button variant="outline" size="sm" onClick={saveLevel} className="cursor-pointer gap-1 text-xs text-devil-green border-devil-green/40 hover:bg-devil-green/10">
                <Save size={14} />
                <span>Save Layout</span>
              </Button>
              <Button size="sm" onClick={saveAndPlay} className="cursor-pointer gap-1 text-xs shadow-[0_3px_0_0_#b3303d]">
                <Play size={14} fill="currentColor" />
                <span>Test Sandbox</span>
              </Button>
            </div>
          </div>

          {/* Palette Tools List */}
          <div className="mt-4 pt-3 border-t border-devil-border/40 flex flex-wrap gap-2 items-center">
            <span className="text-[10px] font-press-start text-devil-muted mr-2">PALETTE:</span>
            
            <button
              onClick={() => setActiveTool("platform")}
              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer border transition-colors ${
                activeTool === "platform" 
                  ? "bg-devil-red/15 border-devil-red text-white" 
                  : "bg-devil-dark hover:bg-devil-slate border-devil-border text-devil-muted"
              }`}
            >
              🧱 Platform
            </button>

            <button
              onClick={() => setActiveTool("vanishing")}
              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer border transition-colors ${
                activeTool === "vanishing" 
                  ? "bg-devil-red/15 border-devil-red text-white" 
                  : "bg-devil-dark hover:bg-devil-slate border-devil-border text-devil-muted"
              }`}
            >
              🌫️ Vanishing Platform
            </button>

            <button
              onClick={() => setActiveTool("spike")}
              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer border transition-colors ${
                activeTool === "spike" 
                  ? "bg-devil-red/15 border-devil-red text-white" 
                  : "bg-devil-dark hover:bg-devil-slate border-devil-border text-devil-muted"
              }`}
            >
              🔺 Spike Trap
            </button>

            <button
              onClick={() => setActiveTool("invert")}
              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer border transition-colors ${
                activeTool === "invert" 
                  ? "bg-devil-red/15 border-devil-red text-white" 
                  : "bg-devil-dark hover:bg-devil-slate border-devil-border text-devil-muted"
              }`}
            >
              🔀 Invert Control Zone
            </button>

            <button
              onClick={() => setActiveTool("gravity")}
              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer border transition-colors ${
                activeTool === "gravity" 
                  ? "bg-devil-red/15 border-devil-red text-white" 
                  : "bg-devil-dark hover:bg-devil-slate border-devil-border text-devil-muted"
              }`}
            >
              🌌 Gravity Reversal Zone
            </button>

            <button
              onClick={() => setActiveTool("spawn")}
              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer border transition-colors ${
                activeTool === "spawn" 
                  ? "bg-devil-red/15 border-devil-red text-white" 
                  : "bg-devil-dark hover:bg-devil-slate border-devil-border text-devil-muted"
              }`}
            >
              🟢 Player Spawn
            </button>

            <button
              onClick={() => setActiveTool("exit")}
              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer border transition-colors ${
                activeTool === "exit" 
                  ? "bg-devil-red/15 border-devil-red text-white" 
                  : "bg-devil-dark hover:bg-devil-slate border-devil-border text-devil-muted"
              }`}
            >
              🚪 Exit Door
            </button>

            <button
              onClick={() => setActiveTool("eraser")}
              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer border transition-colors ${
                activeTool === "eraser" 
                  ? "bg-red-950/20 border-red-500 text-red-400" 
                  : "bg-devil-dark hover:bg-devil-slate border-devil-border text-devil-muted"
              }`}
            >
              🧽 Eraser
            </button>
          </div>
        </div>

        {/* Editor Screen Grid Area */}
        <div className="relative border-4 border-devil-border rounded-lg bg-devil-dark/40 shadow-xl overflow-hidden max-w-[800px] w-full aspect-[800/450]">
          <canvas
            ref={canvasRef}
            width={800}
            height={450}
            onClick={handleCanvasClick}
            className="w-full h-full block bg-devil-dark cursor-pointer"
          />
        </div>

        {/* Help Panel */}
        <div className="w-full max-w-[800px] mt-4 flex items-center justify-between text-[10px] text-devil-muted font-press-start">
          <span className="flex items-center gap-1">
            <AlertTriangle size={12} className="text-devil-orange" />
            <span>Click any grid square to toggle/overwrite elements.</span>
          </span>
          <span>SANDBOX SIZE: 800 x 450</span>
        </div>
      </main>
    </div>
  );
}
