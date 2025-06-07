import { useMemo, useState } from 'react';
import { toHTML, toStylesheet, type LayoutNode } from '../../src/index.js';

const TABS = { html: 'inline styles', classes: 'classes + css', json: 'JSON' } as const;
type Tab = keyof typeof TABS;

function exported(tree: LayoutNode, tab: Tab) {
  if (tab === 'html') return toHTML(tree);
  if (tab === 'json') return JSON.stringify(tree, null, 2);
  const { html, css } = toStylesheet(tree);
  return `<style>\n${css}\n</style>\n\n${html}`;
}

export function ExportPanel({ tree }: { tree: LayoutNode }) {
  const [tab, setTab] = useState<Tab>('html');
  const text = useMemo(() => exported(tree, tab), [tree, tab]);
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
          {(Object.keys(TABS) as Tab[]).map((t) => (
            <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>
              {TABS[t]}
            </button>
          ))}
        </div>
        <button onClick={copy}>{copied ? 'copied' : 'copy'}</button>
      </div>
      <pre>{text}</pre>
    </section>
  );
}
