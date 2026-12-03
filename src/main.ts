import { bindOf, collect } from "./signals";
import { seededRender, solve } from "./worker";
import type { Puzzle } from "./worker";
import { begin, trace, watch } from "./behavior";
import { autoErr, sawInput } from "./probes/automation";
import { settle, watchMarks } from "./probes/extra";
import type { Submission } from "./types";

// The per-token probe program, from the page or the Continue reply.
declare const __abp: unknown;
declare const __abc: unknown;

begin();
watchMarks();
var T0 = performance.now();

const VERIFY = "/.bebbanburg/verify";
const ERROR = "/.bebbanburg/e";
const RELOADS = "ab-reloads";
const PASSES = "ab-passes";

var L: { [k: string]: string } | null = null;
// The server's wording in the visitor's language (the ab-l meta), else English.
function tr(k: string, en: string): string {
  if (!L) {
    try { var m = document.querySelector('meta[name="ab-l"]') as HTMLMetaElement | null; L = m ? JSON.parse(m.content) : {}; } catch (e) { L = {}; }
  }
  return (L && L[k]) || en;
}

const FAILED = tr("failed", "We couldn't verify your browser. If this keeps happening, try another browser or disable automation extensions.");
const SLOW = tr("slow", "Still checking. Slower devices can take up to a minute.");
const OFFLINE = tr("offline", "Couldn't reach the server. Check your connection, then reload the page.");
const STUCK = tr("stuck", "This is taking too long. Please reload the page.");
const BUSY = tr("busy", "The site is very busy right now. Please try again in a minute.");
const LOOP = tr("loop", "The check keeps starting over. Please try another browser, or send the reference below to the site owner.");
const COOKIES = tr("cookies", "Your browser is blocking cookies, so the check can't remember that you passed. Allow cookies for this site, then reload the page.");

function meta(name: string): string {
  return (document.querySelector('meta[name="' + name + '"]') as HTMLMetaElement).content;
}

var token = meta("ab-token");
var diff = parseInt(meta("ab-diff"), 10) || 0;
var box = document.getElementById("box")!;
var msg = document.getElementById("msg")!;
var alertBox = document.getElementById("alert");
var slowT: ReturnType<typeof setTimeout> | undefined, deadT: ReturnType<typeof setTimeout> | undefined, dead = false;

function stopTimers() { clearTimeout(slowT); clearTimeout(deadT); }

// A failure is announced once, assertively, by the alert region that was in
// the page from the start; the status region goes quiet so it is not read twice.
// A reference that arrives later goes in quietly, so the failure is spoken once.
function fail(t: string, ref?: string, late?: boolean) {
  stopTimers();
  box.className = "box err";
  var text = t + (ref ? "\n" + tr("ref", "Reference:") + " " + ref : "");
  if (alertBox) msg.setAttribute("aria-live", "off");
  msg.textContent = text;
  if (alertBox && !late) alertBox.textContent = text;
}

// Failures that never reach the verify endpoint would leave no trace on the
// server; this records them and gives the visitor a reference.
function report(stage: string, t: string) {
  fail(t);
  try {
    fetch(ERROR, { method: "POST", credentials: "same-origin", body: stage })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (ref) { if (ref) fail(t, ref, true); }, function () {});
  } catch (e) {}
}

// Expiry and a changed connection ask for a reload; a connection that keeps
// changing (a phone switching networks) must not reload forever.
function reload() {
  try {
    var v = JSON.parse(sessionStorage.getItem(RELOADS) || "null"), n = v && Date.now() - v.t < 300000 ? v.n : 0;
    if (n >= 2) { sessionStorage.removeItem(RELOADS); report("reload-loop", LOOP); return; }
    sessionStorage.setItem(RELOADS, JSON.stringify({ n: n + 1, t: Date.now() }));
  } catch (e) {}
  location.reload();
}

// A pass that comes straight back to the check means the clearance cookie
// was dropped (blocked cookies, a proxy stripping Set-Cookie): stop instead
// of solving forever.
function done(ret?: string) {
  stopTimers();
  try {
    sessionStorage.removeItem(RELOADS);
    var v = JSON.parse(sessionStorage.getItem(PASSES) || "null"), n = v && Date.now() - v.t < 300000 ? v.n : 0;
    if (n >= 2) { sessionStorage.removeItem(PASSES); report("pass-loop", COOKIES); return; }
    sessionStorage.setItem(PASSES, JSON.stringify({ n: n + 1, t: v && n ? v.t : Date.now() }));
  } catch (e) {}
  location.replace(ret || "/");
}

function watchdog() {
  stopTimers();
  dead = false;
  slowT = setTimeout(function () { msg.textContent = SLOW; }, 8000);
  deadT = setTimeout(function () { dead = true; report("timeout", STUCK); }, 90000);
}

