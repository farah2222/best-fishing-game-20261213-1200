// hud-panels.js — everything the fisher reads: top HUD (catch counted,
// coins, day worth, spot tabs, day clock), tension + power meters, title,
// catch card, catch log journal, gear shop, help and day-end summary.

import { SPECIES, SPOTS, GEAR, QUESTS, RARITY_NAMES, RARITY_COLORS, phaseForProgress } from './species-data.js';
import { drawFish } from './fish-art.js';
import { roundedPanel, VIEW } from './scene-art.js';
import { dayWorth, questProgress } from './fishing-logic.js';

export const FONT = {
  title: '700 92px Georgia, "Times New Roman", serif',
  h1: '800 40px system-ui, sans-serif',
  h2: '800 27px system-ui, sans-serif',
  big: '800 34px system-ui, sans-serif',
  body: '600 19px system-ui, sans-serif',
  small: '600 15.5px system-ui, sans-serif',
  tiny: '600 13px system-ui, sans-serif',
};

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, state, t, clicks) {
  const phase = phaseForProgress(state.dayProgress);
  roundedPanel(ctx, 0, -18, VIEW.w, 86, 18, 'rgba(10,32,48,0.82)');
  text(ctx, 'EMBERFIN COVE', 26, 26, '800 25px Georgia, serif', '#ffd98a');
  // day clock: sun arc bar dawn -> dusk
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundedPanel(ctx, 26, 46, 196, 10, 5, 'rgba(255,255,255,0.16)');
  const grad = ctx.createLinearGradient(26, 0, 222, 0);
  grad.addColorStop(0, '#ffb08a'); grad.addColorStop(0.5, '#ffe9a8'); grad.addColorStop(1, '#e2706a');
  roundedPanel(ctx, 26, 46, Math.max(10, 196 * state.dayProgress), 10, 5, grad);
  text(ctx, `${phase.name} ${phase.clock}`, 232, 51, FONT.small, '#dceef5');

  // spot tabs: spots matter, so they are always one click away
  SPOTS.forEach((spot, i) => {
    const x = 392 + i * 168, active = state.spot.id === spot.id;
    roundedPanel(ctx, x, 12, 158, 46, 12, active ? '#e8734a' : 'rgba(255,255,255,0.13)',
      active ? '#ffd98a' : 'rgba(255,255,255,0.25)');
    text(ctx, `${spot.key}  ${spot.name}`, x + 79, 35, '800 16.5px system-ui, sans-serif',
      active ? '#fff7e8' : '#dceef5', 'center');
    clicks.push({ x, y: 12, w: 158, h: 46, action: 'spot', id: spot.id });
  });

  // the counted catch, coins and day worth — big enough for a thumbnail
  text(ctx, `CATCH ${state.log.length}`, 1086, 26, FONT.big, '#ffffff', 'right');
  text(ctx, `◉ ${state.coins} coins`, 1086, 54, FONT.body, '#ffd166', 'right');
  roundedPanel(ctx, 1102, 10, 162, 52, 12, 'rgba(255,209,102,0.16)', 'rgba(255,209,102,0.55)');
  text(ctx, 'DAY WORTH', 1183, 24, '800 13px system-ui, sans-serif', '#ffd98a', 'center');
  text(ctx, `${dayWorth(state)}`, 1183, 47, FONT.big, '#ffe9a8', 'center');

  drawQuestTracker(ctx, state);
  drawGearStrip(ctx, state, clicks);
}

function drawQuestTracker(ctx, state) {
  const open = QUESTS.filter((q) => !state.questsDone.has(q.id));
  const shown = (open.length ? open : QUESTS).slice(0, 3);
  roundedPanel(ctx, 18, 78, 336, 30 + shown.length * 25, 12, 'rgba(10,32,48,0.62)');
  text(ctx, 'TODAY’S GOALS', 34, 95, '800 13.5px system-ui, sans-serif', '#9fe8c9');
  shown.forEach((q, i) => {
    const done = state.questsDone.has(q.id);
    const prog = Math.min(q.goal, questProgress(state, q));
    text(ctx, `${done ? '✓' : '○'} ${q.text}`, 34, 120 + i * 25,
      '600 15px system-ui, sans-serif', done ? '#8fe3a8' : '#e8f2f5');
    text(ctx, `${prog}/${q.goal}  +${q.reward}`, 338, 120 + i * 25,
      '700 15px system-ui, sans-serif', '#ffd166', 'right');
  });
}

