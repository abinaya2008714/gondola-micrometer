import { GameEngine } from './engine/GameEngine.js';

const canvas = document.getElementById('gameCanvas');
const targetValueEl = document.getElementById('target-value');
const currentReadingEl = document.getElementById('current-reading');
const scoreValueEl = document.getElementById('score-value');
const feedbackBannerEl = document.getElementById('feedback-banner');
const btnCheck = document.getElementById('btn-check');
const btnReset = document.getElementById('btn-reset');

const engine = new GameEngine({
  canvas,
  ui: {
    targetValueEl,
    currentReadingEl,
    scoreValueEl,
    feedbackBannerEl,
  },
});

btnCheck.addEventListener('click', () => engine.checkReading());
btnReset.addEventListener('click', () => engine.reset());

engine.start();
