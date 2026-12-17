# Where to read the code

Wayfarer is one protocol across several repositories. A repository owns one seam; consumers load its
released bytes and pin them, rather than building a sibling checkout. The rule and the history are in
[design 003](https://github.com/getwtp/wayfarer/blob/main/docs/design/003-repository-split.md).

| Repository | Owns |
|---|---|
| [getwtp/wayfarer](https://github.com/getwtp/wayfarer) | The contract and the host: protocol drafts, golden vectors (`spec/vectors.json`), the Node reference relay, the C client (`wayfetch`), the browser service worker and JS face, the corpus, the lossy-link benchmark, and the design and guide documents. |
| [getwtp/translator](https://github.com/getwtp/translator) | The WTP core as a Rust crate (`wtp`): frames, flow control, streams, session state, and the `waf_*` C ABI. Compiled to WASM and consumed as a release asset. |
| [getwtp/http](https://github.com/getwtp/http/blob/main/does-not-exist.md) | TLS (rustls) and HTTP/1.1 over WTP, plus the `wayfarer fetch` binary. |
| [getwtp/wtls](https://github.com/getwtp/wtls) | TLS 1.3 for `wasm32-unknown-unknown`: handshake, record layer, certificate validation, X25519, ALPN `http/1.1`. |
| [getwtp/rewriter](https://github.com/getwtp/rewriter) | Prefix mapping for URL-bearing HTML attributes and CSS `url()` values; nothing else is rewritten. |
| [getwtp/posthouse](https://github.com/getwtp/posthouse) | The production relay: WebSocket and WebTransport carriers, UDP associations, resumption and pacing, over the `wtp` wire codec. |
| [getwtp/demo-proxy](https://github.com/getwtp/demo-proxy) | The polished browser shell and a relay on a Cloudflare Worker, with the generated coverage page and its source gates. |
| [getwtp/demo-game](https://github.com/getwtp/demo-game) | The two-player game: Rust simulation compiled to WASM, a page that opens a TCP stream, and a plain node game server. |
| [getwtp/wayfarer-webssh](https://github.com/getwtp/wayfarer-webssh) | A browser SSH client: an SSH-2 terminal in WASM and a WTP relay on Cloudflare Workers. |
| [getwtp/plan10](https://github.com/getwtp/plan10) | A proposal for an app standard on top of WTP. It is a plan, not a description of what ships. |
| [getwtp/wtp-projects](https://github.com/getwtp/wtp-projects) | Things to build on WTP — a place for projects, not a library. |
| [getwtp/.github](https://github.com/getwtp/.github) | The organization profile README. |
| [getwtp/docs](https://github.com/getwtp/docs) | This site: the prose, the theme, and the link check that decides whether it ships. |

## Where the truth lives

- **The wire:** `spec/vectors.json` in wayfarer, plus the two drafts in `docs/protocol/`. Neither
  implementation is the spec.
- **The C boundary:** `translator/src/abi.rs` and `c/waf.h` in wayfarer; the
  [C ABI guide](https://github.com/getwtp/wayfarer/blob/main/docs/guide/c-client.md) walks it.
- **What a browser does:** `browser/` in wayfarer for the shipped host,
  [design 005](https://github.com/getwtp/wayfarer/blob/main/docs/design/005-webtransport-carrier.md)
  and [design 006](https://github.com/getwtp/wayfarer/blob/main/docs/design/006-udp-associations.md)
  for the decisions.
- **What is pinned:** each consumer records the tag and SHA-256 of every release asset it loads, and
  fails closed on anything else. demo-proxy's `wasm-pins.json` is the readable example.
