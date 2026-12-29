# G0884 Gondola Micrometer

A single-screen 2D HTML5 Canvas educational game for learning how to read and operate a metric micrometer.

## Project Structure

- `index.html` — Single-screen layout with HUD and `<canvas>` stage
- `styles/main.css` — Responsive viewport styling
- `src/main.js` — Application entry point
- `src/engine/GameEngine.js` — 2D canvas loop, input handling, and challenge state
- `src/entities/Micrometer.js` — Interactive 2D micrometer rendering and reading logic
- `src/entities/GondolaScene.js` — Background workshop/gondola scene

## Running Locally

Because `src/main.js` uses ES modules (`type="module"`), serve the folder with any static HTTP server (e.g., `npx serve .` or `python -m http.server`).
