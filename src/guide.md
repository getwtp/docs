# Using it

This page is a route through material that already exists, not a second copy of it. The guides in
[`getwtp/wayfarer/docs/guide/`](https://github.com/getwtp/wayfarer/tree/main/docs/guide) are the
version that is tested with the code; read them there.

## From nothing to a page in a browser

These are the four commands from the [Wayfarer quick start](https://github.com/getwtp/wayfarer#quick-start),
in the order a stranger can run them. Node 22 or later is the only installed prerequisite until the C
and Rust steps.

```sh
git clone https://github.com/getwtp/wayfarer
cd wayfarer
```

**1. A relay.** One WebSocket in, one TCP socket out; it forwards bytes and parses nothing.

```sh
cd relay && npm install && node src/relay.mjs 8081
```

**2. Fetch a URL with the Rust client.** TLS and HTTP/1.1 live in the client
([getwtp/http](https://github.com/getwtp/http)), not in the relay.

```sh
cargo install --git https://github.com/getwtp/http
wayfarer fetch https://example.com --body
```

**3. A real page through a service worker.** There is no rewriting in this path yet; relative-URL sites
such as `example.com` work as they are. In another terminal:

```sh
node browser/serve.mjs --port 8090 --relay 127.0.0.1:8081
```

Open `http://127.0.0.1:8090/`. The
[browser guide](https://github.com/getwtp/wayfarer/blob/main/docs/guide/browser.md) explains what the
worker owns, what it refuses, and why a service worker is the browser's host adapter for the translator.

**4. A C program compiled to WASM, on the same translator.** This needs `clang` and `wasm-ld`.

```sh
(cd relay && npm run build:wasm)
node c/build.mjs && node c/host.mjs http://example.com/ --relay 127.0.0.1:8081 --body
```

The [C ABI guide](https://github.com/getwtp/wayfarer/blob/main/docs/guide/c-client.md) walks the
`waf_*` boundary and the `wayfetch` client that proves it is usable.

## The guides, one line each

| Guide | Read it when |
|---|---|
| [How it works](https://github.com/getwtp/wayfarer/blob/main/docs/guide/how-it-works.md) | you want the whole picture in one page |
| [Using the crate](https://github.com/getwtp/wayfarer/blob/main/docs/guide/using-the-crate.md) | you are writing something on top of `wtp` |
| [Writing a relay](https://github.com/getwtp/wayfarer/blob/main/docs/guide/writing-a-relay.md) | you are implementing the server side, in any language |
| [Fetching a URL](https://github.com/getwtp/wayfarer/blob/main/docs/guide/fetching-a-url.md) | you want to run the client and read its timings |
| [Using the C ABI](https://github.com/getwtp/wayfarer/blob/main/docs/guide/c-client.md) | you want a C program in WASM to use the translator |
| [The browser path](https://github.com/getwtp/wayfarer/blob/main/docs/guide/browser.md) | you want a real page to load through a service worker |
| [Benchmark against Wisp](https://github.com/getwtp/wayfarer/blob/main/docs/guide/benchmark.md) | you want the lossy-link comparison |
| [Testing](https://github.com/getwtp/wayfarer/blob/main/docs/guide/testing.md) | you are adding a feature and want to know what must pass |

## A polished shell over the same stack

[getwtp/demo-proxy](https://github.com/getwtp/demo-proxy) is a browser shell — tabs, history, settings,
diagnostics, a named failure surface — over a WTP relay on a Cloudflare Worker. It is the existing
proof that the stack can carry a product-shaped interface, and its
[README](https://github.com/getwtp/demo-proxy#readme) is the guide: what runs where, the six commands
and which of them are gates, and the coverage page.

Two honest notes before you run it:

- **It is not deployed.** There is no public instance today; run it locally with `npm install && npm run dev`
  (Wrangler on port 8787). Deploying it is a decision, not a missing script — the repository already has
  a deploy-on-push job that skips cleanly when the credentials are absent.
- **The coverage page is generated, not hosted.** `/coverage.html` is built by `node build.mjs` from
  `data/*.json` and `client/known-origins.json`, and two gates decide it: every displayed claim must
  have a source, and the page's own rendering is counted against the data. The nine-origin list and the
  live corpus's `34 of 51` are run results with dates and provenance on the page; they are not
  hand-maintained prose. Its numbers are live-tier and nightly, so treat them as a dated observation,
  not a guarantee.

## What this path does not give you

No sandbox and no JavaScript rewriting pass, so a site that builds its URLs in script may break. The
service worker answers `GET` only and buffers a response body up to 2 MiB before rewriting it. There is
no HTTP/2 or above. A page cannot survive a carrier drop yet. The
[status page](status.md) says which of these is blocked and on what.
