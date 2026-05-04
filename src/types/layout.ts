/**
 * Internal layout data structures
 * Represents the processed DOM tree with computed styles
 */

import { NodeType } from './enums';

/**
 * Rectangle representing element bounds
 */
export interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Position coordinates
 */
export interface Position {
  x: number;
  y: number;
}

/**
 * Dimensions
 */
export interface Dimensions {
  width: number;
  height: number;
}

/**
 * RGBA color (0-255 range)
 */
export interface RGBAColor {
  r: number; // 0-255
  g: number; // 0-255
  b: number; // 0-255
  a: number; // 0-1
}

/**
 * Color styles
 */
export interface ColorStyles {
  background?: RGBAColor;
  backgroundImage?: string;
  color?: RGBAColor;
}

/**
 * Typography styles
 */
export interface TypographyStyles {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number | string;
  letterSpacing: number;
  textAlign: string;
}

/**
 * Border side
 */
export interface BorderSide {
  width: number;
  style: string;
  color: RGBAColor;
}

/**
 * Border radius
 */
export interface BorderRadius {
  topLeft: number;
  topRight: number;
  bottomRight: number;
  bottomLeft: number;
}

/**
 * Border styles
 */
export interface BorderStyles {
  top?: BorderSide;
  right?: BorderSide;
  bottom?: BorderSide;
  left?: BorderSide;
  radius?: BorderRadius;
}

/**
 * Shadow effect
 */
export interface Shadow {
  type: 'drop' | 'inner';
  offsetX: number;
  offsetY: number;
  blurRadius: number;
  spreadRadius: number;
  color: RGBAColor;
}

/**
 * Gradient stop
 */
export interface GradientStop {
  position: number; // 0-1
  color: RGBAColor;
}

/**
 * Gradient
 */
export interface Gradient {
  type: 'linear' | 'radial';
  angle?: number;
  stops: GradientStop[];
}

/**
 * Blur effect
 */
export interface BlurEffect {
  radius: number;
}

/**
 * Effect (shadow or blur)
 */
export interface Effect {
  type: 'shadow' | 'blur';
  properties: Shadow | BlurEffect;
}

/**
 * Computed styles for an element
 */
export interface ComputedStyles {
  position: Position;
  dimensions: Dimensions;
  colors: ColorStyles;
  typography?: TypographyStyles;
  borders: BorderStyles;
  effects: Effect[];
  display?: string;
  visibility?: string;
  opacity?: number;
  transform?: string;
  zIndex?: number;
}

/**
 * Layout node representing a single element
 */
export interface LayoutNode {
  id: string;
  type: NodeType;
  tagName: string;
  bounds: Rectangle;
  styles: ComputedStyles;
  children: LayoutNode[];
  textContent?: string;
  imageUrl?: string;
}

/**
 * Layout tree representing the entire page structure
 */
export interface LayoutTree {
  root: LayoutNode;
  nodeCount: number;
  maxDepth: number;
}
