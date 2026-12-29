export class GameState {
  constructor() {
    this._state = {
      status: 'menu', // 'menu' | 'playing' | 'paused' | 'won' | 'lost'
      level: 1,
      tutorialStep: 1, // 1: adjust thimble, 2: align bridge, 3: check reading, 0: complete
      calibrationNodes: [12.5],
      nodeIndex: 0,
      score: 0,
      streak: 0,
      failedAttempts: 0,
      maxFailedAttempts: 5,
      targetMm: 0,
      readingMm: 0,
      calibrationOffsetMm: 0,
      toleranceMm: 0.01,
      isLocked: false,
      feedback: null, // { message: string, type: 'success' | 'error' } | null
    };
    this._listeners = new Set();
  }

  getState() {
    return { ...this._state };
  }

  setState(patch) {
    this._state = { ...this._state, ...patch };
    this._notify();
  }

  subscribe(listener) {
    this._listeners.add(listener);
    listener(this.getState());
    return () => this._listeners.delete(listener);
  }

  _notify() {
    const snapshot = this.getState();
    for (const listener of this._listeners) {
      listener(snapshot);
    }
  }
}
