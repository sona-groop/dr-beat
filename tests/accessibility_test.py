# SPDX-License-Identifier: AGPL-3.0-or-later
# Dr. Beat. Copyright (C) 2026 Carol and Josh (jhdrummer3).
# The listener of accessibility-test.sh. Run it only through that script: it makes the private folders first.
import os, subprocess, sys, time
T, D = os.environ["TEST_DIR"], os.environ["DISPLAY"]
assert D != ":0" and os.environ["XDG_RUNTIME_DIR"].startswith(T) and os.environ["HOME"].startswith(T)
launcher = subprocess.Popen([os.environ["AT_SPI_LAUNCHER"], "--launch-immediately"], stderr=subprocess.DEVNULL); time.sleep(1)
where = subprocess.run(["gdbus", "call", "--session", "--dest", "org.a11y.Bus", "--object-path", "/org/a11y/bus", "--method", "org.a11y.Bus.GetAddress"], capture_output=True, text=True).stdout
print("accessibility bus:", where.strip()); assert T in where, "this is not a private accessibility bus"
import gi
gi.require_version("Atspi", "2.0")
from gi.repository import Atspi, GLib
Atspi.init(); heard = []; twice = []; bad = []; n = 0
def words(o):
    r = o.get_role_name(); s = o.get_state_set(); t = o.get_name() or ""
    if r == "check box": t += ", " + ("checked" if s.contains(Atspi.StateType.CHECKED) else "not checked")
    # GTK gives the focus to a nameless button inside a list. Linda and Orca then read the list above it, and what is chosen in it.
    if r == "toggle button" and not t:
        p = o.get_parent()
        while p and p.get_role_name() not in ("combo box", "frame"): p = p.get_parent()
        if p and p.get_role_name() == "combo box": return chosen(p)
    return (r, t)
def chosen(p):
    q = Atspi.Accessible.get_selection_iface(p); c = q.get_selected_child(0) if q and q.get_n_selected_children() else None
    return ("combo box", (p.get_name() or "") + ", " + ((c.get_name() if c else "") or ""))
def on(e):
    try:
        if e.type.startswith("object:state-changed:focused") and e.detail1: heard.append(words(e.source))
    except GLib.Error: pass
lis = Atspi.EventListener.new(on); lis.register("object:state-changed:focused")
app = subprocess.Popen(["gjs", "linux/main.js"], stdout=open(T + "/said", "w"), stderr=open(T + "/log", "w"))
loop = GLib.MainContext.default()
def settle(s=0.35):
    end = time.time() + s
    while time.time() < end:
        while loop.pending(): loop.iteration(False)
        time.sleep(0.01)
def x(*a): return subprocess.run(["xdotool", *a], capture_output=True, text=True).stdout.strip()
win = ""
for _ in range(60):
    settle(0.2); win = x("search", "--onlyvisible", "--name", "Dr. Beat").split("\n")[0]
    if win: break
assert win, "no window: " + open(T + "/log").read()[-500:]
x("windowfocus", win); settle(1.5)
def press(k, s=0.35):   # a busy computer gets up to 4 seconds more to answer
    heard.clear(); x("key", k); settle(s); end = time.time() + 4
    while not heard and k != "Escape" and time.time() < end: settle(0.1)
    if heard: settle(0.05)
    return heard[-1] if heard else None
def must(ok, what):
    global n; n += 1
    if not ok: bad.append(what); print("NOT OK " + what)
def frame():
    d = Atspi.get_desktop(0)
    for i in range(d.get_child_count()):
        a = d.get_child_at_index(i)
        if a and a.get_child_count(): return a.get_child_at_index(0)
def walk(o, out):
    if not o: return out
    s = o.get_state_set()
    if not s.contains(Atspi.StateType.SHOWING) and o.get_role_name() not in ("frame",): pass
    out.append((o.get_role_name(), chosen(o)[1] if o.get_role_name() == "combo box" else o.get_name() or "", s.contains(Atspi.StateType.FOCUSABLE), s.contains(Atspi.StateType.VISIBLE), s.contains(Atspi.StateType.FOCUSED)))
    if o.get_role_name() != "combo box":
        for i in range(o.get_child_count()): walk(o.get_child_at_index(i), out)
    return out
# Every page: a title, a place to be, and a name on everything that can have the focus; Tab reaches all of it
def look(title, back=None):
    f = frame(); name = f.get_name(); tree = walk(f, []); can = [t for t in tree if t[2] and t[3] and t[0] not in ("frame", "panel", "scroll pane", "viewport")]
    first = [t for t in tree if t[4]]; print("  %-46s first: %s, %d places" % (name, first[:1], len(can))); must(title in name, "should be " + title + ", not " + name); must(len(first) > 0 and first[0][1], name + " has no first place")
    for r, t, _a, _b, _c in can: must(t.strip() != "", "%s: a %s has no name" % (name, r))
    seen = [t[1] for t in first]
    for _ in range(len(can) + 2):
        q = press("Tab", 0.05); twice.append(len(heard))
        if q: seen.append(q[1]); must(q[1].strip() != "", name + ": Tab comes to a nameless " + q[0]); must(q[0] != "combo box" or (", " in q[1] and not q[1].endswith(", ")), name + ": a list does not say what is chosen: " + q[1])
    missing = {t[1] for t in can if t[0] in ("push button", "button")} - set(seen); must(not missing, name + ": Tab does not reach " + ", ".join(sorted(missing)))
