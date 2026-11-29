// Screenshot staging: ?shot=title|play|dimmed|dusk|breath (with &seed=N)
// paints one exact scene instead of running the loop, then sets
// window.__shotReady so the screenshot tool knows the frame is done.
// These are real renders of the game's own code, never edited.

import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { BREATH_IN_SECONDS, BREATH_OUT_SECONDS } from './config.js';

export function stageShot(state, shot) {
  const { puzzle, breath, titlePuzzle } = state;
  state.screen = SCREEN_TITLE;
  state.dim = 0;
  state.verseCount = 0;
  state.verseAlpha = [1, 1, 1, 1, 1];
  state.hintAlpha = 1;

  if (shot === 'title') {
    state.screen = SCREEN_TITLE;
    titlePuzzle.setTheta(0.7);
  } else if (shot === 'play') {
    state.screen = SCREEN_PLAY;
    // One star already home, the second near its home: the puzzle mid-turn.
    puzzle.stageSettled(1);
    puzzle.setTheta(2.05);
    state.dim = 0.2;
    state.verseCount = 1;
  } else if (shot === 'dimmed') {
    state.screen = SCREEN_PLAY;
    puzzle.stageSettled(3);
    puzzle.setTheta(4.4);
    state.dim = 0.6;
    state.verseCount = 3;
    state.hintAlpha = 0;
  } else if (shot === 'dusk') {
    state.screen = SCREEN_PLAY;
    puzzle.stageSettled(5);
    puzzle.setTheta(5.8);
    state.dim = 1;
    state.verseCount = 5;
    state.hintAlpha = 0;
  } else if (shot === 'breath') {
    state.screen = SCREEN_BREATH;
    puzzle.stageSettled(5);
    state.dim = 1;
    state.verseCount = 5;
    state.hintAlpha = 0;
    // Mid-second breath, circle half-grown on an inhale.
    breath.seek(BREATH_IN_SECONDS + BREATH_OUT_SECONDS + BREATH_IN_SECONDS * 0.55);
  }
  // Paint twice so every eased value lands, then signal readiness.
  state.paint(0.5);
  state.paint(0.5);
  window.__shotReady = true;
}
