/**
 * Capture Engine
 * Processes CDP snapshots or DOM data into structured layout trees
 */

import {
  CDPSnapshot,
  DocumentSnapshot,
  LayoutTreeSnapshot,
  NodeTreeSnapshot,
  LayoutTree,
  LayoutNode,
  ExtensionSettings,
  NodeType,
  Rectangle,
  ComputedStyles,
  CAPTURED_STYLE_PROPERTIES
} from '../types';
import { computeStyles } from './style-processor';

export class CaptureEngine {
  private settings: ExtensionSettings;
  private styleCache: Map<string, ComputedStyles> = new Map();
  
  constructor(settings: ExtensionSettings) {
    this.settings = settings;
  }
  
  /**
   * Process CDP snapshot into layout tree
   */
  processSnapshot(snapshot: CDPSnapshot): LayoutTree {
    console.log('Processing CDP snapshot', {
      documentCount: snapshot.documents.length,
      stringCount: snapshot.strings.length
    });
    
    // Get the main document
    const document = snapshot.documents[0];
    if (!document) {
      throw new Error('No document in snapshot');
    }
    
    // Build layout tree from CDP data
    let layoutTree = this.buildLayoutTree(document, snapshot.strings);
    
    // Apply filters
    layoutTree = this.filterVisibleElements(layoutTree);
    layoutTree = this.filterBySize(layoutTree, this.settings.minElementSize);
    
    // Enforce max depth
    if (layoutTree.maxDepth > this.settings.maxCaptureDepth) {
      layoutTree = this.limitDepth(layoutTree, this.settings.maxCaptureDepth);
    }
    
    console.log('Layout tree processed', {
      nodeCount: layoutTree.nodeCount,
      maxDepth: layoutTree.maxDepth
    });
    
    return layoutTree;
  }
  
  /**
   * Filter out hidden and invisible elements
   */
  filterVisibleElements(tree: LayoutTree): LayoutTree {
    const filterNode = (node: LayoutNode): LayoutNode | null => {
      // Check if element is hidden
      if (node.styles.display === 'none' || node.styles.visibility === 'hidden') {
        return null;
      }
      
      // Check opacity
      if (node.styles.opacity !== undefined && node.styles.opacity === 0) {
        return null;
      }
      
      // Filter children recursively
      const filteredChildren = node.children
        .map(child => filterNode(child))
        .filter((child): child is LayoutNode => child !== null);
      
      return {
        ...node,
        children: filteredChildren
      };
    };
    
    const filteredRoot = filterNode(tree.root);
    if (!filteredRoot) {
      // Return empty tree if root is filtered out
      return {
        root: tree.root,
        nodeCount: 0,
        maxDepth: 0
      };
    }
    
    // Recalculate node count and max depth
    const nodeCount = this.countNodes(filteredRoot);
    const maxDepth = this.calculateMaxDepth(filteredRoot);
    
    return {
      root: filteredRoot,
      nodeCount,
      maxDepth
    };
  }
  
  /**
   * Filter out elements smaller than minimum size
   */
  filterBySize(tree: LayoutTree, minSize: number): LayoutTree {
    if (minSize <= 0) return tree;
    
    const filterNode = (node: LayoutNode): LayoutNode | null => {
      // Check if element is too small
      if (node.bounds.width < minSize || node.bounds.height < minSize) {
        return null;
      }
      
      // Filter children recursively
      const filteredChildren = node.children
        .map(child => filterNode(child))
        .filter((child): child is LayoutNode => child !== null);
      
      return {
        ...node,
        children: filteredChildren
      };
    };
    
    const filteredRoot = filterNode(tree.root);
    if (!filteredRoot) {
      return {
        root: tree.root,
        nodeCount: 0,
        maxDepth: 0
      };
    }
    
    // Recalculate node count and max depth
    const nodeCount = this.countNodes(filteredRoot);
    const maxDepth = this.calculateMaxDepth(filteredRoot);
    
    return {
      root: filteredRoot,
      nodeCount,
      maxDepth
    };
  }
  
