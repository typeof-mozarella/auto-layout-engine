import { useMemo, useState } from 'react';
import { createDomMeasurer, layout } from '../../src/index.js';
import { Canvas } from './Canvas';
import { presets } from './presets';
import './styles.css';

export function App() {
  const [preset, setPreset] = useState('card');
  const tree = presets[preset];
  const measureText = useMemo(() => createDomMeasurer(), []);
  const result = useMemo(() => layout(tree, { measureText }), [tree, measureText]);
  return (
    <div className="app">
      <header className="bar">
        <strong>auto-layout sandbox</strong>
        <select value={preset} onChange={(e) => setPreset(e.target.value)}>
          {Object.keys(presets).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </header>
      <Canvas root={result} />
    </div>
  );
}
