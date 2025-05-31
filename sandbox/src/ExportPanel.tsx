import { useMemo, useState } from 'react';
import { toHTML, type LayoutNode } from '../../src/index.js';

const TABS = ['html', 'json'] as const;
type Tab = (typeof TABS)[number];

export function ExportPanel({ tree }: { tree: LayoutNode }) {
  const [tab, setTab] = useState<Tab>('html');
  const text = useMemo(
    () => (tab === 'html' ? toHTML(tree) : JSON.stringify(tree, null, 2)),
    [tree, tab],
  );
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <section className="export">
      <div className="export-bar">
        <div className="tabs">
          {TABS.map((t) => (
            <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>
              {t === 'html' ? 'HTML + CSS flexbox' : 'JSON'}
            </button>
          ))}
        </div>
        <button onClick={copy}>{copied ? 'copied' : 'copy'}</button>
      </div>
      <pre>{text}</pre>
    </section>
  );
}
