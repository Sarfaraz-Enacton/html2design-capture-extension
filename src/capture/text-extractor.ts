/**
 * Text Extractor
 * Extracts text content and typography properties
 */

import { TypographyStyles } from '../types';

/**
 * Extract text content from element
 */
export function extractTextContent(element: Element): string | undefined {
  // Check if element contains only text (no child elements)
  const hasOnlyTextChildren = Array.from(element.childNodes).every(
    node => node.nodeType === Node.TEXT_NODE
  );
  
  if (hasOnlyTextChildren) {
    const text = element.textContent?.trim();
    return text || undefined;
  }
  
  // For elements with mixed content, only extract if it's a text-focused element
  const textElements = ['p', 'span', 'a', 'button', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'label', 'li'];
  if (textElements.includes(element.tagName.toLowerCase())) {
    const text = element.textContent?.trim();
    return text || undefined;
  }
  
  return undefined;
}

/**
 * Extract typography properties from computed styles
 */
export function extractTypography(styleData: Record<string, string>): TypographyStyles | undefined {
  const fontFamily = styleData['font-family'];
  const fontSize = styleData['font-size'];
  
  // Only return typography if we have at least font info
  if (!fontFamily && !fontSize) {
    return undefined;
  }
  
  return {
    fontFamily: fontFamily || 'sans-serif',
    fontSize: parseFloat(fontSize) || 16,
    fontWeight: parseInt(styleData['font-weight']) || 400,
    lineHeight: styleData['line-height'] || 'normal',
    letterSpacing: parseFloat(styleData['letter-spacing']) || 0,
    textAlign: styleData['text-align'] || 'left'
  };
}

/**
 * Check if element is text-focused
 */
export function isTextElement(tagName: string): boolean {
  const textTags = [
    'p', 'span', 'a', 'button', 'label',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'li', 'td', 'th', 'dt', 'dd',
    'blockquote', 'pre', 'code'
  ];
  
  return textTags.includes(tagName.toLowerCase());
}

/**
 * Normalize font family (remove quotes, fallbacks)
 */
export function normalizeFontFamily(fontFamily: string): string {
  if (!fontFamily) return 'sans-serif';
  
  // Take first font in the stack
  const fonts = fontFamily.split(',');
  let firstFont = fonts[0].trim();
  
  // Remove quotes
  firstFont = firstFont.replace(/['"]/g, '');
  
  return firstFont || 'sans-serif';
}

/**
 * Parse line height to numeric value
 */
export function parseLineHeight(lineHeight: string, fontSize: number): number {
  if (!lineHeight || lineHeight === 'normal') {
    return fontSize * 1.2; // Default line height
  }
  
  // If it's a number (unitless), multiply by font size
  const numericValue = parseFloat(lineHeight);
  if (!isNaN(numericValue) && !lineHeight.includes('px') && !lineHeight.includes('%')) {
    return fontSize * numericValue;
  }
  
  // If it's pixels, return as-is
  if (lineHeight.includes('px')) {
    return numericValue;
  }
  
  // If it's percentage, calculate
  if (lineHeight.includes('%')) {
    return fontSize * (numericValue / 100);
  }
  
  return fontSize * 1.2;
}

/**
 * Parse letter spacing to numeric value
 */
export function parseLetterSpacing(letterSpacing: string): number {
  if (!letterSpacing || letterSpacing === 'normal') {
    return 0;
  }
  
  const numericValue = parseFloat(letterSpacing);
  if (isNaN(numericValue)) {
    return 0;
  }
  
  return numericValue;
}
