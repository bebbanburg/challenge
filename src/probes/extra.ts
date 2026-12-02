// The server judges every value; nothing is decided here.

/*! Consistency checks ported from Cap, https://github.com/tiagozip/cap, Apache License 2.0 */
import type { Extra } from "../types";
import { timeout } from "./device";

function native(f: unknown): boolean {
  try { return /\{\s*\[native code\]\s*\}/.test(Function.prototype.toString.call(f)); } catch (e) { return true; }
}

function attempt<T>(f: () => T, fallback: T): T { try { return f(); } catch (e) { return fallback; } }

// DevTools' Emulation.setTimezoneOverride moves Date but not a parsed
// document's lastModified, which keeps the operating system's zone.
function tzDrift(): number | null {
  var m = /(\d+)\/(\d+)\/(\d+) (\d+):(\d+):(\d+)/.exec(new DOMParser().parseFromString("", "text/html").lastModified);
  if (!m) return null;
  var n = new Date();
  return Math.round((Date.UTC(+m[3], +m[1] - 1, +m[2], +m[4], +m[5], +m[6]) -
    Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours(), n.getMinutes(), n.getSeconds())) / 6e4);
}

// Windows' C library clamps an oversized width to INT32_MAX; glibc and
// macOS wrap it, and round a long decimal differently.
function libc(): Promise<[number | null, boolean | null] | null> {
  return new Promise(function (resolve) {
    var track: MediaStreamTrack | undefined, t: ReturnType<typeof setTimeout>;
    function done(v: [number | null, boolean | null] | null) {
      clearTimeout(t);
      try { if (track) track.stop(); } catch (x) {}
      resolve(v);
    }
    t = setTimeout(function () { done(null); }, 800);
    try {
      var c = document.createElement("canvas") as any;
      if (!c.captureStream) { done(null); return; }
      track = c.captureStream().getVideoTracks()[0];
      var h = "1.00000000000000011102230246251565404236316680908203125";
      var f = h + Array(850 - h.length).join("0") + "1";
      track!.applyConstraints({ mandatory: { maxWidth: "99999999999" } } as any).then(function () {
        var w = track!.getConstraints().width as any;
        return track!.applyConstraints({ mandatory: { maxAspectRatio: f } } as any).then(function () {
          var a = track!.getConstraints().aspectRatio as any;
          done([w && typeof w.max === "number" ? w.max : null, a && typeof a.max === "number" ? a.max > 1 : null]);
        });
      }).catch(function () { done(null); });
    } catch (e) { done(null); }
  });
}

// A word move from the start of "abc def": Windows stops after the space (4),
// other systems at the end of the word (3).
function wordStep(): number | null {
  var s = getSelection() as any;
  if (!s || !s.modify) return null;
  var keep: Range[] = [];
  for (var i = 0; i < s.rangeCount; i++) keep.push(s.getRangeAt(i));
  var p = document.createElement("span");
  p.style.cssText = "position:absolute;left:-9999px;top:-9999px;white-space:pre";
  p.textContent = "abc def";
  document.body.appendChild(p);
  var o: number | null = null;
  try {
    s.collapse(p.firstChild, 0);
    s.modify("move", "forward", "word");
    o = s.focusNode === p.firstChild ? s.focusOffset : null;
  } finally {
    p.remove();
    s.removeAllRanges();
    for (var j = 0; j < keep.length; j++) s.addRange(keep[j]);
  }
  return o;
}

function activeText(): [string, boolean] {
  var d = document.createElement("div");
  d.style.setProperty("color-scheme", "light", "important");
  d.style.setProperty("color", "ActiveText", "important");
  document.body.appendChild(d);
  var c = getComputedStyle(d).color;
  d.remove();
  return [c, matchMedia("(forced-colors: active)").matches];
}

