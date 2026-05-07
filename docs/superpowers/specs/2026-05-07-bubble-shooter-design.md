# Bubble Shooter Game — Design Spec

## Overview

A browser-based bubble shooter game built with vanilla HTML5 Canvas and JavaScript. The player shoots colored bubbles upward to match 2+ adjacent same-color bubbles, popping them. Rows of new bubbles advance from the top on a timer, and the game ends when bubbles reach the shooter line.

## Tech Stack

- **Platform:** Web browser (HTML5 Canvas + JavaScript)
- **Dependencies:** None — pure vanilla JS
- **Entry point:** `index.html` (opens by double-clicking)

## File Structure

```
bubble-shooting-game/
  index.html          — Entry point, canvas element, start screen
  css/
    style.css         — Layout, UI styling
  js/
    main.js           — Game loop, initialization, state management
    bubble.js         — Bubble class (draw, color, position, grid coords)
    grid.js           — Hex grid management, snapping, adjacency, match detection
    shooter.js        — Aiming line, shooting mechanics, wall reflections
    collision.js      — Circle-circle and circle-wall collision detection
    renderer.js       — Canvas drawing (bubbles, background, UI elements)
```

## Game States

Menu → Playing → Game Over → Menu

Pause is available during Playing (Escape key or pause button).

## Canvas & Layout

- **Canvas size:** 480x720 (portrait, mobile-friendly)
- **Centered** on page with a dark background behind it
- **Top ~70%:** Bubble grid area
- **Bottom ~30%:** Shooter area with score (left), shooter + aim line (center), upcoming balls (right)
- **Danger line:** Drawn at ~80% down the canvas — bubbles crossing this trigger game over

## Grid System

- **Type:** Offset grid (honeycomb-like). Even rows align left, odd rows offset half a bubble width right.
- **Bubble diameter:** ~32px, giving ~15 bubbles per row
- **Adjacency:** Each bubble has up to 6 neighbors (top-left, top-right, left, right, bottom-left, bottom-right)

## Bubble Colors

6 colors: Red, Blue, Green, Yellow, Orange, Purple

Each rendered as a glossy circle with:
- Radial gradient (darker at edge, lighter at center)
- White highlight spot at top-left for 3D shiny appearance

## Match Mechanics

- **Match rule:** 2+ adjacent bubbles of the same color pop (including the shot bubble)
- **Adjacency detection:** Flood-fill from the landed bubble, checking all 6 neighbor directions
- **Disconnected bubbles:** After any pop, BFS from the ceiling row checks connectivity. Any bubble not reachable from the ceiling falls with gravity animation and awards bonus points.

## Row Advancement

- New row pushes down from the top every **15 seconds**
- All existing bubbles shift down one row
- New row colors are randomly assigned, weighted toward colors already on screen

## Shooter Mechanics

- **Position:** Centered at canvas bottom
- **Aiming:** Dotted line from shooter toward mouse/touch position
  - Line reflects off side walls (max 1 bounce shown for trajectory preview)
  - Angle clamped between ~10° and ~170° from horizontal (cannot shoot downward)
- **Firing:** Click/tap fires the ball along the aim direction at fixed speed
- **Wall reflection:** Ball bouncing off left/right walls inverts horizontal velocity
- **Snapping:** On collision with existing bubble or ceiling, ball snaps to nearest empty grid position, then match detection runs

## Upcoming Balls

- Bottom-right shows next 3 balls in queue, displayed horizontally
- After each shot: next ball becomes current, new random ball added to end of queue
- Colors are picked from colors currently present in the grid

## Scoring

| Action | Points |
|--------|--------|
| Pop a bubble | 10 each |
| Disconnected bubble falls | 20 each |
| Combo multiplier (consecutive pops) | x1, x2, x3... resets on miss |

## Game Flow

1. **Start screen:** Title "Bubble Shooter", "Click to Play" button
2. **Playing:** Game loop — aim, shoot, match, advance rows on timer
3. **Game Over:** Overlay with "Game Over", final score, "Play Again" button

## Visual Effects

- **Pop animation:** Bubbles scale up briefly then burst with small particles
- **Fall animation:** Disconnected bubbles drop with gravity
- **Glossy rendering:** Radial gradient on each bubble with white highlight

## Lose Condition

Game over when any bubble in the grid crosses the danger line (~80% down the canvas, near the shooter area).

## Visual Style

Glossy & playful — shiny bubble-like balls with gradients, dark game background, colorful and casual feel.
