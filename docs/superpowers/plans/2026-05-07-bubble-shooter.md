# Bubble Shooter Game Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a browser-based bubble shooter game where the player shoots colored bubbles to match 2+ adjacent same-color bubbles, with advancing rows and wall reflections.

**Architecture:** Single-page HTML5 Canvas game with vanilla JavaScript modules. Game loop via requestAnimationFrame. Offset grid for bubble placement with flood-fill match detection and BFS connectivity checks.

**Tech Stack:** HTML5 Canvas, vanilla JavaScript (ES6 modules), CSS3

---

## File Structure

```
index.html              — Canvas element, module script entry point
css/style.css           — Page layout, dark background, centering
js/main.js              — Game loop, state machine, initialization
js/bubble.js            — Bubble class (color, position, grid coords, drawing)
js/grid.js              — Grid management, snapping, adjacency, match/connectivity
js/shooter.js           — Aim line, firing, upcoming queue
js/collision.js         — Circle-circle, circle-wall, ceiling collision
js/renderer.js          — All canvas drawing (background, grid, shooter, UI, effects)
js/constants.js         — Shared constants (canvas size, bubble radius, colors, timing)
```

---

### Task 1: Project Skeleton & Constants

**Files:**
- Create: `index.html`
- Create: `css/style.css`
- Create: `js/constants.js`
- Create: `js/main.js`

- [ ] **Step 1: Create `index.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bubble Shooter</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <canvas id="gameCanvas" width="480" height="720"></canvas>
  <script type="module" src="js/main.js"></script>
</body>
</html>
```

- [ ] **Step 2: Create `css/style.css`**

```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  background: #0a0a1a;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  overflow: hidden;
}

canvas {
  border: 2px solid #2a2a4a;
  border-radius: 8px;
  cursor: crosshair;
}
```

- [ ] **Step 3: Create `js/constants.js`**

```js
export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 720;
export const BUBBLE_RADIUS = 16;
export const BUBBLE_DIAMETER = BUBBLE_RADIUS * 2;
export const COLS = Math.floor(CANVAS_WIDTH / BUBBLE_DIAMETER); // 15
export const ROW_HEIGHT = BUBBLE_DIAMETER * 0.866; // sqrt(3)/2 for hex packing
export const SHOOTER_Y = CANVAS_HEIGHT - 60;
export const DANGER_Y = CANVAS_HEIGHT * 0.8;
export const BALL_SPEED = 12;
export const ADVANCE_INTERVAL = 15000; // 15 seconds in ms
export const MIN_MATCH = 2;

export const COLORS = [
  { name: 'red',    fill: '#e0245e', light: '#ff7eb3' },
  { name: 'blue',   fill: '#2196f3', light: '#7ee8fa' },
  { name: 'green',  fill: '#4caf50', light: '#a8ff78' },
  { name: 'yellow', fill: '#ff9800', light: '#ffd700' },
  { name: 'orange', fill: '#ff5722', light: '#ff8a65' },
  { name: 'purple', fill: '#7c4dff', light: '#c9b1ff' },
];

export const STATE = {
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'gameOver',
};
```

- [ ] **Step 4: Create `js/main.js` with minimal game loop**

```js
import { CANVAS_WIDTH, CANVAS_HEIGHT, STATE } from './constants.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let gameState = STATE.MENU;

function update(dt) {
  // placeholder
}

function draw() {
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  if (gameState === STATE.MENU) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Bubble Shooter', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);
    ctx.font = '20px Arial';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText('Click to Play', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
  }
}

let lastTime = 0;
function gameLoop(timestamp) {
  const dt = timestamp - lastTime;
  lastTime = timestamp;
  update(dt);
  draw();
  requestAnimationFrame(gameLoop);
}

canvas.addEventListener('click', () => {
  if (gameState === STATE.MENU) {
    gameState = STATE.PLAYING;
  }
});

requestAnimationFrame(gameLoop);
```

