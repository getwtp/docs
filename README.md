# getwtp/docs

The public documentation site for [Wayfarer](https://github.com/getwtp/wayfarer) and the Wayfarer
Transport Protocol (WTP). It is an [mdbook](https://rust-lang.github.io/mdBook/): Markdown in `src/`,
built into a static site.

**It is not deployed.** There is no public URL yet; this repository is the source and the gate. See
[Deploying](#deploying).

## Build it

Install mdbook 0.5.4 (or a 0.5.x release) once, from the
[mdbook releases](https://github.com/rust-lang/mdBook/releases), then from a clean clone:

```sh
npm run build          # runs: mdbook build
```

The site is then at `book/index.html`. `npm run serve` runs `mdbook serve --open` for live editing.
There are no npm dependencies and nothing is cached between runs.

## Check it

```sh
npm run check
```

That builds the book, checks that every chapter in `src/` is listed in `SUMMARY.md`, then checks every
link. Internal links and their anchors are resolved against the built book; external links are fetched
with a 20-second timeout, retried once, and fail on any 4xx or 5xx. External failures are failures by
default. The only way to excuse one is an entry with a written reason in
[`scripts/link-allowlist.json`](scripts/link-allowlist.json), which is reviewable in this repository.

`node scripts/check-links.mjs --offline` skips external fetches. The same three commands run in
[CI](.github/workflows/ci.yml) on every push and pull request, with no cache.

The checker is deliberately able to fail: it has been run against a wrong anchor and against a dead
external URL, and it failed on both before they were restored.

## What is here

| Path | What |
|---|---|
| `src/index.md` | Start here: what Wayfarer and WTP are, and the state of the project. |
| `src/start.md` | For a reader who has never heard of WTP: what it is, what it can and cannot do with a number beside each limit, and the two commands that start it. |
| `src/guide.md` | The route from a relay to a real page, linking the guides that ship with the code. |
| `src/design.md` | One line per design document, and a link. |
| `src/compatibility.md` | The corpus, the interop matrix, the coverage page, and the caveat on its numbers. |
| `src/demos.md` | DNS over UDP and the two-player game, with their gates and what they do not prove. |
| `src/code.md` | The repository split, and what each repository owns. |
| `src/status.md` | What works, what does not, what is measured on which host, and what waits on what. |
| `scripts/` | The link gate and the summary check; no service dependency. |
| `theme/` | One small stylesheet. System fonts only; no tracking, analytics, or third-party requests. |

## Where the rules came from

This site links to the material in `getwtp/wayfarer` and its siblings rather than copying it, so there
is one source of truth and this site cannot quietly drift from it. The status page is the exception:
it is written fresh from measured facts, because a planning document is not evidence.

## Licenses

The licenses split along the line between prose and machinery, and each file states its own scope:

- **Prose** — every Markdown file under `src/`, plus this README — is **CC BY 4.0**:
  [LICENSE-docs](LICENSE-docs). Share and adapt it with attribution.
- **Build and configuration** — `book.toml`, `package.json`, `scripts/`, `theme/`, and `.github/` — is
  **AGPL-3.0-only**: [LICENSE](LICENSE).

Text quoted from another repository stays under that repository's license; the links point at the
original.

## Deploying

Not yet. The static output in `book/` can be served by any static host, and there is no deploy job
because choosing a host is a decision about credentials and a domain, not a missing script. When that
decision is made, this repository gains a workflow that publishes `book/` and nothing else.

## Contributing

Read the page you are changing and the source it links to first. A claim on these pages needs
evidence — a command, a run, a date, a host — and a latency or throughput figure needs its subject,
host and trial range. If you add a chapter, add it to `SUMMARY.md`; the summary check fails otherwise.
