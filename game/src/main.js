// main.js — Emberfin Cove game loop and state machine.
// Aim -> charge -> cast -> read the bite -> tension fight -> catch card,
// across three spots and a dawn-to-dusk day, with log + shop overlays.
// Deterministic with ?seed=N; ?shot=cover|bite|log|shop stages real
// game states for screenshots.

import { SPECIES, SPOTS, GEAR, QUESTS, speciesById, gearById, phaseForProgress } from './species-data.js';
import { makeRng, pickSpecies, rollCatch, planBite, startFight, stepFight, FIGHT_CALLS, dayWorth, questProgress } from './fishing-logic.js';
import { drawFish } from './fish-art.js';
import { VIEW, castPoint, drawSkyAndHills, drawWater, drawDockAndFisher, drawRod, drawLine, drawBobber, drawRipples, drawParticles, roundedPanel } from './scene-art.js';
import { drawHud, drawPrompt, drawPowerMeter, drawTensionMeter, drawBiteBanner, drawCatchCard, drawTitle, drawLogPanel, drawShopPanel, drawHelpPanel, drawDayEnd } from './hud-panels.js';
import { initAudio, toggleMute, birdChirp, sfx } from './audio-synth.js';

const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') || 7);
const SHOT = params.get('shot');
const DAY_SECONDS = 300;
const SWEET = [0.6, 0.86];

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let viewScale = 1, viewOX = 0, viewOY = 0;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  viewScale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  viewOX = (canvas.width - VIEW.w * viewScale) / 2;
  viewOY = (canvas.height - VIEW.h * viewScale) / 2;
}
addEventListener('resize', resize);
resize();

function freshState() {
  return {
    rng: makeRng(SEED),
    mode: 'title', overlay: null, paused: false,
    t: 0, dayProgress: 0.02, spot: SPOTS[0],
    coins: 40, spentOnGear: 0, log: [], casts: 0,
    owned: new Set(['rod1', 'reel1', 'worm', 'charm1']),
    gear: { rod: 'rod1', reel: 'reel1', lure: 'worm', charm: 'charm1' },
    questsDone: new Set(),
    aimDist: 0.45, power: 0, powerDir: 1,
    castAnim: null, landing: null, bobberDip: 0,
    bitePlan: null, biteT: 0, biteState: 'waiting', hiddenFish: null,
    shadowX: 0, shadowDir: 1,
    fight: null, hooked: null, fishLeap: 0, crank: 0,
    lastCatch: null, catchCardT: 0,
    toast: null, ripples: [], particles: [],
    holding: false, birdT: 4, reelClickT: 0, frozen: false,
  };
}
let state = freshState();

const gearStats = () => ({
  rod: gearById(state.gear.rod), reel: gearById(state.gear.reel),
  lure: gearById(state.gear.lure), charm: gearById(state.gear.charm),
});
const say = (msg) => { statusEl.textContent = msg; };
function toast(text, sub = '', secs = 2.6) { state.toast = { text, sub, t: secs }; }

function splash(x, y, n = 16, color = '#dff6ff', speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = state.rng.range(-Math.PI * 0.85, -Math.PI * 0.15);
    const v = state.rng.range(speed * 0.4, speed);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      age: 0, life: state.rng.range(0.4, 0.85), size: state.rng.range(2, 4.6), color,
    });
  }
  state.ripples.push({ x, y: y + 4, age: 0, life: 1.5, size: 74 });
}

// ---------- flow ----------

function startDay() {
  const keepFrozen = state.frozen;
  state = freshState();
  state.frozen = keepFrozen;
  state.mode = 'aim';
  toast('Dawn at Emberfin Cove', 'Aim, hold Space to charge, release in the gold');
  say('Day started. Aim and cast.');
}

function beginCharge() {
  if (state.mode !== 'aim' || state.overlay) return;
  state.mode = 'charge';
  state.power = 0; state.powerDir = 1;
}

