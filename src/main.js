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
const tutorialCardEl = document.getElementById('tutorial-card');
const tutorialTextEl = document.getElementById('tutorial-text');
const btnRelease = document.getElementById('btn-release');
const btnCheck = document.getElementById('btn-check');
const btnReset = document.getElementById('btn-reset');

const state = new GameState();
const engine = new GameEngine({ canvas, state });

state.subscribe((snapshot) => {
  const calibrated = snapshot.readingMm + snapshot.calibrationOffsetMm;
  const screwDeg = Math.round(snapshot.readingMm * 720); // 0.50 mm pitch = 360 deg
  const diff = snapshot.targetMm - calibrated;
  const isAligned = Math.abs(diff) <= snapshot.toleranceMm;

  const nodeLabel =
    snapshot.calibrationNodes.length > 1
      ? ` (Node ${snapshot.nodeIndex + 1}/${snapshot.calibrationNodes.length})`
      : '';
  targetValueEl.textContent = `${snapshot.targetMm.toFixed(2)} mm${nodeLabel}`;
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

  if (snapshot.level === 1 && snapshot.tutorialStep > 0) {
    tutorialCardEl.className = 'tutorial-card';
    const steps = {
      1: 'Step 1: Drag the Screw Thimble (or use Arrow Keys / Wheel) to move the spindle.',
      2: `Step 2: Adjust until the bridge status turns ALIGNED (${snapshot.targetMm.toFixed(2)} mm).`,
      3: 'Step 3: Bridge aligned! Click Check Reading (or press Enter) to complete Level 1.',
    };
    tutorialTextEl.textContent = steps[snapshot.tutorialStep] || '';
  } else {
    tutorialCardEl.className = 'tutorial-card hidden';
  }
});

btnRelease.addEventListener('click', () => engine.releaseMarble());
btnCheck.addEventListener('click', () => engine.checkReading());
btnReset.addEventListener('click', () => engine.reset());

engine.start();
