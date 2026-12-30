// SPDX-License-Identifier: AGPL-3.0-or-later
// Dr. Beat for Windows and Android (and a web browser, with the browser's voices).
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
// The game, the sounds and the pictures are the same files the Linux app uses. This file only
// draws the pages that game.js describes, plays the sounds, and speaks.
"use strict";
const $ = id => document.getElementById(id);
const KEY = "dr-beat";

// ---- The host: Windows (Electron) or Android give us the AI voices -------------------------------------------
const host = (() => {
  if (window.AppHost) return window.AppHost;
  const n = window.AppNative;
  if (n && n.request) {
    const waiting = {}; let next = 1; const listeners = [];
    window.appReply = (id, ok, data) => { const w = waiting[id]; if (!w) return; delete waiting[id]; let v = data; try { v = JSON.parse(data); } catch (e) { /* text */ } ok ? w.res(v) : w.rej(new Error(String(v))); };
    window.appEvent = data => { let v; try { v = JSON.parse(data); } catch (e) { return; } listeners.forEach(f => f(v)); };
    return { platform: "android", call: (m, a) => new Promise((res, rej) => { const id = next++; waiting[id] = { res, rej }; n.request(id, m, JSON.stringify(a || {})); }), on: f => listeners.push(f), screenReader: () => !!(n.isScreenReaderOn && n.isScreenReaderOn()) };
  }
  return { platform: "web", screenReader: () => false, on: () => {}, call: () => Promise.reject(new Error("not here")) };
})();
const WINDOWS = host.platform === "windows", ANDROID = host.platform === "android", TEST = !!host.test;
let stored = null, firstRun = true;
try { stored = JSON.parse(localStorage.getItem(KEY)); firstRun = !stored; } catch (e) { stored = null; }
const plat = { name: host.platform, voiceChoice: true, piper: WINDOWS, canQuit: WINDOWS, phoneVoices: [], pos: () => trackPos(), ready: names => prepped(names) };
const G = DB.newGame(stored, plat), S = G.S;
if (firstRun) { S.speech = !host.screenReader(); if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) S.motion = false; }
if (TEST) { S.sounds = false; S.ambience = false; S.speech = false; }
function persist() { G.dirty = false; try { localStorage.setItem(KEY, JSON.stringify(G.store)); } catch (e) { /* full */ } }
host.on(e => { if (e && e.type === "voice") status(e.text); });

