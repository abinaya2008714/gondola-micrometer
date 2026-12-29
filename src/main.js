import { GameState } from './state/GameState.js';
import { GameEngine } from './engine/GameEngine.js';

const canvas = document.getElementById('gameCanvas');
const targetValueEl = document.getElementById('target-value');
const currentReadingEl = document.getElementById('current-reading');
const calibratedValueEl = document.getElementById('calibrated-value');
const screwRotationEl = document.getElementById('screw-rotation');
const bridgeStatusEl = document.getElementById('bridge-status');
const scoreValueEl = document.getElementById('score-value');
const feedbackBannerEl = document.getElementById('feedback-banner');
const btnCheck = document.getElementById('btn-check');
const btnReset = document.getElementById('btn-reset');

const state = new GameState();
const engine = new GameEngine({ canvas, state });

state.subscribe((snapshot) => {
  const calibrated = snapshot.readingMm + snapshot.calibrationOffsetMm;
  const screwDeg = Math.round(snapshot.readingMm * 720); // 0.50 mm pitch = 360 deg
  const diff = snapshot.targetMm - calibrated;
  const isAligned = Math.abs(diff) <= snapshot.toleranceMm;

  targetValueEl.textContent = `${snapshot.targetMm.toFixed(2)} mm`;
  currentReadingEl.textContent = `${snapshot.readingMm.toFixed(2)} mm`;
  calibratedValueEl.textContent = `${calibrated.toFixed(2)} mm`;
  screwRotationEl.textContent = `${screwDeg}°`;
  bridgeStatusEl.textContent = isAligned
    ? 'ALIGNED'
    : diff > 0
      ? 'LOWER BRIDGE'
      : 'RAISE BRIDGE';
  bridgeStatusEl.className = isAligned
    ? 'stat-value status-badge aligned'
    : 'stat-value status-badge';
  scoreValueEl.textContent = String(snapshot.score);

  if (snapshot.feedback) {
    feedbackBannerEl.textContent = snapshot.feedback.message;
    feedbackBannerEl.className = `feedback-banner ${snapshot.feedback.type}`;
  } else {
    feedbackBannerEl.className = 'feedback-banner hidden';
  }
});

btnCheck.addEventListener('click', () => engine.checkReading());
btnReset.addEventListener('click', () => engine.reset());

engine.start();
