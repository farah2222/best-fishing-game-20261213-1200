// fish-art.js — draws each species so it looks like itself: pike snout,
// catfish whiskers, koi patches, eel ribbon, ray wings, sturgeon plates.
// Pure canvas paths from the species-data rows; no images.

function bodyPath(ctx, body, L, H) {
  // Fish faces +x, centred on origin. L = length, H = half-height.
  ctx.beginPath();
  if (body === 'eel') {
    ctx.moveTo(L * 0.5, 0);
    ctx.bezierCurveTo(L * 0.2, -H * 0.85, -L * 0.25, -H * 0.6, -L * 0.5, 0);
    ctx.bezierCurveTo(-L * 0.25, H * 0.6, L * 0.2, H * 0.85, L * 0.5, 0);
  } else if (body === 'pike') {
    ctx.moveTo(L * 0.52, H * 0.08);
    ctx.bezierCurveTo(L * 0.34, -H * 0.55, L * 0.05, -H * 0.95, -L * 0.3, -H * 0.8);
    ctx.bezierCurveTo(-L * 0.44, -H * 0.7, -L * 0.46, -H * 0.25, -L * 0.44, 0);
    ctx.bezierCurveTo(-L * 0.46, H * 0.4, -L * 0.3, H * 0.85, 0, H * 0.9);
    ctx.bezierCurveTo(L * 0.3, H * 0.8, L * 0.44, H * 0.42, L * 0.52, H * 0.08);
  } else if (body === 'bream' || body === 'grouper') {
    ctx.moveTo(L * 0.46, 0);
    ctx.bezierCurveTo(L * 0.3, -H * 1.25, -L * 0.15, -H * 1.3, -L * 0.4, -H * 0.55);
    ctx.bezierCurveTo(-L * 0.5, 0, -L * 0.4, H * 0.6, -L * 0.12, H * 1.18);
    ctx.bezierCurveTo(L * 0.2, H * 1.25, L * 0.42, H * 0.7, L * 0.46, 0);
  } else if (body === 'ray') {
    ctx.moveTo(L * 0.42, 0);
    ctx.bezierCurveTo(L * 0.1, -H * 1.7, -L * 0.34, -H * 1.55, -L * 0.46, -H * 0.2);
    ctx.bezierCurveTo(-L * 0.2, H * 0.35, L * 0.18, H * 0.5, L * 0.42, 0);
  } else if (body === 'catfish') {
    ctx.moveTo(L * 0.5, H * 0.12);
    ctx.bezierCurveTo(L * 0.42, -H * 0.9, L * 0.05, -H * 1.05, -L * 0.28, -H * 0.75);
    ctx.bezierCurveTo(-L * 0.46, -H * 0.5, -L * 0.48, H * 0.3, -L * 0.3, H * 0.72);
    ctx.bezierCurveTo(L * 0.02, H * 1.05, L * 0.44, H * 0.75, L * 0.5, H * 0.12);
  } else {
    // perch, trout, koi, salmon, minnow, sturgeon: classic torpedo
    const blunt = body === 'koi' || body === 'sturgeon' ? 0.82 : 1;
    ctx.moveTo(L * 0.5, 0);
    ctx.bezierCurveTo(L * 0.36, -H * blunt, L * 0.02, -H, -L * 0.3, -H * 0.72);
    ctx.bezierCurveTo(-L * 0.45, -H * 0.5, -L * 0.47, -H * 0.15, -L * 0.45, 0);
    ctx.bezierCurveTo(-L * 0.47, H * 0.3, -L * 0.3, H * 0.78, 0, H * 0.95);
    ctx.bezierCurveTo(L * 0.3, H * 0.92, L * 0.45, H * 0.5, L * 0.5, 0);
  }
  ctx.closePath();
}

