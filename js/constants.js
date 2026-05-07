export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 720;
export const BUBBLE_RADIUS = 16;
export const BUBBLE_DIAMETER = BUBBLE_RADIUS * 2;
export const COLS = Math.floor(CANVAS_WIDTH / BUBBLE_DIAMETER); // 15
export const ROW_HEIGHT = BUBBLE_DIAMETER * 0.866; // sqrt(3)/2 for hex packing
export const SHOOTER_Y = CANVAS_HEIGHT - 60;
export const DANGER_Y = CANVAS_HEIGHT * 0.8;
export const BALL_SPEED = 18;
export const ADVANCE_INTERVAL = 10000; // 10 seconds in ms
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
