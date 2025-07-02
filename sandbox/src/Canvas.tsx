import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { LayoutBox, LayoutNode, TextNode } from '../../src/index.js';
import { flatten, textStyle, toHTML } from '../../src/index.js';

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

export type Resize = { width?: number; height?: number };

function Handles({
  box,
  zoom,
  onResize,
}: {
  box: LayoutBox;
  zoom: number;
  onResize: (size: Resize) => void;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);

  const down = (edge: Edge) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // keep getting moves when the pointer leaves the (small) handle
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ edge, x: e.clientX, y: e.clientY, width: box.width, height: box.height });
  };
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const size: Resize = {};
    // only the dragged axis becomes fixed
    if (drag.edge !== 'bottom')
      size.width = Math.max(0, Math.round(drag.width + (e.clientX - drag.x) / zoom));
    if (drag.edge !== 'right')
      size.height = Math.max(0, Math.round(drag.height + (e.clientY - drag.y) / zoom));
    onResize(size);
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
          onLostPointerCapture={up}
        />
      ))}
    </div>
  );
}

/**
 * The exported HTML rendered by the browser, on top of the engine's boxes.
 * Reports how many boxes differ by more than half a pixel.
 */
function Overlay({
  tree,
  root,
  zoom,
  onDiff,
}: {
  tree: LayoutNode;
  root: LayoutBox;
  zoom: number;
  onDiff: (count: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const html = useMemo(() => toHTML(tree, { paths: true }), [tree]);
  useLayoutEffect(() => {
    const el = ref.current!;
    const o = el.firstElementChild!.getBoundingClientRect();
    let diff = 0;
    for (const b of flatten(root)) {
      const r = el.querySelector(`[data-path="${b.path}"]`)?.getBoundingClientRect();
      if (!r) continue;
      // client rects include the stage's scale, the engine's boxes don't
      const got = [r.left - o.left, r.top - o.top, r.width, r.height].map((v) => v / zoom);
      const want = [b.x, b.y, b.width, b.height];
      if (got.some((v, i) => Math.abs(v - want[i]) > 0.5)) diff++;
    }
    onDiff(diff);
  }, [html, root, zoom, onDiff]);
  return <div ref={ref} className="overlay" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Canvas({
  tree,
  root,
  selected,
  overlay,
  zoom,
  onSelect,
  onResize,
  onDiff,
  onZoom,
}: {
  tree: LayoutNode;
  root: LayoutBox;
  selected: string;
  overlay: boolean;
  zoom: number;
  onSelect: (path: string) => void;
  onResize: (size: Resize) => void;
  onDiff: (count: number) => void;
  onZoom: (zoom: number) => void;
}) {
  return (
    <div
      className="canvas"
      onPointerDown={() => onSelect('r')}
      onWheel={(e) => {
        if (!e.ctrlKey && !e.metaKey) return;
        onZoom(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
      }}
    >
      <div className="stage" style={{ transform: `scale(${zoom})` }}>
        {overlay && <Overlay tree={tree} root={root} zoom={zoom} onDiff={onDiff} />}
        <Node box={root} path="r" selected={selected} onSelect={onSelect} />
        {/* TODO handles on the selected node too, only the root can be dragged */}
        <Handles box={root} zoom={zoom} onResize={onResize} />
      </div>
    </div>
  );
}