function tailPath(ctx, body, L, H, wag) {
  const x = -L * 0.44, spread = (body === 'koi' ? 1.25 : body === 'salmon' || body === 'trout' ? 1.1 : 0.95) * H;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  if (body === 'eel') {
    ctx.quadraticCurveTo(x - L * 0.16, -H * 0.5 + wag, x - L * 0.2, wag);
    ctx.quadraticCurveTo(x - L * 0.16, H * 0.5 + wag, x, 0);
  } else if (body === 'ray') {
    ctx.quadraticCurveTo(x - L * 0.3, H * 0.25 + wag, x - L * 0.52, H * 0.7 + wag * 1.6);
    ctx.quadraticCurveTo(x - L * 0.28, H * 0.05, x, -H * 0.1);
  } else if (body === 'koi' || body === 'bream') {
    ctx.bezierCurveTo(x - L * 0.14, -spread, x - L * 0.24, -spread * 0.7 + wag, x - L * 0.2, wag);
    ctx.bezierCurveTo(x - L * 0.24, spread * 0.7 + wag, x - L * 0.14, spread, x, 0);
  } else {
    // forked tail
    ctx.lineTo(x - L * 0.2, -spread + wag);
    ctx.quadraticCurveTo(x - L * 0.1, wag * 0.4, x - L * 0.2, spread + wag);
    ctx.closePath();
  }
  ctx.closePath();
}

