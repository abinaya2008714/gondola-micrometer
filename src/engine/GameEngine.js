import { Micrometer } from '../entities/Micrometer.js';
import { GondolaScene } from '../entities/GondolaScene.js';

export class GameEngine {
  constructor({ canvas, ui }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ui = ui;

    this.width = 0;
    this.height = 0;
    this.score = 0;
    this.targetMm = 0;
    this.isDragging = false;
    this.lastPointerX = 0;
    this.rafId = null;

    this.scene = new GondolaScene();
    this.micrometer = new Micrometer();

    this._bindEvents();
    this._resize();
    this.nextChallenge();
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._resize());

    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointerX;
      this.lastPointerX = e.clientX;
      this.micrometer.adjustByPixels(dx);
      this._updateReadingUI();
    });

    this.canvas.addEventListener('pointerup', (e) => {
      this.isDragging = false;
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const step = e.deltaY > 0 ? -0.01 : 0.01;
        this.micrometer.adjustMm(step);
        this._updateReadingUI();
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        this.micrometer.adjustMm(0.01);
        this._updateReadingUI();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        this.micrometer.adjustMm(-0.01);
        this._updateReadingUI();
      }
    });
  }

  _resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.floor(rect.width * dpr);
    this.canvas.height = Math.floor(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  nextChallenge() {
    // Generate a target between 1.00 mm and 20.00 mm in 0.01 mm steps
    const steps = Math.floor(Math.random() * 1900) + 100;
    this.targetMm = Number((steps * 0.01).toFixed(2));
    this.ui.targetValueEl.textContent = `${this.targetMm.toFixed(2)} mm`;
    this._updateReadingUI();
  }

  checkReading() {
    const current = this.micrometer.getReadingMm();
    const diff = Math.abs(current - this.targetMm);

    if (diff <= 0.01) {
      this.score += 100;
      this.ui.scoreValueEl.textContent = String(this.score);
      this._showFeedback(`Exact match! ${current.toFixed(2)} mm (+100 pts)`, 'success');
      this.nextChallenge();
    } else {
      this._showFeedback(
        `Off by ${diff.toFixed(2)} mm. Adjust the thimble and try again.`,
        'error'
      );
    }
  }

  reset() {
    this.micrometer.setReadingMm(0);
    this._updateReadingUI();
    this._hideFeedback();
  }

  _updateReadingUI() {
    this.ui.currentReadingEl.textContent = `${this.micrometer.getReadingMm().toFixed(2)} mm`;
  }

  _showFeedback(message, type) {
    const el = this.ui.feedbackBannerEl;
    el.textContent = message;
    el.className = `feedback-banner ${type}`;
    clearTimeout(this._feedbackTimer);
    this._feedbackTimer = setTimeout(() => this._hideFeedback(), 2500);
  }

  _hideFeedback() {
    this.ui.feedbackBannerEl.className = 'feedback-banner hidden';
  }

  start() {
    const loop = () => {
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  render() {
    const { ctx, width, height } = this;
    ctx.clearRect(0, 0, width, height);

    this.scene.render(ctx, width, height);
    this.micrometer.render(ctx, width, height, this.targetMm);
  }
}