function releaseCast() {
  if (state.mode !== 'charge') return;
  const { rod, lure } = gearStats();
  const perfect = state.power >= SWEET[0] && state.power <= SWEET[1];
  const ratio = perfect ? 1 : state.power < SWEET[0]
    ? 0.35 + (state.power / SWEET[0]) * 0.65
    : 1 + (state.power - SWEET[1]) * 0.55;
  const dist = Math.max(0.08, Math.min(rod.reach, state.aimDist * ratio));
  state.landing = { dist, ...castPoint(dist), perfect };
  state.castAnim = { t: 0, dur: 0.72 };
  state.mode = 'castfly';
  state.casts++;
  sfx.cast();
  if (perfect) toast('PERFECT CAST!', 'Right on the seam — bites come faster', 1.8);
}

function landLure() {
  const { lure, charm } = gearStats();
  state.mode = 'wait';
  state.biteT = 0;
  state.biteState = 'waiting';
  state.hiddenFish = pickSpecies(state.rng, {
    spot: state.spot, dayProgress: state.dayProgress,
    lureId: lure.id, distance: state.landing.dist, luck: charm.luck,
  });
  state.bitePlan = planBite(state.rng, lure.bite * (state.landing.perfect ? 1.35 : 1));
  state.shadowX = state.landing.x + state.rng.range(190, 300);
  state.shadowDir = -1;
  splash(state.landing.x, state.landing.y, 12);
  sfx.plop();
  say('Lure landed. Watch the bobber.');
}

function scareFish(reason) {
  state.mode = 'aim';
  state.bitePlan = null; state.hiddenFish = null; state.bobberDip = 0;
  toast(reason, 'Cast again — read the nibbles this time');
  sfx.escape();
}

function strike() {
  if (state.mode !== 'wait') return;
  if (state.biteState === 'bite') {
    const sp = state.hiddenFish;
    state.hooked = rollCatch(state.rng, sp);
    state.fight = startFight(state.rng, sp, state.hooked.kg);
    state.mode = 'fight';
    state.fishLeap = 0.9;
    splash(state.landing.x, state.landing.y, 30, '#ffffff', 190);
    sfx.strike(); sfx.splash(true);
    toast(`HOOKED! ${sp.name}!`, FIGHT_CALLS.calm, 2.2);
    say(`Hooked a ${sp.name}. Hold to reel, ease off when it runs.`);
  } else if (state.biteState === 'nibble') {
    if (state.rng() < 0.68) scareFish('Too soon — that was only a nibble!');
    else { toast('It startles… but stays.', 'Wait for the plunge', 1.6); sfx.nibble(); }
  } else {
    toast('Nothing there yet…', 'Let it come to the lure', 1.4);
  }
}

function landFish() {
  const c = state.hooked;
  c.isNew = !state.log.some((x) => x.species.id === c.species.id);
  state.log.push(c);
  state.coins += c.worth;
  state.lastCatch = c;
  state.catchCardT = 0;
  state.mode = 'catchcard';
  state.fight = null;
  splash(452, 540, 36, '#ffffff', 210);
  sfx.fanfare(c.species.rarity); sfx.coin();
  say(`Landed ${c.species.name}, ${c.lenCm} centimetres, worth ${c.worth} coins. Catch ${state.log.length}.`);
  for (const q of QUESTS) {
    if (!state.questsDone.has(q.id) && questProgress(state, q) >= q.goal) {
      state.questsDone.add(q.id);
      state.coins += q.reward;
      toast(`GOAL DONE: ${q.text}`, `+${q.reward} coins`, 3.2);
      sfx.quest();
    }
  }
}

function loseFish(kind) {
  const name = state.hooked?.species.name || 'The fish';
  state.fight = null; state.hooked = null; state.mode = 'aim';
  if (kind === 'snap') { toast('LINE SNAPPED!', `${name} took the lure. Ease off during runs.`); sfx.snap(); }
  else { toast('It shook free…', 'Keep gentle tension — never fully slack.'); sfx.escape(); }
  say(kind === 'snap' ? 'Line snapped.' : 'Fish escaped.');
}

