# SPDX-License-Identifier: AGPL-3.0-or-later
# Dr. Beat. Copyright (C) 2026 Carol and Josh (jhdrummer3).
# Makes www/samples/*.js: the recorded instruments. The recordings are CC0 (public domain), by Versilian
# Studios and friends (VSCO 2 Community Edition, and VCSL). It downloads each original once into a
# folder outside the project, checks its pitch, trims it, and keeps it uncompressed: 48,000 Hz, 24-bit PCM.
#   nix-shell -p 'python3.withPackages (p: [ p.numpy p.scipy p.soundfile ])' --run 'python3 -I scripts/make-samples.py CACHE_FOLDER'
import base64, concurrent.futures as cf, json, os, sys, urllib.parse, urllib.request
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
RATE = 48000
CACHE, HERE = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, "www", "samples"); os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True)
A, B = "sgossner/VSCO-2-CE", "sgossner/VCSL"
P = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}
def midi(n): return P[n[:-1]] + 12 * (int(n[-1]) + 2)   # these libraries call middle C "C3"
def many(repo, path, notes, keep, loop): return [(repo, path.replace("{}", n), midi(n), keep, loop) for n in notes.split()]
TUNED = {
  "trumpet": many(A, "Brass/Trumpet/sus/Sum_SHTrumpet_sus_{}_v3_rr1.wav", "F2 A2 C3 D#3 G3 A#3 D4 F4 A4 C5", 2.0, 1),
  "trombone": many(A, "Brass/Tenor Trombone/sus/tenortbn_sus_{}_v3_1.wav", "F1 A#1 D2 F2 C3 D#3 F3", 2.0, 1),
  "tuba": many(A, "Brass/Tuba/sus/Tuba3_sus_{}_v3_rr1_Mid.wav", "A#0 D#1 F1 A#1 D2 F2", 2.0, 1),
  "mellophone": many(A, "Brass/F Horn/sus/MOHorn_sus_{}_v3_1.wav", "A#1 D2 F2 A2 C3", 2.0, 1) + many(A, "Brass/F Horn/sus/MOHorn_sus_{}_v1_1.wav", "F4", 2.0, 1),
  "flute": many(A, "Woodwinds/Flute/susNV/LDFlute_susNV_{}_v3_1.wav", "E3 A3 C4 E4 A4", 2.0, 1) + many(A, "Woodwinds/Flute/susNV/LDFlute_susNV_{}_v2_1.wav", "C5 E5", 2.0, 1),
  "clarinet": many(A, "Woodwinds/Clarinet/susLong/DCClar_susLong_{}_v3_rr1_sum.wav", "D2 F2 A#2 D3 F3 A#3 D4 F4 A#4", 2.0, 1),
  "tenor": many(B, "Aerophones/Reed Aerophones/Tenor Saxophone/Non-Vibrato/BrettTenor_NV_Main_{}_vl3_rr1.wav", "A#1 D2 F#2 A#2 D3 F#3 A#3 D4", 2.0, 1),
  "alto": many(B, "Aerophones/Reed Aerophones/Saxello/Non-Vibrato/BrettSaxello_SusNV_MainSpirit_{}_vl3_rr1.wav", "A#2 D3 F#3 A#3 D4 F#4 A#4", 2.0, 1),
  "piano": many(B, "Chordophones/Zithers/Upright Piano, Yamaha/Sustains/Upright1_Sus_{}_vl3_rr1.wav", "C1 G1 C2 G2 C3 G3 C4 G4 C5", 2.2, 0),
  "bass": many(A, "Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_{}_v3_rr1.wav", "E0 G0 A#0 C1 E1", 1.4, 0) + many(A, "Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_{}_v1_rr1.wav", "F#1 A1 C#2 E2", 1.4, 0),
  "bells": many(A, "Percussion/Glock/glock_medium_{}.wav", "G4 C5 G5 C6", 1.6, 0),
}
S3, BD, S2, T1, T2, HH, CC, SC = "VSCO 1 Percussion/drums/snare/drum3_marching/snare3_", "VSCO 1 Percussion/drums/bass/bdrum_", "Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_", "VSCO 1 Percussion/drums/tenor/tenor_higher/tenorH_", "VSCO 1 Percussion/drums/tenor/tenor_lower/tenorL_", "Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_", "VSCO 1 Percussion/varMetal/Cymbals/clash/crash_hit_", "Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_"
DRUMS = {   # name: (library, file, seconds kept)
  "msnare": (A, S3 + "f_1.wav", 0.35), "msnare2": (A, S3 + "f_2.wav", 0.35), "mrim": (A, S3 + "rimshot_ff_1.wav", 0.5), "mtap": (A, S3 + "p_1.wav", 0.25), "mclick": (A, S3 + "click_1.wav", 0.2),
  "mbass": (A, BD + "muted_ff_1.wav", 0.8), "mbassbig": (A, BD + "ff_1.wav", 1.4), "mbassrim": (A, BD + "special_sidehit.wav", 0.3),
  "tenhi": (A, T1 + "f_1.wav", 0.5), "crash": (A, CC + "ff_loose.wav", 2.0), "crashtight": (A, CC + "ff_tight.wav", 0.5),
  "snare": (B, S2 + "HitSN_v7_rr1_Mid.wav", 0.4), "ghost": (B, S2 + "HitSN_v3_rr1_Mid.wav", 0.25), "stick": (B, S2 + "stick_v1_rr1_Mid.wav", 0.2), "kick": (B, "Membranophones/Struck Membranophones/Bass Drum 1/BDrumNew_hit_v5_rr1_Sum.wav", 0.5),
  "hatfoot": (B, HH + "Close_rr1_Mid.wav", 0.25), "hat": (B, HH + "HitC_v3_rr1_Mid.wav", 0.25), "hatopen": (B, HH + "HitO_rr1_Mid.wav", 0.9),
  "ride": (B, SC + "hit_stick_mp1.wav", 1.6), "ridebell": (B, SC + "hit_bell_mf1.wav", 1.4), "swell": (B, SC + "cresc_2s.wav", 3.2),
  "whistle": (B, "Aerophones/Edge-blown Aerophones/Ball Whistle/Main_BallWhistle_Long-001.wav", 1.2), "clap": (B, "Idiophones/Struck Idiophones/Claps/Clap_rr1.wav", 0.3), "clap2": (B, "Idiophones/Struck Idiophones/Claps/Clap_rr3.wav", 0.3),
}
def get(repo, path):
    f = os.path.join(CACHE, repo.split("/")[1] + "_" + path.replace("/", "_"))
    if not os.path.exists(f):
        url = "https://raw.githubusercontent.com/%s/master/%s" % (repo, urllib.parse.quote(path))
        with urllib.request.urlopen(url, timeout=60) as r, open(f + ".part", "wb") as o: o.write(r.read())
        os.replace(f + ".part", f)
    x, sr = sf.read(f, dtype="float64", always_2d=True); x = x.mean(axis=1)
    if sr != RATE: g = np.gcd(RATE, sr); x = resample_poly(x, RATE // g, sr // g)
    return x
def onset(x):
    m = np.abs(x).max(); i = int(np.argmax(np.abs(x) > m * 0.06)); return x[max(0, i - 48):]
def hertz(x, near):
    """The pitch: the strongest repeat (autocorrelation) within a fifth of the pitch in the file's name."""
    y = x[int(.35 * RATE):int(.85 * RATE)]
    if len(y) < RATE // 4: y = x[int(.05 * RATE):int(.45 * RATE)]
    y = y - y.mean(); n = 1 << 17; ac = np.fft.irfft(np.abs(np.fft.rfft(y, n)) ** 2); lo, hi = int(RATE / near / 1.5), int(RATE / near * 1.5); k = lo + int(np.argmax(ac[lo:hi]))
    a, b, c = ac[k - 1], ac[k], ac[k + 1]; return RATE / (k + 0.5 * (a - c) / (a - 2 * b + c)), b / ac[0]
def level(x):
    n = min(len(x), int(.6 * RATE)); return np.sqrt(np.mean(x[:n] ** 2))
def pcm(x):
    v = np.clip(np.round(x * 8388607), -8388608, 8388607).astype("<i4"); return base64.b64encode(v.view(np.uint8).reshape(-1, 4)[:, :3].tobytes()).decode()
def tuned(job):
    repo, path, m, keep, loop = job; x = onset(get(repo, path)); near = 440 * 2 ** ((m - 69) / 12); f, sure = hertz(x, near); cents = 1200 * np.log2(f / near)
    n = int(keep * RATE); x = x[:n] if len(x) >= n else np.pad(x, (0, n - len(x))); e = {"m": m, "f": round(float(f), 3)}
    if loop:   # the last 0.3 seconds fade into what comes before the loop, so a long note goes round without a click
        a, c = int(.9 * RATE), int(.3 * RATE); w = np.linspace(0, 1, c); x[n - c:] = x[n - c:] * np.sqrt(1 - w) + x[a - c:a] * np.sqrt(w); e["a"] = a
    else: c = int(.15 * RATE); x[n - c:] *= np.linspace(1, 0, c)
    x = x / level(x) * 0.12; x = x / max(1, np.abs(x).max() / 0.98); e["d"] = pcm(x); return e, cents, sure, path
def drum(item):
    name, (repo, path, keep) = item; x = onset(get(repo, path)); n = min(len(x), int(keep * RATE)); x = x[:n].copy(); c = int(n * .3); x[n - c:] *= np.linspace(1, 0, c); return name, pcm(x / np.abs(x).max() * 0.9)
def write(name, data):
    with open(os.path.join(OUT, name + ".js"), "w") as f: f.write("// Dr. Beat. Copyright (C) 2026 Carol and Josh (jhdrummer3). The recording is CC0, by Versilian Studios: see SOURCES.md. Uncompressed 48,000 Hz, 24-bit PCM.\nvar DBSAMPLES = typeof DBSAMPLES === \"undefined\" ? {} : DBSAMPLES;\nDBSAMPLES." + name + " = " + json.dumps(data, separators=(",", ":")) + ";\n")
bad = 0
with cf.ThreadPoolExecutor(12) as ex:
    jobs = {k: [ex.submit(tuned, j) for j in v] for k, v in TUNED.items()}; dj = [ex.submit(drum, i) for i in DRUMS.items()]
    for k, fs in jobs.items():
        r = [f.result() for f in fs]
        for e, cents, sure, path in r:
            if abs(cents) > 60 or sure < .5: bad += 1; print("CHECK", k, path, "%.0f cents, sure %.2f" % (cents, sure))
        write(k, [x[0] for x in r]); print(k, len(r), "notes; off by", " ".join("%.0f" % x[1] for x in r), "cents (corrected when played)")
    d = dict(f.result() for f in dj); write("drums", d); print("drums", len(d))
with open(os.path.join(OUT, "SOURCES.md"), "w") as f:
    f.write("# Where the recordings come from\n\nAll are CC0 1.0 (public domain): VSCO 2 Community Edition (github.com/sgossner/VSCO-2-CE) and the Versilian\nCommunity Sample Library (github.com/sgossner/VCSL), by Versilian Studios and the people who recorded for them.\n`scripts/make-samples.py` cut them. The alto saxophone is a saxello, and the mellophone is an F horn.\n\n")
    for k, v in TUNED.items(): f.write("- %s: %s\n" % (k, "; ".join(j[0].split("/")[1] + "/" + j[1] for j in v)))
    for k, v in DRUMS.items(): f.write("- %s: %s/%s\n" % (k, v[0].split("/")[1], v[1]))
print("size", sum(os.path.getsize(os.path.join(OUT, x)) for x in os.listdir(OUT)) // 1000000, "MB;", bad, "to check")
