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
    this.ctx.beginPath();
    this.ctx.moveTo(0, 0);
    this.ctx.lineTo(0, CANVAS_HEIGHT);
    this.ctx.stroke();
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

    this.ctx.fillStyle = '#2a2a4a';
    this.ctx.beginPath();
    this.ctx.arc(shooter.x, shooter.y, BUBBLE_RADIUS + 6, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.strokeStyle = 'rgba(100, 150, 255, 0.4)';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    if (shooter.currentBubble && !shooter.shotBubble) {
      shooter.currentBubble.draw(this.ctx);
    }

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