function drawPattern(ctx, sp, L, H, seedRand) {
  const [main, dark, light] = sp.colors;
  ctx.save();
  bodyPath(ctx, sp.body, L, H);
  ctx.clip();
  if (sp.pattern === 'stripes') {
    ctx.fillStyle = dark; ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) {
      const x = L * 0.26 - i * L * 0.15;
      ctx.beginPath();
      ctx.moveTo(x, -H * 1.3); ctx.lineTo(x - L * 0.055, -H * 1.3);
      ctx.lineTo(x - L * 0.1, H * 1.3); ctx.lineTo(x - L * 0.045, H * 1.3);
      ctx.closePath(); ctx.fill();
    }
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = dark; ctx.globalAlpha = 0.6;
    for (let i = 0; i < 26; i++) {
      const x = (seedRand() - 0.45) * L * 0.92;
      const y = (seedRand() - 0.62) * H * 1.5;
      ctx.beginPath(); ctx.arc(x, y, 1.6 + seedRand() * H * 0.09, 0, 7); ctx.fill();
    }
    ctx.fillStyle = light; ctx.globalAlpha = 0.5;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.arc((seedRand() - 0.45) * L * 0.9, (seedRand() - 0.5) * H * 1.3, 1.4 + seedRand() * 2.4, 0, 7);
      ctx.fill();
    }
  } else if (sp.pattern === 'patches') {
    ctx.fillStyle = dark; ctx.globalAlpha = 0.92;
    const patches = [[0.3, -0.3, 0.34], [0.02, 0.25, 0.4], [-0.26, -0.28, 0.3], [0.42, 0.28, 0.2]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(px * L, py * H, pr * L * 0.42, pr * H * 1.15, 0.5, 0, 7);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = dark; ctx.globalAlpha = 0.4; ctx.lineWidth = Math.max(1, H * 0.045);
    for (let row = -3; row <= 3; row++) {
      for (let i = 0; i < 9; i++) {
        const x = L * 0.34 - i * L * 0.095 + (row % 2) * L * 0.045;
        ctx.beginPath(); ctx.arc(x, row * H * 0.3, H * 0.24, 0.25, Math.PI - 0.25); ctx.stroke();
      }
    }
    if (sp.body === 'sturgeon') {
      ctx.fillStyle = light; ctx.globalAlpha = 0.85;
      for (let i = 0; i < 7; i++) {
        const x = L * 0.3 - i * L * 0.11;
        ctx.beginPath();
        ctx.moveTo(x, -H * 0.32); ctx.lineTo(x - H * 0.2, 0); ctx.lineTo(x, H * 0.32); ctx.lineTo(x + H * 0.2, 0);
        ctx.closePath(); ctx.fill();
      }
    }
  } else if (sp.pattern === 'glow') {
    ctx.fillStyle = light; ctx.globalAlpha = 0.85;
    for (let i = 0; i < 9; i++) {
      const x = L * 0.34 - i * L * 0.095;
      ctx.beginPath(); ctx.arc(x, Math.sin(i * 1.7) * H * 0.3, Math.max(1.6, H * 0.09), 0, 7); ctx.fill();
    }
    ctx.strokeStyle = light; ctx.globalAlpha = 0.5; ctx.lineWidth = Math.max(1.2, H * 0.07);
    ctx.beginPath(); ctx.moveTo(L * 0.42, H * 0.18);
    ctx.quadraticCurveTo(0, H * 0.42, -L * 0.42, H * 0.1); ctx.stroke();
  }
  // belly light + back shade on every fish
  ctx.globalAlpha = 1;
  const grad = ctx.createLinearGradient(0, -H * 1.3, 0, H * 1.3);
  grad.addColorStop(0, 'rgba(0,0,0,0.22)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(255,255,255,0.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(-L * 0.55, -H * 1.4, L * 1.15, H * 2.8);
  ctx.restore();
}

// Deterministic per-species pattern seed so a species always looks itself.
function patternRand(id) {
  let s = 2166136261;
  for (const ch of id) { s ^= ch.charCodeAt(0); s = Math.imul(s, 16777619); }
  return () => { s = Math.imul(s ^ (s >>> 15), 2246822519); s ^= s >>> 13; return ((s >>> 0) % 10000) / 10000; };
}

// Draw one fish. len in px; dir 1 faces right, -1 left; t animates the wag.
export function drawFish(ctx, sp, x, y, len, dir = 1, t = 0, opts = {}) {
  const ratio = { eel: 0.085, pike: 0.11, minnow: 0.14, ray: 0.16, bream: 0.24, grouper: 0.23, catfish: 0.19 }[sp.body] || 0.17;
  const H = len * ratio;
  const wag = Math.sin(t * 7 + (opts.phase || 0)) * H * 0.35 * (opts.wagAmp ?? 1);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(opts.tilt || 0);
  ctx.scale(dir, 1);
  if (opts.shadow) { ctx.globalAlpha = 0.32; }
  const [main, dark, light] = sp.colors;

  // tail + dorsal + pectoral fins behind the body
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha = (opts.shadow ? 0.32 : 0.92);
  tailPath(ctx, sp.body, len, H, wag); ctx.fill();
  ctx.beginPath(); // dorsal fin
  if (sp.body === 'perch') { // spiny sail
    ctx.moveTo(len * 0.22, -H * 0.85);
    for (let i = 0; i < 6; i++) {
      const fx = len * 0.22 - i * len * 0.075;
      ctx.lineTo(fx - len * 0.035, -H * (1.55 - i * 0.09));
      ctx.lineTo(fx - len * 0.07, -H * 0.88);
    }
  } else if (sp.body !== 'eel' && sp.body !== 'ray') {
    ctx.moveTo(len * 0.18, -H * 0.9);
    ctx.quadraticCurveTo(-len * 0.05, -H * 1.5, -len * 0.3, -H * 0.72);
    ctx.quadraticCurveTo(-len * 0.05, -H * 0.95, len * 0.18, -H * 0.9);
  }
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); // pectoral fin, flapping
  const flap = Math.sin(t * 9 + (opts.phase || 0)) * 0.35;
  ctx.moveTo(len * 0.2, H * 0.35);
  ctx.quadraticCurveTo(len * 0.02, H * (1.05 + flap), -len * 0.1, H * 0.55);
  ctx.quadraticCurveTo(len * 0.05, H * 0.4, len * 0.2, H * 0.35);
  ctx.fill();

  // body
  ctx.globalAlpha = opts.shadow ? 0.32 : 1;
  const grad = ctx.createLinearGradient(0, -H, 0, H);
  grad.addColorStop(0, dark); grad.addColorStop(0.42, main); grad.addColorStop(1, light);
  ctx.fillStyle = opts.shadow ? '#0a2e3d' : grad;
  bodyPath(ctx, sp.body, len, H); ctx.fill();
  if (!opts.shadow) drawPattern(ctx, sp, len, H, patternRand(sp.id));

  if (!opts.shadow) {
    // gill curve + lateral line
    ctx.strokeStyle = 'rgba(20,30,35,0.35)'; ctx.lineWidth = Math.max(1, H * 0.06);
    ctx.beginPath(); ctx.arc(len * 0.3, 0, H * 0.78, -1.1, 1.1); ctx.stroke();
    // mouth: salmon hooked jaw, grouper gape, pike teeth line
    ctx.strokeStyle = 'rgba(20,30,35,0.55)'; ctx.lineWidth = Math.max(1.2, H * 0.07);
    ctx.beginPath();
    if (sp.body === 'salmon') {
      ctx.moveTo(len * 0.5, H * 0.05);
      ctx.quadraticCurveTo(len * 0.42, H * 0.42, len * 0.3, H * 0.3);
      ctx.quadraticCurveTo(len * 0.44, H * 0.55, len * 0.5, H * 0.28);
    } else if (sp.body === 'grouper' || sp.body === 'catfish') {
      ctx.ellipse(len * 0.44, H * 0.18, len * 0.055, H * 0.34, 0, 0, 7);
    } else {
      ctx.moveTo(len * 0.5, H * 0.1);
      ctx.quadraticCurveTo(len * 0.42, H * 0.3, len * 0.33, H * 0.24);
    }
    ctx.stroke();
    if (sp.body === 'pike') {
      ctx.fillStyle = '#f4f7e8';
      for (let i = 0; i < 5; i++) {
        const tx = len * 0.48 - i * len * 0.03;
        ctx.beginPath(); ctx.moveTo(tx, H * 0.14); ctx.lineTo(tx - 2, H * 0.34); ctx.lineTo(tx - 4, H * 0.14); ctx.fill();
      }
    }
    if (sp.body === 'catfish' || sp.body === 'koi') { // whiskers / barbels
      ctx.strokeStyle = sp.body === 'catfish' ? '#cfe0ff' : 'rgba(90,60,40,0.8)';
      ctx.lineWidth = Math.max(1.2, H * 0.055);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.47, H * 0.2);
        ctx.quadraticCurveTo(len * 0.62, H * (0.2 + s * 0.45), len * 0.7, H * (0.1 + s * 0.95));
        ctx.stroke();
        if (sp.body === 'catfish') {
          ctx.fillStyle = '#ffe9a8';
          ctx.beginPath(); ctx.arc(len * 0.7, H * (0.1 + s * 0.95), Math.max(2, H * 0.13), 0, 7); ctx.fill();
        }
      }
    }
    if (sp.body === 'sturgeon') { // pointed snout barbels
      ctx.strokeStyle = 'rgba(40,48,58,0.8)'; ctx.lineWidth = Math.max(1, H * 0.05);
      ctx.beginPath(); ctx.moveTo(len * 0.44, H * 0.3); ctx.quadraticCurveTo(len * 0.5, H * 0.62, len * 0.44, H * 0.8); ctx.stroke();
    }
    // eye with highlight
    const ex = len * 0.36, ey = -H * 0.28, er = Math.max(2, H * 0.17);
    ctx.fillStyle = '#f7f3df'; ctx.beginPath(); ctx.arc(ex, ey, er * 1.25, 0, 7); ctx.fill();
    ctx.fillStyle = '#14202a'; ctx.beginPath(); ctx.arc(ex + er * 0.2, ey, er * 0.72, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex + er * 0.42, ey - er * 0.3, er * 0.26, 0, 7); ctx.fill();
  }
  ctx.restore();
}

// A small leaping arc helper: position + tilt along a parabola, for splashes.
export function leapPose(p) {
  return { lift: Math.sin(Math.min(1, Math.max(0, p)) * Math.PI), tilt: (p - 0.5) * -1.5 };
}