// ---- Sound: every effect is made by sounds.js, uncompressed --------------------------------------------------------------
let ac = null; const sbuf = new Map(), loops = {}; let track = null, loaded = false;
function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: DBS.RATE }); } catch (e) { try { ac = new AudioContext(); } catch (e2) { ac = null; } } } if (ac && ac.state === "suspended") ac.resume(); return ac; }
function toBuffer(b) { const a = audio(); if (!a) return null; const x = a.createBuffer(2, b.l.length, DBS.RATE); x.copyToChannel(b.l, 0); x.copyToChannel(b.r, 1); return x; }
// The recordings of the instruments are 33 MB, so they load after the first page is there, one file at a time.
const SAMPLES = ["drums", "trumpet", "piano", "bells", "bass", "trombone", "tuba", "clarinet", "flute", "alto", "tenor", "mellophone"];
function loadSamples(i) {
  if (i >= SAMPLES.length) { loaded = true; warm(); return; }
  const t = document.createElement("script"); t.src = "samples/" + SAMPLES[i] + ".js"; t.onload = () => { t.remove(); loadSamples(i + 1); }; t.onerror = () => { t.remove(); setTimeout(() => loadSamples(i), 3000); }; document.head.appendChild(t);
}
// Sounds are kept once made. Tunes are big: the newest 4 stay. Of the single notes, the newest 160.
function getBuf(name) {
  let b = sbuf.get(name); if (b) { sbuf.delete(name); sbuf.set(name, b); return b; } if (!loaded) return null;
  b = toBuffer(DBS.make(name)); if (!b) return null; sbuf.set(name, b);
  for (const [re, max] of [[/^[TR]~/, 4], [/^[A-QSU-Z]~/, 160]]) { const l = [...sbuf.keys()].filter(n => re.test(n)); while (l.length > max) sbuf.delete(l.shift()); }
  return b;
}
const jobs = []; let working = 0;
function work() { working = 0; if (!loaded) { working = setTimeout(work, 200); return; } const n = jobs.shift(); if (n) { if (!sbuf.has(n)) getBuf(n); working = setTimeout(work, 5); } }
function prep(names) { names.forEach(n => { if (!sbuf.has(n) && jobs.indexOf(n) < 0) jobs.push(n); }); if (!working) work(); }
function prepped(names) { if (TEST || !S.sounds) return true; if (names.every(n => sbuf.has(n))) return true; prep(names); return false; }
function playBuf(buffer, vol, pan, loop) {
  const a = audio(); if (!a || !buffer) return null;
  const src = a.createBufferSource(); src.buffer = buffer; src.loop = !!loop; const g = a.createGain(); g.gain.value = vol;
  let node = src.connect(g);
  if (pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); node = node.connect(p); }
  node.connect(a.destination); src.start(); src.gainNode = g; return src;
}
function play(name, pan, vol, force) { if ((!S.sounds && !force) || TEST) return; playBuf(getBuf(name), (vol === undefined ? 1 : vol) * S.volume / 100, pan); }
// The tune that is played along with. trackPos says where it is now, as it is heard, so the game follows the sound itself.
function playTrack(name) {
  if (track) { const t = track; track = null; try { t.src.stop(); } catch (e) { /* done */ } } if (!name || !S.sounds || TEST) return;
  const b = getBuf(name), src = b && playBuf(b, 0.8 * S.volume / 100, 0); if (!src) return; const t = track = { src, at: ac.currentTime }; src.onended = () => { if (track === t) track = null; };
}
function trackPos() { if (!track || !ac || ac.state !== "running") return null; const p = ac.currentTime - track.at - (ac.outputLatency || ac.baseLatency || 0); return p > 0 ? p : null; }
// The sounds that go on and on: the place you are in ("amb").
const wanted = {};
function loop(ch, name, level) {
  if (TEST) return; const a = audio(); if (!a) return;
  const on = name && (ch === "amb" ? S.ambience : S.sounds), target = on ? level * (ch === "amb" ? S.ambVolume / 40 : S.volume / 85) : 0, cur = loops[ch];
  if (cur && (cur.name !== name || target === 0)) { cur.src.gainNode.gain.setTargetAtTime(0, a.currentTime, ch === "amb" ? 0.3 : 0.06); setTimeout(() => { try { cur.src.stop(); } catch (e) { /* done */ } }, 1500); delete loops[ch]; }
  if (target === 0) { delete wanted[ch]; return; }
  if (!loops[ch]) { wanted[ch] = [name, level]; const src = playBuf(getBuf(name), 0, 0, true); if (!src) return; loops[ch] = { name, src }; }
  loops[ch].src.gainNode.gain.setTargetAtTime(target, a.currentTime, ch === "amb" ? 0.4 : 0.06);
}
function applyLooks() { document.body.classList.toggle("contrast", !!S.contrast); document.body.classList.toggle("big", !!S.large); }
// Make the rest of the sounds a little at a time, so none has to wait later.
function warm() { for (const ch in wanted) if (!loops[ch]) loop(ch, wanted[ch][0], wanted[ch][1]); const names = DBS.SOUND_NAMES.filter(n => !sbuf.has(n)); if (!names.length || !S.sounds || TEST) return; if (!G.live) getBuf(names[0]); setTimeout(warm, 60); }

