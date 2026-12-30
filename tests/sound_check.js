// SPDX-License-Identifier: AGPL-3.0-or-later
// Dr. Beat. Copyright (C) 2026 Carol and Josh (jhdrummer3).
// Makes every sound and every tune, and checks that none clips, is silent or is broken.
//   node tests/sound_check.js [part 1-3 of 3, or "all"] [folder for the WAV files]
"use strict";
const { DBS, DBM } = require("./load")(true), fs = require("fs"), path = require("path");
const which = process.argv[2] || "all", out = process.argv[3]; if (out) fs.mkdirSync(out, { recursive: true });
const names = DBS.SOUND_NAMES.slice(), songs = Object.keys(DBM.SONGS);
songs.forEach((s, i) => { const j = DBM.song(s).jazz, l = DBM.list(j ? "jazz" : "march"), ins = l[i % l.length]; ["L", "P", "E"].forEach(mode => names.push(DBM.take({ song: s, mode, ins, easy: mode === "E", guide: mode === "P" }))); });
names.push(DBM.take({ song: "blues", mode: "S", ins: "trumpet", rep: 2 }), "R~4.4.4.8~60", "K~20~100", "G~0", "G~20", "U~trumpet~70~-15", "U~sousaphone~41~5");
Object.keys(DBM.INST).forEach(i => names.push("N~" + i + "~" + (DBM.INST[i].drum ? 60 : Math.round((DBM.INST[i].lo + DBM.INST[i].hi) / 2)) + "~700", "E~inst~" + i));
["scale~major", "scale~minor", "scale~blues", "scale~dorian", "chord~diminished", "chord~dominant", "interval~7", "progression~ii.V7.I", "meter~3", "meter~6", "rhythm~4.2.2.4.4", "rhythm~4.r4.4.4", "dynamic~crescendo", "tempo~60", "artic~staccato", "feel~swing", "feel~straight"].forEach(e => names.push("E~" + e));
let bad = 0, n = 0, slow = 0; const t0 = Date.now();
names.forEach((name, i) => {
  if (which !== "all" && i % 3 !== +which - 1) return; n++; const t = Date.now(), b = DBS.make(name), ms = Date.now() - t; slow = Math.max(slow, ms);
  let peak = 0, sum = 0, nan = false; for (let k = 0; k < b.l.length; k++) { const a = Math.max(Math.abs(b.l[k]), Math.abs(b.r[k])); if (!(a === a)) nan = true; if (a > peak) peak = a; sum += b.l[k] * b.l[k] + b.r[k] * b.r[k]; }
  const rms = Math.sqrt(sum / b.l.length / 2), ok = !nan && peak > 0.02 && peak <= 1 && rms > 0.002; if (!ok) bad++;
  if (!ok || out) console.log((ok ? "ok   " : "BAD  ") + name + " " + (b.l.length / DBS.RATE).toFixed(1) + " s, peak " + peak.toFixed(2) + ", loudness " + rms.toFixed(3) + ", " + ms + " ms");
  if (out) fs.writeFileSync(path.join(out, name + ".wav"), DBS.wavBytes(b));
});
const f = Buffer.from(DBS.wavBytes(DBS.make("click")).slice(0, 44));
console.log("SOUNDS " + (bad ? "NOT OK, " + bad + " wrong" : "OK") + ": " + n + " made in " + (Date.now() - t0) + " ms, slowest " + slow + " ms. WAV: " + f.readUInt32LE(24) + " Hz, " + f.readUInt16LE(34) + "-bit, format " + f.readUInt16LE(20) + " (1 is uncompressed)");
if (bad) process.exitCode = 1;
