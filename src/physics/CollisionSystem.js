export class CollisionSystem {
  static resolveBoundary(marble, width, height, floorY) {
    // Left & right walls
    if (marble.x - marble.r < 0) {
      marble.x = marble.r;
      marble.vx = Math.abs(marble.vx) * 0.75;
    } else if (marble.x + marble.r > width) {
      marble.x = width - marble.r;
      marble.vx = -Math.abs(marble.vx) * 0.75;
    }

    // Ceiling
    if (marble.y - marble.r < 0) {
      marble.y = marble.r;
      marble.vy = Math.abs(marble.vy) * 0.75;
    }

    // Marble pathway floor
    if (marble.y + marble.r > floorY) {
      marble.y = floorY - marble.r;
      if (Math.abs(marble.vy) > 40) {
        marble.vy = -marble.vy * 0.45;
      } else {
        marble.vy = 0;
      }
      marble.vx *= 0.985; // rolling friction
    }
  }

  static resolveRect(marble, rect) {
    const closestX = Math.max(rect.x, Math.min(marble.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(marble.y, rect.y + rect.h));
    const dx = marble.x - closestX;
    const dy = marble.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= marble.r * marble.r) return false;

    const dist = Math.sqrt(distSq) || 0.001;
    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = marble.r - dist;

    marble.x += nx * overlap;
    marble.y += ny * overlap;

    const vn = marble.vx * nx + marble.vy * ny;
    if (vn < 0) {
      const restitution = 0.45;
      marble.vx -= (1 + restitution) * vn * nx;
      marble.vy -= (1 + restitution) * vn * ny;
    }
    return true;
  }

  static resolveSheave(marble, sheave) {
    const dx = marble.x - sheave.x;
    const dy = marble.y - sheave.y;
    const minDist = marble.r + sheave.r;
    const distSq = dx * dx + dy * dy;

    if (distSq >= minDist * minDist) return false;

    const dist = Math.sqrt(distSq) || 0.001;
    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = minDist - dist;

    marble.x += nx * overlap;
    marble.y += ny * overlap;

    const vn = marble.vx * nx + marble.vy * ny;
    if (vn < 0) {
      marble.vx -= 1.65 * vn * nx;
      marble.vy -= 1.65 * vn * ny;
    }
    // Add slight tangential spin impulse from rotating sheave
    marble.vx += -ny * sheave.spinSpeed * 12;
    marble.vy += nx * sheave.spinSpeed * 12;
    return true;
  }

  static resolveMirror(marble, mirror) {
    const abx = mirror.x2 - mirror.x1;
    const aby = mirror.y2 - mirror.y1;
    const abLenSq = abx * abx + aby * aby || 1;
    const t = Math.max(
      0,
      Math.min(1, ((marble.x - mirror.x1) * abx + (marble.y - mirror.y1) * aby) / abLenSq)
    );

    const closestX = mirror.x1 + t * abx;
    const closestY = mirror.y1 + t * aby;
    const dx = marble.x - closestX;
    const dy = marble.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= marble.r * marble.r) return false;

    const dist = Math.sqrt(distSq) || 0.001;
    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = marble.r - dist;

    marble.x += nx * overlap;
    marble.y += ny * overlap;

    const vn = marble.vx * nx + marble.vy * ny;
    if (vn < 0) {
      const restitution = 0.9; // Mirrors are crisp & bouncy
      marble.vx -= (1 + restitution) * vn * nx;
      marble.vy -= (1 + restitution) * vn * ny;
      mirror.flash = 1;
    }
    return true;
  }
}
