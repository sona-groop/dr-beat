// SPDX-License-Identifier: AGPL-3.0-or-later
// Dr. Beat: the pictures, drawn with a small "pen" that the Linux app (Cairo) and the web app
// (canvas) both provide: rect, circle, ring, line, poly, text.
// Pictures are only for sighted players: everything in them is also spoken.
// Copyright (C) 2026 Carol and Josh (jhdrummer3). All drawings are original.
"use strict";
var DBDR = (function () {
var WHITE = [1, 1, 1], INK = [0.1, 0.1, 0.16], GOLD = [1, 0.8, 0.25], RED = [0.85, 0.2, 0.2], GREEN = [0.25, 0.75, 0.4], NAVY = [0.13, 0.17, 0.42], BRASS = [0.86, 0.66, 0.22], GRAY = [0.55, 0.57, 0.62], WOOD = [0.5, 0.33, 0.2], SKY = [0.55, 0.78, 0.95], GRASS = [0.25, 0.55, 0.28], BLACK = [0, 0, 0], BAND = [0.02, 0.4, 0.2], PURPLE = [0.42, 0.16, 0.62], SILVER = [0.8, 0.83, 0.88], BLUE = [0.3, 0.65, 0.95];
var TINT = { gold: GOLD, silver: SILVER, purple: PURPLE, green: [0.1, 0.6, 0.3] };
var SKIN = [[0.93, 0.76, 0.6], [0.55, 0.37, 0.25], [0.78, 0.58, 0.42]];
var LOOK = { drbeat: [1, [0.8, 0.8, 0.83], [0.15, 0.3, 0.5]], sergeant: [2, [0.15, 0.12, 0.1], [0.35, 0.4, 0.25]], rivers: [1, [0.2, 0.12, 0.1], [0.5, 0.2, 0.4]], jamie: [0, [0.65, 0.35, 0.15], [0.85, 0.5, 0.2]], park: [0, [0.1, 0.08, 0.08], [0.2, 0.45, 0.6]], bell: [2, [0.5, 0.5, 0.5], [0.45, 0.2, 0.2]], osei: [2, [0.12, 0.1, 0.1], [0.92, 0.92, 0.95]], reed: [0, [0.55, 0.4, 0.25], [0.3, 0.35, 0.3]], nova: [2, [0.12, 0.08, 0.1], [0.42, 0.16, 0.62]] };
function horn(p, x, y, r, ins, hit) {   // the instrument, in front of the player. hit: 0 or 1, which stick is up
  if (hit !== undefined && /snare|tenors|bassdrum/.test(ins)) {   // the drumline, with moving sticks
    var u = hit ? 0.55 : 0, v = hit ? 0 : 0.55, by = ins === "bassdrum" ? 2.1 : 1.45;
    if (ins === "bassdrum") { p.circle(x, y + r * 2.1, r * 1.15, WHITE); p.ring(x, y + r * 2.1, r * 1.15, BAND, r * 0.22); p.circle(x, y + r * 2.1, r * 0.35, PURPLE); }
    else if (ins === "tenors") { [-1.1, -0.4, 0.4, 1.1].forEach(function (q) { p.rect(x + r * (q - 0.36), y + r * 1.5, r * 0.72, r * 0.75, GOLD); p.rect(x + r * (q - 0.36), y + r * 1.42, r * 0.72, r * 0.14, WHITE); }); }
    else { p.rect(x - r * 0.65, y + r * 1.5, r * 1.3, r * 0.85, WHITE); p.rect(x - r * 0.65, y + r * 1.42, r * 1.3, r * 0.14, SILVER); p.rect(x - r * 0.65, y + r * 1.85, r * 1.3, r * 0.16, BAND); }
    var sx = ins === "bassdrum" ? 1.5 : 0.9; p.line(x - r * sx, y + r * (by - 0.35), x - r * 0.25, y + r * (by - u), WOOD, Math.max(1.5, r * 0.14)); p.line(x + r * sx, y + r * (by - 0.35), x + r * 0.25, y + r * (by - v), WOOD, Math.max(1.5, r * 0.14)); return;
  }
  if (hit !== undefined && ins === "cymbals") { var gap = hit ? 0.15 : 0.75; p.poly([[x - r * gap, y + r * 0.6], [x - r * (gap + 0.3), y + r * 1.5], [x - r * gap, y + r * 2.4]], BRASS); p.poly([[x + r * gap, y + r * 0.6], [x + r * (gap + 0.3), y + r * 1.5], [x + r * gap, y + r * 2.4]], BRASS); return; }
  if (/snare|bassdrum|drumset/.test(ins)) { var k = ins === "snare" ? 0.55 : 0.95; p.rect(x - r * k, y + r * 1.5, r * k * 2, r * 0.8, ins === "drumset" ? RED : WHITE); p.rect(x - r * k, y + r * 1.45, r * k * 2, r * 0.12, GRAY); p.rect(x - r * k, y + r * 2.25, r * k * 2, r * 0.12, GRAY); p.line(x - r * 1.1, y + r * 0.9, x - r * 0.2, y + r * 1.45, WOOD, 4); p.line(x + r * 1.1, y + r * 0.9, x + r * 0.2, y + r * 1.45, WOOD, 4); return; }
  if (ins === "cymbals") { p.poly([[x - r * 0.15, y + r * 0.7], [x - r * 0.35, y + r * 1.6], [x - r * 0.15, y + r * 2.5]], BRASS); p.poly([[x + r * 0.15, y + r * 0.7], [x + r * 0.35, y + r * 1.6], [x + r * 0.15, y + r * 2.5]], BRASS); return; }
  if (ins === "piano") { p.rect(x - r * 1.6, y + r * 1.7, r * 3.2, r * 0.9, INK); p.rect(x - r * 1.5, y + r * 1.8, r * 3, r * 0.3, WHITE); for (var i = 0; i < 9; i++) p.rect(x - r * 1.4 + i * r * 0.33, y + r * 1.8, r * 0.12, r * 0.18, INK); return; }
  if (ins === "bass") { p.circle(x + r * 1.1, y + r * 2.3, r * 0.75, WOOD); p.circle(x + r * 1.1, y + r * 1.4, r * 0.55, WOOD); p.line(x + r * 1.1, y + r * 1.4, x + r * 1.1, y - r * 0.9, INK, r * 0.14); return; }
  if (/flute|clarinet/.test(ins)) { var c = ins === "flute" ? [0.85, 0.87, 0.92] : INK; if (ins === "flute") p.line(x - r * 0.2, y + r * 0.45, x + r * 1.9, y + r * 0.6, c, r * 0.13); else { p.line(x, y + r * 0.5, x + r * 0.35, y + r * 2.1, c, r * 0.17); p.poly([[x + r * 0.25, y + r * 2], [x + r * 0.5, y + r * 2], [x + r * 0.6, y + r * 2.3], [x + r * 0.2, y + r * 2.3]], c); } return; }
  if (/alto|tenor/.test(ins)) { p.line(x, y + r * 0.5, x + r * 0.3, y + r * 0.9, BRASS, r * 0.12); p.line(x + r * 0.3, y + r * 0.9, x + r * 0.35, y + r * 2.2, BRASS, r * 0.25); p.circle(x + r * 0.55, y + r * 2.3, r * 0.25, BRASS); p.poly([[x + r * 0.6, y + r * 2.4], [x + r * 0.75, y + r * 1.5], [x + r * 1.25, y + r * 1.4]], BRASS); return; }
  if (ins === "sousaphone") { p.ring(x, y + r * 1.2, r * 1.3, BRASS, r * 0.25); p.circle(x + r * 0.2, y - r * 1.9, r * 0.95, BRASS); p.circle(x + r * 0.2, y - r * 1.9, r * 0.65, INK); return; }
  var l = ins === "trombone" ? 2.6 : 1.7; p.line(x, y + r * 0.45, x + r * l, y + r * 0.45, BRASS, r * 0.13); p.poly([[x + r * (l - 0.3), y + r * 0.45], [x + r * (l + 0.35), y - r * 0.05], [x + r * (l + 0.35), y + r * 0.95]], BRASS); p.line(x + r * 0.5, y + r * 0.75, x + r * (l - 0.3), y + r * 0.75, BRASS, r * 0.1);
}
function person(p, x, y, r, o) {   // o: skin, hair, coat, uniform, ins, step
  var f = y + r * 5.2, st = (o.step || 0) * r * 0.5, legs = o.uniform ? INK : [0.25, 0.3, 0.5]; p.line(x - r * 0.4, y + r * 2.8, x - r * 0.45 - st, f, legs, r * 0.55); p.line(x + r * 0.4, y + r * 2.8, x + r * 0.45 + st, f, legs, r * 0.55); p.circle(x - r * 0.45 - st, f, r * 0.32, o.uniform ? WHITE : INK); p.circle(x + r * 0.45 + st, f, r * 0.32, o.uniform ? WHITE : INK);
  p.poly([[x - r * 1, y + r * 1.1], [x + r * 1, y + r * 1.1], [x + r * 0.8, y + r * 3], [x - r * 0.8, y + r * 3]], o.coat); if (o.uniform) { p.line(x - r * 0.9, y + r * 1.2, x + r * 0.7, y + r * 2.9, GOLD, r * 0.25); p.rect(x - r * 1.15, y + r * 1.05, r * 0.45, r * 0.2, SILVER); p.rect(x + r * 0.7, y + r * 1.05, r * 0.45, r * 0.2, SILVER); for (var b = 0; b < 4; b++) p.circle(x + r * 0.45, y + r * (1.35 + b * 0.32), r * 0.09, SILVER); for (b = 0; b < (o.spots || 0); b++) p.circle(x + r * [-0.55, 0.15, 0.6][b], y + r * [2.5, 2.7, 2.1][b], r * 0.2, [0.4, 0.27, 0.12]); }
  if (o.tie) { p.poly([[x - r * 0.15, y + r * 1.1], [x + r * 0.15, y + r * 1.1], [x + r * 0.22, y + r * 2.1], [x, y + r * 2.4], [x - r * 0.22, y + r * 2.1]], TINT[o.tie] || PURPLE); p.line(x - r * 0.15, y + r * 1.8, x + r * 0.15, y + r * 1.55, SILVER, r * 0.08); }
  p.line(x - r * 0.9, y + r * 1.4, x - r * 0.2, y + r * 1.9, o.coat, r * 0.4); p.line(x + r * 0.9, y + r * 1.4, x + r * 0.4, y + r * 1.8, o.coat, r * 0.4);
  p.circle(x, y - r * 0.12, r * 1.06, o.hair); p.circle(x, y + r * 0.05, r * 0.95, o.skin); p.circle(x - r * 0.33, y, r * 0.1, INK); p.circle(x + r * 0.33, y, r * 0.1, INK); p.line(x - r * 0.25, y + r * 0.45, x + r * 0.25, y + r * 0.45, [0.6, 0.2, 0.2], r * 0.09);
  if (o.uniform) { p.rect(x - r * 0.85, y - r * 1.7, r * 1.7, r * 1.15, PURPLE); p.rect(x - r * 0.95, y - r * 0.7, r * 1.9, r * 0.18, INK); p.circle(x, y - r * 1.2, r * 0.25, GOLD); p.line(x, y - r * 1.7, x, y - r * 2.6, TINT[o.plume] || SILVER, r * 0.4); }
  if (o.ins) horn(p, x, y, r, o.ins, o.hit);
}
function backdrop(p, sc, w, h, c) {
  var g = h * (sc.band ? 0.44 : 0.62), i; if (c) { p.rect(0, 0, w, h, BLACK); p.rect(0, g, w, 3, WHITE); return; }
  if (sc.place === "gym") { gym(p, w, h, g); return; }
  if (sc.place === "field" || sc.place === "stadium") {
    var night = sc.place === "stadium"; p.rect(0, 0, w, g, night ? [0.06, 0.08, 0.2] : dull(sc) ? [0.6, 0.64, 0.7] : SKY); if (!night && !dull(sc)) p.circle(w * 0.88, h * 0.14, h * 0.08, GOLD);
    if (night) { p.rect(0, g - h * 0.22, w, h * 0.22, [0.2, 0.2, 0.28]); for (i = 0; i < 130; i++) p.circle((i * 37 % 131) / 131 * w, g - h * (0.03 + (i % 5) * 0.042), h * 0.012, [RED, GOLD, WHITE, BLUE, GRAY][i * 7 % 5]); for (i = 0; i < 4; i++) { p.rect(w * (0.1 + i * 0.26), h * 0.1, w * 0.006, g - h * 0.1, GRAY); p.rect(w * (0.075 + i * 0.26), h * 0.05, w * 0.056, h * 0.07, [1, 1, 0.85]); } }
    else for (i = 0; i < 9; i++) p.circle(w * (0.03 + i * 0.12), g - h * 0.03, h * 0.07, [0.15, 0.4, 0.2]);
    p.rect(0, g, w, h - g, sc.wx && sc.wx.k === "snow" ? [0.88, 0.91, 0.95] : night ? [0.14, 0.4, 0.2] : GRASS); for (i = -1; i < 12; i++) p.line(w * (0.5 + (i - 5) * 0.085), g, w * (0.5 + (i - 5) * 0.16), h, WHITE, 2); return;
  }
  if (sc.place === "stage") { p.rect(0, 0, w, h, [0.08, 0.05, 0.12]); for (i = 0; i < 3; i++) p.poly([[w * (0.2 + i * 0.3), 0], [w * (0.05 + i * 0.3), g + h * 0.1], [w * (0.35 + i * 0.3), g + h * 0.1]], [0.22, 0.17, 0.25]); for (i = 0; i < 5; i++) { p.rect(w * i * 0.026, 0, w * 0.02, g, [0.55, 0.08, 0.14]); p.rect(w * (1 - 0.02 - i * 0.026), 0, w * 0.02, g, [0.55, 0.08, 0.14]); } p.rect(0, g, w, h - g, WOOD); return; }
  if (sc.place === "bus") { p.rect(0, 0, w, h, [0.3, 0.33, 0.4]); for (i = 0; i < 4; i++) { p.rect(w * (0.04 + i * 0.245), h * 0.12, w * 0.2, h * 0.3, SKY); p.rect(w * (0.04 + i * 0.245), h * 0.34, w * 0.2, h * 0.08, [0.4, 0.62, 0.35]); } p.rect(0, h * 0.86, w, h * 0.14, [0.2, 0.2, 0.24]); for (i = 0; i < 6; i++) p.rect(w * (0.02 + i * 0.165), h * 0.66, w * 0.14, h * 0.2, [0.75, 0.55, 0.15]); return; }
  if (sc.place === "city") { p.rect(0, 0, w, g, dull(sc) ? [0.6, 0.64, 0.7] : SKY); for (i = 0; i < 8; i++) { var bh = (sc.band ? 0.7 : 1) * h * [0.35, 0.5, 0.28, 0.55, 0.4, 0.3, 0.48, 0.36][i]; p.rect(w * i * 0.125, g - bh, w * 0.115, bh, [[0.55, 0.35, 0.3], [0.45, 0.48, 0.55], [0.7, 0.6, 0.45]][i % 3]); for (var q = 0; q < 6; q++) p.rect(w * (i * 0.125 + (q % 2 ? 0.065 : 0.02)), g - bh + h * (0.04 + Math.floor(q / 2) * 0.08), w * 0.03, h * 0.04, GOLD); } p.rect(0, g, w, h - g, [0.5, 0.5, 0.52]); return; }
  p.rect(0, 0, w, g, sc.place === "class" ? [0.9, 0.92, 0.86] : [0.88, 0.85, 0.78]); p.rect(0, g, w, h - g, [0.6, 0.45, 0.32]);
  if (sc.place === "class") { p.rect(w * 0.32, h * 0.07, w * 0.62, h * 0.46, [0.12, 0.3, 0.24]); for (i = 0; i < 5; i++) p.line(w * 0.36, h * (0.17 + i * 0.055), w * 0.9, h * (0.17 + i * 0.055), WHITE, 2); [[0.45, 0.39], [0.53, 0.335], [0.61, 0.28], [0.69, 0.335], [0.79, 0.225]].forEach(function (n) { p.circle(w * n[0], h * n[1], h * 0.026, WHITE); p.line(w * n[0] + h * 0.022, h * n[1], w * n[0] + h * 0.022, h * (n[1] - 0.13), WHITE, 3); }); }
  else { p.rect(w * 0.04, h * 0.08, w * 0.2, h * 0.3, SKY); p.line(w * 0.14, h * 0.08, w * 0.14, h * 0.38, WHITE, 5); for (i = 0; i < 6; i++) { p.rect(w * (0.62 + i * 0.06), h * 0.1, w * 0.052, h * 0.5, NAVY); p.circle(w * (0.665 + i * 0.06), h * 0.35, 4, GOLD); } }
}
function dull(sc) { return !!sc.wx && /rain|storm|snow|clouds/.test(sc.wx.k); }
function gym(p, w, h, g) {   // the gym: bleachers with people, two baskets, a shining floor with lines
  var i; p.rect(0, 0, w, g, [0.86, 0.84, 0.78]); for (i = 0; i < 4; i++) p.rect(0, g - h * (0.05 + i * 0.055), w, h * 0.03, [0.55, 0.36, 0.2]); for (i = 0; i < 90; i++) p.circle((i * 37 % 91) / 91 * w, g - h * (0.065 + (i % 4) * 0.055), h * 0.011, [RED, GOLD, WHITE, BLUE, PURPLE][i * 7 % 5]);
  [0.1, 0.9].forEach(function (k) { p.rect(w * k - h * 0.07, h * 0.04, h * 0.14, h * 0.1, WHITE); p.ring(w * k, h * 0.145, h * 0.025, RED, 3); p.line(w * k, h * 0.02, w * k, h * 0.04, GRAY, 4); }); p.rect(w * 0.36, h * 0.03, w * 0.28, h * 0.1, BAND); p.text("RIVERBEND", w * 0.5, h * 0.1, h * 0.06, GOLD, "center");
  p.rect(0, g, w, h - g, [0.82, 0.62, 0.38]); for (i = 0; i < 6; i++) p.line(0, g + (h - g) * i * 0.18, w, g + (h - g) * i * 0.18, [0.74, 0.54, 0.31], 1); p.line(w * 0.5, g, w * 0.5, h, WHITE, 3); p.ring(w * 0.5, g + (h - g) * 0.45, h * 0.13, WHITE, 3); p.line(0, g + 2, w, g + 2, WHITE, 3);
}
// A flag. (x, y) is the hand, a the angle of the pole (0 is straight up), wind from 0 to 1. The silk waves by itself.
function flag(p, x, y, len, a, t, wind, col) {
  var dx = Math.sin(a), dy = -Math.cos(a), tx = x + dx * len, ty = y + dy * len, mx = x + dx * len * 0.42, my = y + dy * len * 0.42, n = 7, top = [], mid = [], bot = [], i;
  for (i = 0; i <= n; i++) { var u = i / n, wave = Math.sin(t * (4 + wind * 7) - u * 5.5 + x * 0.05) * len * 0.09 * (0.35 + u) * (u ? 1 : 0), drop = (1 - wind) * u * u * len * 0.32, ex = u * len * (0.62 + wind * 0.2); top.push([tx + ex, ty + wave + drop]); mid.push([(tx + mx) / 2 + ex, (ty + my) / 2 + wave + drop]); bot.push([mx + ex, my + wave + drop]); }
  p.line(x - dx * len * 0.3, y - dy * len * 0.3, tx, ty, SILVER, Math.max(2, len * 0.03)); p.poly(top.concat(mid.slice().reverse()), TINT[col[0]] || PURPLE); p.poly(mid.concat(bot.slice().reverse()), TINT[col[1]] || GOLD); p.circle(tx, ty, Math.max(2, len * 0.035), GOLD);
}
// The whole band, marching: the color guard in the back, then the brass and the woodwinds, then the drumline, and you in front.
var BRASS_ROW = ["trumpet", "trumpet", "mellophone", "trombone", "sousaphone", "sousaphone", "trombone", "alto", "clarinet", "flute"], DRUM_ROW = ["snare", "snare", "snare", "tenors", "tenors", "bassdrum", "bassdrum", "cymbals"];
function band(p, sc, w, h, c, t) {
  var L = sc.live, on = L && L.beat > 0 && /beat|drill|listen|play/.test(L.k), beat = on ? L.beat : sc.still ? 0 : t * 1.6, b8 = (beat % 8) / 8, up = Math.sin(Math.PI * b8), wind = sc.wx ? sc.wx.w : sc.place === "gym" ? 0.12 : 0.35, coat = sc.uniform ? BAND : [0.42, 0.24, 0.6], step = on || !L ? (Math.floor(beat) % 2 ? 0.8 : -0.8) : 0, now = on && L.k === "drill" ? L.now : on && L.show ? ["left", "", "right", "", "up"][Math.floor(beat / 8) % 5] : "", fly = on ? (L.guard ? L.now : L.fly) : sc.fly || "", i;
  if (sc.still && !on) step = 0; var mx = now === "left" ? -up * w * 0.05 : now === "right" ? up * w * 0.05 : 0, my = now === "up" ? up * h * 0.025 : now === "down" ? -up * h * 0.02 : 0; if (L && L.guard) { mx = 0; my = 0; }
  var man = function (k, n, y, r, ins, more) { var o = { skin: SKIN[(k * 2 + n) % 3], hair: [[0.15, 0.1, 0.1], [0.75, 0.55, 0.25], [0.4, 0.22, 0.12]][k % 3], plume: sc.plume, coat: coat, uniform: sc.uniform, ins: ins, step: k % 2 ? step : -step }; for (var q in more) o[q] = more[q]; var x = w * (0.5 + (k - (n - 1) / 2) * 0.86 / n) + mx; person(p, x, h * y + my, h * r, o); return x; };
  var angle = function (k) { if (fly === "up") return -b8 * Math.PI * 4; if (fly === "space") return beat * Math.PI * 0.9; if (fly === "left") return -0.2 - up * 1.1; if (fly === "right") return 0.2 + up * 1.1; if (fly === "down") return up * 2; return sc.still && !on ? 0 : Math.sin(t * 1.3 + k * 0.4) * (0.08 + wind * 0.08); };
  var six = function (k, x, y, len) { flag(p, x, y - (fly === "up" ? up * h * 0.12 : 0), len, angle(k), sc.still ? 0 : t, wind, sc.silk || ["green", "silver"]); };
  var big = L && L.show, Y = big ? [0.4, 0.55, 0.71] : [0.4, 0.5, 0.6], R = big ? [0.029, 0.034, 0.042] : [0.021, 0.024, 0.029];   // the field show is drawn bigger
  for (i = 0; i < 6; i++) { var gx = man(i, 6, Y[0], R[0], "", { uniform: false, coat: PURPLE, step: step }); six(i, gx + h * R[0] * 1.4, h * (Y[0] + R[0] * 2.2) + my, h * R[0] * 8); }
  for (i = 0; i < 10; i++) man(i, 10, Y[1], R[1], BRASS_ROW[i]);
  for (i = 0; i < 8; i++) man(i, 8, Y[2], R[2], DRUM_ROW[i], { hit: on || !sc.still ? (Math.floor(beat * (i < 3 ? 4 : i < 5 ? 2 : 1)) + (i % 2)) % 2 : 0 });
  if (L && L.show) return; var me = { skin: SKIN[0], hair: [0.3, 0.18, 0.1], coat: coat, uniform: sc.uniform, spots: sc.spots, plume: sc.plume, ins: L && L.guard ? "" : sc.ins, step: step, hit: on ? Math.floor(beat * 2) % 2 : undefined };
  p.poly([[w * 0.5 + mx - h * 0.03, h * 0.6], [w * 0.5 + mx + h * 0.03, h * 0.6], [w * 0.5 + mx, h * 0.63]], GOLD); person(p, w * 0.5 + mx, h * 0.74, h * 0.032, me); if (L && L.guard) six(9, w * 0.5 + h * 0.05, h * 0.81, h * 0.26);
}
// Rain, snow, clouds and lightning. The lightning stands still: nothing here flashes.
function weather(p, sc, w, h, c, t) {
  var k = sc.wx && sc.wx.k, i, x, y, ink = c ? WHITE : [0.35, 0.45, 0.65]; if (!k) return; if (/clouds|rain|storm|snow|wind/.test(k)) for (i = 0; i < 4; i++) { x = ((i * 0.29 + t * 0.004 * (1 + sc.wx.w * 4)) % 1.2 - 0.1) * w; y = h * (0.06 + (i % 2) * 0.05); var gray = k === "storm" ? [0.3, 0.32, 0.4] : k === "rain" ? [0.5, 0.53, 0.6] : [0.93, 0.94, 0.96]; if (sc.live) continue; p.circle(x, y, h * 0.05, gray); p.circle(x + h * 0.06, y - h * 0.015, h * 0.06, gray); p.circle(x + h * 0.13, y, h * 0.05, gray); }
  if (k === "rain" || k === "storm") for (i = 0; i < 70; i++) { x = (i * 61 % 97) / 97 * w; y = ((i * 37 % 89) / 89 + t * 1.3) % 1 * h; p.line(x, y, x - h * 0.012 * (1 + sc.wx.w), y + h * 0.035, ink, 1.5); }
  if (k === "snow") for (i = 0; i < 80; i++) { y = ((i * 37 % 89) / 89 + t * 0.12 * (1 + i % 3 * 0.3)) % 1 * h; x = (i * 61 % 97) / 97 * w + Math.sin(t + i) * h * 0.02; p.circle(x, y, h * 0.008, c ? WHITE : [0.97, 0.98, 1]); }
  if (k === "storm" && !sc.live) { x = w * 0.8; p.poly([[x, h * 0.1], [x - h * 0.05, h * 0.25], [x - h * 0.012, h * 0.25], [x - h * 0.05, h * 0.4], [x + h * 0.045, h * 0.21], [x + h * 0.008, h * 0.21], [x + h * 0.045, h * 0.1]], GOLD); }
}
function meter(p, x, y, w, h, k, col, name) { p.rect(x - 2, y - 2, w + 4, h + 4, INK); p.rect(x, y, w, h, [0.85, 0.86, 0.9]); p.rect(x, y, w * Math.max(0, Math.min(1, k / 100)), h, k < 25 ? RED : col); p.text(name, x + w / 2, y + h * 0.78, h * 0.75, INK, "center"); }
var ARROW = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
function sign(p, x, y, r, k, col) { var d = ARROW[k]; if (!d) { p.rect(x - r * 0.75, y - r * 0.25, r * 1.5, r * 0.5, col); return; } var a = d[0], b = d[1]; p.line(x - a * r * 0.8, y - b * r * 0.8, x + a * r * 0.2, y + b * r * 0.2, col, r * 0.35); p.poly([[x + a * r, y + b * r], [x + a * r * 0.1 - b * r * 0.7, y + b * r * 0.1 + a * r * 0.7], [x + a * r * 0.1 + b * r * 0.7, y + b * r * 0.1 - a * r * 0.7]], col); }
function live(p, sc, w, h, c) {
  var L = sc.live, x, y = h * 0.16, i, paper = c ? [0.12, 0.12, 0.12] : [1, 0.99, 0.94], ink = c ? WHITE : INK; p.rect(w * 0.02, h * 0.03, w * 0.96, h * 0.26, paper);
  if (L.notes) {
    x = w * 0.2; if (L.k === "play") for (i = 0; i < 5; i++) p.line(w * 0.03, y + (i - 2) * h * 0.04, w * 0.97, y + (i - 2) * h * 0.04, GRAY, 1); p.line(x, h * 0.04, x, h * 0.28, RED, 5); var lo = 200, hi = 0; L.notes.forEach(function (n) { lo = Math.min(lo, n[1]); hi = Math.max(hi, n[1]); });
    L.notes.forEach(function (n) { var nx = x + n[0] * w * 0.25, ny = y - (n[1] - (lo + hi) / 2) * h * 0.012, col = n[2] ? GREEN : n[0] < -0.2 ? RED : ink; if (nx < w * 0.03 || nx > w * 0.97) return; if (n[3] === "left" || n[3] === "right") { sign(p, nx, y, h * 0.045, n[3], col); return; } p.circle(nx, ny, h * 0.022, col); p.line(nx + h * 0.019, ny, nx + h * 0.019, ny - h * 0.09, col, 3); });
  }
  if (L.k === "drill") { p.text("Now", w * 0.33, h * 0.1, h * 0.045, ink, "center"); sign(p, w * 0.33, y + h * 0.05, h * 0.06, L.now, GREEN); p.text("Next", w * 0.67, h * 0.1, h * 0.045, ink, "center"); if (L.next) sign(p, w * 0.67, y + h * 0.05, h * 0.06, L.next, BLUE); }
  if (L.k === "tune") { p.line(w * 0.1, y, w * 0.9, y, ink, 3); p.rect(w * 0.49, h * 0.06, w * 0.02, h * 0.2, GREEN); p.circle(w * (0.5 + (L.c || 0) * 0.008), y, h * 0.035, Math.abs(L.c) < 3 ? GREEN : GOLD); p.text("low", w * 0.07, y + h * 0.015, h * 0.04, ink, "center"); p.text("high", w * 0.93, y + h * 0.015, h * 0.04, ink, "center"); }
  if (L.k === "improv") for (i = 0; i < 7; i++) { p.rect(w * (0.1 + i * 0.116), h * 0.06, w * 0.1, h * 0.2, i === L.at ? GOLD : [0.35, 0.4, 0.65]); p.text(String(i + 1), w * (0.15 + i * 0.116), h * 0.19, h * 0.09, i === L.at ? INK : WHITE, "center"); }
  if (L.k === "fill") { p.rect(w * 0.42, h * 0.05, w * 0.16, h * 0.23, GRAY); p.rect(w * 0.425, h * (0.275 - 0.215 * Math.min(1, L.lvl)), w * 0.15, h * 0.215 * Math.min(1, L.lvl), BLUE); }
  if (L.k === "react" || L.k === "rest" || L.k === "listen") p.text(L.k === "rest" ? "A short rest" : L.k === "listen" ? (L.drums ? "The drumline" : L.show ? "The field show" : "Listen") : "Listen, and move!", w * 0.5, y + h * 0.02, h * 0.07, ink, "center");
  if (L.beat !== undefined) for (i = 0; i < 4; i++) p.circle(w * (0.44 + i * 0.04), h * 0.255, h * 0.014, L.beat >= 0 && Math.floor(L.beat) % 4 === i ? RED : GRAY);
}
function scene(p, sc, w, h, c) {
  var t = sc.still ? 0 : (Date.now() / 1000) % 86400; backdrop(p, sc, w, h, c); var L = sc.live, r = h * (L ? 0.052 : 0.07), y = h * (L ? 0.56 : 0.44), coat = sc.uniform ? BAND : [0.8, 0.25, 0.25], me = { skin: SKIN[0], hair: [0.3, 0.18, 0.1], coat: coat, uniform: sc.uniform, spots: sc.spots, plume: sc.plume, ins: sc.on ? "" : sc.ins, step: 0 }, i;
  if (L && L.beat > 0 && (L.k === "beat" || L.k === "drill")) me.step = Math.floor(L.beat) % 2 ? 0.8 : -0.8;
  if (sc.band) { band(p, sc, w, h, c, t); weather(p, sc, w, h, c, t); }
  else if (sc.place !== "class") { var all = ["flute", "clarinet", "trombone", "snare", "sousaphone", "alto"]; if (sc.place === "stage") all = ["piano", "bass", "drumset", "tenor", "trombone", "trumpet"]; for (i = 0; i < 6; i++) person(p, w * [0.08, 0.2, 0.32, 0.68, 0.8, 0.92][i], y - h * 0.03, r * 0.82, { skin: SKIN[i % 3], hair: [[0.15, 0.1, 0.1], [0.75, 0.55, 0.25], [0.4, 0.22, 0.12]][(i * 2) % 3], plume: sc.plume, tie: sc.place === "stage" && !sc.uniform ? sc.tie || "purple" : "", coat: sc.uniform ? BAND : sc.place === "stage" ? TINT[sc.vest] || INK : [[0.3, 0.5, 0.7], [0.5, 0.6, 0.35], [0.7, 0.55, 0.3]][i % 3], uniform: sc.uniform, ins: all[i], step: me.step }); if (sc.place === "stage" && !sc.uniform) { me.coat = TINT[sc.vest] || INK; me.tie = sc.tie || "purple"; } person(p, w * 0.5, y, r * 1.12, me); }
  else { var l = LOOK[sc.who] || LOOK.drbeat; person(p, w * 0.17, y, r * 1.1, { skin: SKIN[l[0]], hair: l[1], coat: l[2] }); if (sc.bar !== undefined) { p.rect(w * 0.32, h * 0.56, w * 0.62, h * 0.03, WHITE); p.rect(w * 0.32, h * 0.56, w * 0.62 * sc.bar, h * 0.03, GREEN); } }
  if (L && !L.show) live(p, sc, w, sc.band ? h * 0.62 : h, c); if (sc.body && !(L && L.show)) { var mw = w * 0.2, mh = h * (L ? 0.045 : 0.07), my = h * (L ? 0.94 : 0.9); meter(p, w * 0.03, my, mw, mh, sc.food, [0.95, 0.6, 0.35], "Food"); meter(p, w * 0.28, my, mw, mh, sc.water, BLUE, "Water"); meter(p, w * 0.53, my, mw, mh, sc.energy, GOLD, "Energy"); meter(p, w * 0.78, my, mw, mh, sc.jug, GREEN, "Jug"); }
  if (L) { var t = L.turn || L.last; if (t && !(L.intro)) { var ty = L.show ? h * 0.02 : sc.band ? h * 0.19 : h * 0.31, tw = L.show ? 0.9 : 0.6; t = t.length > 70 ? t.slice(0, 68) + "..." : t; p.rect(w * (0.5 - tw / 2), ty, w * tw, h * 0.07, INK); p.text(t, w * 0.5, ty + h * 0.05, Math.min(h * 0.045, w * 1.05 / Math.max(14, t.length)), GOLD, "center"); } if (L.n) p.text(L.hits + " / " + L.n, w * 0.93, sc.band ? h * 0.24 : h * 0.36, h * 0.045, c || sc.place === "stadium" || sc.place === "stage" ? WHITE : INK, "center"); }
}
function canvasPen(x) {
  var css = function (c) { return "rgb(" + Math.round(c[0] * 255) + "," + Math.round(c[1] * 255) + "," + Math.round(c[2] * 255) + ")"; };
  return {
    rect: function (a, b, w, h, c) { x.fillStyle = css(c); x.fillRect(a, b, w, h); },
    circle: function (a, b, r, c) { x.fillStyle = css(c); x.beginPath(); x.arc(a, b, Math.max(0.5, r), 0, Math.PI * 2); x.fill(); },
    ring: function (a, b, r, c, w) { x.strokeStyle = css(c); x.lineWidth = w || 2; x.beginPath(); x.arc(a, b, Math.max(0.5, r), 0, Math.PI * 2); x.stroke(); },
    line: function (a, b, c1, d, c, w) { x.strokeStyle = css(c); x.lineWidth = w || 2; x.lineCap = "round"; x.beginPath(); x.moveTo(a, b); x.lineTo(c1, d); x.stroke(); },
    poly: function (pts, c) { x.fillStyle = css(c); x.beginPath(); pts.forEach(function (q, i) { if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.fill(); },
    text: function (s, a, b, size, c, align) { x.fillStyle = css(c); x.font = "bold " + Math.max(8, size) + "px sans-serif"; x.textAlign = align === "center" ? "center" : "left"; x.fillText(s, a, b); }
  };
}
return { scene: scene, canvasPen: canvasPen };
})();
if (typeof module !== "undefined") module.exports = DBDR;
