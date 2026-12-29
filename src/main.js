import { GameState } from './state/GameState.js';
import { GameEngine } from './engine/GameEngine.js';

const canvas = document.getElementById('gameCanvas');
const levelValueEl = document.getElementById('level-value');
const targetValueEl = document.getElementById('target-value');
const currentReadingEl = document.getElementById('current-reading');
const calibratedValueEl = document.getElementById('calibrated-value');
const screwRotationEl = document.getElementById('screw-rotation');
const bridgeStatusEl = document.getElementById('bridge-status');
const marblePosEl = document.getElementById('marble-pos');
const windIntensityEl = document.getElementById('wind-intensity');
const progressBarEl = document.getElementById('progress-bar');
const scoreValueEl = document.getElementById('score-value');
const feedbackBannerEl = document.getElementById('feedback-banner');
const tutorialCardEl = document.getElementById('tutorial-card');
const tutorialTextEl = document.getElementById('tutorial-text');
const endModalEl = document.getElementById('end-modal');
const endTitleEl = document.getElementById('end-title');
const endMessageEl = document.getElementById('end-message');
const endSummaryEl = document.getElementById('end-summary');
const btnRestart = document.getElementById('btn-restart');
const mainMenuEl = document.getElementById('main-menu');
const btnPlay = document.getElementById('btn-play');
const btnInstructions = document.getElementById('btn-instructions');
const btnMenuRestart = document.getElementById('btn-menu-restart');
const instructionsPanelEl = document.getElementById('instructions-panel');
const levelBtns = document.querySelectorAll('.level-btn');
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
      ? ` (${snapshot.nodeIndex + 1}/${snapshot.calibrationNodes.length})`
      : '';
  levelValueEl.textContent = `${Math.min(snapshot.level, 5)} / 5`;
  targetValueEl.textContent = `${snapshot.targetMm.toFixed(2)} mm${nodeLabel}`;
  const progressPct = Math.round(
    (snapshot.nodeIndex / Math.max(1, snapshot.calibrationNodes.length)) * 100
  );
  progressBarEl.style.width = `${progressPct}%`;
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

  if (snapshot.status === 'won' || snapshot.status === 'lost') {
    endModalEl.className = 'modal-overlay';
    const won = snapshot.status === 'won';
    endTitleEl.textContent = won
      ? 'All 5 Tramway Levels Calibrated!'
      : 'Calibration Failed';
    endMessageEl.textContent = won
      ? 'You mastered metric micrometer readings, 45° mirror deflections, and crosswind bridge alignment.'
      : `You reached ${snapshot.failedAttempts}/${snapshot.maxFailedAttempts} failed calibration attempts.`;
    endSummaryEl.innerHTML = `
      <div><strong>Final Score:</strong> ${snapshot.score} pts</div>
      <div><strong>Level Reached:</strong> ${snapshot.level} / 5</div>
      <div><strong>Failed Attempts:</strong> ${snapshot.failedAttempts}</div>
      <div><strong>Key Takeaway:</strong> 1 full thimble revolution = 0.50 mm (360°).</div>
    `;
  } else {
    endModalEl.className = 'modal-overlay hidden';
  }

  mainMenuEl.className =
    snapshot.status === 'menu' ? 'modal-overlay' : 'modal-overlay hidden';
});

btnPlay.addEventListener('click', () => engine.startLevel(1));
btnInstructions.addEventListener('click', () => {
  instructionsPanelEl.classList.toggle('hidden');
});
btnMenuRestart.addEventListener('click', () => engine.restartGame());
for (const btn of levelBtns) {
  btn.addEventListener('click', () => {
    const lvl = Number(btn.dataset.level) || 1;
    engine.startLevel(lvl);
  });
}
btnRestart.addEventListener('click', () => engine.restartGame());
btnRelease.addEventListener('click', () => engine.releaseMarble());
btnCheck.addEventListener('click', () => engine.checkReading());
btnReset.addEventListener('click', () => engine.reset());

// Lightweight telemetry poll for live marble position & wind intensity
setInterval(() => {
  const leadMarble = engine.scene.marbles[0];
  if (leadMarble) {
    marblePosEl.textContent = `${Math.round(leadMarble.x)}, ${Math.round(leadMarble.y)}`;
  }
  const windPct = Math.round(Math.abs(engine.scene.windForce) * 100);
  const windDir = engine.scene.windForce >= 0 ? '→' : '←';
  windIntensityEl.textContent = `${windDir} ${windPct}%`;
}, 100);

engine.start();
