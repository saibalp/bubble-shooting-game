import {
  CANVAS_WIDTH, CANVAS_HEIGHT, STATE, SHOOTER_Y,
  BUBBLE_RADIUS, DANGER_Y, ROW_HEIGHT, ADVANCE_INTERVAL, MIN_MATCH
} from './constants.js';
import { Grid } from './grid.js';
import { Shooter } from './shooter.js';
import { Renderer } from './renderer.js';
import { findCollision, collidesWithCeiling } from './collision.js';
import { randomColorIndex } from './bubble.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const renderer = new Renderer(ctx);

let gameState = STATE.MENU;
let grid = null;
let shooter = null;
let score = 0;
let combo = 0;
let lastAdvanceTime = 0;
let mouseX = CANVAS_WIDTH / 2;
let mouseY = CANVAS_HEIGHT / 2;

// Particles for pop effects
let particles = [];
// Animated falling bubbles (visual only)
let fallingBubbles = [];

function getActiveColors() {
  const colorSet = new Set();
  if (!grid) return [];
  const bubbles = grid.getAllBubbles();
  for (const b of bubbles) {
    colorSet.add(b.colorIndex);
  }
  return Array.from(colorSet);
}

function startGame() {
  grid = new Grid();
  grid.generateInitialRows(5);
  shooter = new Shooter();
  shooter.init(getActiveColors());
  score = 0;
  combo = 0;
  lastAdvanceTime = performance.now();
  particles = [];
  fallingBubbles = [];
  gameState = STATE.PLAYING;
}

function spawnParticles(x, y, color) {
  // More particles with varied sizes for juicier feel
  const count = 8 + Math.floor(Math.random() * 4);
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 / count) * i + Math.random() * 0.5;
    const speed = 1.5 + Math.random() * 3.5;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1, // slight upward bias
      radius: 2 + Math.random() * 4,
      color: Math.random() > 0.3 ? color.fill : color.light,
      life: 0.8 + Math.random() * 0.4,
    });
  }
  // Spawn a ring burst
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 / 12) * i;
    particles.push({
      x, y,
      vx: Math.cos(angle) * 5,
      vy: Math.sin(angle) * 5,
      radius: 1.5,
      color: 'rgba(255,255,255,0.8)',
      life: 0.3,
    });
  }
}

function spawnFallingBubble(bubble) {
  fallingBubbles.push({
    x: bubble.x,
    y: bubble.y,
    vx: (Math.random() - 0.5) * 3,
    vy: -2 + Math.random() * -2,
    radius: BUBBLE_RADIUS,
    color: bubble.color,
    alpha: 1,
    rotation: 0,
    rotSpeed: (Math.random() - 0.5) * 0.2,
  });
}

function handleShotLanded() {
  const shot = shooter.shotBubble;
  const gridCoords = grid.getGridCoords(shot.x, shot.y);
  const placed = grid.placeBubble(gridCoords.row, gridCoords.col, shot.colorIndex);

  // Check matches
  const matches = grid.findMatches(gridCoords.row, gridCoords.col);

  if (matches.length >= MIN_MATCH) {
    // Pop matched bubbles with staggered effect
    for (const m of matches) {
      spawnParticles(m.bubble.x, m.bubble.y, m.bubble.color);
      grid.removeBubble(m.row, m.col);
    }

    const points = matches.length * 10 * (combo + 1);
    score += points;
    combo++;

    // Screen shake proportional to match size
    renderer.triggerShake(Math.min(matches.length * 2, 10));

    // Floating score text
    const avgX = matches.reduce((sum, m) => sum + m.bubble.x, 0) / matches.length;
    const avgY = matches.reduce((sum, m) => sum + m.bubble.y, 0) / matches.length;
    renderer.addFloatingText(avgX, avgY, `+${points}`, '#ffd700');

    if (combo > 1) {
      renderer.addFloatingText(avgX, avgY - 20, `x${combo} COMBO!`, '#ff7eb3');
    }

    // Find and drop floating bubbles with fall animation
    const floating = grid.findFloatingBubbles();
    for (const f of floating) {
      spawnFallingBubble(f.bubble);
      spawnParticles(f.bubble.x, f.bubble.y, f.bubble.color);
      grid.removeBubble(f.row, f.col);
      score += 20 * (combo + 1);
    }

    if (floating.length > 0) {
      renderer.triggerShake(Math.min(floating.length * 3, 12));
      renderer.addFloatingText(
        CANVAS_WIDTH / 2, DANGER_Y - 20,
        `+${floating.length * 20 * (combo + 1)} DROP BONUS`,
        '#7ee8fa'
      );
    }
  } else {
    combo = 0;
  }

  // Advance queue
  shooter.advanceQueue(getActiveColors());

  // Check game over
  checkGameOver();
}

function checkGameOver() {
  const lowestRow = grid.getLowestOccupiedRow();
  if (lowestRow < 0) return;
  const lowestY = lowestRow * ROW_HEIGHT + BUBBLE_RADIUS;
  if (lowestY >= DANGER_Y) {
    gameState = STATE.GAME_OVER;
  }
}