function changeSpot(spot) {
  if (state.spot.id === spot.id) return;
  if (state.mode === 'fight' || state.mode === 'wait' || state.mode === 'charge') {
    toast('Finish this cast first', '', 1.4); return;
  }
  state.spot = spot;
  state.dayProgress = Math.min(0.99, state.dayProgress + 0.018);
  state.mode = state.mode === 'title' ? 'title' : 'aim';
  toast(spot.name, spot.blurb, 2.8);
  say(`Moved to ${spot.name}. ${spot.blurb}`);
}

function buyOrEquip(id) {
  const g = gearById(id);
  if (!state.owned.has(id)) {
    if (state.coins < g.price) { toast('Not enough coins', `Sell more catch — ${g.name} costs ◉ ${g.price}`, 2); sfx.denied(); return; }
    state.coins -= g.price;
    state.spentOnGear += g.price;
    state.owned.add(id);
    toast(`Bought ${g.name}!`, g.blurb, 2.4);
    sfx.buy();
  }
  state.gear[g.kind] = id;
  if (g.kind === 'rod') state.aimDist = Math.min(state.aimDist, g.reach);
}

// ---------- update ----------

function update(dt) {
  if (state.frozen) return;
  state.t += dt;
  for (const r of state.ripples) r.age += dt;
  state.ripples = state.ripples.filter((r) => r.age < r.life);
  for (const p of state.particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  if (state.toast) { state.toast.t -= dt; if (state.toast.t <= 0) state.toast = null; }
  if (state.overlay || state.paused || state.mode === 'title' || state.mode === 'dayend') return;

  state.dayProgress += dt / DAY_SECONDS;
  state.birdT -= dt;
  if (state.birdT <= 0) { birdChirp(); state.birdT = state.rng.range(5, 13); }
  if (state.dayProgress >= 1 && state.mode !== 'fight' && state.mode !== 'catchcard') {
    state.mode = 'dayend'; sfx.dayEnd();
    say(`Dusk. Catch ${state.log.length}, day worth ${dayWorth(state)}.`);
    return;
  }

  if (state.mode === 'charge') {
    state.power += state.powerDir * dt * 1.25;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.mode === 'castfly') {
    state.castAnim.t += dt;
    if (state.castAnim.t >= state.castAnim.dur) landLure();
  } else if (state.mode === 'wait') {
    updateWait(dt);
  } else if (state.mode === 'fight') {
    updateFight(dt);
  } else if (state.mode === 'catchcard') {
    state.catchCardT += dt;
    if (state.catchCardT > 3.1) state.mode = state.dayProgress >= 1 ? 'dayend' : 'aim';
  }
}

function updateWait(dt) {
  state.biteT += dt;
  const plan = state.bitePlan;
  // shadow fish glides in and circles the lure
  const targetX = state.landing.x + Math.sin(state.biteT * 0.9) * 46;
  state.shadowX += (targetX - state.shadowX) * Math.min(1, dt * 0.85);
  state.shadowDir = targetX >= state.shadowX ? 1 : -1;
  state.bobberDip *= Math.pow(0.02, dt); // spring back
  for (const ev of plan.events) {
    if (!ev.fired && state.biteT >= ev.at) {
      ev.fired = true;
      if (ev.kind === 'nibble') {
        state.biteState = 'nibble';
        state.bobberDip = 9 * ev.strength;
        state.ripples.push({ x: state.landing.x, y: state.landing.y + 4, age: 0, life: 1.1, size: 46 });
        sfx.nibble();
        setTimeout(() => { if (state.biteState === 'nibble') state.biteState = 'waiting'; }, 620);
      } else {
        state.biteState = 'bite';
        state.bobberDip = 30;
        splash(state.landing.x, state.landing.y, 18, '#ffffff', 150);
        sfx.bite();
        say('Bite! Strike now!');
      }
    }
  }
  const biteEv = plan.events[plan.events.length - 1];
  if (state.biteState === 'bite' && state.biteT > biteEv.at + plan.biteWindow) {
    scareFish('It spat the lure — strike faster on the plunge!');
  }
}

function updateFight(dt) {
  const { rod, reel } = gearStats();
  const result = stepFight(state.rng, state.fight, dt, state.holding, {
    reelSpeed: reel.speed, dragFactor: reel.drag, rodStrength: rod.strength,
  });
  if (state.holding) {
    state.crank += dt * 16;
    state.reelClickT -= dt;
    if (state.reelClickT <= 0) { sfx.reelClick(); state.reelClickT = 0.09; }
  }
  if (state.fight.phase === 'run' && state.rng() < dt * 2.2) state.fishLeap = 1;
  if (state.fishLeap > 0) state.fishLeap = Math.max(0, state.fishLeap - dt * 1.5);
  if (state.rng() < dt * 6) {
    const pos = fightFishPos();
    splash(pos.x, pos.y + 26, 3, '#eaf8ff', 90);
  }
  if (result === 'landed') landFish();
  else if (result) loseFish(result);
}

function fightFishPos() {
  const d = state.fight ? state.fight.distance : 0.5;
  const x = 468 + d * (state.landing.x - 468);
  const surfaceY = 596 - (x - 505) * 0.18;
  const leap = state.fishLeap > 0 ? Math.sin((1 - state.fishLeap) * Math.PI) : 0;
  return { x, y: surfaceY - leap * 118, leap };
}

// ---------- render ----------

let clicks = [];

function render() {
  clicks = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b2233';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewScale, 0, 0, viewScale, viewOX, viewOY);
  const t = state.t;
  const { sky, sunX } = drawSkyAndHills(ctx, state.dayProgress, t, state.spot);
  drawWater(ctx, state.dayProgress, t, state.spot, sunX);
  drawAmbientShadows(t);

  const pose = rodPose();
  const tip = drawDockAndFisher(ctx, t, pose);
  if (state.mode === 'aim' || state.mode === 'charge') drawAimRing(t);
  drawLineAndFish(t, tip);
  drawRod(ctx, pose);
  drawRipples(ctx, state.ripples);
  drawParticles(ctx, state.particles);

  if (state.mode !== 'title') drawHud(ctx, state, t, clicks);
  drawModePrompts(t);
  if (state.toast && !state.overlay) drawToast();
  if (state.mode === 'title') drawTitle(ctx, state, t);
  if (state.mode === 'catchcard') drawCatchCard(ctx, state, t);
  if (state.mode === 'dayend') drawDayEnd(ctx, state, t);
  if (state.overlay === 'log') drawLogPanel(ctx, state, t);
  if (state.overlay === 'shop') drawShopPanel(ctx, state, t, clicks);
  if (state.overlay === 'help') drawHelpPanel(ctx);
  if (state.paused && !state.overlay) {
    roundedPanel(ctx, VIEW.w / 2 - 170, 300, 340, 76, 18, 'rgba(8,28,42,0.9)', '#ffd98a');
    ctx.font = '800 34px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED — P to resume', VIEW.w / 2, 338);
  }
}

