import { BUBBLE_RADIUS, CANVAS_WIDTH } from './constants.js';

// Check if a moving bubble collides with a grid bubble
export function collidesWithBubble(movingX, movingY, gridBubble) {
  const dx = movingX - gridBubble.x;
  const dy = movingY - gridBubble.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist < BUBBLE_RADIUS * 2;
}

// Check if a moving bubble hits the left or right wall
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
export function findCollision(movingX, movingY, allBubbles) {
  for (const bubble of allBubbles) {
    if (collidesWithBubble(movingX, movingY, bubble)) {
      return bubble;
    }
  }
  return null;
}
