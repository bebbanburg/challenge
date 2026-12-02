import { collect } from "./signals";
import { solve } from "./worker";
import { autoErr, sawInput } from "./probes/automation";
import type { Nav, Submission } from "./types";

declare const __abp: unknown;

const VERIFY = "/.bebbanburg/verify";
const FAILED = "We couldn't verify your browser. If this keeps happening, try another browser or disable automation extensions.";

function meta(name: string): string {
  return (document.querySelector('meta[name="' + name + '"]') as HTMLMetaElement).content;
}

var token = meta("ab-token");
var diff = parseInt(meta("ab-diff"), 10) || 0;
var msg = document.getElementById("msg")!;

function fail(t: string, ref?: string) {
  document.getElementById("box")!.className = "box err";
  msg.textContent = t + (ref ? "\nReference: " + ref : "");
}

function claims(tok: string): { n?: string; d?: number } {
  try {
    var p = tok.slice(0, tok.lastIndexOf(".")).replace(/-/g, "+").replace(/_/g, "/");
    while (p.length % 4) p += "=";
    return JSON.parse(atob(p)) || {};
  } catch (e) { return {}; }
}

interface Reply { ok?: boolean; return?: string; button?: string; retry?: boolean; ref?: string }

function verify(tok: string, nonce: string, probe: string): Promise<{ status: number; j: Reply | null }> {
  return Promise.all([collect(), solve(nonce, diff)]).then(function (r) {
    var s = r[0], pow = r[1];
    s.w_ = pow.w;
    s.aerr_ = autoErr();
    s.inp_ = sawInput();
    var ua = navigator.userActivation as UserActivation | undefined;
    s.act_ = !!(ua && ua.hasBeenActive);
    var body: Submission = { t_: tok, c_: pow.counter, s_: s, p_: probe };
    return fetch(VERIFY, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }).then(function (resp) {
    return resp.json().then(function (j: Reply) { return { status: resp.status, j: j }; });
  });
}

function offerContinue(tok2: string) {
  var box = document.getElementById("box")!;
  box.className = "box err";
  msg.textContent = "One more step: please confirm you're a person.";
  var b = document.createElement("button");
  b.type = "button";
  b.textContent = "Continue";
  b.style.cssText = "margin-top:12px;padding:8px 20px;font:inherit;border-radius:6px;border:1px solid var(--muted);background:var(--accent);color:#fff;cursor:pointer";
  box.appendChild(b);
  b.focus();
  b.addEventListener("click", function () {
    b.disabled = true;
    var c = claims(tok2);
    diff = c.d || diff;
    verify(tok2, c.n || "", "").then(function (r) {
      if (r.j && r.j.ok) { location.replace(r.j.return || "/"); return; }
      fail(FAILED, r.j ? r.j.ref : undefined);
    }).catch(function () { fail("Verification failed to run. Please reload the page."); });
  });
}

function start() {
  var nonce = claims(token).n || "";
  if (!nonce) { fail("Something went wrong. Please reload."); return; }

  var probe = "";
  try { probe = typeof __abp === "function" ? String(__abp()) : ""; } catch (e) {}

  verify(token, nonce, probe).then(function (r) {
    if (r.j && r.j.ok) { location.replace(r.j.return || "/"); return; }
    if (r.j && r.j.button) { offerContinue(r.j.button); return; }
    if (r.status === 403 && r.j && r.j.retry) { location.reload(); return; }
    fail(FAILED, r.j ? r.j.ref : undefined);
  }).catch(function () {
    fail("Verification failed to run. Please reload the page.");
  });
}

start();
