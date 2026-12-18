# Start here

**Wayfarer is a web proxy built from scratch, protocol first.** Most proxies are a proxy glued to a
transport somebody else wrote; here the transport, the HTTP layer, TLS and the browser path are all
part of the project, and none of them is borrowed. The transport is one negotiated protocol with a
normative draft, golden vectors and two independent implementations, so a client and a relay written
in different languages can still be checked against the same contract.

## What WTP is

**WTP (the Wayfarer Transport Protocol)** carries TCP streams between a client and a relay over a
single WebSocket, and draft 02 adds a WebTransport carrier, connected UDP associations with datagrams,
priorities and resumption. The client side is a Rust core compiled to WebAssembly that exposes a flat
C socket ABI (`waf_*`); the relay side has a readable Node reference and a production Rust relay,
[getwtp/posthouse](https://github.com/getwtp/posthouse). Because the translator's face is a socket ABI,
anything compiled to WASM can link it and get a network — which is why a hand-written C HTTP client,
not only a browser worker, uses it.

The normative words are the [protocol draft 02](https://github.com/getwtp/wayfarer/blob/main/docs/protocol/draft-02.md)
for WTP 2 and [draft 01](https://github.com/getwtp/wayfarer/blob/main/docs/protocol/draft-01.md) for the
frozen v1 wire. The [golden vectors](https://github.com/getwtp/wayfarer/blob/main/spec/vectors.json) are
the single source of truth both implementations must pass.

## Where the project is

The v1 scope is closed: every gate in
[docs/v1-scope.md](https://github.com/getwtp/wayfarer/blob/main/docs/v1-scope.md) is met and measured.
WTP 2 — the WebTransport carrier, UDP, priorities and resumption at the wire — is implemented and
measured cell by cell in the [interop matrix](https://github.com/getwtp/wayfarer/blob/main/docs/interop-matrix.md).

The product is not finished, and this site exists partly to say so precisely. The browser path loads a
page through a service worker with TLS 1.3 in the worker; that path carries the corpus and the DNS
demo. It has no sandbox, no JavaScript rewriting pass, no HTTP/2, no way to keep a page alive across a
carrier drop (resumption is not yet reachable from the C ABI), and no general UDP beyond one connected
association. The [status page](status.md) lists what works, what does not, and what each missing piece
waits on; [the v2 plan](https://github.com/getwtp/wayfarer/blob/main/docs/v2-plan.md) is the plan of
record for the rest.

## Read next

| If you want to | Read |
|---|---|
| start from nothing, in one page | [If you have never heard of WTP](start.md) |
| use it, from a relay to a real page | [Using it](guide.md) |
| touch it without installing a proxy | [The demos](demos.md) |
| see what is measured and what is missing | [Status](status.md) |
| know what loads today | [Compatibility and coverage](compatibility.md) |
| understand a design choice | [What is being decided](design.md) |
| find the code for one piece | [Where to read the code](code.md) |
