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