- [ ] **Step 5: Open in browser and verify**

Open `index.html` in a browser. You should see:
- Dark background with centered canvas
- "Bubble Shooter" title and "Click to Play" text
- Clicking transitions to playing state (blank dark canvas)

- [ ] **Step 6: Commit**

```bash
git add index.html css/style.css js/constants.js js/main.js
git commit -m "feat: project skeleton with canvas, constants, and game loop"
```

---

### Task 2: Bubble Class

**Files:**
- Create: `js/bubble.js`

- [ ] **Step 1: Create `js/bubble.js`**

```js
import { BUBBLE_RADIUS, COLORS } from './constants.js';

export class Bubble {
  constructor(x, y, colorIndex) {
    this.x = x;
    this.y = y;
    this.colorIndex = colorIndex;
    this.color = COLORS[colorIndex];
    this.radius = BUBBLE_RADIUS;
    this.row = -1;
    this.col = -1;
    // Animation state
    this.scale = 1;
    this.alpha = 1;
    this.popping = false;
    this.falling = false;
    this.vy = 0; // vertical velocity for falling
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);
    ctx.scale(this.scale, this.scale);

    // Main bubble body
    const gradient = ctx.createRadialGradient(
      -this.radius * 0.3, -this.radius * 0.3, this.radius * 0.1,
      0, 0, this.radius
    );
    gradient.addColorStop(0, this.color.light);
    gradient.addColorStop(1, this.color.fill);

    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    // Glossy highlight
    ctx.beginPath();
    ctx.arc(-this.radius * 0.25, -this.radius * 0.25, this.radius * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.fill();

    ctx.restore();
  }
}

export function randomColorIndex(maxColors) {
  return Math.floor(Math.random() * maxColors);
}
```

- [ ] **Step 2: Test bubble rendering**

Add a temporary test in `js/main.js` inside the `draw()` function, inside the `STATE.PLAYING` branch:

```js
import { Bubble } from './bubble.js';

// Temporary test — add after the fillRect call, inside draw():
if (gameState === STATE.PLAYING) {
  const testBubble = new Bubble(240, 360, 0);
  testBubble.draw(ctx);
}
```

Open in browser, click to play. You should see a glossy red bubble in the center.

- [ ] **Step 3: Remove test code, commit**

Remove the temporary test rendering from `main.js` (keep the import for later).

```bash
git add js/bubble.js js/main.js
git commit -m "feat: bubble class with glossy gradient rendering"
```

---

### Task 3: Grid System — Core Structure

**Files:**
- Create: `js/grid.js`

- [ ] **Step 1: Create `js/grid.js` with grid positioning**

