import type { LayoutBox, TextNode } from '../../src/index.js';
import { textStyle } from '../../src/index.js';

function cssProps(style: Record<string, string>) {
  // 'font-size' -> fontSize for React
  return Object.fromEntries(
    Object.entries(style).map(([k, v]) => [k.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()), v]),
  );
}

function Node({ box }: { box: LayoutBox }) {
  const n = box.node;
  return (
    <div
      className={`node node-${n.type}`}
      style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
    >
      {n.type === 'text' && (
        <span className="text" style={cssProps(textStyle(n as TextNode))}>
          {(n as TextNode).text}
        </span>
      )}
      {box.children.map((c, i) => (
        <Node key={i} box={c} />
      ))}
    </div>
  );
}

export function Canvas({ root }: { root: LayoutBox }) {
  return (
    <div className="canvas">
      <div className="stage">
        <Node box={root} />
      </div>
    </div>
  );
}
