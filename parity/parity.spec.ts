import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { LayoutNode } from '../src/index.js';
import { fixtures } from './fixtures.js';
import { randomTree } from './fuzz.js';

// Renders toHTML() output in Chromium and compares every element's box with
// what layout() says. Text is measured by the DOM measurer in the same page.

declare global {
  interface Window {
    engine: typeof import('../src/index.js');
  }
}

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ORIGIN = 'http://parity.test';
// chromium lays out in 1/64 px units, the worst seen so far is 1/32
const TOLERANCE = 0.1;

const PAGE = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  body { margin: 0; }
  #stage { position: absolute; left: 0; top: 0; }
</style></head>
<body><div id="stage"></div>
<script type="module">
  import * as engine from '/dist/index.js';
  window.engine = engine;
</script></body></html>`;

test.beforeEach(async ({ page }) => {
  // serve the built library without a dev server
  await page.route(`${ORIGIN}/**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: PAGE });
    if (!pathname.startsWith('/dist/')) return route.fulfill({ status: 404 });
    const body = await readFile(ROOT + pathname.slice(1));
    return route.fulfill({ contentType: 'text/javascript', body });
  });
  await page.goto(`${ORIGIN}/`);
  await page.waitForFunction(() => !!window.engine);
});

type Rect = [number, number, number, number];

async function boxes(page: Page, tree: LayoutNode, classes = false) {
  return page.evaluate(
    ({ tree, classes }) => {
      const { layout, toHTML, toStylesheet, flatten, createDomMeasurer } = window.engine;
      const stage = document.getElementById('stage')!;
      if (classes) {
        const { html, css } = toStylesheet(tree, { paths: true });
        stage.innerHTML = `<style>${css}</style>${html}`;
      } else {
        stage.innerHTML = toHTML(tree, { paths: true });
      }
      const o = stage.querySelector('[data-path="r"]')!.getBoundingClientRect();
      const measured = flatten(layout(tree, { measureText: createDomMeasurer() }));
      return measured.map((b) => {
        const r = stage.querySelector(`[data-path="${b.path}"]`)!.getBoundingClientRect();
        return {
          path: b.path,
          engine: [b.x, b.y, b.width, b.height] as Rect,
          browser: [r.left - o.left, r.top - o.top, r.width, r.height] as Rect,
        };
      });
    },
    { tree, classes },
  );
}

const mismatches = (result: Awaited<ReturnType<typeof boxes>>) =>
  result.filter((r) => r.engine.some((v, i) => Math.abs(v - r.browser[i]) > TOLERANCE));

for (const [name, tree] of Object.entries(fixtures)) {
  test(name, async ({ page }) => {
    expect(mismatches(await boxes(page, tree))).toEqual([]);
  });
}

test('toStylesheet renders the same as inline styles', async ({ page }) => {
  for (const [name, tree] of Object.entries(fixtures)) {
    expect(mismatches(await boxes(page, tree, true)), name).toEqual([]);
  }
});

// random trees, FUZZ_SEEDS=2000 for a longer run
const SEEDS = Number(process.env.FUZZ_SEEDS ?? 200);
const BATCH = 25;

for (let from = 1; from <= SEEDS; from += BATCH) {
  const to = Math.min(SEEDS, from + BATCH - 1);
  test(`fuzz ${from}-${to}`, async ({ page }, info) => {
    const failed: { seed: number; off: ReturnType<typeof mismatches> }[] = [];
    for (let seed = from; seed <= to; seed++) {
      const tree = randomTree(seed);
      const off = mismatches(await boxes(page, tree));
      if (!off.length) continue;
      failed.push({ seed, off: off.slice(0, 3) });
      // paste into the sandbox (import json) to look at it
      await info.attach(`seed-${seed}.json`, {
        body: JSON.stringify(tree, null, 2),
        contentType: 'application/json',
      });
    }
    expect(failed).toEqual([]);
  });
}
