#!/usr/bin/env node
// Decides whether this book ships: every internal link must resolve to a page and an anchor that exist
// in the built book, and every external link must answer with a non-error status.
//
// Usage: node scripts/check-links.mjs [--book=book] [--offline] [--verbose]
//   --offline   skip external fetches (internal links and anchors are still checked)
//   --verbose   print each external URL and its result

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const bookDir = path.resolve(
  (args.find((a) => a.startsWith('--book=')) ?? '--book=book').slice('--book='.length),
);
const offline = args.includes('--offline');
const verbose = args.includes('--verbose');

const TIMEOUT_MS = 20_000;
const CONCURRENCY = 4;
const USER_AGENT = 'getwtp-docs-link-check/1.0 (+https://github.com/getwtp/docs)';

const failures = [];
const external = new Map(); // url -> [{file, line}]
let internalCount = 0;
let externalCount = 0;

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

async function loadAllowlist() {
  const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'link-allowlist.json');
  try {
    const parsed = JSON.parse(await readFile(file, 'utf8'));
    return Array.isArray(parsed.allow) ? parsed.allow : [];
  } catch {
    return [];
  }
}

function allowlisted(url, allow) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  return allow.find(
    (entry) =>
      (entry.url && entry.url === url) ||
      (entry.host && entry.host === parsed.hostname) ||
      (entry.prefix && url.startsWith(entry.prefix)),
  );
}

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

function decodeEntities(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'");
}

function collectIds(html) {
  return new Set(
    [...html.matchAll(/\b(?:id|name)="([^"]*)"/g)].map((match) => decodeEntities(match[1])),
  );
}

function collectLinks(html) {
  const links = [];
  for (const match of html.matchAll(/<(a|img)\b[^>]*?\s(href|src)="([^"]*)"/g)) {
    links.push({ index: match.index, url: decodeEntities(match[3]) });
  }
  return links;
}

function splitTarget(url) {
  const hashAt = url.indexOf('#');
  const hash = hashAt === -1 ? '' : url.slice(hashAt + 1);
  const withoutHash = hashAt === -1 ? url : url.slice(0, hashAt);
  const queryAt = withoutHash.indexOf('?');
  const pathPart = queryAt === -1 ? withoutHash : withoutHash.slice(0, queryAt);
  return { pathPart, hash };
}

async function main() {
  const allFiles = await walk(bookDir);
  const files = allFiles.filter((file) => path.basename(file) !== 'print.html');
  if (allFiles.length === 0) {
    console.error(`No HTML in ${bookDir}. Run "mdbook build" first.`);
    process.exit(2);
  }

  const idsByFile = new Map();
  for (const file of allFiles) {
    idsByFile.set(file, collectIds(await readFile(file, 'utf8')));
  }

  const allow = await loadAllowlist();

  for (const file of files) {
    const html = await readFile(file, 'utf8');
    const shown = path.relative(bookDir, file);
    for (const link of collectLinks(html)) {
      const url = link.url.trim();
      if (!url || url.startsWith('mailto:') || url.startsWith('javascript:') || url.startsWith('data:')) {
        continue;
      }
      if (/^https?:\/\//i.test(url)) {
        externalCount += 1;
        if (!external.has(url)) external.set(url, []);
        external.get(url).push({ file: shown, line: lineOf(html, link.index) });
        continue;
      }
      if (url.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(url)) continue;

      internalCount += 1;
      const { pathPart, hash } = splitTarget(url);
      const base = path.dirname(file);
      let target;
      if (pathPart === '') target = file;
      else {
        target = path.resolve(base, pathPart);
        if (!target.startsWith(bookDir + path.sep) && target !== bookDir) {
          failures.push(`${shown}:${lineOf(html, link.index)} -> ${url} leaves the built book`);
          continue;
        }
        try {
          const entries = await readdir(target).catch(() => null);
          if (entries) target = path.join(target, 'index.html');
        } catch {
          /* not a directory */
        }
      }
      if (!idsByFile.has(target)) {
        failures.push(
          `${shown}:${lineOf(html, link.index)} -> ${url} (no file ${path.relative(bookDir, target)})`,
        );
        continue;
      }
      if (hash) {
        const wanted = decodeURIComponent(hash);
        const ids = idsByFile.get(target);
        if (!ids.has(wanted)) {
          failures.push(
            `${shown}:${lineOf(html, link.index)} -> ${url} (no anchor "${wanted}" in ${path.relative(bookDir, target)})`,
          );
        }
      }
    }
  }

  if (!offline) {
    await checkExternal(allow);
  }

  const checked = internalCount + (offline ? 0 : externalCount);
  if (failures.length > 0) {
    console.error(`\nFAIL — ${failures.length} dead link(s) of ${checked} checked:\n`);
    for (const failure of failures) console.error(`  ${failure}`);
    process.exit(1);
  }
  console.log(
    `OK — ${internalCount} internal link(s) checked` +
      (offline ? ' (external links skipped)' : `, ${externalCount} external link(s) checked`) +
      '.',
  );
}

async function fetchOnce(url) {
  const response = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { 'user-agent': USER_AGENT, accept: 'text/html,application/xhtml+xml,*/*;q=0.8' },
  });
  // Drain the body so the connection can be reused and the request is complete.
  await response.arrayBuffer().catch(() => {});
  return response;
}

async function fetchWithRetry(url) {
  const attempts = [];
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await fetchOnce(url);
      attempts.push(response.status);
      if (response.status < 400) return { ok: true, status: response.status, attempts };
      if (attempt === 2) return { ok: false, status: response.status, attempts };
    } catch (error) {
      attempts.push(error.name === 'TimeoutError' ? 'timeout' : String(error.message ?? error));
      if (attempt === 2) return { ok: false, status: 'error', attempts };
    }
    await new Promise((resolve) => setTimeout(resolve, 1_500));
  }
  return { ok: false, status: 'error', attempts };
}

async function checkExternal(allow) {
  const urls = [...external.keys()];
  let next = 0;
  const results = [];
  async function worker() {
    for (;;) {
      const index = next;
      next += 1;
      if (index >= urls.length) return;
      const url = urls[index];
      const entry = allowlisted(url, allow);
      if (entry) {
        results.push({ url, skipped: entry.reason ?? 'allowlisted' });
        if (verbose) console.log(`  skip ${url} — ${entry.reason ?? 'allowlisted'}`);
        continue;
      }
      const result = await fetchWithRetry(url);
      if (verbose) console.log(`  ${result.ok ? 'ok  ' : 'FAIL'} ${url} ${JSON.stringify(result.attempts)}`);
      if (!result.ok) {
        for (const site of external.get(url)) {
          failures.push(
            `${site.file}:${site.line} -> ${url} (HTTP ${result.status}; tried ${result.attempts.join(', ')})`,
          );
        }
      }
      results.push({ url, ...result });
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urls.length) }, worker));
}

main().catch((error) => {
  console.error(error);
  process.exit(2);
});