// ---- Speaking: the app's own voice for menus, and the characters' voices --------------------------------------------------
let alt = false;
// quiet: a voice is saying these words already, so the screen reader is not asked to say them too.
function status(text, quiet) { alt = !alt; $("status").setAttribute("aria-live", quiet ? "off" : "polite"); $("status").textContent = text + (alt ? "" : " "); }
function say(text, urgent, force) {
  if (!text) return; status(text);
  if (!S.speech && !force) return;
  if (ANDROID && window.AppNative.speak) window.AppNative.speak(text, S.rate, !!urgent);
  else if (window.speechSynthesis && !TEST) { if (urgent) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = S.rate; u.lang = "en-US"; speechSynthesis.speak(u); }
}
function hush() { if (ANDROID && window.AppNative.stop) window.AppNative.stop(); else if (window.speechSynthesis) speechSynthesis.cancel(); }
let alt2 = false;
const booth = (() => {
  const queue = []; let playing = false, token = 0, cur = null, curItem = null; const cache = new Map();
  const role = id => DB.ROLES.find(r => r.id === id) || DB.ROLES[0];
  const kind = () => S.voiceKind === "reader" ? "reader" : S.voiceKind === "piper" && WINDOWS ? "piper" : "system";
  const usePiper = () => kind() === "piper";
  // How long a line may take, at most. Nothing waits longer, so a voice that never says it finished cannot stop the game.
  const limit = (text, rate) => (2 + String(text).split(/\s+/).length * 0.5 / (rate || 1)) * 1000 + 4000;
  const wait = (p, ms) => new Promise(res => { let fin = false; const id = setTimeout(() => { if (!fin) { fin = true; res("late"); } }, ms); p.then(v => { if (!fin) { fin = true; clearTimeout(id); res(v); } }, () => { if (!fin) { fin = true; clearTimeout(id); res("failed"); } }); });
  // Your screen reader says it: the words go into a live region that NVDA, JAWS, Narrator and TalkBack read at once.
  function reader(text, who) {
    return new Promise(res => {
      const box = $("announce"); alt2 = !alt2; box.textContent = text + (alt2 ? "" : " ");
      setTimeout(res, TEST ? 15 : 600 + String(text).split(/\s+/).length * 60000 / (175 * 1.3 * S.voiceRate * role(who).rate));
    });
  }
  function synth(text, who) {
    const key = S.voices[who] + "|" + S.voiceRate + "|" + text;
    if (cache.has(key)) return cache.get(key);
    const p = host.call("synth", { text, voice: S.voices[who], rate: S.voiceRate * role(who).rate }).then(r => { const bytes = Uint8Array.from(atob(r.wav), c => c.charCodeAt(0)); return audio().decodeAudioData(bytes.buffer); });
    p.catch(() => cache.delete(key));
    cache.set(key, p); if (cache.size > 80) cache.delete(cache.keys().next().value);
    return p;
  }
  function system(text, who) {
    return new Promise(res => {
      if (TEST) { setTimeout(res, 15); return; }
      const r = role(who);
      if (ANDROID) { host.call("say", { text, rate: S.voiceRate * r.rate, pitch: r.pitch, voice: S.phoneVoices[who] || "" }).then(res, res); return; }
      if (!window.speechSynthesis) { setTimeout(res, 300); return; }
      const u = new SpeechSynthesisUtterance(text); u.rate = S.voiceRate * r.rate; u.pitch = r.pitch; u.lang = "en-US"; u.onend = res; u.onerror = res; speechSynthesis.speak(u);
    });
  }
  async function pump() {
    if (playing) return; playing = true; const my = token;
    while (queue.length && my === token) {
      const item = queue.shift(), lim = item.sound ? 0 : limit(item.text, S.voiceRate * role(item.who).rate); curItem = item;
      if (item.sound) { await wait(new Promise(res => { const b = S.sounds && !TEST ? getBuf(item.sound) : null; cur = b ? playBuf(b, S.volume / 100, 0) : null; if (!cur) return res(); cur.onended = res; }), 25000); if (my !== token) return; if (cur) { try { cur.stop(); } catch (e) { /* done */ } cur = null; } continue; }
      if (kind() !== "reader") status(item.text, true);
      try {
        if (usePiper() && !TEST) {
          if (queue[0] && queue[0].text) synth(queue[0].text, queue[0].who).catch(() => {});
          const b = await wait(synth(item.text, item.who), 6000); if (my !== token) return;
          if (b && b !== "late" && b !== "failed") await wait(new Promise(res => { cur = playBuf(b, Math.min(1.2, S.volume / 75), 0); if (!cur) return res(); cur.onended = res; }), lim);
          else await wait(system(item.text, item.who), lim);
        } else if (kind() === "reader") await wait(reader(item.text, item.who), lim);
        else await wait(system(item.text, item.who), lim);
      } catch (e) { console.log("voice: " + e); }
      if (my !== token) return;   // stopped: another line may be playing by now
      if (cur) { try { cur.stop(); } catch (e) { /* done */ } cur = null; }
    }
    if (my === token) { cur = null; playing = false; }
  }
  return {
    // Lines that will be needed soon are made ahead of time.
    pre(texts, who) { if (S.voicesOn && usePiper() && !TEST) texts.forEach(t => synth(t, who).catch(() => {})); },
    // A sound in the line: it waits for the words before it.
    after(name) { queue.push({ sound: name }); pump(); },
    add(text, who, urgent) {
      if (!S.voicesOn) { say(text); return; }
      if (urgent) { for (let i = queue.length - 1; i >= 0; i--) if (!queue[i].urgent) queue.splice(i, 1); if (cur && curItem && !curItem.urgent) { try { cur.stop(); } catch (e) { /* done */ } } queue.push({ text, who, urgent: true }); }
      else { if (queue.length >= 14) queue.splice(queue.findIndex(q => !q.urgent), 1); queue.push({ text, who }); }
      pump();
    },
    busy: () => playing || queue.length > 0,
    stop() { token++; queue.length = 0; if (cur) { try { cur.stop(); } catch (e) { /* done */ } } cur = null; playing = false; if (ANDROID) host.call("hush", {}).catch(() => {}); else if (window.speechSynthesis) speechSynthesis.cancel(); }
  };
})();