function rodPose() {
  const { rod } = gearStats();
  const rodColor = rod.id === 'rod3' ? '#b3542e' : rod.id === 'rod2' ? '#7a4f2c' : '#8a5a34';
  switch (state.mode) {
    case 'charge': return { angle: -0.62 - state.power * 0.55, bend: state.power * 0.5, lean: -state.power * 0.06, rodColor };
    case 'castfly': {
      const p = state.castAnim.t / state.castAnim.dur;
      return { angle: -1.17 + p * 0.85, bend: (1 - p) * 0.4, lean: p * 0.07, rodColor };
    }
    case 'fight': return {
      angle: -0.82 + state.fight.tension * 0.22,
      bend: Math.min(1, state.fight.tension), lean: state.fight.tension * 0.05,
      crank: state.crank, rodColor,
    };
    case 'catchcard': return { angle: -1.0, bend: 0.25, lean: -0.03, rodColor };
    case 'wait': return { angle: -0.56, bend: state.biteState === 'bite' ? 0.3 : 0.06, rodColor };
    default: return { angle: -0.62 + state.aimDist * 0.1, bend: 0.04, rodColor };
  }
}

function drawAmbientShadows(t) {
  const swimmers = [speciesById('perch'), speciesById('bream'), speciesById('koi')];
  swimmers.forEach((sp, i) => {
    const speed = 26 + i * 9;
    const span = 1500;
    const raw = (t * speed + i * 520) % span;
    const x = i % 2 ? 1280 - raw + 110 : raw - 110;
    const y = 556 + i * 46 + Math.sin(t * 1.4 + i * 2.2) * 8;
    drawFish(ctx, sp, x, y, 92 + i * 22, i % 2 ? -1 : 1, t, { shadow: true, phase: i * 2 });
  });
}

