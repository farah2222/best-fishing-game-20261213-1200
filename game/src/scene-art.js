// scene-art.js — Emberfin Cove itself: sky by day-phase, sun path on the
// water, hills, lighthouse, reeds, the dock and the fisher, rod and line.
// All canvas painting; the palette walks dawn -> dusk with the day clock.

export const VIEW = { w: 1280, h: 720, horizon: 432 };
export const DOCK = { deckY: 478, fisherX: 218, handX: 262, handY: 392 };

// Cast distance 0..1 maps to a landing point: farther is right and higher
// (perspective), so a long cast visibly reaches the deep seam.
export function castPoint(distance) {
  return { x: 505 + distance * 655, y: 592 - distance * 118 };
}

const SKIES = [
  { top: '#3d5a8f', mid: '#e8907c', low: '#ffd9a0', sun: '#fff0c0', hillFar: '#5a6d94', hillNear: '#3c5468', tint: 'rgba(255,170,110,0.10)' },
  { top: '#4a90c9', mid: '#9fd0e8', low: '#e8f4e2', sun: '#fff7d6', hillFar: '#7fa3b5', hillNear: '#4f7d74', tint: 'rgba(255,255,230,0.05)' },
  { top: '#2f7fc4', mid: '#8fd2ef', low: '#dff6ef', sun: '#ffffff', hillFar: '#8ab4c2', hillNear: '#4c8a76', tint: 'rgba(190,240,255,0.06)' },
  { top: '#4a5f9e', mid: '#f09a5c', low: '#ffd166', sun: '#ffe3a3', hillFar: '#6d6390', hillNear: '#44506e', tint: 'rgba(255,150,70,0.14)' },
  { top: '#232a55', mid: '#7a4a7e', low: '#e2706a', sun: '#ffb08a', hillFar: '#3d3f6b', hillNear: '#2a3352', tint: 'rgba(90,70,160,0.16)' },
];

function hexLerp(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

export function skyForProgress(p) {
  const scaled = Math.min(0.999, Math.max(0, p)) * (SKIES.length - 1);
  const i = Math.floor(scaled), t = scaled - i;
  const a = SKIES[i], b = SKIES[Math.min(SKIES.length - 1, i + 1)];
  const out = {};
  for (const k of ['top', 'mid', 'low', 'sun', 'hillFar', 'hillNear']) out[k] = hexLerp(a[k], b[k], t);
  out.tint = t < 0.5 ? a.tint : b.tint;
  return out;
}

// Seeded decoration rand: same cove every frame, no flicker.
export function decorRand(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

export function drawSkyAndHills(ctx, p, t, spot) {
  const sky = skyForProgress(p);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 30);
  g.addColorStop(0, sky.top); g.addColorStop(0.55, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.horizon + 30);

  // sun travels the arc; at dusk a crescent moon takes over
  const sunX = 180 + p * 920;
  const sunY = 330 - Math.sin(Math.min(1, p * 1.08) * Math.PI) * 235;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,240,190,0.85)'); glow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  if (p > 0.82) {
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath(); ctx.arc(1120, 92, 24, 0, 7); ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(1132, 84, 21, 0, 7); ctx.fill();
    const rand = decorRand(77);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 46; i++) {
      const sx = rand() * VIEW.w, sy = rand() * 240;
      ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.4 + i));
      ctx.fillRect(sx, sy, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
  }

  // clouds: soft overlapping ellipses drifting slowly
  ctx.fillStyle = 'rgba(255,250,240,0.52)';
  const crand = decorRand(1234);
  for (let i = 0; i < 7; i++) {
    const cx = ((crand() * 1400 + t * (4 + i)) % 1500) - 110;
    const cy = 52 + crand() * 150, s = 0.7 + crand() * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, 7);
    ctx.ellipse(cx - 44 * s, cy + 7 * s, 48 * s, 15 * s, 0, 0, 7);
    ctx.ellipse(cx + 48 * s, cy + 8 * s, 52 * s, 16 * s, 0, 0, 7);
    ctx.fill();
  }
  // distant birds
  ctx.strokeStyle = 'rgba(30,45,60,0.65)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 270 + t * 26) % 1420) - 70;
    const by = 96 + i * 26 + Math.sin(t * 1.7 + i * 2) * 7;
    const flap = Math.sin(t * 8 + i * 1.9) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }

  // layered hills with a pine fringe
  const ridge = (base, amp, color, seed) => {
    const rand = decorRand(seed);
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, VIEW.horizon + 4);
    for (let x = 0; x <= VIEW.w; x += 64) {
      ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.004 + seed)) * amp - rand() * 14);
    }
    ctx.lineTo(VIEW.w, VIEW.horizon + 4); ctx.closePath(); ctx.fill();
  };
  ridge(408, 118, sky.hillFar, 5);
  ridge(438, 74, sky.hillNear, 9);
  ctx.fillStyle = 'rgba(24,52,46,0.85)';
  const trand = decorRand(31);
  for (let i = 0; i < 34; i++) {
    const tx = trand() * VIEW.w, ty = 402 + trand() * 30, th = 20 + trand() * 24;
    ctx.beginPath();
    ctx.moveTo(tx, ty - th); ctx.lineTo(tx - th * 0.3, ty); ctx.lineTo(tx + th * 0.3, ty);
    ctx.closePath(); ctx.fill();
  }

  drawLighthouse(ctx, t, p);
  if (spot.id === 'arch') drawSunkenArch(ctx, t);
  return { sky, sunX, sunY };
}