// Own properties of a fresh frame's window after Chromium's last built-in
// global: what an init script adds to every frame.
function injectedGlobals(): string[] | null {
  var f = document.createElement("iframe");
  f.style.display = "none";
  document.body.appendChild(f);
  try {
    var w = f.contentWindow as any, k = Object.getOwnPropertyNames(w), i = k.lastIndexOf("webkitResolveLocalFileSystemURL"), o: string[] = [];
    if (i < 0) return null;
    for (var j = i + 1; j < k.length && o.length < 12; j++) {
      var n = k[j], v: unknown = null;
      if (n === "chrome") continue;
      try { v = w[n]; } catch (e) {}
      if (typeof v === "function" && native(v)) continue;
      o.push(n.slice(0, 40));
    }
    return o;
  } finally { f.remove(); }
}

// Redefined descriptors, and two values only DevTools or a forged event loop give.
function descriptors(): { dg: string[]; sd: string[] } {
  var dg: string[] = [], sd: string[] = [], gd = Object.getOwnPropertyDescriptor, gn = Object.getOwnPropertyNames;
  try { if (gn(screen).length) sd.push("screen"); } catch (e) {}
  try { if (gn(navigator).length) sd.push("navigator"); } catch (e) {}
  try { if (gd(document, "createElement")) sd.push("createElement"); } catch (e) {}
  try { var l = gd(Navigator.prototype, "languages"); if (l && (!l.get || "value" in l || l.set)) sd.push("languages"); } catch (e) {}
  try { if (new Event("x").isTrusted !== false) dg.push("isTrusted"); } catch (e) {}
  try { if (typeof (window as any).objectToInspect !== "undefined") dg.push("objectToInspect"); } catch (e) {}
  try {
    var fr = document.createElement("iframe");
    fr.style.display = "none";
    document.body.appendChild(fr);
    try {
      var w = fr.contentWindow as any, ts = w.Function.prototype.toString, g = gd(w.Navigator.prototype, "hardwareConcurrency")!.get, bad = false;
      delete w.Function; delete w.Object;
      try { ts.call(g); } catch (e) { bad = true; }
      if (bad) sd.push("toStringProxy");
    } finally { fr.remove(); }
  } catch (e) {}
  return { dg: dg, sd: sd };
}

// A navigation answered by Fetch.fulfillRequest (patchright) has a body but
// no protocol, delivery type or worker.
function intercepted(): boolean {
  var en = performance.getEntriesByType("navigation")[0] as any;
  return !!en && en.nextHopProtocol === "" && en.transferSize > 0 && (en.deliveryType || "") === "" && en.workerStart === 0;
}

// Playwright's Firefox registers the juggler chrome package.
function juggler(): boolean | null {
  if (typeof (window as any).mozInnerScreenX !== "number") return null;
  try {
    var w = new Worker("chrome://juggler/content");
    try { w.terminate(); } catch (e) {}
    return true;
  } catch (e) { return false; }
}

// Chrome lists the OS voices first and adds its Google voices in a later
// voiceschanged, sooner or later depending on load, so the list is read when
// sending, with how long it has gone unchanged: [voices, Google voices, ms].
var vcNow: [number, number] | null = null, vcSince = 0, vcOn = false;
function voices(): void {
  if (vcOn) return;
  vcOn = true;
  try {
    var s = speechSynthesis;
    var f = function () {
      var v = s.getVoices();
      if (!v.length) return;
      var g = 0;
      for (var i = 0; i < v.length; i++) if (/^Google /.test(v[i].name)) g++;
      if (!vcNow || vcNow[0] !== v.length || vcNow[1] !== g) { vcNow = [v.length, g]; vcSince = performance.now(); }
    };
    f();
    s.addEventListener("voiceschanged", f);
  } catch (e) {}
}
function voiceList(): [number, number, number] | null {
  return vcNow ? [vcNow[0], vcNow[1], Math.round(performance.now() - vcSince)] : null;
}

