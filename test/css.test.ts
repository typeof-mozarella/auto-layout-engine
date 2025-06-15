import { describe, expect, it } from 'vitest';
import { toCSS, toHTML, toStylesheet } from '../src/index.js';

describe('toCSS', () => {
  it('frame -> flex container', () => {
    const c = toCSS({
      type: 'frame',
      direction: 'column',
      width: 200,
      gap: 8,
      padding: [4, 12],
      align: 'center',
      crossAlign: 'end',
    });
    expect(c.style).toMatchObject({
      display: 'flex',
      'flex-direction': 'column',
      width: '200px',
      'row-gap': '8px',
      padding: '4px 12px 4px 12px',
      'justify-content': 'center',
      'align-items': 'flex-end',
    });
  });

  it('wrap', () => {
    const c = toCSS({ type: 'frame', wrap: true, gap: 4, crossGap: 8, crossAlign: 'end' });
    expect(c.style).toMatchObject({
      'flex-wrap': 'wrap',
      'column-gap': '4px',
      'row-gap': '8px',
      'align-content': 'flex-end',
    });
  });

  it('space-between', () => {
    expect(toCSS({ type: 'frame', gap: 'auto' }).style['justify-content']).toBe('space-between');
  });

  it('children: fixed / fill / stretch', () => {
    const c = toCSS({
      type: 'frame',
      width: 300,
      height: 100,
      children: [
        { type: 'box', width: 40, height: 'fill' },
        { type: 'box', width: 'fill', height: 20, maxWidth: 100 },
      ],
    });
    expect(c.children[0].style).toMatchObject({
      flex: '0 0 auto',
      width: '40px',
      'align-self': 'stretch',
    });
    expect(c.children[1].style).toMatchObject({
      flex: '1 1 0px',
      'min-width': '0px',
      'max-width': '100px',
      height: '20px',
    });
  });

  it('column children use height as the main axis', () => {
    const c = toCSS({
      type: 'frame',
      direction: 'column',
      height: 300,
      children: [{ type: 'box', width: 10, height: 'fill' }],
    });
    expect(c.children[0].style).toMatchObject({
      flex: '1 1 0px',
      'min-height': '0px',
      width: '10px',
    });
  });

  it('hug width is max-content, not auto', () => {
    const c = toCSS({
      type: 'frame',
      direction: 'column',
      width: 100,
      children: [{ type: 'text', text: 'a long label' }],
    });
    expect(c.children[0].style.width).toBe('max-content');
    expect(toCSS({ type: 'frame' }).style.width).toBe('max-content');
  });

  it('text keeps its font', () => {
    const c = toCSS({ type: 'text', text: 'hi', fontSize: 12, lineHeight: 16, fontWeight: 600 });
    expect(c.text).toBe('hi');
    expect(c.style).toMatchObject({
      'font-size': '12px',
      'line-height': '16px',
      'font-weight': '600',
    });
  });
});

describe('toCSS: edges', () => {
  it('root fill is 100%', () => {
    const c = toCSS({ type: 'frame', width: 'fill', height: 'fill' }, { width: 10, height: 10 });
    expect(c.style).toMatchObject({ width: '100%', height: '100%' });
  });

  it('centered absolute hug box gets max-content on both axes', () => {
    const c = toCSS({
      type: 'frame',
      width: 100,
      height: 100,
      children: [{ type: 'frame', position: 'absolute', center: 'both' }],
    });
    expect(c.children[0].style).toMatchObject({
      position: 'absolute',
      width: 'max-content',
      height: 'max-content',
      left: '0px',
      right: '0px',
      top: '0px',
      bottom: '0px',
      'margin-left': 'auto',
      'margin-right': 'auto',
      'margin-top': 'auto',
      'margin-bottom': 'auto',
    });
  });

  it("crossGap: 'auto' -> align-content: space-between", () => {
    const c = toCSS({ type: 'frame', wrap: true, crossGap: 'auto' });
    expect(c.style['align-content']).toBe('space-between');
    expect(c.style['row-gap']).toBeUndefined();
  });

  it('fill child with a min keeps it instead of 0', () => {
    const c = toCSS({
      type: 'frame',
      width: 100,
      children: [{ type: 'box', width: 'fill', minWidth: 30 }],
    });
    expect(c.children[0].style['min-width']).toBe('30px');
  });
});

describe('toHTML', () => {
  it('nests and escapes', () => {
    const html = toHTML({
      type: 'frame',
      id: 'root',
      width: 10,
      height: 10,
      children: [{ type: 'text', text: '<b>&' }],
    });
    expect(html).toContain('data-id="root"');
    expect(html).toContain('&lt;b&gt;&amp;</div>');
    expect(html.split('\n')).toHaveLength(3);
  });
});

describe('toStylesheet', () => {
  const tree = {
    type: 'frame' as const,
    width: 200,
    gap: 4,
    children: [
      { type: 'box' as const, width: 10, height: 10 },
      { type: 'box' as const, width: 10, height: 10 },
      { type: 'box' as const, width: 20, height: 10, id: 'wide' },
    ],
  };

  it('shares classes between identical styles', () => {
    const { html, css } = toStylesheet(tree);
    expect(html.match(/class="al-1"/g)).toHaveLength(2);
    expect(html).toContain('data-id="wide" class="al-2"');
    expect(css.match(/^\.al-\d+ \{$/gm)).toHaveLength(3);
  });

  it('same declarations as the inline version', () => {
    const { css } = toStylesheet(tree, { prefix: 'x' });
    expect(css).toContain('.x-0 {\n  box-sizing: border-box;\n  display: flex;');
    expect(css).toContain('  width: 20px;');
    expect(toHTML(tree)).not.toContain('class=');
  });
});
