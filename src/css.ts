import { resolveTree, type RNode } from './resolve.js';
import type { Align, LayoutNode, LayoutOptions, TextNode } from './types.js';

export type Style = Record<string, string>;

export interface CssNode {
  node: LayoutNode;
  /** 'r', 'r.0', 'r.0.1'... same paths as flatten() */
  path: string;
  style: Style;
  text?: string;
  children: CssNode[];
}

const px = (v: number) => `${v}px`;
const flexAlign = (a: Align | 'baseline') =>
  a === 'start' ? 'flex-start' : a === 'end' ? 'flex-end' : a; // center, baseline

export const DEFAULT_FONT = { fontFamily: 'sans-serif', fontSize: 14, lineHeight: 20 };

export function textStyle(n: TextNode): Style {
  const s: Style = {
    'font-family': n.fontFamily ?? DEFAULT_FONT.fontFamily,
    'font-size': px(n.fontSize ?? DEFAULT_FONT.fontSize),
    'line-height': px(n.lineHeight ?? DEFAULT_FONT.lineHeight),
  };
  if (n.fontWeight !== undefined) s['font-weight'] = String(n.fontWeight);
  return s;
}

/** Same tree as plain flexbox. Rendering it should give the boxes layout() gives. */
export function toCSS(root: LayoutNode, opts: LayoutOptions = {}): CssNode {
  return convert(resolveTree(root, opts), undefined, 'r');
}

function convert(n: RNode, parent: RNode | undefined, path: string): CssNode {
  const s: Style = { 'box-sizing': 'border-box' };
  if (n.kind === 'frame') {
    s.display = 'flex';
    s['flex-direction'] = n.row ? 'row' : 'column';
    if (n.children.some((c) => c.absolute)) s.position = 'relative';
    const { top, right, bottom, left } = n.pad;
    if (top || right || bottom || left) s.padding = [top, right, bottom, left].map(px).join(' ');
    if (n.gap) s[n.row ? 'column-gap' : 'row-gap'] = px(n.gap);
    s['justify-content'] = n.spaceBetween ? 'space-between' : flexAlign(n.align);
    s['align-items'] = flexAlign(n.crossAlign);
    if (n.wrap) {
      s['flex-wrap'] = 'wrap';
      if (n.crossGap) s['row-gap'] = px(n.crossGap);
      // the default (normal) stretches lines, wrapped lines here hug their items
      s['align-content'] = n.crossSpaceBetween ? 'space-between' : flexAlign(n.alignContent);
    }
  } else if (n.kind === 'text') {
    Object.assign(s, textStyle(n.src as TextNode));
  }

  if (n.absolute) {
    s.position = 'absolute';
    const c = n.src.center;
    const cx = c === 'x' || c === 'both';
    const cy = c === 'y' || c === 'both';
    insets(s, n.w, n.src.left, n.src.right, cx, [
      'width',
      'left',
      'right',
      'margin-left',
      'margin-right',
    ]);
    insets(s, n.h, n.src.top, n.src.bottom, cy, [
      'height',
      'top',
      'bottom',
      'margin-top',
      'margin-bottom',
    ]);
  } else if (!parent) {
    if (typeof n.w === 'number') s.width = px(n.w);
    else if (n.w === 'fill') s.width = '100%';
    else s.width = 'max-content';
    if (typeof n.h === 'number') s.height = px(n.h);
    else if (n.h === 'fill') s.height = '100%';
  } else {
    const [mainProp, crossProp] = parent.row ? ['width', 'height'] : ['height', 'width'];
    const main = parent.row ? n.w : n.h;
    const cross = parent.row ? n.h : n.w;
    if (main === 'fill') {
      s.flex = '1 1 0px';
      // without this min-width: auto keeps fill items from shrinking below their content
      s[`min-${mainProp}`] = '0px';
    } else {
      s.flex = '0 0 auto';
      if (typeof main === 'number') s[mainProp] = px(main);
    }
    if (cross === 'fill') s['align-self'] = 'stretch';
    else if (typeof cross === 'number') s[crossProp] = px(cross);
    // hug means max-content. width: auto would be fit-content in a column
    // (or for abspos) and wrap text as soon as the parent is narrower
    if (n.w === 'hug') s.width = 'max-content';
  }

  if (n.minW) s['min-width'] = px(n.minW);
  if (n.maxW !== Infinity) s['max-width'] = px(n.maxW);
  if (n.minH) s['min-height'] = px(n.minH);
  if (n.maxH !== Infinity) s['max-height'] = px(n.maxH);

  const out: CssNode = {
    node: n.src,
    path,
    style: s,
    children: n.children.map((c, i) => convert(c, n, `${path}.${i}`)),
  };
  if (n.kind === 'text') out.text = (n.src as TextNode).text;
  return out;
}