function drawGearStrip(ctx, state, clicks) {
  const items = [
    ['rod', state.gear.rod], ['reel', state.gear.reel],
    ['lure', state.gear.lure], ['charm', state.gear.charm],
  ];
  roundedPanel(ctx, 964, 78, 300, 96, 12, 'rgba(10,32,48,0.62)');
  items.forEach(([kind, id], i) => {
    const g = GEAR.find((x) => x.id === id);
    text(ctx, kind.toUpperCase(), 980, 97 + i * 21, '800 12px system-ui, sans-serif', '#9fc6d8');
    text(ctx, g.name, 1046, 97 + i * 21, FONT.small, '#ffffff');
  });
  const buttons = [['log', 'L  Catch Log'], ['shop', 'B  Gear Shop'], ['help', 'H  Help']];
  buttons.forEach(([action, label], i) => {
    const x = 18 + i * 150;
    roundedPanel(ctx, x, VIEW.h - 52, 140, 40, 11, 'rgba(10,32,48,0.78)', 'rgba(255,255,255,0.3)');
    text(ctx, label, x + 70, VIEW.h - 31, '800 16px system-ui, sans-serif', '#ffffff', 'center');
    clicks.push({ x, y: VIEW.h - 52, w: 140, h: 40, action });
  });
}

export function drawPrompt(ctx, main, sub) {
  const w = Math.max(430, main.length * 15.5 + 70);
  roundedPanel(ctx, (VIEW.w - w) / 2, VIEW.h - 104, w, sub ? 58 : 46, 16,
    'rgba(8,28,42,0.85)', 'rgba(255,217,138,0.5)');
  text(ctx, main, VIEW.w / 2, VIEW.h - (sub ? 86 : 81), '800 25px system-ui, sans-serif', '#fff7e8', 'center');
  if (sub) text(ctx, sub, VIEW.w / 2, VIEW.h - 60, FONT.small, '#b9d6e2', 'center');
}

export function drawPowerMeter(ctx, power, sweet) {
  const x = 440, y = VIEW.h - 168, w = 400, h = 30;
  roundedPanel(ctx, x - 14, y - 34, w + 28, h + 52, 14, 'rgba(8,28,42,0.85)');
  text(ctx, 'CAST POWER — release in the gold!', VIEW.w / 2, y - 16, '800 17px system-ui, sans-serif', '#ffd98a', 'center');
  roundedPanel(ctx, x, y, w, h, 9, 'rgba(255,255,255,0.16)');
  roundedPanel(ctx, x + w * sweet[0], y, w * (sweet[1] - sweet[0]), h, 6, 'rgba(255,209,102,0.75)');
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57c785'); grad.addColorStop(0.7, '#ffd166'); grad.addColorStop(1, '#e2543e');
  roundedPanel(ctx, x, y, Math.max(12, w * power), h, 9, grad);
  text(ctx, `${Math.round(power * 100)}%`, x + w + 8, y + h / 2, FONT.body, '#ffffff');
}

