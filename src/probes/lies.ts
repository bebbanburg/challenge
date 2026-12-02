export function engineName(): string {
  try { (-1).toFixed(-1); } catch (e) {
    var m = String(e && (e as Error).message);
    if (/^toFixed\(\) digits argument/.test(m)) return "v8";
    if (/^precision -1 out of range/.test(m)) return "spidermonkey";
    if (/^toFixed\(\) argument must be/.test(m)) return "jsc";
  }
  return "";
}

/*! Lie probes adapted from CreepJS, https://github.com/abrahamjuliot/creepjs, MIT License, Copyright (c) 2021 abrahamjuliot */

// Getters and natives that stealth tools patch, checked with a fresh
// iframe's Function.prototype.toString:
//  name    - V8 prints a native as "function [get ]name() { [native code] }";
//            a Proxy or bound wrapper prints without the name
//  shape   - natives have exactly own keys length+name and no prototype
//  illegal - a native getter called on the wrong object throws TypeError
//  frames  - (V8) that TypeError's first frame is our caller, not a wrapper
//  proxy   - a Proxy recurses forever through a self-referencing prototype
function abWrong(o: any, k: string): unknown { return o[k]; }

export function tampered(): string[] {
  var out: string[] = [], eng = engineName();
  // Read at runtime: the shipped copy is minified, so the name is not "abWrong".
  var frame = new RegExp("^\\s*at " + abWrong.name + "\\b");
  try {
    var f = document.createElement("iframe");
    f.style.display = "none";
    document.body.appendChild(f);
    var ts = (f.contentWindow as any).Function.prototype.toString as (this: unknown) => string;
    var lies = function (fn: Function, proto: object, prop: string, isGet: boolean): string[] {
      var r: string[] = [], s = "";
      try { s = ts.call(fn); } catch (e) { return ["tostring"]; }
      if (!/\{\s*\[native code\]\s*\}\s*$/.test(s)) r.push("src");
      else if (eng === "v8" && s !== "function " + (isGet ? "get " : "") + prop + "() { [native code] }") r.push("name");
      try { if ("prototype" in fn || Reflect.ownKeys(fn).length !== 2) r.push("shape"); } catch (e) {}
      if (isGet) {
        try { abWrong(proto, prop); r.push("illegal"); } catch (e) {
          if (!(e instanceof TypeError)) r.push("illegal");
          else if (eng === "v8" && !frame.test(String(e.stack).split("\n")[1] || "")) r.push("frames");
        }
      }
      var pp = Object.getPrototypeOf(fn);
      // Reflect.has, not "in": a minifier may drop an unused "in" expression.
      try { Reflect.setPrototypeOf(fn, Object.create(fn)); Reflect.has(fn, "_" + Math.random()); } catch (e) { r.push("proxy"); }
      finally { try { Object.setPrototypeOf(fn, pp); } catch (e) {} }
      return r;
    };
    var add = function (name: string, r: string[]) { for (var i = 0; i < r.length; i++) out.push(name + ":" + r[i]); };
    ["userAgent", "platform", "vendor", "languages", "hardwareConcurrency", "deviceMemory", "maxTouchPoints", "plugins", "webdriver", "userAgentData"].forEach(function (p) {
      if (Object.prototype.hasOwnProperty.call(navigator, p)) { out.push(p + ":own"); return; }
      var d = Object.getOwnPropertyDescriptor(Navigator.prototype, p);
      if (d && d.get) add(p, lies(d.get, Navigator.prototype, p, true));
    });
    var w = window as any;
    ([[w.HTMLCanvasElement && HTMLCanvasElement.prototype, "toDataURL"],
      [w.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype, "getImageData"],
      [Date.prototype, "getTimezoneOffset"],
      [w.WebGLRenderingContext && WebGLRenderingContext.prototype, "getParameter"],
      [w.Permissions && Permissions.prototype, "query"],
      [Function.prototype, "toString"]] as [any, string][]).forEach(function (x) {
      if (x[0] && typeof x[0][x[1]] === "function") add(x[1], lies(x[0][x[1]], x[0], x[1], false));
    });
    ["width", "height"].forEach(function (p) {
      var sd = Object.getOwnPropertyDescriptor(Screen.prototype, p);
      if (sd && sd.get) add("screen." + p, lies(sd.get, Screen.prototype, p, true));
    });
    // Deleting and redefining webdriver moves it to the end of the key list.
    var nk = Object.getOwnPropertyNames(Navigator.prototype);
    // WebKit defines webdriver in a separate IDL file, so only judge V8 and SpiderMonkey.
    if (eng !== "jsc" && nk.length > 5 && nk[nk.length - 1] === "webdriver") out.push("webdriver:order");
    f.remove();
  } catch (e) {}
  return out.slice(0, 20);
}
