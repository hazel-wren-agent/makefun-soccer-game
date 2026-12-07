// Screenshot scenes behind ?shot=start|play|end. Each scene runs the real
// simulation forward with a simple autopilot steering the home side, so the
// frame is what a real match looks like and the same seed gives the same
// frame every time.

import { STEP } from './config.js';
import { PHASE_OVER, PHASE_PLAY } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function autopilotInput(world) {
  const { state } = world;
  const ball = state.ball;
  const me = state.active || state.teams[0][3];
  const input = {
    moveX: 0, moveY: 0, sprint: false,
    passPressed: false, shootPressed: false, startPressed: false, clickShot: null,
  };
  const goalX = 1210;
  if (ball.owner === me) {
    input.moveX = goalX > me.x ? 1 : -1;
    input.moveY = Math.abs(ball.y - 360) > 30 ? Math.sign(360 - me.y) : 0;
    if (goalX - me.x < 320) input.shootPressed = true;
    else if (Math.random() < 0.004) input.passPressed = true;
  } else {
    const dx = ball.x - me.x;
    const dy = ball.y - me.y;
    const d = Math.hypot(dx, dy) || 1;
    input.moveX = dx / d;
    input.moveY = dy / d;
    input.sprint = d > 160;
  }
  return input;
}

export function stageShot(name, world) {
  const { state } = world;
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE };
  }
  world.startMatch();
  // Skip the countdown instantly for stills.
  state.phase = PHASE_PLAY;
  state.phaseT = 0;
  const seconds = name === 'play' ? 22 : 400;
  for (let i = 0; i < seconds / STEP; i += 1) {
    if (state.phase === PHASE_OVER) break;
    if (state.phase !== PHASE_PLAY && state.phase !== 'countdown') {
      // Fast-forward goal celebrations and countdowns.
      state.phaseT = Math.min(state.phaseT, STEP);
    }
    world.step(STEP, autopilotInput(world));
    if (name === 'end' && i * STEP > 100 && state.clock > 4 && state.phase === PHASE_PLAY) {
      // Only near the end of the run, jump close to full time so the end
      // frame shows the scoreline the long simulation actually produced.
      state.clock = 3;
    }
  }
  if (name === 'end') {
    if (state.phase !== PHASE_OVER) {
      state.phase = PHASE_OVER;
    }
    return { screen: SCREEN_OVER };
  }
  return { screen: SCREEN_PLAY };
}
