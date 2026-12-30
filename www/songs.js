// SPDX-License-Identifier: AGPL-3.0-or-later
// Dr. Beat: the music. Every tune is written down here as notes and chords, and an arranger gives each
// instrument its own part. The fight song, the shows and the jazz charts are original. "When the Saints
// Go Marching In" and "The Star-Spangled Banner" are old, and belong to everybody.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
"use strict";
var DBM = (function () {
// Notes: letter, sharp or flat, octave, length (w h q e s, a dot makes it longer). r is a rest. | ends a bar.
var SONGS = {
  fight: { name: "Fight On, Thunderhawks", about: "the school's fight song", tempo: 144, style: "march",
    mel: "f4q f4e g4e a4q c5q | d5q. c5e a4h | bb4q bb4e a4e g4q bb4q | a4h c5h | f4q f4e g4e a4q c5q | d5q. e5e f5h | e5q d5e c5e b4q d5q | c5h. c5q | f5q. e5e d5q c5q | d5q. c5e bb4q a4q | bb4q. a4e g4q d5q | c5h a4q c5q | f5q. e5e d5q c5q | bb4q a4e g4e f4q d5q | c5q c5q d5q e5q | f5h f5q rq",
    ch: "F | Bb,F | Gm,C7 | F | F | Bb | G7 | C7 | F | Bb,F | Gm | F,C7 | F | Bb | C7 | F" },
  saints: { name: "When the Saints Go Marching In", about: "everybody in the stands knows it", tempo: 138, style: "march",
    mel: "rq f4q a4q bb4q | c5w | rq f4q a4q bb4q | c5w | rq f4q a4q bb4q | c5h a4h | f4h a4h | g4w | rq a4q a4q g4q | f4h. f4q | a4h c5q c5q | c5q bb4h. | rh a4q bb4q | c5h a4h | f4h g4h | f4w",
    ch: "F | F | F | F | F | F | F | C7 | C7 | F | F7 | Bb | Bb | F | C7 | F" },
  anthem: { name: "The Star-Spangled Banner", about: "played before every game. Hats off, and stand still", tempo: 92, beats: 3, style: "hymn",
    mel: "rh f4e. d4s | bb3q d4q f4q | bb4h d5e. c5s | bb4q d4q e4q | f4h f4e f4e | d5q. c5e bb4q | a4h g4e. a4s | bb4q bb4q f4q | d4q bb3q f4e. d4s | bb3q d4q f4q | bb4h d5e. c5s | bb4q d4q e4q | f4h f4e f4e | d5q. c5e bb4q | a4h g4e. a4s | bb4q bb4q f4q | d4q bb3q d5e d5e | d5q eb5q f5q | f5h eb5e d5e | c5q d5q eb5q | eb5h eb5q | d5q. c5e bb4q | a4h g4e. a4s | bb4q d4q e4q | f4h f4q | bb4q bb4q bb4e a4e | g4q g4q g4q | c5q eb5e d5e c5e bb4e | bb4q a4q f4e f4e | bb4q. c5e d5e eb5e | f5h bb4e c5e | d5q. eb5e c5q | bb4h.",
    ch: "Bb | Bb | Bb | Gm | F | Bb | F7 | Bb | Bb | Bb | Bb | Gm | F | Bb | F7 | Bb | Bb | Bb | Bb | F7 | F7 | Bb | F7 | Gm | F | Bb | Eb | Cm | F7 | Bb | Bb | F7 | Bb" },
  lightning: { name: "Lightning March", about: "the show opener", tempo: 132, style: "march",
    mel: "bb4q. bb4e d5q f5q | eb5q. d5e c5h | c5q. c5e eb5q g5q | f5h d5h | bb4q. bb4e d5q f5q | g5q. f5e eb5q c5q | d5q bb4q c5q a4q | bb4h. rq | g4q g4q bb4q d5q | c5q. bb4e a4h | f4q f4q a4q c5q | bb4h d5h | eb5q eb5q g5q f5q | d5q. c5e bb4h | c5q d5q c5q a4q | bb4h bb4q rq",
    ch: "Bb | Eb,F7 | Cm | Bb | Bb | Eb | Gm,F7 | Bb | Gm | F | F7 | Bb | Eb | Bb | F7 | Bb" },
  river: { name: "River at Night", about: "the ballad: long breaths, and a warm sound", tempo: 76, style: "ballad",
    mel: "g4h bb4h | c5h. bb4q | ab4q g4q f4q ab4q | g4w | c5h eb5h | d5h. c5q | bb4q c5q ab4q f4q | eb4w | g4q ab4q bb4h | eb5h. d5q | c5q bb4q ab4q f4q | eb4w",
    ch: "Eb | Ab | Fm,Bb7 | Eb | Ab | Gm | Eb,Bb7 | Eb | Eb | Cm | Ab,Bb7 | Eb" },
  thunder: { name: "Thunder in the Stands", about: "the closer: loud, fast and proud", tempo: 152, style: "power",
    mel: "c5q c5e eb5e c5q bb4q | g4h. g4e bb4e | c5q c5e eb5e f5q eb5q | c5h. rq | ab4q ab4e c5e eb5q c5q | bb4q. ab4e g4h | f4q ab4q g4q f4q | g4h. rq | c5q c5e eb5e c5q bb4q | g4h. g4e bb4e | c5q c5e eb5e f5q g5q | eb5h. rq | f5q f5e eb5e c5q ab4q | bb4q bb4q d5q f5q | eb5q c5q d5q b4q | c5h c5q rq",
    ch: "Cm | Eb | Cm,Fm | Cm | Ab | Eb | Fm | G7 | Cm | Eb | Cm | Eb | Fm,Ab | Bb | Cm,G7 | Cm" },
  senior: { name: "One More Time Around", about: "written for the seniors", tempo: 126, style: "march",
    mel: "c5q a4e bb4e c5q f5q | e5q. d5e c5h | d5q bb4e c5e d5q g5q | f5q. e5e d5h | c5q a4e bb4e c5q f5q | e5q d5e c5e bb4q a4q | g4q bb4q a4q g4q | f4h. rq | a4q a4q c5q a4q | bb4q. c5e d5h | g4q g4q bb4q g4q | a4q. bb4e c5h | f5q f5e e5e d5q c5q | d5q d5e c5e bb4q a4q | g4q c5q d5q e5q | f5h f5q rq",
    ch: "F | C | Gm | Bb | F | C7 | Gm,C7 | F | F | Bb | C7 | F | F | Bb | C7 | F" },
  cadence: { name: "Street Beat", about: "the drumline cadence that brings the band onto the field", tempo: 120, style: "cadence", mel: "rw | rw | rw | rw | rw | rw | rw | rw", ch: "Bb | Bb | Bb | Bb | Bb | Bb | Bb | Bb" },
  scale: { name: "Concert B flat scale", about: "the band's first scale", tempo: 96, style: "warm", mel: "bb3q c4q d4q eb4q | f4q g4q a4q bb4q | bb4q a4q g4q f4q | eb4q d4q c4q bb3q", ch: "Bb | F | Bb | F" },
  slurs: { name: "Long tones", about: "slow notes that build your sound", tempo: 80, style: "warm", mel: "bb3h f4h | bb4w | bb4h f4h | bb3w", ch: "Bb | Bb | Bb | Bb" },
  blues: { name: "Dr. Beat's Blues", about: "a twelve bar blues in B flat, with a swing", tempo: 132, style: "swing", jazz: 1,
    mel: "bb4q d5e f5e g5q f5q | db5e bb4e rq rh | bb4q d5e f5e g5q f5q | d5h. rq | bb4q db5e f5e g5q f5q | db5e bb4e rq rh | bb4q d5e f5e g5q f5q | d5h. rq | c5q eb5e g5e a5q g5q | f5q eb5q c5q a4q | bb4q d5e f5e d5q bb4q | bb4q rq rh",
    ch: "Bb7 | Eb7 | Bb7 | Bb7 | Eb7 | Eb7 | Bb7 | G7 | Cm7 | F7 | Bb7 | F7" },
  saintsjazz: { name: "The Saints, swung", about: "the same old tune, but now it dances", tempo: 160, style: "swing", jazz: 1, like: "saints" },
  bossa: { name: "Basement Bossa", about: "a bossa nova in C minor, with even eighth notes", tempo: 126, style: "bossa", jazz: 1,
    mel: "g4q. eb5e d5q c5q | d5q. bb4e g4h | ab4q. f5e eb5q d5q | g4h. rq | f4q. db5e c5q bb4q | c5q. ab4e f4h | eb4q. c5e bb4q ab4q | g4h. rq | g4q. eb5e d5q c5q | d5q. bb4e g4h | ab4q. f5e eb5q c5q | bb4h. rq | ab4q c5q eb5q f5q | d5q. b4e g4h | ab4q g4q f4q d4q | c5w",
    ch: "Cm7 | Gm7 | Fm7 | Cm7 | Bbm7 | Fm7 | Abmaj7 | Ebmaj7 | Cm7 | Gm7 | Fm7 | Bb7 | Abmaj7 | G7 | Fm7,G7 | Cm7" },
  porch: { name: "Porch Light", about: "a jazz ballad, slow and warm", tempo: 69, style: "jballad", jazz: 1,
    mel: "d5h. c5q | bb4h f4h | g4q bb4q eb5q d5q | c5w | d5h. f5q | eb5h c5h | bb4q c5q a4q g4q | bb4w", ch: "Bbmaj7 | Gm7 | Ebmaj7 | F7 | Bbmaj7 | Cm7 | Cm7,F7 | Bbmaj7" },
  train: { name: "Fast Train to Riverbend", about: "a fast swing with short riffs", tempo: 176, style: "swing", jazz: 1,
    mel: "c5e c5e rq a4e c5e rq | d5q c5q a4h | c5e c5e rq a4e c5e rq | g4h. rq | bb4e bb4e rq g4e bb4e rq | c5q bb4q g4h | a4q c5q f5q e5q | d5h c5h | c5e c5e rq a4e c5e rq | d5q c5q a4h | eb5e eb5e rq c5e eb5e rq | d5h. rq | d5q db5q bb4q g4q | a4q c5q d5q a4q | bb4q a4q g4q e4q | f4h. rq",
    ch: "F6 | F6 | F6 | C7 | Gm7 | C7 | F6 | Dm7 | F6 | F6 | F7 | Bb6 | Bb6,Bbm6 | Am7,D7 | Gm7,C7 | F6" },
  calls: { name: "Call and response", about: "one bar for me, one bar for you", tempo: 120, style: "swing", jazz: 1,
    mel: "bb4q bb4q bb4q rq | bb4q d5e f5e d5q rq | rq bb4e d5e f5q d5q | f5q. d5e bb4h | bb4e d5e rq f5e d5e rq | rq f5q d5e bb4e rq | f5e f5e d5q bb4e d5e bb4q | rq d5e f5e g5q f5q",
    ch: "Bb7 | Bb7 | Bb7 | Bb7 | Bb7 | Bb7 | Bb7 | Bb7" }
};
var STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, LEN = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };
var QUAL = { "": [0, 4, 7], m: [0, 3, 7], "7": [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], "6": [0, 4, 7, 9], m6: [0, 3, 7, 9] };
// The instruments: what they sound like, their range, and what they do in each band.
var INST = {
  flute: { name: "Flute", s: "flute", lo: 65, hi: 91, march: "mel", vol: 0.8, pan: 0.45, fam: "wind" },
  clarinet: { name: "Clarinet", s: "clarinet", lo: 55, hi: 84, march: "mel", vol: 0.8, pan: 0.3, fam: "wind" },
  alto: { name: "Alto saxophone", s: "alto", lo: 56, hi: 82, march: "har", jazz: "har", vol: 0.8, pan: 0.15, fam: "wind" },
  tenor: { name: "Tenor saxophone", s: "tenor", lo: 46, hi: 74, march: "har", jazz: "mel", vol: 0.8, pan: 0.05, fam: "wind" },
  trumpet: { name: "Trumpet", s: "trumpet", lo: 54, hi: 82, march: "mel", jazz: "mel", vol: 0.9, pan: -0.15, fam: "brass" },
  mellophone: { name: "Mellophone", s: "mellophone", lo: 48, hi: 77, march: "har", vol: 0.8, pan: -0.3, fam: "brass" },
  trombone: { name: "Trombone", s: "trombone", lo: 41, hi: 68, march: "har", jazz: "har", vol: 0.9, pan: -0.45, fam: "brass" },
  sousaphone: { name: "Sousaphone", s: "tuba", lo: 30, hi: 53, march: "low", vol: 1, pan: -0.1, fam: "brass" },
  snare: { name: "Snare drum", drum: "msnare", march: "sn", vol: 0.8, pan: 0.1, fam: "drums" },
  bassdrum: { name: "Bass drum", drum: "mbass", march: "bd", vol: 1, pan: -0.05, fam: "drums" },
  cymbals: { name: "Cymbals", drum: "crash", march: "cy", vol: 0.6, pan: 0.35, fam: "drums" },
  piano: { name: "Piano", s: "piano", lo: 48, hi: 79, jazz: "comp", vol: 0.8, pan: -0.35, fam: "rhythm" },
  bass: { name: "Upright bass", s: "bass", lo: 28, hi: 55, jazz: "walk", vol: 1.1, pan: 0.1, fam: "rhythm" },
  drumset: { name: "Drum set", drum: "ride", jazz: "ride", vol: 0.7, pan: 0.3, fam: "drums" }
};
function list(k) { return Object.keys(INST).filter(function (i) { return INST[i][k]; }); }
function readMel(text, beats) {
  var out = [], bar = 0;
  text.split("|").forEach(function (b) { var t = bar * beats; b.trim().split(/\s+/).forEach(function (x) { var m = /^(?:r|([a-g])([#b]?)(\d))([whqes])(\.?)$/.exec(x); if (!m) throw new Error("note " + x); var d = LEN[m[4]] * (m[5] ? 1.5 : 1); if (m[1]) out.push({ t: t, d: d, m: 12 * (+m[3] + 1) + STEP[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) }); t += d; }); if (Math.abs(t - (bar + 1) * beats) > 0.001) throw new Error("bar " + (bar + 1) + " has " + (t - bar * beats) + " beats"); bar++; });
  return { notes: out, bars: bar };
}
function chord(name) { var m = /^([A-G])([#b]?)(.*)$/.exec(name); return { root: (STEP[m[1].toLowerCase()] + (m[2] === "#" ? 1 : m[2] === "b" ? 11 : 0)) % 12, q: QUAL[m[3]], name: name }; }
function readChords(text, beats) { var out = []; text.split("|").forEach(function (b, i) { var l = b.trim().split(","), d = beats / l.length; l.forEach(function (c, k) { var x = chord(c.trim()); x.t = i * beats + k * d; x.d = d; out.push(x); }); }); return out; }
function chordAt(ch, t) { for (var i = ch.length - 1; i >= 0; i--) if (ch[i].t <= t + 0.001) return ch[i]; return ch[0]; }
function tones(c) { return c.q.map(function (x) { return (c.root + x) % 12; }); }
function near(pc, m) { var d = ((pc - m) % 12 + 12) % 12; return m + (d > 6 ? d - 12 : d); }
// Moves a whole part by octaves until it sits in the middle of the instrument.
function fit(notes, ins) { if (!notes.length) return notes; var lo = 999, hi = 0, best = 0, cost = 1e9; notes.forEach(function (n) { lo = Math.min(lo, n.m); hi = Math.max(hi, n.m); }); for (var o = -4; o <= 4; o++) { var a = lo + o * 12, b = hi + o * 12, c = Math.max(0, ins.lo - a) * 10 + Math.max(0, b - ins.hi) * 10 + Math.abs((a + b) / 2 - (ins.lo + ins.hi) / 2); if (c < cost) { cost = c; best = o; } } return notes.map(function (n) { return { t: n.t, d: n.d, m: n.m + best * 12, v: n.v }; }); }
function hits(pat, bars, beats, v) {   // a drum pattern: 16 places in a bar; x, X (loud) and o (soft)
  var l = pat.split("|"), out = []; for (var b = 0; b < bars; b++) { var p = l[b % l.length].replace(/ /g, ""); for (var i = 0; i < p.length && i < beats * 4; i++) if (p[i] !== ".") out.push({ t: b * beats + i / 4, d: 0.25, v: (p[i] === "X" ? 1 : p[i] === "x" ? 0.75 : 0.4) * (v || 1) }); } return out;
}
var KIT = {   // marching: what a player plays (sn, bd, cy), and the little notes that the rest of the line adds
  march: { sn: "X... x.x. X... x.x. | X... x.x. x.x. X...", snx: ".... .... ..oo .... | .oo. .... .... .oo.", bd: "X... .... X... ....", cy: ".... X... .... X..." },
  power: { sn: ".... X... .... X... | .... X... ..x. X...", snx: "..oo ..oo ..oo ..oo", bd: "X... ..x. X... .... | X... ..x. X.x. ....", cy: "X... .... .... .... | .... .... .... X..." },
  cadence: { sn: "X... x.x. X... x.x. | x.x. X... x.x. X... | X... X... x.x. x.x. | X.x. x.X. ..x. X...", snx: ".oo. .... .oo. .... | .... .oo. .... .oo.", bd: "X... x... X... x... | X... ..x. X... X...", cy: ".... X... .... X... | .... X... .... X..." },
  hymn: { sn: "", snx: "", bd: "x... .... ....", cy: "" }, ballad: { sn: "", snx: "", bd: "x... .... .... ....", cy: "o... .... .... .... | .... .... .... ...." }, warm: { sn: "x... x... x... x...", snx: "", bd: "x... .... x... ....", cy: "x... .... .... ...." }
};
KIT.hymn.sn = "x... .... ...."; KIT.hymn.cy = "o... .... ...."; KIT.ballad.sn = "o... .... o... ....";
var cache = {};
function song(id) {
  if (cache[id]) return cache[id];
  var s = SONGS[id], src = s.like ? SONGS[s.like] : s, beats = src.beats || 4, r = readMel(src.mel, beats), ch = readChords(src.ch, beats), swing = s.style === "swing" || s.style === "jballad", P = {}, bars = r.bars, i;
  if (ch.length && Math.round(ch[ch.length - 1].t + ch[ch.length - 1].d) !== bars * beats) throw new Error(id + ": chords and notes have a different number of bars");
  P.mel = r.notes.map(function (n) { return { t: n.t, d: n.d, m: n.m, v: 0.85 }; });
  P.har = r.notes.map(function (n) { var c = tones(chordAt(ch, n.t)), m = n.m - 3; while (c.indexOf(m % 12) < 0) m--; return { t: n.t, d: n.d, m: m, v: 0.7 }; });
  P.low = []; P.pad = []; P.comp = []; P.walk = [];
  ch.forEach(function (c, k) {
    var root = near(c.root, 41), five = near((c.root + 7) % 12, 41), slow = /hymn|ballad|warm/.test(s.style), nx = ch[(k + 1) % ch.length], q;
    if (slow) P.low.push({ t: c.t, d: c.d, m: root, v: 0.75 }); else if (s.style === "power") for (q = 0; q < c.d; q++) P.low.push({ t: c.t + q, d: 0.8, m: q % 4 === 3 ? five : root, v: 0.85 }); else for (q = 0; q < c.d; q += 2) P.low.push({ t: c.t + q, d: 1, m: q % 4 && c.d > 2 ? five : root, v: 0.85 });
    var v3 = c.q.slice(0, 3).map(function (x) { return near((c.root + x) % 12, 58); });
    if (slow || s.style === "power") v3.forEach(function (m) { P.pad.push({ t: c.t, d: c.d * (slow ? 1 : 0.9), m: m, v: 0.4 }); }); else for (q = 1; q < c.d; q += 2) v3.forEach(function (m) { P.pad.push({ t: c.t + q, d: 0.45, m: m, v: 0.42 }); });
    // The jazz rhythm section: short chords on the piano, and a walking bass.
    var vc = c.q.slice(1).concat(c.q.length > 3 ? [14] : []).map(function (x) { return near((c.root + x) % 12, 62); }).sort(function (a, b) { return a - b; }), where = s.style === "bossa" ? [0, 1.5, 3] : s.style === "jballad" ? [0] : (Math.round(c.t / beats) % 2 ? [0.5, 2] : [0, 1.5]);
    where.forEach(function (w) { if (w < c.d) P.comp.push({ t: c.t + w, d: s.style === "jballad" ? c.d * 0.9 : 0.6, ms: vc, m: vc[vc.length - 1], v: 0.55 }); });
    var b0 = near(c.root, 38), up = nx ? near(nx.root, b0) : b0;
    if (s.style === "bossa") [[0, 1.4, 0], [1.5, 0.45, 7], [2, 1.4, 7], [3.5, 0.45, 0]].forEach(function (x) { if (x[0] < c.d) P.walk.push({ t: c.t + x[0], d: x[1], m: x[2] ? near((c.root + 7) % 12, 40) : b0, v: 0.8 }); });
    else if (s.style === "jballad") for (q = 0; q < c.d; q += 2) P.walk.push({ t: c.t + q, d: 1.9, m: q ? near((c.root + 7) % 12, 40) : b0, v: 0.75 });
    else for (q = 0; q < c.d; q++) P.walk.push({ t: c.t + q, d: 0.95, m: q === c.d - 1 && c.d > 1 ? up + (k % 2 ? 1 : -1) : q === 0 ? b0 : b0 + c.q[q % c.q.length], v: 0.8 });
  });
  if (s.jazz) {
    P.ride = hits(s.style === "bossa" ? "x.x.x.x.x.x.x.x." : s.style === "jballad" ? "o... x... o... x..." : "x... x.o. x... x.o.", bars, beats, 0.9);
    P.hat = hits(s.style === "bossa" ? ".... x... .... x..." : ".... x... .... x...", bars, beats, 0.6); P.kick = hits(s.style === "bossa" ? "x... ..x. x... ..x." : s.style === "jballad" ? "o... .... o... ...." : "o... o... o... o...", bars, beats, 0.6);
    P.stick = s.style === "bossa" ? hits("x... ..x. .... x... | .... x... ..x. ....", bars, beats, 0.6) : s.style === "jballad" ? [] : hits(".... .... .... .... | .... ..o. .... .... | .... .... .... ..o. | .... .... ..o. ....", bars, beats, 0.7);
  } else { var K = KIT[s.style]; ["sn", "snx", "bd", "cy"].forEach(function (k) { P[k] = K[k] ? hits(K[k], bars, beats) : []; }); }
  return (cache[id] = { id: id, name: s.name, about: s.about, tempo: s.tempo, style: s.style, jazz: !!s.jazz, beats: beats, bars: bars, swing: swing ? 0.14 : 0, P: P, ch: ch });
}
// Eighth notes between the beats come a little later in swing.
function when(s, t) { var f = t - Math.floor(t + 0.001); return Math.abs(f - 0.5) < 0.01 ? t + s.swing : t; }
// The player's own part. With easy, only the notes on a beat are the player's; the section plays the rest.
function part(id, ins, easy) {
  var s = song(id), I = INST[ins], role = s.jazz ? I.jazz || (I.march === "low" ? "walk" : I.fam === "drums" ? "ride" : I.march) : I.march || { walk: "low", comp: "har", ride: "sn" }[I.jazz], l = s.P[role] || [];
  if (role === "comp" && I.s !== "piano") l = s.P.har;
  if (!I.drum) l = role === "comp" ? l : fit(l, I);
  var mine = easy ? l.filter(function (n) { return Math.abs(n.t - Math.round(n.t)) < 0.01; }) : l.slice(), rest = easy ? l.filter(function (n) { return mine.indexOf(n) < 0; }) : [];
  if (mine.length < 4) { mine = l.slice(); rest = []; }
  return { role: role, mine: mine, rest: rest };
}
// A take: what is heard, and when the player plays. The game and the sound maker both read it from the same short name,
//   T~song~from bar~to bar~mode~instrument~beats a minute~easy~guide~times round
// mode L: everybody. P: everybody but the player. E: the section leader plays a phrase, then the player does.
// S: the rhythm section only, for a solo. C: everybody, for marching. Four clicks (or a bar) count in.
function take(o) { return ["T", o.song, o.from || 0, o.to || song(o.song).bars, o.mode, o.ins, Math.round(o.bpm || song(o.song).tempo), o.easy ? 1 : 0, o.guide ? 1 : 0, o.rep || 1].join("~"); }
function plan(name) {
  var a = name.split("~"), s = song(a[1]), from = +a[2], to = +a[3], mode = a[4], beat = 60 / +a[6], B = s.beats, count = B * (a[6] > 150 ? 2 : 1), easy = a[7] === "1", p = part(a[1], a[5], easy), sec = [], notes = [], t = count, r, phrase = to - from > 3 ? 4 : to - from;
  if (a[1] === "calls") phrase = 1; else if (B * phrase * beat > 9) phrase = 2;
  if (mode === "E") for (r = from; r < to; r += phrase) { var e = Math.min(to, r + phrase); sec.push({ at: t, from: r, to: e, you: false }); t += (e - r) * B; sec.push({ at: t, from: r, to: e, you: true }); t += (e - r) * B; }
  else for (r = 0; r < +a[9]; r++) { sec.push({ at: t, from: from, to: to, you: mode === "P" || mode === "S" }); t += (to - from) * B; }
  sec.forEach(function (x, k) { if (x.you && mode !== "S") p.mine.forEach(function (n) { if (n.t >= x.from * B - 0.01 && n.t < x.to * B - 0.01) notes.push({ t: (x.at + when(s, n.t) - x.from * B) * beat, d: n.d * beat, m: n.m, ms: n.ms, v: n.v, k: k }); }); });
  return { song: s, mode: mode, ins: a[5], beat: beat, count: count, sec: sec, notes: notes, part: p, guide: a[8] === "1", len: t * beat + 1.2, beats: t };
}
function barsOf(id) { return song(id).bars; }
return { SONGS: SONGS, INST: INST, song: song, part: part, take: take, plan: plan, when: when, fit: fit, list: list, barsOf: barsOf, near: near };
})();
if (typeof module !== "undefined") module.exports = DBM;
