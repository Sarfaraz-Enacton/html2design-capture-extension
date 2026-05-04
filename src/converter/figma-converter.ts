/**
 * Figma Converter
 * Converts layout tree to Figma-compatible clipboard format
 */

import {
  LayoutTree,
  LayoutNode,
  FigmaNode,
  FigmaFrame,
  FigmaText,
  FigmaRectangle,
  FigmaClipboardData,
  FigmaDataPayload,
  FigmaMeta,
  FigmaNodeType
} from '../types';
import { mapStyles, mapColor } from './style-mapper';

export class FigmaConverter {
  /**
   * Convert layout tree to Figma clipboard data
   */
  convert(layoutTree: LayoutTree): FigmaClipboardData {
    console.log('Converting layout tree to Figma format', {
      nodeCount: layoutTree.nodeCount
    });
    
    // Convert root node and children
    const figmaNode = this.mapToFigmaNode(layoutTree.root);
    
    // Format for clipboard
    const clipboardData = this.formatForClipboard([figmaNode], layoutTree.root);
    
    console.log('Conversion complete');
    
    return clipboardData;
  }
  
  /**
   * Map layout node to appropriate Figma node type
   */
  mapToFigmaNode(node: LayoutNode): FigmaNode {
    // Determine node type based on element
    if (node.textContent && node.children.length === 0) {
      return this.mapTextElement(node);
    }
    
    if (node.imageUrl) {
      return this.mapImageElement(node);
    }
    
    // Default to frame for block elements
    return this.mapBlockElement(node);
  }
  
  /**
   * Map block element to Figma FRAME
   */
  mapBlockElement(node: LayoutNode): FigmaFrame {
    const styles = mapStyles(node.styles);
    
    const frame: FigmaFrame = {
      id: node.id,
      name: node.tagName,
      type: FigmaNodeType.FRAME,
      x: node.bounds.x,
      y: node.bounds.y,
      width: node.bounds.width,
      height: node.bounds.height,
      children: node.children.map(child => this.mapToFigmaNode(child)),
      ...styles
    };
    
    return frame;
  }
  
  /**
   * Map text element to Figma TEXT
   */
  mapTextElement(node: LayoutNode): FigmaText {
    const styles = mapStyles(node.styles);
    
    const text: FigmaText = {
      id: node.id,
      name: node.tagName,
      type: FigmaNodeType.TEXT,
      x: node.bounds.x,
      y: node.bounds.y,
      width: node.bounds.width,
      height: node.bounds.height,
      characters: node.textContent || '',
      ...styles
    };
    
    // Add typography properties
    if (node.styles.typography) {
      text.fontFamily = node.styles.typography.fontFamily;
      text.fontSize = node.styles.typography.fontSize;
      text.fontWeight = node.styles.typography.fontWeight;
      text.textAlign = this.mapTextAlign(node.styles.typography.textAlign);
      text.lineHeight = {
        value: typeof node.styles.typography.lineHeight === 'number' 
          ? node.styles.typography.lineHeight 
          : node.styles.typography.fontSize * 1.2,
        unit: 'PIXELS'
      };
      text.letterSpacing = {
        value: node.styles.typography.letterSpacing,
        unit: 'PIXELS'
      };
    }
    
    // Add text color
    if (node.styles.colors.color) {
      text.fills = [{
        type: 'SOLID',
        color: mapColor(node.styles.colors.color)
      }];
    }
    
    return text;
  }
  
  /**
   * Map CSS text-align to Figma TextAlign
   */
  private mapTextAlign(textAlign: string): 'LEFT' | 'CENTER' | 'RIGHT' | 'JUSTIFIED' {
    switch (textAlign.toLowerCase()) {
      case 'center': return 'CENTER';
      case 'right': return 'RIGHT';
      case 'justify': return 'JUSTIFIED';
      default: return 'LEFT';
    }
  }
  
  /**
   * Map image element to Figma RECTANGLE with image fill
   */
  mapImageElement(node: LayoutNode): FigmaRectangle {
    const rectangle: FigmaRectangle = {
      id: node.id,
      name: node.tagName,
      type: FigmaNodeType.RECTANGLE,
      x: node.bounds.x,
      y: node.bounds.y,
      width: node.bounds.width,
      height: node.bounds.height,
      fills: [
        {
          type: 'IMAGE',
          imageRef: node.imageUrl
        }
      ]
    };
    
    return rectangle;
  }
  