// ---- Events from the game --------------------------------------------------------------------------------------------------
function run(evs) {
  for (const e of evs || []) {
    if (e.hush) { booth.stop(); hush(); }
    if (e.sound) play(e.sound, e.pan, e.vol, e.force);
    if (e.away !== undefined) away(e.away);
    if (e.loop) loop(e.loop, e.name, e.level);
    if (e.after) booth.after(e.after);
    if (e.status) status(e.status, !!G.live);   // while music plays, the screen reader stays quiet
    if (e.prep) prep(e.prep);
    if (e.pre) booth.pre(e.pre, e.who);
    if (e.track !== undefined) playTrack(e.track);
    if (e.say) { if (e.who === "help") say(e.say, e.urgent, e.force); else booth.add(e.say, e.who, e.urgent); }
    if (e.weather) sky(e.weather);
    if (e.quit) { persist(); host.call("quit", {}).catch(() => {}); }
  }
  if (G.dirty) persist();
  applyLooks();
  if (G.pv !== shownPv) render(); else if (canvas) draw();
}
// The real weather, only if the player asked for it. On Windows and Android the program itself asks, not this page.
function getJson(url) { return host.platform === "web" ? fetch(url, { referrerPolicy: "no-referrer", credentials: "omit" }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }) : host.call("sky", { url }); }
function sky(town) { DB.SKY.ask(getJson, town).then(r => run(DB.act(G, "sky", r)), e => { console.log("weather: " + e); run(DB.act(G, "skyfail")); }); }
let told = "";
function away(jobs) { const l = JSON.stringify(jobs || null); if (l !== told) { told = l; host.call("away", { jobs: jobs || null }).catch(() => {}); } }
function act(a, value) { audio(); run(DB.act(G, a, value, values())); }
function values() { const v = {}; document.querySelectorAll("[data-entry]").forEach(e => { v[e.dataset.entry] = e.value; }); return v; }

