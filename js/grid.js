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

  // Get 6 neighbor coords for a given cell
  getNeighbors(row, col) {
    const isOddRow = row % 2 === 1;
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
}
