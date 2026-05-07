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
    this.targetScale = 1;
    this.alpha = 1;
    this.popping = false;
    this.falling = false;
    this.vy = 0;
    this.vx = 0;
    this.popTimer = 0;
    // Subtle idle wobble
    this.wobbleOffset = Math.random() * Math.PI * 2;
  }

  draw(ctx) {
    if (this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);

    const wobble = 1 + Math.sin(Date.now() * 0.003 + this.wobbleOffset) * 0.015;
    ctx.scale(this.scale * wobble, this.scale * wobble);

    // Soft shadow
    ctx.beginPath();
    ctx.arc(2, 2, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.fill();

    // Main bubble body
    const gradient = ctx.createRadialGradient(
      -this.radius * 0.3, -this.radius * 0.3, this.radius * 0.05,
      0, 0, this.radius
    );
    gradient.addColorStop(0, this.color.light);
    gradient.addColorStop(0.7, this.color.fill);
    gradient.addColorStop(1, this._darken(this.color.fill, 0.3));

    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    // Outer rim
    ctx.beginPath();
    ctx.arc(0, 0, this.radius - 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Primary glossy highlight
    ctx.beginPath();
    ctx.ellipse(-this.radius * 0.2, -this.radius * 0.3, this.radius * 0.35, this.radius * 0.2, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fill();

    // Secondary small highlight
    ctx.beginPath();
    ctx.arc(this.radius * 0.25, this.radius * 0.3, this.radius * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fill();

    ctx.restore();
  }

  _darken(hex, amount) {
    const num = parseInt(hex.slice(1), 16);
    const r = Math.max(0, (num >> 16) - Math.round(255 * amount));
    const g = Math.max(0, ((num >> 8) & 0x00FF) - Math.round(255 * amount));
    const b = Math.max(0, (num & 0x0000FF) - Math.round(255 * amount));
    return `rgb(${r},${g},${b})`;
  }
}

export function randomColorIndex(maxColors) {
  return Math.floor(Math.random() * maxColors);
}
