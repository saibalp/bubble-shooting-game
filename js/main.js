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
