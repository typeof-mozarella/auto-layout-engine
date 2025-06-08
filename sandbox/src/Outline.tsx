import type { LayoutNode } from '../../src/index.js';

function label(n: LayoutNode) {
  if (n.id) return n.id;
  if (n.type === 'text') return `“${n.text.length > 18 ? n.text.slice(0, 18) + '…' : n.text}”`;
  return n.type;
}

function Row({
  node,
  path,
  depth,
  selected,
  onSelect,
}: {
  node: LayoutNode;
  path: string;
  depth: number;
  selected: string;
  onSelect: (path: string) => void;
}) {
  return (
    <>
      <li
        className={path === selected ? 'on' : ''}
        style={{ paddingLeft: 8 + depth * 14 }}
        onClick={() => onSelect(path)}
      >
        <span className={`dot dot-${node.type}`} />
        {label(node)}
        {node.position === 'absolute' && <span className="tag">abs</span>}
      </li>
      {node.type === 'frame' &&
        node.children?.map((c, i) => (
          <Row
            key={i}
            node={c}
            path={`${path}.${i}`}
            depth={depth + 1}
            selected={selected}
            onSelect={onSelect}
          />
        ))}
    </>
  );
}

export interface OutlineActions {
  add: (type: LayoutNode['type']) => void;
  remove: () => void;
  move: (delta: -1 | 1) => void;
  duplicate: () => void;
}

export function Outline({
  tree,
  selected,
  onSelect,
  actions,
}: {
  tree: LayoutNode;
  selected: string;
  onSelect: (path: string) => void;
  actions: OutlineActions;
}) {
  return (
    <nav className="outline">
      <div className="outline-bar">
        <button onClick={() => actions.add('frame')}>+ frame</button>
        <button onClick={() => actions.add('box')}>+ box</button>
        <button onClick={() => actions.add('text')}>+ text</button>
      </div>
      <ul>
        <Row node={tree} path="r" depth={0} selected={selected} onSelect={onSelect} />
      </ul>
      <div className="outline-bar">
        <button onClick={() => actions.move(-1)} title="move up (alt + ↑)">
          ↑
        </button>
        <button onClick={() => actions.move(1)} title="move down (alt + ↓)">
          ↓
        </button>
        <button onClick={actions.duplicate} disabled={selected === 'r'} title="ctrl/cmd + d">
          duplicate
        </button>
        <button onClick={actions.remove} disabled={selected === 'r'} title="delete">
          delete
        </button>
      </div>
    </nav>
  );
}
