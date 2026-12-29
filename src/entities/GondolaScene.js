export class GondolaScene {
  constructor() {
    this.time = 0;
    this.bridgeOffsetY = 0;
    this.sheaveAngle = 0;
    this.isBridgeAligned = false;
    this.marbles = [
      { x: 140, y: 120, vx: 95, vy: 0, r: 9, angle: 0, color: '#38bdf8' },
      { x: 760, y: 140, vx: -85, vy: 0, r: 9, angle: 0, color: '#f59e0b' },
    ];
    this.mirrorFlashes = [0, 0];
  }

  setMicrometerReading(readingMm, targetMm = readingMm, toleranceMm = 0.01) {
    // Map 0..25 mm to vertical bridge travel (-50px to +50px) and sheave rotation
    this.bridgeOffsetY = (12.5 - readingMm) * 4;
    this.sheaveAngle = readingMm * 0.8;
    this.isBridgeAligned = Math.abs(readingMm - targetMm) <= toleranceMm;
  }

  update(dt) {
    this.time += dt;
    for (let i = 0; i < this.mirrorFlashes.length; i++) {
      this.mirrorFlashes[i] = Math.max(0, this.mirrorFlashes[i] - dt * 3);
    }
  }

  getColliders(width, height) {
    const floorY = height * 0.84;
    const platforms = [
      { x: width * 0.06, y: height * 0.7, w: width * 0.16, h: 18 },
      { x: width * 0.78, y: height * 0.7, w: width * 0.16, h: 18 },
    ];
    const bridge = {
      x: width * 0.22,
      y: height * 0.74 + this.bridgeOffsetY,
      w: width * 0.56,
      h: 8,
    };
    const sheaves = [
      { x: width * 0.14, y: height * 0.7 - 10, r: 12, spinSpeed: 2.2 },
      { x: width * 0.86, y: height * 0.7 - 10, r: 12, spinSpeed: -2.2 },
    ];
    const mirrors = [
      {
        x1: width * 0.04,
        y1: height * 0.52,
        x2: width * 0.1,
        y2: height * 0.62,
        flash: this.mirrorFlashes[0],
        index: 0,
      },
      {
        x1: width * 0.9,
        y1: height * 0.62,
        x2: width * 0.96,
        y2: height * 0.52,
        flash: this.mirrorFlashes[1],
        index: 1,
      },
    ];

    return { floorY, rects: [...platforms, bridge], sheaves, mirrors };
  }

  render(ctx, width, height) {
    ctx.save();
    this._drawSkyAndMountains(ctx, width, height);
    this._drawMarblePathways(ctx, width, height);
    this._drawNarrowBridge(ctx, width, height);
    this._drawMechanicalPlatforms(ctx, width, height);
    this._drawMirrorPanels(ctx, width, height);
    this._drawCableLinesAndGondolas(ctx, width, height);
    this._drawRollingMarbles(ctx);
    ctx.restore();
  }

  _drawSkyAndMountains(ctx, width, height) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#0b192c');
    sky.addColorStop(0.55, '#1b3b5a');
    sky.addColorStop(1, '#2c4a63');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Distant mountain range
    ctx.fillStyle = '#1e334a';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.72);
    ctx.lineTo(width * 0.14, height * 0.42);
    ctx.lineTo(width * 0.3, height * 0.6);
    ctx.lineTo(width * 0.48, height * 0.34);
    ctx.lineTo(width * 0.68, height * 0.58);
    ctx.lineTo(width * 0.85, height * 0.38);
    ctx.lineTo(width, height * 0.56);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Midground alpine peaks with snow caps
    const peaks = [
      { x0: -0.05, xm: 0.18, x1: 0.42, ym: 0.38, base: 0.78 },
      { x0: 0.32, xm: 0.56, x1: 0.8, ym: 0.3, base: 0.8 },
      { x0: 0.66, xm: 0.88, x1: 1.08, ym: 0.36, base: 0.78 },
    ];

    for (const p of peaks) {
      ctx.fillStyle = '#263e57';
      ctx.beginPath();
      ctx.moveTo(width * p.x0, height * p.base);
      ctx.lineTo(width * p.xm, height * p.ym);
      ctx.lineTo(width * p.x1, height * p.base);
      ctx.closePath();
      ctx.fill();

      // Snow cap
      ctx.fillStyle = 'rgba(226, 232, 240, 0.75)';
      ctx.beginPath();
      ctx.moveTo(width * p.xm, height * p.ym);
      ctx.lineTo(width * (p.xm - 0.055), height * (p.ym + 0.09));
      ctx.lineTo(width * (p.xm - 0.015), height * (p.ym + 0.075));
      ctx.lineTo(width * (p.xm + 0.02), height * (p.ym + 0.095));
      ctx.lineTo(width * (p.xm + 0.055), height * (p.ym + 0.085));
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawMarblePathways(ctx, width, height) {
    const y = height * 0.84;
    const h = height * 0.16;

    // Marble base
    const marbleGrad = ctx.createLinearGradient(0, y, 0, height);
    marbleGrad.addColorStop(0, '#e2e8f0');
    marbleGrad.addColorStop(0.35, '#cbd5e1');
    marbleGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = marbleGrad;
    ctx.fillRect(0, y, width, h);

    // Subtle marble tile seams & veins
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.28)';
    ctx.lineWidth = 1;
    const tileW = 64;
    for (let x = 0; x < width; x += tileW) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 18, height);
      ctx.stroke();
    }

    // Gold/brass trim along pathway edge
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, y, width, 4);
  }

  _drawNarrowBridge(ctx, width, height) {
    const leftX = width * 0.22;
    const rightX = width * 0.78;
    const deckY = height * 0.74 + this.bridgeOffsetY;

    // Hoist cables from mechanical platform sheaves to bridge ends
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width * 0.14, height * 0.7 - 10);
    ctx.lineTo(leftX, deckY);
    ctx.moveTo(width * 0.86, height * 0.7 - 10);
    ctx.lineTo(rightX, deckY);
    ctx.stroke();

    // Bridge deck
    ctx.fillStyle = '#475569';
    ctx.fillRect(leftX, deckY, rightX - leftX, 8);

    // Handrail & vertical suspension cables
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftX, deckY - 18);
    ctx.lineTo(rightX, deckY - 18);
    ctx.stroke();

    ctx.lineWidth = 1;
    const posts = 14;
    for (let i = 0; i <= posts; i++) {
      const px = leftX + ((rightX - leftX) * i) / posts;
      ctx.beginPath();
      ctx.moveTo(px, deckY);
      ctx.lineTo(px, deckY - 18);
      ctx.stroke();
    }
  }

  _drawMechanicalPlatforms(ctx, width, height) {
    const platforms = [
      { x: width * 0.06, y: height * 0.7, w: width * 0.16, h: 18 },
      { x: width * 0.78, y: height * 0.7, w: width * 0.16, h: 18 },
    ];

    for (const plat of platforms) {
      // Support pylons
      ctx.fillStyle = '#334155';
      ctx.fillRect(plat.x + 12, plat.y + plat.h, 12, height * 0.84 - (plat.y + plat.h));
      ctx.fillRect(
        plat.x + plat.w - 24,
        plat.y + plat.h,
        12,
        height * 0.84 - (plat.y + plat.h)
      );

      // Steel platform deck
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);

      // Mechanical cable-sheave wheel (rotates with micrometer dial)
      const gearX = plat.x + plat.w * 0.5;
      const gearY = plat.y - 10;
      ctx.save();
      ctx.translate(gearX, gearY);
      ctx.rotate(this.sheaveAngle);
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawCableLinesAndGondolas(ctx, width, height) {
    const startX = 0;
    const startY = height * 0.16;
    const endX = width;
    const endY = height * 0.11;

    // Upper haulage cable & lower track cable
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(width * 0.5, height * 0.21, endX, endY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(startX, startY + 10);
    ctx.quadraticCurveTo(width * 0.5, height * 0.22, endX, endY + 10);
    ctx.stroke();

    // Two animated gondolas gliding along the cable
    const t1 = (this.time * 0.04) % 1;
    const t2 = (this.time * 0.04 + 0.5) % 1;

    this._drawGondola(ctx, width, height, startX, startY, endX, endY, t1, '#38bdf8');
    this._drawGondola(ctx, width, height, startX, startY, endX, endY, t2, '#f59e0b');
  }

  _drawGondola(ctx, width, height, x0, y0, x2, y2, t, accentColor) {
    const x1 = width * 0.5;
    const y1 = height * 0.21;
    const inv = 1 - t;
    const gx = inv * inv * x0 + 2 * inv * t * x1 + t * t * x2;
    const gy = inv * inv * y0 + 2 * inv * t * y1 + t * t * y2;

    // Hanger arm
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + 18);
    ctx.stroke();

    // Cabin
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(gx - 18, gy + 18, 36, 24);
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(gx - 18, gy + 18, 36, 24);

    // Cabin windows
    ctx.fillStyle = 'rgba(186, 230, 253, 0.7)';
    ctx.fillRect(gx - 13, gy + 22, 10, 10);
    ctx.fillRect(gx + 3, gy + 22, 10, 10);
  }

  _drawMirrorPanels(ctx, width, height) {
    const { mirrors } = this.getColliders(width, height);
    for (const m of mirrors) {
      ctx.strokeStyle = m.flash > 0 ? '#f8fafc' : '#7dd3fc';
      ctx.lineWidth = m.flash > 0 ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(m.x1, m.y1);
      ctx.lineTo(m.x2, m.y2);
      ctx.stroke();
    }
  }

  _drawRollingMarbles(ctx) {
    for (const m of this.marbles) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle || 0);
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(0, 0, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Rolling indicator stripe
      ctx.beginPath();
      ctx.moveTo(-m.r * 0.6, 0);
      ctx.lineTo(m.r * 0.6, 0);
      ctx.stroke();
      ctx.restore();
    }
  }
}