export function drawTensionMeter(ctx, fight, t) {
  const x = 390, y = VIEW.h - 176, w = 500, h = 34;
  roundedPanel(ctx, x - 16, y - 66, w + 32, h + 88, 16, 'rgba(8,28,42,0.88)', 'rgba(255,255,255,0.22)');
  text(ctx, 'LINE TENSION', x, y - 46, '800 16px system-ui, sans-serif', '#b9d6e2');
  text(ctx, fight.phase === 'run' ? 'IT RUNS — EASE OFF!' : fight.phase === 'rest' ? 'IT TIRES — REEL!' :
    fight.phase === 'telegraph' ? 'IT TURNS…' : 'STEADY…',
    x + w, y - 46, '800 19px system-ui, sans-serif',
    fight.phase === 'run' ? '#ff9a8a' : fight.phase === 'rest' ? '#8fe3a8' : '#ffd98a', 'right');
  // zones: slack grey, safe green, danger amber, snap red
  const zones = [[0, 0.14, '#7d8b94'], [0.14, 0.68, '#3fae6a'], [0.68, 0.9, '#e8a13c'], [0.9, 1, '#d84a35']];
  for (const [a, b, c] of zones) {
    ctx.fillStyle = c; ctx.globalAlpha = 0.85;
    ctx.fillRect(x + w * a, y, w * (b - a), h);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  const mx = x + w * Math.min(1, fight.tension);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(mx, y - 9); ctx.lineTo(mx - 9, y - 22); ctx.lineTo(mx + 9, y - 22); ctx.closePath(); ctx.fill();
  ctx.fillRect(mx - 2.4, y - 4, 4.8, h + 8);
  if (fight.overTension > 0.04) {
    text(ctx, `⚠ SNAPPING ${Math.round(fight.overTension * 100)}%`, VIEW.w / 2, y + h + 20,
      '800 18px system-ui, sans-serif', `rgba(255,${140 - Math.sin(t * 14) * 60},110,1)`, 'center');
  } else if (fight.slack > 0.5) {
    text(ctx, '⚠ TOO SLACK — it will shake free!', VIEW.w / 2, y + h + 20,
      '800 18px system-ui, sans-serif', '#ffd166', 'center');
  }
  // fish stamina + distance-to-land
  text(ctx, 'FISH', x, y + h + 20, '800 13px system-ui, sans-serif', '#b9d6e2');
  roundedPanel(ctx, x + 52, y + h + 13, 180, 13, 6, 'rgba(255,255,255,0.18)');
  roundedPanel(ctx, x + 52, y + h + 13, Math.max(8, 180 * fight.stamina), 13, 6, '#e8734a');
  text(ctx, 'TO LAND', x + 268, y + h + 20, '800 13px system-ui, sans-serif', '#b9d6e2');
  roundedPanel(ctx, x + 338, y + h + 13, 162, 13, 6, 'rgba(255,255,255,0.18)');
  roundedPanel(ctx, x + 338, y + h + 13, Math.max(8, 162 * (1 - fight.distance)), 13, 6, '#57c7e3');
}

export function drawBiteBanner(ctx, t, kind) {
  const pulse = 1 + Math.sin(t * 16) * 0.06;
  ctx.save();
  ctx.translate(VIEW.w / 2, 196); ctx.scale(pulse, pulse);
  if (kind === 'bite') {
    text(ctx, 'BITE!', 0, 0, '800 76px system-ui, sans-serif', '#ffd166', 'center');
    ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 3;
    ctx.font = '800 76px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeText('BITE!', 0, 0);
    text(ctx, 'STRIKE NOW — Space / Click!', 0, 58, '800 27px system-ui, sans-serif', '#ffffff', 'center');
  } else {
    text(ctx, 'nibble… wait for the plunge', 0, 0, '800 34px system-ui, sans-serif', '#dceef5', 'center');
  }
  ctx.restore();
}

export function drawCatchCard(ctx, state, t) {
  const c = state.lastCatch;
  if (!c) return;
  const sp = c.species;
  const pop = Math.min(1, state.catchCardT / 0.35);
  const scale = 0.8 + 0.2 * (1 - Math.pow(1 - pop, 3));
  ctx.save();
  ctx.translate(VIEW.w / 2, 330); ctx.scale(scale, scale);
  roundedPanel(ctx, -300, -172, 600, 344, 24, 'rgba(9,34,50,0.94)', RARITY_COLORS[sp.rarity]);
  text(ctx, c.isNew ? '★ NEW SPECIES! ★' : 'LANDED!', 0, -138, '800 24px system-ui, sans-serif', '#ffd166', 'center');
  drawFish(ctx, sp, 0, -52, 380, 1, t, { wagAmp: 0.7 });
  text(ctx, sp.name, 0, 34, FONT.h1, '#ffffff', 'center');
  text(ctx, `${'★'.repeat(sp.rarity)}${'☆'.repeat(5 - sp.rarity)}  ${RARITY_NAMES[sp.rarity]}${c.trophy ? '  ·  TROPHY!' : ''}`,
    0, 72, '800 20px system-ui, sans-serif', RARITY_COLORS[sp.rarity], 'center');
  text(ctx, `${c.lenCm} cm   ·   ${c.kg.toFixed(2)} kg   ·   sold for ◉ ${c.worth}`,
    0, 108, FONT.h2, '#ffe9a8', 'center');
  text(ctx, sp.note, 0, 142, FONT.small, '#b9d6e2', 'center');
  ctx.restore();
}

export function drawTitle(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, 'rgba(8,26,44,0.30)'); g.addColorStop(0.62, 'rgba(8,26,44,0.06)');
  g.addColorStop(1, 'rgba(8,26,44,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  text(ctx, 'EMBERFIN COVE', VIEW.w / 2, 150, FONT.title, '#fff3d6', 'center');
  ctx.restore();
  text(ctx, 'One golden day of fishing — dawn to dusk, twelve species, one legend.',
    VIEW.w / 2, 216, 'italic 600 25px Georgia, serif', '#ffe9c4', 'center');
  const lines = [
    'Aim with the mouse · HOLD Space to charge · release to cast',
    'Nibbles tease — strike only when the bobber PLUNGES',
    'Hold to reel, ease off when it runs, or the line snaps',
  ];
  lines.forEach((line, i) => {
    roundedPanel(ctx, VIEW.w / 2 - 392, 252 + i * 47, 784, 40, 12, 'rgba(8,28,42,0.66)');
    text(ctx, line, VIEW.w / 2, 272 + i * 47, '700 21px system-ui, sans-serif', '#eaf6fa', 'center');
  });
  const pulse = 0.72 + Math.sin(t * 3.4) * 0.28;
  roundedPanel(ctx, VIEW.w / 2 - 220, 412, 440, 62, 16, `rgba(232,115,74,${0.82 + pulse * 0.18})`, '#ffd98a');
  text(ctx, '▶  START THE DAY', VIEW.w / 2, 444, '800 30px system-ui, sans-serif', '#ffffff', 'center');
  text(ctx, 'Enter / Click to start · 1-2-3 spots · L log · B shop · H help · M mute',
    VIEW.w / 2, 502, FONT.body, '#dceef5', 'center');
}

export function drawLogPanel(ctx, state, t) {
  dim(ctx);
  roundedPanel(ctx, 92, 66, 1096, 588, 24, 'rgba(9,34,50,0.97)', 'rgba(255,217,138,0.65)');
  text(ctx, 'CATCH LOG', 132, 112, FONT.h1, '#ffd98a');
  text(ctx, `CATCH ${state.log.length} fish`, 132, 150, FONT.h2, '#ffffff');
  text(ctx, `DAY WORTH ${dayWorth(state)}`, 1148, 112, FONT.h1, '#ffe9a8', 'right');
  text(ctx, `coins ◉ ${state.coins} · catch value ${state.log.reduce((s, c) => s + c.worth, 0)}`,
    1148, 150, FONT.body, '#b9d6e2', 'right');

  // left: today's catches, newest first, each with its worth
  text(ctx, 'TODAY’S CATCHES', 132, 192, '800 16px system-ui, sans-serif', '#9fe8c9');
  const rows = [...state.log].reverse().slice(0, 8);
  if (!rows.length) text(ctx, 'Nothing yet — the cove is waiting.', 132, 232, FONT.body, '#b9d6e2');
  rows.forEach((c, i) => {
    const y = 228 + i * 52;
    roundedPanel(ctx, 124, y - 23, 520, 46, 10, i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.10)');
    drawFish(ctx, c.species, 196, y, 104, 1, t, { wagAmp: 0.35, phase: i });
    text(ctx, c.species.name, 262, y - 8, '800 19px system-ui, sans-serif', '#ffffff');
    text(ctx, `${c.lenCm} cm · ${c.kg.toFixed(2)} kg · ${RARITY_NAMES[c.species.rarity]}`,
      262, y + 13, FONT.tiny, RARITY_COLORS[c.species.rarity]);
    text(ctx, `◉ ${c.worth}`, 628, y, FONT.h2, '#ffd166', 'right');
  });

  // right: species collection — silhouettes still to find
  text(ctx, `SPECIES ${new Set(state.log.map((c) => c.species.id)).size} / ${SPECIES.length}`,
    692, 192, '800 16px system-ui, sans-serif', '#9fe8c9');
  SPECIES.forEach((sp, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 692 + col * 156, y = 208 + row * 100;
    const caught = state.log.some((c) => c.species.id === sp.id);
    roundedPanel(ctx, x, y, 146, 90, 12,
      caught ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)',
      caught ? RARITY_COLORS[sp.rarity] : 'rgba(255,255,255,0.14)');
    drawFish(ctx, sp, x + 73, y + 34, 108, 1, t, { shadow: !caught, wagAmp: 0.4, phase: i * 1.3 });
    text(ctx, caught ? sp.name : '???', x + 73, y + 68, '800 14.5px system-ui, sans-serif',
      caught ? '#ffffff' : '#7d97a5', 'center');
    text(ctx, '★'.repeat(sp.rarity), x + 73, y + 83, FONT.tiny, RARITY_COLORS[sp.rarity], 'center');
  });
  text(ctx, 'L / Esc — back to the water', VIEW.w / 2, 630, FONT.body, '#b9d6e2', 'center');
}

