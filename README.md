# challenge

The in-browser check behind [Bebbanburg](https://github.com/bebbanburg/bebbanburg):
TypeScript that collects browser signals, solves a small proof of work in a worker,
and posts the result. No WebAssembly. Every install serves its own copy, and the copy changes daily.

## How each install gets its own copy

Every key the script sends ends in `_` in the source (`ua_`, `w_`, `tamp_`, ...).
`challenge.New(seed)` runs the committed bundle through esbuild's Go API, renames
each of those keys to a name drawn from the seed, and minifies the result. The same
`Build` maps a submission back to plain names:

```go
b, _ := challenge.New(seed)   // seed from the install's secret and the date
page := b.JS                  // inline this in the challenge page

if b.Accepts(body) {
	plain, _ := b.Decode(body)  // {"t":..., "s":{"ua":..., "w":{...}}}
}
```

Keys a build did not ship are dropped while decoding, so a solver that forges
submissions against the public source sends nothing the server reads. It has to pull
the names out of each site's script, and do it again after every rotation. Bebbanburg
derives the seed from its secret and the day, and accepts yesterday's copy until
challenges issued under it expire.

`b.Encode(plain)` does the reverse, so a server can push a known-good submission
through its own script names to check itself. `challenge.Keys()` lists every key the
script can send. `New(nil)` keeps the plain names, for tests and debugging.

## Layout

| Path | What it is |
|---|---|
| `src/main.ts` | Reads the token, runs the checks and the proof of work, posts, handles the reply |
| `src/signals.ts` | Builds the payload |
| `src/worker.ts` | Proof of work (PBKDF2 through WebCrypto, SHA-256 hashcash where WebCrypto is missing) and the worker-side signals; shipped to the worker as source text |
| `src/behavior.ts` | Pointer and key trace for the Continue press |
| `src/probes/` | Automation traces, lie detection on patched natives, device, GPU and consistency checks |
| `dist/challenge.js` | Rolldown build, committed so `go get` needs no Node |
| `challenge.go` | Per-seed renaming and decoding |

## Development

```sh
npm ci
npm run check    # tsc
npm run build    # rolldown, then commit dist/
go test ./...    # set CHALLENGE_CHROME to also run the build in headless Chrome
```

The Chrome test serves a renamed, minified build, waits for its submission and checks
that the proof of work, the worker signals and the lie probes all came through.

## Licenses

MIT. The pointer trace in `src/behavior.ts` and the consistency checks in
`src/probes/extra.ts` are ported from [Cap](https://github.com/tiagozip/cap) at
a2ce595, Apache License 2.0; see `third_party/cap`. The lie probes in `src/probes/lies.ts` are adapted from
[CreepJS](https://github.com/abrahamjuliot/creepjs), MIT License, Copyright (c) 2021
abrahamjuliot; the notice ships inside the built script. The CPU architecture probe
follows [CrowdSec](https://github.com/crowdsecurity/sec-lists), MIT License.