// ---- Drawing the page ---------------------------------------------------------------------------------------------------------
// In the music, a button counts when the finger comes down, not when it leaves. The click that follows is then skipped.
let touched = -1e4;
let shownPv = 0, shownId = "", canvas = null, timer = 0, lastT = 0, drawn = 0;
function el(tag, props, kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) { if (k === "text") e.textContent = props[k]; else if (k === "cls") e.className = props[k]; else if (k === "on") e.addEventListener("click", props[k]); else if (props[k] !== null && props[k] !== undefined) e.setAttribute(k, props[k]); }
  for (const c of kids || []) if (c) e.appendChild(c);
  return e;
}
function render() {
  const v = DB.view(G), m = $("main"), same = v.id === shownId;
  const focusedIndex = same && document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.i : undefined;
  shownPv = G.pv; shownId = v.id; m.textContent = "";
  const h = el("h1", { text: v.title, tabindex: "-1" }); m.appendChild(h);
  document.title = v.title + " - " + DB.NAME;
  canvas = null;
  if (v.scene && S.pictures) { canvas = el("canvas", { width: "900", height: v.live ? "480" : v.scene.band ? "340" : "240", "aria-hidden": "true" }); m.appendChild(canvas); }
  (v.lines || []).forEach(t => m.appendChild(el("p", { text: t })));
  const box = el("div", { cls: v.live ? "row" : "items" }); m.appendChild(box);
  let focus = null;
  v.items.forEach((it, i) => {
    let node = null, target = null;
    if (it.t === "button") { node = target = el("button", { type: "button", cls: it.main ? "main" : "", "aria-keyshortcuts": it.key ? (it.key.length === 1 ? it.key.toUpperCase() : it.key) : null, "aria-description": it.desc || null, on: () => { if (v.live) { if (performance.now() - touched > 700) act(it.act); return; } play("click", 0, 0.5); act(it.act); } }); if (v.live) node.addEventListener("pointerdown", ev => { if (ev.button) return; touched = performance.now(); act(it.act); }); node.appendChild(el("span", { text: it.label })); if (it.main && !focus) focus = node; }
    else if (it.t === "text") node = target = el("p", { text: it.text, tabindex: "0" });
    else if (it.t === "check") { const id = "c" + i, c = el("input", { type: "checkbox", id }); c.checked = !!it.value; c.addEventListener("change", () => act(it.act, c.checked)); target = c; node = el("div", { cls: "check" }, [c, el("label", { for: id, text: it.label })]); }
    else if (it.t === "choose") { const id = "s" + i, s = el("select", { id }); it.options.forEach(o => { const op = el("option", { value: String(o[0]), text: o[1] }); if (String(o[0]) === String(it.value)) op.selected = true; s.appendChild(op); }); s.addEventListener("change", () => act(it.act, s.value)); target = s; node = el("div", { cls: "entry" }, [el("label", { for: id, text: it.label }), s]); }
    else if (it.t === "entry") { const id = "e" + i, inp = el("input", { id, type: it.secret ? "password" : "text", autocomplete: "off", maxlength: "30", "data-entry": it.id }); inp.addEventListener("keydown", ev => { if (ev.key === "Enter" && it.submit) { ev.preventDefault(); act(it.submit); } }); target = inp; node = el("div", { cls: "entry" }, [el("label", { for: id, text: it.label }), inp]); if (!focus && !it.later) focus = inp; }
    if (target) target.dataset.i = String(i);
    if (node) box.appendChild(node);
  });
  if (focusedIndex !== undefined) { const f = m.querySelector('[data-i="' + focusedIndex + '"]'); if (f) focus = f; }
  if (!focus) focus = m.querySelector("button") || h;
  focus.focus();
  if (canvas) { drawn = 0; draw(); }   // a new page is always drawn, however soon after the last one
  if (v.live && !timer) { lastT = performance.now(); timer = setInterval(tick, 20); if (ANDROID && window.AppNative.keepAwake) window.AppNative.keepAwake(true); }
  if (v.scene && v.scene.moves && canvas && !v.live) requestAnimationFrame(wave);
  if (!v.live && timer) { clearInterval(timer); timer = 0; if (ANDROID && window.AppNative.keepAwake) window.AppNative.keepAwake(false); }
}
// Between the exercises, the flags go on waving: about 15 pictures a second, and none while the window is hidden.
let waving = false;
function wave() { if (waving) return; waving = true; const step = () => { if (!canvas || G.live || !(DB.picture(G) || {}).moves) { waving = false; return; } if (performance.now() - drawn > 62) { try { draw(); } catch (e) { waving = false; return; } } requestAnimationFrame(step); }; step(); }
function draw() { if (!canvas || performance.now() - drawn < 30) return; drawn = performance.now(); const sc = DB.picture(G); if (sc) DBDR.scene(DBDR.canvasPen(canvas.getContext("2d")), sc, canvas.width, canvas.height, S.contrast); }
// An error must never stop the game: it goes to the log, and the game goes on.
function tick() { const now = performance.now(), dt = Math.min(0.1, (now - lastT) / 1000); lastT = now; try { run(DB.tick(G, dt, booth.busy())); } catch (e) { console.log("game tick: " + (e && e.stack || e)); } }

