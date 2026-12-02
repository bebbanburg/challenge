// Pointer and key evidence for the server to judge the Continue press by.

/*! Pointer and key trace ported from Cap, https://github.com/tiagozip/cap, Apache License 2.0 */
import type { Activation, Behavior } from "./types";

var tsGet: ((this: Event) => number) | undefined;
try { tsGet = (Object.getOwnPropertyDescriptor(Event.prototype, "timeStamp") || {}).get as any; } catch (e) {}

var origin = 0, started = false;
var moves: number[][] = [], keys: number[][] = [], open: { [k: string]: number[] } = {}, recent: number[] = [];
var n = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
var lastKey = -Infinity, shift = false, lastInput = -Infinity, lastScroll = -Infinity, us = -1, sx = 0, sy = 0;
var act: Activation | null = null, press: Activation | null = null, vis = -1, actLast = -1;
var PT: { [k: string]: number } = { mouse: 0, pen: 1, touch: 2 };

function rel(t: number) { return Math.max(0, Math.round((t - origin) * 10) / 10); }
function r1(x: number) { return Math.round(x * 10) / 10; }
function r2(x: number) { return Math.round(x * 100) / 100; }
function ptype(e: PointerEvent) { return Object.prototype.hasOwnProperty.call(PT, e.pointerType) ? PT[e.pointerType] : 0; }
function hidden() { return document.visibilityState === "hidden" ? 1 : 0; }
function touched(t: number) { recent.push(rel(t)); if (recent.length > 16) recent.shift(); }

// The last input more than 100 ms before the press, -1 none; read at the
// press, before later input pushes it out of recent.
function activate(a: Activation) {
  act = a; actLast = -1;
  for (var i = 0; i < recent.length; i++) if (recent[i] < a.t_ - 100 && recent[i] > actLast) actLast = recent[i];
}

// A scroll with no input in the second before it was made by script.
function judgeScroll(t: number) { if (!(t - lastInput < 1000 || t - origin < 1000)) { n[7]++; us = rel(t); } }
function scrolled(t: number) {
  var x = window.scrollX, y = window.scrollY;
  if (x === sx && y === sy) return;
  sx = x; sy = y;
  if (t - lastScroll > 150) judgeScroll(t);
  lastScroll = t;
}

// The native timeStamp getter throws on objects that only look like events.
function on(target: EventTarget, type: string, f: (e: any) => void) {
  target.addEventListener(type, function (e) {
    try { if (tsGet) tsGet.call(e); } catch (x) { return; }
    f(e);
  }, { capture: true, passive: true });
}

export function begin(): void {
  if (started) return;
  started = true;
  origin = performance.now();
  sx = window.scrollX; sy = window.scrollY;
  on(window, "pointermove", function (e: PointerEvent) {
    if (!e.isTrusted) return;
    if (e.pointerType === "touch" || e.pointerType === "pen") lastInput = e.timeStamp;
    scrolled(e.timeStamp);
    n[4]++;
    touched(e.timeStamp);
    var c = 1;
    try { c = e.getCoalescedEvents ? e.getCoalescedEvents().length : 1; } catch (x) {}
    moves.push([rel(e.timeStamp), r2(e.clientX), r2(e.clientY), Math.min(c, 1000), ptype(e)]);
    if (moves.length > 320) moves.shift();
  });
  on(window, "pointerdown", function (e: PointerEvent) {
    if (!e.isTrusted) return;
    n[6]++; scrolled(e.timeStamp); lastInput = e.timeStamp; touched(e.timeStamp);
  });
  on(window, "click", function (e: MouseEvent) { if (!e.isTrusted) n[0]++; });
  on(window, "keydown", function (e: KeyboardEvent) {
    if (!e.isTrusted) { n[1]++; return; }
    touched(e.timeStamp); lastInput = e.timeStamp; scrolled(e.timeStamp); lastKey = e.timeStamp;
    if (e.key === "Shift") shift = true;
    if (e.repeat || e.isComposing) return;
    if (e.shiftKey && !shift && e.key && e.key.length === 1 && e.key !== e.key.toLowerCase()) n[10]++;
    n[5]++;
    var k = [rel(e.timeStamp), -1];
    keys.push(k);
    if (keys.length > 64) keys.shift();
    open[e.code || e.key] = k;
  });
  on(window, "keyup", function (e: KeyboardEvent) {
    if (!e.isTrusted) return;
    if (e.key === "Shift") shift = false;
    var id = e.code || e.key, k = open[id];
    if (!k) return;
    delete open[id];
    k[1] = Math.min(60000, r1(rel(e.timeStamp) - k[0]));
  });
  on(window, "wheel", function (e: WheelEvent) {
    if (!e.isTrusted) return;
    n[2]++; lastInput = e.timeStamp; scrolled(e.timeStamp); touched(e.timeStamp);
  });
  on(window, "scroll", function (e: Event) {
    var t = e.timeStamp, moved = window.scrollX !== sx || window.scrollY !== sy;
    sx = window.scrollX; sy = window.scrollY;
    if (moved && t - lastScroll > 150) judgeScroll(t);
    lastScroll = t;
  });
  on(window, "paste", function () { n[3]++; });
  on(window, "input", function (e: InputEvent) {
    if (!e.isTrusted) { n[9]++; return; }
    if (e.inputType === "insertText" && !e.isComposing && e.timeStamp - lastKey > 50) n[8]++;
  });
}

