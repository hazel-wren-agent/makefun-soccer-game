// Starlight Strikers — the match simulation. Five-a-side: you steer the
// home player nearest the ball (a ring marks him), team-mates hold shape and
// make runs, the teal Waves press, pass and shoot back. A match runs from
// kick-off through goals and kick-off resets to the full-time whistle.

import { BALL, FIELD, KICK, MATCH, PLAYER, TEAM_HOME } from './config.js';

export const PHASE_TITLE = 'title';
export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_OVER = 'over';

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function makeTeam(side, rng) {
  return TEAM_HOME.map((spot, i) => {
    const x = side === 0 ? spot.x : 1 - spot.x;
    return {
      side,
      role: spot.role,
      homeX: x * FIELD.width,
      homeY: spot.y * FIELD.height,
      x: x * FIELD.width,
      y: spot.y * FIELD.height,
      vx: 0,
      vy: 0,
      face: side === 0 ? 1 : -1,
      kickCd: 0,
      tackleCd: 0,
      jitter: rng() * Math.PI * 2,
      index: i,
    };
  });
}

export function createWorld(seed) {
  const rng = mulberry(seed || 1);
  const state = {
    phase: PHASE_TITLE,
    clock: MATCH.seconds,
    phaseT: 0,
    score: [0, 0],
    ball: { x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0, owner: null },
    teams: [makeTeam(0, rng), makeTeam(1, rng)],
    active: null,
    lastScorer: -1,
    banner: '',
    events: [],
    time: 0,
  };
  state.active = state.teams[0][3];

  function kickoff(concededSide) {
    state.ball.x = FIELD.width / 2;
    state.ball.y = FIELD.height / 2;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.owner = null;
    for (const team of state.teams) {
      for (const p of team) {
        p.x = p.homeX;
        p.y = p.homeY;
        p.vx = 0;
        p.vy = 0;
        p.kickCd = 0;
      }
    }
    // The side that conceded receives the ball at the centre spot.
    const receiver = state.teams[concededSide][3];
    state.ball.owner = receiver;
    state.phase = PHASE_COUNTDOWN;
    state.phaseT = MATCH.countdown;
  }

  function startMatch() {
    state.score = [0, 0];
    state.clock = MATCH.seconds;
    state.lastScorer = -1;
    kickoff(rng() < 0.5 ? 0 : 1);
  }

  function goalScored(side) {
    state.score[side] += 1;
    state.lastScorer = side;
    state.banner = side === 0 ? 'GOAL! Comets score!' : 'Goal — Waves score.';
    state.phase = PHASE_GOAL;
    state.phaseT = MATCH.celebrate;
    state.events.push({ type: 'goal', side });
    state.ball.owner = null;
  }

  function nearest(team, point) {
    let best = null;
    let bestD = Infinity;
    for (const p of team) {
      const d = dist(p, point);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  function movePlayer(p, tx, ty, speed, dt) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) { p.vx *= 0.6; p.vy *= 0.6; return; }
    const s = Math.min(speed, (d / dt) * 0.9);
    p.vx = (dx / d) * s;
    p.vy = (dy / d) * s;
    if (Math.abs(p.vx) > 1) p.face = p.vx > 0 ? 1 : -1;
  }

  function kickBall(p, tx, ty, speed) {
    const dx = tx - state.ball.x;
    const dy = ty - state.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    state.ball.vx = (dx / d) * speed;
    state.ball.vy = (dy / d) * speed;
    state.ball.owner = null;
    p.kickCd = KICK.cooldown;
    state.events.push({ type: speed > 600 ? 'kick' : 'pass', side: p.side });
  }

  function goalTarget(side) {
    // side 0 attacks the right goal, side 1 the left goal.
    return { x: side === 0 ? FIELD.width - FIELD.marginX + 10 : FIELD.marginX - 10, y: FIELD.height / 2 };
  }

  function aiControl(p, dt) {
    const ball = state.ball;
    const team = state.teams[p.side];
    const foes = state.teams[1 - p.side];
    const ownBall = ball.owner && ball.owner.side === p.side;
    const foeBall = ball.owner && ball.owner.side !== p.side;

    if (p.role === 'GK') {
      const gx = p.side === 0 ? FIELD.marginX + 18 : FIELD.width - FIELD.marginX - 18;
      const gy = clamp(ball.y, FIELD.height / 2 - FIELD.goalWidth / 2, FIELD.height / 2 + FIELD.goalWidth / 2);
      movePlayer(p, gx, gy, PLAYER.keeperSpeed, dt);
      if (ball.owner === p) {
        const mate = team[4];
        kickBall(p, mate.x, mate.y, KICK.passSpeed);
      } else if (!ball.owner && dist(p, ball) < 52 && Math.hypot(ball.vx, ball.vy) < 520) {
        // A keeper smothers a loose or slow ball, but a firm shot can beat him.
        ball.owner = p;
      } else if (!ball.owner && dist(p, ball) < 30 && rng() < 0.5) {
        // Point-blank, a firm shot is a coin flip: punched clear or in.
        ball.vx = (p.side === 0 ? 1 : -1) * 420;
        ball.vy = (rng() - 0.5) * 520;
        ball.x += ball.vx * 0.05;
        state.events.push({ type: 'bounce', side: p.side });
      }
      return;
    }

    if (ball.owner === p) {
      // Dribble toward goal, shoot in range, pass under pressure.
      const goal = goalTarget(p.side);
      const foeNear = nearest(foes, p);
      const dGoal = dist(p, goal);
      const shootRange = p.side === 1 ? 390 : 330;
      if (dGoal < shootRange && p.kickCd <= 0) {
        const aimY = FIELD.height / 2 + (rng() - 0.5) * (FIELD.goalWidth - 40);
        kickBall(p, goal.x, aimY, p.side === 0 ? KICK.shootSpeed : KICK.cpuShootSpeed);
      } else if (foeNear && dist(p, foeNear) < 62 && p.kickCd <= 0 && rng() < 0.6) {
        const mate = team.reduce((a, b) => (dist(b, goal) < dist(a, goal) ? b : a), team[0] === p ? team[1] : team[0]);
        if (mate !== p) kickBall(p, mate.x + mate.vx * 0.2, mate.y, p.side === 0 ? KICK.passSpeed : KICK.cpuPassSpeed);
        else movePlayer(p, goal.x, p.y, PLAYER.cpuSpeed, dt);
      } else {
        const dribbleSpeed = p.side === 1 ? PLAYER.speed : PLAYER.cpuSpeed;
        movePlayer(p, goal.x, clamp(p.y + Math.sin(state.time * 2 + p.jitter) * 30, 90, FIELD.height - 90), dribbleSpeed, dt);
      }
      return;
    }

    if (!ball.owner) {
      const chaser = nearest(team.filter((q) => q.role !== 'GK'), ball);
      if (p === chaser) movePlayer(p, ball.x, ball.y, PLAYER.cpuSpeed, dt);
      else movePlayer(p, p.homeX + (ball.x - FIELD.width / 2) * 0.18, p.homeY + (ball.y - FIELD.height / 2) * 0.22, PLAYER.cpuSpeed * 0.7, dt);
      return;
    }

    if (ownBall) {
      // Support: push up toward the attacked half, keep width.
      const push = p.side === 0 ? 90 : -90;
      movePlayer(p, clamp(p.homeX + push, 60, FIELD.width - 60), p.homeY + Math.sin(state.time + p.jitter) * 14, PLAYER.cpuSpeed * 0.65, dt);
    } else if (foeBall) {
      const chaser = nearest(team.filter((q) => q.role !== 'GK'), ball.owner);
      if (p === chaser) {
        movePlayer(p, ball.owner.x, ball.owner.y, PLAYER.cpuSpeed, dt);
        if (dist(p, ball.owner) < PLAYER.tackleRange && p.tackleCd <= 0) {
          p.tackleCd = PLAYER.tackleCooldown;
          if (rng() < 0.55) { ball.owner = p; state.events.push({ type: 'tackle', side: p.side }); }
        }
      } else {
        movePlayer(p, p.homeX - (ball.x - FIELD.width / 2) * 0.12, p.homeY, PLAYER.cpuSpeed * 0.6, dt);
      }
    }
  }

  function humanControl(p, input, dt) {
    const speed = input.sprint ? PLAYER.sprintSpeed : PLAYER.speed;
    p.vx = input.moveX * speed;
    p.vy = input.moveY * speed;
    if (Math.abs(input.moveX) > 0.1) p.face = input.moveX > 0 ? 1 : -1;
    const ball = state.ball;
    if (ball.owner === p && p.kickCd <= 0) {
      const goal = goalTarget(0);
      if (input.clickShot) {
        kickBall(p, input.clickShot.x, input.clickShot.y, KICK.shootSpeed);
      } else if (input.shootPressed) {
        kickBall(p, goal.x, FIELD.height / 2 + (rng() - 0.5) * 60, KICK.shootSpeed);
      } else if (input.passPressed) {
        const mates = state.teams[0].filter((q) => q !== p && q.role !== 'GK');
        const mate = mates.reduce((a, b) => (dist(b, goal) - dist(b, p) * 0.4 < dist(a, goal) - dist(a, p) * 0.4 ? b : a), mates[0]);
        kickBall(p, mate.x + mate.vx * 0.25, mate.y + mate.vy * 0.25, KICK.passSpeed);
        state.events.push({ type: 'passChoice', side: 0 });
      }
    }
    // Tackle: walk into the carrier.
    if (ball.owner && ball.owner.side === 1 && dist(p, ball.owner) < PLAYER.tackleRange && p.tackleCd <= 0) {
      p.tackleCd = PLAYER.tackleCooldown;
      if (rng() < 0.45) { ball.owner = p; state.events.push({ type: 'tackle', side: 0 }); }
    }
  }

  function step(dt, input) {
    state.time += dt;
    state.events.length = 0;
    const ball = state.ball;

    if (state.phase === PHASE_TITLE) {
      if (input.startPressed) startMatch();
      return state.events;
    }
    if (state.phase === PHASE_OVER) {
      if (input.startPressed) startMatch();
      return state.events;
    }
    if (state.phase === PHASE_COUNTDOWN) {
      state.phaseT -= dt;
      if (state.phaseT <= 0) { state.phase = PHASE_PLAY; state.events.push({ type: 'whistle1' }); }
      return state.events;
    }
    if (state.phase === PHASE_GOAL) {
      state.phaseT -= dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.vx *= 0.94;
      ball.vy *= 0.94;
      if (state.phaseT <= 0) {
        if (state.clock <= 0) { state.phase = PHASE_OVER; state.events.push({ type: 'whistle3' }); }
        else kickoff(1 - state.lastScorer);
      }
      return state.events;
    }

    // PHASE_PLAY
    state.clock -= dt;
    if (state.clock <= 0 && !ball.owner) {
      // Let a loose ball settle, then full time.
      state.clock = 0;
      state.phase = PHASE_OVER;
      state.events.push({ type: 'whistle3' });
      return state.events;
    }
    if (state.clock <= 0) state.clock = 0;

    // Pick the human's active player: carrier, or nearest to the ball.
    const human = state.teams[0];
    state.active = ball.owner && ball.owner.side === 0 ? ball.owner : nearest(human.filter((q) => q.role !== 'GK'), ball);

    for (const team of state.teams) {
      for (const p of team) {
        p.kickCd = Math.max(0, p.kickCd - dt);
        p.tackleCd = Math.max(0, p.tackleCd - dt);
        if (p === state.active && !(ball.owner && ball.owner.side === 1 && false)) {
          humanControl(p, input, dt);
        } else {
          aiControl(p, dt);
        }
        p.x = clamp(p.x + p.vx * dt, FIELD.marginX - 30, FIELD.width - FIELD.marginX + 30);
        p.y = clamp(p.y + p.vy * dt, 36, FIELD.height - 36);
      }
    }
    // The human goalkeeper is AI-driven; the active pick already excludes GK.

    if (ball.owner) {
      ball.x = ball.owner.x + ball.owner.face * BALL.dribbleOffset;
      ball.y = ball.owner.y + 6;
      ball.vx = 0;
      ball.vy = 0;
    } else {
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      const decay = Math.exp(-BALL.friction * dt);
      ball.vx *= decay;
      ball.vy *= decay;
      // Goal check.
      const inGoalY = Math.abs(ball.y - FIELD.height / 2) < FIELD.goalWidth / 2;
      if (ball.x < FIELD.marginX - FIELD.goalDepth && inGoalY) { goalScored(1); return state.events; }
      if (ball.x > FIELD.width - FIELD.marginX + FIELD.goalDepth && inGoalY) { goalScored(0); return state.events; }
      // Walls: posts bounce, other edges bounce softly (keeps play flowing).
      if (ball.x < FIELD.marginX + BALL.radius && !inGoalY) { ball.x = FIELD.marginX + BALL.radius; ball.vx = Math.abs(ball.vx) * 0.6; state.events.push({ type: 'bounce' }); }
      if (ball.x > FIELD.width - FIELD.marginX - BALL.radius && !inGoalY) { ball.x = FIELD.width - FIELD.marginX - BALL.radius; ball.vx = -Math.abs(ball.vx) * 0.6; state.events.push({ type: 'bounce' }); }
      if (ball.y < FIELD.marginY + BALL.radius) { ball.y = FIELD.marginY + BALL.radius; ball.vy = Math.abs(ball.vy) * 0.6; }
      if (ball.y > FIELD.height - FIELD.marginY - BALL.radius) { ball.y = FIELD.height - FIELD.marginY - BALL.radius; ball.vy = -Math.abs(ball.vy) * 0.6; }
      // Pickup.
      if (Math.hypot(ball.vx, ball.vy) < 430) {
        for (const team of state.teams) {
          for (const p of team) {
            if (dist(p, ball) < PLAYER.radius + BALL.radius + 4) { ball.owner = p; break; }
          }
          if (ball.owner) break;
        }
      }
    }
    if (input.clickShot) input.clickShot = null;
    return state.events;
  }

  return { state, step, startMatch };
}