```js
import { BUBBLE_RADIUS, BUBBLE_DIAMETER, ROW_HEIGHT, COLS, COLORS } from './constants.js';
import { Bubble, randomColorIndex } from './bubble.js';

export class Grid {
  constructor() {
    // 2D array: grid[row][col] = Bubble | null
    this.cells = [];
    this.numColors = COLORS.length;
  }

  // Convert grid coords to pixel position
  getPixelPos(row, col) {
    const offset = (row % 2 === 1) ? BUBBLE_RADIUS : 0;
    const x = col * BUBBLE_DIAMETER + BUBBLE_RADIUS + offset;
    const y = row * ROW_HEIGHT + BUBBLE_RADIUS;
    return { x, y };
  }

  // Convert pixel position to nearest grid coords
  getGridCoords(px, py) {
    let row = Math.round((py - BUBBLE_RADIUS) / ROW_HEIGHT);
    if (row < 0) row = 0;
    const offset = (row % 2 === 1) ? BUBBLE_RADIUS : 0;
    let col = Math.round((px - BUBBLE_RADIUS - offset) / BUBBLE_DIAMETER);
    const maxCol = (row % 2 === 1) ? COLS - 2 : COLS - 1;
    col = Math.max(0, Math.min(col, maxCol));
    return { row, col };
  }

  // Ensure grid has enough rows
  ensureRow(row) {
    while (this.cells.length <= row) {
      const maxCol = (this.cells.length % 2 === 1) ? COLS - 1 : COLS;
      this.cells.push(new Array(maxCol).fill(null));
    }
  }

  // Place a bubble at grid coords
  placeBubble(row, col, colorIndex) {
    this.ensureRow(row);
    const pos = this.getPixelPos(row, col);
    const bubble = new Bubble(pos.x, pos.y, colorIndex);
    bubble.row = row;
    bubble.col = col;
    this.cells[row][col] = bubble;
    return bubble;
  }

  // Get bubble at grid coords
  getBubble(row, col) {
    if (row < 0 || row >= this.cells.length) return null;
    if (col < 0 || col >= this.cells[row].length) return null;
    return this.cells[row][col];
  }

  // Remove bubble from grid
  removeBubble(row, col) {
    if (this.getBubble(row, col)) {
      this.cells[row][col] = null;
    }
  }

  // Generate initial rows of bubbles
  generateInitialRows(numRows) {
    for (let row = 0; row < numRows; row++) {
      const maxCol = (row % 2 === 1) ? COLS - 1 : COLS;
      this.ensureRow(row);
      for (let col = 0; col < maxCol; col++) {
        this.placeBubble(row, col, randomColorIndex(this.numColors));
      }
    }
  }

  // Get all bubbles in the grid
  getAllBubbles() {
    const bubbles = [];
    for (let row = 0; row < this.cells.length; row++) {
      for (let col = 0; col < this.cells[row].length; col++) {
        if (this.cells[row][col]) {
          bubbles.push(this.cells[row][col]);
        }
      }
    }
    return bubbles;
  }

  // Get the lowest row that has any bubble
  getLowestOccupiedRow() {
    for (let row = this.cells.length - 1; row >= 0; row--) {
      for (let col = 0; col < this.cells[row].length; col++) {
        if (this.cells[row][col]) return row;
      }
    }
    return -1;
  }
}
```

- [ ] **Step 2: Verify grid renders**

Update `js/main.js` to create a grid and draw it:

```js
import { CANVAS_WIDTH, CANVAS_HEIGHT, STATE } from './constants.js';
import { Grid } from './grid.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let gameState = STATE.MENU;
let grid = null;

function startGame() {
  grid = new Grid();
  grid.generateInitialRows(5);
  gameState = STATE.PLAYING;
}

function update(dt) {
  // placeholder
}

function draw() {
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  if (gameState === STATE.MENU) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Bubble Shooter', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);
    ctx.font = '20px Arial';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText('Click to Play', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
  }

  if (gameState === STATE.PLAYING && grid) {
    const bubbles = grid.getAllBubbles();
    for (const bubble of bubbles) {
      bubble.draw(ctx);
    }
  }
}

let lastTime = 0;
function gameLoop(timestamp) {
  const dt = timestamp - lastTime;
  lastTime = timestamp;
  update(dt);
  draw();
  requestAnimationFrame(gameLoop);
}

canvas.addEventListener('click', () => {
  if (gameState === STATE.MENU) {
    startGame();
  }
});

requestAnimationFrame(gameLoop);
```

Open in browser, click to play. You should see 5 rows of colorful glossy bubbles in a staggered hex pattern.

- [ ] **Step 3: Commit**

```bash
git add js/grid.js js/main.js
git commit -m "feat: grid system with hex layout and initial row generation"
```

---

### Task 4: Grid — Adjacency, Match Detection & Connectivity

**Files:**
- Modify: `js/grid.js`

- [ ] **Step 1: Add adjacency helpers to `Grid` class in `js/grid.js`**

Add these methods to the `Grid` class:

