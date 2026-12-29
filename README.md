# G0884 Gondola Micrometer

A single-screen 2D HTML5 Canvas educational game for learning how to read and operate a metric micrometer (`0.00–25.00 mm`) in an interactive mountain aerial tramway environment.

## Features

- **5 Progressive Levels**: From a calm Level 1 guided calibration tutorial to Level 5 with multi-node precision targets, strong crosswind cable sway, interconnected bridges, and 45° rotating mirror panels.
- **Interactive Micrometer**: Draggable screw thimble, fine-adjustment dial, `0.01 mm` ratchet stop, and `LOCK`/`OPEN` spindle switch.
- **Physics & Audio**: Rolling marble collisions, crosswind forces, and synthesized Web Audio mountain ambience + SFX.

## Running Locally

Because `src/main.js` uses ES modules (`type="module"`), serve the folder with any static HTTP server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## GitHub Pages Deployment

1. Push this repository to GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch** (`main` / `(root)`).
4. `.nojekyll` is included so ES modules load directly.
