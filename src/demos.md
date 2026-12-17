# The demos

Two demos exist, each in its own repository, each with a gate a stranger can run. They are not the
proxy: they are the smallest honest proofs that a browser tab has a real socket, and they make the
product's gaps specific. Two more are planned and neither exists yet; this page says so rather than
describing them as if they did.

## DNS over UDP, from a tab

[Repository](https://github.com/getwtp/wayfarer) (the demo lives in `browser/dns.html` and
`browser/dns.js`; it shipped in
[wayfarer#99](https://github.com/getwtp/wayfarer/pull/99)).

**What a person can do:** open a page, type a name, and get the A and AAAA records the origin's own
resolver returned — one datagram each way, over a connected UDP association through the relay, from a
browser tab with no extension and no native app.

**Gate:**

```sh
cargo build --release --manifest-path ../posthouse/Cargo.toml
node browser/test-dns.mjs
```

The gate starts `posthouse` with `--udp-ports=53`, serves the page on loopback, and drives both
browsers. There is no hosted instance of the page or of the relay it needs, so this gate — not a URL —
is how you try it.

**Recorded:** **90/90 checks** in the `dns` job of
[wayfarer run 50060458533](https://github.com/getwtp/wayfarer/actions/runs/50060458533) (2026-12-17,
GitHub `ubuntu-latest`), whose log line is `90/90 DNS-over-UDP checks passed; resolved answers recorded
in browser/.out/dns.json`. The gate itself is
[`browser/test-dns.mjs`](https://github.com/getwtp/wayfarer/blob/main/browser/test-dns.mjs): 20 names ×
A and AAAA in Chromium and Firefox, 40 questions → 40 datagrams out and 40 back, a zero-length and a
1024-byte datagram boundary-exact, a message larger than the negotiated `max_datagram` (1200 bytes)
refused with a sentence instead of split, and the page's own 40 rows asserted against the answers. The relay is `posthouse` v0.1.1 with port 53 opted
into its UDP policy (`--udp-ports=53`).

**What it proves:** a browser can own a connected UDP association and speak DNS over it, and the page
renders exactly the answers the API returned.

**What it does not prove:** UDP to anything but one destination, any reliability for a datagram,
datagrams on a WebSocket carrier (the spec forbids them), a relay policy safe for arbitrary ports, or
general `sendto`. The boundary echo destination is a second connected association inside the page.

## A two-player game over a TCP stream

[Repository](https://github.com/getwtp/demo-game), #1.

**What a person can do:** open two tabs, play the same match. There is no WebSocket server and no HTTP
API in the middle: each page opens one TCP stream to a plain node listener through a WTP relay, and the
moves are the app's own bytes.

**Gate:**

```sh
POSTHOUSE_DIR=../posthouse npm test        # test/match.mjs, 32 checks
```

**Recorded** on `DESKTOP-OKF8SI2` (Windows x86_64), 2026-12-16, loopback only: 32/32 checks in 5.7 s;
100 moves accepted exactly once, counted three ways; identical final state hash on both tabs, read from
the simulation *and* from each tab's DOM; rejoin after a mid-match reload in 169 ms; and
**input-to-visible latency median 1.9 ms, range 0.9–14.8 ms over 75 trials**, measured **unloaded**
(one session) in the tab that typed. That figure is a loopback floor for the transport, not a promise
about the internet; the
repository also explains why a backgrounded tab reports a higher number (Chrome throttles it to roughly
50 ms a task).

**What it proves:** the browser has a socket — a game server can be an ordinary TCP listener, and the
page's rendering is held to the same count as the simulation.

**What it does not prove:** how it feels through a remote relay (this demo has none), or that a lost
move is acceptable: the demo deliberately rides the reliable WebSocket carrier, because a lost move is
two players in different worlds. Datagrams are for the DNS demo, not this one.

## The two that do not exist yet

- **A terminal that survives a network change.** The SSH client and the wire-level resumption are both
  real ([getwtp/wayfarer-webssh](https://github.com/getwtp/wayfarer-webssh)), but the browser host
  cannot yet send `RESUME`, so the page cannot keep one session across a carrier drop. It waits on a
  [getwtp/translator](https://github.com/getwtp/translator) release that exposes attach and the session
  token through the C ABI.
- **A transfer between two devices.** The same dependency: without resumption in the host, a dropped
  carrier is a dropped transfer.

Both are listed as unfinished, not blocked by policy. [Status](status.md) records them the same way.
