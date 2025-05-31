import { useState } from 'react';
import type { LayoutNode } from '../../src/index.js';

/** paste a tree (the JSON tab, or a seed-N.json from a failed fuzz run) */
export function ImportDialog({
  onImport,
  onClose,
}: {
  onImport: (tree: LayoutNode) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    try {
      const tree = JSON.parse(text);
      if (!tree || typeof tree !== 'object' || !('type' in tree)) throw new Error('not a node');
      onImport(tree as LayoutNode);
    } catch (e) {
      setError(String((e as Error).message));
    }
  };

  return (
    <div className="dialog-backdrop" onPointerDown={onClose}>
      <div className="dialog" onPointerDown={(e) => e.stopPropagation()}>
        <h2>Import JSON</h2>
        <textarea
          rows={14}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='{ "type": "frame", ... }'
          autoFocus
        />
        {error && <p className="issue">{error}</p>}
        <div className="dialog-actions">
          <button onClick={onClose}>cancel</button>
          <button onClick={submit}>import</button>
        </div>
      </div>
    </div>
  );
}
