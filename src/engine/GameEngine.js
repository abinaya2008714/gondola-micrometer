import { Micrometer } from '../entities/Micrometer.js';
import { GondolaScene } from '../entities/GondolaScene.js';
import { CollisionSystem } from '../physics/CollisionSystem.js';
import { SoundManager } from '../audio/SoundManager.js';

export class GameEngine {
  constructor({ canvas, state }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = state;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.isDragging = false;
    this.lastPointerX = 0;
    this.activeKeys = new Set();

    this.rafId = null;
    this.lastFrameTime = 0;
    this._feedbackTimer = null;

    this.scene = new GondolaScene();
    this.micrometer = new Micrometer();
    this.sound = new SoundManager();

    this._bindEvents();
    this._observeResize();
    this.nextChallenge();
  }

  _observeResize() {
    const parent = this.canvas.parentElement;
    if (typeof ResizeObserver !== 'undefined' && parent) {
      this._resizeObserver = new ResizeObserver(() => this._resize());
      this._resizeObserver.observe(parent);
    }
    window.addEventListener('resize', () => this._resize());
    this._resize();
  }

  _resize() {
    const parent = this.canvas.parentElement;
    const rect = parent
      ? parent.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.sound.startAmbience();
      if (this.state.getState().status !== 'playing') return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      const mirrorIdx = this.scene.hitTestMirrorSwitch(
        px,
        py,
        this.width,
        this.height
      );
      if (mirrorIdx !== -1) {
        const angle = this.scene.toggleMirror(mirrorIdx);
        this.sound.playSwitchToggle();
        this._showFeedback(
          `Mirror ${mirrorIdx + 1} rotated +45° to ${angle}° — reflection normal updated.`,
          'success'
        );
        return;
      }

      const hit = this.micrometer.hitTest(px, py, this.width, this.height);

      if (hit === 'lockSwitch') {
        const isLocked = this.micrometer.toggleLock();
        this.sound.playSwitchToggle();
        this.state.setState({ isLocked });
        this._showFeedback(
          isLocked ? 'Spindle locked' : 'Spindle unlocked',
          isLocked ? 'error' : 'success'
        );
        return;
      }

      if (hit === 'ratchet') {
        if (this.micrometer.adjustMm(0.01)) {
          const reading = this.micrometer.getReadingMm();
          this.sound.playDialTick();
          this.state.setState({ readingMm: reading });
          this._showFeedback(
            `Ratchet +0.01 mm (${Math.round(reading * 720)}° screw rotation).`,
            'success'
          );
        }
        return;
      }

      this.micrometer.activePart = hit || 'thimble';
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (!this.isDragging) {
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const hit = this.micrometer.hitTest(px, py, this.width, this.height);
        const mirrorHit =
          this.scene.hitTestMirrorSwitch(px, py, this.width, this.height) !== -1;
        this.micrometer.hoveredPart = hit;
        this.canvas.style.cursor = hit || mirrorHit ? 'pointer' : 'grab';
        return;
      }

      const dx = e.clientX - this.lastPointerX;
      this.lastPointerX = e.clientX;
      const sensitivity = this.micrometer.activePart === 'dial' ? 0.5 : 1;
      if (this.micrometer.adjustByPixels(dx * sensitivity)) {
        this.state.setState({ readingMm: this.micrometer.getReadingMm() });
      }
    });

    const endDrag = (e) => {
      this.isDragging = false;
      this.micrometer.activePart = null;
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (this.state.getState().status !== 'playing') return;
        const step = e.deltaY > 0 ? -0.01 : 0.01;
        this.micrometer.adjustMm(step);
        this.state.setState({ readingMm: this.micrometer.getReadingMm() });
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        this.activeKeys.add(e.key);
      } else if (e.key === 'Enter') {
        this.checkReading();
      } else if (e.key === 'r' || e.key === 'R') {
        this.reset();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.activeKeys.delete(e.key);
    });

    window.addEventListener('blur', () => {
      this.activeKeys.clear();
      this.isDragging = false;
    });
  }

  nextChallenge() {
    const { level } = this.state.getState();
    let nodes;
    if (level === 1) {
      nodes = [12.5];
    } else if (level === 2) {
      nodes = [
        Number(((Math.floor(Math.random() * 600) + 200) * 0.01).toFixed(2)),
        Number(((Math.floor(Math.random() * 600) + 900) * 0.01).toFixed(2)),
        Number(((Math.floor(Math.random() * 700) + 1600) * 0.01).toFixed(2)),
      ];
    } else if (level === 3) {
      nodes = [
        Number(((Math.floor(Math.random() * 400) + 150) * 0.01).toFixed(2)),
        Number(((Math.floor(Math.random() * 400) + 700) * 0.01).toFixed(2)),
        Number(((Math.floor(Math.random() * 400) + 1300) * 0.01).toFixed(2)),
        Number(((Math.floor(Math.random() * 500) + 1900) * 0.01).toFixed(2)),
      ];
    } else {
      nodes = [
        Number(((Math.floor(Math.random() * 350) + 150) * 0.01).toFixed(2)),
        Number(((Math.floor(Math.random() * 350) + 600) * 0.01).toFixed(2)),
        Number(((Math.floor(Math.random() * 350) + 1050) * 0.01).toFixed(2)),
        Number(((Math.floor(Math.random() * 350) + 1500) * 0.01).toFixed(2)),
        Number(((Math.floor(Math.random() * 450) + 1950) * 0.01).toFixed(2)),
      ];
    }

    this.state.setState({
      calibrationNodes: nodes,
      nodeIndex: 0,
      targetMm: nodes[0],
      readingMm: this.micrometer.getReadingMm(),
    });
  }

  checkReading() {
    const {
      targetMm,
      toleranceMm,
      score,
      streak,
      failedAttempts,
      level,
      calibrationNodes,
      nodeIndex,
    } = this.state.getState();
    const current = this.micrometer.getReadingMm();
    const diff = Math.abs(current - targetMm);

    if (diff <= toleranceMm) {
      const nextStreak = streak + 1;
      const accuracyBonus = diff === 0 ? 150 : 100;
      const streakBonus = Math.min(nextStreak * 25, 150);
      const marbleBonus = this.scene.marbles.length * 15;
      const nextNode = nodeIndex + 1;

      if (nextNode < calibrationNodes.length) {
        const gained = accuracyBonus + streakBonus + marbleBonus;
        this.sound.playCalibrationSuccess();
        this.state.setState({
          score: score + gained,
          streak: nextStreak,
          nodeIndex: nextNode,
          targetMm: calibrationNodes[nextNode],
        });
        this._showFeedback(
          `Node ${nextNode}/${calibrationNodes.length} calibrated! (+${gained} pts)`,
          'success'
        );
      } else {
        const flawlessBonus = failedAttempts === 0 ? 200 : 0;
        const gained = accuracyBonus + streakBonus + marbleBonus + flawlessBonus;
        const isFinalLevel = level >= 5;
        this.sound.playLevelComplete();

        this.state.setState({
          score: score + gained,
          streak: nextStreak,
          failedAttempts: 0,
          level: isFinalLevel ? 5 : level + 1,
          tutorialStep: 0,
          status: isFinalLevel ? 'won' : 'playing',
        });

        if (!isFinalLevel) {
          const flawlessTag = flawlessBonus > 0 ? ' [Flawless +200]' : '';
          this._showFeedback(
            `Level ${level} complete! (+${gained} pts)${flawlessTag}`,
            'success'
          );
          this.nextChallenge();
        }
      }
    } else {
      const nextFails = failedAttempts + 1;
      const { maxFailedAttempts } = this.state.getState();
      if (nextFails >= maxFailedAttempts) {
        this.state.setState({
          streak: 0,
          failedAttempts: nextFails,
          status: 'lost',
        });
        return;
      }
      this.state.setState({
        streak: 0,
        failedAttempts: nextFails,
      });
      const direction =
        current < targetMm
          ? 'Open the thimble (turn right / +)'
          : 'Close the thimble (turn left / -)';
      const windNote =
        Math.abs(this.scene.windForce) > 0.7
          ? ' Watch crosswind cable sway!'
          : '';
      this._showFeedback(
        `Off by ${diff.toFixed(2)} mm (${current.toFixed(2)} vs ${targetMm.toFixed(2)} mm). ${direction}.${windNote}`,
        'error'
      );
    }
  }

  releaseMarble() {
    this.scene.releaseMarble(this.width);
  }

  startLevel(level = 1) {
    this.micrometer.isLocked = false;
    this.micrometer.setReadingMm(0);
    this.scene.resetComponents();
    this.state.setState({
      status: 'playing',
      level,
      tutorialStep: level === 1 ? 1 : 0,
      failedAttempts: 0,
      isLocked: false,
      readingMm: 0,
      feedback: null,
    });
    this.nextChallenge();
  }

  restartGame() {
    this.micrometer.isLocked = false;
    this.micrometer.setReadingMm(0);
    this.scene.resetComponents();
    this.state.setState({
      status: 'playing',
      level: 1,
      tutorialStep: 1,
      score: 0,
      streak: 0,
      failedAttempts: 0,
      isLocked: false,
      readingMm: 0,
      feedback: null,
    });
    this.nextChallenge();
  }

  reset() {
    this.micrometer.isLocked = false;
    this.micrometer.setReadingMm(0);
    this.scene.resetComponents();
    this.state.setState({
      isLocked: false,
      readingMm: this.micrometer.getReadingMm(),
      feedback: null,
    });
    clearTimeout(this._feedbackTimer);
  }

  _showFeedback(message, type) {
    this.state.setState({ feedback: { message, type } });
    clearTimeout(this._feedbackTimer);
    this._feedbackTimer = setTimeout(() => {
      this.state.setState({ feedback: null });
    }, 2500);
  }

  start() {
    if (this.rafId !== null) return;
    this.lastFrameTime = performance.now();
    const loop = (now) => {
      const dt = Math.min((now - this.lastFrameTime) / 1000, 0.05);
      this.lastFrameTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  update(dt) {
    const { targetMm, toleranceMm, status, level, tutorialStep } =
      this.state.getState();
    const readingMm = this.micrometer.getReadingMm();

    this.scene.setMicrometerReading(readingMm, targetMm, toleranceMm);
    // Calm mountain tramway in Level 1, stronger crosswinds in Level 4, strong sway in Level 5+
    const windScale =
      level === 1 ? 0.25 : level >= 5 ? 2.1 : level === 4 ? 1.65 : 1;
    this.scene.update(dt, windScale, level);
    this.sound.setWindIntensity(this.scene.windForce);
    this._updateMarbles(dt);

    if (level === 1 && tutorialStep > 0) {
      const isAligned = Math.abs(readingMm - targetMm) <= toleranceMm;
      if (isAligned && tutorialStep !== 3) {
        this.state.setState({ tutorialStep: 3 });
      } else if (!isAligned && readingMm > 0 && tutorialStep === 1) {
        this.state.setState({ tutorialStep: 2 });
      }
    }

    if (status !== 'playing') return;

    let dir = 0;
    if (this.activeKeys.has('ArrowRight') || this.activeKeys.has('ArrowUp')) dir += 1;
    if (this.activeKeys.has('ArrowLeft') || this.activeKeys.has('ArrowDown')) dir -= 1;

    if (dir !== 0) {
      const speedMmPerSec = 1.5;
      this.micrometer.adjustMm(dir * speedMmPerSec * dt);
      const readingMm = this.micrometer.getReadingMm();
      if (readingMm !== this.state.getState().readingMm) {
        this.state.setState({ readingMm });
      }
    }
  }

  _updateMarbles(dt) {
    const gravity = 320;
    const { floorY, rects, sheaves, mirrors } = this.scene.getColliders(
      this.width,
      this.height
    );

    for (const marble of this.scene.marbles) {
      marble.vx += this.scene.windForce * 45 * dt;
      marble.vy += gravity * dt;
      marble.x += marble.vx * dt;
      marble.y += marble.vy * dt;
      marble.angle = (marble.angle || 0) + (marble.vx / marble.r) * dt;

      for (const rect of rects) {
        const hit = CollisionSystem.resolveRect(marble, rect);
        // Apply momentum boost on aligned narrow bridge (last rect in rects)
        if (hit && rect === rects[rects.length - 1]) {
          if (this.scene.isBridgeAligned) {
            const minCruise = 110;
            if (Math.abs(marble.vx) < minCruise) {
              marble.vx = (marble.vx >= 0 ? 1 : -1) * minCruise;
            }
          } else {
            marble.vx *= 0.96;
          }
        }
      }
      for (const sheave of sheaves) {
        CollisionSystem.resolveSheave(marble, sheave);
      }
      for (const mirror of mirrors) {
        if (CollisionSystem.resolveMirror(marble, mirror)) {
          this.scene.mirrorFlashes[mirror.index] = 1;
          this.sound.playMarbleBounce();
        }
      }
      CollisionSystem.resolveBoundary(marble, this.width, this.height, floorY);
    }
  }

  render() {
    const { ctx, width, height } = this;
    const { targetMm } = this.state.getState();

    ctx.clearRect(0, 0, width, height);
    this.scene.render(ctx, width, height);
    this.micrometer.render(ctx, width, height, targetMm);
  }
}