  /**
   * Limit tree depth to maximum
   */
  private limitDepth(tree: LayoutTree, maxDepth: number): LayoutTree {
    const limitNode = (node: LayoutNode, currentDepth: number): LayoutNode => {
      if (currentDepth >= maxDepth) {
        // Remove children at max depth
        return {
          ...node,
          children: []
        };
      }
      
      // Recursively limit children
      const limitedChildren = node.children.map(child =>
        limitNode(child, currentDepth + 1)
      );
      
      return {
        ...node,
        children: limitedChildren
      };
    };
    
    const limitedRoot = limitNode(tree.root, 1);
    const nodeCount = this.countNodes(limitedRoot);
    
    return {
      root: limitedRoot,
      nodeCount,
      maxDepth
    };
  }
  
  /**
   * Count total nodes in tree
   */
  private countNodes(node: LayoutNode): number {
    let count = 1;
    for (const child of node.children) {
      count += this.countNodes(child);
    }
    return count;
  }
  
  /**
   * Build layout tree from CDP document snapshot
   */
  private buildLayoutTree(
    document: DocumentSnapshot,
    strings: string[]
  ): LayoutTree {
    const nodes = document.nodes;
    const layout = document.layout;
    
    if (!nodes || !layout) {
      throw new Error('Invalid document snapshot: missing nodes or layout');
    }
    
    // Build node map
    const nodeMap = new Map<number, LayoutNode>();
    const layoutIndexToNodeIndex = new Map<number, number>();
    
    // Map layout indices to node indices
    if (layout.nodeIndex) {
      layout.nodeIndex.forEach((nodeIdx: number, layoutIdx: number) => {
        layoutIndexToNodeIndex.set(layoutIdx, nodeIdx);
      });
    }
    
    // Process layout nodes
    const layoutNodeCount = layout.nodeIndex?.length || 0;
    let rootNode: LayoutNode | null = null;
    let maxDepth = 0;
    
    for (let layoutIdx = 0; layoutIdx < layoutNodeCount; layoutIdx++) {
      const nodeIdx = layout.nodeIndex[layoutIdx];
      
      // Get node info
      const nodeType = nodes.nodeType?.[nodeIdx];
      const nodeName = nodes.nodeName?.[nodeIdx];
      const nodeNameStr = nodeName !== undefined ? strings[nodeName] : '';
      
      // Skip non-element nodes
      if (nodeType !== NodeType.ELEMENT) {
        continue;
      }
      
      // Get layout info
      const bounds = this.extractBounds(layout, layoutIdx);
      if (!bounds) continue;
      
      // Skip zero-dimension elements
      if (bounds.width === 0 || bounds.height === 0) {
        continue;
      }
      
      // Get computed styles
      const styles = this.extractStyles(layout, layoutIdx, strings, bounds);
      
      // Skip hidden elements
      if (styles.display === 'none' || styles.visibility === 'hidden') {
        continue;
      }
      
      // Create layout node
      const layoutNode: LayoutNode = {
        id: this.getNodeId(nodes, nodeIdx, strings),
        type: NodeType.ELEMENT,
        tagName: nodeNameStr.toLowerCase(),
        bounds,
        styles,
        children: [],
        textContent: this.getTextContent(layout, layoutIdx, strings),
        imageUrl: this.getImageUrl(nodes, nodeIdx, strings, styles)
      };
      
      nodeMap.set(nodeIdx, layoutNode);
      
      // Set root node (first body or html element)
      if (!rootNode && (nodeNameStr === 'BODY' || nodeNameStr === 'HTML')) {
        rootNode = layoutNode;
      }
    }
    
    // Build parent-child relationships
    if (nodes.parentIndex) {
      nodes.parentIndex.forEach((parentIdx: number, nodeIdx: number) => {
        if (parentIdx === -1) return; // Root node
        
        const childNode = nodeMap.get(nodeIdx);
        const parentNode = nodeMap.get(parentIdx);
        
        if (childNode && parentNode) {
          parentNode.children.push(childNode);
        }
      });
    }
    
    // Calculate max depth
    if (rootNode) {
      maxDepth = this.calculateMaxDepth(rootNode);
    }
    
    // If no root found, create a synthetic root
    if (!rootNode) {
      rootNode = {
        id: 'root',
        type: NodeType.ELEMENT,
        tagName: 'body',
        bounds: {
          x: 0,
          y: 0,
          width: document.contentWidth || 0,
          height: document.contentHeight || 0
        },
        styles: {
          position: { x: 0, y: 0 },
          dimensions: {
            width: document.contentWidth || 0,
            height: document.contentHeight || 0
          },
          colors: {},
          borders: {},
          effects: []
        },
        children: Array.from(nodeMap.values())
      };
    }
    
    return {
      root: rootNode,
      nodeCount: nodeMap.size,
      maxDepth
    };
  }
  