function drawAimRing(t) {
  const p = castPoint(state.aimDist);
  const pulse = 1 + Math.sin(t * 5) * 0.08;
  ctx.save();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.4;
  ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 30;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 52 * pulse, 16 * pulse, 0, 0, 7); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,209,102,0.16)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 52 * pulse, 16 * pulse, 0, 0, 7); ctx.fill();
  const zone = state.aimDist < 0.34 ? 'SHALLOWS · fast bites'
    : state.aimDist < 0.7 ? 'THE SEAM · hunters patrol' : 'DEEP WATER · giants hold here';
  ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(zone).width + 34;
  roundedPanel(ctx, p.x - w / 2, p.y - 52, w, 32, 10, 'rgba(8,28,42,0.82)');
  ctx.fillStyle = '#ffe9a8'; ctx.fillText(zone, p.x, p.y - 35);
  ctx.restore();
}

function drawLineAndFish(t, tip) {
  const mode = state.mode;
  if (mode === 'castfly') {
    const p = Math.min(1, state.castAnim.t / state.castAnim.dur);
    const x = tip.x + (state.landing.x - tip.x) * p;
    const y = tip.y + (state.landing.y - tip.y) * p - Math.sin(p * Math.PI) * 150;
    drawLine(ctx, tip, { x, y }, 0.25, t);
    ctx.fillStyle = '#e8734a';
    ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(x, y - 7, 3.4, 0, 7); ctx.fill();
  } else if (mode === 'wait') {
    const { x, y } = state.landing;
    if (state.hiddenFish) {
      drawFish(ctx, state.hiddenFish, state.shadowX, y + 34, 118, state.shadowDir, t,
        { shadow: true, phase: 1 });
    }
    const tension = state.biteState === 'bite' ? 0.85 : 0.16;
    drawLine(ctx, tip, { x, y: y - 8 + state.bobberDip }, tension, t);
    drawBobber(ctx, x, y, state.bobberDip, t);
    if (state.biteState === 'bite') {
      ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.ellipse(x, y + 6, 44 + Math.sin(t * 12) * 7, 14, 0, 0, 7); ctx.stroke();
    }
  } else if (mode === 'fight') {
    const pos = fightFishPos();
    const sp = state.hooked.species;
    const len = Math.min(248, 92 + state.hooked.lenCm * 1.55);
    const dir = state.fight.phase === 'run' ? state.fight.surgeDir : -1;
    const tilt = pos.leap > 0 ? (state.fishLeap - 0.5) * 1.1 * dir : Math.sin(t * 6) * 0.08;
    // wake + body breaking the surface
    ctx.strokeStyle = 'rgba(230,250,255,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(pos.x, pos.y + 30 + pos.leap * 96, len * 0.42, 13, 0, 0, 7); ctx.stroke();
    drawFish(ctx, sp, pos.x, pos.y, len, dir, t, { tilt, wagAmp: 1.5 });
    const mouth = { x: pos.x + dir * len * 0.48, y: pos.y - 4 };
    drawLine(ctx, tip, mouth, Math.min(1, state.fight.tension), t);
    ctx.fillStyle = '#e8734a';
    ctx.beginPath(); ctx.arc(mouth.x, mouth.y, 5, 0, 7); ctx.fill();
  } else if (mode === 'catchcard' && state.lastCatch) {
    // the catch dangles from the raised rod beside the card
    const sp = state.lastCatch.species;
    const len = Math.min(210, 84 + state.lastCatch.lenCm * 1.35);
    const fx = 452, fy = 452 + Math.sin(t * 3) * 5;
    drawLine(ctx, tip, { x: fx, y: fy - len * 0.16 }, 0.8, t);
    drawFish(ctx, sp, fx, fy, len, 1, t, { tilt: 0.5, wagAmp: 1.1 });
  }
}