  /**
   * Format Figma nodes for clipboard
   */
  formatForClipboard(nodes: FigmaNode[], rootNode: LayoutNode): FigmaClipboardData {
    // Generate metadata
    const figmeta: FigmaMeta = {
      fileKey: this.generateFileKey(),
      nodeId: nodes[0].id,
      timestamp: Date.now()
    };
    
    // Create Figma data payload
    const figmaData: FigmaDataPayload = {
      version: '1.0',
      nodes
    };
    
    // Extract plain text content
    const plainText = this.extractTextContent(nodes);
    const svg = this.buildSvg(rootNode);
    
    // Build HTML with embedded Figma metadata
    const html = `<html>
  <head>
    <meta http-equiv="content-type" content="text/html; charset=utf-8">
  </head>
  <body>
    <html>
      <body>
        <!--StartFragment-->
        <meta charset="utf-8">
        <!--(figmeta)${JSON.stringify(figmeta)}(/figmeta)-->
        <!--(figma)${JSON.stringify(figmaData)}(/figma)-->
        ${svg}
        ${plainText ? `<span style="white-space:pre-wrap;">${this.escapeHtml(plainText)}</span>` : ''}
        <!--EndFragment-->
      </body>
    </html>
  </body>
</html>`;
    
    return {
      html,
      plainText,
      svg
    };
  }
  
  /**
   * Generate a unique file key
   */
  private generateFileKey(): string {
    return `web-to-figma-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
  
  /**
   * Extract plain text content from nodes
   */
  private extractTextContent(nodes: FigmaNode[]): string {
    let text = '';
    
    for (const node of nodes) {
      if (node.type === FigmaNodeType.TEXT) {
        text += (node as FigmaText).characters + '\n';
      }
      
      if (node.children) {
        text += this.extractTextContent(node.children);
      }
    }
    
    return text.trim();
  }
  
  /**
   * Escape HTML special characters
   */
  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private buildSvg(rootNode: LayoutNode): string {
    const width = Math.max(1, Math.ceil(rootNode.bounds.width));
    const height = Math.max(1, Math.ceil(rootNode.bounds.height));
    const content = this.renderSvgNode(rootNode, rootNode.bounds.x, rootNode.bounds.y);

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`;
  }

  private renderSvgNode(node: LayoutNode, offsetX: number, offsetY: number): string {
    const x = node.bounds.x - offsetX;
    const y = node.bounds.y - offsetY;
    const width = Math.max(0, node.bounds.width);
    const height = Math.max(0, node.bounds.height);
    const fragments: string[] = [];

    if (node.styles.colors.background) {
      fragments.push(
        `<rect x="${x}" y="${y}" width="${width}" height="${height}"${this.buildSvgBorderRadius(node)} fill="${this.colorToCss(node.styles.colors.background)}"${this.buildSvgStroke(node)} />`
      );
    } else if (this.hasStroke(node)) {
      fragments.push(
        `<rect x="${x}" y="${y}" width="${width}" height="${height}"${this.buildSvgBorderRadius(node)} fill="none"${this.buildSvgStroke(node)} />`
      );
    }

    if (node.imageUrl) {
      fragments.push(
        `<image x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="none" href="${this.escapeHtml(node.imageUrl)}" />`
      );
    }

    if (node.textContent && node.children.length === 0) {
      const fontSize = node.styles.typography?.fontSize ?? 16;
      const fontFamily = this.escapeHtml(node.styles.typography?.fontFamily ?? 'sans-serif');
      const fontWeight = node.styles.typography?.fontWeight ?? 400;
      const fill = node.styles.colors.color
        ? this.colorToCss(node.styles.colors.color)
        : 'rgba(0, 0, 0, 1)';

      fragments.push(
        `<text x="${x}" y="${y}" dx="0" dy="${fontSize}" fill="${fill}" font-family="${fontFamily}" font-size="${fontSize}" font-weight="${fontWeight}">${this.escapeHtml(node.textContent)}</text>`
      );
    }

    for (const child of node.children) {
      fragments.push(this.renderSvgNode(child, offsetX, offsetY));
    }

    return fragments.join('');
  }

  private colorToCss(color: { r: number; g: number; b: number; a: number }): string {
    return `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`;
  }

  private buildSvgBorderRadius(node: LayoutNode): string {
    const radius = node.styles.borders.radius;
    if (!radius) {
      return '';
    }

    const uniform =
      radius.topLeft === radius.topRight &&
      radius.topRight === radius.bottomRight &&
      radius.bottomRight === radius.bottomLeft;

    if (!uniform) {
      return '';
    }

    return ` rx="${radius.topLeft}" ry="${radius.topLeft}"`;
  }

  private buildSvgStroke(node: LayoutNode): string {
    const border =
      node.styles.borders.top ||
      node.styles.borders.right ||
      node.styles.borders.bottom ||
      node.styles.borders.left;

    if (!border) {
      return '';
    }

    return ` stroke="${this.colorToCss(border.color)}" stroke-width="${border.width}"`;
  }

  private hasStroke(node: LayoutNode): boolean {
    return Boolean(
      node.styles.borders.top ||
      node.styles.borders.right ||
      node.styles.borders.bottom ||
      node.styles.borders.left
    );
  }
}