def go(k, title, s=0.4): h = press(k, s); must(h is not None and h[1], k + " says no first place"); look(title)
def back(title): press("Escape", 0.4); must(title in frame().get_name(), "Escape goes back to " + title + ", not " + frame().get_name())
look("sign in"); go("h", "Help"); back("sign in"); go("s", "Settings")
# A list with the arrows: open it, go down, choose; the new choice is heard
for _ in range(40):
    q = press("Tab", 0.05)
    if q and q[1].startswith("How hard"): break
heard.clear(); x("key", "space"); settle(0.5); x("key", "Down"); settle(0.3); x("key", "Return"); settle(0.5); shown = [t[1] for t in walk(frame(), []) if t[0] == "combo box"]; said = open(T + "/said").read()
print("  a list:", shown[:2]); must(any("How hard, Normal" in t for t in shown), "choosing in a list works and is named: " + str(shown)); must("SAY Normal" in said, "the app voice says the entries of an open list: " + said[-300:])
back("sign in"); go("n", "New band member")
for _ in range(14):   # at one's own pace, so that the test does not depend on the day and the hour
    q = press("Tab", 0.05)
    if q and "real" in q[1].lower() and q[0] == "combo box": break
x("key", "space"); settle(0.5); x("key", "Down"); settle(0.3); x("key", "Return"); settle(0.5); shown = [t[1] for t in walk(frame(), []) if t[0] == "combo box"]; must(any("own pace" in t for t in shown), "my own pace is chosen: " + str(shown))
for _ in range(12):
    q = press("Tab", 0.05)
    if q and q[1] == "Your name": break
x("type", "Ann"); settle(0.3); press("Return", 0.8); look("The band room")
press("n", 0.6); look("Your uniform"); h = press("f", 0.6); print("  the jug:", h); must(h and "Stop the water" in h[1], "the water button is heard"); settle(1); h = press("space", 0.8); print("  after:", h); look("Your locker"); back("band room")
PART = os.environ.get("TEST_PART", "")   # 1: every page. 2: what happens on them. Nothing: both. So the two can run side by side
if PART != "2":
  for k, title in [("1", "week 1"), ("2", "Goals"), ("3", "practice room"), ("4", "Courses"), ("5", "locker"), ("6", "record"), ("7", "School"), ("8", "Food"), ("9", "attendance book"), ("s", "Settings"), ("h", "Help")]: go(k, title); back("band room")
  go("w", "The season and the weather")   # the moving picture must not say anything, and the real weather is a choice
  heard.clear(); settle(1.5); must(not heard, "the waving flags are silent: " + str(heard[:2]))
  for _ in range(14):
    q = press("Tab", 0.05)
    if q and q[0] == "combo box": break
  x("key", "space"); settle(0.5); x("key", "Down"); settle(0.3); x("key", "Return"); settle(0.6); tree = walk(frame(), []); must(any("real weather in your town" in t[1] for t in tree if t[0] == "combo box"), "the real weather is chosen"); must(any(t[1] == "Town, and state or country" for t in tree), "the town has a name"); look("The season and the weather"); back("band room")
if PART == "1":
  log = open(T + "/log").read(); must("JS ERROR" not in log and "CRITICAL" not in log, "errors in the log: " + log[-600:]); app.terminate(); launcher.terminate()
  print("ACCESSIBILITY %s: %d checks, %d faults" % ("OK" if not bad else "NOT OK", n, len(bad))); sys.exit(1 if bad else 0)
press("7", 0.4); press("1", 0.5); look("Math"); h = press("n", 0.8); print("  a question:", h); must(h and h[1].startswith("1. "), "the first answer is heard"); look("Math class"); back("School"); back("band room")
press("8", 0.4); h = press("c", 0.6); print("  the cafeteria:", h); look(frame().get_name()); h = press("e", 0.8); print("  after eating:", h); look("Food"); back("band room")
press("n", 0.6); look("Before"); h = press("2", 0.6); print("  after eating:", h); must(h and h[1], "a place after a minute was used"); press("x", 0.5); look("You cannot come"); press("Escape", 0.4); back("band room")
press("n", 0.6); press("g", 0.8); h = press("n", 0.8)
if "The weather" in frame().get_name(): print("  the weather:", h); must(h and h[1].startswith("1. "), "the first answer about the weather is heard"); look("The weather"); press("1", 0.8); h = press("n", 0.8)
print("  the wardrobe:", h); must(h and h[1].startswith("1. "), "the first piece is heard"); look("The wardrobe"); h = press("1", 0.6); must(h and h[1].startswith("1. "), "the next piece is heard"); look("The wardrobe"); press("Escape", 0.5); back("band room")
press("3", 0.4); h = press("g", 0.8); print("  flag work:", h); must(h and "Toss" in h[1], "the first flag button is heard"); look("Flag work"); back("practice room"); h = press("4", 0.8); print("  drill:", h); must(h and "Forward" in h[1], "the first direction button is heard"); look("Drill"); back("practice room")
press("1", 0.6); settle(0.5); n0 = frame().get_name(); press("Return", 0.4); must(n0 == frame().get_name() or "first commands" in frame().get_name(), "Enter answers in an exercise"); back("practice room"); back("band room")
print("  focus messages for one Tab:", sorted(set(twice))); log = open(T + "/log").read(); must("JS ERROR" not in log and "CRITICAL" not in log, "errors in the log: " + log[-600:])
app.terminate(); launcher.terminate()
print("ACCESSIBILITY %s: %d checks, %d faults" % ("OK" if not bad else "NOT OK", n, len(bad))); sys.exit(1 if bad else 0)
