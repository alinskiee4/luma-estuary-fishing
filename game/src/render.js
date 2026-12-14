// render.js — painting the estuary on canvas: dusk sky, lantern pier,
// layered water, fish you can recognise by shape and pattern, and the line
// that ties the fisher to whatever is on the end of it.

import { VIEW, SPOTS, SPECIES, duskAmount, tideFor } from "./world.js";

const W = VIEW.width;
const H = VIEW.height;
const WL = VIEW.waterline;

function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

function drawSky(ctx, game) {
  const spot = SPOTS[game.spotIndex];
  const dusk = duskAmount(game.clock);
  const sky = ctx.createLinearGradient(0, 0, 0, WL);
  sky.addColorStop(0, mix(spot.palette.skyTop, "#0d1633", dusk * 0.55));
  sky.addColorStop(0.55, mix("#7d6aa8", "#3a3566", dusk * 0.5));
  sky.addColorStop(1, mix(spot.palette.skyLow, "#c2543a", dusk * 0.45));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WL);

  // Stars fade in as the light goes.
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const x = (i * 173.3) % W;
    const y = (i * 97.7) % 250;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(game.time * 0.8 + i));
    ctx.globalAlpha = dusk * tw * 0.85;
    ctx.fillStyle = "#fff6dd";
    ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
  }
  ctx.restore();

  // The sun sinks toward the water; a pale moon takes its place.
  const sunT = Math.min(1, Math.max(0, (game.clock - 990) / 260));
  const sunX = 880 + sunT * 90;
  const sunY = 150 + sunT * 225;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 210);
  glow.addColorStop(0, "rgba(255,214,140,0.95)");
  glow.addColorStop(0.25, "rgba(255,166,88,0.45)");
  glow.addColorStop(1, "rgba(255,140,80,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 220, sunY - 220, 440, 440);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 40, 0, Math.PI * 2);
  ctx.fillStyle = mix("#ffd98a", "#ff8a5c", sunT);
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = 0.25 + dusk * 0.75;
  ctx.beginPath();
  ctx.arc(170, 86, 26, 0, Math.PI * 2);
  ctx.fillStyle = "#f4ecd2";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(182, 78, 22, 0, Math.PI * 2);
  ctx.fillStyle = mix(spot.palette.skyTop, "#0d1633", dusk * 0.55);
  ctx.fill();
  ctx.restore();

  // Far hills and a lighthouse point, in deepening silhouette.
  ctx.fillStyle = mix("#4a4a72", "#1c2342", dusk * 0.6);
  ctx.beginPath();
  ctx.moveTo(0, WL);
  ctx.quadraticCurveTo(180, 268, 420, 336);
  ctx.quadraticCurveTo(640, 392, 860, 330);
  ctx.quadraticCurveTo(1080, 272, 1280, 344);
  ctx.lineTo(W, WL);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix("#38385c", "#141b36", dusk * 0.6);
  ctx.beginPath();
  ctx.moveTo(0, WL);
  ctx.quadraticCurveTo(300, 322, 560, 368);
  ctx.quadraticCurveTo(900, 402, 1280, 360);
  ctx.lineTo(W, WL);
  ctx.closePath();
  ctx.fill();

  // Lighthouse on the point, sweeping once the dusk settles.
  const lx = 1152, ly = 316;
  ctx.fillStyle = "#232946";
  ctx.fillRect(lx - 9, ly - 64, 18, 64);
  ctx.fillStyle = "#e8ddc2";
  ctx.fillRect(lx - 9, ly - 52, 18, 9);
  ctx.fillRect(lx - 9, ly - 30, 18, 9);
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(lx, ly - 70, 7, 0, Math.PI * 2); ctx.fill();
  if (dusk > 0.45) {
    const sweep = Math.sin(game.time * 0.45) * 0.5;
    ctx.save();
    ctx.globalAlpha = 0.13 + dusk * 0.1;
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath();
    ctx.moveTo(lx, ly - 70);
    ctx.lineTo(lx - 330, ly - 70 + Math.sin(sweep) * 150 - 34);
    ctx.lineTo(lx - 330, ly - 70 + Math.sin(sweep) * 150 + 34);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Painted cloud bands catching the last light.
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + game.time * (3 + i)) % 1500) - 110;
    const cy = 58 + i * 34;
    const cw = 150 + (i % 3) * 70;
    ctx.save();
    ctx.globalAlpha = 0.16 + (i % 3) * 0.05;
    ctx.fillStyle = i % 2 ? "#f7c8a8" : "#a8a8d8";
    for (const [ox, oy, r] of [[0,0,34],[42,6,26],[-46,8,24],[84,12,18]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, r * 1.9, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // A shooting star now and then, for the lantern-night wishers.
  const shoot = (game.time * 0.07 + 0.37) % 1;
  if (dusk > 0.55 && shoot < 0.09) {
    const sx = 300 + shoot * 5200, sy = 60 + shoot * 1500;
    const grad = ctx.createLinearGradient(sx, sy, sx - 90, sy - 26);
    grad.addColorStop(0, "rgba(255,250,220,0.95)"); grad.addColorStop(1, "rgba(255,250,220,0)");
    ctx.strokeStyle = grad; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 90, sy - 26); ctx.stroke();
  }
  // Pine ridge + village windows on the far shore.
  ctx.fillStyle = mix("#33365c", "#121a34", dusk * 0.6);
  for (let i = 0; i < 46; i++) {
    const x = 400 + i * 19 + ((i * 37) % 9);
    const hgt = 22 + ((i * 53) % 30);
    const base = 348 - Math.sin(i * 0.42) * 16;
    ctx.beginPath();
    ctx.moveTo(x - 9, base); ctx.lineTo(x, base - hgt); ctx.lineTo(x + 9, base);
    ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 26; i++) {
    const x = 470 + ((i * 173) % 740), y = 330 + ((i * 61) % 34);
    ctx.save();
    ctx.globalAlpha = (0.35 + dusk * 0.6) * (0.7 + 0.3 * Math.sin(game.time * 2 + i * 3));
    ctx.fillStyle = "#ffd98a"; ctx.fillRect(x, y, 4.5, 5.5);
    ctx.restore();
  }

  // Birds heading home.
  ctx.strokeStyle = "rgba(24,30,54,0.8)";
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 6; i++) {
    const bx = ((i * 230 + game.time * 14) % 1500) - 120;
    const by = 92 + i * 17 + Math.sin(game.time * 1.4 + i * 2) * 5;
    const flap = Math.sin(game.time * 7 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawWater(ctx, game) {
  const spot = SPOTS[game.spotIndex];
  const dusk = duskAmount(game.clock);
  const water = ctx.createLinearGradient(0, WL, 0, H);
  water.addColorStop(0, mix(spot.palette.waterTop, "#1d3d5e", dusk * 0.35));
  water.addColorStop(0.35, mix("#27607e", "#122c4c", dusk * 0.4));
  water.addColorStop(1, spot.palette.waterDeep);
  ctx.fillStyle = water;
  ctx.fillRect(0, WL, W, H - WL);

  // Sun glitter path.
  const sunT = Math.min(1, Math.max(0, (game.clock - 990) / 260));
  const sunX = 880 + sunT * 90;
  for (let i = 0; i < 46; i++) {
    const y = WL + 6 + i * 7;
    const spread = 26 + i * 3.4;
    const x = sunX + Math.sin(i * 12.9898 + game.time * 1.6) * spread;
    const len = 14 + ((i * 37) % 40) * (1 - i / 60);
    ctx.strokeStyle = `rgba(255,${190 - i * 2},110,${0.5 - i * 0.009})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }

  // Depth shelves: the spot's metres, drawn as soft bands with labels.
  const [d0, d1] = spot.depth;
  ctx.font = "italic 13px Georgia, serif";
  for (let i = 1; i <= 3; i++) {
    const y = WL + (H - WL) * (i / 4);
    ctx.strokeStyle = "rgba(190,225,245,0.13)";
    ctx.setLineDash([7, 9]);
    ctx.beginPath(); ctx.moveTo(398, y); ctx.lineTo(W - 14, y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(205,232,248,0.55)";
    ctx.fillText(`${Math.round(d0 + (d1 - d0) * (i / 4))} m`, W - 52, y - 6);
  }

  // Weed beds and rocks along the bottom.
  for (let i = 0; i < 26; i++) {
    const x = 420 + ((i * 137) % 830);
    const sway = Math.sin(game.time * 1.1 + i * 1.9) * 7;
    ctx.strokeStyle = `rgba(46,${120 + (i % 4) * 16},86,0.55)`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway, H - 44, x + sway * 1.8, H - 78 - (i % 5) * 13);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(24,42,62,0.8)";
  for (let i = 0; i < 8; i++) {
    const x = 460 + i * 108 + (i % 3) * 22;
    ctx.beginPath();
    ctx.ellipse(x, H - 8, 44 + (i % 3) * 16, 17, 0, Math.PI, 0);
    ctx.fill();
  }

  // God-rays slanting through the top metres.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 6; i++) {
    const rx = 520 + i * 128 + Math.sin(game.time * 0.4 + i) * 14;
    const grad = ctx.createLinearGradient(rx, WL, rx - 70, H);
    grad.addColorStop(0, `rgba(255,205,130,${0.1 - dusk * 0.05})`);
    grad.addColorStop(1, "rgba(255,205,130,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(rx, WL); ctx.lineTo(rx + 44, WL); ctx.lineTo(rx - 26, H); ctx.lineTo(rx - 96, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Bioluminescent plankton drifting with the tide.
  const tideDir = (game.tideArrow === "⇓") ? -1 : 1;
  for (let i = 0; i < 70; i++) {
    const x = 410 + ((i * 197 + game.time * (7 + (i % 5) * 3) * tideDir) % 860 + 860) % 860;
    const y = WL + 26 + ((i * 89) % 270);
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(game.time * 1.7 + i * 2.3));
    ctx.save();
    ctx.globalAlpha = (0.14 + dusk * 0.4) * tw;
    ctx.fillStyle = i % 4 ? "#9be7ff" : "#ffd98a";
    ctx.beginPath(); ctx.arc(x, y, i % 6 === 0 ? 2.6 : 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Tide current streaks: long arrows of moving water.
  ctx.lineCap = "round";
  for (let i = 0; i < 16; i++) {
    const y = WL + 30 + ((i * 67) % 250);
    const x = 430 + ((i * 281 + game.time * 46 * tideDir) % 900 + 900) % 900;
    ctx.strokeStyle = `rgba(190,232,255,${0.1 + (i % 3) * 0.05})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 34 * tideDir, y - 3, x + 72 * tideDir, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 72 * tideDir, y);
    ctx.lineTo(x + 60 * tideDir, y - 5); ctx.lineTo(x + 60 * tideDir, y + 5);
    ctx.stroke();
  }
  // Foam lace along the waterline + rising bubbles from the weed beds.
  ctx.strokeStyle = "rgba(245,252,255,0.5)"; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 300; x <= W; x += 16) {
    const y = WL + 3 + Math.sin(x * 0.05 + game.time * 2.2) * 2.4;
    if (x === 300) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < 26; i++) {
    const bx = 460 + ((i * 149) % 780);
    const by = H - 18 - ((game.time * (16 + (i % 4) * 7) + i * 67) % 250);
    ctx.strokeStyle = "rgba(220,245,255,0.4)"; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(bx + Math.sin(game.time * 2 + i) * 4, by, 2 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
  // Foreground kelp framing the right edge.
  for (let i = 0; i < 9; i++) {
    const x = 1196 + i * 11;
    const sway = Math.sin(game.time * 0.9 + i * 1.6) * 12;
    ctx.strokeStyle = `rgba(24,${86 + i * 6},64,0.85)`;
    ctx.lineWidth = 7 - i * 0.4; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, H + 6);
    ctx.bezierCurveTo(x + sway, H - 110, x - sway, H - 210, x + sway * 1.6, H - 300 - (i % 3) * 36);
    ctx.stroke();
    ctx.fillStyle = "rgba(52,140,96,0.8)";
    ctx.beginPath(); ctx.ellipse(x + sway, H - 170 - (i % 4) * 34, 13, 5.5, 0.7, 0, Math.PI * 2); ctx.fill();
  }

  // Surface ripple lines.
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 34; i++) {
    const y = WL + 4 + ((i * 53) % 120);
    const x = ((i * 211 + game.time * (6 + (i % 5) * 3)) % 1360) - 40;
    ctx.strokeStyle = `rgba(220,242,252,${0.16 - (y - WL) / 900})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 22, y - 2.5, x + 46, y);
    ctx.stroke();
  }
}

// One fish, drawn from its species: body shape, tail, fins and pattern.
export function drawFish(ctx, speciesId, x, y, size, dir, opts = {}) {
  const s = SPECIES[speciesId];
  const w = 74 * size;
  const h = (s.shape === "deep" ? 40 : s.shape === "broad" ? 34 : s.shape === "ribbon" ? 17 : 27) * size;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.tilt) ctx.rotate(opts.tilt);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const wag = Math.sin(opts.time * 9 + x * 0.05) * 0.16;
  // Rare fish carry their own light; every fish casts a soft shadow.
  if (s.rarity === "rare" || s.rarity === "legendary") {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, w * 0.85);
    g.addColorStop(0, s.rarity === "legendary" ? "rgba(150,220,255,0.4)" : "rgba(255,190,230,0.3)");
    g.addColorStop(1, "rgba(150,220,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-w, -w * 0.7, w * 2, w * 1.4);
  }
  ctx.save();
  ctx.globalAlpha *= 0.28;
  ctx.fillStyle = "#06121f";
  ctx.beginPath(); ctx.ellipse(0, h * 0.85, w * 0.46, h * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Tail.
  ctx.save();
  ctx.translate(-w / 2, 0);
  ctx.rotate(wag);
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  if (s.shape === "ribbon") {
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(-w * 0.55, -h * 0.5, -w * 0.72, h * 0.35);
    ctx.quadraticCurveTo(-w * 0.3, h * 0.3, 0, h * 0.22);
  } else {
    ctx.moveTo(0, 0); ctx.lineTo(-w * 0.34, -h * 0.62); ctx.lineTo(-w * 0.26, 0);
    ctx.lineTo(-w * 0.34, h * 0.62);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // Body.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, s.body);
  grad.addColorStop(0.62, s.body);
  grad.addColorStop(1, s.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (s.shape === "ribbon") {
    ctx.moveTo(-w / 2, 0);
    ctx.quadraticCurveTo(-w * 0.1, -h * 1.15, w * 0.32, -h * 0.4);
    ctx.quadraticCurveTo(w / 2, 0, w * 0.32, h * 0.45);
    ctx.quadraticCurveTo(-w * 0.1, h * 1.05, -w / 2, 0);
  } else {
    ctx.moveTo(-w / 2, 0);
    ctx.quadraticCurveTo(-w * 0.12, -h * 0.78, w * 0.3, -h * 0.42);
    ctx.quadraticCurveTo(w / 2, -h * 0.08, w / 2, 0);
    ctx.quadraticCurveTo(w / 2, h * 0.14, w * 0.28, h * 0.46);
    ctx.quadraticCurveTo(-w * 0.12, h * 0.72, -w / 2, 0);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(10,24,40,0.45)"; ctx.lineWidth = Math.max(1.4, 2 * size);
  ctx.stroke();
  // Wet highlight along the back.
  ctx.save();
  ctx.globalAlpha *= 0.5;
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = Math.max(1.6, 3 * size); ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-w * 0.34, -h * 0.3);
  ctx.quadraticCurveTo(0, -h * 0.58, w * 0.34, -h * 0.26);
  ctx.stroke();
  ctx.restore();

  // Dorsal + pectoral fins.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-w * 0.18, -h * 0.42);
  ctx.quadraticCurveTo(w * 0.02, -h * 0.95, w * 0.2, -h * 0.4);
  ctx.quadraticCurveTo(0, -h * 0.3, -w * 0.18, -h * 0.42);
  ctx.fill();
  ctx.save();
  ctx.translate(w * 0.08, h * 0.18);
  ctx.rotate(0.5 + wag * 1.6);
  ctx.beginPath();
  ctx.ellipse(0, h * 0.22, w * 0.13, h * 0.3, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Patterns that name the species at a glance.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.clip();
  if (s.pattern === "bands") {
    ctx.fillStyle = "rgba(120,58,10,0.55)";
    for (let i = 0; i < 4; i++) ctx.fillRect(-w * 0.32 + i * w * 0.19, -h / 2, w * 0.085, h);
  } else if (s.pattern === "stripe") {
    ctx.fillStyle = "rgba(70,150,180,0.75)";
    ctx.fillRect(-w / 2, -h * 0.09, w, h * 0.2);
  } else if (s.pattern === "scales") {
    ctx.strokeStyle = "rgba(255,220,170,0.5)";
    ctx.lineWidth = 1.6;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
      ctx.beginPath();
      ctx.arc(-w * 0.36 + c * w * 0.15, -h * 0.24 + r * h * 0.26, w * 0.085, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  } else if (s.pattern === "stars") {
    ctx.fillStyle = "rgba(255,246,200,0.95)";
    for (let i = 0; i < 9; i++) {
      const sx = -w * 0.38 + ((i * 53) % 70) / 100 * w;
      const sy = -h * 0.3 + ((i * 37) % 55) / 100 * h;
      ctx.beginPath(); ctx.arc(sx, sy, 2.6 * size, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s.pattern === "moon") {
    ctx.fillStyle = "rgba(240,240,215,0.9)";
    ctx.beginPath(); ctx.arc(-w * 0.05, -h * 0.12, h * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = s.body;
    ctx.beginPath(); ctx.arc(w * 0.02, -h * 0.2, h * 0.26, 0, Math.PI * 2); ctx.fill();
  } else if (s.pattern === "ribbon") {
    ctx.strokeStyle = "rgba(240,200,255,0.8)";
    ctx.lineWidth = 3 * size;
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.quadraticCurveTo(-w * 0.1, -h * 0.9, w * 0.34, -h * 0.1);
    ctx.stroke();
  } else if (s.pattern === "lantern") {
    ctx.fillStyle = "rgba(150,220,255,0.9)";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-w * 0.34 + i * w * 0.14, h * 0.08, 3.4 * size, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.pattern === "spots") {
    ctx.fillStyle = "rgba(255,235,240,0.9)";
    for (let i = 0; i < 10; i++) {
      const sx = -w * 0.4 + ((i * 61) % 78) / 100 * w;
      const sy = -h * 0.32 + ((i * 43) % 62) / 100 * h;
      ctx.beginPath(); ctx.arc(sx, sy, (2 + (i % 3)) * size, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s.pattern === "chevron") {
    ctx.strokeStyle = "rgba(20,40,30,0.55)";
    ctx.lineWidth = 3 * size;
    for (let i = 0; i < 4; i++) {
      const cx = -w * 0.3 + i * w * 0.2;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.06, -h * 0.34);
      ctx.lineTo(cx + w * 0.05, 0);
      ctx.lineTo(cx - w * 0.06, h * 0.34);
      ctx.stroke();
    }
  } else if (s.pattern === "opal") {
    for (let i = 0; i < 7; i++) {
      const sx = -w * 0.36 + ((i * 47) % 72) / 100 * w;
      const sy = -h * 0.28 + ((i * 31) % 54) / 100 * h;
      ctx.fillStyle = ["rgba(255,170,200,0.75)", "rgba(150,220,255,0.75)", "rgba(255,225,150,0.8)"][i % 3];
      ctx.beginPath(); ctx.arc(sx, sy, 4.2 * size, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s.pattern === "aurora") {
    for (let band = 0; band < 3; band++) {
      ctx.strokeStyle = ["rgba(120,255,220,0.85)", "rgba(190,140,255,0.8)", "rgba(255,170,220,0.75)"][band];
      ctx.lineWidth = 4.5 * size; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-w * 0.44, -h * 0.18 + band * h * 0.2);
      ctx.bezierCurveTo(-w * 0.15, -h * 0.42 + band * h * 0.2, w * 0.15, h * 0.05 + band * h * 0.16, w * 0.44, -h * 0.1 + band * h * 0.18);
      ctx.stroke();
    }
  } else if (s.pattern === "crown") {
    // The Leviathan wears a crown of cold light along its spine.
    for (let i = 0; i < 7; i++) {
      const sx = -w * 0.38 + i * w * 0.13;
      const g = ctx.createRadialGradient(sx, -h * 0.3, 1, sx, -h * 0.3, 16 * size);
      g.addColorStop(0, "rgba(170,235,255,0.95)");
      g.addColorStop(1, "rgba(120,200,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(sx - 17 * size, -h * 0.3 - 17 * size, 34 * size, 34 * size);
    }
    ctx.strokeStyle = "rgba(170,235,255,0.85)";
    ctx.lineWidth = 2.4 * size;
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, h * 0.18);
    ctx.quadraticCurveTo(0, h * 0.42, w * 0.42, h * 0.1);
    ctx.stroke();
  }
  // Scale sheen over every pattern.
  ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 1.3;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
    ctx.beginPath();
    ctx.arc(-w * 0.38 + c * w * 0.13, -h * 0.22 + r * h * 0.24, w * 0.07, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  ctx.restore();

  // Catfish whiskers, lanternfish lure.
  if (speciesId === "moon-catfish") {
    ctx.strokeStyle = "rgba(230,238,255,0.85)";
    ctx.lineWidth = 2 * size;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(w * 0.46, side * h * 0.08);
      ctx.quadraticCurveTo(w * 0.72, side * h * 0.3, w * 0.86, side * h * 0.12);
      ctx.stroke();
    }
  }
  if (speciesId === "king-lanternfish") {
    const glowX = w * 0.62, glowY = -h * 0.72;
    const g = ctx.createRadialGradient(glowX, glowY, 1, glowX, glowY, 34 * size);
    g.addColorStop(0, "rgba(190,240,255,0.95)");
    g.addColorStop(1, "rgba(120,200,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(glowX - 36 * size, glowY - 36 * size, 72 * size, 72 * size);
    ctx.strokeStyle = s.fin; ctx.lineWidth = 2.4 * size;
    ctx.beginPath();
    ctx.moveTo(w * 0.3, -h * 0.4);
    ctx.quadraticCurveTo(w * 0.55, -h * 0.85, glowX, glowY);
    ctx.stroke();
    ctx.fillStyle = "#dff6ff";
    ctx.beginPath(); ctx.arc(glowX, glowY, 5 * size, 0, Math.PI * 2); ctx.fill();
  }

  // Eye + gill.
  ctx.strokeStyle = "rgba(20,30,40,0.35)";
  ctx.lineWidth = 2 * size;
  ctx.beginPath();
  ctx.arc(w * 0.26, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(w * 0.36, -h * 0.14, 4.6 * size, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#14202e";
  ctx.beginPath(); ctx.arc(w * 0.375, -h * 0.14, 2.6 * size, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(w * 0.385, -h * 0.19, 1.1 * size, 0, Math.PI * 2); ctx.fill();
  // Mouth, open when the fish is fighting for the surface.
  ctx.strokeStyle = "rgba(16,28,42,0.65)"; ctx.lineWidth = Math.max(1.4, 2.2 * size); ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(w * 0.47, h * 0.08, h * 0.13, 0.5, 2.2);
  ctx.stroke();
  ctx.restore();
}

function drawShadows(ctx, game) {
  for (const s of game.shadows) {
    const y = WL + 34 + s.depth * (H - WL - 90) + Math.sin(s.wobble) * 5;
    const near = s.interest > 0.25;
    drawFish(ctx, s.speciesId, s.x, y, s.size * (near ? 0.95 : 0.8), s.dir, {
      time: game.time, alpha: near ? 0.92 : 0.5,
    });
    if (near) {
      ctx.save();
      ctx.globalAlpha = 0.35 + s.interest * 0.4;
      ctx.strokeStyle = "#ffe9a8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(s.x, WL + 5, 30 * s.size, 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawPier(ctx, game) {
  const dusk = duskAmount(game.clock);
  // Reeds at the bank.
  for (let i = 0; i < 30; i++) {
    const x = 6 + i * 7.5;
    const sway = Math.sin(game.time * 1.3 + i * 1.4) * 4;
    ctx.strokeStyle = i % 3 ? "#2e5d46" : "#3c7a54";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, WL + 58);
    ctx.quadraticCurveTo(x + sway, WL - 30, x + sway * 1.7, WL - 74 - (i % 5) * 15);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = "#6d4a26";
      ctx.fillRect(x + sway * 1.7 - 3, WL - 96 - (i % 5) * 15, 6, 26);
    }
  }
  // Bank.
  ctx.fillStyle = mix("#3d5a44", "#1e3328", dusk * 0.5);
  ctx.beginPath();
  ctx.moveTo(0, WL + 66);
  ctx.quadraticCurveTo(150, WL + 26, 300, WL + 44);
  ctx.lineTo(300, H); ctx.lineTo(0, H);
  ctx.closePath(); ctx.fill();

  // Pier deck + posts.
  const deckY = WL + 26;
  ctx.fillStyle = "#5d4126";
  for (let x = 120; x < 472; x += 34) ctx.fillRect(x, deckY, 30, 12);
  ctx.fillStyle = "#4a331e";
  ctx.fillRect(116, deckY + 10, 360, 7);
  for (const x of [150, 250, 350, 452]) {
    ctx.fillStyle = "#3c2a18";
    ctx.fillRect(x, deckY + 12, 13, 128);
    ctx.strokeStyle = "rgba(220,242,252,0.35)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x + 6, WL + 66, 20, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Lantern posts with warm halos and water reflections.
  const lanterns = [168, 330, 462];
  lanterns.forEach((x, i) => {
    const topY = deckY - 118 - (i === 1 ? 14 : 0);
    ctx.fillStyle = "#2e2114";
    ctx.fillRect(x - 3.5, topY, 7, deckY - topY);
    const flicker = 0.9 + Math.sin(game.time * 9 + i * 3.1) * 0.06 + Math.sin(game.time * 23 + i) * 0.04;
    const halo = ctx.createRadialGradient(x, topY - 12, 2, x, topY - 12, 86);
    halo.addColorStop(0, `rgba(255,205,110,${0.75 * flicker})`);
    halo.addColorStop(1, "rgba(255,170,80,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(x - 90, topY - 102, 180, 180);
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath(); ctx.arc(x, topY - 12, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#2e2114"; ctx.lineWidth = 2.6;
    ctx.strokeRect(x - 11, topY - 26, 22, 28);
    ctx.beginPath();
    ctx.moveTo(x - 14, topY - 26); ctx.lineTo(x, topY - 38); ctx.lineTo(x + 14, topY - 26);
    ctx.stroke();
    // Reflection shimmer.
    for (let r = 0; r < 9; r++) {
      const ry = WL + 52 + r * 13;
      const wob = Math.sin(game.time * 2.6 + r * 1.8 + i * 2) * (4 + r * 1.6);
      ctx.strokeStyle = `rgba(255,196,100,${0.34 - r * 0.034})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + wob - 12 - r * 1.6, ry);
      ctx.lineTo(x + wob + 12 + r * 1.6, ry);
      ctx.stroke();
    }
  });

  // String lights sagging between the lantern posts.
  const posts = [168, 330, 462];
  for (let sIdx = 0; sIdx < posts.length - 1; sIdx++) {
    const x0 = posts[sIdx], x1 = posts[sIdx + 1];
    const y0 = deckY - 132 - (sIdx === 0 ? 0 : 14), y1 = deckY - 132 - (sIdx === 0 ? 14 : 0);
    ctx.strokeStyle = "rgba(30,24,18,0.85)"; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 34, x1, y1);
    ctx.stroke();
    for (let b = 1; b < 8; b++) {
      const t = b / 8;
      const bx = x0 + (x1 - x0) * t;
      const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + 34) + t * t * y1;
      const glow = ctx.createRadialGradient(bx, by + 7, 1, bx, by + 7, 17);
      glow.addColorStop(0, "rgba(255,214,140,0.85)"); glow.addColorStop(1, "rgba(255,190,100,0)");
      ctx.fillStyle = glow; ctx.fillRect(bx - 18, by - 11, 36, 36);
      ctx.fillStyle = ["#ffd166", "#ff9e7a", "#9be7ff", "#ffb3d9"][b % 4];
      ctx.beginPath(); ctx.arc(bx, by + 7, 3.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // The pier cat, supervising. A gull keeps the far post.
  ctx.fillStyle = "#232946";
  ctx.beginPath(); ctx.ellipse(452, deckY - 9, 17, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(466, deckY - 20, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(460, deckY - 27); ctx.lineTo(462, deckY - 36); ctx.lineTo(467, deckY - 28);
  ctx.moveTo(469, deckY - 28); ctx.lineTo(474, deckY - 36); ctx.lineTo(475, deckY - 26);
  ctx.fill();
  ctx.strokeStyle = "#232946"; ctx.lineWidth = 4.5; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(436, deckY - 10);
  ctx.quadraticCurveTo(424, deckY - 26 + Math.sin(game.time * 1.8) * 4, 430, deckY - 40);
  ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(463, deckY - 21, 1.7, 0, Math.PI * 2); ctx.arc(470, deckY - 21, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#eef2f7";
  ctx.beginPath(); ctx.ellipse(150, deckY - 128, 15, 8.5, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(163, deckY - 136, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f2a13c";
  ctx.beginPath(); ctx.moveTo(168, deckY - 136); ctx.lineTo(180, deckY - 133); ctx.lineTo(168, deckY - 131); ctx.fill();
  ctx.fillStyle = "#22304a";
  ctx.beginPath(); ctx.arc(165, deckY - 138, 1.8, 0, Math.PI * 2); ctx.fill();

  // Tackle crate, bucket and a resting net on the deck.
  ctx.fillStyle = "#7a5527";
  ctx.fillRect(196, deckY - 30, 52, 30);
  ctx.strokeStyle = "#543a18"; ctx.lineWidth = 2;
  ctx.strokeRect(196, deckY - 30, 52, 30);
  ctx.beginPath(); ctx.moveTo(196, deckY - 15); ctx.lineTo(248, deckY - 15); ctx.stroke();
  ctx.fillStyle = "#8a94a6";
  ctx.beginPath();
  ctx.moveTo(404, deckY - 26); ctx.lineTo(438, deckY - 26);
  ctx.lineTo(433, deckY); ctx.lineTo(409, deckY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#bfe6ef";
  ctx.beginPath(); ctx.ellipse(421, deckY - 26, 17, 4, 0, 0, Math.PI * 2); ctx.fill();
}

function rodTip(game) {
  const cast = game.cast;
  const bend = game.phase === "fighting" && cast
    ? cast.tension * 46
    : game.phase === "charging" && cast ? cast.power * 26 : 6;
  return { x: game.fisherX + 118 - bend * 0.55, y: 252 + bend, bend };
}

function drawFisher(ctx, game) {
  const x = game.fisherX;
  const deckY = WL + 26;
  const bob = Math.sin(game.time * 1.8) * 1.6;
  const tip = rodTip(game);
  ctx.save();
  ctx.translate(x, deckY + bob);

  // Legs + boots.
  ctx.strokeStyle = "#2c3550"; ctx.lineWidth = 11; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-2, -62); ctx.lineTo(-10, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -62); ctx.lineTo(16, -4); ctx.stroke();
  ctx.fillStyle = "#1d2438";
  ctx.fillRect(-20, -8, 20, 8);
  ctx.fillRect(8, -8, 21, 8);
  // Coat.
  const coat = ctx.createLinearGradient(0, -138, 0, -56);
  coat.addColorStop(0, "#c2543a");
  coat.addColorStop(1, "#96402a");
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17, -58);
  ctx.quadraticCurveTo(-21, -112, -9, -132);
  ctx.quadraticCurveTo(8, -140, 17, -126);
  ctx.quadraticCurveTo(21, -92, 15, -58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f2d38a";
  ctx.fillRect(-16, -82, 33, 7);
  // Head, hat, scarf.
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath(); ctx.arc(4, -148, 14.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#31506e";
  ctx.beginPath(); ctx.ellipse(4, -158, 24, 6.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4, -160, 14, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(-10, -162, 28, 5);
  ctx.fillStyle = "#2e7d8c";
  ctx.beginPath();
  ctx.moveTo(-8, -136); ctx.lineTo(16, -136); ctx.lineTo(12, -122); ctx.lineTo(-4, -122);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#22304a";
  ctx.beginPath(); ctx.arc(11, -149, 2.2, 0, Math.PI * 2); ctx.fill();
  // Arms to the rod handle.
  const handX = 44, handY = -104;
  ctx.strokeStyle = "#a84a30"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(10, -124); ctx.quadraticCurveTo(30, -112, handX, handY); ctx.stroke();
  ctx.strokeStyle = "#96402a";
  ctx.beginPath(); ctx.moveTo(6, -118); ctx.quadraticCurveTo(24, -98, handX - 8, handY + 9); ctx.stroke();
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath(); ctx.arc(handX, handY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(handX - 8, handY + 9, 5.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod, bent by the cast or the fight.
  const handle = { x: x + 36, y: deckY - 96 + bob };
  const grip = { x: x + 52, y: deckY - 108 + bob };
  ctx.strokeStyle = "#6d4a26"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(handle.x, handle.y); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = "#8a6134"; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo(x + 96, 268 + tip.bend * 0.4, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = "#c9a24a";
  ctx.beginPath(); ctx.arc(grip.x - 3, grip.y + 11, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#7a5c1e"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(grip.x - 3, grip.y + 11, 8, 0, Math.PI * 2); ctx.stroke();
  return tip;
}

function drawLineAndBobber(ctx, game, tip) {
  const cast = game.cast;
  if (!cast) return;
  let end = null;
  if (game.phase === "flying" || game.phase === "waiting" || game.phase === "bite") {
    end = { x: cast.bobberX, y: cast.bobberY };
  } else if (game.phase === "fighting" && cast.hooked) {
    const leap = cast.fishDepth < 0.3 ? Math.sin((0.3 - cast.fishDepth) / 0.3 * Math.PI) : 0;
    end = { x: cast.fishX + 44, y: WL + 18 + cast.fishDepth * (H - WL - 80) - leap * 86 };
  } else if (game.phase === "caught" && cast.hooked) {
    end = { x: game.fisherX + 196, y: WL - 30 + Math.sin(game.time * 6) * 7 };
  }
  if (!end) return;
  const tension = game.phase === "fighting" ? cast.tension : 0.25;
  const sag = Math.max(2, 46 * (1 - tension));
  ctx.strokeStyle = tension > 0.82 ? "rgba(255,120,110,0.95)" : "rgba(255,248,225,0.9)";
  ctx.lineWidth = tension > 0.82 ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();

  if (game.phase !== "fighting" && game.phase !== "caught") {
    // Red-and-white bobber.
    ctx.save();
    ctx.translate(end.x, end.y);
    ctx.rotate(Math.sin(game.time * 3) * 0.14);
    ctx.fillStyle = "#e84a3c";
    ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#fff6e0";
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = "rgba(30,40,60,0.5)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#e84a3c"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -17); ctx.stroke();
    ctx.restore();
  }
  if (game.phase === "bite") {
    const pulse = 1 + Math.sin(game.time * 18) * 0.14;
    ctx.save();
    ctx.translate(end.x, end.y - 58);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#ffd166";
    ctx.strokeStyle = "#8a5a10"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#51360f";
    ctx.font = "bold 30px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("!", 0, 11);
    ctx.restore();
  }
}

function drawHookedFish(ctx, game) {
  const cast = game.cast;
  if (!cast || !cast.hooked) return;
  if (game.phase === "fighting") {
    const leap = cast.fishDepth < 0.3 ? Math.sin((0.3 - cast.fishDepth) / 0.3 * Math.PI) : 0;
    const y = WL + 30 + cast.fishDepth * (H - WL - 80) - leap * 86;
    const size = (cast.boss ? 1.9 : 1.22) + Math.min(1.3, cast.hooked.kg * 0.26);
    const dir = cast.surge > 0 ? 1 : -1;
    // Crown splash + expanding rings where it breaks the surface.
    if (leap > 0.12) {
      for (let r = 0; r < 3; r++) {
        ctx.strokeStyle = `rgba(240,252,255,${0.65 - r * 0.18})`; ctx.lineWidth = 3 - r * 0.6;
        ctx.beginPath();
        ctx.ellipse(cast.fishX, WL + 7, 52 + r * 34 + Math.sin(game.time * 6 + r) * 6, 8 + r * 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(240,252,255,0.92)";
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * Math.PI;
        const dist = 34 + ((i * 37) % 52) + Math.sin(game.time * 9 + i) * 7;
        const px = cast.fishX + Math.cos(a) * dist * 1.45;
        const py = WL + 2 - Math.sin(a) * dist * (0.75 + leap * 0.5);
        ctx.beginPath(); ctx.arc(px, py, 2.2 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
    }
    drawFish(ctx, cast.hooked.speciesId, cast.fishX, y, size, dir, {
      time: game.time, tilt: (cast.surge > 0 ? 0.12 : -0.08) - leap * 0.42 * dir,
    });
    // Thrashing spray when it nears the surface.
    if (cast.fishDepth < 0.42) {
      ctx.fillStyle = "rgba(235,250,255,0.85)";
      for (let i = 0; i < 14; i++) {
        const px = cast.fishX + Math.sin(i * 2.7 + game.time * 11) * 52;
        const py = WL + 2 - Math.abs(Math.sin(i * 1.9 + game.time * 13)) * 26;
        ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (game.phase === "caught") {
    const x = game.fisherX + 168;
    const y = WL - 18 + Math.sin(game.time * 6) * 7;
    const size = 0.95 + Math.min(0.95, cast.hooked.kg * 0.22);
    // Sparkle burst behind the prize.
    const g = ctx.createRadialGradient(x, y, 4, x, y, 120);
    g.addColorStop(0, "rgba(255,226,150,0.75)");
    g.addColorStop(1, "rgba(255,226,150,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 125, y - 125, 250, 250);
    drawFish(ctx, cast.hooked.speciesId, x, y, size, 1, {
      time: game.time, tilt: Math.sin(game.time * 6) * 0.22 - 0.3,
    });
    ctx.fillStyle = "#fff3c4";
    for (let i = 0; i < 12; i++) {
      const a = i * 0.9 + game.time * 2.4;
      const r = 66 + Math.sin(game.time * 5 + i) * 14;
      const sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r * 0.62;
      ctx.save();
      ctx.translate(sx, sy); ctx.rotate(a);
      ctx.fillRect(-6, -1.4, 12, 2.8);
      ctx.fillRect(-1.4, -6, 2.8, 12);
      ctx.restore();
    }
  }
}

function drawEffects(ctx, game) {
  for (const r of game.ripples) {
    const t = r.age / 1.6;
    ctx.strokeStyle = `rgba(230,248,255,${0.55 * (1 - t)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, WL + 6, 12 + t * (r.big ? 74 : 38), 3.5 + t * 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const s of game.splashes) {
    const t = s.age / 0.7;
    ctx.fillStyle = `rgba(240,252,255,${0.9 * (1 - t)})`;
    const drops = s.big ? 22 : 12;
    for (let i = 0; i < drops; i++) {
      const a = (i / drops) * Math.PI - Math.PI;
      const dist = (s.big ? 46 : 28) * t;
      const px = s.x + Math.cos(a) * dist * 1.5;
      const py = s.y + Math.sin(a) * dist - t * t * 18;
      ctx.beginPath(); ctx.arc(px, py, 2.8 - t * 1.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (game.weather.id === "rain") {
    ctx.strokeStyle = "rgba(200,228,248,0.4)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 110; i++) {
      const x = ((i * 149 + game.time * 260) % 1400) - 60;
      const y = ((i * 211 + game.time * 620) % 760) - 20;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17); ctx.stroke();
    }
  }
  if (game.weather.id === "fog") {
    for (let i = 0; i < 5; i++) {
      const y = 300 + i * 62 + Math.sin(game.time * 0.3 + i) * 8;
      const grad = ctx.createLinearGradient(0, y - 34, 0, y + 34);
      grad.addColorStop(0, "rgba(225,235,245,0)");
      grad.addColorStop(0.5, "rgba(225,235,245,0.34)");
      grad.addColorStop(1, "rgba(225,235,245,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, y - 34, W, 68);
    }
  }
  if (game.weather.id === "breeze") {
    ctx.strokeStyle = "rgba(255,248,230,0.35)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const x = ((i * 317 + game.time * 130) % 1500) - 110;
      const y = 150 + i * 34;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 42, y - 9, x + 88, y);
      ctx.stroke();
    }
  }
  // Fireflies over the bank, drifting lantern motes over the water.
  for (let i = 0; i < 34; i++) {
    const x = 60 + ((i * 211 + Math.sin(game.time * 0.5 + i * 2.1) * 36) % 1160);
    const y = 300 + ((i * 83) % 210) + Math.sin(game.time * 1.3 + i * 1.7) * 13;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(game.time * 2.1 + i * 2.9));
    ctx.save();
    ctx.globalAlpha = tw * 0.8;
    const g = ctx.createRadialGradient(x, y, 0.5, x, y, 11);
    g.addColorStop(0, "rgba(255,232,160,0.95)"); g.addColorStop(1, "rgba(255,220,140,0)");
    ctx.fillStyle = g; ctx.fillRect(x - 12, y - 12, 24, 24);
    ctx.restore();
  }
  // Vignette to seat the interface.
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, "rgba(8,12,26,0)");
  v.addColorStop(1, "rgba(8,12,26,0.34)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

// Each spot dresses the water differently: mangrove roots, lagoon lilies,
// lighthouse surf, or the deep channel's cold glow.
function drawSpotScenery(ctx, game) {
  const scenery = SPOTS[game.spotIndex].scenery;
  if (scenery === "mangroves") {
    ctx.strokeStyle = "rgba(38,64,48,0.9)";
    ctx.lineWidth = 7; ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const x = 560 + i * 128;
      for (const lean of [-34, 0, 34]) {
        ctx.beginPath();
        ctx.moveTo(x, WL - 6);
        ctx.quadraticCurveTo(x + lean * 0.4, WL + 52, x + lean, WL + 118);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(46,92,64,0.9)";
      ctx.beginPath(); ctx.ellipse(x, WL - 34, 58, 26, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (scenery === "lagoon") {
    for (let i = 0; i < 14; i++) {
      const x = 500 + ((i * 173) % 720);
      const y = WL + 16 + ((i * 61) % 110);
      ctx.fillStyle = "rgba(52,120,84,0.85)";
      ctx.beginPath(); ctx.ellipse(x, y, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
      if (i % 3 === 0) {
        ctx.fillStyle = "#f2a8c4";
        ctx.beginPath(); ctx.arc(x + 8, y - 6, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffd166";
        ctx.beginPath(); ctx.arc(x + 8, y - 6, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (scenery === "rocks") {
    ctx.fillStyle = "rgba(30,40,58,0.95)";
    for (let i = 0; i < 7; i++) {
      const x = 540 + i * 112;
      ctx.beginPath();
      ctx.moveTo(x - 52, WL + 26);
      ctx.lineTo(x - 18, WL - 30 - (i % 3) * 16);
      ctx.lineTo(x + 26, WL - 12);
      ctx.lineTo(x + 54, WL + 26);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(240,252,255,0.75)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, WL + 30, 58 + Math.sin(game.time * 2 + i) * 7, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (scenery === "deep") {
    // Cold light rises from below, where the old fish keeps.
    for (let i = 0; i < 9; i++) {
      const x = 560 + i * 84 + Math.sin(game.time * 0.7 + i * 2) * 12;
      const g = ctx.createRadialGradient(x, H - 30, 2, x, H - 30, 90);
      g.addColorStop(0, "rgba(110,210,255,0.28)");
      g.addColorStop(1, "rgba(110,210,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - 92, H - 150, 184, 150);
    }
  }
}

export function renderScene(ctx, game) {
  game.tideArrow = tideFor(game.clock, game.day).arrow;
  drawSky(ctx, game);
  drawWater(ctx, game);
  drawSpotScenery(ctx, game);
  drawShadows(ctx, game);
  drawPier(ctx, game);
  const tip = drawFisher(ctx, game);
  drawLineAndBobber(ctx, game, tip);
  drawHookedFish(ctx, game);
  drawEffects(ctx, game);
}