// Which shading language a trivial vertex shader compiles to, next to the
// renderer string: a Metal claim must compile to Metal and only then.
function shader(): { r_: string | null; t_: string | null } | null {
  var c = document.createElement("canvas").getContext("webgl");
  if (!c) return null;
  var o: { r_: string | null; t_: string | null } = { r_: null, t_: null };
  try {
    var x = c.getExtension("WEBGL_debug_renderer_info");
    o.r_ = x ? String(c.getParameter(x.UNMASKED_RENDERER_WEBGL)).slice(0, 120) : null;
    var ds = c.getExtension("WEBGL_debug_shaders");
    if (ds) {
      var s = c.createShader(c.VERTEX_SHADER)!;
      c.shaderSource(s, "attribute vec4 p;void main(){gl_Position=p;}");
      c.compileShader(s);
      var t = ds.getTranslatedShaderSource(s) || "";
      o.t_ = /metal_stdlib/.test(t) ? "metal" : /\bfloat4\b|SV_Position/.test(t) ? "hlsl" : /#version|gl_Position/.test(t) ? "glsl" : t ? "other" : "";
    }
  } finally {
    var lc = c.getExtension("WEBGL_lose_context");
    if (lc) lc.loseContext();
  }
  return o;
}

// A DevTools client formats logged errors, reading their name repeatedly.
function cdpName(): boolean {
  var k = 0, m = "This message is part of a browser check and is safe to ignore.";
  var X = class extends Error { get name() { k++; return "Error"; } };
  for (var j = 0; j < 3; j++) console.debug(new X(m));
  return k > 6 && (typeof (window as any).chrome !== "undefined" || !!(navigator as any).userAgentData);
}

function stubRuntime(): boolean {
  var w = window as any, r = w.chrome && w.chrome.runtime, m = r && r.sendMessage;
  return typeof m === "function" && Object.prototype.hasOwnProperty.call(m, "prototype");
}

var STACKS = ["sans-serif", "serif", "monospace", "Arial", "'Times New Roman'", "'Courier New'", "'Segoe UI'", "'SF Pro Text'",
  "'Helvetica Neue'", "'Ubuntu'", "'DejaVu Sans'", "'Roboto'", "Tahoma", "Calibri", "'Cantarell'", "'Liberation Sans'", "'Noto Sans'"];

// Text widths at 72px. Real engines lay glyphs out in fractions of a pixel;
// engines that quantise them (Camoufox) give whole numbers.
function fontWidths(): { fw: number[]; fm: number } {
  var sp = document.createElement("span");
  sp.style.cssText = "position:absolute;left:-9999px;top:-9999px;font-size:72px;white-space:nowrap";
  sp.textContent = "mmmmmmmmmmlli WwWwGg @#Xj";
  document.body.appendChild(sp);
  var out: number[] = [];
  for (var i = 0; i < STACKS.length; i++) {
    sp.style.fontFamily = STACKS[i];
    out.push(Math.round(sp.getBoundingClientRect().width * 100) / 100);
  }
  sp.style.fontFamily = "'zxqv missing font'";
  var fm = Math.round(sp.getBoundingClientRect().width * 100) / 100;
  document.body.removeChild(sp);
  return { fw: out, fm: fm };
}

