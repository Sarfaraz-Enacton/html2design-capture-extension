/**
 * Style Mapper
 * Maps CSS styles to Figma styles
 */

import {
  ComputedStyles,
  RGBAColor,
  FigmaColor,
  FigmaFill,
  FigmaStroke,
  FigmaEffect,
  FigmaStyles,
  Shadow,
  Gradient,
  BorderStyles
} from '../types';

/**
 * Map computed styles to Figma styles
 */
export function mapStyles(styles: ComputedStyles): FigmaStyles {
  const figmaStyles: FigmaStyles = {};
  
  // Map fills (background colors and gradients)
  const fills = mapFills(styles);
  if (fills.length > 0) {
    figmaStyles.fills = fills;
  }
  
  // Map strokes (borders)
  const strokes = mapBorders(styles.borders);
  if (strokes.length > 0) {
    figmaStyles.strokes = strokes;
  }
  
  // Map effects (shadows)
  const effects = mapShadows(styles.effects);
  if (effects.length > 0) {
    figmaStyles.effects = effects;
  }
  
  // Map corner radius
  if (styles.borders.radius) {
    const radius = styles.borders.radius;
    // Check if all corners are the same
    if (radius.topLeft === radius.topRight && 
        radius.topRight === radius.bottomRight && 
        radius.bottomRight === radius.bottomLeft) {
      figmaStyles.cornerRadius = radius.topLeft;
    }
  }
  
  // Map opacity
  if (styles.opacity !== undefined && styles.opacity < 1) {
    figmaStyles.opacity = styles.opacity;
  }
  
  return figmaStyles;
}

/**
 * Map fills (background colors, gradients, images)
 */
function mapFills(styles: ComputedStyles): FigmaFill[] {
  const fills: FigmaFill[] = [];
  
  // Background color
  if (styles.colors.background) {
    fills.push({
      type: 'SOLID',
      color: mapColor(styles.colors.background)
    });
  }
  
  // TODO: Add gradient support when gradient extraction is integrated
  
  return fills;
}

/**
 * Map color from RGBA (0-255) to Figma color (0-1)
 */
export function mapColor(color: RGBAColor): FigmaColor {
  return {
    r: color.r / 255,
    g: color.g / 255,
    b: color.b / 255,
    a: color.a
  };
}

/**
 * Map borders to Figma strokes
 */
export function mapBorders(borders: BorderStyles): FigmaStroke[] {
  const strokes: FigmaStroke[] = [];
  
  // For now, just use the top border if it exists
  // TODO: Handle different borders on different sides
  const border = borders.top || borders.right || borders.bottom || borders.left;
  
  if (border) {
    strokes.push({
      type: 'SOLID',
      color: mapColor(border.color),
      thickness: border.width
    });
  }
  
  return strokes;
}

/**
 * Map shadows to Figma effects
 */
export function mapShadows(effects: Array<{ type: string; properties: Shadow | any }>): FigmaEffect[] {
  const figmaEffects: FigmaEffect[] = [];
  
  for (const effect of effects) {
    if (effect.type === 'shadow') {
      const shadow = effect.properties as Shadow;
      figmaEffects.push({
        type: shadow.type === 'inner' ? 'INNER_SHADOW' : 'DROP_SHADOW',
        color: mapColor(shadow.color),
        offset: {
          x: shadow.offsetX,
          y: shadow.offsetY
        },
        radius: shadow.blurRadius,
        spread: shadow.spreadRadius
      });
    }
  }
  
  return figmaEffects;
}

/**
 * Map gradient to Figma gradient fill
 */
export function mapGradient(gradient: Gradient): FigmaFill {
  const gradientStops = gradient.stops.map(stop => ({
    position: stop.position,
    color: mapColor(stop.color)
  }));
  
  return {
    type: gradient.type === 'linear' ? 'GRADIENT_LINEAR' : 'GRADIENT_RADIAL',
    gradientStops
  };
}
