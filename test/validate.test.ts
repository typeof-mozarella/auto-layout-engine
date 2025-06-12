import { describe, expect, it } from 'vitest';
import { createMonoMeasurer, validate } from '../src/index.js';

const codes = (...args: Parameters<typeof validate>) => validate(...args).map((i) => i.code);

describe('validate', () => {
  it('is quiet for a normal tree', () => {
    expect(
      validate(
        {
          type: 'frame',
          width: 200,
          children: [
            { type: 'box', width: 'fill', height: 10 },
            { type: 'text', text: 'hi' },
          ],
        },
        { measureText: createMonoMeasurer() },
      ),
    ).toEqual([]);
  });

  it('fill inside hug', () => {
    expect(
      validate({
        type: 'frame',
        direction: 'column',
        children: [{ type: 'box', width: 'fill', height: 'fill' }],
      }),
    ).toEqual([
      {
        path: 'r.0',
        code: 'fill-in-hug',
        message: 'height is fill inside a frame that hugs, it hugs too',
      },
    ]);
  });

  it('follows the cascade', () => {
    const issues = validate({
      type: 'frame',
      children: [{ type: 'frame', width: 'fill', children: [{ type: 'box', width: 'fill' }] }],
    });
    expect(issues.map((i) => [i.path, i.code])).toEqual([
      ['r.0', 'fill-in-hug'],
      ['r.0.0', 'fill-in-hug'],
    ]);
  });

  it('absolute children are not in the flow', () => {
    expect(
      codes({ type: 'frame', children: [{ type: 'box', width: 'fill', position: 'absolute' }] }),
    ).toEqual([]);
  });

  it('wrap on a column, crossGap without wrap', () => {
    expect(codes({ type: 'frame', direction: 'column', wrap: true })).toEqual(['wrap-column']);
    expect(codes({ type: 'frame', crossGap: 4 })).toEqual(['no-wrap']);
  });

  it('fill items in a wrapping row want a minWidth', () => {
    expect(
      codes({
        type: 'frame',
        width: 300,
        wrap: true,
        children: [
          { type: 'box', width: 'fill' },
          { type: 'box', width: 'fill', minWidth: 100 },
        ],
      }),
    ).toEqual(['fill-wrap']);
  });

  it('root fill without a size', () => {
    expect(codes({ type: 'frame', width: 'fill' })).toEqual(['root-fill']);
    expect(codes({ type: 'frame', width: 'fill' }, { width: 100 })).toEqual([]);
  });

  it('min > max, center in flow, text without measure', () => {
    expect(
      codes({
        type: 'frame',
        children: [
          { type: 'box', minWidth: 10, maxWidth: 5 },
          { type: 'box', center: 'x' },
          { type: 'text', text: 'x' },
        ],
      }),
    ).toEqual(['min-max', 'center-in-flow', 'no-measure']);
  });
});
