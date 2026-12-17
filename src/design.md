# What is being decided

Each design document in
[`getwtp/wayfarer/docs/design/`](https://github.com/getwtp/wayfarer/tree/main/docs/design) answers one
question and states its status. This page says what each one decides, in one line; the documents
themselves are the record.

| Document | What it decides |
|---|---|
| [000 — The stack](https://github.com/getwtp/wayfarer/blob/main/docs/design/000-stack.md) | Where WTP sits in a whole proxy: what belongs in the client, the translator, the relay and the origin connection, and why the transport is the part worth owning. |
| [001 — v1: three components](https://github.com/getwtp/wayfarer/blob/main/docs/design/001-bring-up.md) | The smallest build order that produces a working proxy, and which component proves which gate. |
| [002 — Translator API](https://github.com/getwtp/wayfarer/blob/main/docs/design/002-translator-api.md) | The Rust surface and the `waf_*` boundary: what a host may and may not see, and why nothing above it touches a frame. |
| [003 — Repository split](https://github.com/getwtp/wayfarer/blob/main/docs/design/003-repository-split.md) | Which seams became their own repositories, what each one owns, and how consumers pin a release instead of building a sibling checkout. |
| [004 — Corpus and attribution](https://github.com/getwtp/wayfarer/blob/main/docs/design/004-corpus-and-attribution.md) | How real-page needs are measured before the rewriter exists, and the rule that an unattributed failure fails the run. |
| [005 — WebTransport carrier](https://github.com/getwtp/wayfarer/blob/main/docs/design/005-webtransport-carrier.md) | What the browser does with QUIC: one carrier per connection, a control stream, one stream per WTP stream, and where the browser stops. |
| [006 — UDP associations](https://github.com/getwtp/wayfarer/blob/main/docs/design/006-udp-associations.md) | `CONNECT proto = 2`, `DATAGRAM` framing and legality, why a retransmitting carrier cannot carry a datagram, and the browser's opt-in port policy. |

## Around the design set

- [Protocol draft 02](https://github.com/getwtp/wayfarer/blob/main/docs/protocol/draft-02.md) — normative
  for WTP 2: carrier negotiation, capabilities, UDP, datagrams, resumption.
- [Protocol draft 01](https://github.com/getwtp/wayfarer/blob/main/docs/protocol/draft-01.md) — the frozen
  v1 wire; draft 02 changes nothing a v1 peer does.
- [v1 scope](https://github.com/getwtp/wayfarer/blob/main/docs/v1-scope.md) — what v1 deliberately did not
  build, now closed.
- [v2 plan](https://github.com/getwtp/wayfarer/blob/main/docs/v2-plan.md) — the transport and product
  release that follows it.
- [Interop matrix](https://github.com/getwtp/wayfarer/blob/main/docs/interop-matrix.md) — every cell that
  proves two implementations agree, and the gaps (there are none today).
- [Research notes](https://github.com/getwtp/wayfarer/tree/main/docs/research) — the history and engine
  comparisons behind the stack.
- [Plan 10](https://github.com/getwtp/plan10) — the app standard built on this transport; a separate
  repository and a proposal, not a description of what ships.
