(function() {
	// src/worker.ts
	function renderHash(gl) {
		try {
			var vs = gl.createShader(gl.VERTEX_SHADER);
			gl.shaderSource(vs, "attribute vec2 p;attribute vec3 c;varying vec3 v;void main(){v=c;gl_Position=vec4(p,0.0,1.0);}");
			gl.compileShader(vs);
			var fs = gl.createShader(gl.FRAGMENT_SHADER);
			gl.shaderSource(fs, "precision highp float;varying vec3 v;void main(){float t=sin(v.x*37.0)*cos(v.y*23.0)+fract(v.z*13.37);gl_FragColor=vec4(fract(v*t*7.13),0.5+0.5*sin(t*3.0));}");
			gl.compileShader(fs);
			var pr = gl.createProgram();
			gl.attachShader(pr, vs);
			gl.attachShader(pr, fs);
			gl.linkProgram(pr);
			gl.useProgram(pr);
			var d = new Float32Array([
				-.9,
				-.8,
				1,
				0,
				.2,
				.8,
				-.9,
				0,
				1,
				.4,
				.1,
				.95,
				.3,
				.2,
				1,
				-.95,
				.6,
				.9,
				.9,
				.1,
				.7,
				.7,
				.1,
				.8,
				.9,
				-.2,
				-.95,
				.6,
				.1,
				.7,
				-.5,
				0,
				.2,
				.5,
				.9,
				.95,
				.1,
				.8,
				.3,
				.3,
				0,
				.5,
				.4,
				.9,
				.5
			]);
			var b = gl.createBuffer();
			gl.bindBuffer(gl.ARRAY_BUFFER, b);
			gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
			var lp = gl.getAttribLocation(pr, "p"), lc = gl.getAttribLocation(pr, "c");
			gl.enableVertexAttribArray(lp);
			gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 20, 0);
			gl.enableVertexAttribArray(lc);
			gl.vertexAttribPointer(lc, 3, gl.FLOAT, false, 20, 8);
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
			gl.clearColor(.1, .2, .3, 1);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.drawArrays(gl.TRIANGLES, 0, 9);
			var w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4);
			gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
			var x = 0x811c9dc5;
			for (var i = 0; i < px.length; i++) {
				x ^= px[i];
				x = Math.imul(x, 16777619);
			}
			return (x >>> 0).toString(16);
		} catch (e) {
			return "";
		}
	}
	function seededRender(seed) {
		try {
			var C = self.OffscreenCanvas;
			if (!C) return "";
			var g = new C(160, 48).getContext("2d", { willReadFrequently: true });
			if (!g) return "";
			var x = -0x7ee3623b, i = 0;
			for (; i < seed.length; i++) x = Math.imul(x ^ seed.charCodeAt(i), 16777619);
			var r = function(n) {
				x ^= x << 13;
				x ^= x >>> 17;
				x ^= x << 5;
				return (x >>> 0) % n;
			};
			var rgba = function() {
				return "rgba(" + r(256) + "," + r(256) + "," + r(256) + "," + (1 + r(9)) / 10 + ")";
			};
			g.fillStyle = "rgb(" + r(256) + "," + r(256) + "," + r(256) + ")";
			g.fillRect(0, 0, 160, 48);
			for (i = 0; i < 3; i++) {
				g.beginPath();
				g.strokeStyle = rgba();
				g.lineWidth = .5 + r(40) / 10;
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
			g.font = 10 + r(14) + "px sans-serif";
			g.fillStyle = rgba();
			g.fillText(t, r(40), 14 + r(30));
			var px = g.getImageData(0, 0, 160, 48).data, h = -0x7ee3623b;
			for (i = 0; i < px.length; i++) h = Math.imul(h ^ px[i], 16777619);
			return (h >>> 0).toString(16);
		} catch (e) {
			return "";
		}
	}
	function powSearch(nonce, d, from, n) {
		var K = new Uint32Array([
			0x428a2f98,
			0x71374491,
			0xb5c0fbcf,
			0xe9b5dba5,
			961987163,
			0x59f111f1,
			0x923f82a4,
			0xab1c5ed5,
			0xd807aa98,
			310598401,
			607225278,
			0x550c7dc3,
			0x72be5d74,
			0x80deb1fe,
			0x9bdc06a7,
			0xc19bf174,
			0xe49b69c1,
			0xefbe4786,
			0xfc19dc6,
			604807628,
			770255983,
			0x4a7484aa,
			0x5cb0a9dc,
			0x76f988da,
			0x983e5152,
			0xa831c66d,
			0xb00327c8,
			0xbf597fc7,
			0xc6e00bf3,
			0xd5a79147,
			0x6ca6351,
			338241895,
			666307205,
			773529912,
			0x4d2c6dfc,
			0x53380d13,
			0x650a7354,
			0x766a0abb,
			0x81c2c92e,
			0x92722c85,
			0xa2bfe8a1,
			0xa81a664b,
			0xc24b8b70,
			0xc76c51a3,
			0xd192e819,
			0xd6990624,
			0xf40e3585,
			275423344,
			430227734,
			506948616,
			659060556,
			883997877,
			958139571,
			0x4ed8aa4a,
			0x5b9cca4f,
			0x682e6ff3,
			0x748f82ee,
			0x78a5636f,
			0x84c87814,
			0x8cc70208,
			0x90befffa,
			0xa4506ceb,
			0xbef9a3f7,
			0xc67178f2
		]);
		var W = /* @__PURE__ */ new Uint32Array(64);
		function rr(x, n) {
			return x >>> n | x << 32 - n;
		}
		function sha(str) {
			var l = str.length, nb = l + 9 + 63 >> 6 << 6, m = new Uint8Array(nb), i = 0;
			for (; i < l; i++) m[i] = str.charCodeAt(i);
			m[l] = 128;
			var bits = l * 8;
			m[nb - 4] = bits >>> 24;
			m[nb - 3] = bits >>> 16;
			m[nb - 2] = bits >>> 8;
			m[nb - 1] = bits;
			var h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a, h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 528734635, h7 = 0x5be0cd19;
			for (var o = 0; o < nb; o += 64) {
				for (i = 0; i < 16; i++) W[i] = m[o + 4 * i] << 24 | m[o + 4 * i + 1] << 16 | m[o + 4 * i + 2] << 8 | m[o + 4 * i + 3];
				for (i = 16; i < 64; i++) {
					var a15 = W[i - 15], a2 = W[i - 2];
					W[i] = W[i - 16] + (rr(a15, 7) ^ rr(a15, 18) ^ a15 >>> 3) + W[i - 7] + (rr(a2, 17) ^ rr(a2, 19) ^ a2 >>> 10) | 0;
				}
				var a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
				for (i = 0; i < 64; i++) {
					var t1 = h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + (e & f ^ ~e & g) + K[i] + W[i] | 0;
					var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + (a & b ^ a & c ^ b & c) | 0;
					h = g;
					g = f;
					f = e;
					e = d + t1 | 0;
					d = c;
					c = b;
					b = a;
					a = t1 + t2 | 0;
				}
				h0 = h0 + a | 0;
				h1 = h1 + b | 0;
				h2 = h2 + c | 0;
				h3 = h3 + d | 0;
				h4 = h4 + e | 0;
				h5 = h5 + f | 0;
				h6 = h6 + g | 0;
				h7 = h7 + h | 0;
			}
			return [h0 >>> 0, h1 >>> 0];
		}
		function lz(w) {
			return w[0] === 0 ? 32 + Math.clz32(w[1]) : Math.clz32(w[0]);
		}
		for (var c = from, end = from + n; c < end; c++) if (lz(sha(nonce + ":" + c)) >= d) return c;
		return -1;
	}
	function unb64u(s) {
		var b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - s.length % 4) % 4)), u = new Uint8Array(b.length);
		for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
		return u;
	}
	function b64u(u) {
		var s = "";
		for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
		return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
	}
	function pbkdfSearch(salt, pz, from, progress) {
		var S = crypto.subtle, pfx = unb64u(pz.p);
		function one(c) {
			var pw = /* @__PURE__ */ new Uint8Array(4);
			new DataView(pw.buffer).setUint32(0, c);
			return S.importKey("raw", pw, "PBKDF2", false, ["deriveBits"]).then(function(k) {
				return S.deriveBits({
					name: "PBKDF2",
					hash: "SHA-256",
					salt,
					iterations: pz.x
				}, k, 256);
			}).then(function(b) {
				return new Uint8Array(b);
			});
		}
		function hit(k) {
			for (var i = 0; i < pfx.length; i++) if (k[i] !== pfx[i]) return false;
			return pfx.length === 16;
		}
		return new Promise(function(resolve, reject) {
			var c = from;
			(function step() {
				if (c > pz.m) {
					resolve(null);
					return;
				}
				var batch = [], start = c;
				for (var j = 0; j < 8 && c <= pz.m; j++, c++) batch.push(one(c));
				Promise.all(batch).then(function(ks) {
					for (var j = 0; j < ks.length; j++) if (hit(ks[j])) {
						resolve([start + j, ks[j]]);
						return;
					}
					progress(c);
					step();
				}, reject);
			})();
		});
	}
	function workerMain() {
		onmessage = function(ev) {
			var nonce = ev.data.nonce, d = ev.data.diff, pz = ev.data.pz, t0 = Date.now();
			function done(counter, key) {
				var nav = navigator;
				var view = {
					ua_: nav.userAgent,
					langs_: Array.prototype.slice.call(nav.languages || []),
					hwc_: nav.hardwareConcurrency || 0,
					wd_: !!nav.webdriver,
					pl_: nav.platform || "",
					dm_: nav.deviceMemory || 0,
					tz_: (function() {
						try {
							return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
						} catch (e) {
							return "";
						}
					})(),
					glh_: (function() {
						try {
							var g = new OffscreenCanvas(64, 64).getContext("webgl", { antialias: true });
							return g ? renderHash(g) : "";
						} catch (e) {
							return "";
						}
					})(),
					gl_: (function() {
						try {
							var g = new OffscreenCanvas(1, 1).getContext("webgl");
							var x = g && g.getExtension("WEBGL_debug_renderer_info");
							return g && x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL) || "") : "";
						} catch (e) {
							return "";
						}
					})(),
					rs_: seededRender(nonce)
				};
				postMessage({
					counter: String(counter),
					key,
					ms: Date.now() - t0,
					w: view
				});
			}
			function hashcash() {
				var c = 0, r = -1;
				while ((r = powSearch(nonce, d, c, 16384)) < 0) {
					c += 16384;
					postMessage({ p: c });
				}
				done(r, "");
			}
			if (pz && self.crypto && crypto.subtle) pbkdfSearch(unb64u(nonce), pz, 0, function(c) {
				postMessage({
					p: c,
					of: pz.m
				});
			}).then(function(r) {
				if (r) done(r[0], b64u(r[1]));
				else hashcash();
			}, hashcash);
			else hashcash();
		};
	}
	function solveHere(nonce, diff, pz, from, pfrom, t0, progress, done) {
		function hashcash() {
			var c = from;
			(function step() {
				var end = Date.now() + 40, r = -1;
				do {
					if ((r = powSearch(nonce, diff, c, 1024)) >= 0) {
						done({
							counter: String(r),
							key: "",
							ms: Date.now() - t0
						});
						return;
					}
					c += 1024;
				} while (Date.now() < end);
				setTimeout(step, 0);
			})();
		}
		if (!pz || !window.crypto || !crypto.subtle) {
			hashcash();
			return;
		}
		try {
			pbkdfSearch(unb64u(nonce), pz, pfrom, function(c) {
				progress(c / pz.m);
			}).then(function(r) {
				if (r) done({
					counter: String(r[0]),
					key: b64u(r[1]),
					ms: Date.now() - t0
				});
				else hashcash();
			}, hashcash);
		} catch (e) {
			hashcash();
		}
	}
	function solve(nonce, diff, pz, progress) {
		return new Promise(function(resolve) {
			var w = null, from = 0, pfrom = 0, settled = false, timer, t0 = Date.now();
			var quiet = 1e4 + (pz ? pz.x / 10 : 0);
			function fallback() {
				if (settled) return;
				settled = true;
				clearTimeout(timer);
				try {
					if (w) w.terminate();
				} catch (e) {}
				solveHere(nonce, diff, pz, from, pfrom, t0, progress, resolve);
			}
			function arm() {
				clearTimeout(timer);
				timer = setTimeout(fallback, quiet);
			}
			try {
				var src = [
					renderHash,
					seededRender,
					powSearch,
					unb64u,
					b64u,
					pbkdfSearch
				].map(String).join(";") + ";(" + workerMain.toString() + ")()";
				w = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
			} catch (e) {
				fallback();
				return;
			}
			w.onmessage = function(ev) {
				if (settled) return;
				if (typeof ev.data.p === "number") {
					if (ev.data.of) {
						pfrom = ev.data.p;
						progress(ev.data.p / ev.data.of);
					} else from = ev.data.p;
					arm();
					return;
				}
				settled = true;
				clearTimeout(timer);
				w.terminate();
				resolve(ev.data);
			};
			w.onerror = fallback;
			arm();
			w.postMessage({
				nonce,
				diff,
				pz
			});
		});
	}
	// src/probes/automation.ts
	var autoErrSeen = false;
	var inputSeen = false;
	window.addEventListener("error", function(ev) {
		if (/^(eval code|debugger eval code)$|chrome:\/\/juggler|__playwright_evaluation_script__|pptr:/.test(String(ev.filename || ""))) autoErrSeen = true;
	}, true);
	[
		"pointerdown",
		"keydown",
		"touchstart"
	].forEach(function(t) {
		window.addEventListener(t, function(ev) {
			if (ev.isTrusted) inputSeen = true;
		}, true);
	});
	function autoErr() {
		return autoErrSeen;
	}
	function sawInput() {
		return inputSeen;
	}
	function cdp() {
		var hit = false;
		try {
			var f = document.createElement("iframe");
			f.style.display = "none";
			document.body.appendChild(f);
			var w = f.contentWindow, probe = new w.Error();
			w.Error.prepareStackTrace = function(e) {
				if (e === probe) hit = true;
				return "";
			};
			w.console.debug(probe);
			var el = w.document.createElement("div");
			Object.defineProperty(el, "id", { get: function() {
				hit = true;
				return "";
			} });
			w.console.debug(el);
			var o = {};
			Object.defineProperty(o, "id", { get: function() {
				hit = true;
				return "x";
			} });
			w.console.log(o);
			f.remove();
		} catch (x) {}
		return hit;
	}
	function automationGlobals() {
		var re = /^(\$?cdc_|\$wdc_|__playwright|__pw_|__selenium|_selenium|__webdriver|__driver_|__fxdriver|\$chrome_asyncScriptInfo|__\$webdriverAsyncExecutor|callPhantom|_phantom|__phantomas|__nightmare|nightmare$|domAutomation|__puppeteer|__lightpanda|CefSharp|RunPerfTest|awesomium|fmget_targets|geb$|_Selenium_IDE_Recorder|calledSelenium|wdioElectron|webdriver$|__lastWatir|_WEBDRIVER_ELEM_CACHE|ChromeDriverw)/;
		var cdc = /^[a-z]{3}_\w+_(Array|Promise|Symbol)$/;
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
	function webdriverTampered() {
		try {
			if (Object.getOwnPropertyDescriptor(navigator, "webdriver")) return true;
			var d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(navigator), "webdriver");
			if (!d && window.CSS && CSS.supports && CSS.supports("border-end-end-radius: initial")) return true;
			if (d && d.get && !/\[native code\]/.test(Function.prototype.toString.call(d.get))) return true;
		} catch (e) {}
		return false;
	}
	function detachedWindow() {
		try {
			var d = document.createElement("iframe");
			d.srcdoc = "<!doctype html>";
			return d.contentWindow !== null;
		} catch (e) {
			return false;
		}
	}
	function iframeView() {
		try {
			var f = document.createElement("iframe");
			f.style.display = "none";
			f.srcdoc = "<!doctype html><title></title>";
			document.body.appendChild(f);
			var cw = f.contentWindow, n = cw.navigator;
			var v = {
				ua_: n.userAgent,
				wd_: !!n.webdriver,
				plat_: n.platform || ""
			};
			try {
				v.tz_ = cw.Intl.DateTimeFormat().resolvedOptions().timeZone || "";
			} catch (e) {}
			try {
				v.langs_ = Array.prototype.slice.call(n.languages || []);
			} catch (e) {}
			try {
				v.hwc_ = n.hardwareConcurrency || 0;
			} catch (e) {}
			try {
				var u = n.userAgentData;
				v.brands_ = u ? u.brands.map(function(b) {
					return b.brand + "/" + b.version;
				}).join(",") : "";
			} catch (e) {}
			f.remove();
			return v;
		} catch (e) {
			return null;
		}
	}
	// src/probes/device.ts
	var glExt = false;
	function glExtension() {
		return glExt;
	}
	function glRenderer() {
		try {
			var c = document.createElement("canvas");
			var gl = c.getContext("webgl") || c.getContext("experimental-webgl");
			if (!gl) return "";
			var ext = gl.getExtension("WEBGL_debug_renderer_info");
			glExt = !!ext;
			return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || "");
		} catch (e) {
			return "";
		}
	}
	function fontBits() {
		try {
			var c = document.createElement("canvas").getContext("2d"), t = "mmmmmmmmmmlli1WQ@#";
			var w = function(f) {
				c.font = "32px " + f;
				return c.measureText(t).width;
			};
			var bm = w("monospace"), bs = w("serif");
			var has = function(n) {
				var q = "'" + n + "'";
				return w(q + ",monospace") !== bm || w(q + ",serif") !== bs;
			};
			return {
				segoe_: has("Segoe UI"),
				consolas_: has("Consolas"),
				dejavu_: has("DejaVu Sans"),
				liberation_: has("Liberation Sans"),
				hneue_: has("Helvetica Neue"),
				menlo_: has("Menlo")
			};
		} catch (e) {
			return null;
		}
	}
	function textDelta() {
		try {
			var c = document.createElement("canvas").getContext("2d");
			c.font = "20px monospace";
			return 10 * c.measureText("m").width - c.measureText("mmmmmmmmmm").width;
		} catch (e) {
			return 0;
		}
	}
	function cpuArch() {
		try {
			var f = /* @__PURE__ */ new Float32Array(1), u = new Uint8Array(f.buffer);
			f[0] = 1e400;
			f[0] = f[0] - f[0];
			return u[3] === 255 ? "x86" : u[3] === 127 ? "arm" : "";
		} catch (e) {
			return "";
		}
	}
	function media(q) {
		try {
			return matchMedia(q).matches ? 1 : 0;
		} catch (e) {
			return 0;
		}
	}
	function scrollbarWidth() {
		try {
			var d = document.createElement("div");
			d.style.cssText = "position:absolute;top:-200px;width:100px;height:100px;overflow:scroll";
			document.body.appendChild(d);
			var w = d.offsetWidth - d.clientWidth;
			d.remove();
			return w;
		} catch (e) {
			return 0;
		}
	}
	function pluginInfo() {
		try {
			var ps = navigator.plugins, names = [], real = typeof PluginArray === "function" && ps instanceof PluginArray;
			for (var i = 0; i < ps.length && i < 10; i++) {
				names.push(String(ps[i].name));
				if (typeof Plugin === "function" && !(ps[i] instanceof Plugin)) real = false;
			}
			return {
				real_: real,
				names_: names,
				mimes_: navigator.mimeTypes ? navigator.mimeTypes.length : 0
			};
		} catch (e) {
			return null;
		}
	}
	function timerStep() {
		try {
			var best = 1e9, last = performance.now();
			for (var i = 0; i < 2e4 && best > 1e-6; i++) {
				var t = performance.now();
				if (t > last) {
					best = Math.min(best, t - last);
					last = t;
				}
			}
			return best === 1e9 ? 0 : best;
		} catch (e) {
			return 0;
		}
	}
	function timeout(ms) {
		return new Promise(function(r) {
			setTimeout(function() {
				r(null);
			}, ms);
		});
	}
	function webgpuFallback() {
		try {
			var gpu = navigator.gpu;
			if (!gpu || !gpu.requestAdapter) return Promise.resolve(false);
			return Promise.race([gpu.requestAdapter(), timeout(600)]).then(function(a) {
				return !!(a && (a.isFallbackAdapter || a.info && a.info.isFallbackAdapter));
			}, function() {
				return false;
			});
		} catch (e) {
			return Promise.resolve(false);
		}
	}
	function platformAPIs() {
		return {
			desk_: typeof window.EyeDropper === "function" || !!navigator.hid,
			andr_: "contacts" in navigator && "ContactsManager" in window
		};
	}
	function permsGranted() {
		try {
			if (!navigator.permissions || !navigator.permissions.query) return Promise.resolve(0);
			return Promise.all([
				"geolocation",
				"camera",
				"microphone",
				"notifications"
			].map(function(n) {
				return Promise.race([navigator.permissions.query({ name: n }), timeout(1500)]).then(function(p) {
					return p && p.state === "granted" ? 1 : 0;
				}, function() {
					return 0;
				});
			})).then(function(a) {
				return a.reduce(function(x, y) {
					return x + y;
				}, 0);
			}, function() {
				return 0;
			});
		} catch (e) {
			return Promise.resolve(0);
		}
	}
	function canvasNoise() {
		try {
			var read = function() {
				var c = document.createElement("canvas");
				c.width = 64;
				c.height = 32;
				var x = c.getContext("2d");
				x.fillStyle = "#f60";
				x.fillRect(0, 0, 64, 32);
				x.fillStyle = "#069";
				x.font = "14px Arial";
				x.fillText("abé☺", 2, 20);
				return c.toDataURL();
			};
			return read() !== read();
		} catch (e) {
			return false;
		}
	}
	function highEntropy(uad) {
		try {
			if (!uad || typeof uad.getHighEntropyValues !== "function") return Promise.resolve(null);
			return Promise.race([uad.getHighEntropyValues([
				"platformVersion",
				"architecture",
				"bitness",
				"fullVersionList"
			]), timeout(600)]).then(function(v) {
				if (!v) return null;
				return {
					pv_: String(v.platformVersion || ""),
					arch_: String(v.architecture || ""),
					bits_: String(v.bitness || ""),
					fvl_: (v.fullVersionList || []).map(function(b) {
						return {
							brand_: String(b.brand),
							version_: String(b.version)
						};
					})
				};
			}, function() {
				return null;
			});
		} catch (e) {
			return Promise.resolve(null);
		}
	}
	// src/probes/lies.ts
	function engineName() {
		try {
			(-1).toFixed(-1);
		} catch (e) {
			var m = String(e && e.message);
			if (/^toFixed\(\) digits argument/.test(m)) return "v8";
			if (/^precision -1 out of range/.test(m)) return "spidermonkey";
			if (/^toFixed\(\) argument must be/.test(m)) return "jsc";
		}
		return "";
	}
	/*! Lie probes adapted from CreepJS, https://github.com/abrahamjuliot/creepjs, MIT License, Copyright (c) 2021 abrahamjuliot */
	function abWrong(o, k) {
		return o[k];
	}
	function tampered() {
		var out = [], eng = engineName();
		var frame = new RegExp("^\\s*at " + abWrong.name + "\\b");
		try {
			var f = document.createElement("iframe");
			f.style.display = "none";
			document.body.appendChild(f);
			var ts = f.contentWindow.Function.prototype.toString;
			var lies = function(fn, proto, prop, isGet) {
				var r = [], s = "";
				try {
					s = ts.call(fn);
				} catch (e) {
					return ["tostring"];
				}
				if (!/\{\s*\[native code\]\s*\}\s*$/.test(s)) r.push("src");
				else if (eng === "v8" && s !== "function " + (isGet ? "get " : "") + prop + "() { [native code] }") r.push("name");
				try {
					if ("prototype" in fn || Reflect.ownKeys(fn).length !== 2) r.push("shape");
				} catch (e) {}
				if (isGet) try {
					abWrong(proto, prop);
					r.push("illegal");
				} catch (e) {
					if (!(e instanceof TypeError)) r.push("illegal");
					else if (eng === "v8" && !frame.test(String(e.stack).split("\n")[1] || "")) r.push("frames");
				}
				var pp = Object.getPrototypeOf(fn);
				try {
					Reflect.setPrototypeOf(fn, Object.create(fn));
					Reflect.has(fn, "_" + Math.random());
				} catch (e) {
					r.push("proxy");
				} finally {
					try {
						Object.setPrototypeOf(fn, pp);
					} catch (e) {}
				}
				return r;
			};
			var add = function(name, r) {
				for (var i = 0; i < r.length; i++) out.push(name + ":" + r[i]);
			};
			[
				"userAgent",
				"platform",
				"vendor",
				"languages",
				"hardwareConcurrency",
				"deviceMemory",
				"maxTouchPoints",
				"plugins",
				"webdriver",
				"userAgentData"
			].forEach(function(p) {
				if (Object.prototype.hasOwnProperty.call(navigator, p)) {
					out.push(p + ":own");
					return;
				}
				var d = Object.getOwnPropertyDescriptor(Navigator.prototype, p);
				if (d && d.get) add(p, lies(d.get, Navigator.prototype, p, true));
			});
			var w = window;
			[
				[w.HTMLCanvasElement && HTMLCanvasElement.prototype, "toDataURL"],
				[w.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype, "getImageData"],
				[Date.prototype, "getTimezoneOffset"],
				[w.WebGLRenderingContext && WebGLRenderingContext.prototype, "getParameter"],
				[w.Permissions && Permissions.prototype, "query"],
				[Function.prototype, "toString"]
			].forEach(function(x) {
				if (x[0] && typeof x[0][x[1]] === "function") add(x[1], lies(x[0][x[1]], x[0], x[1], false));
			});
			["width", "height"].forEach(function(p) {
				var sd = Object.getOwnPropertyDescriptor(Screen.prototype, p);
				if (sd && sd.get) add("screen." + p, lies(sd.get, Screen.prototype, p, true));
			});
			var nk = Object.getOwnPropertyNames(Navigator.prototype);
			if (eng !== "jsc" && nk.length > 5 && nk[nk.length - 1] === "webdriver") out.push("webdriver:order");
			f.remove();
		} catch (e) {}
		return out.slice(0, 20);
	}
	// src/probes/extra.ts
	/*! Consistency checks ported from Cap, https://github.com/tiagozip/cap, Apache License 2.0 */
	function native(f) {
		try {
			return /\{\s*\[native code\]\s*\}/.test(Function.prototype.toString.call(f));
		} catch (e) {
			return true;
		}
	}
	function attempt(f, fallback) {
		try {
			return f();
		} catch (e) {
			return fallback;
		}
	}
	function tzDrift() {
		var m = /(\d+)\/(\d+)\/(\d+) (\d+):(\d+):(\d+)/.exec(new DOMParser().parseFromString("", "text/html").lastModified);
		if (!m) return null;
		var n = /* @__PURE__ */ new Date();
		return Math.round((Date.UTC(+m[3], +m[1] - 1, +m[2], +m[4], +m[5], +m[6]) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours(), n.getMinutes(), n.getSeconds())) / 6e4);
	}
	function libc() {
		return new Promise(function(resolve) {
			var track, t;
			function done(v) {
				clearTimeout(t);
				try {
					if (track) track.stop();
				} catch (x) {}
				resolve(v);
			}
			t = setTimeout(function() {
				done(null);
			}, 800);
			try {
				var c = document.createElement("canvas");
				if (!c.captureStream) {
					done(null);
					return;
				}
				track = c.captureStream().getVideoTracks()[0];
				var h = "1.00000000000000011102230246251565404236316680908203125";
				var f = h + Array(850 - h.length).join("0") + "1";
				track.applyConstraints({ mandatory: { maxWidth: "99999999999" } }).then(function() {
					var w = track.getConstraints().width;
					return track.applyConstraints({ mandatory: { maxAspectRatio: f } }).then(function() {
						var a = track.getConstraints().aspectRatio;
						done([w && typeof w.max === "number" ? w.max : null, a && typeof a.max === "number" ? a.max > 1 : null]);
					});
				}).catch(function() {
					done(null);
				});
			} catch (e) {
				done(null);
			}
		});
	}
	function wordStep() {
		var s = getSelection();
		if (!s || !s.modify) return null;
		var keep = [];
		for (var i = 0; i < s.rangeCount; i++) keep.push(s.getRangeAt(i));
		var p = document.createElement("span");
		p.style.cssText = "position:absolute;left:-9999px;top:-9999px;white-space:pre";
		p.textContent = "abc def";
		document.body.appendChild(p);
		var o = null;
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
	function activeText() {
		var d = document.createElement("div");
		d.style.setProperty("color-scheme", "light", "important");
		d.style.setProperty("color", "ActiveText", "important");
		document.body.appendChild(d);
		var c = getComputedStyle(d).color;
		d.remove();
		return [c, matchMedia("(forced-colors: active)").matches];
	}
	function injectedGlobals() {
		var f = document.createElement("iframe");
		f.style.display = "none";
		document.body.appendChild(f);
		try {
			var w = f.contentWindow, k = Object.getOwnPropertyNames(w), i = k.lastIndexOf("webkitResolveLocalFileSystemURL"), o = [];
			if (i < 0) return null;
			for (var j = i + 1; j < k.length && o.length < 12; j++) {
				var n = k[j], v = null;
				if (n === "chrome") continue;
				try {
					v = w[n];
				} catch (e) {}
				if (typeof v === "function" && native(v)) continue;
				o.push(n.slice(0, 40));
			}
			return o;
		} finally {
			f.remove();
		}
	}
	function descriptors() {
		var dg = [], sd = [], gd = Object.getOwnPropertyDescriptor, gn = Object.getOwnPropertyNames;
		try {
			if (gn(screen).length) sd.push("screen");
		} catch (e) {}
		try {
			if (gn(navigator).length) sd.push("navigator");
		} catch (e) {}
		try {
			if (gd(document, "createElement")) sd.push("createElement");
		} catch (e) {}
		try {
			var l = gd(Navigator.prototype, "languages");
			if (l && (!l.get || "value" in l || l.set)) sd.push("languages");
		} catch (e) {}
		try {
			if (new Event("x").isTrusted !== false) dg.push("isTrusted");
		} catch (e) {}
		try {
			if (typeof window.objectToInspect !== "undefined") dg.push("objectToInspect");
		} catch (e) {}
		try {
			var fr = document.createElement("iframe");
			fr.style.display = "none";
			document.body.appendChild(fr);
			try {
				var w = fr.contentWindow, ts = w.Function.prototype.toString, g = gd(w.Navigator.prototype, "hardwareConcurrency").get, bad = false;
				delete w.Function;
				delete w.Object;
				try {
					ts.call(g);
				} catch (e) {
					bad = true;
				}
				if (bad) sd.push("toStringProxy");
			} finally {
				fr.remove();
			}
		} catch (e) {}
		return {
			dg,
			sd
		};
	}
	function intercepted() {
		var en = performance.getEntriesByType("navigation")[0];
		return !!en && en.nextHopProtocol === "" && en.transferSize > 0 && (en.deliveryType || "") === "" && en.workerStart === 0;
	}
	function juggler() {
		if (typeof window.mozInnerScreenX !== "number") return null;
		try {
			var w = new Worker("chrome://juggler/content");
			try {
				w.terminate();
			} catch (e) {}
			return true;
		} catch (e) {
			return false;
		}
	}
	var vcNow = null;
	var vcSince = 0;
	var vcOn = false;
	function voices() {
		if (vcOn) return;
		vcOn = true;
		try {
			var s = speechSynthesis;
			var f = function() {
				var v = s.getVoices();
				if (!v.length) return;
				var g = 0;
				for (var i = 0; i < v.length; i++) if (/^Google /.test(v[i].name)) g++;
				if (!vcNow || vcNow[0] !== v.length || vcNow[1] !== g) {
					vcNow = [v.length, g];
					vcSince = performance.now();
				}
			};
			f();
			s.addEventListener("voiceschanged", f);
		} catch (e) {}
	}
	function voiceList() {
		return vcNow ? [
			vcNow[0],
			vcNow[1],
			Math.round(performance.now() - vcSince)
		] : null;
	}
	function shader() {
		var c = document.createElement("canvas").getContext("webgl");
		if (!c) return null;
		var o = {
			r_: null,
			t_: null
		};
		try {
			var x = c.getExtension("WEBGL_debug_renderer_info");
			o.r_ = x ? String(c.getParameter(x.UNMASKED_RENDERER_WEBGL)).slice(0, 120) : null;
			var ds = c.getExtension("WEBGL_debug_shaders");
			if (ds) {
				var s = c.createShader(c.VERTEX_SHADER);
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
	function cdpName() {
		var k = 0, m = "This message is part of a browser check and is safe to ignore.";
		var X = class extends Error {
			get name() {
				k++;
				return "Error";
			}
		};
		for (var j = 0; j < 3; j++) console.debug(new X(m));
		return k > 6 && (typeof window.chrome !== "undefined" || !!navigator.userAgentData);
	}
	function stubRuntime() {
		var w = window, r = w.chrome && w.chrome.runtime, m = r && r.sendMessage;
		return typeof m === "function" && Object.prototype.hasOwnProperty.call(m, "prototype");
	}
	var STACKS = [
		"sans-serif",
		"serif",
		"monospace",
		"Arial",
		"'Times New Roman'",
		"'Courier New'",
		"'Segoe UI'",
		"'SF Pro Text'",
		"'Helvetica Neue'",
		"'Ubuntu'",
		"'DejaVu Sans'",
		"'Roboto'",
		"Tahoma",
		"Calibri",
		"'Cantarell'",
		"'Liberation Sans'",
		"'Noto Sans'"
	];
	function fontWidths() {
		var sp = document.createElement("span");
		sp.style.cssText = "position:absolute;left:-9999px;top:-9999px;font-size:72px;white-space:nowrap";
		sp.textContent = "mmmmmmmmmmlli WwWwGg @#Xj";
		document.body.appendChild(sp);
		var out = [];
		for (var i = 0; i < STACKS.length; i++) {
			sp.style.fontFamily = STACKS[i];
			out.push(Math.round(sp.getBoundingClientRect().width * 100) / 100);
		}
		sp.style.fontFamily = "'zxqv missing font'";
		var fm = Math.round(sp.getBoundingClientRect().width * 100) / 100;
		document.body.removeChild(sp);
		return {
			fw: out,
			fm
		};
	}
	var MARKS = [
		[
			"cic_active",
			"#claude-agent-glow-border,#claude-agent-stop-container,#claude-phantom-cursor,#claude-cursor-layer",
			null
		],
		[
			"cic_shared",
			"#claude-static-indicator-container",
			null
		],
		[
			"browser_use",
			"#browser-use-debug-highlights,[data-browser-use-highlight],[data-browser-use-interaction-highlight],[data-browser-use-coordinate-highlight],#playwright-highlight-container,[browser-user-highlight-id],#browser-use-demo-panel",
			["__browserUseDemoPanelLoaded"]
		],
		[
			"cic_legacy",
			"#claude-agent-animation-styles",
			null
		],
		[
			"codex",
			"#codex-agent-overlay-root,#codex-browser-sidebar-comments-root",
			null
		],
		[
			"browserflow",
			"#browserflow-container,.browserflow-container",
			null
		],
		[
			"thunderbit",
			"#thunderbit-crx-scout-overlay,#thunderbit-crx-side-bar",
			null
		],
		[
			"fellou",
			"#eko-highlight-container",
			[
				"__FELLOU_TAB_ID__",
				"FELLOU_PARTITION",
				"FELLOU_WEBVIEW_PRELOAD_PATH"
			]
		],
		[
			"stagehand",
			"#__v3_cursor_overlay__,[data-stagehand-mask]",
			["__stagehandV3__", "__stagehandV3Injected"]
		],
		[
			"twocaptcha",
			"head > captcha-widgets",
			["registerCaptchaWidget", "isCaptchaWidgetRegistered"]
		],
		[
			"comet",
			"#pplx-agent-overlay-stop-button",
			null
		],
		[
			"genspark",
			"#genspark-float-bar,#gs-overlay-cursor-style",
			["navigator.genspark"]
		],
		[
			"sigma",
			null,
			["__SIGMA__"]
		],
		[
			"manus",
			"#manus-action-mask-host",
			["__manusOriginalPostMessage"]
		],
		[
			"antigravity",
			"html[data-jetski-tab-id]",
			null
		],
		[
			"cursor",
			null,
			["__cursorDialogConfig"]
		],
		[
			"rtrvr",
			"[rtrvr-mw-host-id],html[rtrvr-mw-busy]",
			null
		],
		[
			"rtrvr_installed",
			"html[rtrvr-mw-ready]",
			["__RTRVR_MAIN_WORLD_INITIALIZED__"]
		],
		[
			"harpa_installed",
			"html > __hrp__",
			["__hrp_globals"]
		],
		[
			"monica",
			"#monica-action-mask-host",
			null
		],
		[
			"monica_installed",
			"#monica-content-root",
			null
		],
		[
			"sider",
			"#sider-agent-glow-border",
			null
		],
		[
			"sider_installed",
			"chatgpt-sidebar",
			null
		],
		[
			"maxai_installed",
			"#USE_CHAT_GPT_AI_ROOT,max-ai-minimum-app",
			["__MAXAI__EXTENSION__VERSION__"]
		],
		[
			"nova_act",
			"[nova-act-id]",
			null
		],
		[
			"agentql",
			"[tf623_id]",
			null
		],
		[
			"hyperagent",
			null,
			["__hyperagent_getScrollableElementXpaths", "__hyperagent_collectBoundingBoxes"]
		],
		[
			"agent_browser",
			"[data-agent-browser-located],#__agent_browser_annotations__,agent-browser-recording-cursor,[data-__ab-ci]",
			null
		],
		[
			"do_browser",
			"#redo-active-glow,#redo-active-glow-style",
			["__redoGlowState"]
		],
		[
			"nanobrowser",
			"[data-nanobrowser-border]",
			null
		],
		[
			"dassi",
			"#dassi-neon-overlay-root",
			null
		],
		[
			"kimi",
			"#kimi-webbridge-agent-visuals,link[data-wb-cursor]",
			["__kimiWebBridgeVisuals"]
		],
		[
			"magnitude",
			"style[data-cursor-effects],style[data-type-effects]",
			["__mouseEffectsInitialized", "__typeEffectsInitialized"]
		],
		[
			"lavague",
			".lavague-highlight",
			null
		],
		[
			"kernel",
			null,
			["__kernelEventInjected"]
		],
		[
			"skyvern",
			"[data-skyvern-otp-box],#boundingBoxContainer",
			[
				"GlobalSkyvernFrameIndex",
				"globalDomDepthMap",
				"globalParsedElementCounter"
			]
		]
	];
	var MARK_ATTRS = {
		"data-__ab-ci": "agent_browser",
		"nova-act-id": "nova_act",
		"tf623_id": "agentql",
		"rtrvr-mw-host-id": "rtrvr",
		"rtrvr-mw-busy": "rtrvr",
		"data-nanobrowser-border": "nanobrowser",
		"data-jetski-tab-id": "antigravity"
	};
	var seen = [];
	function mark(c) {
		if (seen.indexOf(c) < 0) seen.push(c);
	}
	function scan(root) {
		for (var i = 0; i < MARKS.length; i++) {
			var m = MARKS[i];
			if (seen.indexOf(m[0]) >= 0) continue;
			try {
				var sel = m[1], g = m[2];
				if (sel && (root.matches && root.matches(sel) || root.querySelector && root.querySelector(sel)) || g && g.some(function(k) {
					return k.indexOf("navigator.") === 0 ? k.slice(10) in navigator : k in window;
				})) mark(m[0]);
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
	var lcP = null;
	function watchMarks() {
		try {
			lcP = libc();
			voices();
		} catch (e) {}
		try {
			scan(document);
		} catch (e) {}
		try {
			new MutationObserver(function(rs) {
				for (var i = 0; i < rs.length; i++) {
					var r = rs[i];
					if (r.type === "attributes") {
						if (r.attributeName && Object.prototype.hasOwnProperty.call(MARK_ATTRS, r.attributeName)) mark(MARK_ATTRS[r.attributeName]);
						continue;
					}
					for (var j = 0; j < r.addedNodes.length; j++) if (r.addedNodes[j].nodeType === 1) scan(r.addedNodes[j]);
				}
			}).observe(document.documentElement, {
				childList: true,
				subtree: true,
				attributes: true,
				attributeFilter: Object.keys(MARK_ATTRS)
			});
		} catch (e) {}
	}
	function extra() {
		var n = navigator;
		var d = attempt(descriptors, {
			dg: [],
			sd: []
		});
		var f = attempt(fontWidths, {
			fw: [],
			fm: 0
		});
		comet();
		scan(document);
		voices();
		var x = {
			tzd_: attempt(tzDrift, null),
			tzn_: (/* @__PURE__ */ new Date()).getTimezoneOffset(),
			lc_: null,
			ws_: attempt(wordStep, null),
			atx_: attempt(activeText, null),
			ig_: attempt(injectedGlobals, null),
			dg_: d.dg,
			sd_: d.sd,
			doc_: attempt(intercepted, false),
			jug_: attempt(juggler, null),
			ext_: attempt(function() {
				var e = screen.isExtended;
				return e === void 0 ? null : !!e;
			}, null),
			inner_: [window.innerWidth | 0, window.innerHeight | 0],
			dpr_: window.devicePixelRatio || 0,
			vc_: voiceList(),
			shd_: attempt(shader, null),
			cdpn_: attempt(cdpName, false),
			rt_: attempt(stubRuntime, false),
			lg1_: attempt(function() {
				var l = n.languages || [];
				return l.length === 0 || l[0] === n.language;
			}, true),
			fw_: f.fw,
			fm_: f.fm,
			ha_: htmlAttrs(),
			asp_: attempt(function() {
				return !native(Element.prototype.attachShadow);
			}, false),
			ag_: seen
		};
		return Promise.all([Promise.race([lcP || libc(), timeout(1e3)]).then(function(v) {
			x.lc_ = v;
		})]).then(function() {
			return x;
		}, function() {
			return x;
		});
	}
	function htmlAttrs() {
		return attempt(function() {
			var at = document.documentElement.attributes, a = [];
			for (var i = 0; i < at.length && a.length < 16; i++) a.push(String(at[i].name).slice(0, 48));
			return a;
		}, []);
	}
	function settle(x) {
		if (!x) return;
		comet();
		try {
			scan(document);
		} catch (e) {}
		x.ha_ = htmlAttrs();
		x.ag_ = seen.slice();
		x.vc_ = voiceList();
	}
	// src/signals.ts
	function collect() {
		var n = navigator, uad = n.userAgentData, w = window;
		var ifr = iframeView();
		var s = {
			ua_: n.userAgent,
			uad_: !!uad,
			brands_: uad && uad.brands ? uad.brands.map(function(b) {
				return {
					brand_: b.brand,
					version_: b.version
				};
			}) : [],
			mob_: !!(uad && uad.mobile),
			plat_: uad && uad.platform || n.platform || "",
			wd_: !!n.webdriver,
			langs_: Array.prototype.slice.call(n.languages || []),
			plugins_: n.plugins ? n.plugins.length : 0,
			hwc_: n.hardwareConcurrency || 0,
			tz_: (function() {
				try {
					return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
				} catch (e) {
					return "";
				}
			})(),
			outer_: [window.outerWidth | 0, window.outerHeight | 0],
			scr_: [screen.width | 0, screen.height | 0],
			glr_: glRenderer(),
			glh_: (function() {
				try {
					var c = document.createElement("canvas");
					c.width = 64;
					c.height = 64;
					var g = c.getContext("webgl", {
						antialias: true,
						preserveDrawingBuffer: true
					});
					return g ? renderHash(g) : "";
				} catch (e) {
					return "";
				}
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
			ftr_: [
				"CompressionStream",
				"Navigation",
				"Highlight"
			].every(function(k) {
				return typeof w[k] === "function";
			}),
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
			h264_: (function() {
				try {
					var v = document.createElement("video");
					return v.canPlayType ? v.canPlayType("video/mp4; codecs=\"avc1.42E01E\"") : "";
				} catch (e) {
					return "";
				}
			})(),
			tamp_: tampered(),
			papi_: platformAPIs(),
			plg_: pluginInfo(),
			tick_: timerStep(),
			loc_: (function() {
				try {
					return Intl.DateTimeFormat().resolvedOptions().locale || "";
				} catch (e) {
					return "";
				}
			})(),
			proc_: typeof w.process === "object" && w.process !== null && !!w.process.versions,
			brave_: typeof n.brave === "object",
			ddg_: typeof n.duckduckgo === "object",
			pdf_: typeof n.pdfViewerEnabled === "boolean" ? n.pdfViewerEnabled : null,
			tzo_: (function() {
				var y = (/* @__PURE__ */ new Date()).getFullYear();
				return [new Date(y, 0, 1, 12).getTimezoneOffset(), new Date(y, 6, 1, 12).getTimezoneOffset()];
			})(),
			wdtype_: typeof n.webdriver
		};
		var extra$1 = Promise.all([
			permsGranted().then(function(k) {
				s.perms_ = k;
			}),
			webgpuFallback().then(function(fb) {
				s.gpufb_ = fb;
			}),
			highEntropy(uad).then(function(h) {
				s.he_ = h;
			}),
			extra().then(function(x) {
				s.x_ = x;
			})
		]);
		if (w.Notification && n.permissions && n.permissions.query) return Promise.all([extra$1, Promise.race([n.permissions.query({ name: "notifications" }), timeout(1500)]).then(function(p) {
			s.ntf_ = !!p && Notification.permission === "denied" && p.state === "prompt";
		}, function() {})]).then(function() {
			return s;
		});
		return extra$1.then(function() {
			return s;
		});
	}
	function bindOf(s) {
		return [
			s.ua_,
			s.glr_,
			s.glh_,
			s.tz_,
			s.langs_.join(","),
			s.hwc_,
			s.scr_[0] + "x" + s.scr_[1],
			s.outer_[0] + "x" + s.outer_[1],
			s.evl_,
			s.pl_,
			s.mtp_,
			s.loc_,
			s.arch_,
			s.eng_
		].join("|");
	}
	// src/behavior.ts
	/*! Pointer and key trace ported from Cap, https://github.com/tiagozip/cap, Apache License 2.0 */
	var tsGet;
	try {
		tsGet = (Object.getOwnPropertyDescriptor(Event.prototype, "timeStamp") || {}).get;
	} catch (e) {}
	var origin = 0;
	var started = false;
	var moves = [];
	var keys = [];
	var open = {};
	var recent = [];
	var n = [
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0
	];
	var lastKey = -1e400;
	var shift = false;
	var lastInput = -1e400;
	var lastScroll = -1e400;
	var us = -1;
	var sx = 0;
	var sy = 0;
	var act = null;
	var press = null;
	var vis = -1;
	var actLast = -1;
	var PT = {
		mouse: 0,
		pen: 1,
		touch: 2
	};
	function rel(t) {
		return Math.max(0, Math.round((t - origin) * 10) / 10);
	}
	function r1$1(x) {
		return Math.round(x * 10) / 10;
	}
	function r2(x) {
		return Math.round(x * 100) / 100;
	}
	function ptype(e) {
		return Object.prototype.hasOwnProperty.call(PT, e.pointerType) ? PT[e.pointerType] : 0;
	}
	function hidden() {
		return document.visibilityState === "hidden" ? 1 : 0;
	}
	function touched(t) {
		recent.push(rel(t));
		if (recent.length > 16) recent.shift();
	}
	function activate(a) {
		act = a;
		actLast = -1;
		for (var i = 0; i < recent.length; i++) if (recent[i] < a.t_ - 100 && recent[i] > actLast) actLast = recent[i];
	}
	function judgeScroll(t) {
		if (!(t - lastInput < 1e3 || t - origin < 1e3)) {
			n[7]++;
			us = rel(t);
		}
	}
	function scrolled(t) {
		var x = window.scrollX, y = window.scrollY;
		if (x === sx && y === sy) return;
		sx = x;
		sy = y;
		if (t - lastScroll > 150) judgeScroll(t);
		lastScroll = t;
	}
	function on(target, type, f) {
		target.addEventListener(type, function(e) {
			try {
				if (tsGet) tsGet.call(e);
			} catch (x) {
				return;
			}
			f(e);
		}, {
			capture: true,
			passive: true
		});
	}
	function begin() {
		if (started) return;
		started = true;
		origin = performance.now();
		sx = window.scrollX;
		sy = window.scrollY;
		on(window, "pointermove", function(e) {
			if (!e.isTrusted) return;
			if (e.pointerType === "touch" || e.pointerType === "pen") lastInput = e.timeStamp;
			scrolled(e.timeStamp);
			n[4]++;
			touched(e.timeStamp);
			var c = 1;
			try {
				c = e.getCoalescedEvents ? e.getCoalescedEvents().length : 1;
			} catch (x) {}
			moves.push([
				rel(e.timeStamp),
				r2(e.clientX),
				r2(e.clientY),
				Math.min(c, 1e3),
				ptype(e)
			]);
			if (moves.length > 320) moves.shift();
		});
		on(window, "pointerdown", function(e) {
			if (!e.isTrusted) return;
			n[6]++;
			scrolled(e.timeStamp);
			lastInput = e.timeStamp;
			touched(e.timeStamp);
		});
		on(window, "click", function(e) {
			if (!e.isTrusted) n[0]++;
		});
		on(window, "keydown", function(e) {
			if (!e.isTrusted) {
				n[1]++;
				return;
			}
			touched(e.timeStamp);
			lastInput = e.timeStamp;
			scrolled(e.timeStamp);
			lastKey = e.timeStamp;
			if (e.key === "Shift") shift = true;
			if (e.repeat || e.isComposing) return;
			if (e.shiftKey && !shift && e.key && e.key.length === 1 && e.key !== e.key.toLowerCase()) n[10]++;
			n[5]++;
			var k = [rel(e.timeStamp), -1];
			keys.push(k);
			if (keys.length > 64) keys.shift();
			open[e.code || e.key] = k;
		});
		on(window, "keyup", function(e) {
			if (!e.isTrusted) return;
			if (e.key === "Shift") shift = false;
			var id = e.code || e.key, k = open[id];
			if (!k) return;
			delete open[id];
			k[1] = Math.min(6e4, r1$1(rel(e.timeStamp) - k[0]));
		});
		on(window, "wheel", function(e) {
			if (!e.isTrusted) return;
			n[2]++;
			lastInput = e.timeStamp;
			scrolled(e.timeStamp);
			touched(e.timeStamp);
		});
		on(window, "scroll", function(e) {
			var t = e.timeStamp, moved = window.scrollX !== sx || window.scrollY !== sy;
			sx = window.scrollX;
			sy = window.scrollY;
			if (moved && t - lastScroll > 150) judgeScroll(t);
			lastScroll = t;
		});
		on(window, "paste", function() {
			n[3]++;
		});
		on(window, "input", function(e) {
			if (!e.isTrusted) {
				n[9]++;
				return;
			}
			if (e.inputType === "insertText" && !e.isComposing && e.timeStamp - lastKey > 50) n[8]++;
		});
	}
	function watch(btn) {
		try {
			var io = new IntersectionObserver(function(es) {
				for (var i = 0; i < es.length; i++) if (es[i].isIntersecting && vis < 0) {
					vis = rel(es[i].time);
					io.disconnect();
				}
			});
			io.observe(btn);
		} catch (e) {
			vis = rel(performance.now());
		}
		function pressAt(e) {
			var r = btn.getBoundingClientRect();
			return {
				k_: 0,
				tr_: e.isTrusted ? 1 : 0,
				hid_: hidden(),
				pt_: ptype(e),
				t_: rel(e.timeStamp),
				u_: -1,
				x_: r1$1(e.clientX),
				y_: r1$1(e.clientY),
				cx_: r1$1(e.clientX - (r.left + r.width / 2)),
				cy_: r1$1(e.clientY - (r.top + r.height / 2)),
				w_: r1$1(r.width),
				h_: r1$1(r.height),
				sox_: r1$1(e.screenX - e.clientX),
				soy_: r1$1(e.screenY - e.clientY),
				cw_: r1$1(Math.min(1e4, e.width || 0)),
				ch_: r1$1(Math.min(1e4, e.height || 0)),
				pr_: Math.max(0, Math.min(1, e.pressure || 0))
			};
		}
		on(btn, "pointerdown", function(e) {
			if (e.button === 0) press = pressAt(e);
		});
		on(btn, "pointerup", function(e) {
			if (press && press.u_ < 0) press.u_ = rel(e.timeStamp);
			if (press && !e.isTrusted) press.tr_ = 0;
		});
		on(btn, "click", function(e) {
			var t = rel(e.timeStamp);
			if (press && t - press.t_ < 5e3) {
				if (!e.isTrusted) press.tr_ = 0;
				activate(press);
			} else if (!(act && act.k_ === 1 && t - act.t_ < 1e3)) activate({
				k_: 2,
				tr_: e.isTrusted ? 1 : 0,
				hid_: hidden(),
				t_: t,
				u_: -1
			});
			press = null;
		});
		on(btn, "keydown", function(e) {
			if (e.target !== btn || e.repeat || e.key !== "Enter" && e.key !== " ") return;
			var a = {
				k_: 1,
				tr_: e.isTrusted ? 1 : 0,
				hid_: hidden(),
				t_: rel(e.timeStamp),
				u_: -1
			};
			activate(a);
			var code = e.code || e.key;
			var up = function(v) {
				if ((v.code || v.key) !== code) return;
				a.u_ = rel(v.timeStamp);
				window.removeEventListener("keyup", up, true);
			};
			window.addEventListener("keyup", up, true);
		});
	}
	function resolution() {
		var best = 1e400, deadline = Date.now() + 5;
		for (var j = 0; j < 3 && Date.now() < deadline; j++) {
			var p = performance.now(), q = p;
			while (q === p && Date.now() < deadline) q = performance.now();
			if (q > p) best = Math.min(best, q - p);
		}
		return isFinite(best) ? Math.min(1e3, r1$1(best * 1e3) / 1e3) : 1e3;
	}
	function trace() {
		var a = act;
		var fs = 0;
		try {
			fs = document.fullscreenElement ? 1 : 0;
		} catch (e) {}
		var fine = 0;
		try {
			fine = matchMedia("(pointer: fine)").matches ? 1 : 0;
		} catch (e) {}
		return {
			v_: 1,
			res_: resolution(),
			now_: rel(performance.now()),
			vis_: vis >= 0 ? vis : -1,
			last_: a ? actLast : -1,
			us_: us,
			env_: [
				window.innerWidth,
				window.innerHeight,
				r1$1(window.devicePixelRatio || 1),
				fine,
				fs,
				window.outerHeight - window.innerHeight,
				window.screenX || 0,
				window.screenY || 0
			],
			n_: n.slice(),
			m_: moves.slice(),
			k_: keys.slice(),
			a_: a
		};
	}
	// src/main.ts
	begin();
	watchMarks();
	var T0 = performance.now();
	const VERIFY = "/.bebbanburg/verify";
	const ERROR = "/.bebbanburg/e";
	const RELOADS = "ab-reloads";
	const PASSES = "ab-passes";
	var L = null;
	function tr(k, en) {
		if (!L) try {
			var m = document.querySelector("meta[name=\"ab-l\"]");
			L = m ? JSON.parse(m.content) : {};
		} catch (e) {
			L = {};
		}
		return L && L[k] || en;
	}
	const FAILED = tr("failed", "We couldn't verify your browser. If this keeps happening, try another browser or disable automation extensions.");
	const SLOW = tr("slow", "Still checking. Slower devices can take up to a minute.");
	const OFFLINE = tr("offline", "Couldn't reach the server. Check your connection, then reload the page.");
	const STUCK = tr("stuck", "This is taking too long. Please reload the page.");
	const BUSY = tr("busy", "The site is very busy right now. Please try again in a minute.");
	const LOOP = tr("loop", "The check keeps starting over. Please try another browser, or send the reference below to the site owner.");
	const COOKIES = tr("cookies", "Your browser is blocking cookies, so the check can't remember that you passed. Allow cookies for this site, then reload the page.");
	function meta(name) {
		return document.querySelector("meta[name=\"" + name + "\"]").content;
	}
	var token = meta("ab-token");
	var diff = parseInt(meta("ab-diff"), 10) || 0;
	var box = document.getElementById("box");
	var msg = document.getElementById("msg");
	var alertBox = document.getElementById("alert");
	var slowT;
	var deadT;
	var dead = false;
	function stopTimers() {
		clearTimeout(slowT);
		clearTimeout(deadT);
	}
	function fail(t, ref, late) {
		stopTimers();
		box.className = "box err";
		var text = t + (ref ? "\n" + tr("ref", "Reference:") + " " + ref : "");
		if (alertBox) msg.setAttribute("aria-live", "off");
		msg.textContent = text;
		if (alertBox && !late) alertBox.textContent = text;
	}
	function report(stage, t) {
		fail(t);
		try {
			fetch(ERROR, {
				method: "POST",
				credentials: "same-origin",
				body: stage
			}).then(function(r) {
				return r.ok ? r.text() : "";
			}).then(function(ref) {
				if (ref) fail(t, ref, true);
			}, function() {});
		} catch (e) {}
	}
	function reload() {
		try {
			var v = JSON.parse(sessionStorage.getItem(RELOADS) || "null"), n = v && Date.now() - v.t < 3e5 ? v.n : 0;
			if (n >= 2) {
				sessionStorage.removeItem(RELOADS);
				report("reload-loop", LOOP);
				return;
			}
			sessionStorage.setItem(RELOADS, JSON.stringify({
				n: n + 1,
				t: Date.now()
			}));
		} catch (e) {}
		location.reload();
	}
	function done(ret) {
		stopTimers();
		try {
			sessionStorage.removeItem(RELOADS);
			var v = JSON.parse(sessionStorage.getItem(PASSES) || "null"), n = v && Date.now() - v.t < 3e5 ? v.n : 0;
			if (n >= 2) {
				sessionStorage.removeItem(PASSES);
				report("pass-loop", COOKIES);
				return;
			}
			sessionStorage.setItem(PASSES, JSON.stringify({
				n: n + 1,
				t: v && n ? v.t : Date.now()
			}));
		} catch (e) {}
		location.replace(ret || "/");
	}
	function watchdog() {
		stopTimers();
		dead = false;
		slowT = setTimeout(function() {
			msg.textContent = SLOW;
		}, 8e3);
		deadT = setTimeout(function() {
			dead = true;
			report("timeout", STUCK);
		}, 9e4);
	}
	function claims(tok) {
		try {
			var p = tok.slice(0, tok.lastIndexOf(".")).replace(/-/g, "+").replace(/_/g, "/");
			while (p.length % 4) p += "=";
			return JSON.parse(atob(p)) || {};
		} catch (e) {
			return {};
		}
	}
	var NET = {};
	function wait(ms) {
		return new Promise(function(r) {
			setTimeout(r, ms);
		});
	}
	function post(body, tries) {
		return fetch(VERIFY, {
			method: "POST",
			credentials: "same-origin",
			headers: { "Content-Type": "application/json" },
			body
		}).then(function(resp) {
			if (resp.status === 503 && tries < 3) return wait(5e3 * (tries + 1)).then(function() {
				return post(body, tries + 1);
			});
			return resp.json().then(function(j) {
				return {
					status: resp.status,
					j
				};
			}, function() {
				return {
					status: resp.status,
					j: null
				};
			});
		}, function() {
			throw NET;
		});
	}
	function puzzle(tok) {
		var c = claims(tok);
		return c.p && c.x && c.m ? {
			x: c.x,
			m: c.m,
			p: c.p
		} : null;
	}
	var bar = document.querySelector(".bar i");
	var still = (function() {
		try {
			return matchMedia("(prefers-reduced-motion: reduce)").matches;
		} catch (e) {
			return false;
		}
	})();
	function progress(f) {
		if (!bar) return;
		bar.style.animation = "none";
		bar.style.transform = "none";
		bar.style.transition = still ? "none" : "width .2s";
		bar.style.width = Math.min(95, Math.round(10 + f * 85)) + "%";
	}
	function r1(x) {
		return Math.round(x * 10) / 10;
	}
	function verify(tok, nonce) {
		var t0 = performance.now(), collected = 0, solved = 0;
		return Promise.all([collect().then(function(s) {
			collected = performance.now() - t0;
			return s;
		}), solve(nonce, diff, puzzle(tok), progress).then(function(p) {
			solved = performance.now() - t0;
			return p;
		})]).then(function(r) {
			var s = r[0], pow = r[1];
			s.w_ = pow.w;
			s.aerr_ = autoErr();
			s.inp_ = sawInput();
			var ua = navigator.userActivation;
			s.act_ = !!(ua && ua.hasBeenActive);
			s.bh_ = trace();
			settle(s.x_);
			s.rs_ = seededRender(nonce);
			try {
				s.css_ = typeof __abc === "function" ? String(__abc()) : "";
			} catch (e) {
				s.css_ = "";
			}
			var tp = performance.now(), probe = "";
			try {
				probe = typeof __abp === "function" ? String(__abp(bindOf(s))) : "";
			} catch (e) {}
			s.tm_ = [
				r1(collected),
				r1(solved),
				r1(performance.now() - tp),
				r1(performance.now() - T0)
			];
			var body = {
				t_: tok,
				c_: pow.counter,
				k_: pow.key || "",
				s_: s,
				p_: probe
			};
			return post(JSON.stringify(body), 0);
		});
	}
	function handle(a) {
		var j = a.j;
		if (j && j.ok) {
			done(j.return);
			return;
		}
		if (dead) return;
		if (j && j.nc) {
			fail(COOKIES, j.ref);
			return;
		}
		if (j && j.button) {
			offerContinue(j.button, j.probe || "");
			return;
		}
		if (j && j.retry) {
			reload();
			return;
		}
		if (!j) {
			report("reply", FAILED);
			return;
		}
		if (j.busy) {
			fail(BUSY);
			return;
		}
		fail(FAILED, j.ref);
	}
	function run(tok, nonce) {
		watchdog();
		verify(tok, nonce).then(handle, function(e) {
			if (dead) return;
			if (e === NET) report("network", OFFLINE);
			else report("script", FAILED);
		});
	}
	function offerContinue(tok2, probe) {
		stopTimers();
		if (probe) try {
			var sc = document.createElement("script");
			sc.text = probe;
			(document.head || document.documentElement).appendChild(sc);
		} catch (e) {}
		box.className = "box err";
		msg.textContent = tr("more", "One more step: please confirm you're a person.");
		var b = document.createElement("button");
		b.type = "button";
		b.textContent = tr("cont", "Continue");
		b.style.cssText = "margin-top:12px;padding:8px 20px;font:inherit;border-radius:6px;border:1px solid var(--muted);background:var(--accent);color:var(--bg);cursor:pointer";
		box.appendChild(b);
		watch(b);
		b.focus();
		b.addEventListener("click", function() {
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
		if (!nonce) {
			report("script", tr("broken", "Something went wrong. Please reload."));
			return;
		}
		run(token, nonce);
	}
	start();
})();
