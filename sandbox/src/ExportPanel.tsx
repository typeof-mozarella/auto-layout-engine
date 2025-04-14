import { useMemo, useState } from 'react';
import { toHTML, type LayoutNode } from '../../src/index.js';

export function ExportPanel({ tree }: { tree: LayoutNode }) {
  const html = useMemo(() => toHTML(tree), [tree]);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(html);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <section className="export">
      <div className="export-bar">
        <span>HTML + CSS flexbox</span>
        <button onClick={copy}>{copied ? 'copied' : 'copy'}</button>
      </div>
      <pre>{html}</pre>
    </section>
  );
}
