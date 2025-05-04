import type { Align, FrameNode, LayoutNode, Sizing } from '../src/index.js';

// Random layout trees for the fuzz parity test. Same seed, same tree.

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface FuzzOptions {
  depth?: number;
  maxChildren?: number;
  text?: boolean;
  absolute?: boolean;
  wrap?: boolean;
  minMax?: boolean;
}

const SYLLABLES = [
  'ka',
  'lo',
  'mi',
  'ne',
  'ru',
  'ta',
  'vo',
  'se',
  'pi',
  'dau',
  'ix',
  'or',
  'zen',
  'qua',
];

export function randomTree(seed: number, o: FuzzOptions = {}): FrameNode {
  const r = mulberry32(seed);
  const int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
  const chance = (p: number) => r() < p;
  const depthMax = o.depth ?? 3;
  const maxChildren = o.maxChildren ?? 4;

  const sizing = (fixedMax: number): Sizing =>
    pick(['hug', 'fill', 'fill', 'fixed'] as const) === 'fixed'
      ? int(0, fixedMax)
      : pick(['hug', 'fill'] as const);
  const align = (): Align => pick(['start', 'center', 'end'] as const);

  const word = () => {
    let w = '';
    const n = int(1, 3);
    for (let i = 0; i < n; i++) w += pick(SYLLABLES);
    return w;
  };

  const minMax = (n: LayoutNode) => {
    if (!(o.minMax ?? true)) return;
    if (chance(0.15)) n.minWidth = int(0, 120);
    if (chance(0.15)) n.maxWidth = int(0, 200);
    if (chance(0.15)) n.minHeight = int(0, 120);
    if (chance(0.15)) n.maxHeight = int(0, 200);
  };

  const absolute = (n: LayoutNode) => {
    n.position = 'absolute';
    // left, right or neither (same for top / bottom)
    const h = r();
    if (h < 0.5) n.left = int(-10, 60);
    else if (h < 0.75) n.right = int(-10, 60);
    const v = r();
    if (v < 0.5) n.top = int(-10, 60);
    else if (v < 0.75) n.bottom = int(-10, 60);
    if (chance(0.2)) n.center = pick(['x', 'y', 'both'] as const);
  };

  const leaf = (): LayoutNode => {
    if ((o.text ?? true) && chance(0.4)) {
      const words: string[] = [];
      const n = int(1, 7);
      for (let i = 0; i < n; i++) words.push(word());
      return {
        type: 'text',
        text: words.join(' '),
        fontFamily: 'Liberation Sans',
        fontSize: pick([12, 13, 14, 16]),
        lineHeight: pick([16, 18, 20, 22]),
        width: chance(0.5) ? 'hug' : sizing(200),
        height: chance(0.7) ? 'hug' : sizing(80),
      };
    }
    return { type: 'box', width: sizing(120), height: sizing(80) };
  };

  const frame = (depth: number, root = false): FrameNode => {
    const f: FrameNode = {
      type: 'frame',
      direction: chance(0.5) ? 'row' : 'column',
      width: root ? (chance(0.6) ? int(40, 400) : 'hug') : sizing(300),
      height: root ? (chance(0.6) ? int(40, 300) : 'hug') : sizing(240),
      align: align(),
      crossAlign: align(),
    };
    if (chance(0.7)) f.gap = chance(0.2) ? 'auto' : int(0, 16);
    if (chance(0.6)) {
      f.padding = chance(0.5) ? int(0, 20) : [int(0, 20), int(0, 20), int(0, 20), int(0, 20)];
    }
    if ((o.wrap ?? true) && f.direction === 'row' && chance(0.3)) {
      f.wrap = true;
      if (chance(0.6)) f.crossGap = chance(0.2) ? 'auto' : int(0, 12);
      if (chance(0.4)) f.alignContent = align();
    }
    if (!root) minMax(f);
    const n = int(0, maxChildren);
    f.children = [];
    for (let i = 0; i < n; i++) {
      const c = depth < depthMax && chance(0.4) ? frame(depth + 1) : leaf();
      if (c.type !== 'frame') minMax(c);
      if ((o.absolute ?? true) && chance(0.1)) absolute(c);
      f.children.push(c);
    }
    return f;
  };

  return frame(0, true);
}
