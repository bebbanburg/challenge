import type { WorkerView } from "./types";

// renderHash, seededRender, powSearch, unb64u, b64u, pbkdfSearch and workerMain
// reach the worker as source text, so they may use only each other and globals.

// Software rasterisers (SwiftShader, llvmpipe) draw this scene identically everywhere,
// so their hashes form a small known set whatever the renderer string claims.
export function renderHash(gl: WebGLRenderingContext): string {
  try {
    var vs = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(vs, "attribute vec2 p;attribute vec3 c;varying vec3 v;void main(){v=c;gl_Position=vec4(p,0.0,1.0);}");
    gl.compileShader(vs);
    var fs = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(fs, "precision highp float;varying vec3 v;void main(){float t=sin(v.x*37.0)*cos(v.y*23.0)+fract(v.z*13.37);gl_FragColor=vec4(fract(v*t*7.13),0.5+0.5*sin(t*3.0));}");
    gl.compileShader(fs);
    var pr = gl.createProgram()!;
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); gl.useProgram(pr);
    var d = new Float32Array([
      -0.9, -0.8, 1, 0, 0.2,   0.8, -0.9, 0, 1, 0.4,   0.1, 0.95, 0.3, 0.2, 1,
      -0.95, 0.6, 0.9, 0.9, 0.1,   0.7, 0.7, 0.1, 0.8, 0.9,   -0.2, -0.95, 0.6, 0.1, 0.7,
      -0.5, 0.0, 0.2, 0.5, 0.9,   0.95, 0.1, 0.8, 0.3, 0.3,   0.0, 0.5, 0.4, 0.9, 0.5]);
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    var lp = gl.getAttribLocation(pr, "p"), lc = gl.getAttribLocation(pr, "c");
    gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(lc); gl.vertexAttribPointer(lc, 3, gl.FLOAT, false, 20, 8);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0.1, 0.2, 0.3, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 9);
    var w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    var x = 0x811c9dc5;
    for (var i = 0; i < px.length; i++) { x ^= px[i]; x = Math.imul(x, 0x01000193); }
    return (x >>> 0).toString(16);
  } catch (e) { return ""; }
}

// A 2D scene seeded by the token, drawn on the page and in the worker with the
// CPU rasteriser (willReadFrequently). The two hashes match in a real browser;
// a page-level canvas patch or a replayed recording makes them differ.
export function seededRender(seed: string): string {
  try {
    var C = (self as any).OffscreenCanvas;
    if (!C) return "";
    var cv = new C(160, 48), g = cv.getContext("2d", { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D | null;
    if (!g) return "";
    var x = 0x811c9dc5 | 0, i;
    for (i = 0; i < seed.length; i++) x = Math.imul(x ^ seed.charCodeAt(i), 0x01000193);
    var r = function (n: number) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) % n; };
    var rgba = function () { return "rgba(" + r(256) + "," + r(256) + "," + r(256) + "," + (1 + r(9)) / 10 + ")"; };
    g.fillStyle = "rgb(" + r(256) + "," + r(256) + "," + r(256) + ")";
    g.fillRect(0, 0, 160, 48);
    for (i = 0; i < 3; i++) {
      g.beginPath();
      g.strokeStyle = rgba();
      g.lineWidth = 0.5 + r(40) / 10;
      g.moveTo(r(160), r(48));
      g.bezierCurveTo(r(160), r(48), r(160), r(48), r(160), r(48));
      g.stroke();
    }
    var gr = g.createLinearGradient(0, 0, 160, 48);
    gr.addColorStop(0, rgba());
    gr.addColorStop(1, rgba());
    g.fillStyle = gr;
    g.beginPath();
    g.arc(r(160), r(48), 4 + r(20), 0, Math.PI * (1 + r(10) / 10));
    g.fill();
    var chars = "AaBbGgQqWwMm01@&%#?", t = "";
    for (i = 0; i < 9; i++) t += chars.charAt(r(chars.length));
    g.font = (10 + r(14)) + "px sans-serif";
    g.fillStyle = rgba();
    g.fillText(t, r(40), 14 + r(30));
    var px = g.getImageData(0, 0, 160, 48).data, h = 0x811c9dc5 | 0;
    for (i = 0; i < px.length; i++) h = Math.imul(h ^ px[i], 0x01000193);
    return (h >>> 0).toString(16);
  } catch (e) { return ""; }
}

