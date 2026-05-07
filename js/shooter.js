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
    const minAngle = -Math.PI + 0.17;
    const maxAngle = -0.17;
    if (this.angle > maxAngle || this.angle < minAngle) {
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

    const step = 5;
    let vx = dx * step;
    let vy = dy * step;
    let cx = this.x;
    let cy = this.y;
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
      const t = (BUBBLE_RADIUS - this.y) / (dy * step);
      points.push({ x: this.x + dx * step * t, y: BUBBLE_RADIUS });
    }

    return points;
  }
}