```js
  // Get 6 neighbor coords for a given cell
  getNeighbors(row, col) {
    const isOddRow = row % 2 === 1;
    // Even row neighbors:  top-left(-1,-1), top-right(-1,0), left(0,-1), right(0,1), bot-left(1,-1), bot-right(1,0)
    // Odd row neighbors:   top-left(-1,0), top-right(-1,1), left(0,-1), right(0,1), bot-left(1,0), bot-right(1,1)
    const offsets = isOddRow
      ? [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]]
      : [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]];

    return offsets
      .map(([dr, dc]) => ({ row: row + dr, col: col + dc }))
      .filter(({ row: r, col: c }) => {
        if (r < 0 || r >= this.cells.length) return false;
        if (c < 0 || c >= this.cells[r].length) return false;
        return true;
      });
  }

  // Flood-fill to find all connected same-color bubbles from (row, col)
  findMatches(row, col) {
    const bubble = this.getBubble(row, col);
    if (!bubble) return [];

    const colorIndex = bubble.colorIndex;
    const visited = new Set();
    const matched = [];
    const queue = [{ row, col }];

    while (queue.length > 0) {
      const { row: r, col: c } = queue.shift();
      const key = `${r},${c}`;
      if (visited.has(key)) continue;
      visited.add(key);

      const b = this.getBubble(r, c);
      if (!b || b.colorIndex !== colorIndex) continue;

      matched.push({ row: r, col: c, bubble: b });

      const neighbors = this.getNeighbors(r, c);
      for (const n of neighbors) {
        const nKey = `${n.row},${n.col}`;
        if (!visited.has(nKey)) {
          queue.push(n);
        }
      }
    }

    return matched;
  }

  // BFS from top row to find all connected bubbles
  // Returns array of bubbles NOT connected to ceiling (floating)
  findFloatingBubbles() {
    const connected = new Set();
    const queue = [];

    // Start from all bubbles in row 0
    if (this.cells.length === 0) return [];
    for (let col = 0; col < this.cells[0].length; col++) {
      if (this.cells[0][col]) {
        queue.push({ row: 0, col });
        connected.add(`0,${col}`);
      }
    }

    while (queue.length > 0) {
      const { row, col } = queue.shift();
      const neighbors = this.getNeighbors(row, col);
      for (const n of neighbors) {
        const key = `${n.row},${n.col}`;
        if (!connected.has(key) && this.getBubble(n.row, n.col)) {
          connected.add(key);
          queue.push(n);
        }
      }
    }

    // Collect all bubbles not in connected set
    const floating = [];
    for (let row = 0; row < this.cells.length; row++) {
      for (let col = 0; col < this.cells[row].length; col++) {
        const key = `${row},${col}`;
        if (this.cells[row][col] && !connected.has(key)) {
          floating.push({ row, col, bubble: this.cells[row][col] });
        }
      }
    }
    return floating;
  }
```

- [ ] **Step 2: Test adjacency in browser console**

Open browser console, temporarily expose grid on window in `main.js`:

```js
// Add after startGame():
window._grid = grid;
```

In console, run:
```js
window._grid.getNeighbors(0, 3) // Should return 6 or fewer valid neighbors
window._grid.findMatches(0, 0)  // Should return at least 1 (the bubble itself)
```

Verify neighbors make sense for even and odd rows.

- [ ] **Step 3: Remove debug code, commit**

Remove `window._grid = grid;` from `main.js`.

```bash
git add js/grid.js js/main.js
git commit -m "feat: adjacency, match detection, and floating bubble detection"
```

---

### Task 5: Collision Detection

**Files:**
- Create: `js/collision.js`

- [ ] **Step 1: Create `js/collision.js`**