const GEAR_STAT = (g) => g.kind === 'rod' ? `reach ${Math.round(g.reach * 100)}%`
  : g.kind === 'reel' ? `drag ×${g.drag}`
  : g.kind === 'lure' ? `bite ×${g.bite}` : `luck ×${g.luck}`;

export function drawShopPanel(ctx, state, t, clicks) {
  dim(ctx);
  roundedPanel(ctx, 72, 54, 1136, 612, 24, 'rgba(9,34,50,0.97)', 'rgba(255,217,138,0.65)');
  text(ctx, 'GEAR SHOP', 112, 100, FONT.h1, '#ffd98a');
  text(ctx, 'Gear changes the cast: reach, drag, who bites, rare luck.',
    112, 136, FONT.body, '#b9d6e2');
  text(ctx, `◉ ${state.coins}`, 1168, 100, FONT.h1, '#ffd166', 'right');
  text(ctx, `DAY WORTH ${dayWorth(state)}`, 1168, 136, FONT.body, '#ffe9a8', 'right');

  GEAR.forEach((g, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 104 + col * 274, y = 162 + row * 146, w = 258, h = 132;
    const owned = state.owned.has(g.id);
    const equipped = state.gear[g.kind] === g.id;
    const afford = state.coins >= g.price;
    roundedPanel(ctx, x, y, w, h, 14,
      equipped ? 'rgba(63,174,106,0.30)' : 'rgba(255,255,255,0.07)',
      equipped ? '#57c785' : owned ? 'rgba(255,217,138,0.6)' : 'rgba(255,255,255,0.2)');
    text(ctx, g.kind.toUpperCase(), x + 16, y + 20, '800 12.5px system-ui, sans-serif', '#9fc6d8');
    text(ctx, g.name, x + 16, y + 46, '800 21px system-ui, sans-serif', '#ffffff');
    wrapText(ctx, g.blurb, x + 16, y + 70, w - 32, 17, FONT.tiny, '#c4dae4');
    text(ctx, GEAR_STAT(g), x + 16, y + 104, '700 14px system-ui, sans-serif', '#9fe8c9');
    const label = equipped ? '✓ EQUIPPED' : owned ? 'EQUIP' : `◉ ${g.price}`;
    roundedPanel(ctx, x + w - 118, y + h - 42, 102, 30, 9,
      equipped ? '#3fae6a' : afford || owned ? '#e8734a' : 'rgba(255,255,255,0.14)');
    text(ctx, label, x + w - 67, y + h - 26, '800 15px system-ui, sans-serif',
      equipped || afford || owned ? '#ffffff' : '#8aa5b2', 'center');
    clicks.push({ x, y, w, h, action: 'buy', id: g.id });
  });
  text(ctx, 'Click a card to buy / equip · B / Esc — back to the water',
    VIEW.w / 2, 640, FONT.body, '#b9d6e2', 'center');
}

