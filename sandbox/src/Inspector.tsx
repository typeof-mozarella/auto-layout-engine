import type { ReactNode } from 'react';
import type { Align, LayoutNode, Sizing } from '../../src/index.js';

type Patch = Record<string, unknown>;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="field-control">{children}</div>
    </label>
  );
}

function Num({ value, onChange }: { value: number | undefined; onChange: (v?: number) => void }) {
  return (
    <input
      type="number"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
    />
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="segmented">
      {options.map((o) => (
        <button key={o} className={o === value ? 'on' : ''} onClick={() => onChange(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

function SizingField({
  label,
  value,
  current,
  onChange,
}: {
  label: string;
  value: Sizing | undefined;
  /** what layout() made of it, used when switching to fixed */
  current: number;
  onChange: (v: Sizing) => void;
}) {
  const mode = typeof value === 'number' ? 'fixed' : (value ?? 'hug');
  return (
    <Field label={label}>
      <Segmented
        value={mode}
        options={['fixed', 'hug', 'fill'] as const}
        onChange={(m) => onChange(m === 'fixed' ? Math.round(current) : m)}
      />
      {typeof value === 'number' && <Num value={value} onChange={(v) => onChange(v ?? 0)} />}
    </Field>
  );
}

const ALIGN = ['start', 'center', 'end'] as const;

export function Inspector({
  node,
  size,
  onChange,
}: {
  node: LayoutNode;
  size: { width: number; height: number };
  onChange: (patch: Patch) => void;
}) {
  return (
    <aside className="inspector">
      <h2>
        {node.type}
        {node.id ? ` #${node.id}` : ''}
      </h2>
      <SizingField
        label="width"
        value={node.width}
        current={size.width}
        onChange={(width) => onChange({ width })}
      />
      <SizingField
        label="height"
        value={node.height}
        current={size.height}
        onChange={(height) => onChange({ height })}
      />
      {node.type === 'frame' && (
        <>
          <h3>auto layout</h3>
          <Field label="direction">
            <Segmented
              value={node.direction ?? 'row'}
              options={['row', 'column'] as const}
              onChange={(direction) => onChange({ direction })}
            />
          </Field>
          <Field label="gap">
            <Num
              value={node.gap === 'auto' ? undefined : node.gap}
              onChange={(gap) => onChange({ gap })}
            />
            <label className="check">
              <input
                type="checkbox"
                checked={node.gap === 'auto'}
                onChange={(e) => onChange({ gap: e.target.checked ? 'auto' : 0 })}
              />
              auto
            </label>
          </Field>
          <Field label="padding">
            <Num
              value={typeof node.padding === 'number' ? node.padding : undefined}
              onChange={(padding) => onChange({ padding })}
            />
          </Field>
          <Field label="align">
            <Segmented
              value={node.align ?? 'start'}
              options={ALIGN}
              onChange={(align: Align) => onChange({ align })}
            />
          </Field>
          <Field label="cross align">
            <Segmented
              value={node.crossAlign ?? 'start'}
              options={ALIGN}
              onChange={(crossAlign: Align) => onChange({ crossAlign })}
            />
          </Field>
        </>
      )}
    </aside>
  );
}
