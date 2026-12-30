// SPDX-License-Identifier: AGPL-3.0-or-later
// Dr. Beat: the sounds. The band is played from real recordings (www/samples, CC0), mixed here into whole
// tunes, with the player's own part left out. Zippers, water, footsteps and crowds are made here. Everything
// is uncompressed, at 48,000 samples a second in 24-bit stereo: nothing is squeezed into MP3 or OGG.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
"use strict";
function DrBeatSounds() {
var RATE = 48000, PI2 = Math.PI * 2;
function buf(sec) { var n = Math.max(1, Math.ceil(sec * RATE)); return { l: new Float32Array(n), r: new Float32Array(n) }; }
var seed = 1;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function noise() { return rnd() * 2 - 1; }
function put(b, i, v, pan) { if (i < 0 || i >= b.l.length) return; var p = pan || 0; b.l[i] += v * Math.min(1, 1 - p); b.r[i] += v * Math.min(1, 1 + p); }
function bandpass(f, q) {
  var w = PI2 * Math.min(f, RATE * 0.45) / RATE, a = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + a;
  var b0 = a / a0, b2 = -a / a0, a1 = -2 * c / a0, a2 = (1 - a) / a0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return function (x) { var y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
function lowpass(f) { var k = 1 - Math.exp(-PI2 * f / RATE), y = 0; return function (x) { y += k * (x - y); return y; }; }
function highpass(f) { var lp = lowpass(f); return function (x) { return x - lp(x); }; }
function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function at(t) { return Math.floor(t * RATE); }
function mix(a, b2, k, off) { var o0 = at(off || 0), n = Math.max(a.l.length, b2.l.length + o0), o = buf(n / RATE); for (var i = 0; i < n; i++) { o.l[i] = (a.l[i] || 0); o.r[i] = (a.r[i] || 0); } for (var j = 0; j < b2.l.length; j++) { o.l[j + o0] += b2.l[j] * k; o.r[j + o0] += b2.r[j] * k; } return o; }
function loopify(b, fade) { var n = b.l.length, f = at(fade); for (var i = 0; i < f; i++) { var k = i / f; b.l[i] = b.l[i] * k + b.l[n - f + i] * (1 - k); b.r[i] = b.r[i] * k + b.r[n - f + i] * (1 - k); } return { l: b.l.subarray(0, n - f), r: b.r.subarray(0, n - f) }; }
// ---- Building blocks ------------------------------------------------------------------------------------------
// A burst of filtered noise. shape(t 0..1) gives the loudness.
function burst(b, t0, dur, f, q, vol, pan, shape) { var bp = bandpass(f, q), s0 = at(t0), n = at(dur); for (var i = 0; i < n; i++) { var k = i / n; put(b, s0 + i, bp(noise()) * vol * (shape ? shape(k) : Math.exp(-k * 6)), pan); } }
function sweep(b, t0, dur, f0, f1, q, vol, pan) { var s0 = at(t0), n = at(dur), bp = bandpass(f0, q); for (var i = 0; i < n; i++) { var k = i / n; if (i % 64 === 0) bp = bandpass(f0 + (f1 - f0) * k, q); put(b, s0 + i, bp(noise()) * Math.sin(Math.PI * k) * vol, pan); } }
function thump(b, t0, f, decay, vol, pan, noiseAmt) { var s0 = at(t0), n = at(Math.min(1.2, 6 / decay)), lp = lowpass(f * 4); for (var i = 0; i < n; i++) { var t = i / RATE; put(b, s0 + i, (Math.sin(PI2 * f * t * (1 - t * 0.6)) + lp(noise()) * (noiseAmt || 0.4)) * Math.exp(-t * decay) * vol, pan); } }
function click(b, t0, f, vol, pan, len) { var s0 = at(t0), n = at(len || 0.02), bp = bandpass(f, 2); for (var i = 0; i < n; i++) put(b, s0 + i, (bp(noise()) * 1.5 + noise() * 0.3) * Math.exp(-i / (n / 5)) * vol, pan); }
function tone(b, t0, dur, f, vol, pan, o) {
  o = o || {}; var s0 = at(t0), n = at(dur), ph = 0, f1 = o.to || f, atk = o.attack || 0.005, rel = o.release || 0.03;
  for (var i = 0; i < n; i++) {
    var t = i / RATE, k = i / n, fr = (o.exp ? f * Math.pow(f1 / f, k) : f + (f1 - f) * k) * (1 + (o.vib || 0) * Math.sin(PI2 * (o.vibRate || 6) * t));
    ph += PI2 * fr / RATE; var w = o.wave === "square" ? (Math.sin(ph) > 0 ? 0.6 : -0.6) : o.wave === "saw" ? ((ph / PI2) % 1) * 1.2 - 0.6 : o.wave === "tri" ? Math.asin(Math.sin(ph)) * 0.64 : Math.sin(ph);
    var e = Math.min(1, t / atk) * Math.min(1, (dur - t) / rel) * (o.decay ? Math.exp(-t * o.decay) : 1);
    put(b, s0 + i, w * e * vol, pan);
  }
}
// "hm?", snores, laughs and babble. vowel: [F1, F2, F3].
var VOW = { a: [800, 1200, 2500], e: [450, 1900, 2600], i: [300, 2300, 3000], o: [500, 850, 2400], u: [350, 750, 2300], m: [260, 1100, 2300], uh: [600, 1300, 2400] };
function voice(b, t0, dur, f0, vowel, vol, pan, o) {
  o = o || {}; var V = VOW[vowel] || vowel, s0 = at(t0), n = at(dur), ph = 0, f1 = o.to || f0;
  var F = V.map(function (f, k) { return bandpass(f * (o.size || 1), k === 0 ? 5 : 8); }), g = [1, 0.6, 0.3], h = highpass(150);
  for (var i = 0; i < n; i++) {
    var t = i / RATE, k = i / n, fr = (f0 + (f1 - f0) * k) * (1 + (o.vib || 0.01) * Math.sin(PI2 * 5.5 * t)), e = Math.min(1, t / (o.attack || 0.03)) * Math.min(1, (dur - t) / (o.release || 0.05));
    ph += fr / RATE; var src = (ph % 1) * 2 - 1, br = noise() * (o.breath || 0.08);
    if (o.flutter) src *= 0.6 + 0.4 * Math.sin(PI2 * o.flutter * t);
    var v = 0; for (var j = 0; j < 3; j++) v += F[j](src + br) * g[j];
    put(b, s0 + i, h(v) * e * vol, pan);
  }
}
function babble(b, t0, dur, f0, vol, pan, fast) {
  var t = t0, end = t0 + dur, vs = ["a", "e", "i", "o", "u", "uh"];
  while (t < end - 0.1) { var d = (fast ? 0.05 : 0.09) + rnd() * (fast ? 0.06 : 0.14), f = f0 * (0.85 + rnd() * 0.35); voice(b, t, d, f, vs[Math.floor(rnd() * vs.length)], vol * (0.6 + rnd() * 0.4), pan, { to: f * (0.9 + rnd() * 0.2), attack: 0.01, release: 0.02 }); if (rnd() < 0.3) burst(b, t + d, 0.03, 4500, 2, vol * 0.3, pan); t += d + (rnd() < 0.2 ? 0.12 : 0.015); }
}
function laugh(b, t0, f0, vol, pan, count) { for (var k = 0; k < (count || 4); k++) { var t = t0 + k * 0.2; burst(b, t, 0.05, 1800, 1, vol * 0.3, pan, function (x) { return Math.sin(Math.PI * x); }); voice(b, t + 0.04, 0.13, f0 * (1.15 - k * 0.05), "a", vol, pan, { to: f0 * (1 - k * 0.05), breath: 0.2 }); } }

function bubbles(dur, vol) { var b = buf(dur); for (var t = 0; t < dur - 0.1; t += 0.03 + rnd() * 0.09) { var f = 300 + rnd() * 900; tone(b, t, 0.04 + rnd() * 0.04, f, vol * (0.4 + rnd() * 0.6), rnd() - 0.5, { to: f * 2.2, exp: true, attack: 0.002, release: 0.01 }); } var lp = lowpass(200); for (var i = 0; i < b.l.length; i++) put(b, i, lp(noise()) * vol * 0.8, 0); return b; }
function chirps(b, t0, dur, vol) { for (var t = t0; t < t0 + dur; t += 0.5 + rnd() * 0.4) { var f = 4200 + rnd() * 500, p = rnd() * 1.6 - 0.8; for (var k = 0; k < 3; k++) tone(b, t + k * 0.05, 0.03, f, vol, p, { attack: 0.003, release: 0.01 }); } }
function roomTone(b, vol, f) { var lp = lowpass(f || 300); for (var i = 0; i < b.l.length; i++) { var v = lp(noise()) * vol; b.l[i] += v; b.r[i] += lp(noise()) * vol; } }
function splash() { var b = buf(1.4); burst(b, 0, 0.5, 900, 0.6, 1.0, 0, function (x) { return Math.exp(-x * 4); }); burst(b, 0, 0.35, 3000, 0.7, 0.6, 0.2); for (var k = 0; k < 18; k++) { var t = 0.1 + rnd() * 1.0, f = 700 + rnd() * 1400; tone(b, t, 0.04, f, 0.15, rnd() - 0.5, { to: f * 2, exp: true, attack: 0.001, release: 0.01 }); } return b; }
function chime(notes, vol) { var b = buf(notes.length * 0.12 + 1.5); notes.forEach(function (m, k) { bell(b, k * 0.12, mtof(m), vol || 0.4, 0); }); return b; }

// ---- Military School ------------------------------------------------------------------------------------------
function crowd(dur, vol) { var b = buf(dur), k; for (k = 0; k < dur * 130; k++) burst(b, rnd() * (dur - 0.1), 0.02, 900 + rnd() * 1800, 0.8, vol * (0.3 + rnd() * 0.7), rnd() * 1.8 - 0.9, function (x) { return Math.exp(-x * 9); }); for (k = 0; k < 9; k++) voice(b, 0.1 + rnd() * (dur - 1.4), 0.9, 180 + rnd() * 260, rnd() < 0.5 ? "e" : "a", vol * 0.35, rnd() * 1.6 - 0.8, { to: 260 + rnd() * 200, breath: 0.4, attack: 0.1, release: 0.4 }); return b; }
function rain(dur, vol) { var b = buf(dur), lp = highpass(1200), i, k; for (i = 0; i < b.l.length; i++) { b.l[i] += lp(noise()) * 0.05 * vol; b.r[i] += lp(noise()) * 0.05 * vol; } for (k = 0; k < dur * 150; k++) { var t = rnd() * (dur - 0.05); click(b, t, 1400 + rnd() * 4200, (0.1 + rnd() * rnd() * 0.5) * vol, rnd() * 1.9 - 0.95, 0.008); } return b; }
function windy(dur, vol, f0) { var b = buf(dur), bp = bandpass(f0, 1.5), lp = lowpass(500); for (var i = 0; i < b.l.length; i++) { var t = i / RATE; if (i % 64 === 0) bp = bandpass(f0 * (1 + 0.5 * Math.sin(t * 1.1) + 0.2 * Math.sin(t * 2.7)), 1.5); var v = (bp(noise()) * 1.2 + lp(noise()) * 0.7) * vol * (0.6 + 0.4 * Math.sin(t * 0.9 + 1)); put(b, i, v, 0.4 * Math.sin(t * 0.7)); } return b; }
function fade(b, a, r) { var n = b.l.length; for (var i = 0; i < n; i++) { var k = Math.min(1, i / at(a)) * Math.min(1, (n - i) / at(r)); b.l[i] *= k; b.r[i] *= k; } return b; }
// ---- The recorded instruments ---------------------------------------------------------------------------------
var ready = {};
function decode(s) {
  var u, i, n; if (typeof imports !== "undefined" && imports.gi) u = imports.gi.GLib.base64_decode(s); else if (typeof Buffer !== "undefined") u = Buffer.from(s, "base64"); else { var t = atob(s); n = t.length; u = new Uint8Array(n); for (i = 0; i < n; i++) u[i] = t.charCodeAt(i); }
  n = Math.floor(u.length / 3); var o = new Float32Array(n + 1); for (i = 0; i < n; i++) o[i] = ((u[i * 3] | (u[i * 3 + 1] << 8) | (u[i * 3 + 2] << 16)) << 8 >> 8) / 8388608; return o;
}
function raw(name) { return typeof DBSAMPLES !== "undefined" && DBSAMPLES[name]; }
function inst(name) { if (!ready[name]) { var l = raw(name); if (!l) return null; ready[name] = l.map(function (x) { return { m: x.m, f: x.f, a: x.a, d: x.d }; }); } return ready[name]; }
function data(x) { if (typeof x.d === "string") x.d = decode(x.d); return x.d; }
function gainOf(pan) { var a = ((pan || 0) + 1) * Math.PI / 4; return [Math.cos(a) * 1.2, Math.sin(a) * 1.2]; }
// One note of a recorded instrument: the nearest recording, moved to the exact pitch. Long notes go round.
function note(b, t0, name, m, dur, vol, pan, cents) {
  var l = inst(name); if (!l) { tone(b, t0, dur, mtof(m), vol * 0.3, pan, { wave: "tri" }); return; }
  var x = l[0], k; for (k = 1; k < l.length; k++) if (Math.abs(l[k].m - m) < Math.abs(x.m - m)) x = l[k];
  var d = data(x), step = mtof(m + (cents || 0) / 100) / x.f, n = at(dur), s0 = at(t0), rel = at(0.07), g = gainOf(pan), end = d.length - 2, pos = 0, total = Math.min(n + rel, b.l.length - s0), L = b.l, R = b.r;
  for (var i = 0; i < total; i++) { if (pos >= end) { if (!x.a) break; pos -= end - x.a; } var j = pos | 0, v = (d[j] + (d[j + 1] - d[j]) * (pos - j)) * vol; if (i > n) v *= 1 - (i - n) / rel; L[s0 + i] += v * g[0]; R[s0 + i] += v * g[1]; pos += step; }
}
function drum(b, t0, name, vol, pan) { var set = raw("drums"); if (!set || !set[name]) { click(b, t0, 1800, vol, pan, 0.03); return; } var x = ready["d_" + name] || (ready["d_" + name] = { d: set[name] }), d = data(x), s0 = at(t0), g = gainOf(pan), n = Math.min(d.length, b.l.length - s0); for (var i = 0; i < n; i++) { b.l[s0 + i] += d[i] * vol * g[0]; b.r[s0 + i] += d[i] * vol * g[1]; } }
// The room around the band: a few soft echoes, longer in a stadium.
function room(b, wet, size) { [[0.0297, 0.72], [0.0371, 0.7], [0.0411, 0.68], [0.0437, 0.66]].forEach(function (c, k) { var n = Math.round(c[0] * size * RATE), z = new Float32Array(n), side = k % 2 ? b.l : b.r, o = 0, y = 0; for (var i = 0; i < side.length; i++) { var v = z[o]; y += 0.35 * (v - y); z[o] = (b.l[i] + b.r[i]) * 0.5 * wet + y * c[1]; side[i] += v * 0.5; o = o + 1 === n ? 0 : o + 1; } }); return b; }

// ---- Whole tunes ------------------------------------------------------------------------------------------------
var MARCH = [["mel", "trumpet", 0.95], ["mel", "clarinet", 0.5], ["mel", "flute", 0.5], ["har", "alto", 0.45], ["har", "mellophone", 0.55], ["har", "trombone", 0.5], ["low", "sousaphone", 0.95], ["sn", "snare", 0.4], ["bd", "bassdrum", 0.8], ["cy", "cymbals", 0.26]];
var JAZZ = [["mel", "trumpet", 0.7], ["mel", "tenor", 0.75], ["har", "alto", 0.45], ["har", "trombone", 0.5], ["comp", "piano", 0.55], ["walk", "bass", 1.1], ["ride", "drumset", 0.3]];
function takeSound(name) {
  var p = DBM.plan(name), s = p.song, B = s.beats, b = buf(p.len), I = DBM.INST, me = p.ins, lineup = s.jazz ? JAZZ : MARCH, quick = s.style !== "ballad" && s.style !== "hymn" && s.style !== "jballad", k;
  var one = function (n, t, ins, vol) { var x = I[ins], v = vol * (n.v || 1); if (x.drum) drum(b, t, x.drum, v, x.pan); else (n.ms || [n.m]).forEach(function (m) { note(b, t, x.s, m, n.d * p.beat * (quick && n.d <= 1 ? 0.82 : 0.96), v * x.vol / Math.sqrt((n.ms || [1]).length), x.pan); }); };
  var play = function (l, x, ins, vol) { l.forEach(function (n) { if (n.t >= x.from * B - 0.01 && n.t < x.to * B - 0.01) one(n, (x.at + DBM.when(s, n.t) - x.from * B) * p.beat, ins, vol); }); };
  var bell = function (l, x, name2, vol, pan) { if (l) l.forEach(function (n) { if (n.t >= x.from * B - 0.01 && n.t < x.to * B - 0.01) drum(b, (x.at + DBM.when(s, n.t) - x.from * B) * p.beat, name2, vol * n.v, pan); }); };
  for (k = 0; k < p.count; k++) { drum(b, k * p.beat, s.jazz ? "stick" : "mclick", 0.8, 0); if (k % B === 0) tone(b, k * p.beat, 0.05, 1760, 0.12, 0, { decay: 30 }); }
  p.sec.forEach(function (x) {
    var learn = p.mode === "E", band = learn ? (x.you ? 0.45 : 0.3) : 1;
    lineup.forEach(function (q) {
      if (p.mode === "S" && (q[0] === "mel" || q[0] === "har")) return;
      if (q[1] === me && (learn || p.mode === "P")) return;
      var l = s.P[q[0]]; if (!l || !l.length) return;
      play(I[q[1]].drum ? l : DBM.fit(l, I[q[1]]), x, q[1], q[2] * band);
    });
    if (!s.jazz && s.P.pad) play(s.P.pad, x, "trombone", 0.55 * band);
    if (s.jazz) { bell(s.P.hat, x, "hatfoot", 0.4 * band, 0.35); bell(s.P.kick, x, "kick", 0.6 * band, 0); bell(s.P.stick, x, s.style === "bossa" ? "stick" : "ghost", 0.5 * band, 0.15); } else bell(s.P.snx, x, "mtap", 0.3 * band, 0.15);
    if (learn && !x.you) { play(p.part.mine, x, me, 1.15); play(p.part.rest, x, me, 1.15); }
    if (x.you && p.mode !== "S") { play(p.part.rest, x, me, 0.75); if (p.guide && !learn) p.part.mine.forEach(function (n) { if (n.t >= x.from * B - 0.01 && n.t < x.to * B - 0.01) { var t = (x.at + DBM.when(s, n.t) - x.from * B) * p.beat, i = I[me]; if (i.drum) drum(b, t, i.drum, 0.25 * n.v, -0.9); else note(b, t, i.s, n.m, n.d * p.beat * 0.8, 0.28, -0.9); } }); }
    if (learn && x.you) [1, 0.5].forEach(function (k2) { drum(b, (x.at - k2) * p.beat, "mrim", 0.4, 0); });   // two rim clicks: your turn
    if (learn || p.mode === "S") for (var c = 0; c < (x.to - x.from) * B; c++) drum(b, (x.at + c) * p.beat, s.jazz ? "stick" : "mclick", c % B ? 0.22 : 0.4, 0);
  });
  if (!learnMode(p)) { var last = p.sec[p.sec.length - 1]; if (s.style !== "warm" && last.to === s.bars) drum(b, (last.at + (last.to - last.from) * B - (s.beats === 3 ? 3 : 2)) * p.beat, "crash", s.jazz ? 0.2 : 0.3, 0.3); }
  room(b, s.jazz ? 0.1 : 0.12, s.jazz ? 1 : 1.5); return b;
}
function learnMode(p) { return p.mode === "E" || p.mode === "S"; }
function level(b, target) { var s = 0, p = 0, n = b.l.length, i; for (i = 0; i < n; i++) { s += b.l[i] * b.l[i] + b.r[i] * b.r[i]; p = Math.max(p, Math.abs(b.l[i]), Math.abs(b.r[i])); } if (!p) return b; var k = Math.min(target / Math.sqrt(s / n / 2), 1.6 / p); for (i = 0; i < n; i++) { b.l[i] = soft(b.l[i] * k); b.r[i] = soft(b.r[i] * k); } return b; }
function soft(x) { var a = Math.abs(x); return a < 0.7 ? x : (x < 0 ? -1 : 1) * (0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)); }
// The sounds that are made to order. N: one note of the player. U: a tuning note next to the right one. G: water in the jug. R: breathing. K: clicks.
var ORDER = {
  T: function (a, name) { return level(takeSound(name), 0.13); },
  N: function (a) { var I = DBM.INST[a[1]], d = Math.min(4, +a[3] / 1000), b; if (I.drum) { b = buf(I.drum === "crash" || I.drum === "ride" ? 1.6 : 0.6); drum(b, 0, I.drum, 0.8, 0); return b; } var ms = a[2].split("."); b = buf(d + 0.25); ms.forEach(function (m) { note(b, 0, I.s, +m, d, 1.7 / Math.sqrt(ms.length), 0); }); return room(level(b, 0.13), 0.08, 1); },
  U: function (a) { var b = buf(1.7), s = DBM.INST[a[1]].s || "piano"; note(b, 0, s, +a[2], 1.5, 1, 0); note(b, 0, s, +a[2], 1.5, 1, 0, +a[3]); return level(b, 0.12); },
  G: function (a) { var k = +a[1] / 20, b = buf(0.34), f = 240 * Math.pow(4.2, k), bp = bandpass(f, 7), lp = highpass(2500); for (var i = 0; i < b.l.length; i++) put(b, i, bp(noise()) * 2.6 + lp(noise()) * 0.1, 0); for (var q = 0; q < 4; q++) tone(b, q * 0.07 + rnd() * 0.03, 0.05, f * (0.9 + rnd() * 0.3), 0.25, rnd() * 0.6 - 0.3, { to: f * 1.5, exp: true, attack: 0.002, release: 0.01 }); return fade(b, 0.03, 0.05); },
  R: function (a) { var beat = 60 / +a[2], l = a[1].split("."), n = 4, b, t = 4; l.forEach(function (x) { n += +x; }); b = buf(n * beat + 1); for (var c = 0; c < n; c++) drum(b, c * beat, "mclick", c < 4 ? 0.9 : 0.35, 0); l.forEach(function (x, k) { var d = +x * beat; if (k % 2 === 0) burst(b, t * beat, d, 1500, 0.6, 0.5, 0, function (q) { return Math.sin(Math.PI * q); }); else burst(b, t * beat, d, 4200, 0.5, 0.4, 0, function (q) { return Math.min(1, q * 12) * (1 - q * 0.6); }); t += +x; }); return b; },
  K: function (a) { var b = buf(+a[1] * 60 / +a[2] + 0.5); for (var c = 0; c < +a[1]; c++) { drum(b, c * 60 / +a[2], "mclick", 0.9, 0); if (c < 4) tone(b, c * 60 / +a[2], 0.06, 1760, 0.3, 0, { decay: 30 }); } return b; },
  D: function (a) { var b = buf(1.2); drum(b, 0, a[1], 0.8, 0); return b; },
  E: function (a) { return ear(a); }
};
// For the music theory course: E~scale~name, E~chord~name, E~interval~half steps, E~rhythm~pattern, E~cadence~name ...
var SCALES = { major: [0, 2, 4, 5, 7, 9, 11, 12], minor: [0, 2, 3, 5, 7, 8, 10, 12], blues: [0, 3, 5, 6, 7, 10, 12], pentatonic: [0, 2, 4, 7, 9, 12], chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], mixolydian: [0, 2, 4, 5, 7, 9, 10, 12], dorian: [0, 2, 3, 5, 7, 9, 10, 12] };
var CHORDS = { major: [0, 4, 7], minor: [0, 3, 7], diminished: [0, 3, 6], augmented: [0, 4, 8], dominant: [0, 4, 7, 10], major7: [0, 4, 7, 11], minor7: [0, 3, 7, 10] };
function ear(a) {
  var b, k = a[1], v = a[2], P = function (t, m, d, vol) { note(b, t, "piano", m, d, vol || 1.2, 0); };
  if (k === "scale") { var s = SCALES[v]; b = buf(s.length * 0.36 + 1.2); s.forEach(function (x, i) { P(i * 0.36, 60 + x, i === s.length - 1 ? 1 : 0.4); }); }
  else if (k === "chord") { b = buf(3.2); CHORDS[v].forEach(function (x, i) { P(i * 0.3, 60 + x, 0.35); P(1.3, 60 + x, 1.6, 0.8); }); }
  else if (k === "interval") { b = buf(3); P(0, 60, 0.7); P(0.75, 60 + +v, 0.7); P(1.6, 60, 1.2, 0.9); P(1.6, 60 + +v, 1.2, 0.9); }
  else if (k === "progression") { var l = v.split("."), R = { I: [48, 60, 64, 67], IV: [53, 60, 65, 69], V: [55, 59, 62, 67], vi: [57, 60, 64, 69], ii: [50, 62, 65, 69], V7: [55, 59, 62, 65] }; b = buf(l.length * 0.9 + 1); l.forEach(function (x, i) { R[x].forEach(function (m) { P(i * 0.9, m, i === l.length - 1 ? 1.5 : 0.85, 0.8); }); }); }
  else if (k === "meter") { var n = +v, u = n === 6 ? 0.27 : 0.5, c = n === 6 ? 24 : n * 4; b = buf(c * u + 0.6); for (var i = 0; i < c; i++) { if (i % n === 0) drum(b, i * u, "mbass", 0.9, 0); else drum(b, i * u, "mtap", n === 6 && i % 3 === 0 ? 0.8 : 0.4, 0); } }
  else if (k === "rhythm") { var r = v.split("."), q = 0, w = 0.55; b = buf(5.4 * w + r.length * 0.05 + 2.5); for (var j = 0; j < 4; j++) drum(b, j * w, "mclick", 0.6, 0); q = 4 * w; r.forEach(function (x) { var rest = x[0] === "r", d = +(rest ? x.slice(1) : x) / 4 * w; if (!rest) note(b, q, "clarinet", 70, d * 0.85, 1.4, 0); q += d; }); }
  else if (k === "dynamic") { b = buf(3); var up = v === "crescendo"; for (var z = 0; z < 8; z++) note(b, z * 0.3, "trumpet", 70, 0.26, 0.15 + 1.6 * (up ? z : 7 - z) / 7, 0); return level(b, 0.09); }
  else if (k === "tempo") { var bp = +v; b = buf(8 * 60 / bp + 0.5); for (var y = 0; y < 8; y++) { drum(b, y * 60 / bp, "mclick", 0.8, 0); note(b, y * 60 / bp, "clarinet", [65, 67, 69, 70, 72, 70, 69, 67][y], 50 / bp, 1, 0); } }
  else if (k === "artic") { b = buf(3); [65, 67, 69, 70, 72].forEach(function (m, i) { note(b, i * 0.5, "trumpet", m, v === "staccato" ? 0.12 : v === "legato" ? 0.5 : 0.36, v === "accent" ? (i % 2 ? 0.6 : 1.8) : 1.2, 0); }); }
  else if (k === "feel") { b = buf(5); var sw = v === "swing" ? 0.66 : 0.5; for (var g = 0; g < 8; g++) { drum(b, g * 0.5, "ride", 0.35, 0.2); if (g % 2) { drum(b, g * 0.5, "hatfoot", 0.4, 0.3); } drum(b, (g + sw) * 0.5, "ride", g % 2 || v !== "swing" ? 0.28 : 0, 0.2); note(b, g * 0.5, "tenor", [58, 62, 65, 67, 68, 67, 65, 62][g], 0.5 * sw * 0.95, 1.1, -0.1); note(b, (g + sw) * 0.5, "tenor", [60, 63, 65, 68, 67, 65, 63, 60][g], 0.5 * (1 - sw) * 0.9, 0.9, -0.1); } }
  else if (k === "inst") { b = buf(3.4); var ins = DBM.INST[v]; if (ins.drum) { for (var e = 0; e < 8; e++) drum(b, e * 0.36, ins.drum, e % 4 ? 0.5 : 0.9, 0); } else DBM.fit([60, 64, 67, 72].map(function (m, i) { return { t: i, d: 1, m: m }; }), ins).forEach(function (x, i) { note(b, i * 0.4, ins.s, x.m, i === 3 ? 1.2 : 0.36, 1.2, 0); }); }
  else b = buf(0.3);
  return room(b, 0.06, 1);
}
function bell(b, t0, f, vol, pan, len) { var s0 = at(t0), n = at(len || 1.6); for (var i = 0; i < n; i++) { var t = i / RATE; put(b, s0 + i, (Math.sin(PI2 * f * t) * Math.exp(-t * 2.5) + 0.5 * Math.sin(PI2 * f * 2.76 * t) * Math.exp(-t * 5) + 0.3 * Math.sin(PI2 * f * 5.4 * t) * Math.exp(-t * 8)) * Math.min(1, i / 30) * vol, pan); } }
function glass(b, t0, f, vol, pan) { var s0 = at(t0), n = at(0.7); for (var i = 0; i < n; i++) { var t = i / RATE; put(b, s0 + i, (Math.sin(PI2 * f * t) + 0.6 * Math.sin(PI2 * f * 2.32 * t) * Math.exp(-t * 8) + 0.4 * Math.sin(PI2 * f * 3.9 * t) * Math.exp(-t * 14)) * Math.exp(-t * 6) * vol, pan); } click(b, t0, f * 1.5, vol * 0.4, pan, 0.005); }
function boots(b, t0, vol, pan) { burst(b, t0, 0.08, 900, 0.7, vol, pan); burst(b, t0 + 0.01, 0.1, 3200, 0.5, vol * 0.4, pan); thump(b, t0, 80, 32, vol * 0.7, pan, 0.5); }
function cloth(b, t0, dur, vol) { sweep(b, t0, dur, 900, 2600, 0.7, vol, 0); burst(b, t0 + dur * 0.4, dur * 0.4, 4000, 0.6, vol * 0.5, 0.2, function (x) { return Math.sin(Math.PI * x); }); }
function zip(b, t0, up, n) { for (var k = 0; k < n; k++) click(b, t0 + k * 0.011, 2200 + (up ? k : n - k) * 45, 0.5, 0, 0.006); }
function engine(b, vol) { var lp = lowpass(140), n = b.l.length; for (var i = 0; i < n; i++) { var t = i / RATE; put(b, i, (lp(noise()) * 2.2 + Math.sin(PI2 * 46 * t) * 0.35 + Math.sin(PI2 * 92 * t) * 0.12) * vol, 0); } }
function chat(b, dur, vol, n) { for (var k = 0; k < n; k++) { var t = rnd() * (dur - 2.2); babble(b, t, 1.2 + rnd() * 0.8, 120 + rnd() * 160, vol, rnd() * 1.8 - 0.9); } }
function brassy(notes, tempo, tail) { var beat = 60 / tempo, n = 0, b, t = 0; notes.forEach(function (x) { n += x[1]; }); b = buf(n * beat + (tail || 1)); notes.forEach(function (x) { if (x[0]) x[0].forEach(function (m) { note(b, t, m < 55 ? "trombone" : "trumpet", m, x[1] * beat * 0.88, 0.9 / Math.sqrt(x[0].length), m < 60 ? 0.3 : -0.2); }); if (x[2]) drum(b, t, x[2], 0.5, 0); t += x[1] * beat; }); return room(b, 0.12, 1.5); }
var M = {
  click: function () { var b = buf(0.06); click(b, 0, 1800, 0.6, 0, 0.02); return b; },
  good: function () { return chime([76, 81], 0.5); }, bad: function () { var b = buf(0.45); tone(b, 0, 0.35, 150, 0.4, 0, { wave: "square", to: 120 }); return b; },
  tick: function () { var b = buf(0.3); drum(b, 0, "mclick", 0.8, 0); return b; }, tickhi: function () { var b = buf(0.3); drum(b, 0, "mclick", 0.9, 0); tone(b, 0, 0.08, 1760, 0.4, 0, { decay: 30 }); return b; },
  miss: function () { var b = buf(0.2); burst(b, 0, 0.12, 700, 1.2, 0.6, 0); return b; },
  // The drum major's hands, as tones: up is forward, down is back, and left and right are where you hear them.
  cue_up: function () { var b = buf(0.3); tone(b, 0, 0.1, 520, 0.6, 0); tone(b, 0.13, 0.13, 780, 0.6, 0); return b; }, cue_down: function () { var b = buf(0.3); tone(b, 0, 0.1, 520, 0.6, 0); tone(b, 0.13, 0.13, 350, 0.6, 0); return b; },
  cue_left: function () { var b = buf(0.3); tone(b, 0, 0.1, 600, 0.7, -1); tone(b, 0.13, 0.13, 600, 0.7, -1); return b; }, cue_right: function () { var b = buf(0.3); tone(b, 0, 0.1, 600, 0.7, 1); tone(b, 0.13, 0.13, 600, 0.7, 1); return b; },
  cue_space: function () { var b = buf(0.3); [0, 0.09, 0.18].forEach(function (t) { tone(b, t, 0.05, 440, 0.6, 0); }); return b; },
  whistle: function () { var b = buf(1.3); drum(b, 0, "whistle", 0.8, 0); return b; }, clap: function () { var b = buf(0.4); drum(b, 0, "clap", 0.8, -0.2); drum(b, 0.012, "clap2", 0.7, 0.3); return b; },
  step: function () { var b = buf(0.25); boots(b, 0, 0.7, 0); return b; }, walk: function () { var b = buf(3); for (var k = 0; k < 6; k++) boots(b, 0.05 + k * 0.47, 0.6, k % 2 ? 0.2 : -0.2); return b; },
  door: function () { var b = buf(1.1); sweep(b, 0, 0.45, 300, 700, 3, 0.3, 0.1); thump(b, 0.6, 85, 16, 0.9, 0.1, 0.8); click(b, 0.58, 1500, 0.6, 0.1, 0.02); return b; },
  page: function () { var b = buf(0.5); sweep(b, 0.02, 0.35, 1500, 5000, 0.8, 0.4, 0.2); return b; },
  bell: function () { var b = buf(2.2); for (var k = 0; k < 26; k++) bell(b, k * 0.065, 1450, 0.3, 0, 0.3); return fade(b, 0.01, 0.3); },
  // Getting dressed.
  w_cloth: function () { var b = buf(0.8); cloth(b, 0, 0.7, 0.6); return b; }, w_zip: function () { var b = buf(1.4); cloth(b, 0, 0.6, 0.4); zip(b, 0.6, true, 60); return b; }, w_shoe: function () { var b = buf(1); thump(b, 0.05, 120, 25, 0.8, -0.3, 0.6); sweep(b, 0.2, 0.2, 2000, 3500, 1, 0.3, -0.3); thump(b, 0.55, 120, 25, 0.8, 0.3, 0.6); sweep(b, 0.7, 0.2, 2000, 3500, 1, 0.3, 0.3); return b; },
  w_snap: function () { var b = buf(0.9); cloth(b, 0, 0.4, 0.3); [0.4, 0.55, 0.7].forEach(function (t) { click(b, t, 3200, 1, 0, 0.012); }); return b; }, w_glove: function () { var b = buf(0.7); sweep(b, 0, 0.25, 1500, 3500, 0.8, 0.5, -0.4); sweep(b, 0.32, 0.25, 1500, 3500, 0.8, 0.5, 0.4); return b; }, w_hat: function () { var b = buf(0.7); thump(b, 0.05, 160, 22, 0.7, 0, 0.7); click(b, 0.4, 2600, 0.9, 0, 0.015); return b; }, w_hang: function () { var b = buf(1); cloth(b, 0, 0.5, 0.4); glass(b, 0.55, 2100, 0.4, 0); return b; },
  // Water, and being tired.
  gulp: function () { var b = buf(1.7); [0.1, 0.6, 1.1].forEach(function (t) { tone(b, t, 0.12, 180, 0.7, 0, { to: 420, exp: true }); burst(b, t + 0.12, 0.08, 700, 1.5, 0.4, 0); }); return b; }, splash: splash, tap: function () { var b = buf(0.6); thump(b, 0, 200, 40, 0.4, 0, 0.5); sweep(b, 0.1, 0.45, 500, 2500, 0.8, 0.5, 0); return b; },
  dry: function () { var b = buf(0.8); glass(b, 0.05, 900, 0.25, 0); thump(b, 0.05, 260, 35, 0.6, 0, 0.3); thump(b, 0.35, 280, 35, 0.4, 0, 0.3); return b; },
  tired: function () { var b = buf(2.4); [0, 0.8, 1.6].forEach(function (t) { burst(b, t, 0.35, 1300, 0.7, 0.4, 0, function (x) { return Math.sin(Math.PI * x); }); burst(b, t + 0.38, 0.36, 800, 0.7, 0.6, 0, function (x) { return Math.sin(Math.PI * x); }); }); return b; },
  // The game, and the crowd.
  cheer: function () { return fade(crowd(3.6, 0.5), 0.2, 1.4); }, roar: function () { return fade(crowd(6, 0.8), 0.15, 2.5); }, aww: function () { var b = buf(1.8); for (var k = 0; k < 14; k++) voice(b, rnd() * 0.2, 1.3, 150 + rnd() * 220, "o", 0.3, rnd() * 1.8 - 0.9, { to: 110 + rnd() * 80, breath: 0.4, attack: 0.1, release: 0.5 }); return b; },
  applause: function () { var b = buf(4); for (var k = 0; k < 420; k++) { var t = rnd() * 3.8; drum(b, t, rnd() < 0.5 ? "clap" : "clap2", 0.25 * Math.min(1, t * 3) * (1 - t / 4.2), rnd() * 1.8 - 0.9); } return b; },
  kickoff: function () { var b = buf(2.6); drum(b, 0, "whistle", 0.5, 0.2); thump(b, 1.4, 95, 20, 1, 0.3, 0.9); return b; }, tackle: function () { var b = buf(0.9); thump(b, 0, 80, 14, 1, -0.2, 1); burst(b, 0, 0.12, 1800, 0.6, 0.8, -0.2); laugh(b, 0.1, 110, 0.2, -0.2, 1); return b; },
  charge: function () { return brassy([[[67], 0.33], [[72], 0.33], [[76], 0.34], [[67, 72, 79], 0.75], [[67, 72, 76], 0.25], [[67, 72, 79], 1.6, "crash"]], 140, 1); }, defense: function () { var b = buf(3.8); [0, 0.5, 1.9, 2.4].forEach(function (t) { drum(b, t, "mbassbig", 0.9, 0); drum(b, t + 1, "mbass", 0.7, 0); }); [0.95, 1.2, 2.85, 3.1].forEach(function (t) { drum(b, t, "mrim", 0.6, 0.1); }); return b; }, rolloff: function () { var b = buf(2.6), k; for (k = 0; k < 28; k++) drum(b, k * 0.055, "mtap", 0.35 + k * 0.012, 0.1); [1.6, 1.85, 2.1].forEach(function (t) { drum(b, t, "mrim", 0.8, 0.1); drum(b, t, "mbass", 0.8, 0); }); return b; },
  bus: function () { var b = buf(5); engine(b, 0.6); chat(b, 5, 0.12, 5); burst(b, 3.9, 0.8, 5000, 0.5, 0.6, 0.3, function (x) { return Math.exp(-x * 5); }); return fade(b, 0.8, 0.6); }, thunderclap: function () { var b = buf(3.6), lp = lowpass(110); for (var i = 0; i < b.l.length; i++) put(b, i, lp(noise()) * 4 * Math.exp(-i / RATE * 1.1), 0.2); burst(b, 0, 0.3, 1200, 0.4, 0.8, -0.2); return fade(b, 0.01, 1); },
  fanfare: function () { return brassy([[[53, 65, 69, 72], 0.5, "msnare"], [[53, 65, 69, 72], 0.25], [[53, 65, 69, 72], 0.25], [[58, 65, 70, 74], 0.75, "msnare"], [[60, 67, 70, 76], 0.25], [[53, 65, 72, 77], 2.4, "crash"]], 126, 1.2); }, badge: function () { var b = buf(2); [72, 76, 79, 84].forEach(function (m, k) { note(b, k * 0.12, "bells", m + 12, 1.2, 0.8, 0); }); return b; }, swell: function () { var b = buf(3.4); drum(b, 0, "swell", 0.8, 0); return b; },
  // The color guard: silk in the air, a pole that turns, a catch in two gloves, and a drop.
  fl_toss: function () { var b = buf(1.5); sweep(b, 0, 0.3, 500, 2200, 0.8, 0.8, 0); for (var k = 0; k < 7; k++) sweep(b, 0.25 + k * 0.11, 0.1, 1500 + k * 120, 700, 1, 0.32 - k * 0.02, k % 2 ? 0.25 : -0.25); drum(b, 1.08, "clap", 0.55, -0.1); drum(b, 1.1, "clap2", 0.5, 0.1); thump(b, 1.08, 190, 40, 0.4, 0, 0.3); sweep(b, 1.12, 0.3, 1600, 600, 0.7, 0.35, 0); return b; },
  fl_dip: function () { var b = buf(0.9); sweep(b, 0, 0.5, 2000, 450, 0.7, 0.8, 0); burst(b, 0.45, 0.25, 2600, 0.6, 0.35, 0.1, function (x) { return Math.sin(Math.PI * x); }); return b; },
  fl_sweep: function () { var b = buf(0.8); sweep(b, 0, 0.6, 600, 1900, 0.6, 0.9, 0); for (var k = 0; k < 5; k++) burst(b, 0.3 + k * 0.07, 0.05, 1300, 0.8, 0.4 - k * 0.06, 0); return b; },
  fl_spin: function () { var b = buf(1.1); for (var k = 0; k < 8; k++) sweep(b, k * 0.125, 0.12, 900, 1900, 0.9, 0.7 - k * 0.04, k % 2 ? 0.4 : -0.4); return b; },
  fl_drop: function () { var b = buf(1); [0, 0.16, 0.27, 0.34].forEach(function (t, k) { bell(b, t, 620 + k * 40, 0.35 - k * 0.07, 0, 0.25); thump(b, t, 210, 40, 0.5 - k * 0.1, 0, 0.6); }); sweep(b, 0.1, 0.5, 1500, 500, 0.7, 0.3, 0); return b; },
  trophy: function () { var b = buf(3); drum(b, 0, "crash", 0.35, 0.2); [65, 70, 74, 77].forEach(function (m, k) { note(b, 0.05 + k * 0.1, "trumpet", m, 1.4 - k * 0.1, 0.5, -0.2 + k * 0.1); }); bell(b, 0.6, 2093, 0.25, 0, 1.6); return b; },
  // The other seasons, and the weather.
  tipoff: function () { var b = buf(2.6); drum(b, 0, "whistle", 0.45, 0.1); [1.35, 1.75, 2.1].forEach(function (t, k) { thump(b, t, 105, 18, 0.9, k * 0.3 - 0.3, 0.3); bell(b, t, 420, 0.06, 0, 0.12); }); return b; }, bat: function () { var b = buf(2.2); burst(b, 0.1, 0.18, 500, 0.7, 0.4, 0); click(b, 0.4, 1250, 1, 0.1, 0.05); thump(b, 0.4, 330, 35, 1, 0.1, 0.4); var c = fade(crowd(1.6, 0.4), 0.3, 0.6); return mix(b, c, 0.5, 0.55); },
  rainfall: function () { return fade(rain(4, 0.8), 0.6, 1.4); },
  // Food.
  munch: function () { var b = buf(1.7); for (var k = 0; k < 6; k++) burst(b, 0.05 + k * 0.26, 0.09, 700 + rnd() * 300, 0.8, 0.7, 0.1, function (x) { return Math.sin(Math.PI * x); }); return b; },
  crunch: function () { var b = buf(1.5); for (var k = 0; k < 4; k++) for (var q = 0; q < (k ? 6 : 14); q++) burst(b, 0.03 + k * 0.33 + rnd() * 0.11, 0.012, 1800 + rnd() * 3500, 1.5, k ? 0.5 : 0.9, 0.1); return b; },
  sip: function () { var b = buf(1.1); sweep(b, 0, 0.45, 1400, 3200, 2.5, 0.35, 0); tone(b, 0.55, 0.09, 190, 0.7, 0, { to: 330 }); tone(b, 0.8, 0.07, 170, 0.5, 0, { to: 290 }); return b; },
  tray: function () { var b = buf(1.8); sweep(b, 0, 0.7, 500, 800, 0.8, 0.4, -0.3); thump(b, 0.75, 150, 22, 0.5, 0, 0.6); glass(b, 0.8, 1900, 0.2, 0.4); glass(b, 0.93, 2600, 0.12, 0.2); bell(b, 1.05, 3100, 0.1, -0.3, 0.6); return b; },
  // Cleaning.
  scrub: function () { var b = buf(0.3); sweep(b, 0, 0.12, 2400, 4200, 0.8, 0.8, 0); sweep(b, 0.11, 0.1, 3800, 2200, 0.8, 0.4, 0); return b; }, spray: function () { var b = buf(1.2); [0, 0.38, 0.76].forEach(function (t) { click(b, t, 1500, 0.4, 0, 0.02); burst(b, t + 0.03, 0.2, 6500, 0.5, 0.8, 0.1, function (x) { return Math.exp(-x * 3); }); }); return b; },
  rinse: function () { var b = buf(2.2); sweep(b, 0, 1.8, 900, 1500, 0.4, 0.5, 0); return mix(b, bubbles(2, 0.5), 0.8, 0.1); }, steam: function () { var b = buf(1.8); sweep(b, 0, 1.6, 5200, 7800, 0.5, 0.8, 0.1); return b; },
  // Places, looped.
  amb_rain: function () { return loopify(rain(11, 0.7), 1); }, amb_wind: function () { var b = windy(12, 0.6, 340); for (var k = 0; k < 9; k++) sweep(b, 0.5 + rnd() * 10, 0.16, 900, 1700, 0.9, 0.25, rnd() * 1.4 - 0.7); return loopify(b, 1); },
  amb_gym: function () { var b = buf(11); roomTone(b, 0.25, 320); chat(b, 11, 0.09, 16); for (var k = 0; k < 9; k++) { var t = rnd() * 9.6, f = 2300 + rnd() * 900; tone(b, t, 0.09, f, 0.05, rnd() * 1.6 - 0.8, { to: f * 1.25, attack: 0.01, release: 0.03 }); } for (var q = 0; q < 8; q++) thump(b, 2 + q * 0.42, 105, 18, 0.16, 0.6 - q * 0.12, 0.3); return loopify(room(b, 0.16, 1.8), 1); },
  amb_cafe: function () { var b = buf(10); roomTone(b, 0.25, 380); chat(b, 10, 0.1, 24); for (var k = 0; k < 11; k++) glass(b, rnd() * 9, 1800 + rnd() * 1800, 0.07, rnd() * 1.8 - 0.9); for (var q = 0; q < 3; q++) thump(b, 1 + rnd() * 7, 130, 24, 0.12, rnd() * 1.6 - 0.8, 0.6); return loopify(b, 1); },
  amb_street: function () { var b = windy(12, 0.12, 300); for (var k = 0; k < 4; k++) sweep(b, 0.5 + k * 2.7, 2.2, 260, 480, 0.7, 0.35, k % 2 ? 0.7 : -0.7); chat(b, 12, 0.06, 10); chirps(b, 0, 11, 0.012); for (var q = 0; q < 10; q++) boots(b, 1 + q * 0.5, 0.07, -0.8 + q * 0.16); return loopify(b, 1); },
  amb_field: function () { var b = windy(9, 0.3, 380); chirps(b, 0, 8.8, 0.03); return loopify(b, 1); }, amb_stadium: function () { var b = buf(10); roomTone(b, 0.35, 420); chat(b, 10, 0.1, 26); for (var k = 0; k < 12; k++) drum(b, rnd() * 9, "clap", 0.08, rnd() * 1.8 - 0.9); return loopify(b, 1); },
  amb_band: function () { var b = buf(10), n = [[0.5, "trumpet", 65], [1.6, "clarinet", 70], [2.1, "flute", 82], [3, "trombone", 53], [4.2, "alto", 67], [5.5, "trumpet", 70], [6.4, "clarinet", 65], [7.5, "tuba", 41]]; roomTone(b, 0.1, 260); n.forEach(function (x, k) { for (var q = 0; q < 3; q++) note(b, x[0] + q * 0.3, x[1], x[2] + [0, 2, 4][q], 0.28, 0.14, k % 2 ? 0.7 : -0.7); }); for (var d = 0; d < 9; d++) drum(b, 6 + d * 0.14, "mtap", 0.06, 0.5); return loopify(b, 1); },
  amb_class: function () { var b = buf(9); roomTone(b, 0.12, 260); for (var t = 0; t < 9; t++) click(b, t, 3000, 0.1, 0.5, 0.01); return loopify(b, 1); }, amb_club: function () { var b = buf(10); roomTone(b, 0.15, 220); chat(b, 10, 0.08, 12); for (var k = 0; k < 7; k++) glass(b, rnd() * 9, 2200 + rnd() * 1500, 0.06, rnd() * 1.6 - 0.8); return loopify(b, 1); }, amb_bus: function () { var b = buf(9); engine(b, 0.6); chat(b, 9, 0.08, 7); return loopify(b, 1); }
};
var SOUND_NAMES = Object.keys(M);
var LEVEL = { click: 0.3, tick: 0.6, tickhi: 0.7, miss: 0.35, bad: 0.5, good: 0.6, page: 0.4, step: 0.5, whistle: 0.6, cue_up: 0.6, cue_down: 0.6, cue_left: 0.6, cue_right: 0.6, cue_space: 0.6, amb_field: 0.16, amb_stadium: 0.24, amb_band: 0.18, amb_class: 0.1, amb_club: 0.18, amb_bus: 0.22, amb_cafe: 0.2, amb_street: 0.18, munch: 0.45, scrub: 0.4, spray: 0.4, rinse: 0.5, steam: 0.35, crunch: 0.5, sip: 0.45, tray: 0.5, tired: 0.5, thunderclap: 0.8, fl_toss: 0.6, fl_dip: 0.5, fl_sweep: 0.55, fl_spin: 0.55, fl_drop: 0.55, rainfall: 0.4, amb_rain: 0.2, amb_wind: 0.2, amb_gym: 0.2 };
var GUIDE = [["tickhi", "the count before you begin"], ["cue_up", "in marching: next, forward"], ["cue_down", "next, backward"], ["cue_left", "next, slide left: you hear it on the left"], ["cue_right", "next, slide right: you hear it on the right"], ["cue_space", "next, mark time, or halt"], ["fl_toss", "a flag goes up, and is caught"], ["fl_dip", "a flag dips to the ground"], ["fl_sweep", "a flag sweeps to one side"], ["fl_spin", "a flag spins"], ["fl_drop", "a flag is dropped"], ["thunderclap", "thunder: go inside at once"], ["trophy", "a trophy for the band"], ["miss", "that note did not fit"], ["whistle", "the drill begins"], ["dry", "your water jug is empty"], ["tired", "you are out of breath: drink, and rest"], ["badge", "you earned an achievement"], ["fanfare", "something big"], ["good", "right"], ["bad", "wrong, or locked"]];
function normalize(b, peak) { var m = 0; for (var i = 0; i < b.l.length; i++) m = Math.max(m, Math.abs(b.l[i]), Math.abs(b.r[i])); if (m > 0) { var k = peak / m; for (var j = 0; j < b.l.length; j++) { b.l[j] *= k; b.r[j] *= k; } } return b; }
function make(name) { seed = 12345 + name.length * 977 + name.charCodeAt(0) * 31; var a = name.split("~"); if (a.length > 1 && ORDER[a[0]]) { var x = ORDER[a[0]](a, name); return a[0] === "T" || a[0] === "N" || a[0] === "U" ? x : normalize(x, a[0] === "G" ? 0.5 : 0.7); } return normalize((M[name] || M.click)(), LEVEL[name] || 0.8); }
function wavBytes(b) {
  var n = b.l.length, out = new Uint8Array(44 + n * 6), v = new DataView(out.buffer);
  var w = function (o, s) { for (var i = 0; i < s.length; i++) out[o + i] = s.charCodeAt(i); };
  w(0, "RIFF"); v.setUint32(4, 36 + n * 6, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 6, true); v.setUint16(32, 6, true); v.setUint16(34, 24, true); w(36, "data"); v.setUint32(40, n * 6, true);
  for (var i = 0, o = 44; i < n; i++) for (var c = 0; c < 2; c++) { var x = Math.max(-1, Math.min(1, (c ? b.r : b.l)[i])), s = Math.round(x * 8388607); if (s < 0) s += 16777216; out[o++] = s & 255; out[o++] = (s >> 8) & 255; out[o++] = (s >> 16) & 255; }
  return out;
}
var LOOPS = SOUND_NAMES.filter(function (n) { return /^amb_/.test(n); }), LOOP_SECONDS = { amb_field: 8, amb_stadium: 9, amb_band: 9, amb_class: 8, amb_club: 9, amb_bus: 8, amb_cafe: 9, amb_street: 11, amb_rain: 10, amb_wind: 11, amb_gym: 10 };
return { RATE: RATE, SOUND_NAMES: SOUND_NAMES, LOOPS: LOOPS, LOOP_SECONDS: LOOP_SECONDS, GUIDE: GUIDE, make: make, wavBytes: wavBytes };
}
var DBS = DrBeatSounds();
if (typeof module !== "undefined") module.exports = DBS;
