#!/usr/bin/env node
// Enforces that every chapter in src/ is reachable from SUMMARY.md, so a page cannot be added and then
// silently dropped from the book's navigation.

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const srcDir = path.resolve('src');
const summary = await readFile(path.join(srcDir, 'SUMMARY.md'), 'utf8');

const listed = new Set(
  [...summary.matchAll(/\]\(([^)]+\.md)\)/g)].map((match) => path.normalize(match[1])),
);

const present = new Set(
  (await readdir(srcDir, { recursive: true }))
    .filter((entry) => entry.endsWith('.md') && path.basename(entry) !== 'SUMMARY.md')
    .map((entry) => path.normalize(entry)),
);

const missing = [...present].filter((file) => !listed.has(file));
const dangling = [...listed].filter((file) => !present.has(file));

if (missing.length > 0 || dangling.length > 0) {
  for (const file of missing) console.error(`src/${file} is not listed in SUMMARY.md`);
  for (const file of dangling) console.error(`SUMMARY.md lists ${file}, which does not exist`);
  process.exit(1);
}

console.log(`OK — all ${present.size} chapter(s) are in SUMMARY.md.`);