// watch records the press on btn and when it first became visible.
export function watch(btn: HTMLElement): void {
  try {
    var io = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) {
        if (es[i].isIntersecting && vis < 0) { vis = rel(es[i].time); io.disconnect(); }
      }
    });
    io.observe(btn);
  } catch (e) { vis = rel(performance.now()); }
  function pressAt(e: PointerEvent): Activation {
    var r = btn.getBoundingClientRect();
    return {
      k_: 0, tr_: e.isTrusted ? 1 : 0, hid_: hidden(), pt_: ptype(e), t_: rel(e.timeStamp), u_: -1,
      x_: r1(e.clientX), y_: r1(e.clientY),
      cx_: r1(e.clientX - (r.left + r.width / 2)), cy_: r1(e.clientY - (r.top + r.height / 2)),
      w_: r1(r.width), h_: r1(r.height),
      sox_: r1(e.screenX - e.clientX), soy_: r1(e.screenY - e.clientY),
      cw_: r1(Math.min(10000, e.width || 0)), ch_: r1(Math.min(10000, e.height || 0)),
      pr_: Math.max(0, Math.min(1, e.pressure || 0)),
    };
  }
  on(btn, "pointerdown", function (e: PointerEvent) { if (e.button === 0) press = pressAt(e); });
  on(btn, "pointerup", function (e: PointerEvent) {
    if (press && press.u_ < 0) press.u_ = rel(e.timeStamp);
    if (press && !e.isTrusted) press.tr_ = 0;
  });
  on(btn, "click", function (e: MouseEvent) {
    var t = rel(e.timeStamp);
    if (press && t - press.t_ < 5000) {
      if (!e.isTrusted) press.tr_ = 0;
      activate(press);
    } else if (!(act && act.k_ === 1 && t - act.t_ < 1000)) {
      activate({ k_: 2, tr_: e.isTrusted ? 1 : 0, hid_: hidden(), t_: t, u_: -1 });
    }
    press = null;
  });
  on(btn, "keydown", function (e: KeyboardEvent) {
    if (e.target !== btn || e.repeat || (e.key !== "Enter" && e.key !== " ")) return;
    var a: Activation = { k_: 1, tr_: e.isTrusted ? 1 : 0, hid_: hidden(), t_: rel(e.timeStamp), u_: -1 };
    activate(a);
    var code = e.code || e.key;
    var up = function (v: KeyboardEvent) {
      if ((v.code || v.key) !== code) return;
      a.u_ = rel(v.timeStamp);
      window.removeEventListener("keyup", up, true);
    };
    window.addEventListener("keyup", up, true);
  });
}

// Smallest of three distinct performance.now() steps: browsers coarsen the
// clock, so a 0.005 ms step means an isolated page or no browser at all.
function resolution(): number {
  var best = Infinity, deadline = Date.now() + 5;
  for (var j = 0; j < 3 && Date.now() < deadline; j++) {
    var p = performance.now(), q = p;
    while (q === p && Date.now() < deadline) q = performance.now();
    if (q > p) best = Math.min(best, q - p);
  }
  return isFinite(best) ? Math.min(1000, r1(best * 1000) / 1000) : 1000;
}

export function trace(): Behavior {
  var a = act;
  var fs = 0;
  try { fs = document.fullscreenElement ? 1 : 0; } catch (e) {}
  var fine = 0;
  try { fine = matchMedia("(pointer: fine)").matches ? 1 : 0; } catch (e) {}
  return {
    v_: 1, res_: resolution(), now_: rel(performance.now()), vis_: vis >= 0 ? vis : -1, last_: a ? actLast : -1, us_: us,
    env_: [window.innerWidth, window.innerHeight, r1(window.devicePixelRatio || 1), fine, fs,
           window.outerHeight - window.innerHeight, window.screenX || 0, window.screenY || 0],
    n_: n.slice(), m_: moves.slice(), k_: keys.slice(), a_: a,
  };
}
