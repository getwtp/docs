# If you have never heard of WTP

**Wayfarer is a web proxy built from the socket up.** The ordinary shape of a web proxy is a proxy
glued to a transport somebody else wrote. Here the transport is ours too: one negotiated protocol,
WTP (the Wayfarer Transport Protocol), with a normative draft, golden test vectors and two independent
implementations that must agree on the same bytes. What that buys is narrow and real. One protocol
carries any TCP stream, so a browser tab can reach things a tab normally cannot — an SSH server, a DNS
resolver, a game server — and not only web pages. TLS, HTTP and the page rewriting above the transport
are ours as well; the relay side is a readable Node reference and a production Rust server,
[getwtp/posthouse](https://github.com/getwtp/posthouse).

## What you can do with it today

| Do this | What it proves | Where it is measured |
|---|---|---|
| Open [demo.vaultless.dev](https://demo.vaultless.dev) and load one of the seven origins it advertises | a real page, through a real relay, with TLS in the browser and no rewriting gaps on that list | the counted series below |
| Open the demo's raw-TCP console at `/tcp.html` and read the SSH handshake from `ssh.github.com:443` | the transport carries **arbitrary TCP**, not web traffic: a browser has no SSH client and no socket, and this page speaks SSH anyway | the console prints the bytes it received, and its targets file records each dial |
| `wayfarer fetch https://example.com --body` | a Rust client on the same translator, TLS and HTTP/1.1 in the client | [getwtp/http](https://github.com/getwtp/http) tests and the [guide](guide.md) |
| Resolve twenty names, A and AAAA, from a browser tab | connected UDP associations, over the same session | 90/90 checks, [status](status.md) |

The console ([getwtp/demo-proxy](https://github.com/getwtp/demo-proxy), `client/tcp.html`) is part of
the demo's build; a deployment older than that build answers 404 at `/tcp.html`.

**The counted series.** A "wedge" is a shell that stops answering after a few pages — the failure this
demo exists to disprove. `node test/series.mjs` in
[getwtp/demo-proxy](https://github.com/getwtp/demo-proxy) opens a fresh browser per iteration, in a
fresh profile with a fresh relay session, loads the seven advertised origins in order, and stops at the
first origin that does not render. The run recorded on 2026-12-18 against the live deployment:
**20 of 20 iterations, 140 of 140 origin visits rendered, 0 blocks**, 178.8 s wall. A block is a
failure, not a retry: the iteration and the page name what died.

## What it cannot do, and why

Every limit here is a measurement, not a hedge.

**A site that fingerprints can tell it is proxied.** A proxied page is served on the proxy's origin, and
twelve properties of `location` are unforgeable in a way no page can patch: `location.href`, `.origin`,
`.host`, `.hostname`, `.port`, `.pathname`, `.search`, `.hash`, `.ancestorOrigins`,
`document.location.href`, and inside a worker `location.href` and `location.origin`. They are
`[LegacyUnforgeable]` — own, non-configurable accessors — so `Object.defineProperty(location, "href", …)`
throws and nothing a page executes replaces them. The measured limit: of the 33 surfaces a page can read
its origin from, 32 leaked before any sandbox existed and **14 still do**, twelve of them `location`.
That is a fingerprinting limit rather than a silent-failure one: a site that is origin-bound is refused
by policy instead of being served broken. Closing the twelve means serving the document *at* the
believed origin, which is a browser-level network layer, not something reachable from inside the page.
See [v2-plan B2](https://github.com/getwtp/wayfarer/blob/main/docs/v2-plan.md) and
[design 008](https://github.com/getwtp/wayfarer/blob/main/docs/design/008-origin-sandbox.md).

**A Cloudflare Worker relay cannot reach a Cloudflare-fronted destination.** A Worker may not open an
outbound TCP socket to Cloudflare's own address ranges, and that is not a setting. `example.com`
(`104.20.23.154`) and `jsonplaceholder.typicode.com` (`172.67.167.151`) both answer with a live socket
and then fail on the first read or write with `Stream was cancelled`, measured 2026-12-17. The dial
succeeds, which is why the failure misleads. This is a limit of the Worker, not of WTP: a relay on your
own server dials from its own network and is not subject to it. The demo's relay is a `posthouse` on a
server, not a Worker, for this reason.

**The session is bounded, and the relay decides what it will dial.** The relay behind the demo answers
`CONNECT` for ports **443 and 80** and refuses everything else *before* it dials: `irc.libera.chat:6667`
gets `RESET`, code `BLOCKED_BY_POLICY` (`0x0104`), reason `port 6667`. That is why the TCP console's
chat target is a policy state rather than a chat. The Cloudflare Worker fallback carries at most **6
concurrent streams** and **256 CONNECTs** per session; the `posthouse` the demo uses advertises 256
streams. A request body is read whole and refused above **1 MiB** with `413 wayfarer: request body over
1048576 bytes`; a response body up to **2 MiB** is buffered before it is rewritten; methods outside
`GET`, `HEAD`, `POST`, `PUT`, `PATCH` and `DELETE` answer `405` with a sentence naming the method.

**A page whose URLs are built at run time can break.** The rewriter maps URL-bearing HTML attributes,
CSS `url()` and a string literal whose whole value is a URL. `"/wiki/" + path` stays root-absolute, so
that request leaves the prefix. This is the gap that keeps the advertised origin list short.

**A page cannot survive a dropped connection.** Resumption is proven at the wire — a terminated carrier
is recovered in the interop matrix — but the browser host cannot yet send `RESUME`, because the `waf_*`
ABI has no attach-and-token call. It waits on a [getwtp/translator](https://github.com/getwtp/translator)
release, not on design work.

**It is not a relay for a crowd.** One small app and one reader at a time is the honest framing: a
WebTransport session admitted while the relay is saturated can wedge until
[getwtp/posthouse#13](https://github.com/getwtp/posthouse/issues/13) is fixed, with 9 of 9 probes never
completing after the load ended.

## How to run it

Two commands, from a machine with Node 22 or later. The first clones the repository, fetches the pinned
`wtp.wasm`, installs the relay's one dependency and starts a relay on port 8081:

```sh
git clone https://github.com/getwtp/wayfarer && cd wayfarer && node browser/fetch-wtp.mjs && (cd relay && npm install) && node relay/src/relay.mjs 8081
```

The second, from the same `wayfarer` folder, serves the browser harness that points at it; open
`http://127.0.0.1:8090/`:

```sh
node browser/serve.mjs --port 8090 --relay 127.0.0.1:8081
```

Both were run from a fresh clone on 2026-12-18, and the harness loaded `http://example.com/` through the
relay it started. The relay prints its own policy on startup, which is the line to read before trusting
it with anything:

```
relay listening on :8081 ports=443,80 private=false allow_hosts=any deny_hosts=0 (an open proxy: any public host on an allowed port)
```

## Where to go next

| If you want to | Read |
|---|---|
| the whole picture on one page | [How it works](https://github.com/getwtp/wayfarer/blob/main/docs/guide/how-it-works.md) |
| every figure, with its host and date | [Status](status.md) |
| what loads and what does not | [Compatibility and coverage](compatibility.md) |
| the wire format | [Protocol draft 02](https://github.com/getwtp/wayfarer/blob/main/docs/protocol/draft-02.md) |
| to write a relay yourself | [Writing a relay](https://github.com/getwtp/wayfarer/blob/main/docs/guide/writing-a-relay.md) |