// ---- Keys -----------------------------------------------------------------------------------------------------------------------
const NAMES = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", " ": "space", Escape: "escape", F1: "f1", F2: "f2", F3: "f3", F4: "f4" };
document.addEventListener("keydown", ev => {
  const live = !!G.live, k = NAMES[ev.key] || (ev.key.length === 1 ? ev.key.toLowerCase() : ev.key === "Enter" && live ? "enter" : null);
  if (!k || ev.ctrlKey || ev.altKey || ev.metaKey) return;
  const inField = /^(SELECT|INPUT)$/.test(document.activeElement && document.activeElement.tagName);
  if (inField && !/^(escape|f\d)$/.test(k)) return;
  if (!live && k === "space") return;   // Space presses the focused button
  if (live && ev.repeat) { ev.preventDefault(); return; }
  audio();
  if (live && k === "enter") return;   // Enter presses the focused button by itself
  const evs = DB.key(G, k);
  if (evs) { ev.preventDefault(); run(evs); }
});
window.appBack = () => { const v = DB.view(G); if (v.back) { run(DB.act(G, v.back)); return true; } return false; };
window.appPause = () => { if (G.live) run(DB.key(G, "escape")); };

// A self-test for the test build: sign up, uniform, water, a rehearsal, a class, the exercises and all pages, through the buttons and keys.
window.appSelfTest = async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), taken = {};
  const must = (ok, what) => { if (!ok) throw new Error(what); };
  const shot = async n => { if (taken[n]) return; taken[n] = 1; await wait(150); await host.call("shot", { name: n }).catch(() => {}); };
  const click = re => { const b = [...document.querySelectorAll("main button")].find(x => re.test(x.textContent)); must(b, "button " + re + " on " + shownId); b.click(); };
  const KEYS = { left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp", down: "ArrowDown", space: " " }, press = k => document.dispatchEvent(new KeyboardEvent("keydown", { key: KEYS[k] || k }));
  const exercise = async () => { const L = G.live; must(L, "an exercise on " + shownId); for (let n = 0; n < 40000 && G.live === L; n++) { for (let j = 0; j < 40 && G.live === L; j++) { const k = DB.autoKey(G); if (k) press(k); if (G.live === L) run(DB.tick(G, 0.015, false)); } if (L.phase === "go" && L.bt > 4) await shot("w5-" + L.k); await wait(4); } must(G.live !== L, L.k + " ends"); };
  await shot("w0-signin"); click(/^N\. Sign up/); document.querySelector('[data-entry="name"]').value = "Test Player"; act("newclock", "pace"); await shot("w1-new"); click(/^Join the band/); must(G.P && G.P.name === "Test Player", "player made"); await shot("w2-home");
  click(/^N\. Next: get your uniform/); await shot("w3-fitting"); click(/^F\. /); await exercise(); must(G.P.jug > 80, "a full jug"); act("home");
  const main = () => document.querySelectorAll("main button")[DB.view(G).items.filter(x => x.t === "button").findIndex(x => x.main)].click();
  for (let n = 0; n < 6; n++) {
    const trip = n < 3 ? null : (() => { G.P.week = 4; act("home"); const l = DB.events(G.P), k = [0, 2, 3][n - 3]; l.slice(0, k).forEach(x => { G.P.done[x.id] = G.P.done[x.id] || { s: 1, how: "on" }; }); return l[k]; })();
    if (trip) act("event:" + trip.id); else click(/^N\. Next/); must(G.page.id === "slot", "the small clock"); await shot("wd-slot"); click(/^G\. /); for (let i = 0; i < 300 && G.page.id !== "result"; i++) {
      if (G.live) await exercise(); else if (G.page.id === "session") { await shot("w4-session"); click(G.P.food < 20 ? /^E\. / : G.P.water < 45 ? (G.P.jug >= 5 ? /^D\. / : /^F\. /) : /^N\. /); } else if (G.page.id === "pack") { document.querySelectorAll("main input[type=checkbox]").forEach(c => c.click()); await shot("w6-pack"); click(/^G\. /); }
      else if (G.page.id === "lesson") { await shot("w7-lesson"); click(/^N\. /); } else if (G.page.id === "quiz") { await shot("w8-quiz"); click(new RegExp("^" + (G.P.quiz.items[G.P.quiz.i].r + 1) + "\\. ")); } else if (G.page.id === "food") { if (G.P.food < 40) main(); else click(/^Back/); } else if (G.page.id === "dress") { const s = DBD.DRESS[G.page.set], on = G.page.on; act("wear:" + s.list.find(x => !on.includes(x[0]) && x[3].every(y => on.includes(y)))[0]); }
      else if (G.page.id === "wx") { await shot("wf-wx"); act("wxdo:0"); } else if (G.page.id === "pick") { await shot("we-pick"); act("pick:0"); }
      else if (/^(meal|bus|walk|teach)$/.test(G.page.id)) { await shot("wb-" + G.page.id); main(); } else throw new Error("lost on " + G.page.id); await wait(1); }
    await shot("w9-result"); act("home"); must(trip ? G.P.done[trip.id] : Object.keys(G.P.done).length === n + 1, "event " + (n + 1) + " is done");
  }
  G.P.soil.march = { d: 70, s: ["grass", "mustard"] }; act("home"); act("locker"); act("clean:march"); await shot("wc-clean"); for (let i = 0; i < 20 && G.P.clean; i++) { if (G.live) await exercise(); else click(new RegExp("^" + (G.P.clean.steps[G.P.clean.i] === "scrub" ? "N" : G.P.clean.order.indexOf(0) + 1) + "\\. ")); await wait(1); } must(G.P.cnt.wash === 1, "the uniform is clean"); act("home");
  for (const a of ["skill:flags", "watchsong:lightning", "watchsong:cadence", "skill:drill", "skill:march", "skill:tune", "skill:breath", "skill:solo", "skill:commands", "playsong:saints", "lag"]) { act("practice"); act(a); await exercise(); }
  act("practice"); act("skill:drill"); { const L = G.live; run(DB.tick(G, 1, false)); const b = [...document.querySelectorAll("main button")][0]; b.dispatchEvent(new PointerEvent("pointerdown", { button: 0 })); b.click(); must(G.live === L, "touch"); press("Escape"); must(!G.live, "Escape leaves"); }
  { act("weather"); must(canvas && DB.picture(G).moves, "the flags wave"); const p = () => canvas.toDataURL(), one = p(); await wait(400); if (!document.hidden) must(p() !== one, "the picture moves"); S.motion = false; act("home"); act("weather"); const two = p(); await wait(300); must(p() === two, "the picture stands still"); S.motion = true; DB.act(G, "wxmode", "real"); DB.act(G, "sky", { name: "Test Town", current: { temperature_2m: 25, weather_code: 73 } }); act("weather"); must(/snow/.test(document.querySelector("main").textContent), "real snow"); await shot("wf-snow"); DB.act(G, "wxmode", "story"); }
  for (const a of ["weather", "week", "goals", "practice", "song:fight", "courses", "school", "teach:math", "food", "meal", "locker", "book", "booth", "record", "badges", "sounds", "help", "settings", "home"]) { act(a); await shot("wa-" + a.replace(":", "-")); }
  await new Promise((res, rej) => { let n = 0; const t = setInterval(() => { if (loaded) { clearInterval(t); res(); } else if (n++ > 200) { clearInterval(t); rej(new Error("the recordings did not load")); } }, 50); }); const b = DBS.make("T~fight~0~4~L~trumpet~150~0~0~1"); let m = 0; for (const x of b.l) m = Math.max(m, Math.abs(x)); must(m > 0.1 && m <= 1, "the band plays, " + m);
  told = ""; await host.call("away", { jobs: [{ at: Date.now() + 3600000, text: "test" }] }).catch(() => {}); await host.call("away", { jobs: null }).catch(() => {}); must(localStorage.getItem(KEY), "saved");
  return "OK " + DB.rank(G.P) + ", " + G.P.total + " points";
};

applyLooks();
run(DB.start(G));
setTimeout(() => loadSamples(0), 300);
if (ANDROID) host.call("voices", {}).then(v => { plat.phoneVoices = (v || []).map(x => [x.name, x.label || x.name]); }).catch(() => {});
