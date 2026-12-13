// fishing-logic.js — the rules of the cove: seeded randomness, who bites
// where and when, the nibble-vs-bite read, and the tension fight.
// No drawing here; main.js feeds inputs in and renders what comes out.

import { SPECIES, phaseForProgress } from './species-data.js';

// mulberry32: tiny deterministic RNG so ?seed= replays the same day.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (a, b) => a + next() * (b - a);
  next.int = (a, b) => Math.floor(next.range(a, b + 1));
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  return next;
}

// Who is feeding: spot table x phase table x lure love x distance band x
// luck. Far casts reach deep-water species; the shallows stay honest.
export function pickSpecies(rng, { spot, dayProgress, lureId, distance, luck }) {
  const phase = phaseForProgress(dayProgress).id;
  const weights = SPECIES.map((sp) => {
    let w = (sp.spots[spot.id] || 0) * (sp.phases[phase] || 0);
    if (w <= 0) return 0;
    if (sp.lure === lureId) w *= 2.6;
    if (distance < 0.34 && sp.rarity >= 4) w *= 0.12;      // giants hold deep
    if (distance > 0.72 && sp.rarity <= 1) w *= 0.35;      // minnows stay home
    if (sp.rarity >= 3) w *= luck;
    return w;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

// A hooked fish: size skews small, giants are the tail of the curve.
// Worth = weight x species price, with a rarity bonus the log can show.
export function rollCatch(rng, sp) {
  const skew = Math.pow(rng(), 1.55);
  const lenCm = Math.round(sp.len[0] + skew * (sp.len[1] - sp.len[0]));
  const kg = +(sp.kg[0] + skew * (sp.kg[1] - sp.kg[0])).toFixed(2);
  const worth = Math.max(3, Math.round(kg * sp.perKg * (0.85 + rng() * 0.4)));
  const trophy = skew > 0.86;
  return { species: sp, lenCm, kg, worth, trophy };
}

// The bite read: a fish circles, nibbles (small dips — striking now scares
// it), then commits (bobber plunges). Reading, not mashing, hooks fish.
export function planBite(rng, lureBite) {
  const nibbles = rng.int(1, 3);
  const events = [];
  let at = rng.range(1.1, 2.6) / lureBite;
  for (let i = 0; i < nibbles; i++) {
    events.push({ at, kind: 'nibble', strength: rng.range(0.35, 0.7) });
    at += rng.range(0.8, 1.7) / lureBite;
  }
  events.push({ at, kind: 'bite', strength: 1 });
  return { events, biteWindow: 0.95 };
}

// Fight state: distance 1 = far, 0 = landed. The fish cycles calm ->
// telegraph -> run -> rest; reeling into a run spikes tension toward snap,
// going slack during calm lets it shake free.
export function startFight(rng, sp, kg) {
  return {
    species: sp, kg,
    distance: 1, tension: 0.34, stamina: 1,
    phase: 'calm', phaseT: rng.range(1.6, 2.8),
    overTension: 0, slack: 0, surgeDir: 1, leaps: 0,
    power: sp.fight * (0.75 + Math.min(1, kg / 8) * 0.6),
  };
}

export function stepFight(rng, fight, dt, reeling, gear) {
  const f = fight;
  f.phaseT -= dt;
  if (f.phaseT <= 0) {
    if (f.phase === 'calm') { f.phase = 'telegraph'; f.phaseT = 0.65; }
    else if (f.phase === 'telegraph') {
      f.phase = 'run'; f.phaseT = rng.range(1.1, 2.0) * (0.7 + f.power * 0.4);
      f.surgeDir = rng() > 0.5 ? 1 : -1;
    } else if (f.phase === 'run') { f.phase = 'rest'; f.phaseT = rng.range(1.4, 2.4); }
    else { f.phase = f.stamina > 0.25 ? 'calm' : 'rest'; f.phaseT = rng.range(1.8, 3.0); }
  }

  const runPull = f.phase === 'run' ? 0.34 * f.power : f.phase === 'telegraph' ? 0.1 * f.power : 0.03 * f.power;
  if (reeling) {
    const gain = (f.phase === 'rest' ? 0.16 : f.phase === 'run' ? 0.028 : 0.095) * gear.reelSpeed;
    f.distance -= gain * dt * (1.15 - f.stamina * 0.45);
    f.tension += (0.34 + runPull * 1.5) * gear.dragFactor / gear.rodStrength * dt;
    f.stamina -= dt * (f.phase === 'run' ? 0.028 : 0.055);
  } else {
    f.tension -= 0.5 * dt;
    if (f.phase === 'run') f.distance += 0.055 * f.power * dt; // it takes line
    else f.stamina = Math.min(1, f.stamina + dt * 0.012);
  }
  f.tension = Math.max(0, Math.min(1.15, f.tension));
  f.distance = Math.max(0, Math.min(1.08, f.distance));

  if (f.tension > 0.9) f.overTension += dt * (f.tension - 0.82) * 3.2;
  else f.overTension = Math.max(0, f.overTension - dt * 0.55);
  if (f.tension < 0.07 && f.phase !== 'rest') f.slack += dt;
  else f.slack = Math.max(0, f.slack - dt * 1.6);

  if (f.overTension >= 1) return 'snap';
  if (f.slack >= 2.6) return 'escaped';
  if (f.distance <= 0.02) return 'landed';
  return null;
}

export const FIGHT_CALLS = {
  calm: 'Steady… hold to reel, watch the line.',
  telegraph: 'It turns — a run is coming!',
  run: 'IT RUNS! Ease off or the line snaps!',
  rest: 'It tires — reel now, reel!',
};

// Day worth: coins in pocket + value of everything in the log. The shop
// and journal both headline this number: what the day was worth.
export function dayWorth(state) {
  return state.coins + state.log.reduce((sum, c) => sum + c.worth, 0) - state.spentOnGear;
}

export function questProgress(state, quest) {
  if (quest.metric === 'catch') return state.log.length;
  if (quest.metric === 'rare') return state.log.filter((c) => c.species.rarity >= 3).length;
  if (quest.metric === 'worth') return dayWorth(state) + state.spentOnGear;
  if (quest.metric === 'species') return new Set(state.log.map((c) => c.species.id)).size;
  return 0;
}
