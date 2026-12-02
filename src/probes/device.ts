import type { Fonts, HighEntropy, Nav, PluginInfo } from "../types";

var glExt = false;
export function glExtension(): boolean { return glExt; }

export function glRenderer(): string {
  try {
    var c = document.createElement("canvas");
    var gl = (c.getContext("webgl") || c.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (!gl) return "";
    var ext = gl.getExtension("WEBGL_debug_renderer_info");
    glExt = !!ext;
    return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || "");
  } catch (e) { return ""; }
}

export function fontBits(): Fonts | null {
  try {
    var c = document.createElement("canvas").getContext("2d")!, t = "mmmmmmmmmmlli1WQ@#";
    var w = function (f: string) { c.font = "32px " + f; return c.measureText(t).width; };
    var bm = w("monospace"), bs = w("serif");
    var has = function (n: string) { var q = "'" + n + "'"; return w(q + ",monospace") !== bm || w(q + ",serif") !== bs; };
    return { segoe_: has("Segoe UI"), consolas_: has("Consolas"), dejavu_: has("DejaVu Sans"),
             liberation_: has("Liberation Sans"), hneue_: has("Helvetica Neue"), menlo_: has("Menlo") };
  } catch (e) { return null; }
}

export function textDelta(): number {
  try {
    var c = document.createElement("canvas").getContext("2d")!;
    c.font = "20px monospace";
    return 10 * c.measureText("m").width - c.measureText("mmmmmmmmmm").width;
  } catch (e) { return 0; }
}

// x86 FPUs return a negative default NaN for 0/0, ARM a positive one, so
// an iOS or Android UA on an x86 CPU is an emulator or a desktop.
// @see https://github.com/crowdsecurity/sec-lists/blob/master/web/custom-bot-detections/cpu-arch-v1.js
export function cpuArch(): string {
  try {
    var b = atob("AGFzbQEAAAABBAFgAAADAgEABQMBAAEHDQIDbWVtAgADcnVuAAAKFAESAEEAQwAAAABDAAAAAJU4AgAL");
    var u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    var inst = new WebAssembly.Instance(new WebAssembly.Module(u), {});
    var ex = inst.exports as { run: () => void; mem: WebAssembly.Memory };
    ex.run();
    var hi = new Uint8Array(ex.mem.buffer, 0, 4)[3];
    return hi === 0xff ? "x86" : hi === 0x7f ? "arm" : "";
  } catch (e) { return ""; }
}

export function media(q: string): number { try { return matchMedia(q).matches ? 1 : 0; } catch (e) { return 0; } }

export function scrollbarWidth(): number {
  try {
    var d = document.createElement("div");
    d.style.cssText = "position:absolute;top:-200px;width:100px;height:100px;overflow:scroll";
    document.body.appendChild(d);
    var w = d.offsetWidth - d.clientWidth;
    d.remove();
    return w;
  } catch (e) { return 0; }
}

// Real browsers expose the same 5 PDF plugins as genuine Plugin objects;
// stealth kits ship an outdated list ("Native Client") or plain objects.
export function pluginInfo(): PluginInfo | null {
  try {
    var ps = navigator.plugins, names: string[] = [], real = typeof PluginArray === "function" && ps instanceof PluginArray;
    for (var i = 0; i < ps.length && i < 10; i++) {
      names.push(String(ps[i].name));
      if (typeof Plugin === "function" && !(ps[i] instanceof Plugin)) real = false;
    }
    return { real_: real, names_: names, mimes_: navigator.mimeTypes ? navigator.mimeTypes.length : 0 };
  } catch (e) { return null; }
}

// Smallest step of performance.now(): browsers coarsen it (Chrome 0.1 ms,
// Firefox/Safari 1 ms); JS engines and jsdom tick in nanoseconds.
export function timerStep(): number {
  try {
    var best = 1e9, last = performance.now();
    for (var i = 0; i < 20000 && best > 1e-6; i++) {
      var t = performance.now();
      if (t > last) { best = Math.min(best, t - last); last = t; }
    }
    return best === 1e9 ? 0 : best;
  } catch (e) { return 0; }
}

function timeout<T>(ms: number): Promise<T | null> {
  return new Promise(function (r) { setTimeout(function () { r(null); }, ms); });
}

export function webgpuFallback(): Promise<boolean> {
  try {
    var gpu = (navigator as any).gpu;
    if (!gpu || !gpu.requestAdapter) return Promise.resolve(false);
    return Promise.race([gpu.requestAdapter(), timeout<null>(600)]).then(function (a: any) {
      return !!(a && (a.isFallbackAdapter || (a.info && a.info.isFallbackAdapter)));
    }, function () { return false; });
  } catch (e) { return Promise.resolve(false); }
}

// Chrome APIs that exist on one platform only (desktop vs Android).
export function platformAPIs(): { desk_: boolean; andr_: boolean } {
  return { desk_: typeof (window as any).EyeDropper === "function" || !!(navigator as Nav).hid,
           andr_: "contacts" in navigator && "ContactsManager" in window };
}

export function permsGranted(): Promise<number> {
  try {
    if (!navigator.permissions || !navigator.permissions.query) return Promise.resolve(0);
    return Promise.all(["geolocation", "camera", "microphone", "notifications"].map(function (n) {
      return navigator.permissions.query({ name: n as PermissionName }).then(function (p) { return p.state === "granted" ? 1 : 0; }, function () { return 0; });
    })).then(function (a) { return a.reduce(function (x: number, y: number) { return x + y; }, 0); }, function () { return 0; });
  } catch (e) { return Promise.resolve(0); }
}

export function canvasNoise(): boolean {
  try {
    var read = function () {
      var c = document.createElement("canvas");
      c.width = 64; c.height = 32;
      var x = c.getContext("2d")!;
      x.fillStyle = "#f60"; x.fillRect(0, 0, 64, 32);
      x.fillStyle = "#069"; x.font = "14px Arial"; x.fillText("abé☺", 2, 20);
      return c.toDataURL();
    };
    return read() !== read();
  } catch (e) { return false; }
}

// Compared on the server with the Sec-CH-UA-* headers the verify request
// carries once the challenge page's Accept-CH has been seen.
export function highEntropy(uad: Nav["userAgentData"]): Promise<HighEntropy | null> {
  try {
    if (!uad || typeof uad.getHighEntropyValues !== "function") return Promise.resolve(null);
    return Promise.race([uad.getHighEntropyValues(["platformVersion", "architecture", "bitness", "fullVersionList"]), timeout<null>(600)]).then(function (v) {
      if (!v) return null;
      return {
        pv_: String(v.platformVersion || ""), arch_: String(v.architecture || ""), bits_: String(v.bitness || ""),
        fvl_: (v.fullVersionList || []).map(function (b) { return { brand_: String(b.brand), version_: String(b.version) }; })
      };
    }, function () { return null; });
  } catch (e) { return Promise.resolve(null); }
}