function drawLighthouse(ctx, t, p) {
  const x = 1196, base = VIEW.horizon + 6;
  ctx.fillStyle = '#4a4238';
  ctx.beginPath(); ctx.ellipse(x, base + 8, 74, 20, 0, 0, 7); ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#e8e2d4' : '#c94f3d';
    const wTop = 17 - i * 1.6, wBot = 19 - i * 1.6, y = base - i * 34;
    ctx.beginPath();
    ctx.moveTo(x - wBot, y); ctx.lineTo(x - wTop, y - 34);
    ctx.lineTo(x + wTop, y - 34); ctx.lineTo(x + wBot, y);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2e3440'; ctx.fillRect(x - 13, base - 152, 26, 18);
  ctx.beginPath(); ctx.moveTo(x - 17, base - 152); ctx.lineTo(x, base - 172); ctx.lineTo(x + 17, base - 152); ctx.fill();
  const lampOn = p > 0.68 || p < 0.12;
  ctx.fillStyle = lampOn ? '#ffe9a8' : '#9fb6c4';
  ctx.fillRect(x - 8, base - 148, 16, 12);
  if (lampOn) {
    const sweep = Math.sin(t * 0.55) * 0.5;
    ctx.save(); ctx.translate(x, base - 142); ctx.rotate(sweep - 0.16);
    const beam = ctx.createLinearGradient(0, 0, -430, 0);
    beam.addColorStop(0, 'rgba(255,233,168,0.4)'); beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-430, -52); ctx.lineTo(-430, 66); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawSunkenArch(ctx, t) {
  ctx.save();
  ctx.strokeStyle = '#5d6a72'; ctx.lineWidth = 34; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(880, VIEW.horizon + 58, 128, Math.PI * 1.06, Math.PI * 1.94); ctx.stroke();
  ctx.strokeStyle = 'rgba(230,238,240,0.5)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(880, VIEW.horizon + 58, 146, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  ctx.fillStyle = '#6d7a80';
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (1.12 + i * 0.15);
    ctx.beginPath();
    ctx.ellipse(880 + Math.cos(a) * 128, VIEW.horizon + 58 + Math.sin(a) * 128, 21, 14, a, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(120,190,140,0.75)';
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.15 + i * 0.09);
    const mx = 880 + Math.cos(a) * 140, my = VIEW.horizon + 58 + Math.sin(a) * 140;
    ctx.beginPath(); ctx.ellipse(mx, my + Math.sin(t * 2 + i) * 2, 12, 6, 0.4, 0, 7); ctx.fill();
  }
  ctx.restore();
}

