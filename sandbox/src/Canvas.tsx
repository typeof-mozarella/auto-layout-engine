import { useState } from 'react';
import type { LayoutBox, TextNode } from '../../src/index.js';
import { textStyle } from '../../src/index.js';

function cssProps(style: Record<string, string>) {
  // 'font-size' -> fontSize for React
  return Object.fromEntries(
    Object.entries(style).map(([k, v]) => [
      k.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()),
      v,
    ]),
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

type Edge = 'right' | 'bottom' | 'corner';

interface Drag {
  edge: Edge;
  x: number;
  y: number;
  width: number;
  height: number;
}

function Handles({
  box,
  onResize,
}: {
  box: LayoutBox;
  onResize: (width: number, height: number) => void;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);

  const down = (edge: Edge) => (e: React.PointerEvent) => {
    e.preventDefault();
    setDrag({ edge, x: e.clientX, y: e.clientY, width: box.width, height: box.height });
  };
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const w = drag.edge === 'bottom' ? drag.width : drag.width + e.clientX - drag.x;
    const h = drag.edge === 'right' ? drag.height : drag.height + e.clientY - drag.y;
    onResize(Math.max(0, Math.round(w)), Math.max(0, Math.round(h)));
  };
  const up = () => setDrag(null);

  return (
    <div className="handles" style={{ width: box.width, height: box.height }}>
      {(['right', 'bottom', 'corner'] as const).map((edge) => (
        <div
          key={edge}
          className={`handle handle-${edge}`}
          onPointerDown={down(edge)}
          onPointerMove={move}
          onPointerUp={up}
        />
      ))}
    </div>
  );
}

export function Canvas({
  root,
  onResize,
}: {
  root: LayoutBox;
  onResize: (width: number, height: number) => void;
}) {
  return (
    <div className="canvas">
      <div className="stage">
        <Node box={root} />
        <Handles box={root} onResize={onResize} />
      </div>
    </div>
  );
}