function drawModePrompts(t) {
  if (state.overlay || state.mode === 'title' || state.mode === 'dayend') return;
  const phase = phaseForProgress(state.dayProgress);
  if (state.mode === 'aim') {
    drawPrompt(ctx, `Cast at ${state.spot.name} — ${phase.name}`,
      'Mouse / ← → aim · HOLD Space or mouse to charge · 1-2-3 change spot');
  } else if (state.mode === 'charge') {
    drawPowerMeter(ctx, state.power, SWEET);
    drawPrompt(ctx, 'Release in the gold for a perfect cast!');
  } else if (state.mode === 'wait') {
    if (state.biteState === 'bite') drawBiteBanner(ctx, t, 'bite');
    else if (state.biteState === 'nibble') drawBiteBanner(ctx, t, 'nibble');
    drawPrompt(ctx, state.biteState === 'bite' ? 'STRIKE!' : 'Watch the bobber…',
      'Nibble = wait · Plunge + BITE! = strike');
  } else if (state.mode === 'fight') {
    drawTensionMeter(ctx, state.fight, t);
    drawPrompt(ctx, `${state.hooked.species.name} — ${FIGHT_CALLS[state.fight.phase]}`,
      state.holding ? 'Reeling… release to ease tension' : 'HOLD Space / mouse to reel');
  }
}

function drawToast() {
  const { text: main, sub } = state.toast;
  ctx.font = '800 27px system-ui, sans-serif';
  const w = Math.max(ctx.measureText(main).width, sub ? sub.length * 10.5 : 0) + 64;
  roundedPanel(ctx, (VIEW.w - w) / 2, 184, w, sub ? 74 : 52, 16, 'rgba(8,28,42,0.88)', 'rgba(255,217,138,0.55)');
  ctx.fillStyle = '#fff7e8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(main, VIEW.w / 2, sub ? 208 : 210);
  if (sub) {
    ctx.font = '600 17px system-ui, sans-serif'; ctx.fillStyle = '#b9d6e2';
    ctx.fillText(sub, VIEW.w / 2, 238);
  }
}

// ---------- input ----------

function toGame(e) {
  const rect = canvas.getBoundingClientRect();
  const cx = (e.clientX - rect.left) * (canvas.width / rect.width);
  const cy = (e.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (cx - viewOX) / viewScale, y: (cy - viewOY) / viewScale };
}

function pressStart() {
  initAudio();
  if (state.mode === 'title') { startDay(); return; }
  if (state.mode === 'dayend') { startDay(); return; }
  if (state.overlay) return;
  if (state.mode === 'aim') beginCharge();
  else if (state.mode === 'wait') strike();
  else if (state.mode === 'catchcard' && state.catchCardT > 0.5) state.mode = 'aim';
  state.holding = true;
}
function pressEnd() {
  state.holding = false;
  if (state.mode === 'charge') releaseCast();
}

canvas.addEventListener('pointermove', (e) => {
  const p = toGame(e);
  if (state.mode === 'aim' || state.mode === 'charge') {
    const { rod } = gearStats();
    const dist = (p.x - 505) / 655;
    state.aimDist = Math.max(0.08, Math.min(rod.reach, dist));
  }
});
canvas.addEventListener('pointerdown', (e) => {
  const p = toGame(e);
  initAudio();
  const hit = [...clicks].reverse().find((c) => p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h);
  if (hit) {
    if (hit.action === 'spot') changeSpot(SPOTS.find((s) => s.id === hit.id));
    else if (hit.action === 'buy') buyOrEquip(hit.id);
    else state.overlay = state.overlay === hit.action ? null : hit.action;
    return;
  }
  pressStart();
});
addEventListener('pointerup', pressEnd);

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') {
    e.preventDefault();
    if (k === 'enter' && state.mode !== 'aim') pressStart();
    else if (k === ' ') pressStart();
  } else if (k === 'arrowleft' || k === 'a') {
    state.aimDist = Math.max(0.08, state.aimDist - 0.05);
  } else if (k === 'arrowright' || k === 'd') {
    state.aimDist = Math.min(gearStats().rod.reach, state.aimDist + 0.05);
  } else if (['1', '2', '3'].includes(k)) changeSpot(SPOTS[Number(k) - 1]);
  else if (k === 'l') state.overlay = state.overlay === 'log' ? null : 'log';
  else if (k === 'b') state.overlay = state.overlay === 'shop' ? null : 'shop';
  else if (k === 'h') state.overlay = state.overlay === 'help' ? null : 'help';
  else if (k === 'p') state.paused = !state.paused;
  else if (k === 'm') toast(toggleMute() ? 'Sound off' : 'Sound on', '', 1.2);
  else if (k === 'escape') { state.overlay = null; state.paused = false; }
});
addEventListener('keyup', (e) => {
  if (e.key === ' ') { e.preventDefault(); pressEnd(); }
});

