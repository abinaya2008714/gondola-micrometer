export class Micrometer {
  constructor() {
    this.minMm = 0;
    this.maxMm = 25;
    this.readingMm = 0;
  }

  getReadingMm() {
    return Number(this.readingMm.toFixed(2));
  }

  setReadingMm(mm) {
    this.readingMm = Math.max(this.minMm, Math.min(this.maxMm, mm));
  }

  adjustMm(deltaMm) {
    this.setReadingMm(this.readingMm + deltaMm);
  }

  adjustByPixels(dx) {
    // 10 pixels of drag ~ 0.10 mm
    this.adjustMm(dx * 0.01);
  }

  render(ctx, width, height, targetMm) {
    const cx = width * 0.5;
    const cy = height * 0.54;
    const scale = Math.min(width / 900, height / 520, 1.25);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Target workpiece between anvil and spindle
    const pxPerMm = 7;
    const gapWidth = this.readingMm * pxPerMm;
    const targetWidth = targetMm * pxPerMm;

    // Anvil (left)
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-230, -18, 30, 36);

    // Workpiece (gondola bearing pin)
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-200, -14, targetWidth, 28);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-200, -14, targetWidth, 28);

    // Spindle (moves right as reading increases)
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

    // Thimble (slides with readingMm)
    const thimbleX = 30 + gapWidth;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(thimbleX, -32, 110, 64);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(thimbleX, -32, 110, 64);

    // Ratchet knob
    ctx.fillStyle = '#475569';
    ctx.fillRect(thimbleX + 110, -16, 26, 32);

    ctx.restore();
  }
}