// The first counter in [from, from+n) whose sha256(nonce:counter) has d leading
// zero bits, or -1.
export function powSearch(nonce: string, d: number, from: number, n: number): number {
  var K = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  var W = new Uint32Array(64);
  function rr(x: number, n: number) { return (x >>> n) | (x << (32 - n)); }
  // Returns the first two words of sha256(ascii string).
  function sha(str: string) {
    var l = str.length, nb = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(nb), i;
    for (i = 0; i < l; i++) m[i] = str.charCodeAt(i);
    m[l] = 0x80;
    var bits = l * 8;
    m[nb - 4] = bits >>> 24; m[nb - 3] = bits >>> 16; m[nb - 2] = bits >>> 8; m[nb - 1] = bits;
    var h0=0x6a09e667,h1=0xbb67ae85,h2=0x3c6ef372,h3=0xa54ff53a,h4=0x510e527f,h5=0x9b05688c,h6=0x1f83d9ab,h7=0x5be0cd19;
    for (var o = 0; o < nb; o += 64) {
      for (i = 0; i < 16; i++) W[i] = (m[o+4*i] << 24) | (m[o+4*i+1] << 16) | (m[o+4*i+2] << 8) | m[o+4*i+3];
      for (i = 16; i < 64; i++) {
        var a15 = W[i-15], a2 = W[i-2];
        W[i] = (W[i-16] + (rr(a15,7) ^ rr(a15,18) ^ (a15 >>> 3)) + W[i-7] + (rr(a2,17) ^ rr(a2,19) ^ (a2 >>> 10))) | 0;
      }
      var a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
      for (i = 0; i < 64; i++) {
        var t1 = (h + (rr(e,6) ^ rr(e,11) ^ rr(e,25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
        var t2 = ((rr(a,2) ^ rr(a,13) ^ rr(a,22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h0=(h0+a)|0; h1=(h1+b)|0; h2=(h2+c)|0; h3=(h3+d)|0; h4=(h4+e)|0; h5=(h5+f)|0; h6=(h6+g)|0; h7=(h7+h)|0;
    }
    return [h0 >>> 0, h1 >>> 0];
  }
  function lz(w: number[]) { return w[0] === 0 ? 32 + Math.clz32(w[1]) : Math.clz32(w[0]); }
  for (var c = from, end = from + n; c < end; c++) if (lz(sha(nonce + ":" + c)) >= d) return c;
  return -1;
}

export interface Puzzle { x: number; m: number; p: string }

export function unb64u(s: string): Uint8Array<ArrayBuffer> {
  var b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - s.length % 4) % 4)), u = new Uint8Array(b.length);
  for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
}

export function b64u(u: Uint8Array): string {
  var s = "";
  for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// The first counter whose PBKDF2-SHA-256 key (password the big-endian counter,
// salt the nonce bytes) starts with the token's prefix, as [counter, key], or
// null. Eight derivations at a time: WebCrypto runs them off the JS thread.
export function pbkdfSearch(salt: Uint8Array<ArrayBuffer>, pz: Puzzle, from: number, progress: (c: number) => void): Promise<[number, Uint8Array] | null> {
  var S = crypto.subtle, pfx = unb64u(pz.p);
  function one(c: number): Promise<Uint8Array> {
    var pw = new Uint8Array(4);
    new DataView(pw.buffer).setUint32(0, c);
    return S.importKey("raw", pw, "PBKDF2", false, ["deriveBits"]).then(function (k) {
      return S.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: pz.x }, k, 256);
    }).then(function (b) { return new Uint8Array(b); });
  }
  function hit(k: Uint8Array) {
    for (var i = 0; i < pfx.length; i++) if (k[i] !== pfx[i]) return false;
    return pfx.length === 16;
  }
  return new Promise(function (resolve, reject) {
    var c = from;
    (function step() {
      if (c > pz.m) { resolve(null); return; }
      var batch: Promise<Uint8Array>[] = [], start = c;
      for (var j = 0; j < 8 && c <= pz.m; j++, c++) batch.push(one(c));
      Promise.all(batch).then(function (ks) {
        for (var j = 0; j < ks.length; j++) if (hit(ks[j])) { resolve([start + j, ks[j]]); return; }
        progress(c);
        step();
      }, reject);
    })();
  });
}

export function workerMain(): void {
  onmessage = function (ev: MessageEvent) {
    var nonce: string = ev.data.nonce, d: number = ev.data.diff, pz: Puzzle | null = ev.data.pz, t0 = Date.now();
    function done(counter: number, key: string) {
      var nav = navigator as Navigator & { deviceMemory?: number };
      var view: WorkerView = {
        ua_: nav.userAgent, langs_: Array.prototype.slice.call(nav.languages || []),
        hwc_: nav.hardwareConcurrency || 0, wd_: !!nav.webdriver,
        pl_: nav.platform || "", dm_: nav.deviceMemory || 0,
        tz_: (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; } })(),
        glh_: (function () {
          try { var g = new OffscreenCanvas(64, 64).getContext("webgl", { antialias: true }) as WebGLRenderingContext | null; return g ? renderHash(g) : ""; } catch (e) { return ""; }
        })(),
        gl_: (function () {
          try {
            var g = new OffscreenCanvas(1, 1).getContext("webgl") as WebGLRenderingContext | null;
            var x = g && g.getExtension("WEBGL_debug_renderer_info");
            return g && x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL) || "") : "";
          } catch (e) { return ""; }
        })(),
        rs_: seededRender(nonce),
      };
      postMessage({ counter: String(counter), key: key, ms: Date.now() - t0, w: view });
    }
    // Progress lets the page tell a slow device from a dead worker.
    function hashcash() {
      var c = 0, r = -1;
      while ((r = powSearch(nonce, d, c, 16384)) < 0) { c += 16384; postMessage({ p: c }); }
      done(r, "");
    }
    if (pz && self.crypto && crypto.subtle) {
      pbkdfSearch(unb64u(nonce), pz, 0, function (c) { postMessage({ p: c, of: pz!.m }); }).then(function (r) {
        if (r) done(r[0], b64u(r[1])); else hashcash();
      }, hashcash);
    } else hashcash();
  };
}

