export class Micrometer {
  constructor() {
    this.minMm = 0;
    this.maxMm = 25;
    this.readingMm = 0;
    this.isLocked = false;
    this.hoveredPart = null; // 'thimble' | 'dial' | 'lockSwitch' | 'ratchet' | null
    this.activePart = null;
    this._pxPerMm = 7;
  }

  getReadingMm() {
    return Number(this.readingMm.toFixed(2));
  }

  setReadingMm(mm) {
    if (this.isLocked) return false;
    this.readingMm = Math.max(this.minMm, Math.min(this.maxMm, mm));
    return true;
  }

  adjustMm(deltaMm) {
    return this.setReadingMm(this.readingMm + deltaMm);
  }

  adjustByPixels(dx) {
    return this.adjustMm(dx * 0.01);
  }

  toggleLock() {
    this.isLocked = !this.isLocked;
    return this.isLocked;
  }

  _getTransform(width, height) {
    return {
      cx: width * 0.5,
      cy: height * 0.54,
      scale: Math.min(width / 900, height / 520, 1.25),
    };
  }

  _toLocal(canvasX, canvasY, width, height) {
    const { cx, cy, scale } = this._getTransform(width, height);
    return {
      x: (canvasX - cx) / scale,
      y: (canvasY - cy) / scale,
    };
  }

  hitTest(canvasX, canvasY, width, height) {
    const { x, y } = this._toLocal(canvasX, canvasY, width, height);
    const gapWidth = this.readingMm * this._pxPerMm;
    const thimbleX = 30 + gapWidth;

    // Lock switch on frame
    if (x >= -15 && x <= 15 && y >= 18 && y <= 46) {
      return 'lockSwitch';
    }

    // Adjustable circular dial on thimble
    const dialCx = thimbleX + 55;
    const dialCy = 0;
    if (Math.hypot(x - dialCx, y - dialCy) <= 22) {
      return 'dial';
    }

    // Ratchet knob
    if (x >= thimbleX + 110 && x <= thimbleX + 136 && y >= -16 && y <= 16) {
      return 'ratchet';
    }

    // Screw thimble body
    if (x >= thimbleX && x <= thimbleX + 110 && y >= -32 && y <= 32) {
      return 'thimble';
    }

    return null;
  }

  render(ctx, width, height, targetMm) {
    const { cx, cy, scale } = this._getTransform(width, height);
    const pxPerMm = this._pxPerMm;
    const gapWidth = this.readingMm * pxPerMm;
    const targetWidth = targetMm * pxPerMm;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Anvil (left)
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-230, -18, 30, 36);

    // Workpiece (gondola bearing pin)
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-200, -14, targetWidth, 28);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-200, -14, targetWidth, 28);

    // Spindle
    const spindleX = -200 + gapWidth;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(spindleX, -10, 220, 20);

    // C-Frame
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-215, 18);
    ctx.bezierCurveTo(-240, 150, 20, 160, 40, 18);
    ctx.stroke();

    // Lock / Clamp Switch
    const lockHover = this.hoveredPart === 'lockSwitch';
    ctx.fillStyle = this.isLocked ? '#ef4444' : '#22c55e';
    ctx.fillRect(-15, 18, 30, 28);
    ctx.strokeStyle = lockHover ? '#f8fafc' : '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-15, 18, 30, 28);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.isLocked ? 'LOCK' : 'OPEN', 0, 35);

    // Sleeve / Barrel
    ctx.fillStyle = '#334155';
    ctx.fillRect(20, -24, 190, 48);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, -24, 190, 48);

    // Main scale ticks on sleeve
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    for (let mm = 0; mm <= 25; mm++) {
      const tx = 30 + mm * pxPerMm;
      const tickH = mm % 5 === 0 ? 12 : 7;
      ctx.beginPath();
      ctx.moveTo(tx, 0);
      ctx.lineTo(tx, -tickH);
      ctx.stroke();
    }

    // Screw Thimble
    const thimbleX = 30 + gapWidth;
    const thimbleHighlight =
      this.hoveredPart === 'thimble' || this.activePart === 'thimble';
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(thimbleX, -32, 110, 64);
    ctx.strokeStyle = thimbleHighlight ? '#7dd3fc' : '#38bdf8';
    ctx.lineWidth = thimbleHighlight ? 3 : 2;
    ctx.strokeRect(thimbleX, -32, 110, 64);

    // Animated rotating thimble graduations
    const rotOffset = ((this.readingMm * 2) % 1) * 16;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1;
    for (let gy = -24 + (rotOffset % 8); gy <= 24; gy += 8) {
      ctx.beginPath();
      ctx.moveTo(thimbleX + 6, gy);
      ctx.lineTo(thimbleX + 24, gy);
      ctx.stroke();
    }

    // Adjustable Micrometer Dial
    const dialCx = thimbleX + 55;
    const dialCy = 0;
    const dialHighlight = this.hoveredPart === 'dial' || this.activePart === 'dial';
    const dialAngle = (this.readingMm % 0.5) * Math.PI * 4;

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(dialCx, dialCy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dialHighlight ? '#fbbf24' : '#94a3b8';
    ctx.lineWidth = dialHighlight ? 2.5 : 1.5;
    ctx.stroke();

    // Dial indicator needle
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dialCx, dialCy);
    ctx.lineTo(
      dialCx + Math.cos(dialAngle) * 16,
      dialCy + Math.sin(dialAngle) * 16
    );
    ctx.stroke();

    // Ratchet Stop
    const ratchetHighlight =
      this.hoveredPart === 'ratchet' || this.activePart === 'ratchet';
    ctx.fillStyle = ratchetHighlight ? '#64748b' : '#475569';
    ctx.fillRect(thimbleX + 110, -16, 26, 32);
    ctx.strokeStyle = ratchetHighlight ? '#f8fafc' : '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(thimbleX + 110, -16, 26, 32);

    ctx.restore();
  }
}
