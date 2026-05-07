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