// ---------- screenshot staging: real states, frozen clock ----------

function stageCatch(id, lenCm, kg, worth) {
  return { species: speciesById(id), lenCm, kg, worth, trophy: false, isNew: false };
}

function stageShot(name) {
  state.frozen = true;
  state.t = 12.35;
  const dayLog = [
    stageCatch('perch', 29, 0.72, 44), stageCatch('bream', 38, 1.34, 71),
    stageCatch('trout', 44, 1.86, 168), stageCatch('koi', 47, 2.35, 318),
    stageCatch('pike', 63, 3.1, 226), stageCatch('catfish', 58, 3.84, 262),
    stageCatch('perch', 24, 0.51, 31),
  ];
  if (name === 'cover') {
    state.mode = 'fight';
    state.spot = SPOTS[1];
    state.dayProgress = 0.72;
    state.log = dayLog; state.coins = 286; state.spentOnGear = 340; state.casts = 11;
    state.owned = new Set(['rod1', 'rod2', 'reel1', 'reel2', 'worm', 'corn', 'charm1']);
    state.gear = { rod: 'rod2', reel: 'reel2', lure: 'corn', charm: 'charm1' };
    state.questsDone = new Set(['q5', 'qrare']);
    state.landing = { dist: 0.78, ...castPoint(0.78), perfect: true };
    state.hooked = { species: speciesById('salmon'), lenCm: 78, kg: 6.4, worth: 704, trophy: true };
    state.fight = { species: state.hooked.species, kg: 6.4, distance: 0.52, tension: 0.62,
      stamina: 0.46, phase: 'rest', phaseT: 2, overTension: 0, slack: 0, surgeDir: 1, power: 1.5 };
    state.fishLeap = 0.52; // mid-leap, fish on the line above the water
    state.holding = true;
    splash(806, 512, 10);
  } else if (name === 'bite') {
    state.mode = 'wait';
    state.spot = SPOTS[0];
    state.dayProgress = 0.1;
    state.log = dayLog.slice(0, 3); state.coins = 153; state.casts = 5;
    state.landing = { dist: 0.55, ...castPoint(0.55), perfect: false };
    state.hiddenFish = speciesById('trout');
    state.shadowX = state.landing.x + 26; state.shadowDir = -1;
    state.biteState = 'bite'; state.bobberDip = 30;
    state.ripples.push({ x: state.landing.x, y: state.landing.y + 4, age: 0.35, life: 1.5, size: 90 });
  } else if (name === 'log') {
    state.mode = 'aim';
    state.spot = SPOTS[1];
    state.dayProgress = 0.55;
    state.log = dayLog; state.coins = 286; state.spentOnGear = 340; state.casts = 11;
    state.overlay = 'log';
  } else if (name === 'shop') {
    state.mode = 'aim';
    state.spot = SPOTS[2];
    state.dayProgress = 0.8;
    state.log = dayLog; state.coins = 386; state.spentOnGear = 340; state.casts = 11;
    state.owned = new Set(['rod1', 'rod2', 'reel1', 'reel2', 'worm', 'corn', 'charm1']);
    state.gear = { rod: 'rod2', reel: 'reel2', lure: 'corn', charm: 'charm1' };
    state.overlay = 'shop';
  }
}

if (SHOT) stageShot(SHOT);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  window.__emberfinReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
