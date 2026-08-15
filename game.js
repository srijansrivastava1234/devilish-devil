// Devilish Devil - 2D Trap Platformer Engine
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const levelDisplay = document.getElementById('level-display');
const deathDisplay = document.getElementById('death-display');
const statusDisplay = document.getElementById('status-display');

// Game State
let deaths = 0;
let currentLevel = 0;
let controlsInverted = false;
let gameOver = false;
let gameWon = false;

// Input Keys
const keys = {
  left: false,
  right: false,
  up: false,
};

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') keys.up = true;
  if (e.key === 'r' || e.key === 'R') resetLevel();
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') keys.up = false;
});

// Player Object
const player = {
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
  trail: [],

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.isGrounded = false;
    this.trail = [];
  }
};

// Particles
let particles = [];
function addParticles(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 6,
      vy: (Math.random() - 0.5) * 6,
      radius: Math.random() * 4 + 2,
      color: color,
      life: 30
    });
  }
}

// Level Layouts
const levels = [
  // LEVEL 1: Pop-up Spikes & Fake Exit
  {
    spawn: { x: 50, y: 350 },
    platforms: [
      { x: 0, y: 400, w: 800, h: 50 }, // Ground
      { x: 220, y: 310, w: 120, h: 20 },
      { x: 420, y: 240, w: 120, h: 20 },
      { x: 620, y: 170, w: 140, h: 20 },
    ],
    spikes: [
      { x: 260, y: 380, w: 40, h: 20, hidden: true, triggerX: 230, active: false },
      { x: 460, y: 380, w: 40, h: 20, hidden: false, active: true },
    ],
    fakeExit: { x: 700, y: 120, w: 30, h: 50, triggered: false },
    realExit: { x: 50, y: 150, w: 30, h: 50, unlocked: false },
    invertZones: [],
    vanishing: [],
  },

  // LEVEL 2: Vanishing Platforms & Inverted Zone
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

function getCurrentLevelData() {
  return levels[currentLevel];
}

function resetLevel() {
  const lvl = getCurrentLevelData();
  player.reset(lvl.spawn.x, lvl.spawn.y);
  controlsInverted = false;
  statusDisplay.textContent = "NORMAL";
  statusDisplay.className = "status-normal";

  // Reset Level Elements
  if (lvl.spikes) {
    lvl.spikes.forEach(s => {
      if (s.hidden) s.active = false;
    });
  }
  if (lvl.vanishing) {
    lvl.vanishing.forEach(v => {
      v.timer = -1;
      v.vanished = false;
    });
  }
}

function killPlayer(reason = "Killed by trap!") {
  deaths++;
  deathDisplay.textContent = deaths;
  addParticles(player.x + player.width / 2, player.y + player.height / 2, '#ff4757', 20);
  resetLevel();
}

function updatePhysics() {
  const lvl = getCurrentLevelData();

  // Control Logic (Normal vs Inverted)
  let moveDir = 0;
  if (keys.left) moveDir -= 1;
  if (keys.right) moveDir += 1;
  if (controlsInverted) moveDir = -moveDir;

  player.vx = moveDir * player.speed;

  // Jump
  if (keys.up && player.isGrounded) {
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

  // Boundaries & Death Floor
  if (player.y > canvas.height + 50) {
    killPlayer("Fell into the void!");
  }

  // Check Invert Zone
  controlsInverted = false;
  if (lvl.invertZones) {
    lvl.invertZones.forEach(z => {
      if (player.x + player.width > z.x && player.x < z.x + z.w &&
          player.y + player.height > z.y && player.y < z.y + z.h) {
        controlsInverted = true;
      }
    });
  }
  if (controlsInverted) {
    statusDisplay.textContent = "INVERTED CONTROLS!";
    statusDisplay.className = "status-inverted";
  } else {
    statusDisplay.textContent = "NORMAL";
    statusDisplay.className = "status-normal";
  }

  // Check Spikes
  if (lvl.spikes) {
    lvl.spikes.forEach(s => {
      // Trigger hidden spikes when close
      if (s.hidden && !s.active) {
        if (Math.abs(player.x - s.triggerX) < 40) {
          s.active = true;
          addParticles(s.x + s.w / 2, s.y, '#ffa502', 8);
        }
      }

      if (s.active) {
        if (player.x + player.width > s.x && player.x < s.x + s.w &&
            player.y + player.height > s.y && player.y < s.y + s.h) {
          killPlayer();
        }
      }
    });
  }

  // Check Fake Exit Troll
  if (lvl.fakeExit) {
    const f = lvl.fakeExit;
    if (player.x + player.width > f.x && player.x < f.x + f.w &&
        player.y + player.height > f.y && player.y < f.y + f.h) {
      if (!f.triggered) {
        f.triggered = true;
        // Troll: Spawn hidden spikes right under player & unlock real exit
        lvl.spikes.push({ x: player.x - 10, y: player.y, w: 40, h: 20, active: true });
        lvl.realExit.unlocked = true;
        killPlayer("IT'S A TRAP!");
      }
    }
  }

  // Check Real Exit
  if (lvl.realExit && lvl.realExit.unlocked) {
    const r = lvl.realExit;
    if (player.x + player.width > r.x && player.x < r.x + r.w &&
        player.y + player.height > r.y && player.y < r.y + r.h) {
      if (currentLevel < levels.length - 1) {
        currentLevel++;
        levelDisplay.textContent = currentLevel + 1;
        resetLevel();
      } else {
        gameWon = true;
      }
    }
  }

  // Update Particles
  particles.forEach((p, idx) => {
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    if (p.life <= 0) particles.splice(idx, 1);
  });
}

function checkHorizontalCollisions(lvl) {
  const allPlatforms = [...lvl.platforms];
  if (lvl.vanishing) {
    lvl.vanishing.forEach(v => { if (!v.vanished) allPlatforms.push(v); });
  }

  allPlatforms.forEach(p => {
    if (player.x < p.x + p.w && player.x + player.width > p.x &&
        player.y < p.y + p.h && player.y + player.height > p.y) {
      if (player.vx > 0) player.x = p.x - player.width;
      else if (player.vx < 0) player.x = p.x + p.w;
    }
  });
}

function checkVerticalCollisions(lvl) {
  const allPlatforms = [...lvl.platforms];
  if (lvl.vanishing) {
    lvl.vanishing.forEach(v => {
      if (!v.vanished) {
        allPlatforms.push(v);
        // Step on vanishing platform triggers timer
        if (player.x + player.width > v.x && player.x < v.x + v.w &&
            Math.abs((player.y + player.height) - v.y) < 5) {
          if (v.timer === -1) v.timer = 25; // Vanish after ~25 frames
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
  }

  allPlatforms.forEach(p => {
    if (player.x < p.x + p.w && player.x + player.width > p.x &&
        player.y < p.y + p.h && player.y + player.height > p.y) {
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
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const lvl = getCurrentLevelData();

  // Render Invert Zone Overlay
  if (lvl.invertZones) {
    lvl.invertZones.forEach(z => {
      ctx.fillStyle = 'rgba(255, 165, 2, 0.12)';
      ctx.fillRect(z.x, z.y, z.w, z.h);
      ctx.strokeStyle = 'rgba(255, 165, 2, 0.4)';
      ctx.strokeRect(z.x, z.y, z.w, z.h);
    });
  }

  // Render Platforms
  ctx.fillStyle = '#2f3542';
  lvl.platforms.forEach(p => {
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#70a1ff';
    ctx.fillRect(p.x, p.y, p.w, 4); // Top highlight
    ctx.fillStyle = '#2f3542';
  });

  // Render Vanishing Platforms
  if (lvl.vanishing) {
    lvl.vanishing.forEach(v => {
      if (!v.vanished) {
        ctx.fillStyle = v.timer > 0 ? '#ff6b81' : '#747d8c';
        ctx.fillRect(v.x, v.y, v.w, v.h);
      }
    });
  }

  // Render Spikes
  if (lvl.spikes) {
    lvl.spikes.forEach(s => {
      if (s.active) {
        ctx.fillStyle = '#ff4757';
        const spikeWidth = 10;
        const count = Math.floor(s.w / spikeWidth);
        for (let i = 0; i < count; i++) {
          ctx.beginPath();
          ctx.moveTo(s.x + i * spikeWidth, s.y + s.h);
          ctx.lineTo(s.x + i * spikeWidth + spikeWidth / 2, s.y);
          ctx.lineTo(s.x + (i + 1) * spikeWidth, s.y + s.h);
          ctx.closePath();
          ctx.fill();
        }
      }
    });
  }

  // Render Fake Exit
  if (lvl.fakeExit) {
    const f = lvl.fakeExit;
    ctx.fillStyle = '#2ed573';
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px "Press Start 2P"';
    ctx.fillText("EXIT?", f.x - 10, f.y - 10);
  }

  // Render Real Exit
  if (lvl.realExit && lvl.realExit.unlocked) {
    const r = lvl.realExit;
    ctx.fillStyle = '#ffa502';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px "Press Start 2P"';
    ctx.fillText("REAL EXIT", r.x - 20, r.y - 10);
  }

  // Render Player
  ctx.fillStyle = player.color;
  ctx.fillRect(player.x, player.y, player.width, player.height);

  // Player Eyes
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(player.x + 4, player.y + 6, 5, 5);
  ctx.fillRect(player.x + 14, player.y + 6, 5, 5);

  // Render Particles
  particles.forEach(p => {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  });

  // Victory Overlay
  if (gameWon) {
    ctx.fillStyle = 'rgba(15, 18, 29, 0.85)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#2ed573';
    ctx.font = '24px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.fillText("VICTORY!", canvas.width / 2, 200);
    ctx.font = '14px "Press Start 2P"';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`Total Deaths: ${deaths}`, canvas.width / 2, 250);
  }
}

function gameLoop() {
  if (!gameWon) {
    updatePhysics();
  }
  render();
  requestAnimationFrame(gameLoop);
}

// Start Game
resetLevel();
gameLoop();
