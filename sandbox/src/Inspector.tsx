import { useState, type ReactNode } from 'react';
import type { Align, Issue, LayoutNode, Sizing } from '../../src/index.js';

type Patch = Record<string, unknown>;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="field-control">{children}</div>
    </label>
  );
}

/**
 * Keeps what you type locally and only reports complete numbers, so clearing
 * a field to type a new value doesn't collapse the node to 0 on the way.
 * `required` fields never report undefined.
 */
function Num({
  value,
  onChange,
  required = false,
}: {
  value: number | undefined;
  onChange: (v?: number) => void;
  required?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = (text: string) => {
    if (text === '') {
      if (!required) onChange(undefined);
    } else if (Number.isFinite(Number(text))) onChange(Number(text));
  };
  return (
    <input
      type="number"
      value={draft ?? value ?? ''}
      onChange={(e) => {
        setDraft(e.target.value);
        commit(e.target.value);
      }}
      onBlur={() => setDraft(null)}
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
      {typeof value === 'number' && (
        <Num value={value} required onChange={(v) => v !== undefined && onChange(v)} />
      )}
    </Field>
  );
}

const ALIGN = ['start', 'center', 'end'] as const;

export function Inspector({
  node,
  size,
  issues,
  onChange,
}: {
  node: LayoutNode;
  size: { width: number; height: number };
  issues: Issue[];
  onChange: (patch: Patch) => void;
}) {
  return (
    <aside className="inspector">
      <h2>
        {node.type}
        {node.id ? ` #${node.id}` : ''}
      </h2>
      {issues.map((i) => (
        <p key={i.code + i.message} className="issue">
          {i.message}
        </p>
      ))}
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
      <Field label="min / max w">
        <Num value={node.minWidth} onChange={(minWidth) => onChange({ minWidth })} />
        <Num value={node.maxWidth} onChange={(maxWidth) => onChange({ maxWidth })} />
      </Field>
      <Field label="min / max h">
        <Num value={node.minHeight} onChange={(minHeight) => onChange({ minHeight })} />
        <Num value={node.maxHeight} onChange={(maxHeight) => onChange({ maxHeight })} />
      </Field>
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
          {(node.direction ?? 'row') === 'row' && (
            <Field label="wrap">
              <input
                type="checkbox"
                checked={!!node.wrap}
                onChange={(e) => onChange({ wrap: e.target.checked })}
              />
            </Field>
          )}
          {node.wrap && (
            <>
              <Field label="cross gap">
                <Num
                  value={node.crossGap === 'auto' ? undefined : node.crossGap}
                  onChange={(crossGap) => onChange({ crossGap })}
                />
                <label className="check">
                  <input
                    type="checkbox"
                    checked={node.crossGap === 'auto'}
                    onChange={(e) => onChange({ crossGap: e.target.checked ? 'auto' : 0 })}
                  />
                  auto
                </label>
              </Field>
              <Field label="lines">
                <Segmented
                  value={node.alignContent ?? node.crossAlign ?? 'start'}
                  options={ALIGN}
                  onChange={(alignContent: Align) => onChange({ alignContent })}
                />
              </Field>
            </>
          )}
        </>
      )}
      {node.type === 'text' && (
        <>
          <h3>text</h3>
          <textarea
            rows={3}
            value={node.text}
            onChange={(e) => onChange({ text: e.target.value })}
          />
          <Field label="size / line">
            <Num value={node.fontSize} onChange={(fontSize) => onChange({ fontSize })} />
            <Num value={node.lineHeight} onChange={(lineHeight) => onChange({ lineHeight })} />
          </Field>
        </>
      )}
      <h3>position</h3>
      <Field label="mode">
        <Segmented
          value={node.position ?? 'auto'}
          options={['auto', 'absolute'] as const}
          onChange={(position) => onChange({ position })}
        />
      </Field>
      {node.position === 'absolute' && (
        <>
          <Field label="left / right">
            <Num value={node.left} onChange={(left) => onChange({ left })} />
            <Num value={node.right} onChange={(right) => onChange({ right })} />
          </Field>
          <Field label="top / bottom">
            <Num value={node.top} onChange={(top) => onChange({ top })} />
            <Num value={node.bottom} onChange={(bottom) => onChange({ bottom })} />
          </Field>
          <Field label="center">
            <Segmented
              value={node.center ?? 'none'}
              options={['none', 'x', 'y', 'both'] as const}
              onChange={(c) => onChange({ center: c === 'none' ? undefined : c })}
            />
          </Field>
        </>
      )}
    </aside>
  );
}
