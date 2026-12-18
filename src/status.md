# Status

**Measured 2026-12-17.** Scope: the repositories listed in [Where to read the code](code.md), as they
stand today. This page is written from measured facts and links; it copies nothing from a planning
document, promises no dates, and names the evidence for every claim.

## What works today

| Capability | Evidence | Where it runs |
|---|---|---|
| WTP 1 and WTP 2 on the wire, between two independent implementations | 22-cell [interop matrix](https://github.com/getwtp/wayfarer/blob/main/docs/interop-matrix.md), every cell a real transfer or a real refusal over a real socket; no gaps | `interop` CI job, GitHub `ubuntu-latest`, every push and pull request |
| A Rust client that fetches real HTTPS pages | `wayfarer fetch` from [getwtp/http](https://github.com/getwtp/http), TLS and HTTP/1.1 in the client | the repository's own tests and the [quick start](guide.md#from-nothing-to-a-page-in-a-browser) |
| A C program compiled to WASM using the same translator | `wayfetch`, built with clang, driven by a Node host | `c client — clang to WASM` CI job |
| A real page through a service worker, with TLS 1.3 in the worker and request bodies | twenty-seven cases, 260 checks, 41.7 s, on Chromium, Firefox and WebKit; two cases skipped on WebKit with the engine's reason printed, per the [corpus README](https://github.com/getwtp/wayfarer/blob/main/corpus/README.md) | `corpus` CI job, every push and pull request; the recorded run is `node corpus/run.mjs --engines=chromium,firefox,webkit` on `capy-hollis-vm` (Linux x86_64, Node 24.24.0), 2026-12-17, against the pinned `v0.2.0` rewriter asset |
| TLS 1.3 that refuses a peer it never authenticated, and bytes injected ahead of the handshake | two files in [getwtp/wtls](https://github.com/getwtp/wtls/tree/v0.1.3/tests) at `v0.1.3`: `tests/handshake_order.rs` — a server that sends no `Certificate` is refused with alert 116, and one whose chain passes but sends no `CertificateVerify` with alert 40, the client left in `Failed` rather than connected; `tests/record_phase.rs` — before this release an `APPLICATION` record fed before the `ServerHello` was delivered as response data ahead of the real one, past every certificate check, so a relay could prefix any HTTPS response with bytes of its own. Records are now gated by handshake phase: before keys exist only `handshake`, `alert` and the middlebox `change_cipher_spec` are accepted, anything else fatal with alert 10 (`application data before the handshake has keys`) and the session left in `Failed` | `cargo test` in `getwtp/wtls`, and the two pins that name `v0.1.3` (`d344f6b`): `browser/fetch-wtls.mjs` in `getwtp/wayfarer` and `wasm-pins.json` in `getwtp/demo-proxy` |
| How much of the real web that path carries | first live baseline: **34 of 51 origins loaded and contained in the prefix; 43 loaded at all; every failure owned**; dated 2026-12-15 in [design 004](https://github.com/getwtp/wayfarer/blob/main/docs/design/004-corpus-and-attribution.md), with the 43 and the five owned failures in [v2-plan B1](https://github.com/getwtp/wayfarer/blob/main/docs/v2-plan.md) | `live-corpus` job, GitHub `ubuntu-latest`, Chromium, nightly at 07:00 UTC |
| UDP from a browser tab, and DNS over it | 20 names × A and AAAA in Chromium and Firefox, one datagram each way, boundary and over-size cases; **90/90 checks** in the `dns` job of [wayfarer run 50060458533](https://github.com/getwtp/wayfarer/actions/runs/50060458533) (2026-12-17), which prints `90/90 DNS-over-UDP checks passed` | `dns` CI job, GitHub `ubuntu-latest`, every push and pull request |
| WebTransport as a second carrier | six `wt/*` cells including transfer, UDP, datagrams, stream resume, session resume, priorities | `interop` CI job |
| A game server that is an ordinary TCP listener, played from two tabs | 32/32 checks; 100 moves accepted exactly once; equal final state hash on both tabs | `getwtp/demo-game`, `npm test`, recorded on `DESKTOP-OKF8SI2` |
| A product-shaped shell over the stack | tabs, history, settings, diagnostics, a named failure surface, a generated coverage page with per-claim sources | `getwtp/demo-proxy`, `npm test`; shell is not hosted |

## What does not work today

- **A browser page that survives a carrier drop.** Resumption is proven at the wire — `ws/v2-to-v2/stream-resume`
  and `wt/v2-to-v2/stream-resume` both recover a terminated carrier — but the `waf_*` ABI has no
  attach-and-token call, so the shipped browser host cannot send `RESUME`. This is *blocked* on a
  [getwtp/translator](https://github.com/getwtp/translator) release, not on design work in the browser.
- **A hosted demo that is the current tree.** `getwtp/demo-proxy` is hosted at
  [demo.vaultless.dev](https://demo.vaultless.dev) against the `posthouse` relay on a server. What a
  hosted build can lack is a record that it is the tree: the `/version` stamp and the deploy read-back
  are in getwtp/demo-proxy#30, unmerged at this writing, so the deployment names its own commit in
  `wrangler deployments list` rather than on the site.
- **A public URL for this site.** This book builds from source and is not published. Deploying it is
  the same hosting decision as the demo; the build and the link gate are done.
- **UDP beyond one connected association.** The DNS demo proves a connected association to one
  destination. There is no general `sendto`, no browser API for other ports, and no relay policy that
  would be safe for arbitrary ones.
- **HTTP/2 or above, and a sandbox.** Neither exists. The rewriter maps URL-bearing HTML attributes and
  CSS `url()`, and since `v0.2.0` a JavaScript string literal or a JSON value whose whole value is a URL,
  and streams a body past its buffer. What it does not map is a URL assembled at run time — `"/wiki/" +
  path` — which stays root-absolute, so that request leaves the prefix.
- **Responses beyond the service worker's shape.** The request side carries `GET`, `HEAD`, `POST`,
  `PUT`, `PATCH` and `DELETE`; a body is read whole and bounded at 1 MiB before a stream opens, and a
  body past that bound is refused at the page with `413 wayfarer: request body over 1048576 bytes`
  rather than truncated upstream. Methods outside that set still answer `405` with a sentence naming
  the method. A response body up to 2 MiB is buffered before it is rewritten; a larger one is streamed
  through the same pass as it decodes, with `content-length`, `etag` and `content-md5` dropped. The
  worker's heap stays at 1.0–1.9 MiB live mid-body for a 16 or 64 MiB body, against an 8 MiB bound.
- **A relay that serves a crowd.** It serves under load, but a WebTransport session admitted while the
  relay is saturated can wedge until [getwtp/posthouse#13](https://github.com/getwtp/posthouse/issues/13)
  is fixed: 9 of 9 probes never completed after the load ended and the relay went idle, and 3–4 of 20
  never completed under load inside a 120 s bound. Every capacity claim about concurrent users or
  sessions is provisional, and the honest framing stays one small app, one reader at a time.
- **Two WebKit skips, which are engine facts rather than our gaps.** `media-playback` is skipped because
  WebKit's media loader does not route through a service worker; `post-redirect-307` because WebKit
  drops the body of a POST it re-sends after a worker-answered redirect. The run prints both reasons,
  and `media-segment` and `form-post` cover those channels on all three engines.

## The numbers, and on which host

| Figure | Subject | Host and range | Date |
|---|---|---|---|
| 22/22 cells | interop matrix, WebSocket and WebTransport carriers | GitHub `ubuntu-latest`; every push and pull request | continuously |
| 260 checks / 27 cases | tier-1 corpus, each a real page channel | `capy-hollis-vm`, Linux x86_64, Node 24.24.0; Chromium 160, Firefox 162, WebKit 27.2; 41.7 s; 2 skipped on WebKit, reasons printed; the pinned `v0.2.0` rewriter asset | 2026-12-17 |
| 35 of 51 contained, 43 loaded | tier-2 live corpus, real public origins, Chromium; the 2026-12-15 baseline was 34 of 51 | `capy-hollis-vm`, Chromium 160, 51 origins | 2026-12-17, with the `v0.2.0` pin; the `live-corpus` job re-runs nightly |
| 90 checks | DNS over a connected UDP association, 20 names × A and AAAA | `dns` job, GitHub `ubuntu-latest`; Chromium and Firefox; the log line is `90/90 DNS-over-UDP checks passed` | 2026-12-17, wayfarer run 50060458533 |
| 32/32 checks, 5.7 s | two-tab game, 100 moves | `DESKTOP-OKF8SI2`, Windows x86_64, loopback only | 2026-12-16 |
| input-to-visible median **1.9 ms**, range **0.9–14.8 ms**, 75 trials | the typing tab's move to visible state, game demo; **unloaded** (one session) | `DESKTOP-OKF8SI2`, Windows x86_64, loopback only — a transport floor, not an internet figure | 2026-12-16 |
| 169 ms | rejoin after a mid-match reload with state intact; **unloaded** (one session) | same host and run | 2026-12-16 |
| 33 browser checks (33/33, 17.9 s), 14 wire tests | demo-proxy shell and relay policy; the figure is from the demo-proxy [README](https://github.com/getwtp/demo-proxy#gates-what-runs-where-and-when), run on `DESKTOP-OKF8SI2` (Windows) 2026-12-17 | loopback fixtures in CI (`ubuntu-latest`, every push and pull request); the nine-origin sweep is manual and hits the public internet | 2026-12-17 |

**Not repeated here, on purpose:** the v1 scope's 1 GiB transfer figures (1024 MiB, 37.1 MiB/s, 27.6 s)
are recorded in the [repository README](https://github.com/getwtp/wayfarer#status-v1) without naming a
host or a trial range, so this page links them rather than restating a rate. Where a figure's host is
unknown, the page says so instead of inventing one.

### What the C client's parsers are fuzzed against

`http.c` and `url.c` — the response parser and the URL parser behind `wayfetch` — are fuzzed natively
with **libFuzzer under ASAN+UBSAN**, from [`c/fuzz/`](https://github.com/getwtp/wayfarer/tree/main/c/fuzz)
in `getwtp/wayfarer`. On 2026-12-17, on `capy-hollis-vm` (Linux x86_64, clang 19.1.7, 2 cores), a
**short session** of 120 s per target produced **5,087,382 executions** of the response parser and
**52,316,627** of the URL parser, reporting no out-of-bounds access, no integer overflow and no leak.
This is a short session, not a soak; `c/fuzz/README.md` holds the exact build and run commands, so it
reproduces on the reader's own machine. The same commit's
`c/fuzz/bounds.mjs` (4/4) pins what the targets defend: a head of exactly **8192 bytes parses and 8193
is refused**, a **chunked body decodes fed one byte per read**, and a **chunk size past the cap is
refused before the multiply**. Not fuzzed by this harness: the Node host (`c/host.mjs`), the TLS layer
and the relay — those are covered by the tests named elsewhere on this page.

## What waits on what

| Work | State | Waits on |
|---|---|---|
| Browser session resumption (`RESUME` from the host) | blocked | a [getwtp/translator](https://github.com/getwtp/translator) release exposing attach and the session token through `waf_*` |
| Terminal across a carrier drop | blocked | the same release, then the host wiring |
| Transfer between two devices | blocked | the same release |
| Hosted demo and hosted coverage page | not started | a deployment decision: a Cloudflare credential, and whether the relay carries curated origins or an open policy behind rate limits |
| A public URL for this site | not started | the same deployment decision |
| Sandbox, JavaScript rewriting, HTTP/2 | unfinished | design and build work with no external dependency |

## Where the next release is going

[Translator v1.9.0](https://github.com/getwtp/translator/releases/tag/v1.9.0) (2026-12-17) split one ABI
bit into two: a host can now offer WebTransport (`FLAG_WEBTRANSPORT`) without claiming the unreliable
datagram channel (`FLAG_DATAGRAMS`). The export count is unchanged at 29, and a host that sets nothing
new sends the bytes it sent before.

The next release that changes what a person can do is the one that puts attach and the session token on
the C ABI. That is the precondition for a page that outlives its carrier, and for both demos still
listed as blocked. It is the next release, not a promise about a date: the gate is a host that sends
`RESUME` and a terminal session that stays up across a forced drop.

## How this page is kept

Every row above links to the run, the document or the repository that produced it. A figure is copied
from a command's output or a merged artifact, and that source is named next to it; no figure comes from
a report summary, a thread message or a memory. A figure names its subject, host and range; a blocked
item names what it waits on, so a reader can tell blocked from unfinished. When a recorded run does not
name its host, this page says so. If a claim here is wrong, the linked source is the thing to fix first
— this page is prose, and drifted prose is the failure mode this site exists to avoid.