```js
import { BUBBLE_RADIUS, CANVAS_WIDTH } from './constants.js';

// Check if a moving bubble collides with a grid bubble
export function collidesWithBubble(movingX, movingY, gridBubble) {
  const dx = movingX - gridBubble.x;
  const dy = movingY - gridBubble.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist < BUBBLE_RADIUS * 2;
}

// Check if a moving bubble hits the left or right wall
// Returns 'left', 'right', or null
export function collidesWithWall(x) {
  if (x - BUBBLE_RADIUS <= 0) return 'left';
  if (x + BUBBLE_RADIUS >= CANVAS_WIDTH) return 'right';
  return null;
}

// Check if a moving bubble hits the ceiling
export function collidesWithCeiling(y) {
  return y - BUBBLE_RADIUS <= 0;
}

// Check if moving bubble collides with any bubble in the grid
// Returns the first grid bubble it collides with, or null
export function findCollision(movingX, movingY, allBubbles) {
  for (const bubble of allBubbles) {
    if (collidesWithBubble(movingX, movingY, bubble)) {
      return bubble;
    }
  }
  return null;
}
```

- [ ] **Step 2: Commit**

```bash
git add js/collision.js
git commit -m "feat: collision detection for bubbles, walls, and ceiling"
```

---

### Task 6: Shooter — Aim Line, Firing & Upcoming Queue

**Files:**
- Create: `js/shooter.js`

- [ ] **Step 1: Create `js/shooter.js`**

```js
import {
  CANVAS_WIDTH, CANVAS_HEIGHT, SHOOTER_Y, BUBBLE_RADIUS,
  BALL_SPEED, COLORS
} from './constants.js';
import { Bubble, randomColorIndex } from './bubble.js';

export class Shooter {
  constructor() {
    this.x = CANVAS_WIDTH / 2;
    this.y = SHOOTER_Y;
    this.angle = -Math.PI / 2; // straight up
    this.currentBubble = null;
    this.upcomingQueue = [];
    this.shotBubble = null; // bubble currently in flight
    this.shotVx = 0;
    this.shotVy = 0;
    this.numColors = COLORS.length;
  }

  // Initialize with a current bubble and 3 upcoming
  init(activeColorIndices) {
    const colors = activeColorIndices.length > 0 ? activeColorIndices : [0, 1, 2, 3, 4, 5];
    this.currentBubble = this._makeBubble(this._pickColor(colors));
    this.upcomingQueue = [];
    for (let i = 0; i < 3; i++) {
      this.upcomingQueue.push(this._pickColor(colors));
    }
    this.shotBubble = null;
  }

  _pickColor(activeColors) {
    return activeColors[Math.floor(Math.random() * activeColors.length)];
  }

  _makeBubble(colorIndex) {
    return new Bubble(this.x, this.y, colorIndex);
  }

  // Update aim angle based on mouse position
  aim(mouseX, mouseY) {
    const dx = mouseX - this.x;
    const dy = mouseY - this.y;
    this.angle = Math.atan2(dy, dx);
    // Clamp angle to between ~170 deg and ~10 deg (shooting upward only)
    const minAngle = -Math.PI + 0.17; // ~170 deg from right (nearly left)
    const maxAngle = -0.17;           // ~10 deg from right (nearly right)
    if (this.angle > maxAngle || this.angle < minAngle) {
      // Allow angles in the upper semicircle only
      if (this.angle >= 0) {
        this.angle = this.angle < Math.PI / 2 ? maxAngle : minAngle;
      }
    }
  }

  // Fire the current bubble
  shoot() {
    if (this.shotBubble || !this.currentBubble) return false;

    this.shotBubble = this.currentBubble;
    this.shotVx = Math.cos(this.angle) * BALL_SPEED;
    this.shotVy = Math.sin(this.angle) * BALL_SPEED;

    return true;
  }

  // Advance queue: next upcoming becomes current
  advanceQueue(activeColorIndices) {
    const colors = activeColorIndices.length > 0 ? activeColorIndices : [0, 1, 2, 3, 4, 5];
    const nextColorIndex = this.upcomingQueue.shift();
    this.currentBubble = this._makeBubble(nextColorIndex);
    this.upcomingQueue.push(this._pickColor(colors));
    this.shotBubble = null;
  }

  // Update shot bubble position
  updateShot() {
    if (!this.shotBubble) return;
    this.shotBubble.x += this.shotVx;
    this.shotBubble.y += this.shotVy;

    // Wall reflection
    if (this.shotBubble.x - BUBBLE_RADIUS <= 0) {
      this.shotBubble.x = BUBBLE_RADIUS;
      this.shotVx = Math.abs(this.shotVx);
    } else if (this.shotBubble.x + BUBBLE_RADIUS >= CANVAS_WIDTH) {
      this.shotBubble.x = CANVAS_WIDTH - BUBBLE_RADIUS;
      this.shotVx = -Math.abs(this.shotVx);
    }
  }

  // Compute aim line points (with one wall reflection)
  getAimLine() {
    const points = [{ x: this.x, y: this.y }];
    const dx = Math.cos(this.angle);
    const dy = Math.sin(this.angle);

    // Trace until we hit ceiling or wall
    let cx = this.x;
    let cy = this.y;
    const step = 5;
    let reflected = false;

    for (let i = 0; i < 200; i++) {
      cx += dx * step * (reflected ? -1 : 1) * (reflected ? 1 : 1);
      cy += dy * step;

      // Actually let's do it properly with wall bounce
      // Reset and trace with velocity
      break;
    }

    // Simpler approach: simulate the path
    let vx = dx * step;
    let vy = dy * step;
    cx = this.x;
    cy = this.y;
    let bounced = false;

    for (let i = 0; i < 150; i++) {
      cx += vx;
      cy += vy;

      if (!bounced && (cx - BUBBLE_RADIUS <= 0 || cx + BUBBLE_RADIUS >= CANVAS_WIDTH)) {
        if (cx - BUBBLE_RADIUS <= 0) cx = BUBBLE_RADIUS;
        if (cx + BUBBLE_RADIUS >= CANVAS_WIDTH) cx = CANVAS_WIDTH - BUBBLE_RADIUS;
        vx = -vx;
        bounced = true;
        points.push({ x: cx, y: cy });
      }

      if (cy <= BUBBLE_RADIUS) {
        points.push({ x: cx, y: cy });
        break;
      }
    }

    if (points.length === 1) {
      // No wall bounce — just extend to ceiling
      const t = (BUBBLE_RADIUS - this.y) / (dy * step);
      points.push({ x: this.x + dx * step * t, y: BUBBLE_RADIUS });
    }

    return points;
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add js/shooter.js
git commit -m "feat: shooter with aim line, firing, wall reflection, and upcoming queue"
```

