export type Sizing = number | 'hug' | 'fill';
export type Direction = 'row' | 'column';
export type Align = 'start' | 'center' | 'end';

export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface NodeBase {
  id?: string;
  width?: Sizing;
  height?: Sizing;
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
}

export interface FrameNode extends NodeBase {
  type: 'frame';
  direction?: Direction;
  /** 'auto' spreads children out (space-between) */
  gap?: number | 'auto';
  padding?: number | Padding;
  /** along the direction */
  align?: Align;
  /** across the direction */
  crossAlign?: Align;
  children?: LayoutNode[];
}

export interface BoxNode extends NodeBase {
  type: 'box';
}

export type LayoutNode = FrameNode | BoxNode;

export interface LayoutBox {
  node: LayoutNode;
  id?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  children: LayoutBox[];
}
