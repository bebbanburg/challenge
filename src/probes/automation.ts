import type { IframeView } from "../types";

// Automation leaves its own code in error stacks/filenames; real input
// produces trusted events.
var autoErrSeen = false, inputSeen = false;
window.addEventListener("error", function (ev) {
  if (/^(eval code|debugger eval code)$|chrome:\/\/juggler|__playwright_evaluation_script__|pptr:/.test(String(ev.filename || ""))) autoErrSeen = true;
}, true);
["pointerdown", "keydown", "touchstart"].forEach(function (t) {
  window.addEventListener(t, function (ev) { if (ev.isTrusted) inputSeen = true; }, true);
});

export function autoErr(): boolean { return autoErrSeen; }
export function sawInput(): boolean { return inputSeen; }

// V8 runs Error.prepareStackTrace on a logged error only while a CDP client
// (Puppeteer, Playwright, Selenium, open DevTools) has Runtime enabled. A
// fresh iframe's Error and console avoid page wrappers such as Sentry.
export function cdp(): boolean {
  var hit = false;
  try {
    var f = document.createElement("iframe");
    f.style.display = "none";
    document.body.appendChild(f);
    var w = f.contentWindow as any, probe = new w.Error();
    w.Error.prepareStackTrace = function (e: unknown) { if (e === probe) hit = true; return ""; };
    w.console.debug(probe);
    // WebKit: the inspector reads a logged element's id while formatting it.
    var el = w.document.createElement("div");
    Object.defineProperty(el, "id", { get: function () { hit = true; return ""; } });
    w.console.debug(el);
    // Some CDP clients request deep object previews, which run getters.
    var o = {};
    Object.defineProperty(o, "id", { get: function () { hit = true; return "x"; } });
    w.console.log(o);
    f.remove();
  } catch (x) {}
  return hit;
}

export function automationGlobals(): boolean {
  var re = /^(\$?cdc_|\$wdc_|__playwright|__pw_|__selenium|_selenium|__webdriver|__driver_|__fxdriver|\$chrome_asyncScriptInfo|__\$webdriverAsyncExecutor|callPhantom|_phantom|__phantomas|__nightmare|nightmare$|domAutomation|__puppeteer|__lightpanda|CefSharp|RunPerfTest|awesomium|fmget_targets|geb$|_Selenium_IDE_Recorder|calledSelenium|wdioElectron|webdriver$|__lastWatir|_WEBDRIVER_ELEM_CACHE|ChromeDriverw)/;
  var cdc = /^[a-z]{3}_\w+_(Array|Promise|Symbol)$/; // ChromeDriver: cdc_<random>_Array
  try {
    var ks = Object.getOwnPropertyNames(window).concat(Object.getOwnPropertyNames(document));
    for (var i = 0; i < ks.length; i++) if (re.test(ks[i])) return true;
    var wk = Object.getOwnPropertyNames(window);
    for (var j = 0; j < wk.length; j++) if (cdc.test(wk[j])) return true;
    var de = document.documentElement;
    if (de && (de.hasAttribute("selenium") || de.hasAttribute("webdriver") || de.hasAttribute("driver"))) return true;
  } catch (e) {}
  return false;
}

export function webdriverTampered(): boolean {
  try {
    if (Object.getOwnPropertyDescriptor(navigator, "webdriver")) return true;
    var d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(navigator), "webdriver");
    // Every modern browser has the getter; "delete Navigator.prototype.webdriver" removes it.
    if (!d && window.CSS && CSS.supports && CSS.supports("border-end-end-radius: initial")) return true;
    if (d && d.get && !/\[native code\]/.test(Function.prototype.toString.call(d.get))) return true;
  } catch (e) {}
  return false;
}

export function detachedWindow(): boolean {
  try {
    var d = document.createElement("iframe");
    d.srcdoc = "<!doctype html>";
    return d.contentWindow !== null; // browsers: null until attached
  } catch (e) { return false; }
}

export function iframeView(): IframeView | null {
  try {
    var f = document.createElement("iframe");
    f.style.display = "none";
    f.srcdoc = "<!doctype html><title></title>";
    document.body.appendChild(f);
    var cw = f.contentWindow as any, n = cw.navigator as Navigator;
    var v: IframeView = { ua_: n.userAgent, wd_: !!n.webdriver, plat_: n.platform || "" };
    try { v.tz_ = cw.Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    try { v.langs_ = Array.prototype.slice.call(n.languages || []); } catch (e) {}
    try { v.hwc_ = n.hardwareConcurrency || 0; } catch (e) {}
    try {
      var u = (n as any).userAgentData;
      v.brands_ = u ? u.brands.map(function (b: { brand: string; version: string }) { return b.brand + "/" + b.version; }).join(",") : "";
    } catch (e) {}
    f.remove();
    return v;
  } catch (e) { return null; }
}