function claims(tok: string): { n?: string; d?: number; x?: number; m?: number; p?: string } {
  try {
    var p = tok.slice(0, tok.lastIndexOf(".")).replace(/-/g, "+").replace(/_/g, "/");
    while (p.length % 4) p += "=";
    return JSON.parse(atob(p)) || {};
  } catch (e) { return {}; }
}

interface Reply { ok?: boolean; return?: string; button?: string; probe?: string; retry?: boolean; busy?: boolean; ref?: string; nc?: boolean }
interface Answer { status: number; j: Reply | null }

var NET = {};

function wait(ms: number): Promise<void> { return new Promise(function (r) { setTimeout(r, ms); }); }

// 503 means the server is shedding load; the solution stays valid, so send it again.
function post(body: string, tries: number): Promise<Answer> {
  return fetch(VERIFY, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: body,
  }).then(function (resp) {
    if (resp.status === 503 && tries < 3) return wait(5000 * (tries + 1)).then(function () { return post(body, tries + 1); });
    return resp.json().then(function (j: Reply) { return { status: resp.status, j: j }; }, function () { return { status: resp.status, j: null }; });
  }, function () { throw NET; });
}

function puzzle(tok: string): Puzzle | null {
  var c = claims(tok);
  return c.p && c.x && c.m ? { x: c.x, m: c.m, p: c.p } : null;
}

// The PBKDF2 search reports how far it got, so the bar can show real progress.
var bar = document.querySelector(".bar i") as HTMLElement | null;
var still = (function () { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } })();
function progress(f: number) {
  if (!bar) return;
  bar.style.animation = "none";
  bar.style.transform = "none";
  bar.style.transition = still ? "none" : "width .2s";
  bar.style.width = Math.min(95, Math.round(10 + f * 85)) + "%";
}

function r1(x: number) { return Math.round(x * 10) / 10; }

function verify(tok: string, nonce: string): Promise<Answer> {
  var t0 = performance.now(), collected = 0, solved = 0;
  return Promise.all([
    collect().then(function (s) { collected = performance.now() - t0; return s; }),
    solve(nonce, diff, puzzle(tok), progress).then(function (p) { solved = performance.now() - t0; return p; }),
  ]).then(function (r) {
    var s = r[0], pow = r[1];
    s.w_ = pow.w;
    s.aerr_ = autoErr();
    s.inp_ = sawInput();
    var ua = navigator.userActivation as UserActivation | undefined;
    s.act_ = !!(ua && ua.hasBeenActive);
    s.bh_ = trace();
    settle(s.x_);
    s.rs_ = seededRender(nonce);
    try { s.css_ = typeof __abc === "function" ? String((__abc as () => unknown)()) : ""; } catch (e) { s.css_ = ""; }
    // The probe runs on the signals being sent, so its answer covers them.
    var tp = performance.now(), probe = "";
    try { probe = typeof __abp === "function" ? String((__abp as (x: string) => unknown)(bindOf(s))) : ""; } catch (e) {}
    s.tm_ = [r1(collected), r1(solved), r1(performance.now() - tp), r1(performance.now() - T0)];
    var body: Submission = { t_: tok, c_: pow.counter, k_: pow.key || "", s_: s, p_: probe };
    return post(JSON.stringify(body), 0);
  });
}

function handle(a: Answer) {
  var j = a.j;
  if (j && j.ok) { done(j.return); return; }
  if (dead) return;
  if (j && j.nc) { fail(COOKIES, j.ref); return; }
  if (j && j.button) { offerContinue(j.button, j.probe || ""); return; }
  if (j && j.retry) { reload(); return; }
  if (!j) { report("reply", FAILED); return; }
  if (j.busy) { fail(BUSY); return; }
  fail(FAILED, j.ref);
}

function run(tok: string, nonce: string) {
  watchdog();
  verify(tok, nonce).then(handle, function (e) {
    if (dead) return;
    if (e === NET) report("network", OFFLINE);
    else report("script", FAILED);
  });
}

function offerContinue(tok2: string, probe: string) {
  stopTimers();
  if (probe) {
    try {
      var sc = document.createElement("script");
      sc.text = probe;
      (document.head || document.documentElement).appendChild(sc);
    } catch (e) {}
  }
  box.className = "box err";
  msg.textContent = tr("more", "One more step: please confirm you're a person.");
  var b = document.createElement("button");
  b.type = "button";
  b.textContent = tr("cont", "Continue");
  b.style.cssText = "margin-top:12px;padding:8px 20px;font:inherit;border-radius:6px;border:1px solid var(--muted);background:var(--accent);color:var(--bg);cursor:pointer";
  box.appendChild(b);
  watch(b);
  b.focus();
  b.addEventListener("click", function () {
    b.remove();
    box.className = "box";
    msg.textContent = "";
    var c = claims(tok2);
    diff = c.d || diff;
    run(tok2, c.n || "");
  });
}

function start() {
  var nonce = claims(token).n || "";
  if (!nonce) { report("script", tr("broken", "Something went wrong. Please reload.")); return; }
  run(token, nonce);
}

start();
