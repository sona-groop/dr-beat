#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Dr. Beat. Copyright (C) 2026 Carol and Josh (jhdrummer3).
# Plays exercises in the web version with its real sound machinery (muted, on a hidden screen, in private folders):
# the recordings load, the tunes are made in time, and the game follows the tune itself.
#   nix-shell -p electron xvfb dbus --run 'bash tests/web-sound-test.sh skill:drill'
set -euo pipefail
echo 900 > /proc/self/oom_score_adj 2>/dev/null || true
cd "$(dirname "$0")/.."; T=$(mktemp -d /tmp/db-ws.XXXXXX); trap 'kill ${XPID:-} 2>/dev/null || true; rm -rf "$T"' EXIT
mkdir -p "$T/home" "$T/run" "$T/app"; chmod 700 "$T/run"
cat > "$T/app/main.js" <<'JS'
const { app, BrowserWindow } = require("electron"); app.commandLine.appendSwitch("mute-audio"); app.commandLine.appendSwitch("disable-speech-api"); app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
const run = async act => {
  const wait = ms => new Promise(r => setTimeout(r, ms)); while (!loaded) await wait(50);
  S.voicesOn = false; S.speech = false; act0("newplayer"); run0(DB.act(G, "create", null, { name: "T" })); act0("practice"); const t0 = performance.now(); act0(act); const L = G.live; let began = 0, waits = 0, last = performance.now(), KEYS = { left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp", down: "ArrowDown", space: " " };
  while (G.live === L) { if (L.phase === "go" && !began) began = performance.now() - t0; const k = DB.autoKey(G); if (k) document.dispatchEvent(new KeyboardEvent("keydown", { key: KEYS[k] || k })); await wait(8); if (L.phase === "go") waits = Math.max(waits, performance.now() - last); last = performance.now(); if (last - t0 > 9e4) throw new Error("too long"); }
  if (L.track && !L.synced) throw new Error("the tune was not followed"); return act + ": " + G.page.title + ", began after " + Math.round(began) + " ms, longest pause " + Math.round(waits) + " ms, lag " + S.lag.toFixed(3) + ", " + sbuf.size + " sounds kept";
};
app.whenReady().then(() => { const w = new BrowserWindow({ width: 1000, height: 800, webPreferences: { backgroundThrottling: false } }); w.loadFile(process.env.WWW + "/index.html");
  w.webContents.on("did-finish-load", () => w.webContents.executeJavaScript("const act0 = act, run0 = run; (" + run + ")(" + JSON.stringify(process.env.ACT) + ")").then(r => { console.log("WEB OK " + r); app.exit(0); }, e => { console.log("WEB FAILED " + e); app.exit(1); })); });
JS
echo '{ "name": "t", "main": "main.js" }' > "$T/app/package.json"
exec 3>"$T/displayno"; Xvfb -displayfd 3 -screen 0 1280x1024x24 -nolisten tcp >/dev/null 2>&1 & XPID=$!
for _ in $(seq 50); do [ -s "$T/displayno" ] && break; sleep 0.1; done
D=":$(cat "$T/displayno")"; { [ "$D" != ":" ] && [ "$D" != ":0" ]; } || { echo "Refusing to use the real display"; exit 1; }
env -i PATH="$PATH" HOME="$T/home" XDG_RUNTIME_DIR="$T/run" XDG_CONFIG_HOME="$T/home/.config" DISPLAY="$D" NO_AT_BRIDGE=1 WWW="$PWD/www" ACT="$1" \
  dbus-run-session -- timeout 95 electron --no-sandbox "$T/app" 2>&1 | grep -E 'WEB ' || { echo "WEB FAILED: no result"; exit 1; }