function insets(
  s: Style,
  size: RNode['w'],
  start: number | undefined,
  end: number | undefined,
  center: boolean,
  [prop, startProp, endProp, marginStart, marginEnd]: string[],
) {
  if (typeof size === 'number') s[prop] = px(size);
  // auto would stretch between the insets when centering
  else if (size === 'hug' && (prop === 'width' || center)) s[prop] = 'max-content';
  if (size === 'fill') {
    s[startProp] = px(start ?? 0);
    s[endProp] = px(end ?? 0);
  } else if (center) {
    s[startProp] = '0px';
    s[endProp] = '0px';
    s[marginStart] = 'auto';
    s[marginEnd] = 'auto';
  } else if (start !== undefined) s[startProp] = px(start);
  else if (end !== undefined) s[endProp] = px(end);
  // never leave both unset, the static position of an abspos flex child depends on justify-content
  else s[startProp] = '0px';
}

export function styleToString(s: Style) {
  return Object.entries(s)
    .map(([k, v]) => `${k}: ${v}`)
    .join('; ');
}

const esc = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export interface HtmlOptions extends LayoutOptions {
  indent?: string;
  /** adds data-path="r.0.1" to every element */
  paths?: boolean;
}

function render(root: CssNode, opts: HtmlOptions, styleAttr: (c: CssNode) => string): string {
  const lines: string[] = [];
  const walk = (c: CssNode, depth: number) => {
    const pad = (opts.indent ?? '  ').repeat(depth);
    let attrs = styleAttr(c);
    if (c.node.id !== undefined) attrs = ` data-id="${esc(c.node.id)}"` + attrs;
    if (opts.paths) attrs = ` data-path="${c.path}"` + attrs;
    if (c.text !== undefined) lines.push(`${pad}<div${attrs}>${esc(c.text)}</div>`);
    else if (!c.children.length) lines.push(`${pad}<div${attrs}></div>`);
    else {
      lines.push(`${pad}<div${attrs}>`);
      c.children.forEach((k) => walk(k, depth + 1));
      lines.push(`${pad}</div>`);
    }
  };
  walk(root, 0);
  return lines.join('\n');
}

/** nested divs with inline styles, mostly for pasting somewhere and looking at it */
export function toHTML(root: LayoutNode, opts: HtmlOptions = {}): string {
  return render(toCSS(root, opts), opts, (c) => ` style="${esc(styleToString(c.style))}"`);
}

export interface StylesheetOptions extends HtmlOptions {
  /** class name prefix, default 'al' -> .al-0, .al-1, ... */
  prefix?: string;
}

/**
 * Same as toHTML() but with classes and a stylesheet. Nodes with identical
 * styles share a class, which in a list of cards is most of them.
 */
export function toStylesheet(
  root: LayoutNode,
  opts: StylesheetOptions = {},
): { html: string; css: string } {
  const prefix = opts.prefix ?? 'al';
  const classes = new Map<string, string>();
  const rules: string[] = [];
  const html = render(toCSS(root, opts), opts, (c) => {
    const key = styleToString(c.style);
    let name = classes.get(key);
    if (name === undefined) {
      name = `${prefix}-${classes.size}`;
      classes.set(key, name);
      const body = Object.entries(c.style)
        .map(([k, v]) => `  ${k}: ${v};`)
        .join('\n');
      rules.push(`.${name} {\n${body}\n}`);
    }
    return ` class="${name}"`;
  });
  return { html, css: rules.join('\n\n') };
}
