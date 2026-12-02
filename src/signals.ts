import { renderHash } from "./worker";
import type { Nav, Signals } from "./types";
import { automationGlobals, cdp, detachedWindow, iframeView, webdriverTampered } from "./probes/automation";
import {
  canvasNoise, cpuArch, fontBits, glExtension, glRenderer, highEntropy, media, permsGranted,
  platformAPIs, pluginInfo, scrollbarWidth, textDelta, timeout, timerStep, webgpuFallback,
} from "./probes/device";
import { engineName, tampered } from "./probes/lies";
import { extra as consistency } from "./probes/extra";

export function collect(): Promise<Signals> {
  var n = navigator as Nav, uad = n.userAgentData, w = window as any;
  var ifr = iframeView();
  var s: Signals = {
    ua_: n.userAgent,
    uad_: !!uad,
    brands_: uad && uad.brands ? uad.brands.map(function (b) { return { brand_: b.brand, version_: b.version }; }) : [],
    mob_: !!(uad && uad.mobile),
    plat_: (uad && uad.platform) || n.platform || "",
    wd_: !!n.webdriver,
    langs_: Array.prototype.slice.call(n.languages || []),
    plugins_: n.plugins ? n.plugins.length : 0,
    hwc_: n.hardwareConcurrency || 0,
    tz_: (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; } })(),
    outer_: [window.outerWidth | 0, window.outerHeight | 0],
    scr_: [screen.width | 0, screen.height | 0],
    glr_: glRenderer(),
    glh_: (function () {
      try {
        var c = document.createElement("canvas"); c.width = 64; c.height = 64;
        var g = c.getContext("webgl", { antialias: true, preserveDrawingBuffer: true });
        return g ? renderHash(g) : "";
      } catch (e) { return ""; }
    })(),
    chr_: typeof w.chrome === "object" && w.chrome !== null,
    cdp_: cdp(),
    evl_: eval.toString().length,
    ntf_: false,
    glb_: automationGlobals(),
    wdt_: webdriverTampered(),
    pl_: n.platform || "",
    ifr_: ifr,
    eng_: engineName(),
    uadn_: !!uad && typeof w.NavigatorUAData === "function" && uad instanceof w.NavigatorUAData,
    ftr_: ["CompressionStream", "Navigation", "Highlight"].every(function (k) { return typeof w[k] === "function"; }),
    vis_: document.visibilityState || "",
    cnv_: canvasNoise(),
    det_: detachedWindow(),
    dm_: n.deviceMemory || 0,
    glx_: glExtension(),
    mtp_: n.maxTouchPoints || 0,
    sbw_: scrollbarWidth(),
    arch_: cpuArch(),
    hov_: media("(any-hover: hover)") && media("(pointer: fine)"),
    fonts_: fontBits(),
    tmd_: textDelta(),
    bid_: typeof n.buildID === "string" ? n.buildID : "",
    osc_: typeof n.oscpu === "string" ? n.oscpu : "",
    h264_: (function () { try { var v = document.createElement("video"); return v.canPlayType ? v.canPlayType('video/mp4; codecs="avc1.42E01E"') : ""; } catch (e) { return ""; } })(),
    tamp_: tampered(),
    papi_: platformAPIs(),
    plg_: pluginInfo(),
    tick_: timerStep(),
    loc_: (function () { try { return Intl.DateTimeFormat().resolvedOptions().locale || ""; } catch (e) { return ""; } })(),
    proc_: typeof w.process === "object" && w.process !== null && !!w.process.versions,
    brave_: typeof n.brave === "object",
    ddg_: typeof n.duckduckgo === "object",
    pdf_: typeof n.pdfViewerEnabled === "boolean" ? n.pdfViewerEnabled : null,
    tzo_: (function (): [number, number] { var y = new Date().getFullYear(); return [new Date(y, 0, 1, 12).getTimezoneOffset(), new Date(y, 6, 1, 12).getTimezoneOffset()]; })(),
    wdtype_: typeof n.webdriver,
  };
  var extra = Promise.all([permsGranted().then(function (k) { s.perms_ = k; }),
                           webgpuFallback().then(function (fb) { s.gpufb_ = fb; }),
                           highEntropy(uad).then(function (h) { s.he_ = h; }),
                           consistency().then(function (x) { s.x_ = x; })]);
  if (w.Notification && n.permissions && n.permissions.query) {
    return Promise.all([extra, Promise.race([n.permissions.query({ name: "notifications" }), timeout<null>(1500)]).then(function (p) {
      s.ntf_ = !!p && Notification.permission === "denied" && p.state === "prompt";
    }, function () {})]).then(function () { return s; });
  }
  return extra.then(function () { return s; });
}

// The signals the per-token probe program folds into its answer; Go builds
// the same string (Signals.BindString).
export function bindOf(s: Signals): string {
  return [s.ua_, s.glr_, s.glh_, s.tz_, s.langs_.join(","), s.hwc_, s.scr_[0] + "x" + s.scr_[1],
          s.outer_[0] + "x" + s.outer_[1], s.evl_, s.pl_, s.mtp_, s.loc_, s.arch_, s.eng_].join("|");
}