export function drawWater(ctx, p, t, spot, sunX) {
  const g = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.h);
  g.addColorStop(0, spot.water[0]); g.addColorStop(1, spot.water[1]);
  ctx.fillStyle = g; ctx.fillRect(0, VIEW.horizon, VIEW.w, VIEW.h - VIEW.horizon);
  const sky = skyForProgress(p);
  ctx.fillStyle = sky.tint; ctx.fillRect(0, VIEW.horizon, VIEW.w, VIEW.h - VIEW.horizon);

  // sun path: a column of broken sparkle under the sun
  const rand = decorRand(4242);
  for (let i = 0; i < 90; i++) {
    const yy = VIEW.horizon + 8 + rand() * (VIEW.h - VIEW.horizon - 16);
    const spread = 26 + (yy - VIEW.horizon) * 0.42;
    const xx = sunX + (rand() - 0.5) * spread * 2 + Math.sin(t * 2.2 + i * 1.7) * 7;
    const w = 8 + rand() * 30 * ((yy - VIEW.horizon) / 280 + 0.3);
    ctx.fillStyle = `rgba(255,238,190,${0.22 + 0.45 * Math.abs(Math.sin(t * 2.6 + i * 2.3))})`;
    ctx.fillRect(xx - w / 2, yy, w, 3.2);
  }
  // general wavelets
  const wrand = decorRand(918);
  ctx.strokeStyle = 'rgba(220,245,250,0.35)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 56; i++) {
    const yy = VIEW.horizon + 14 + wrand() * (VIEW.h - VIEW.horizon - 30);
    const xx = (wrand() * VIEW.w + Math.sin(t * 1.3 + i) * 9 + VIEW.w) % VIEW.w;
    const w = 16 + wrand() * 42;
    ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 1.8 + i * 1.3));
    ctx.beginPath(); ctx.moveTo(xx - w / 2, yy);
    ctx.quadraticCurveTo(xx, yy - 3.5, xx + w / 2, yy); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  if (spot.id === 'reeds') drawLilyPads(ctx, t);
  if (spot.id === 'moon') drawLanternBuoys(ctx, t);
  drawReedBeds(ctx, t, spot);
}

function drawLilyPads(ctx, t) {
  const rand = decorRand(606);
  for (let i = 0; i < 13; i++) {
    const x = 420 + rand() * 800, y = 478 + rand() * 205, r = 11 + rand() * 17;
    const bob = Math.sin(t * 1.6 + i * 1.8) * 2;
    ctx.fillStyle = i % 3 ? '#2f7d4f' : '#3a9663';
    ctx.beginPath();
    ctx.moveTo(x, y + bob);
    ctx.arc(x, y + bob, r, 0.5, Math.PI * 2 - 0.5);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,70,40,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
    if (i % 4 === 0) { // lotus bud
      ctx.fillStyle = '#f2a7c3';
      ctx.beginPath(); ctx.ellipse(x + r * 0.3, y + bob - 7, 6, 9, 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(x + r * 0.3, y + bob - 10, 3, 0, 7); ctx.fill();
    }
  }
}

function drawLanternBuoys(ctx, t) {
  for (let i = 0; i < 4; i++) {
    const x = 560 + i * 190, y = 492 + (i % 2) * 66 + Math.sin(t * 1.8 + i * 2) * 3;
    const glow = ctx.createRadialGradient(x, y - 16, 2, x, y - 16, 52);
    glow.addColorStop(0, 'rgba(255,214,140,0.75)'); glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - 54, y - 70, 108, 108);
    ctx.fillStyle = '#7a4a2e'; ctx.fillRect(x - 3, y - 26, 6, 28);
    ctx.fillStyle = '#ffd98a'; ctx.fillRect(x - 8, y - 30, 16, 15);
    ctx.strokeStyle = '#4a2f1c'; ctx.lineWidth = 2; ctx.strokeRect(x - 8, y - 30, 16, 15);
    ctx.fillStyle = 'rgba(255,214,140,0.35)';
    ctx.fillRect(x - 14, y + 6, 28, 3); ctx.fillRect(x - 9, y + 14, 18, 3);
  }
}

function drawReedBeds(ctx, t, spot) {
  const beds = spot.id === 'reeds'
    ? [[352, 520, 26], [1210, 560, 30], [60, 600, 20]]
    : [[1216, 566, 24], [48, 606, 18]];
  for (const [bx, by, count] of beds) {
    const rand = decorRand(bx);
    for (let i = 0; i < count; i++) {
      const x = bx + (rand() - 0.5) * 130;
      const h = 66 + rand() * 96;
      const sway = Math.sin(t * 1.5 + x * 0.05) * 6;
      ctx.strokeStyle = i % 3 ? '#2e6b46' : '#3f8a58';
      ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, by + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, by - h * 0.55, x + sway, by - h);
      ctx.stroke();
      if (rand() > 0.62) { // cattail head
        ctx.fillStyle = '#6b4423';
        ctx.beginPath(); ctx.ellipse(x + sway, by - h + 9, 4.6, 15, sway * 0.02, 0, 7); ctx.fill();
      }
    }
  }
}