---

### Task 7: Renderer — Draw Everything

**Files:**
- Create: `js/renderer.js`

- [ ] **Step 1: Create `js/renderer.js`**

```js
import {
  CANVAS_WIDTH, CANVAS_HEIGHT, SHOOTER_Y, BUBBLE_RADIUS,
  DANGER_Y, COLORS
} from './constants.js';
import { Bubble } from './bubble.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  clear() {
    // Dark gradient background
    const bg = this.ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    bg.addColorStop(0, '#16213e');
    bg.addColorStop(1, '#1a1a2e');
    this.ctx.fillStyle = bg;
    this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  drawDangerLine() {
    this.ctx.strokeStyle = 'rgba(255, 50, 50, 0.3)';
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([8, 4]);
    this.ctx.beginPath();
    this.ctx.moveTo(0, DANGER_Y);
    this.ctx.lineTo(CANVAS_WIDTH, DANGER_Y);
    this.ctx.stroke();
    this.ctx.setLineDash([]);
  }

  drawWalls() {
    this.ctx.strokeStyle = 'rgba(100, 150, 255, 0.2)';
    this.ctx.lineWidth = 2;
    // Left wall
    this.ctx.beginPath();
    this.ctx.moveTo(0, 0);
    this.ctx.lineTo(0, CANVAS_HEIGHT);
    this.ctx.stroke();
    // Right wall
    this.ctx.beginPath();
    this.ctx.moveTo(CANVAS_WIDTH, 0);
    this.ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
    this.ctx.stroke();
  }

  drawGridBubbles(grid) {
    const bubbles = grid.getAllBubbles();
    for (const bubble of bubbles) {
      bubble.draw(this.ctx);
    }
  }

  drawShooter(shooter) {
    // Draw aim line
    if (!shooter.shotBubble) {
      const points = shooter.getAimLine();
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      this.ctx.lineWidth = 1;
      this.ctx.setLineDash([4, 8]);
      this.ctx.beginPath();
      this.ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        this.ctx.lineTo(points[i].x, points[i].y);
      }
      this.ctx.stroke();
      this.ctx.setLineDash([]);
    }

    // Draw shooter base
    this.ctx.fillStyle = '#2a2a4a';
    this.ctx.beginPath();
    this.ctx.arc(shooter.x, shooter.y, BUBBLE_RADIUS + 6, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.strokeStyle = 'rgba(100, 150, 255, 0.4)';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    // Draw current bubble at shooter position
    if (shooter.currentBubble && !shooter.shotBubble) {
      shooter.currentBubble.draw(this.ctx);
    }

    // Draw shot bubble in flight
    if (shooter.shotBubble) {
      shooter.shotBubble.draw(this.ctx);
    }
  }

  drawUpcoming(shooter) {
    const startX = CANVAS_WIDTH - 100;
    const y = SHOOTER_Y + 20;

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    this.ctx.font = '10px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('NEXT', startX + 30, y - 15);

    for (let i = 0; i < shooter.upcomingQueue.length; i++) {
      const colorIndex = shooter.upcomingQueue[i];
      const color = COLORS[colorIndex];
      const bx = startX + i * 24;
      const by = y;
      const r = 9;

      const gradient = this.ctx.createRadialGradient(
        bx - r * 0.3, by - r * 0.3, r * 0.1,
        bx, by, r
      );
      gradient.addColorStop(0, color.light);
      gradient.addColorStop(1, color.fill);

      this.ctx.beginPath();
      this.ctx.arc(bx, by, r, 0, Math.PI * 2);
      this.ctx.fillStyle = gradient;
      this.ctx.fill();
    }
  }

  drawScore(score, combo) {
    this.ctx.fillStyle = '#aaaaaa';
    this.ctx.font = '10px Arial';
    this.ctx.textAlign = 'left';
    this.ctx.fillText('SCORE', 20, SHOOTER_Y + 5);
    this.ctx.fillStyle = '#ffd700';
    this.ctx.font = 'bold 20px Arial';
    this.ctx.fillText(score.toString(), 20, SHOOTER_Y + 25);

    if (combo > 1) {
      this.ctx.fillStyle = '#ff7eb3';
      this.ctx.font = 'bold 12px Arial';
      this.ctx.fillText(`x${combo}`, 20, SHOOTER_Y + 40);
    }
  }

  drawMenu() {
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 40px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Bubble Shooter', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);

    this.ctx.font = '18px Arial';
    this.ctx.fillStyle = '#7ee8fa';
    this.ctx.fillText('Click to Play', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
  }

  drawGameOver(score) {
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    this.ctx.fillStyle = '#ff7eb3';
    this.ctx.font = 'bold 40px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Game Over', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 50);

    this.ctx.fillStyle = '#ffd700';
    this.ctx.font = 'bold 24px Arial';
    this.ctx.fillText(`Score: ${score}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 10);

    this.ctx.font = '18px Arial';
    this.ctx.fillStyle = '#7ee8fa';
    this.ctx.fillText('Click to Play Again', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 60);
  }

  drawPaused() {
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 36px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Paused', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);

    this.ctx.font = '16px Arial';
    this.ctx.fillStyle = '#aaaaaa';
    this.ctx.fillText('Press Escape to Resume', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 40);
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add js/renderer.js
git commit -m "feat: renderer with grid, shooter, UI, and overlay drawing"
```

---

### Task 8: Wire Everything Together in Main

**Files:**
- Modify: `js/main.js`

- [ ] **Step 1: Rewrite `js/main.js` to integrate all modules**

```js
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
  const newCells = [];
  const maxColRow0 = grid.cells.length > 0 ? (0 % 2 === 1 ? 14 : 15) : 15;

  // Create new top row
  const newRow = [];
  for (let col = 0; col < 15; col++) {
    newRow.push(null);
  }

  // Generate bubbles for new row
  const activeColors = getActiveColors();
  const colors = activeColors.length > 0 ? activeColors : [0, 1, 2, 3, 4, 5];
  for (let col = 0; col < 15; col++) {
    const colorIndex = colors[Math.floor(Math.random() * colors.length)];
    newRow[col] = colorIndex;
  }

  // Shift everything down: increment row indices, recalculate positions
  for (let row = grid.cells.length - 1; row >= 0; row--) {
    grid.ensureRow(row + 1);
    for (let col = 0; col < grid.cells[row].length; col++) {
      const bubble = grid.cells[row][col];
      if (bubble) {
        grid.cells[row][col] = null;
        const newRow2 = row + 1;
        const maxCol = (newRow2 % 2 === 1) ? 14 : 15;
        if (col < maxCol) {
          const pos = grid.getPixelPos(newRow2, col);
          bubble.x = pos.x;
          bubble.y = pos.y;
          bubble.row = newRow2;
          bubble.col = col;
          grid.ensureRow(newRow2);
          grid.cells[newRow2][col] = bubble;
        }
      }
    }
  }

  // Place new row at top (row 0)
  const maxColNew = (0 % 2 === 1) ? 14 : 15;
  for (let col = 0; col < maxColNew; col++) {
    if (newRow[col] !== null) {
      grid.placeBubble(0, col, newRow[col]);
    }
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

requestAnimationFrame(gameLoop);
```

- [ ] **Step 2: Open in browser and play-test**

Open `index.html` in browser. Verify:
- Menu screen shows and click starts the game
- 5 rows of glossy bubbles appear
- Mouse movement shows dotted aim line
- Clicking fires the current bubble upward
- Ball reflects off left/right walls
- Ball snaps to grid on collision
- Matching 2+ same-color adjacent bubbles pop with particles
- Floating bubbles fall after pops
- Score increases and combo multiplier works
- New row advances every 15 seconds
- Bubbles reaching danger line triggers game over
- Escape pauses/resumes
- Game over screen shows with score and play again

- [ ] **Step 3: Commit**

```bash
git add js/main.js
git commit -m "feat: wire all systems together — playable bubble shooter game"
```

---

### Task 9: Polish & Bug Fixes

**Files:**
- Modify: `js/main.js`
- Modify: `js/shooter.js`
- Modify: `js/renderer.js`

- [ ] **Step 1: Add touch support to `js/main.js`**

Add after the existing event listeners:

```js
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
```

- [ ] **Step 2: Add responsive canvas scaling to `css/style.css`**

Replace the canvas rule:

```css
canvas {
  border: 2px solid #2a2a4a;
  border-radius: 8px;
  cursor: crosshair;
  max-width: 100vw;
  max-height: 100vh;
  touch-action: none;
}
```

- [ ] **Step 3: Play-test on browser**

Test the full game flow:
- Start → Play → Pop bubbles → Watch rows advance → Lose → Play Again
- Test wall reflection bank shots
- Test combo scoring
- Test pause with Escape

- [ ] **Step 4: Commit**

```bash
git add js/main.js css/style.css
git commit -m "feat: add touch support and responsive canvas scaling"
```

---

### Task 10: Add `.gitignore`

**Files:**
- Create: `.gitignore`

- [ ] **Step 1: Create `.gitignore`**

```
.superpowers/
.DS_Store
```

- [ ] **Step 2: Commit**

```bash
git add .gitignore
git commit -m "chore: add gitignore"
```