function advanceRows() {
  for (let row = grid.cells.length - 1; row >= 0; row--) {
    grid.ensureRow(row + 1);
    for (let col = 0; col < grid.cells[row].length; col++) {
      const bubble = grid.cells[row][col];
      if (bubble) {
        grid.cells[row][col] = null;
        const newRow = row + 1;
        const maxCol = (newRow % 2 === 1) ? 14 : 15;
        if (col < maxCol) {
          const pos = grid.getPixelPos(newRow, col);
          bubble.x = pos.x;
          bubble.y = pos.y;
          bubble.row = newRow;
          bubble.col = col;
          grid.ensureRow(newRow);
          grid.cells[newRow][col] = bubble;
        }
      }
    }
  }

  const activeColors = getActiveColors();
  const colors = activeColors.length > 0 ? activeColors : [0, 1, 2, 3, 4, 5];
  const maxColNew = 15;
  for (let col = 0; col < maxColNew; col++) {
    const colorIndex = colors[Math.floor(Math.random() * colors.length)];
    grid.placeBubble(0, col, colorIndex);
  }

  checkGameOver();
}

function update(dt, timestamp) {
  // Always update renderer (for screen shake, floating texts, menu animations)
  renderer.update(dt);

  if (gameState !== STATE.PLAYING) return;

  // Advance rows on timer
  if (timestamp - lastAdvanceTime >= ADVANCE_INTERVAL) {
    advanceRows();
    lastAdvanceTime = timestamp;
  }

  // Update shooter aim
  shooter.aim(mouseX, mouseY);

  // Update shot in flight
  if (shooter.shotBubble) {
    shooter.updateShot();

    if (collidesWithCeiling(shooter.shotBubble.y)) {
      handleShotLanded();
      return;
    }

    const hit = findCollision(
      shooter.shotBubble.x,
      shooter.shotBubble.y,
      grid.getAllBubbles()
    );
    if (hit) {
      handleShotLanded();
      return;
    }
  }

  // Update particles with smooth easing
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.12;
    p.vx *= 0.98; // air resistance
    p.life -= 0.025;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }

  // Update falling bubbles
  for (let i = fallingBubbles.length - 1; i >= 0; i--) {
    const fb = fallingBubbles[i];
    fb.x += fb.vx;
    fb.y += fb.vy;
    fb.vy += 0.35; // gravity
    fb.alpha -= 0.015;
    fb.rotation += fb.rotSpeed;
    if (fb.alpha <= 0 || fb.y > CANVAS_HEIGHT + 50) {
      fallingBubbles.splice(i, 1);
    }
  }
}

function draw() {
  renderer.clear();

  if (gameState === STATE.MENU) {
    renderer.drawMenu();
    renderer.endFrame();
    return;
  }

  if (grid) {
    renderer.drawWalls();
    renderer.drawDangerLine();
    renderer.drawGridBubbles(grid);
  }

  if (shooter) {
    renderer.drawShooter(shooter);
    renderer.drawUpcoming(shooter);
  }

  renderer.drawScore(score, combo);

  // Draw falling bubbles
  for (const fb of fallingBubbles) {
    ctx.save();
    ctx.globalAlpha = fb.alpha;
    ctx.translate(fb.x, fb.y);
    ctx.rotate(fb.rotation);

    const gradient = ctx.createRadialGradient(
      -fb.radius * 0.3, -fb.radius * 0.3, fb.radius * 0.1,
      0, 0, fb.radius
    );
    gradient.addColorStop(0, fb.color.light);
    gradient.addColorStop(1, fb.color.fill);
    ctx.beginPath();
    ctx.arc(0, 0, fb.radius * fb.alpha, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.restore();
  }

  // Draw particles with glow
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.min(p.life, 1);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.5, p.radius * p.life), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (gameState === STATE.GAME_OVER) {
    renderer.drawGameOver(score);
  }

  if (gameState === STATE.PAUSED) {
    renderer.drawPaused();
  }

  renderer.endFrame();
}

let lastTime = 0;
function gameLoop(timestamp) {
  const dt = timestamp - lastTime;
  lastTime = timestamp;
  update(dt, timestamp);
  draw();
  requestAnimationFrame(gameLoop);
}

// Event listeners
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = e.clientX - rect.left;
  mouseY = e.clientY - rect.top;
});

canvas.addEventListener('click', (e) => {
  if (gameState === STATE.MENU) {
    startGame();
    return;
  }
  if (gameState === STATE.GAME_OVER) {
    startGame();
    return;
  }
  if (gameState === STATE.PLAYING && shooter) {
    shooter.shoot();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (gameState === STATE.PLAYING) {
      gameState = STATE.PAUSED;
    } else if (gameState === STATE.PAUSED) {
      gameState = STATE.PLAYING;
    }
  }
});

canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const touch = e.touches[0];
  mouseX = touch.clientX - rect.left;
  mouseY = touch.clientY - rect.top;
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  if (gameState === STATE.MENU || gameState === STATE.GAME_OVER) {
    startGame();
    return;
  }
  if (gameState === STATE.PLAYING && shooter) {
    shooter.shoot();
  }
}, { passive: false });

requestAnimationFrame(gameLoop);
