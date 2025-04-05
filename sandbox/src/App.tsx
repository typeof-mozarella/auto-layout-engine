import { useMemo } from 'react';
import { createDomMeasurer, layout, type LayoutNode } from '../../src/index.js';

const tree: LayoutNode = {
  type: 'frame',
  direction: 'column',
  width: 320,
  padding: 16,
  gap: 8,
  children: [
    { type: 'text', text: 'Hello sandbox', width: 'fill' },
    { type: 'box', width: 'fill', height: 80 },
  ],
};

export function App() {
  const result = useMemo(() => layout(tree, { measureText: createDomMeasurer() }), []);
  return (
    <main>
      <h1>auto-layout sandbox</h1>
      <pre>{JSON.stringify(result, (k, v) => (k === 'node' ? undefined : v), 2)}</pre>
    </main>
  );
}
