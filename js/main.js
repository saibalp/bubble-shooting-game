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
  gameState = STATE.PLAYING;
}

function spawnParticles(x, y, color) {
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI * 2 / 6) * i + Math.random() * 0.5;
    particles.push({
      x, y,
      vx: Math.cos(angle) * (2 + Math.random() * 2),
      vy: Math.sin(angle) * (2 + Math.random() * 2),
      radius: 3 + Math.random() * 3,
      color: color.fill,
      life: 1.0,
    });
  }
}

function handleShotLanded() {
  const shot = shooter.shotBubble;
  const gridCoords = grid.getGridCoords(shot.x, shot.y);
  const placed = grid.placeBubble(gridCoords.row, gridCoords.col, shot.colorIndex);

  // Check matches
  const matches = grid.findMatches(gridCoords.row, gridCoords.col);

  if (matches.length >= MIN_MATCH) {
    // Pop matched bubbles
    for (const m of matches) {
      spawnParticles(m.bubble.x, m.bubble.y, m.bubble.color);
      grid.removeBubble(m.row, m.col);
    }
    score += matches.length * 10 * (combo + 1);
    combo++;

    // Find and drop floating bubbles
    const floating = grid.findFloatingBubbles();
    for (const f of floating) {
      spawnParticles(f.bubble.x, f.bubble.y, f.bubble.color);
      grid.removeBubble(f.row, f.col);
      score += 20 * (combo + 1);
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
  // Shift all existing bubbles down one row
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

  // Place new row at top (row 0)
  const activeColors = getActiveColors();
  const colors = activeColors.length > 0 ? activeColors : [0, 1, 2, 3, 4, 5];
  const maxColNew = 15; // row 0 is even
  for (let col = 0; col < maxColNew; col++) {
    const colorIndex = colors[Math.floor(Math.random() * colors.length)];
    grid.placeBubble(0, col, colorIndex);
  }

  checkGameOver();
}

function update(dt, timestamp) {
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

    // Check ceiling collision
    if (collidesWithCeiling(shooter.shotBubble.y)) {
      handleShotLanded();
      return;
    }

    // Check collision with grid bubbles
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

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.15; // gravity
    p.life -= 0.03;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

function draw() {
  renderer.clear();

  if (gameState === STATE.MENU) {
    renderer.drawMenu();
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

  // Draw particles
  for (const p of particles) {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * p.life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (gameState === STATE.GAME_OVER) {
    renderer.drawGameOver(score);
  }

  if (gameState === STATE.PAUSED) {
    renderer.drawPaused();
  }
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
