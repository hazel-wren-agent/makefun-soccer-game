// Canvas renderer: striped pitch, goals, scoreboard with clock, players as
// numbered shirts with a direction tick, the ball with a soft shadow, and
// overlay panels for title, countdown, goals and full time.

import { FIELD, FONT, MATCH, PALETTE } from './config.js';
import { PHASE_COUNTDOWN, PHASE_GOAL, PHASE_OVER, PHASE_PLAY, PHASE_TITLE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx) {
  const { width: W, height: H, marginX: mx, marginY: my } = FIELD;
  ctx.fillStyle = PALETTE.night;
  ctx.fillRect(0, 0, W, H);
  // Mowing stripes.
  const stripes = 10;
  const sw = (W - mx * 2) / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.pitchA : PALETTE.pitchB;
    ctx.fillRect(mx + i * sw, my, sw + 1, H - my * 2);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(mx, my, W - mx * 2, H - my * 2);
  ctx.beginPath();
  ctx.moveTo(W / 2, my);
  ctx.lineTo(W / 2, H - my);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Boxes.
  ctx.strokeRect(mx, H / 2 - 150, 108, 300);
  ctx.strokeRect(W - mx - 108, H / 2 - 150, 108, 300);
  ctx.strokeRect(mx, H / 2 - 78, 44, 156);
  ctx.strokeRect(W - mx - 44, H / 2 - 78, 44, 156);
  // Goals.
  for (const side of [0, 1]) {
    const gx = side === 0 ? mx - FIELD.goalDepth : W - mx;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(gx, H / 2 - FIELD.goalWidth / 2, FIELD.goalDepth, FIELD.goalWidth);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, H / 2 - FIELD.goalWidth / 2, FIELD.goalDepth, FIELD.goalWidth);
  }
}

function drawPlayer(ctx, p, isActive, time) {
  const bob = Math.sin(time * 10 + p.jitter) * (Math.hypot(p.vx, p.vy) > 20 ? 1.6 : 0.4);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 15, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isActive) {
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 16, 22, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = p.side === 0 ? PALETTE.home : PALETTE.away;
  if (p.role === 'GK') ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = p.side === 0 ? PALETTE.homeDark : PALETTE.awayDark;
  ctx.stroke();
  // Direction tick.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y + bob);
  ctx.lineTo(p.x + p.face * 13, p.y + bob);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.index + 1), p.x, p.y + bob - 1);
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 9, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 6, ball.y - 5, 2.4, 0, Math.PI * 2);
  ctx.arc(ball.x + 6, ball.y + 5, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function clockText(clock) {
  const s = Math.max(0, Math.ceil(clock));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawScoreboard(ctx, state) {
  const W = FIELD.width;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, W / 2 - 230, 8, 460, 46, 12);
  ctx.fill();
  ctx.font = `700 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.home;
  ctx.fillText('COMETS', W / 2 - 128, 32);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${state.score[0]}  -  ${state.score[1]}`, W / 2, 32);
  ctx.fillStyle = PALETTE.away;
  ctx.fillText('WAVES', W / 2 + 128, 32);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(clockText(state.clock), W / 2 + 196, 32);
}

function panel(ctx, title, lines, accent) {
  const W = FIELD.width;
  const H = FIELD.height;
  ctx.fillStyle = 'rgba(5,12,22,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, W / 2 - 330, H / 2 - 150, 660, 300, 20);
  ctx.fill();
  ctx.strokeStyle = accent || PALETTE.accent;
  ctx.lineWidth = 3;
  roundRect(ctx, W / 2 - 330, H / 2 - 150, 660, 300, 20);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 52px ${FONT}`;
  ctx.fillText(title, W / 2, H / 2 - 84);
  ctx.font = `400 22px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  lines.forEach((line, i) => ctx.fillText(line, W / 2, H / 2 - 26 + i * 34));
}

export function draw(ctx, state, screen) {
  drawPitch(ctx);
  for (const team of state.teams) for (const p of team) drawPlayer(ctx, p, p === state.active && state.phase === PHASE_PLAY, state.time);
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state);

  if (screen === SCREEN_TITLE || state.phase === PHASE_TITLE) {
    panel(ctx, 'STARLIGHT STRIKERS', [
      'Five-a-side under the floodlights: Comets (you) vs Waves.',
      'Move WASD / arrows · Sprint Shift · Pass J · Shoot K',
      'Click the pitch to shoot toward that spot.',
      `First to the final whistle wins — ${MATCH.seconds / 60} minute match.`,
      'Press Enter or click to kick off!',
    ]);
    return;
  }
  if (state.phase === PHASE_COUNTDOWN) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 110px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(1, Math.ceil(state.phaseT))), FIELD.width / 2, FIELD.height / 2 - 90);
  }
  if (state.phase === PHASE_GOAL) {
    ctx.fillStyle = state.lastScorer === 0 ? PALETTE.accent : '#7dd3fc';
    ctx.font = `800 84px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('GOAL!', FIELD.width / 2, FIELD.height / 2 - 100);
    ctx.font = `600 26px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(state.banner, FIELD.width / 2, FIELD.height / 2 - 56);
  }
  if (screen === SCREEN_OVER || state.phase === PHASE_OVER) {
    const [a, b] = state.score;
    const title = a > b ? 'YOU WIN!' : a < b ? 'WAVES WIN' : 'A DRAW';
    panel(ctx, 'FULL TIME', [
      `Comets ${a} — ${b} Waves`,
      title,
      a > b ? 'The floodlights are yours tonight. Well played!' : a < b ? 'The Waves take it — run it back and get revenge.' : 'Dead level. One more match to split them?',
      'Press Enter or click to play again.',
    ], a > b ? PALETTE.accent : '#7dd3fc');
  }
}