export function drawHelpPanel(ctx) {
  dim(ctx);
  roundedPanel(ctx, 290, 92, 700, 536, 24, 'rgba(9,34,50,0.97)', 'rgba(255,217,138,0.65)');
  text(ctx, 'HOW TO FISH THE COVE', VIEW.w / 2, 140, FONT.h1, '#ffd98a', 'center');
  const rows = [
    ['Aim', 'Mouse or ← → — the gold ring is where the lure lands'],
    ['Cast', 'Hold Space / mouse to charge, release in the gold zone'],
    ['Read', 'Nibbles dip the bobber a little. Do NOT strike yet!'],
    ['Strike', 'When it PLUNGES and BITE! shows — Space / click fast'],
    ['Reel', 'Hold to reel. Ease off during a run or line snaps'],
    ['Slack', 'Too loose for long and the fish shakes free'],
    ['Spots', '1 Reed Shallows · 2 Sunken Arch · 3 Moonpool Deep'],
    ['Time', 'Dawn, golden hour and dusk wake different species'],
    ['Gear', 'B shop — rods reach farther, reels soften tension'],
    ['Log', 'L journal — every catch and what the day was worth'],
    ['Keys', 'P pause · M mute · Esc close panel'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 192 + i * 38;
    text(ctx, k, 356, y, '800 19px system-ui, sans-serif', '#9fe8c9');
    text(ctx, v, 452, y, FONT.body, '#eaf6fa');
  });
  text(ctx, 'H / Esc — back to the water', VIEW.w / 2, 600, FONT.body, '#b9d6e2', 'center');
}