  /**
   * Extract bounds from layout data
   */
  private extractBounds(layout: LayoutTreeSnapshot, layoutIdx: number): Rectangle | null {
    if (!layout.bounds || !layout.bounds[layoutIdx]) {
      return null;
    }
    
    const boundsArray = layout.bounds[layoutIdx];
    if (boundsArray.length < 4) {
      return null;
    }
    
    return {
      x: boundsArray[0],
      y: boundsArray[1],
      width: boundsArray[2],
      height: boundsArray[3]
    };
  }
  
  /**
   * Extract computed styles from layout data
   */
  private extractStyles(
    layout: LayoutTreeSnapshot,
    layoutIdx: number,
    strings: string[],
    bounds: Rectangle
  ): ComputedStyles {
    const styleData: Record<string, string> = {};

    if (layout.styles && layout.styles[layoutIdx]) {
      const styleIndices = layout.styles[layoutIdx];

      styleIndices.forEach((valueIdx: number, styleIdx: number) => {
        const property = CAPTURED_STYLE_PROPERTIES[styleIdx];
        const value = strings[valueIdx];

        if (property && value !== undefined) {
          styleData[property] = value;
        }
      });
    }

    return computeStyles(styleData, bounds, undefined);
  }
  
  /**
   * Calculate maximum depth of tree
   */
  private calculateMaxDepth(node: LayoutNode, currentDepth: number = 1): number {
    if (node.children.length === 0) {
      return currentDepth;
    }
    
    let maxChildDepth = currentDepth;
    for (const child of node.children) {
      const childDepth = this.calculateMaxDepth(child, currentDepth + 1);
      maxChildDepth = Math.max(maxChildDepth, childDepth);
    }
    
    return maxChildDepth;
  }
  
  /**
   * Clear style cache
   */
  clearCache(): void {
    this.styleCache.clear();
  }

  private getNodeId(nodes: NodeTreeSnapshot, nodeIdx: number, strings: string[]): string {
    const attributes = this.getAttributes(nodes, nodeIdx, strings);
    return attributes.id || `node_${nodeIdx}`;
  }

  private getTextContent(
    layout: LayoutTreeSnapshot,
    layoutIdx: number,
    strings: string[]
  ): string | undefined {
    const textIndex = layout.text?.[layoutIdx];
    if (textIndex === undefined) {
      return undefined;
    }

    const text = strings[textIndex];
    return text?.trim() || undefined;
  }

  private getImageUrl(
    nodes: NodeTreeSnapshot,
    nodeIdx: number,
    strings: string[],
    styles: ComputedStyles
  ): string | undefined {
    const attributes = this.getAttributes(nodes, nodeIdx, strings);
    if (attributes.src) {
      return attributes.src;
    }

    const backgroundImage = styles.colors.backgroundImage;
    if (!backgroundImage) {
      return undefined;
    }

    const urlMatch = backgroundImage.match(/url\(['"]?([^'"]+)['"]?\)/);
    return urlMatch?.[1];
  }

  private getAttributes(
    nodes: NodeTreeSnapshot,
    nodeIdx: number,
    strings: string[]
  ): Record<string, string> {
    const result: Record<string, string> = {};
    const rawAttributes = nodes.attributes?.[nodeIdx];

    if (!rawAttributes) {
      return result;
    }

    for (let i = 0; i < rawAttributes.length; i += 2) {
      const nameIdx = rawAttributes[i];
      const valueIdx = rawAttributes[i + 1];
      const name = strings[nameIdx];
      const value = strings[valueIdx];

      if (name && value !== undefined) {
        result[name] = value;
      }
    }

    return result;
  }
}
