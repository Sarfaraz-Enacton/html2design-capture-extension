/**
 * Chrome DevTools Protocol data structures
 * Based on CDP DOMSnapshot domain
 */

/**
 * Index into the strings array
 */
export type StringIndex = number;

/**
 * Whitelist of computed styles requested from CDP snapshots.
 * LayoutTreeSnapshot.styles returns values aligned to this order.
 */
export const CAPTURED_STYLE_PROPERTIES = [
  'position',
  'display',
  'visibility',
  'width',
  'height',
  'top',
  'left',
  'right',
  'bottom',
  'margin',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border',
  'border-width',
  'border-style',
  'border-color',
  'border-top',
  'border-right',
  'border-bottom',
  'border-left',
  'border-radius',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-right-radius',
  'border-bottom-left-radius',
  'background',
  'background-color',
  'background-image',
  'background-size',
  'background-position',
  'background-repeat',
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'line-height',
  'letter-spacing',
  'text-align',
  'text-decoration',
  'text-transform',
  'box-shadow',
  'opacity',
  'transform',
  'z-index',
  'flex',
  'flex-direction',
  'justify-content',
  'align-items',
  'gap',
  'grid-template-columns',
  'grid-template-rows'
] as const;

/**
 * Rare boolean data structure
 */
export interface RareBooleanData {
  index: number[];
}

/**
 * Rare string data structure
 */
export interface RareStringData {
  index: number[];
  value: StringIndex[];
}

/**
 * Node tree snapshot from CDP
 */
export interface NodeTreeSnapshot {
  parentIndex?: number[];
  nodeType?: number[];
  nodeName?: StringIndex[];
  nodeValue?: StringIndex[];
  backendNodeId?: number[];
  attributes?: number[][];
  textValue?: RareStringData;
  inputValue?: RareStringData;
  currentSourceURL?: RareStringData;
  isClickable?: RareBooleanData;
}

/**
 * Layout tree snapshot from CDP
 */
export interface LayoutTreeSnapshot {
  nodeIndex: number[];
  styles: number[][];
  bounds: number[][];
  text: StringIndex[];
  stackingContexts?: RareBooleanData;
  paintOrders?: number[];
  offsetRects?: number[][];
  scrollRects?: number[][];
  clientRects?: number[][];
}

/**
 * Text box snapshot from CDP
 */
export interface TextBoxSnapshot {
  layoutIndex: number[];
  bounds: number[][];
  start: number[];
  length: number[];
}

/**
 * Document snapshot from CDP
 */
export interface DocumentSnapshot {
  documentURL: StringIndex;
  title: StringIndex;
  baseURL: StringIndex;
  frameId: StringIndex;
  nodes: NodeTreeSnapshot;
  layout: LayoutTreeSnapshot;
  textBoxes: TextBoxSnapshot;
  scrollOffsetX?: number;
  scrollOffsetY?: number;
  contentWidth?: number;
  contentHeight?: number;
}

/**
 * Complete CDP snapshot result
 */
export interface CDPSnapshot {
  documents: DocumentSnapshot[];
  strings: string[];
}

/**
 * CDP snapshot options
 */
export interface SnapshotOptions {
  computedStyles: string[];
  includeDOMRects: boolean;
  includePaintOrder: boolean;
}