export function drawDayEnd(ctx, state, t) {
  dim(ctx, 0.62);
  roundedPanel(ctx, 300, 96, 680, 528, 26, 'rgba(9,34,50,0.97)', '#ffd98a');
  text(ctx, 'DUSK AT EMBERFIN COVE', VIEW.w / 2, 152, '800 36px Georgia, serif', '#ffd98a', 'center');
  text(ctx, `CATCH ${state.log.length} fish`, VIEW.w / 2, 206, FONT.h1, '#ffffff', 'center');
  text(ctx, `DAY WORTH ${dayWorth(state)}`, VIEW.w / 2, 254, '800 44px system-ui, sans-serif', '#ffe9a8', 'center');
  const best = [...state.log].sort((a, b) => b.worth - a.worth)[0];
  if (best) {
    drawFish(ctx, best.species, VIEW.w / 2, 336, 330, 1, t, { wagAmp: 0.6 });
    text(ctx, `Best: ${best.species.name} · ${best.lenCm} cm · ${best.kg.toFixed(2)} kg · ◉ ${best.worth}`,
      VIEW.w / 2, 398, FONT.h2, '#ffffff', 'center');
  } else {
    text(ctx, 'The fish kept their secrets today.', VIEW.w / 2, 340, FONT.h2, '#b9d6e2', 'center');
  }
  text(ctx, `Species logged ${new Set(state.log.map((c) => c.species.id)).size}/${SPECIES.length} · ` +
    `Goals done ${state.questsDone.size}/${QUESTS.length} · Casts ${state.casts}`,
    VIEW.w / 2, 448, FONT.body, '#b9d6e2', 'center');
  roundedPanel(ctx, VIEW.w / 2 - 190, 492, 380, 58, 15, '#e8734a', '#ffd98a');
  text(ctx, '▶  FISH ANOTHER DAY', VIEW.w / 2, 522, '800 25px system-ui, sans-serif', '#ffffff', 'center');
  text(ctx, 'Enter / click — a new dawn, same cove', VIEW.w / 2, 582, FONT.small, '#b9d6e2', 'center');
}

function dim(ctx, alpha = 0.45) {
  ctx.fillStyle = `rgba(6,20,32,${alpha})`;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function wrapText(ctx, str, x, y, maxW, lineH, font, color) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      ctx.fillText(line, x, yy); yy += lineH; line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) ctx.fillText(line, x, yy);
}
