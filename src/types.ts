export type Sizing = number | 'hug' | 'fill';
export type Direction = 'row' | 'column';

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
}

export interface FrameNode extends NodeBase {
  type: 'frame';
  direction?: Direction;
  gap?: number;
  padding?: number | Padding;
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
