import {
  CANVAS_WIDTH, CANVAS_HEIGHT, SHOOTER_Y, BUBBLE_RADIUS,
  DANGER_Y, COLORS
} from './constants.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.screenShake = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.floatingTexts = [];
    this.menuPulse = 0;
  }

  update(dt) {
    // Screen shake decay
    if (this.screenShake > 0) {
      this.screenShake *= 0.85;
      this.shakeX = (Math.random() - 0.5) * this.screenShake;
      this.shakeY = (Math.random() - 0.5) * this.screenShake;
      if (this.screenShake < 0.5) this.screenShake = 0;
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
    }

    // Floating score texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 1.2;
      ft.life -= 0.02;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    this.menuPulse += dt * 0.003;
  }

  triggerShake(amount) {
    this.screenShake = amount;
  }

  addFloatingText(x, y, text, color) {
    this.floatingTexts.push({ x, y, text, color, life: 1.0 });
  }

  clear() {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(this.shakeX, this.shakeY);

    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    bg.addColorStop(0, '#0f1b35');
    bg.addColorStop(0.5, '#16213e');
    bg.addColorStop(1, '#1a1a2e');
    ctx.fillStyle = bg;
    ctx.fillRect(-10, -10, CANVAS_WIDTH + 20, CANVAS_HEIGHT + 20);

    // Subtle grid pattern overlay
    ctx.strokeStyle = 'rgba(100, 150, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let y = 0; y < CANVAS_HEIGHT; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }
  }

  endFrame() {
    // Draw floating texts (on top of everything)
    for (const ft of this.floatingTexts) {
      this.ctx.save();
      this.ctx.globalAlpha = ft.life;
      this.ctx.fillStyle = ft.color;
      this.ctx.font = 'bold 16px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(ft.text, ft.x, ft.y);
      this.ctx.restore();
    }

    this.ctx.restore(); // end screen shake transform
  }

  drawDangerLine() {
    const ctx = this.ctx;
    const pulse = 0.2 + Math.sin(Date.now() * 0.004) * 0.1;
    ctx.strokeStyle = `rgba(255, 50, 50, ${pulse})`;
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.moveTo(0, DANGER_Y);
    ctx.lineTo(CANVAS_WIDTH, DANGER_Y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Subtle gradient fade above danger line
    const grad = ctx.createLinearGradient(0, DANGER_Y - 30, 0, DANGER_Y);
    grad.addColorStop(0, 'rgba(255, 50, 50, 0)');
    grad.addColorStop(1, `rgba(255, 50, 50, ${pulse * 0.15})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, DANGER_Y - 30, CANVAS_WIDTH, 30);
  }

  drawWalls() {
    const ctx = this.ctx;
    // Glowing wall gradients
    const leftGrad = ctx.createLinearGradient(0, 0, 8, 0);
    leftGrad.addColorStop(0, 'rgba(100, 150, 255, 0.15)');
    leftGrad.addColorStop(1, 'rgba(100, 150, 255, 0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, 8, CANVAS_HEIGHT);

    const rightGrad = ctx.createLinearGradient(CANVAS_WIDTH, 0, CANVAS_WIDTH - 8, 0);
    rightGrad.addColorStop(0, 'rgba(100, 150, 255, 0.15)');
    rightGrad.addColorStop(1, 'rgba(100, 150, 255, 0)');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(CANVAS_WIDTH - 8, 0, 8, CANVAS_HEIGHT);
  }

  drawGridBubbles(grid) {
    const bubbles = grid.getAllBubbles();
    for (const bubble of bubbles) {
      bubble.draw(this.ctx);
    }
  }

  drawShooter(shooter) {
    const ctx = this.ctx;

    // Draw aim line as dots instead of dashes
    if (!shooter.shotBubble) {
      const points = shooter.getAimLine();
      const totalPoints = [];

      // Interpolate between waypoints to get evenly spaced dots
      for (let seg = 0; seg < points.length - 1; seg++) {
        const p1 = points[seg];
        const p2 = points[seg + 1];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const steps = Math.floor(dist / 12);
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          totalPoints.push({
            x: p1.x + dx * t,
            y: p1.y + dy * t,
            alpha: 1 - (totalPoints.length * 0.015) // fade out further dots
          });
        }
      }

      for (const pt of totalPoints) {
        if (pt.alpha <= 0) continue;
        ctx.globalAlpha = Math.max(0, pt.alpha) * 0.6;
        ctx.fillStyle = '#7ee8fa';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Shooter platform - glowing ring
    const glow = ctx.createRadialGradient(
      shooter.x, shooter.y, BUBBLE_RADIUS,
      shooter.x, shooter.y, BUBBLE_RADIUS + 14
    );
    glow.addColorStop(0, 'rgba(100, 150, 255, 0.2)');
    glow.addColorStop(1, 'rgba(100, 150, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(shooter.x, shooter.y, BUBBLE_RADIUS + 14, 0, Math.PI * 2);
    ctx.fill();

    // Inner platform
    ctx.fillStyle = '#2a2a4a';
    ctx.beginPath();
    ctx.arc(shooter.x, shooter.y, BUBBLE_RADIUS + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(100, 150, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Current bubble
    if (shooter.currentBubble && !shooter.shotBubble) {
      shooter.currentBubble.draw(ctx);
    }

    // Shot bubble in flight with trail
    if (shooter.shotBubble) {
      // Motion trail
      const trail = 3;
      for (let i = trail; i >= 1; i--) {
        ctx.globalAlpha = 0.1 / i;
        ctx.fillStyle = shooter.shotBubble.color.fill;
        ctx.beginPath();
        ctx.arc(
          shooter.shotBubble.x - shooter.shotVx * i * 0.5,
          shooter.shotBubble.y - shooter.shotVy * i * 0.5,
          BUBBLE_RADIUS * (1 - i * 0.1),
          0, Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      shooter.shotBubble.draw(ctx);
    }
  }

  drawUpcoming(shooter) {
    const ctx = this.ctx;
    const startX = CANVAS_WIDTH - 100;
    const y = SHOOTER_Y + 20;

    // Background panel
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.roundRect(startX - 12, y - 28, 90, 40, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(100, 150, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '9px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('NEXT', startX + 30, y - 16);

    for (let i = 0; i < shooter.upcomingQueue.length; i++) {
      const colorIndex = shooter.upcomingQueue[i];
      const color = COLORS[colorIndex];
      const bx = startX + i * 24;
      const by = y;
      const r = 9;

      // Small shadow
      ctx.beginPath();
      ctx.arc(bx + 1, by + 1, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.fill();

      const gradient = ctx.createRadialGradient(
        bx - r * 0.3, by - r * 0.3, r * 0.1,
        bx, by, r
      );
      gradient.addColorStop(0, color.light);
      gradient.addColorStop(1, color.fill);

      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();

      // Mini highlight
      ctx.beginPath();
      ctx.arc(bx - 2, by - 2, r * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fill();
    }
  }

  drawScore(score, combo) {
    const ctx = this.ctx;

    // Background panel
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.roundRect(10, SHOOTER_Y - 10, 85, 55, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(100, 150, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '9px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE', 20, SHOOTER_Y + 2);

    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 22px Arial';
    ctx.shadowColor = 'rgba(255, 215, 0, 0.3)';
    ctx.shadowBlur = 8;
    ctx.fillText(score.toString(), 20, SHOOTER_Y + 25);
    ctx.shadowBlur = 0;

    if (combo > 1) {
      ctx.fillStyle = '#ff7eb3';
      ctx.font = 'bold 14px Arial';
      ctx.shadowColor = 'rgba(255, 126, 179, 0.4)';
      ctx.shadowBlur = 6;
      ctx.fillText(`x${combo} COMBO`, 20, SHOOTER_Y + 40);
      ctx.shadowBlur = 0;
    }
  }

  drawMenu() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Animated floating bubbles in background
    const time = Date.now() * 0.001;
    for (let i = 0; i < 8; i++) {
      const bx = CANVAS_WIDTH * 0.15 + (i % 4) * CANVAS_WIDTH * 0.22;
      const by = CANVAS_HEIGHT * 0.2 + Math.floor(i / 4) * CANVAS_HEIGHT * 0.5 + Math.sin(time + i) * 20;
      const color = COLORS[i % COLORS.length];
      ctx.globalAlpha = 0.15;
      const r = 20 + Math.sin(time * 0.7 + i * 2) * 5;
      const grad = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, r * 0.1, bx, by, r);
      grad.addColorStop(0, color.light);
      grad.addColorStop(1, color.fill);
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Title with glow
    ctx.shadowColor = 'rgba(126, 232, 250, 0.5)';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Bubble Shooter', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);
    ctx.shadowBlur = 0;

    // Pulsing "Click to Play"
    const pulse = 0.6 + Math.sin(this.menuPulse) * 0.4;
    ctx.globalAlpha = pulse;
    ctx.font = '20px Arial';
    ctx.fillStyle = '#7ee8fa';
    ctx.fillText('Click to Play', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 25);
    ctx.globalAlpha = 1;
  }

  drawGameOver(score) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Red glow title
    ctx.shadowColor = 'rgba(255, 80, 120, 0.6)';
    ctx.shadowBlur = 25;
    ctx.fillStyle = '#ff7eb3';
    ctx.font = 'bold 44px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 50);
    ctx.shadowBlur = 0;

    // Score with gold glow
    ctx.shadowColor = 'rgba(255, 215, 0, 0.5)';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 28px Arial';
    ctx.fillText(`Score: ${score}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 15);
    ctx.shadowBlur = 0;

    // Pulsing play again
    const pulse = 0.6 + Math.sin(Date.now() * 0.004) * 0.4;
    ctx.globalAlpha = pulse;
    ctx.font = '18px Arial';
    ctx.fillStyle = '#7ee8fa';
    ctx.fillText('Click to Play Again', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 65);
    ctx.globalAlpha = 1;
  }

  drawPaused() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.shadowColor = 'rgba(255, 255, 255, 0.3)';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    ctx.shadowBlur = 0;

    ctx.font = '16px Arial';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText('Press Escape to Resume', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 40);
  }
}