// Marks browser agents leave in the page: [code, selector, globals].
var MARKS: [string, string | null, string[] | null][] = [
  ["cic_active", "#claude-agent-glow-border,#claude-agent-stop-container,#claude-phantom-cursor,#claude-cursor-layer", null],
  ["cic_shared", "#claude-static-indicator-container", null],
  ["browser_use", "#browser-use-debug-highlights,[data-browser-use-highlight],[data-browser-use-interaction-highlight],[data-browser-use-coordinate-highlight],#playwright-highlight-container,[browser-user-highlight-id],#browser-use-demo-panel", ["__browserUseDemoPanelLoaded"]],
  ["cic_legacy", "#claude-agent-animation-styles", null],
  ["codex", "#codex-agent-overlay-root,#codex-browser-sidebar-comments-root", null],
  ["browserflow", "#browserflow-container,.browserflow-container", null],
  ["thunderbit", "#thunderbit-crx-scout-overlay,#thunderbit-crx-side-bar", null],
  ["fellou", "#eko-highlight-container", ["__FELLOU_TAB_ID__", "FELLOU_PARTITION", "FELLOU_WEBVIEW_PRELOAD_PATH"]],
  ["stagehand", "#__v3_cursor_overlay__,[data-stagehand-mask]", ["__stagehandV3__", "__stagehandV3Injected"]],
  ["twocaptcha", "head > captcha-widgets", ["registerCaptchaWidget", "isCaptchaWidgetRegistered"]],
  ["comet", "#pplx-agent-overlay-stop-button", null],
  ["genspark", "#genspark-float-bar,#gs-overlay-cursor-style", ["navigator.genspark"]],
  ["sigma", null, ["__SIGMA__"]],
  ["manus", "#manus-action-mask-host", ["__manusOriginalPostMessage"]],
  ["antigravity", "html[data-jetski-tab-id]", null],
  ["cursor", null, ["__cursorDialogConfig"]],
  ["rtrvr", "[rtrvr-mw-host-id],html[rtrvr-mw-busy]", null],
  ["rtrvr_installed", "html[rtrvr-mw-ready]", ["__RTRVR_MAIN_WORLD_INITIALIZED__"]],
  ["harpa_installed", "html > __hrp__", ["__hrp_globals"]],
  ["monica", "#monica-action-mask-host", null],
  ["monica_installed", "#monica-content-root", null],
  ["sider", "#sider-agent-glow-border", null],
  ["sider_installed", "chatgpt-sidebar", null],
  ["maxai_installed", "#USE_CHAT_GPT_AI_ROOT,max-ai-minimum-app", ["__MAXAI__EXTENSION__VERSION__"]],
  ["nova_act", "[nova-act-id]", null],
  ["agentql", "[tf623_id]", null],
  ["hyperagent", null, ["__hyperagent_getScrollableElementXpaths", "__hyperagent_collectBoundingBoxes"]],
  ["agent_browser", "[data-agent-browser-located],#__agent_browser_annotations__,agent-browser-recording-cursor,[data-__ab-ci]", null],
  ["do_browser", "#redo-active-glow,#redo-active-glow-style", ["__redoGlowState"]],
  ["nanobrowser", "[data-nanobrowser-border]", null],
  ["dassi", "#dassi-neon-overlay-root", null],
  ["kimi", "#kimi-webbridge-agent-visuals,link[data-wb-cursor]", ["__kimiWebBridgeVisuals"]],
  ["magnitude", "style[data-cursor-effects],style[data-type-effects]", ["__mouseEffectsInitialized", "__typeEffectsInitialized"]],
  ["lavague", ".lavague-highlight", null],
  ["kernel", null, ["__kernelEventInjected"]],
  ["skyvern", "[data-skyvern-otp-box],#boundingBoxContainer", ["GlobalSkyvernFrameIndex", "globalDomDepthMap", "globalParsedElementCounter"]],
];
var MARK_ATTRS: { [k: string]: string } = {
  "data-__ab-ci": "agent_browser", "nova-act-id": "nova_act", "tf623_id": "agentql", "rtrvr-mw-host-id": "rtrvr",
  "rtrvr-mw-busy": "rtrvr", "data-nanobrowser-border": "nanobrowser", "data-jetski-tab-id": "antigravity",
};

var seen: string[] = [];
function mark(c: string) { if (seen.indexOf(c) < 0) seen.push(c); }

function scan(root: Element | Document) {
  for (var i = 0; i < MARKS.length; i++) {
    var m = MARKS[i];
    if (seen.indexOf(m[0]) >= 0) continue;
    try {
      var sel = m[1], g = m[2];
      if ((sel && (((root as Element).matches && (root as Element).matches(sel)) || (root.querySelector && root.querySelector(sel)))) ||
          (g && g.some(function (k) { return k.indexOf("navigator.") === 0 ? k.slice(10) in navigator : k in window; }))) mark(m[0]);
    } catch (e) {}
  }
}