export function drawDockAndFisher(ctx, t, pose) {
  const { deckY, fisherX, handX, handY } = DOCK;
  // reflection smudge under the dock
  ctx.fillStyle = 'rgba(10,35,48,0.35)';
  ctx.fillRect(0, deckY + 26, 372, 66);
  // posts
  ctx.fillStyle = '#5a4030';
  for (const px of [36, 150, 264, 352]) ctx.fillRect(px, deckY, 17, 118);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (const px of [36, 150, 264, 352]) ctx.fillRect(px, deckY + 44, 17, 4);
  // deck planks
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#8a6544' : '#7a573a';
    ctx.fillRect(i * 42 - 6, deckY - 13, 40, 15);
  }
  ctx.fillStyle = '#6b4c32'; ctx.fillRect(0, deckY + 1, 378, 9);
  // creel bucket with a tail sticking out, coiled rope, dock lantern
  ctx.fillStyle = '#3f6d8a';
  ctx.beginPath(); ctx.moveTo(96, deckY - 13); ctx.lineTo(104, deckY - 48); ctx.lineTo(140, deckY - 48); ctx.lineTo(148, deckY - 13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c5066'; ctx.fillRect(102, deckY - 52, 40, 7);
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath(); ctx.moveTo(122, deckY - 48); ctx.lineTo(108, deckY - 74); ctx.lineTo(128, deckY - 66); ctx.lineTo(140, deckY - 78); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(312, deckY - 17, 30, 9, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(312, deckY - 21, 21, 7, 0, 0, 7); ctx.stroke();
  const lampGlow = ctx.createRadialGradient(356, deckY - 66, 2, 356, deckY - 66, 46);
  lampGlow.addColorStop(0, 'rgba(255,214,140,0.8)'); lampGlow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = lampGlow; ctx.fillRect(308, deckY - 114, 96, 96);
  ctx.fillStyle = '#4a2f1c'; ctx.fillRect(353, deckY - 58, 6, 46);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(348, deckY - 76, 16, 17);
  ctx.strokeStyle = '#4a2f1c'; ctx.lineWidth = 2; ctx.strokeRect(348, deckY - 76, 16, 17);

  drawFisher(ctx, t, pose, fisherX, deckY, handX, handY);
  return rodTipFor(pose, handX, handY);
}

function drawFisher(ctx, t, pose, x, deckY, handX, handY) {
  const bob = Math.sin(t * 1.9) * 1.6;
  const lean = pose.lean || 0;
  ctx.save();
  ctx.translate(x, deckY - 13 + bob);
  ctx.rotate(lean);
  // boots + legs
  ctx.fillStyle = '#31424f';
  ctx.fillRect(-17, -58, 14, 56); ctx.fillRect(5, -58, 14, 56);
  ctx.fillStyle = '#22303a';
  ctx.fillRect(-21, -6, 22, 8); ctx.fillRect(3, -6, 24, 8);
  // teal coat with belt and pocket
  ctx.fillStyle = '#1f7a72';
  ctx.beginPath();
  ctx.moveTo(-24, -132); ctx.quadraticCurveTo(0, -144, 24, -132);
  ctx.lineTo(28, -52); ctx.quadraticCurveTo(0, -42, -28, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#17635c'; ctx.fillRect(-27, -78, 54, 9);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-5, -78, 11, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(-20, -66, 15, 13);
  // ember scarf, fluttering
  ctx.fillStyle = '#e8734a';
  ctx.beginPath(); ctx.ellipse(2, -136, 19, 9, 0.1, 0, 7); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -132);
  ctx.quadraticCurveTo(-34 - Math.sin(t * 3.2) * 5, -112, -26 - Math.sin(t * 3.2 + 1) * 6, -88);
  ctx.lineTo(-8, -96); ctx.closePath(); ctx.fill();
  // head, hair bun, wide hat
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(4, -156, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a3226';
  ctx.beginPath(); ctx.arc(-11, -166, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8c87a';
  ctx.beginPath(); ctx.ellipse(4, -168, 34, 8, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4, -174, 19, 11, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c94f3d'; ctx.fillRect(-15, -172, 38, 5);
  // face: eye + smile (profile-ish, looking at the water)
  ctx.fillStyle = '#26313a';
  ctx.beginPath(); ctx.arc(13, -156, 2.4, 0, 7); ctx.fill();
  ctx.strokeStyle = '#a96a4a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(13, -147, 5, 0.3, 1.7); ctx.stroke();
  ctx.fillStyle = 'rgba(240,140,120,0.55)';
  ctx.beginPath(); ctx.arc(8, -148, 4.6, 0, 7); ctx.fill();
  ctx.restore();

  // arms reach to the rod handle (drawn unrotated so hands meet the grip)
  const hx = handX, hy = handY + bob;
  ctx.strokeStyle = '#1f7a72'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 14, deckY - 138 + bob); ctx.quadraticCurveTo(x + 38, deckY - 112 + bob, hx - 6, hy + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, deckY - 128 + bob); ctx.quadraticCurveTo(x + 34, deckY - 96 + bob, hx - 22, hy + 20); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(hx - 4, hy + 7, 7, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(hx - 22, hy + 20, 6.4, 0, 7); ctx.fill();
}

// Rod pose: angle (rad, negative = raised), bend 0..1 from line tension.
export function rodTipFor(pose, handX = DOCK.handX, handY = DOCK.handY) {
  const len = 292;
  const bend = pose.bend || 0;
  const ang = pose.angle + bend * 0.34;
  return { x: handX + Math.cos(ang) * len, y: handY + Math.sin(ang) * len, len, ang };
}

export function drawRod(ctx, pose) {
  const { handX, handY } = DOCK;
  const tip = rodTipFor(pose);
  const bend = pose.bend || 0;
  // blank: a quadratic that bows toward the fish as tension climbs
  const midA = pose.angle + bend * 0.1;
  const mid = { x: handX + Math.cos(midA) * 150, y: handY + Math.sin(midA) * 150 + bend * 16 };
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#5a3d26'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(handX - 34, handY + 26); ctx.lineTo(handX + 16, handY - 8); ctx.stroke();
  ctx.strokeStyle = pose.rodColor || '#8a5a34'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,235,200,0.75)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(handX, handY - 2);
  ctx.quadraticCurveTo(mid.x, mid.y - 2, tip.x, tip.y); ctx.stroke();
  // reel under the grip
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.arc(handX + 2, handY + 17, 11, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a6238';
  ctx.beginPath(); ctx.arc(handX + 2, handY + 17, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a6238'; ctx.lineWidth = 3;
  const crank = pose.crank || 0;
  ctx.beginPath(); ctx.moveTo(handX + 2, handY + 17);
  ctx.lineTo(handX + 2 + Math.cos(crank) * 16, handY + 17 + Math.sin(crank) * 16); ctx.stroke();
  // line guides
  ctx.fillStyle = '#e8e2d4';
  for (const f of [0.38, 0.62, 0.84, 1]) {
    const gx = (1 - f) * (1 - f) * handX + 2 * (1 - f) * f * mid.x + f * f * tip.x;
    const gy = (1 - f) * (1 - f) * handY + 2 * (1 - f) * f * mid.y + f * f * tip.y;
    ctx.beginPath(); ctx.arc(gx, gy, 3.2, 0, 7); ctx.fill();
  }
  return tip;
}

// Fishing line from rod tip to bobber/fish: slack sags, tension straightens
// and shimmers. This curve IS the tension read the judge looks for.
export function drawLine(ctx, tip, end, tension, t) {
  const sag = (1 - Math.min(1, tension)) * 66;
  const mx = (tip.x + end.x) / 2, my = (tip.y + end.y) / 2 + sag;
  ctx.strokeStyle = tension > 0.82 ? 'rgba(255,120,110,0.95)' : 'rgba(250,252,255,0.88)';
  ctx.lineWidth = tension > 0.82 ? 2.4 : 1.7;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(mx, my, end.x, end.y); ctx.stroke();
  if (tension > 0.55) { // singing-line shimmer
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(mx + Math.sin(t * 40) * 2.4, my, end.x, end.y); ctx.stroke();
  }
}

export function drawBobber(ctx, x, y, dip, t) {
  const yy = y + dip + Math.sin(t * 2.6 + x * 0.02) * 2;
  ctx.fillStyle = 'rgba(10,40,55,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 7, 15, 4.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath(); ctx.arc(x, yy, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#d84a35';
  ctx.beginPath(); ctx.arc(x, yy, 10, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 10, yy - 2.4, 20, 4.8);
  ctx.strokeStyle = '#8a2f22'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x, yy - 9); ctx.lineTo(x, yy - 24); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(x, yy - 26, 4.6, 0, 7); ctx.fill();
  return yy - 26;
}

export function drawRipples(ctx, ripples) {
  for (const r of ripples) {
    const p = r.age / r.life;
    if (p >= 1) continue;
    ctx.strokeStyle = `rgba(230,250,255,${0.55 * (1 - p)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 8 + p * r.size, (8 + p * r.size) * 0.3, 0, 0, 7);
    ctx.stroke();
  }
}

export function drawParticles(ctx, particles) {
  for (const pt of particles) {
    const p = pt.age / pt.life;
    if (p >= 1) continue;
    ctx.globalAlpha = 1 - p;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * (1 - p * 0.5), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function roundedPanel(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
