import { useMemo, useState } from 'react';
import { createDomMeasurer, layout, type LayoutNode } from '../../src/index.js';
import { Canvas } from './Canvas';
import { ExportPanel } from './ExportPanel';
import { presets } from './presets';
import './styles.css';

export function App() {
  const [preset, setPreset] = useState('card');
  const [tree, setTree] = useState<LayoutNode>(presets.card);
  const [selected, setSelected] = useState('r');
  const measureText = useMemo(() => createDomMeasurer(), []);
  const result = useMemo(() => layout(tree, { measureText }), [tree, measureText]);

  const choose = (name: string) => {
    setPreset(name);
    setTree(presets[name]);
    setSelected('r');
  };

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
      </header>
      <Canvas
        root={result}
        selected={selected}
        onSelect={setSelected}
        onResize={(width, height) => setTree((t) => ({ ...t, width, height }))}
      />
      <ExportPanel tree={tree} />
    </div>
  );
}
