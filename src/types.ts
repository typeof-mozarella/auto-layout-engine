export type Sizing = number | 'hug' | 'fill';
export type Direction = 'row' | 'column';
export type Align = 'start' | 'center' | 'end';
/** crossAlign only. wip */
export type CrossAlign = Align | 'baseline';

export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export type PaddingInput =
  | number
  | [vertical: number, horizontal: number]
  | [top: number, right: number, bottom: number, left: number]
  | Partial<Padding>;

interface NodeBase {
  id?: string;
  width?: Sizing;
  height?: Sizing;
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
  /**
   * 'absolute' = ignored by auto layout and placed by insets from the parent's
   * edges. With both left and right (or top and bottom), 'fill' stretches between them.
   */
  position?: 'auto' | 'absolute';
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
  /** absolute only: center in the parent along x, y or both (insets are ignored on that axis) */
  center?: 'x' | 'y' | 'both';
}

export interface FrameNode extends NodeBase {
  type: 'frame';
  direction?: Direction;
  /** 'auto' spreads children out (space-between) */
  gap?: number | 'auto';
  padding?: PaddingInput;
  /** along the direction */
  align?: Align;
  /** across the direction */
  crossAlign?: CrossAlign;
  /** wrap children onto more lines, row frames only (same as Figma) */
  wrap?: boolean;
  /** space between wrapped lines, 'auto' spreads them out */
  crossGap?: number | 'auto';
  /** where the block of wrapped lines sits, defaults to crossAlign */
  alignContent?: Align;
  children?: LayoutNode[];
}

export interface BoxNode extends NodeBase {
  type: 'box';
}

export interface TextNode extends NodeBase {
  type: 'text';
  text: string;
  fontFamily?: string;
  fontSize?: number;
  lineHeight?: number;
  fontWeight?: number;
  /** overrides LayoutOptions.measureText for this node */
  measure?: MeasureFn;
}

export type LayoutNode = FrameNode | BoxNode | TextNode;

export interface Size {
  width: number;
  height: number;
}

/**
 * Text measuring is left to the caller (canvas, DOM, a font library...).
 * maxWidth undefined = unconstrained, i.e. one line.
 */
export type MeasureFn = (
  node: TextNode,
  maxWidth: number | undefined,
) => Size & {
  /** distance from the top to the first baseline, for crossAlign: 'baseline' */
  baseline?: number;
};

export interface LayoutOptions {
  measureText?: MeasureFn;
  /** space available to a root set to 'fill' (a root with nothing to fill hugs) */
  width?: number;
  height?: number;
  /** snap the result to whole pixels */
  round?: boolean;
}

export interface LayoutBox {
  node: LayoutNode;
  id?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  children: LayoutBox[];
}