export interface PowResult {
  counter: string;
  key: string; // the PBKDF2 key, or "" for the hashcash
  ms: number;
  w?: WorkerView; // absent when the main thread solved it
}

// On the main thread, from where the worker stopped: PBKDF2 is async already;
// the hashcash runs in 40 ms slices, so the page stays responsive.
function solveHere(nonce: string, diff: number, pz: Puzzle | null, from: number, pfrom: number, t0: number, progress: (f: number) => void, done: (r: PowResult) => void) {
  function hashcash() {
    var c = from;
    (function step() {
      var end = Date.now() + 40, r = -1;
      do {
        if ((r = powSearch(nonce, diff, c, 1024)) >= 0) { done({ counter: String(r), key: "", ms: Date.now() - t0 }); return; }
        c += 1024;
      } while (Date.now() < end);
      setTimeout(step, 0);
    })();
  }
  if (!pz || !window.crypto || !crypto.subtle) { hashcash(); return; }
  try {
    pbkdfSearch(unb64u(nonce), pz, pfrom, function (c) { progress(c / pz!.m); }).then(function (r) {
      if (r) done({ counter: String(r[0]), key: b64u(r[1]), ms: Date.now() - t0 }); else hashcash();
    }, hashcash);
  } catch (e) { hashcash(); }
}

// A worker that can't start (CSP without worker-src blob:), errors, or goes
// silent hands its progress to the main thread instead of failing the check.
export function solve(nonce: string, diff: number, pz: Puzzle | null, progress: (f: number) => void): Promise<PowResult> {
  return new Promise(function (resolve) {
    var w: Worker | null = null, from = 0, pfrom = 0, settled = false, timer: ReturnType<typeof setTimeout> | undefined, t0 = Date.now();
    // A batch of eight derivations at the highest cost can take a slow phone
    // most of the plain 10 s.
    var quiet = 10000 + (pz ? pz.x / 10 : 0);
    function fallback() {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { if (w) w.terminate(); } catch (e) {}
      solveHere(nonce, diff, pz, from, pfrom, t0, progress, resolve);
    }
    function arm() { clearTimeout(timer); timer = setTimeout(fallback, quiet); }
    try {
      var src = [renderHash, seededRender, powSearch, unb64u, b64u, pbkdfSearch].map(String).join(";") + ";(" + workerMain.toString() + ")()";
      w = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
    } catch (e) { fallback(); return; }
    w.onmessage = function (ev) {
      if (settled) return;
      if (typeof ev.data.p === "number") {
        if (ev.data.of) { pfrom = ev.data.p; progress(ev.data.p / ev.data.of); } else from = ev.data.p;
        arm();
        return;
      }
      settled = true;
      clearTimeout(timer);
      w!.terminate();
      resolve(ev.data);
    };
    w.onerror = fallback;
    arm();
    w.postMessage({ nonce: nonce, diff: diff, pz: pz });
  });
}
