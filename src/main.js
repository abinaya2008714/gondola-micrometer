import { GameState } from './state/GameState.js';
import { GameEngine } from './engine/GameEngine.js';

const canvas = document.getElementById('gameCanvas');
const targetValueEl = document.getElementById('target-value');
const currentReadingEl = document.getElementById('current-reading');
const scoreValueEl = document.getElementById('score-value');
const feedbackBannerEl = document.getElementById('feedback-banner');
const btnCheck = document.getElementById('btn-check');
const btnReset = document.getElementById('btn-reset');

const state = new GameState();
const engine = new GameEngine({ canvas, state });

state.subscribe((snapshot) => {
  targetValueEl.textContent = `${snapshot.targetMm.toFixed(2)} mm`;
  currentReadingEl.textContent = `${snapshot.readingMm.toFixed(2)} mm`;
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
