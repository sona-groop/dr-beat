// SPDX-License-Identifier: AGPL-3.0-or-later
// Dr. Beat: makes every sound and every tune as an uncompressed 24-bit, 48,000 Hz stereo WAV file, in the
// background, so the game never has to wait. Usage: gjs makesounds.js <sound folder> <www folder>
// It reads lines: MAKE <name>  (now, please)   KEEP <name>  (it is still used). It ends when its input ends.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
const { GLib, Gio } = imports.gi;
let GioUnix = Gio; try { imports.gi.versions.GioUnix = "2.0"; GioUnix = imports.gi.GioUnix; } catch (e) { /* older GLib: it is in Gio */ }
const [dir, www] = ARGV, loop = GLib.MainLoop.new(null, false);
const text = f => new TextDecoder().decode(GLib.file_get_contents(GLib.build_filenamev([www, f]))[1]);
const has = n => GLib.file_test(path(n), GLib.FileTest.EXISTS), path = n => GLib.build_filenamev([dir, n + ".wav"]);
GLib.mkdir_with_parents(dir, 0o755);
const urgent = [], idle = [], used = {}; let S = null, working = false, open = true;
function load() {
  const names = []; const en = Gio.File.new_for_path(GLib.build_filenamev([www, "samples"])).enumerate_children("standard::name", 0, null); let i; while ((i = en.next_file(null))) if (i.get_name().endsWith(".js")) names.push("samples/" + i.get_name());
  S = (0, eval)(names.sort().concat(["songs.js", "sounds.js"]).map(text).join("\n;\n") + "\n;DBS");
  // The ones heard first come first.
  for (const n of ["click", "good", "bell", "bad", "amb_band", "page", "door", "walk", "w_cloth", "tick", "splash", "gulp"].concat(S.SOUND_NAMES)) if (idle.indexOf(n) < 0) idle.push(n);
}
function make(n) { if (has(n)) return; try { GLib.file_set_contents(path(n) + ".part", S.wavBytes(S.make(n))); GLib.rename(path(n) + ".part", path(n)); } catch (e) { printerr("sound " + n + ": " + e); } }
// Tunes and notes are big. The oldest go: at most 12 tunes and 260 notes are kept, and nothing used in the last 10 minutes goes.
function prune() {
  const l = [], en = Gio.File.new_for_path(dir).enumerate_children("standard::name,time::modified", 0, null); let i; while ((i = en.next_file(null))) { const f = i.get_name(); if (/^[A-Z]~.*\.wav$/.test(f)) l.push({ f, t: Math.max(i.get_attribute_uint64("time::modified") * 1000, used[f.slice(0, -4)] || 0) }); }
  l.sort((a, b) => b.t - a.t); let big = 0, small = 0; for (const x of l) { const n = /^[TR]/.test(x.f) ? ++big > 12 : ++small > 260; if (n && Date.now() - x.t > 6e5) try { GLib.unlink(GLib.build_filenamev([dir, x.f])); } catch (e) { /* gone already */ } }
}
let since = 0;
function work() {
  if (working) return; working = true;
  GLib.idle_add(GLib.PRIORITY_LOW, () => {
    if (!open) { loop.quit(); return false; } if (!S) { load(); return true; }
    const n = urgent.length ? urgent.shift() : idle.shift(); if (n) { make(n); if (/~/.test(n) && ++since > 40) { since = 0; prune(); } return true; }
    working = false; return false;
  });
}
const input = new Gio.DataInputStream({ base_stream: new (GioUnix.InputStream || Gio.UnixInputStream)({ fd: 0, close_fd: false }) });
function listen() { input.read_line_async(GLib.PRIORITY_DEFAULT, null, (s, r) => { let line = null; try { [line] = s.read_line_finish_utf8(r); } catch (e) { line = null; } if (line === null) { open = false; loop.quit(); return; }
  const m = /^(MAKE|KEEP) ([\w~.-]+)$/.exec(line); if (m) { used[m[2]] = Date.now(); if (!has(m[2]) && urgent.indexOf(m[2]) < 0) { urgent.push(m[2]); work(); } } listen(); }); }
listen(); try { prune(); } catch (e) { /* nothing there yet */ } work(); loop.run();
