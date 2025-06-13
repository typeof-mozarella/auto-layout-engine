import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createDomMeasurer, layout, validate, type LayoutNode } from '../../src/index.js';
import { Canvas } from './Canvas';
import { ExportPanel } from './ExportPanel';
import { ImportDialog } from './ImportDialog';
import { decode, encode } from './hash';
import { Inspector } from './Inspector';
import { presets } from './presets';
import { boxAt } from './boxes';
import { Outline, type OutlineActions } from './Outline';
import { appendTo, duplicate, getAt, move, parentPath, removeAt, updateAt } from './tree';
import './styles.css';

export function App() {
  const [preset, setPreset] = useState('card');
  const [tree, setTree] = useState<LayoutNode>(
    () => decode(location.hash.slice(1)) ?? presets.card,
  );
  useEffect(() => {
    history.replaceState(null, '', `#${encode(tree)}`);
  }, [tree]);
  const [selected, setSelected] = useState('r');
  const [overlay, setOverlay] = useState(false);
  const [importing, setImporting] = useState(false);
  const [zoom, setZoomRaw] = useState(1);
  const setZoom = useCallback((z: number) => setZoomRaw(Math.min(4, Math.max(0.25, z))), []);
  const [diff, setDiff] = useState(0);
  const onDiff = useCallback((n: number) => setDiff(n), []);
  const measureText = useMemo(() => createDomMeasurer(), []);
  const result = useMemo(() => layout(tree, { measureText }), [tree, measureText]);

  const choose = (name: string) => {
    setPreset(name);
    setTree(presets[name]);
    setSelected('r');
  };

  const issues = useMemo(() => validate(tree, { measureText }), [tree, measureText]);
  const node = getAt(tree, selected) ?? tree;
  const box = boxAt(result, selected) ?? result;

  const actions: OutlineActions = {
    add(type) {
      // into the selected frame, or next to the selected leaf
      const target = node.type === 'frame' ? selected : parentPath(selected);
      const child: LayoutNode =
        type === 'frame'
          ? { type, padding: 8, gap: 8, children: [] }
          : type === 'text'
            ? { type, text: 'New text', fontFamily: 'Liberation Sans, Arial, sans-serif' }
            : { type, width: 40, height: 40 };
      const [next, path] = appendTo(tree, target, child);
      setTree(next);
      setSelected(path);
    },
    remove() {
      setTree(removeAt(tree, selected));
      setSelected(parentPath(selected) || 'r');
    },
    move(delta) {
      const [next, path] = move(tree, selected, delta);
      setTree(next);
      setSelected(path);
    },
    duplicate() {
      const [next, path] = duplicate(tree, selected);
      setTree(next);
      setSelected(path);
    },
  };

  // keyboard: delete, escape (select parent), alt+up/down (reorder), ctrl/cmd+d (duplicate)
  const keys = useRef(actions);
  keys.current = actions;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select')) return;
      const a = keys.current;
      if (e.key === 'Delete' || e.key === 'Backspace') a.remove();
      else if (e.key === 'Escape') setSelected((s) => parentPath(s) || 'r');
      else if (e.altKey && e.key === 'ArrowUp') a.move(-1);
      else if (e.altKey && e.key === 'ArrowDown') a.move(1);
      else if ((e.ctrlKey || e.metaKey) && e.key === 'd') a.duplicate();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="app">
      <header className="bar">
        <strong>auto-layout sandbox</strong>
        <select value={preset} onChange={(e) => choose(e.target.value)}>
          {Object.keys(presets).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <span className="muted">
          {Math.round(result.width)} × {Math.round(result.height)}
        </span>
        <span className="zoom">
          <button onClick={() => setZoom(zoom / 1.25)}>−</button>
          <button onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
          <button onClick={() => setZoom(zoom * 1.25)}>+</button>
        </span>
        <button onClick={() => setImporting(true)}>import json</button>
        <span className="spacer" />
        <label className="check">
          <input type="checkbox" checked={overlay} onChange={(e) => setOverlay(e.target.checked)} />
          browser overlay
        </label>
        {overlay && (
          <span className={diff ? 'badge bad' : 'badge ok'}>
            {diff ? `${diff} boxes differ` : 'matches the browser'}
          </span>
        )}
      </header>
      <div className="body">
        <Outline tree={tree} selected={selected} onSelect={setSelected} actions={actions} />
        <div className="center">
          <Canvas
            tree={tree}
            root={result}
            selected={selected}
            overlay={overlay}
            zoom={zoom}
            onZoom={setZoom}
            onDiff={onDiff}
            onSelect={setSelected}
            onResize={(size) => setTree((t) => ({ ...t, ...size }))}
          />
          <ExportPanel tree={tree} />
        </div>
        <Inspector
          node={node}
          size={box}
          issues={issues.filter((i) => i.path === selected)}
          onChange={(patch) =>
            setTree((t) => updateAt(t, selected, (n) => ({ ...n, ...patch }) as LayoutNode))
          }
        />
      </div>
      {importing && (
        <ImportDialog
          onClose={() => setImporting(false)}
          onImport={(t) => {
            setTree(t);
            setSelected('r');
            setImporting(false);
          }}
        />
      )}
    </div>
  );
}