function comet() {
  try {
    var h = document.body || document.documentElement;
    if (seen.indexOf("comet") >= 0 || !h) return;
    var d = document.createElement("div");
    d.id = "pplx-agent-0_0-overlay-stop-button";
    d.style.cssText = "position:absolute;left:-99999px;visibility:hidden";
    h.appendChild(d);
    var s = getComputedStyle(d);
    if (s.zIndex === "2147483647" && s.minHeight === "32px") mark("comet");
    d.remove();
  } catch (e) {}
}

var lcP: Promise<[number | null, boolean | null] | null> | null = null;

// Starts the slow probes at load, so they finish during the work, and keeps
// watching for agent overlays, which appear when an agent starts acting.
export function watchMarks(): void {
  try { lcP = libc(); voices(); } catch (e) {}
  try { scan(document); } catch (e) {}
  try {
    new MutationObserver(function (rs) {
      for (var i = 0; i < rs.length; i++) {
        var r = rs[i];
        if (r.type === "attributes") {
          if (r.attributeName && Object.prototype.hasOwnProperty.call(MARK_ATTRS, r.attributeName)) mark(MARK_ATTRS[r.attributeName]);
          continue;
        }
        for (var j = 0; j < r.addedNodes.length; j++) if (r.addedNodes[j].nodeType === 1) scan(r.addedNodes[j] as Element);
      }
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: Object.keys(MARK_ATTRS) });
  } catch (e) {}
}

export function extra(): Promise<Extra> {
  var n = navigator;
  var d = attempt(descriptors, { dg: [], sd: [] });
  var f = attempt(fontWidths, { fw: [], fm: 0 });
  comet();
  scan(document);
  voices();
  var x: Extra = {
    tzd_: attempt(tzDrift, null),
    tzn_: new Date().getTimezoneOffset(),
    lc_: null,
    ws_: attempt(wordStep, null),
    atx_: attempt(activeText, null),
    ig_: attempt(injectedGlobals, null),
    dg_: d.dg,
    sd_: d.sd,
    doc_: attempt(intercepted, false),
    jug_: attempt(juggler, null),
    ext_: attempt(function () { var e = (screen as any).isExtended; return e === undefined ? null : !!e; }, null),
    inner_: [window.innerWidth | 0, window.innerHeight | 0],
    dpr_: window.devicePixelRatio || 0,
    vc_: voiceList(),
    shd_: attempt(shader, null),
    cdpn_: attempt(cdpName, false),
    rt_: attempt(stubRuntime, false),
    lg1_: attempt(function () { var l = n.languages || []; return l.length === 0 || l[0] === n.language; }, true),
    fw_: f.fw,
    fm_: f.fm,
    ha_: htmlAttrs(),
    asp_: attempt(function () { return !native(Element.prototype.attachShadow); }, false),
    ag_: seen,
  };
  return Promise.all([
    Promise.race([lcP || libc(), timeout<null>(1000)]).then(function (v) { x.lc_ = v; }),
  ]).then(function () { return x; }, function () { return x; });
}

function htmlAttrs(): string[] {
  return attempt(function () {
    var at = document.documentElement.attributes, a: string[] = [];
    for (var i = 0; i < at.length && a.length < 16; i++) a.push(String(at[i].name).slice(0, 48));
    return a;
  }, []);
}

// Agents and test tools mark the page while it runs, so these are read again
// at the moment of sending.
export function settle(x: Extra | undefined): void {
  if (!x) return;
  comet();
  try { scan(document); } catch (e) {}
  x.ha_ = htmlAttrs();
  x.ag_ = seen.slice();
  x.vc_ = voiceList();
}
