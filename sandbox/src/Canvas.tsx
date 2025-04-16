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

interface NodeProps {
  box: LayoutBox;
  path: string;
  selected: string;
  onSelect: (path: string) => void;
}

function Node({ box, path, selected, onSelect }: NodeProps) {
  const n = box.node;
  const isSelected = path === selected;
  return (
    <div
      className={`node node-${n.type}${isSelected ? ' selected' : ''}`}
      style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
      onPointerDown={(e) => {
        e.stopPropagation();
        onSelect(path);
      }}
    >
      {n.type === 'text' && (
        <span className="text" style={cssProps(textStyle(n as TextNode))}>
          {(n as TextNode).text}
        </span>
      )}
      {box.children.map((c, i) => (
        <Node key={i} box={c} path={`${path}.${i}`} selected={selected} onSelect={onSelect} />
      ))}
      {isSelected && (
        <span className="size-label">
          {round(box.width)} × {round(box.height)}
        </span>
      )}
    </div>
  );
}

const round = (v: number) => Math.round(v * 10) / 10;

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
  selected,
  onSelect,
  onResize,
}: {
  root: LayoutBox;
  selected: string;
  onSelect: (path: string) => void;
  onResize: (width: number, height: number) => void;
}) {
  return (
    <div className="canvas" onPointerDown={() => onSelect('r')}>
      <div className="stage">
        <Node box={root} path="r" selected={selected} onSelect={onSelect} />
        <Handles box={root} onResize={onResize} />
      </div>
    </div>
  );
}
