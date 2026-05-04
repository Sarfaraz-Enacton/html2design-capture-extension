/**
 * Effects Extractor
 * Extracts shadows and gradients from CSS
 */

import { Shadow, Gradient, GradientStop, RGBAColor } from '../types';
import { resolveColor } from './style-processor';

/**
 * Extract box-shadow into Shadow objects
 */
export function extractBoxShadow(boxShadowValue: string): Shadow[] {
  if (!boxShadowValue || boxShadowValue === 'none') {
    return [];
  }
  
  const shadows: Shadow[] = [];
  
  // Split multiple shadows (comma-separated, but not inside rgb/rgba)
  const shadowStrings = splitShadows(boxShadowValue);
  
  for (const shadowStr of shadowStrings) {
    const shadow = parseSingleShadow(shadowStr.trim());
    if (shadow) {
      shadows.push(shadow);
    }
  }
  
  return shadows;
}

/**
 * Split multiple box-shadow values
 */
function splitShadows(value: string): string[] {
  const shadows: string[] = [];
  let current = '';
  let depth = 0;
  
  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    
    if (char === '(') depth++;
    if (char === ')') depth--;
    
    if (char === ',' && depth === 0) {
      shadows.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  
  if (current.trim()) {
    shadows.push(current.trim());
  }
  
  return shadows;
}

/**
 * Parse a single box-shadow value
 */
function parseSingleShadow(shadowStr: string): Shadow | null {
  // box-shadow: [inset] <offset-x> <offset-y> <blur-radius> <spread-radius> <color>
  
  const isInset = shadowStr.includes('inset');
  const type: 'drop' | 'inner' = isInset ? 'inner' : 'drop';
  
  // Remove 'inset' keyword
  let remaining = shadowStr.replace(/\binset\b/g, '').trim();
  
  // Extract color (can be at start or end)
  let color: RGBAColor | undefined;
  let colorMatch = remaining.match(/(rgba?\([^)]+\)|hsla?\([^)]+\)|#[0-9a-fA-F]{3,6}|\b\w+\b)/);
  
  if (colorMatch) {
    color = resolveColor(colorMatch[0]);
    remaining = remaining.replace(colorMatch[0], '').trim();
  }
  
  // Extract numeric values
  const numbers = remaining.match(/-?[\d.]+px/g);
  if (!numbers || numbers.length < 2) {
    return null;
  }
  
  const offsetX = parseFloat(numbers[0]) || 0;
  const offsetY = parseFloat(numbers[1]) || 0;
  const blurRadius = numbers[2] ? parseFloat(numbers[2]) : 0;
  const spreadRadius = numbers[3] ? parseFloat(numbers[3]) : 0;
  
  // Default color if not found
  if (!color) {
    color = { r: 0, g: 0, b: 0, a: 1 };
  }
  
  return {
    type,
    offsetX,
    offsetY,
    blurRadius,
    spreadRadius,
    color
  };
}

/**
 * Extract gradient from background-image
 */
export function extractGradient(backgroundImage: string): Gradient | null {
  if (!backgroundImage || backgroundImage === 'none') {
    return null;
  }
  
  // Check for linear-gradient
  const linearMatch = backgroundImage.match(/linear-gradient\(([^)]+)\)/);
  if (linearMatch) {
    return parseLinearGradient(linearMatch[1]);
  }
  
  // Check for radial-gradient
  const radialMatch = backgroundImage.match(/radial-gradient\(([^)]+)\)/);
  if (radialMatch) {
    return parseRadialGradient(radialMatch[1]);
  }
  
  return null;
}

/**
 * Parse linear-gradient
 */
function parseLinearGradient(content: string): Gradient | null {
  // linear-gradient([angle | to direction], color-stop1, color-stop2, ...)
  
  const parts = content.split(',').map(p => p.trim());
  if (parts.length < 2) return null;
  
  let angle = 180; // Default: to bottom (180deg)
  let startIndex = 0;
  
  // Check if first part is angle or direction
  const firstPart = parts[0];
  if (firstPart.includes('deg')) {
    angle = parseFloat(firstPart);
    startIndex = 1;
  } else if (firstPart.startsWith('to ')) {
    // Convert direction to angle
    const direction = firstPart.replace('to ', '');
    angle = directionToAngle(direction);
    startIndex = 1;
  }
  
  // Parse color stops
  const stops = parseColorStops(parts.slice(startIndex));
  if (stops.length < 2) return null;
  
  return {
    type: 'linear',
    angle,
    stops
  };
}

/**
 * Parse radial-gradient
 */
function parseRadialGradient(content: string): Gradient | null {
  // radial-gradient([shape size at position], color-stop1, color-stop2, ...)
  
  const parts = content.split(',').map(p => p.trim());
  if (parts.length < 2) return null;
  
  let startIndex = 0;
  
  // Check if first part is shape/size/position
  const firstPart = parts[0];
  if (firstPart.includes('circle') || firstPart.includes('ellipse') || firstPart.includes('at')) {
    startIndex = 1;
  }
  
  // Parse color stops
  const stops = parseColorStops(parts.slice(startIndex));
  if (stops.length < 2) return null;
  
  return {
    type: 'radial',
    stops
  };
}

/**
 * Parse color stops
 */
function parseColorStops(stopStrings: string[]): GradientStop[] {
  const stops: GradientStop[] = [];
  
  for (let i = 0; i < stopStrings.length; i++) {
    const stopStr = stopStrings[i].trim();
    
    // Extract color and position
    // Format: "color position" or just "color"
    const parts = stopStr.split(/\s+/);
    
    let colorStr = parts[0];
    let position = i / (stopStrings.length - 1); // Default: evenly distributed
    
    // Check if there's a position value
    if (parts.length > 1) {
      const posStr = parts[parts.length - 1];
      if (posStr.includes('%')) {
        position = parseFloat(posStr) / 100;
      } else if (posStr.includes('px')) {
        // For px values, we'd need total length - skip for now
        position = i / (stopStrings.length - 1);
      }
      
      // Color might be multiple parts (e.g., "rgb(255, 0, 0)")
      colorStr = parts.slice(0, -1).join(' ');
    }
    
    const color = resolveColor(colorStr);
    if (color) {
      stops.push({ position, color });
    }
  }
  
  return stops;
}

/**
 * Convert CSS direction to angle
 */
function directionToAngle(direction: string): number {
  const directions: Record<string, number> = {
    'top': 0,
    'right': 90,
    'bottom': 180,
    'left': 270,
    'top right': 45,
    'right top': 45,
    'bottom right': 135,
    'right bottom': 135,
    'bottom left': 225,
    'left bottom': 225,
    'top left': 315,
    'left top': 315
  };
  
  return directions[direction] || 180;
}
