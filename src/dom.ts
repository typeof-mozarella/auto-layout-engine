import { styleToString, textStyle } from './css.js';
import type { MeasureFn, Size } from './types.js';

/**
 * Browser measurer: lays the text out in a hidden div with the same styles
 * toCSS() gives text nodes, so line breaks match the exported CSS exactly.
 */
export function createDomMeasurer(doc: Document = document): MeasureFn {
  const el = doc.createElement('div');
  doc.body.appendChild(el);
  const cache = new Map<string, Size>();
  return (node, maxWidth) => {
    const style = styleToString(textStyle(node));
    const key = `${style}|${maxWidth ?? '-'}|${node.text}`;
    const hit = cache.get(key);
    if (hit) return hit;
    el.style.cssText =
      'position: absolute; left: -10000px; top: 0; visibility: hidden; box-sizing: border-box; ' +
      style;
    el.style.width = maxWidth === undefined ? 'max-content' : `${maxWidth}px`;
    el.textContent = node.text;
    const r = el.getBoundingClientRect();
    const size = { width: r.width, height: r.height };
    cache.set(key, size);
    return size;
  };
}
