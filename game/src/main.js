// Boot: canvas sizing, the fixed-step loop, sound triggers and the hidden
// status line for screen readers. With ?shot=<scene> the page stages one
// deterministic screenshot scene instead of live play.

import { FIELD, STEP } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld } from './world.js';
import { draw, SCREEN_PLAY } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fit() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', fit);
fit();

function toField(clientX, clientY) {
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const ox = (canvas.width - FIELD.width * scale) / 2;
  const oy = (canvas.height - FIELD.height * scale) / 2;
  return { x: (clientX * (window.devicePixelRatio > 1 ? 1 : 1) * (canvas.width / window.innerWidth) - ox) / scale, y: (clientY * (canvas.height / window.innerHeight) - oy) / scale };
}

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const world = createWorld(seed);
const input = createInput();
const audio = createAudio();
input.attachCanvas(canvas, toField);

const shotName = params.get('shot');
let shotScreen = null;
if (shotName) {
  shotScreen = stageShot(shotName, world).screen;
}

let lastStatus = '';
function announce(state) {
  const text = `${state.phase} Comets ${state.score[0]} Waves ${state.score[1]} clock ${Math.max(0, Math.ceil(state.clock))}`;
  if (text !== lastStatus) { lastStatus = text; status.textContent = text; }
}

function playEvents(events) {
  for (const e of events) {
    if (e.type === 'kick') audio.kick();
    else if (e.type === 'pass') audio.pass();
    else if (e.type === 'goal') { audio.goal(); audio.whistle(1); }
    else if (e.type === 'whistle1') audio.whistle(1);
    else if (e.type === 'whistle3') audio.whistle(3);
    else if (e.type === 'bounce') audio.bounce();
  }
}

let acc = 0;
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let elapsed = (now - last) / 1000;
  last = now;
  if (elapsed > 0.25) elapsed = 0.25;
  if (shotName) {
    drawFrame();
    // Signal the screenshot harness that the staged scene is painted.
    window.__shotReady = true;
    return;
  }
  acc += elapsed;
  const polled = input.poll();
  if (polled.startPressed) audio.unlock();
  while (acc >= STEP) {
    const events = world.step(STEP, polled);
    playEvents(events);
    acc -= STEP;
    // One-shot inputs are consumed by the first step of the frame.
    polled.passPressed = false;
    polled.shootPressed = false;
    polled.startPressed = false;
    polled.clickShot = null;
  }
  drawFrame();
  announce(world.state);
}

function drawFrame() {
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#081120';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate((canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
  ctx.scale(scale, scale);
  draw(ctx, world.state, shotScreen || SCREEN_PLAY);
}

requestAnimationFrame(frame);
