/**
 * Style Processor
 * Processes and caches computed styles
 */

import { ComputedStyles, RGBAColor, Rectangle } from '../types';

/**
 * Style cache for reused CSS classes
 */
const styleCache = new Map<string, Partial<ComputedStyles>>();

/**
 * Compute styles from CDP style data
 */
export function computeStyles(
  styleData: Record<string, string>,
  bounds: Rectangle,
  className?: string
): ComputedStyles {
  // Check cache first
  if (className && styleCache.has(className)) {
    const cached = styleCache.get(className)!;
    return {
      ...cached,
      position: { x: bounds.x, y: bounds.y },
      dimensions: { width: bounds.width, height: bounds.height }
    } as ComputedStyles;
  }
  
  const styles: ComputedStyles = {
    position: { x: bounds.x, y: bounds.y },
    dimensions: { width: bounds.width, height: bounds.height },
    colors: {},
    borders: {},
    effects: []
  };
  
  // Extract colors
  if (styleData['background-color']) {
    styles.colors.background = resolveColor(styleData['background-color']);
  }
  if (styleData['color']) {
    styles.colors.color = resolveColor(styleData['color']);
  }
  if (styleData['background-image']) {
    styles.colors.backgroundImage = styleData['background-image'];
  }
  
  // Extract typography
  if (styleData['font-family'] || styleData['font-size']) {
    styles.typography = {
      fontFamily: styleData['font-family'] || 'sans-serif',
      fontSize: parseFloat(styleData['font-size']) || 16,
      fontWeight: parseInt(styleData['font-weight']) || 400,
      lineHeight: styleData['line-height'] || 'normal',
      letterSpacing: parseFloat(styleData['letter-spacing']) || 0,
      textAlign: styleData['text-align'] || 'left'
    };
  }
  
  // Extract borders
  styles.borders = {
    top: parseBorderSide(styleData, 'top'),
    right: parseBorderSide(styleData, 'right'),
    bottom: parseBorderSide(styleData, 'bottom'),
    left: parseBorderSide(styleData, 'left')
  };
  
  // Extract border radius
  const borderRadius = parseBorderRadius(styleData);
  if (borderRadius) {
    styles.borders.radius = borderRadius;
  }
  
  // Extract other properties
  styles.display = styleData['display'];
  styles.visibility = styleData['visibility'];
  styles.opacity = parseFloat(styleData['opacity']) || 1;
  styles.transform = styleData['transform'];
  styles.zIndex = parseInt(styleData['z-index']) || undefined;
  
  // Cache if className provided
  if (className) {
    styleCache.set(className, { ...styles });
  }
  
  return styles;
}

/**
 * Resolve CSS color to RGBA
 */
export function resolveColor(colorValue: string): RGBAColor | undefined {
  if (!colorValue || colorValue === 'transparent' || colorValue === 'none') {
    return undefined;
  }
  
  // Handle rgb/rgba
  const rgbaMatch = colorValue.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (rgbaMatch) {
    return {
      r: parseInt(rgbaMatch[1]),
      g: parseInt(rgbaMatch[2]),
      b: parseInt(rgbaMatch[3]),
      a: rgbaMatch[4] ? parseFloat(rgbaMatch[4]) : 1
    };
  }
  
  // Handle hex colors
  const hexMatch = colorValue.match(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/);
  if (hexMatch) {
    let hex = hexMatch[1];
    
    // Expand shorthand (e.g., #abc -> #aabbcc)
    if (hex.length === 3) {
      hex = hex.split('').map(c => c + c).join('');
    }
    
    return {
      r: parseInt(hex.substr(0, 2), 16),
      g: parseInt(hex.substr(2, 2), 16),
      b: parseInt(hex.substr(4, 2), 16),
      a: 1
    };
  }
  
  // Handle hsl/hsla
  const hslMatch = colorValue.match(/hsla?\((\d+),\s*([\d.]+)%,\s*([\d.]+)%(?:,\s*([\d.]+))?\)/);
  if (hslMatch) {
    const h = parseInt(hslMatch[1]);
    const s = parseFloat(hslMatch[2]) / 100;
    const l = parseFloat(hslMatch[3]) / 100;
    const a = hslMatch[4] ? parseFloat(hslMatch[4]) : 1;
    
    return hslToRgb(h, s, l, a);
  }
  
  // Handle named colors (basic set)
  const namedColors: Record<string, RGBAColor> = {
    'black': { r: 0, g: 0, b: 0, a: 1 },
    'white': { r: 255, g: 255, b: 255, a: 1 },
    'red': { r: 255, g: 0, b: 0, a: 1 },
    'green': { r: 0, g: 128, b: 0, a: 1 },
    'blue': { r: 0, g: 0, b: 255, a: 1 },
    'yellow': { r: 255, g: 255, b: 0, a: 1 },
    'cyan': { r: 0, g: 255, b: 255, a: 1 },
    'magenta': { r: 255, g: 0, b: 255, a: 1 },
    'gray': { r: 128, g: 128, b: 128, a: 1 },
    'grey': { r: 128, g: 128, b: 128, a: 1 }
  };
  
  return namedColors[colorValue.toLowerCase()];
}

/**
 * Convert HSL to RGB
 */
function hslToRgb(h: number, s: number, l: number, a: number): RGBAColor {
  h = h / 360;
  
  let r, g, b;
  
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
    a
  };
}

/**
 * Parse border side
 */
function parseBorderSide(
  styleData: Record<string, string>,
  side: string
): { width: number; style: string; color: RGBAColor } | undefined {
  const width = parseFloat(styleData[`border-${side}-width`]) || 0;
  if (width === 0) return undefined;
  
  const style = styleData[`border-${side}-style`] || 'solid';
  const colorStr = styleData[`border-${side}-color`];
  const color = resolveColor(colorStr);
  
  if (!color) return undefined;
  
  return { width, style, color };
}

/**
 * Parse border radius
 */
function parseBorderRadius(styleData: Record<string, string>): {
  topLeft: number;
  topRight: number;
  bottomRight: number;
  bottomLeft: number;
} | undefined {
  const topLeft = parseFloat(styleData['border-top-left-radius']) || 0;
  const topRight = parseFloat(styleData['border-top-right-radius']) || 0;
  const bottomRight = parseFloat(styleData['border-bottom-right-radius']) || 0;
  const bottomLeft = parseFloat(styleData['border-bottom-left-radius']) || 0;
  
  if (topLeft === 0 && topRight === 0 && bottomRight === 0 && bottomLeft === 0) {
    return undefined;
  }
  
  return { topLeft, topRight, bottomRight, bottomLeft };
}

/**
 * Clear style cache
 */
export function clearStyleCache(): void {
  styleCache.clear();
}
