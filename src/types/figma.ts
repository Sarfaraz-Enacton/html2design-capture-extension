/**
 * Figma data structures
 * Represents Figma-compatible clipboard format
 */

import { FigmaNodeType } from './enums';

/**
 * Figma color (0-1 range)
 */
export interface FigmaColor {
  r: number; // 0-1
  g: number; // 0-1
  b: number; // 0-1
  a: number; // 0-1
}

/**
 * Figma gradient stop
 */
export interface FigmaGradientStop {
  position: number; // 0-1
  color: FigmaColor;
}

/**
 * Figma fill types
 */
export type FigmaFillType = 'SOLID' | 'GRADIENT_LINEAR' | 'GRADIENT_RADIAL' | 'IMAGE';

/**
 * Figma fill
 */
export interface FigmaFill {
  type: FigmaFillType;
  color?: FigmaColor;
  gradientStops?: FigmaGradientStop[];
  imageRef?: string;
  opacity?: number;
}

/**
 * Figma stroke
 */
export interface FigmaStroke {
  type: 'SOLID';
  color: FigmaColor;
  thickness: number;
}

/**
 * Figma effect types
 */
export type FigmaEffectType = 'DROP_SHADOW' | 'INNER_SHADOW' | 'LAYER_BLUR' | 'BACKGROUND_BLUR';

/**
 * Figma effect
 */
export interface FigmaEffect {
  type: FigmaEffectType;
  color?: FigmaColor;
  offset?: { x: number; y: number };
  radius: number;
  spread?: number;
  visible?: boolean;
}

/**
 * Line height
 */
export interface LineHeight {
  value: number;
  unit: 'PIXELS' | 'PERCENT' | 'AUTO';
}

/**
 * Letter spacing
 */
export interface LetterSpacing {
  value: number;
  unit: 'PIXELS' | 'PERCENT';
}

/**
 * Text alignment
 */
export type TextAlign = 'LEFT' | 'CENTER' | 'RIGHT' | 'JUSTIFIED';

/**
 * Figma node base properties
 */
export interface FigmaNodeBase {
  id: string;
  name: string;
  type: FigmaNodeType;
  visible?: boolean;
  locked?: boolean;
  
  // Layout
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  
  // Styles
  fills?: FigmaFill[];
  strokes?: FigmaStroke[];
  strokeWeight?: number;
  strokeAlign?: 'INSIDE' | 'OUTSIDE' | 'CENTER';
  effects?: FigmaEffect[];
  opacity?: number;
  blendMode?: string;
  
  // Corner radius
  cornerRadius?: number;
  rectangleCornerRadii?: [number, number, number, number];
  
  // Children
  children?: FigmaNode[];
}

/**
 * Figma frame node
 */
export interface FigmaFrame extends FigmaNodeBase {
  type: FigmaNodeType.FRAME;
  clipsContent?: boolean;
  layoutMode?: 'NONE' | 'HORIZONTAL' | 'VERTICAL';
}

/**
 * Figma text node
 */
export interface FigmaText extends FigmaNodeBase {
  type: FigmaNodeType.TEXT;
  characters: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  fontStyle?: string;
  textAlign?: TextAlign;
  lineHeight?: LineHeight;
  letterSpacing?: LetterSpacing;
  textDecoration?: 'NONE' | 'UNDERLINE' | 'STRIKETHROUGH';
}

/**
 * Figma rectangle node
 */
export interface FigmaRectangle extends FigmaNodeBase {
  type: FigmaNodeType.RECTANGLE;
}

/**
 * Figma group node
 */
export interface FigmaGroup extends FigmaNodeBase {
  type: FigmaNodeType.GROUP;
}

/**
 * Union type for all Figma nodes
 */
export type FigmaNode = FigmaFrame | FigmaText | FigmaRectangle | FigmaGroup;

/**
 * Figma metadata for clipboard
 */
export interface FigmaMeta {
  fileKey: string;
  nodeId: string;
  timestamp: number;
}

/**
 * Figma clipboard data structure
 */
export interface FigmaClipboardData {
  html: string;
  plainText?: string;
  svg?: string;
}

/**
 * Figma data payload (embedded in clipboard HTML)
 */
export interface FigmaDataPayload {
  version: string;
  nodes: FigmaNode[];
}

/**
 * Figma styles (for mapping)
 */
export interface FigmaStyles {
  fills?: FigmaFill[];
  strokes?: FigmaStroke[];
  effects?: FigmaEffect[];
  cornerRadius?: number;
  opacity?: number;
}
