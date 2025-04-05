import { useMemo } from 'react';
import { createDomMeasurer, layout, type LayoutNode } from '../../src/index.js';
import { Canvas } from './Canvas';
import './styles.css';

const tree: LayoutNode = {
  type: 'frame',
  direction: 'column',
  width: 320,
  padding: 16,
  gap: 12,
  children: [
    {
      type: 'frame',
      width: 'fill',
      gap: 8,
      crossAlign: 'center',
      children: [
        { type: 'box', width: 32, height: 32 },
        { type: 'text', text: 'Auto layout sandbox', width: 'fill' },
      ],
    },
    { type: 'box', width: 'fill', height: 120 },
    {
      type: 'text',
      text: 'Boxes on the canvas come from layout(), not from the browser.',
      width: 'fill',
    },
  ],
};

export function App() {
  const measureText = useMemo(() => createDomMeasurer(), []);
  const result = useMemo(() => layout(tree, { measureText }), [measureText]);
  return (
    <div className="app">
      <header className="bar">auto-layout sandbox</header>
      <Canvas root={result} />
    </div>
  );
}
