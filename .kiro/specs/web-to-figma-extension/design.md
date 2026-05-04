# Design Document: Web-to-Figma Extension

## Overview

The Web-to-Figma Extension is a browser extension that captures web pages and converts them into Figma-compatible clipboard format for direct pasting into Figma. The extension uses the Chrome DevTools Protocol to accurately capture DOM structure, computed styles, and layout information, then transforms this data into the proprietary Figma clipboard format.

### Key Design Principles

1. **Accuracy First**: Use Chrome DevTools Protocol for precise capture of rendered layout and computed styles
2. **Clipboard-Based Workflow**: No Figma authentication required - users simply copy and paste
3. **Cross-Browser Compatibility**: Built on WebExtensions API standard for Chrome, Firefox, and Edge support
4. **Performance Optimization**: Batch processing and caching to handle large pages efficiently
5. **Graceful Degradation**: Fallback mechanisms when advanced APIs are unavailable

### Architecture Philosophy

The extension follows a **pipeline architecture** where data flows through distinct transformation stages:
1. **Capture Stage**: Extract DOM and style data from the web page
2. **Transform Stage**: Convert web data to Figma-compatible format
3. **Output Stage**: Write formatted data to system clipboard

This separation enables independent testing of each stage and clear error boundaries.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    User[User] -->|Click Extension Button| UI[Browser Action UI]
    UI -->|Trigger Capture| BG[Background Service Worker]
    BG -->|Inject & Execute| CS[Content Script]
    CS -->|Use CDP| CDP[Chrome DevTools Protocol]
    CDP -->|DOM Snapshot| CS
    CS -->|Capture Data| CE[Capture Engine]
    CE -->|Layout Tree| FC[Figma Converter]
    FC -->|Figma Format| BG
    BG -->|Write| Clipboard[System Clipboard]
    BG -->|Notify| User
    User -->|Paste in Figma| Figma[Figma Canvas]
```

### Component Architecture

The extension consists of five primary components:

1. **Browser Action UI**: User interface for triggering captures and configuring settings
2. **Background Service Worker**: Orchestrates capture sessions and manages clipboard operations
3. **Content Script**: Executes in web page context to access DOM and CDP
4. **Capture Engine**: Extracts and processes DOM structure and computed styles
5. **Figma Converter**: Transforms captured data into Figma clipboard format

### Extension Manifest Structure (Manifest V3)

```json
{
  "manifest_version": 3,
  "name": "Web to Figma",
  "version": "1.0.0",
  "description": "Capture web pages and paste them directly into Figma",
  
  "permissions": [
    "activeTab",
    "clipboardWrite",
    "storage",
    "debugger"
  ],
  
  "host_permissions": [
    "<all_urls>"
  ],
  
  "background": {
    "service_worker": "background.js",
    "type": "module"
  },
  
  "action": {
    "default_popup": "popup.html",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content.js"],
      "run_at": "document_idle"
    }
  ],
  
  "commands": {
    "capture-page": {
      "suggested_key": {
        "default": "Ctrl+Shift+C",
        "mac": "Command+Shift+C"
      },
      "description": "Capture current page for Figma"
    }
  },
  
  "options_page": "options.html"
}
```

### Data Flow

```mermaid
sequenceDiagram
    participant User
    participant Background
    participant Content
    participant CDP
    participant CaptureEngine
    participant FigmaConverter
    participant Clipboard

    User->>Background: Click capture button
    Background->>Content: Send capture command
    Content->>CDP: Attach debugger
    CDP-->>Content: Debugger attached
    Content->>CDP: DOMSnapshot.captureSnapshot()
    CDP-->>Content: DOM snapshot data
    Content->>CaptureEngine: Process snapshot
    CaptureEngine->>CaptureEngine: Build layout tree
    CaptureEngine->>CaptureEngine: Filter visible elements
    CaptureEngine-->>Content: Layout tree
    Content->>FigmaConverter: Transform to Figma format
    FigmaConverter->>FigmaConverter: Map HTML to Figma nodes
    FigmaConverter->>FigmaConverter: Map CSS to Figma styles
    FigmaConverter-->>Content: Figma clipboard data
    Content->>Background: Send Figma data
    Background->>Clipboard: Write HTML with Figma metadata
    Clipboard-->>Background: Success
    Background->>User: Show success notification
    User->>Figma: Paste (Ctrl+V)
```

## Components and Interfaces

### 1. Background Service Worker

**Responsibility**: Orchestrates capture sessions, manages clipboard operations, and coordinates between components.

**Interface**:
```typescript
interface BackgroundService {
  // Lifecycle
  onInstalled(): void;
  onStartup(): void;
  
  // Capture orchestration
  startCaptureSession(tabId: number): Promise<CaptureResult>;
  cancelCaptureSession(sessionId: string): void;
  
  // Clipboard operations
  writeToClipboard(data: FigmaClipboardData): Promise<void>;
  
  // Settings management
  getSettings(): Promise<ExtensionSettings>;
  updateSettings(settings: Partial<ExtensionSettings>): Promise<void>;
  
  // Communication
  handleMessage(message: Message, sender: MessageSender): Promise<Response>;
}

interface CaptureResult {
  success: boolean;
  sessionId: string;
  error?: string;
  nodeCount?: number;
}

interface ExtensionSettings {
  maxCaptureDepth: number;
  enableImageCapture: boolean;
  minElementSize: number;
  imageSizeLimit: number;
}
```

**Key Behaviors**:
- Maintains active capture session state
- Prevents concurrent captures on the same tab
- Handles CDP debugger attachment/detachment
- Manages extension settings persistence
- Provides user notifications

### 2. Content Script

**Responsibility**: Executes in web page context to access DOM and communicate with Chrome DevTools Protocol.

**Interface**:
```typescript
interface ContentScript {
  // CDP Integration
  attachDebugger(): Promise<void>;
  detachDebugger(): Promise<void>;
  captureSnapshot(options: SnapshotOptions): Promise<CDPSnapshot>;
  
  // Capture coordination
  initializeCapture(): Promise<void>;
  executeCapture(): Promise<LayoutTree>;
  cleanup(): void;
  
  // Communication
  sendToBackground(message: Message): Promise<Response>;
  receiveFromBackground(message: Message): void;
}

interface SnapshotOptions {
  computedStyles: string[];
  includeDOMRects: boolean;
  includePaintOrder: boolean;
}

interface CDPSnapshot {
  documents: DocumentSnapshot[];
  strings: string[];
}
```

**Key Behaviors**:
- Injects visual indicator during capture
- Manages CDP debugger lifecycle
- Handles cross-origin iframe restrictions
- Provides progress feedback
- Implements cancellation support

### 3. Capture Engine

**Responsibility**: Processes CDP snapshot data into a structured layout tree with computed styles.

**Interface**:
```typescript
interface CaptureEngine {
  // Main processing
  processSnapshot(snapshot: CDPSnapshot, settings: ExtensionSettings): LayoutTree;
  
  // Tree building
  buildLayoutTree(nodes: NodeTreeSnapshot, layout: LayoutTreeSnapshot): LayoutTree;
  
  // Filtering
  filterVisibleElements(tree: LayoutTree): LayoutTree;
  filterBySize(tree: LayoutTree, minSize: number): LayoutTree;
  
  // Style processing
  computeStyles(node: LayoutNode, styleData: StyleData): ComputedStyles;
  resolveColors(colorValue: string): RGBAColor;
  extractBoxShadow(shadowValue: string): Shadow[];
  extractGradient(gradientValue: string): Gradient;
}

interface LayoutTree {
  root: LayoutNode;
  nodeCount: number;
  maxDepth: number;
}

interface LayoutNode {
  id: string;
  type: NodeType;
  tagName: string;
  bounds: Rectangle;
  styles: ComputedStyles;
  children: LayoutNode[];
  textContent?: string;
  imageUrl?: string;
}

interface ComputedStyles {
  position: Position;
  dimensions: Dimensions;
  colors: ColorStyles;
  typography?: TypographyStyles;
  borders: BorderStyles;
  effects: Effect[];
}

interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface RGBAColor {
  r: number; // 0-255
  g: number; // 0-255
  b: number; // 0-255
  a: number; // 0-1
}
```

**Key Behaviors**:
- Builds hierarchical tree from flat CDP arrays
- Filters hidden elements (display: none, visibility: hidden)
- Filters zero-dimension elements
- Caches computed styles for reused CSS classes
- Handles pseudo-elements
- Processes background images
- Extracts text content from text nodes

### 4. Figma Converter

**Responsibility**: Transforms layout tree into Figma-compatible clipboard format.

**Interface**:
```typescript
interface FigmaConverter {
  // Main conversion
  convert(layoutTree: LayoutTree): FigmaClipboardData;
  
  // Node mapping
  mapToFigmaNode(layoutNode: LayoutNode): FigmaNode;
  mapBlockElement(node: LayoutNode): FigmaFrame;
  mapTextElement(node: LayoutNode): FigmaText;
  mapImageElement(node: LayoutNode): FigmaRectangle;
  
  // Style mapping
  mapStyles(styles: ComputedStyles): FigmaStyles;
  mapColor(color: RGBAColor): FigmaColor;
  mapBorders(borders: BorderStyles): FigmaStrokes;
  mapShadows(shadows: Shadow[]): FigmaEffects;
  mapGradient(gradient: Gradient): FigmaGradientFill;
  
  // Output formatting
  formatForClipboard(nodes: FigmaNode[]): FigmaClipboardData;
}

interface FigmaClipboardData {
  html: string; // Contains figmeta and figma comments
  plainText?: string;
}

interface FigmaNode {
  id: string;
  name: string;
  type: FigmaNodeType;
  children?: FigmaNode[];
  
  // Layout
  x: number;
  y: number;
  width: number;
  height: number;
  
  // Styles
  fills?: FigmaFill[];
  strokes?: FigmaStroke[];
  effects?: FigmaEffect[];
  cornerRadius?: number;
  
  // Text-specific
  characters?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  lineHeight?: LineHeight;
  letterSpacing?: LetterSpacing;
}

type FigmaNodeType = 'FRAME' | 'TEXT' | 'RECTANGLE' | 'GROUP';

interface FigmaColor {
  r: number; // 0-1
  g: number; // 0-1
  b: number; // 0-1
  a: number; // 0-1
}

interface FigmaFill {
  type: 'SOLID' | 'GRADIENT_LINEAR' | 'GRADIENT_RADIAL' | 'IMAGE';
  color?: FigmaColor;
  gradientStops?: GradientStop[];
  imageRef?: string;
}

interface FigmaStroke {
  type: 'SOLID';
  color: FigmaColor;
  thickness: number;
}

interface FigmaEffect {
  type: 'DROP_SHADOW' | 'INNER_SHADOW';
  color: FigmaColor;
  offset: { x: number; y: number };
  radius: number;
  spread: number;
}
```

**Key Behaviors**:
- Maps HTML block elements (div, section, etc.) to Figma FRAME nodes
- Maps text nodes to Figma TEXT nodes
- Maps images to Figma RECTANGLE nodes with image fills
- Preserves parent-child hierarchy
- Converts CSS colors (hex, rgb, rgba, hsl) to Figma color format (0-1 range)
- Maps CSS dimensions to Figma absolute positioning
- Maps border properties to Figma strokes
- Maps border-radius to Figma corner radius
- Maps box-shadow to Figma effects
- Formats output as HTML with embedded Figma metadata comments

### 5. Browser Action UI

**Responsibility**: Provides user interface for triggering captures and accessing settings.

**Interface**:
```typescript
interface BrowserActionUI {
  // UI lifecycle
  initialize(): void;
  render(): void;
  
  // User actions
  onCaptureClick(): void;
  onSettingsClick(): void;
  onCancelClick(): void;
  
  // State updates
  updateStatus(status: CaptureStatus): void;
  showError(error: string): void;
  showSuccess(message: string): void;
}

interface CaptureStatus {
  state: 'idle' | 'capturing' | 'processing' | 'complete' | 'error';
  progress?: number;
  message?: string;
}
```

**Key Behaviors**:
- Displays capture button
- Shows capture progress indicator
- Displays success/error notifications
- Provides link to settings page
- Shows keyboard shortcut hint

## Data Models

### CDP Data Structures

```typescript
interface DocumentSnapshot {
  documentURL: number; // StringIndex
  title: number;
  baseURL: number;
  frameId: number;
  nodes: NodeTreeSnapshot;
  layout: LayoutTreeSnapshot;
  textBoxes: TextBoxSnapshot;
  scrollOffsetX: number;
  scrollOffsetY: number;
  contentWidth: number;
  contentHeight: number;
}

interface NodeTreeSnapshot {
  parentIndex: number[];
  nodeType: number[];
  nodeName: number[];
  nodeValue: number[];
  backendNodeId: number[];
  attributes: number[][];
  textValue?: RareStringData;
  inputValue?: RareStringData;
  currentSourceURL?: RareStringData;
  isClickable?: RareBooleanData;
}

interface LayoutTreeSnapshot {
  nodeIndex: number[];
  styles: number[][];
  bounds: number[][];
  text: number[];
  stackingContexts: RareBooleanData;
  paintOrders?: number[];
  offsetRects?: number[][];
  scrollRects?: number[][];
  clientRects?: number[][];
}
```

### Internal Data Structures

```typescript
enum NodeType {
  ELEMENT = 1,
  TEXT = 3,
  DOCUMENT = 9
}

interface Position {
  x: number;
  y: number;
}

interface Dimensions {
  width: number;
  height: number;
}

interface ColorStyles {
  background?: RGBAColor;
  backgroundImage?: string;
  color?: RGBAColor;
}

interface TypographyStyles {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number | string;
  letterSpacing: number;
  textAlign: string;
}

interface BorderStyles {
  top?: BorderSide;
  right?: BorderSide;
  bottom?: BorderSide;
  left?: BorderSide;
  radius?: BorderRadius;
}

interface BorderSide {
  width: number;
  style: string;
  color: RGBAColor;
}

interface BorderRadius {
  topLeft: number;
  topRight: number;
  bottomRight: number;
  bottomLeft: number;
}

interface Shadow {
  type: 'drop' | 'inner';
  offsetX: number;
  offsetY: number;
  blurRadius: number;
  spreadRadius: number;
  color: RGBAColor;
}

interface Gradient {
  type: 'linear' | 'radial';
  angle?: number;
  stops: GradientStop[];
}

interface GradientStop {
  position: number; // 0-1
  color: RGBAColor;
}

interface Effect {
  type: 'shadow' | 'blur';
  properties: Shadow | BlurEffect;
}
```

### Figma Clipboard Format

Based on research ([source](https://gist.github.com/dannylnz/3206830f6107f8b373398701796f8f2d)), the Figma clipboard format consists of HTML with embedded metadata comments:

```html
<html>
  <head>
    <meta http-equiv="content-type" content="text/html; charset=utf-8">
  </head>
  <body>
    <html>
      <body>
        <!--StartFragment-->
        <meta charset="utf-8">
        <!--(figmeta){"fileKey":"...","nodeId":"...","timestamp":...}(/figmeta)-->
        <!--(figma){"version":"1.0","nodes":[...]}(/figma)-->
        <span style="white-space:pre-wrap;">Text content</span>
        <!--EndFragment-->
      </body>
    </html>
  </body>
</html>
```

The `figma` comment contains the actual node data structure with layout, styles, and hierarchy information.

## Chrome DevTools Protocol Integration

### CDP Attachment Strategy

The extension uses the `chrome.debugger` API to attach to tabs and access CDP:

```typescript
async function attachDebugger(tabId: number): Promise<void> {
  const target = { tabId };
  const version = '1.3';
  
  try {
    await chrome.debugger.attach(target, version);
    await chrome.debugger.sendCommand(target, 'DOMSnapshot.enable');
  } catch (error) {
    throw new Error(`Failed to attach debugger: ${error.message}`);
  }
}

async function detachDebugger(tabId: number): Promise<void> {
  const target = { tabId };
  await chrome.debugger.detach(target);
}
```

### Snapshot Capture

The extension uses `DOMSnapshot.captureSnapshot` for efficient capture:

```typescript
async function captureSnapshot(tabId: number): Promise<CDPSnapshot> {
  const target = { tabId };
  
  const computedStyles = [
    'position', 'display', 'visibility',
    'width', 'height', 'top', 'left', 'right', 'bottom',
    'margin', 'padding', 'border',
    'background-color', 'background-image', 'background-size',
    'color', 'font-family', 'font-size', 'font-weight',
    'line-height', 'letter-spacing', 'text-align',
    'border-radius', 'box-shadow',
    'opacity', 'transform', 'z-index'
  ];
  
  const result = await chrome.debugger.sendCommand(target, 'DOMSnapshot.captureSnapshot', {
    computedStyles,
    includeDOMRects: true,
    includePaintOrder: true
  });
  
  return result;
}
```

### Fallback Strategy

When CDP is unavailable (e.g., Firefox without debugger support), the extension falls back to standard DOM APIs:

```typescript
function fallbackCapture(): LayoutTree {
  const root = document.body;
  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          return node.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
        const element = node as Element;
        const computed = window.getComputedStyle(element);
        if (computed.display === 'none' || computed.visibility === 'hidden') {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );
  
  // Build tree using walker and getComputedStyle()
  // This is less accurate but provides basic functionality
}
```

## Clipboard API Integration

### Writing Figma-Compatible Data

The extension uses the Clipboard API to write HTML with Figma metadata:

```typescript
async function writeToClipboard(data: FigmaClipboardData): Promise<void> {
  const blob = new Blob([data.html], { type: 'text/html' });
  const clipboardItem = new ClipboardItem({
    'text/html': blob
  });
  
  try {
    await navigator.clipboard.write([clipboardItem]);
  } catch (error) {
    throw new Error(`Clipboard write failed: ${error.message}`);
  }
}
```

### Clipboard Format Construction

```typescript
function formatForClipboard(figmaNodes: FigmaNode[]): FigmaClipboardData {
  const figmeta = {
    fileKey: generateFileKey(),
    nodeId: figmaNodes[0].id,
    timestamp: Date.now()
  };
  
  const figmaData = {
    version: '1.0',
    nodes: figmaNodes
  };
  
  const textContent = extractTextContent(figmaNodes);
  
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
        ${textContent ? `<span style="white-space:pre-wrap;">${textContent}</span>` : ''}
        <!--EndFragment-->
      </body>
    </html>
  </body>
</html>`;
  
  return { html, plainText: textContent };
}
```

## Cross-Browser Compatibility

### WebExtensions API Usage

The extension uses the standard WebExtensions API for maximum compatibility:

```typescript
// Use browser namespace with chrome fallback
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

// Feature detection for CDP
const hasCDP = typeof chrome !== 'undefined' && chrome.debugger;

// Conditional CDP usage
async function captureWithBestMethod(tabId: number): Promise<LayoutTree> {
  if (hasCDP) {
    return await captureWithCDP(tabId);
  } else {
    console.warn('CDP unavailable, using fallback capture method');
    return await fallbackCapture();
  }
}
```

### Browser-Specific Considerations

**Chrome/Edge**:
- Full CDP support via `chrome.debugger`
- Clipboard API fully supported
- Service workers fully supported

**Firefox**:
- Limited CDP support (debugger API exists but restricted)
- Clipboard API supported
- Background scripts (not service workers in older versions)
- May require fallback to DOM APIs for capture

### Manifest Compatibility

```json
{
  "manifest_version": 3,
  "browser_specific_settings": {
    "gecko": {
      "id": "web-to-figma@example.com",
      "strict_min_version": "89.0"
    }
  }
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Filtering Excludes Invalid Elements

*For any* DOM tree containing a mix of visible, hidden, and zero-dimension elements, the filtered layout tree SHALL exclude all elements with `display: none`, `visibility: hidden`, or zero width/height, while preserving all valid visible elements.

**Validates: Requirements 1.4, 1.5**

### Property 2: Background Image URL Extraction

*For any* element with a `background-image` CSS property containing a URL, the captured layout node SHALL include the extracted image URL in its `imageUrl` field.

**Validates: Requirements 1.6**

### Property 3: Tree Structure Preservation

*For any* layout tree with hierarchical parent-child relationships, transformation to Figma nodes SHALL preserve the exact same parent-child structure, such that if node A is a parent of node B in the layout tree, then the corresponding Figma node A' is a parent of Figma node B'.

**Validates: Requirements 2.1, 2.5**

### Property 4: Element Type Mapping

*For any* layout node, the Figma node type SHALL be determined by the element type: block elements (div, section, article, etc.) map to FRAME, text nodes map to TEXT, and image elements map to RECTANGLE with IMAGE fill type.

**Validates: Requirements 2.2, 2.3, 2.4**

### Property 5: Color Conversion

*For any* valid CSS color value (hex, rgb, rgba, hsl, hsla, or named color), conversion to Figma color format SHALL produce an RGBA object with r, g, b values in the range [0, 1] and alpha in the range [0, 1], such that the visual color representation is equivalent.

**Validates: Requirements 2.7, 8.5**

### Property 6: Dimension and Position Mapping

*For any* element with computed CSS dimensions and position, the Figma node SHALL have x, y, width, and height values that represent the element's absolute position relative to the page origin and dimensions including padding and borders, matching the element's bounding box.

**Validates: Requirements 2.8, 8.3, 8.4**

### Property 7: Border Mapping

*For any* element with CSS border properties (border-width, border-style, border-color) and border-radius, the Figma node SHALL have corresponding stroke properties with matching thickness and color, and cornerRadius values that match the CSS border-radius.

**Validates: Requirements 2.9, 2.10**

### Property 8: Clipboard Format Validity

*For any* set of Figma nodes, the generated clipboard data SHALL be valid HTML containing `<!--(figmeta)...(/figmeta)-->` and `<!--(figma)...(/figma)-->` comment blocks with well-formed JSON, wrapped in the required HTML structure with StartFragment and EndFragment markers.

**Validates: Requirements 2.11**

### Property 9: Settings Persistence Round-Trip

*For any* valid extension settings object, saving the settings to browser storage and then loading them SHALL produce an equivalent settings object with all property values preserved.

**Validates: Requirements 5.5, 5.6**

### Property 10: Error Logging

*For any* error that occurs during capture, transformation, or clipboard operations, the extension SHALL log an error message to the browser console containing the error type, message, and relevant context information.

**Validates: Requirements 6.5**

### Property 11: Style Caching Optimization

*For any* DOM tree where multiple elements share the same CSS class, computing styles for the second and subsequent elements with that class SHALL retrieve cached style data rather than recomputing, reducing the total number of style computations.

**Validates: Requirements 7.2**

### Property 12: Image Size Limiting

*For any* image element with dimensions exceeding 4096 pixels in width or height, the captured image dimensions SHALL be capped at 4096 pixels for the exceeding dimension while preserving the aspect ratio.

**Validates: Requirements 7.3**

### Property 13: Text Property Extraction

*For any* text element, the captured layout node SHALL include typography properties (fontFamily, fontSize, fontWeight, color, lineHeight, letterSpacing) extracted from the element's computed styles.

**Validates: Requirements 8.1, 8.2**

### Property 14: Shadow Extraction and Mapping

*For any* element with a CSS `box-shadow` property, the shadow SHALL be parsed into offset, blur radius, spread radius, and color components, and mapped to a Figma DROP_SHADOW or INNER_SHADOW effect with equivalent visual properties.

**Validates: Requirements 8.6**

### Property 15: Gradient Extraction and Mapping

*For any* element with a CSS gradient (linear-gradient or radial-gradient) in its background, the gradient SHALL be parsed into gradient type, angle (for linear), and color stops with positions, and mapped to a Figma GRADIENT_LINEAR or GRADIENT_RADIAL fill with equivalent stops.

**Validates: Requirements 8.7**

## Error Handling

### Error Categories

The extension handles errors across four main categories:

1. **Capture Errors**: Issues during DOM extraction and CDP communication
2. **Transformation Errors**: Issues during data conversion to Figma format
3. **Clipboard Errors**: Issues writing to system clipboard
4. **Configuration Errors**: Issues with settings and permissions

### Error Handling Strategy

```typescript
interface ErrorHandler {
  handleError(error: ExtensionError): void;
  logError(error: ExtensionError): void;
  notifyUser(error: ExtensionError): void;
  recoverFromError(error: ExtensionError): Promise<void>;
}

interface ExtensionError {
  category: ErrorCategory;
  code: string;
  message: string;
  context: Record<string, any>;
  recoverable: boolean;
}

type ErrorCategory = 'capture' | 'transformation' | 'clipboard' | 'configuration';
```

### Specific Error Scenarios

**CDP Attachment Failure**:
```typescript
try {
  await chrome.debugger.attach(target, version);
} catch (error) {
  if (error.message.includes('Cannot access')) {
    throw new ExtensionError({
      category: 'capture',
      code: 'CDP_ATTACH_FAILED',
      message: 'Cannot attach debugger to this tab (may be a browser internal page)',
      context: { tabId, url },
      recoverable: false
    });
  }
}
```

**Cross-Origin Iframe**:
```typescript
function processIframe(iframeNode: LayoutNode): LayoutNode | null {
  try {
    // Attempt to access iframe content
    return captureIframeContent(iframeNode);
  } catch (error) {
    if (error.name === 'SecurityError') {
      console.warn('Skipping cross-origin iframe:', iframeNode.id);
      return null; // Skip this iframe, continue with rest of page
    }
    throw error;
  }
}
```

**Clipboard Permission Denied**:
```typescript
try {
  await navigator.clipboard.write([clipboardItem]);
} catch (error) {
  if (error.name === 'NotAllowedError') {
    throw new ExtensionError({
      category: 'clipboard',
      code: 'CLIPBOARD_PERMISSION_DENIED',
      message: 'Clipboard access denied. Please grant clipboard permissions in browser settings.',
      context: { error: error.message },
      recoverable: true
    });
  }
}
```

**Clipboard Size Limit Exceeded**:
```typescript
function formatForClipboard(nodes: FigmaNode[]): FigmaClipboardData {
  const html = generateClipboardHTML(nodes);
  const sizeInBytes = new Blob([html]).size;
  const maxSize = 10 * 1024 * 1024; // 10MB limit
  
  if (sizeInBytes > maxSize) {
    throw new ExtensionError({
      category: 'clipboard',
      code: 'CLIPBOARD_SIZE_EXCEEDED',
      message: `Page is too complex (${(sizeInBytes / 1024 / 1024).toFixed(1)}MB). Try capturing a smaller section.`,
      context: { sizeInBytes, maxSize, nodeCount: nodes.length },
      recoverable: false
    });
  }
  
  return { html };
}
```

**Empty Page**:
```typescript
function validateCaptureResult(layoutTree: LayoutTree): void {
  if (layoutTree.nodeCount === 0) {
    throw new ExtensionError({
      category: 'capture',
      code: 'NO_CAPTURABLE_CONTENT',
      message: 'No capturable content found on this page.',
      context: { url: document.location.href },
      recoverable: false
    });
  }
}
```

**Concurrent Capture Prevention**:
```typescript
class CaptureSessionManager {
  private activeSessions = new Map<number, string>();
  
  startSession(tabId: number): string {
    if (this.activeSessions.has(tabId)) {
      throw new ExtensionError({
        category: 'configuration',
        code: 'CAPTURE_IN_PROGRESS',
        message: 'A capture is already in progress for this tab.',
        context: { tabId, existingSessionId: this.activeSessions.get(tabId) },
        recoverable: false
      });
    }
    
    const sessionId = generateSessionId();
    this.activeSessions.set(tabId, sessionId);
    return sessionId;
  }
}
```

### Error Recovery

**CDP Fallback**:
```typescript
async function captureWithFallback(tabId: number): Promise<LayoutTree> {
  try {
    return await captureWithCDP(tabId);
  } catch (error) {
    if (error.code === 'CDP_UNAVAILABLE') {
      console.warn('CDP unavailable, falling back to DOM APIs');
      notifyUser('Using fallback capture method - results may be less accurate');
      return await fallbackCapture();
    }
    throw error;
  }
}
```

**Partial Capture on Error**:
```typescript
function captureWithPartialRecovery(root: Element): LayoutTree {
  const nodes: LayoutNode[] = [];
  const errors: Error[] = [];
  
  for (const element of root.querySelectorAll('*')) {
    try {
      const node = captureElement(element);
      if (node) nodes.push(node);
    } catch (error) {
      errors.push(error);
      console.warn('Failed to capture element, skipping:', element, error);
      // Continue with other elements
    }
  }
  
  if (errors.length > 0) {
    console.warn(`Captured ${nodes.length} elements with ${errors.length} errors`);
  }
  
  return buildLayoutTree(nodes);
}
```

## Testing Strategy

### Testing Approach

The extension requires a **dual testing approach** combining property-based tests for pure transformation logic with integration tests for browser API interactions:

1. **Property-Based Tests**: Verify universal properties of data transformation logic
2. **Unit Tests**: Test specific scenarios, edge cases, and error conditions
3. **Integration Tests**: Verify browser API interactions and end-to-end workflows
4. **Manual Tests**: Visual comparison and cross-browser compatibility

### Property-Based Testing

**Scope**: Property-based testing applies to the pure data transformation components:
- Capture Engine filtering and processing logic
- Figma Converter transformation logic
- Color conversion utilities
- Style mapping functions
- Data structure transformations

**Library**: Use [fast-check](https://github.com/dubzzz/fast-check) for JavaScript/TypeScript property-based testing.

**Configuration**: Each property test MUST run a minimum of 100 iterations to ensure comprehensive input coverage.

**Test Tagging**: Each property test MUST include a comment tag referencing the design property:
```typescript
// Feature: web-to-figma-extension, Property 1: Filtering Excludes Invalid Elements
test('filters hidden and zero-dimension elements', () => {
  fc.assert(
    fc.property(layoutTreeArbitrary(), (tree) => {
      const filtered = filterVisibleElements(tree);
      // Assert no hidden or zero-dimension elements remain
    }),
    { numRuns: 100 }
  );
});
```

### Property Test Examples

**Property 1: Filtering**
```typescript
// Feature: web-to-figma-extension, Property 1: Filtering Excludes Invalid Elements
test('filtering excludes invalid elements', () => {
  fc.assert(
    fc.property(
      fc.array(layoutNodeArbitrary()),
      (nodes) => {
        const tree = { root: buildTree(nodes), nodeCount: nodes.length, maxDepth: 10 };
        const filtered = filterVisibleElements(tree);
        
        // No hidden elements
        const hasHidden = findNode(filtered.root, n => 
          n.styles.display === 'none' || n.styles.visibility === 'hidden'
        );
        expect(hasHidden).toBeNull();
        
        // No zero-dimension elements
        const hasZeroDim = findNode(filtered.root, n => 
          n.bounds.width === 0 || n.bounds.height === 0
        );
        expect(hasZeroDim).toBeNull();
      }
    ),
    { numRuns: 100 }
  );
});
```

**Property 3: Tree Structure Preservation**
```typescript
// Feature: web-to-figma-extension, Property 3: Tree Structure Preservation
test('transformation preserves tree structure', () => {
  fc.assert(
    fc.property(
      layoutTreeArbitrary(),
      (layoutTree) => {
        const figmaNodes = convert(layoutTree);
        
        // Verify same structure
        expect(countNodes(figmaNodes[0])).toBe(layoutTree.nodeCount);
        expect(getMaxDepth(figmaNodes[0])).toBe(layoutTree.maxDepth);
        
        // Verify parent-child relationships preserved
        verifyStructureMatch(layoutTree.root, figmaNodes[0]);
      }
    ),
    { numRuns: 100 }
  );
});
```

**Property 5: Color Conversion**
```typescript
// Feature: web-to-figma-extension, Property 5: Color Conversion
test('color conversion produces valid RGBA', () => {
  fc.assert(
    fc.property(
      cssColorArbitrary(),
      (cssColor) => {
        const figmaColor = convertColor(cssColor);
        
        // Valid range
        expect(figmaColor.r).toBeGreaterThanOrEqual(0);
        expect(figmaColor.r).toBeLessThanOrEqual(1);
        expect(figmaColor.g).toBeGreaterThanOrEqual(0);
        expect(figmaColor.g).toBeLessThanOrEqual(1);
        expect(figmaColor.b).toBeGreaterThanOrEqual(0);
        expect(figmaColor.b).toBeLessThanOrEqual(1);
        expect(figmaColor.a).toBeGreaterThanOrEqual(0);
        expect(figmaColor.a).toBeLessThanOrEqual(1);
      }
    ),
    { numRuns: 100 }
  );
});
```

**Property 9: Settings Round-Trip**
```typescript
// Feature: web-to-figma-extension, Property 9: Settings Persistence Round-Trip
test('settings round-trip preserves values', async () => {
  await fc.assert(
    fc.asyncProperty(
      settingsArbitrary(),
      async (settings) => {
        await saveSettings(settings);
        const loaded = await loadSettings();
        
        expect(loaded).toEqual(settings);
      }
    ),
    { numRuns: 100 }
  );
});
```

### Generators (Arbitraries)

```typescript
function layoutNodeArbitrary(): fc.Arbitrary<LayoutNode> {
  return fc.record({
    id: fc.uuid(),
    type: fc.constantFrom(NodeType.ELEMENT, NodeType.TEXT),
    tagName: fc.constantFrom('div', 'span', 'p', 'section', 'img'),
    bounds: rectangleArbitrary(),
    styles: computedStylesArbitrary(),
    children: fc.array(fc.constant(null), { maxLength: 0 }), // Leaf nodes for simplicity
    textContent: fc.option(fc.string(), { nil: undefined }),
    imageUrl: fc.option(fc.webUrl(), { nil: undefined })
  });
}

function rectangleArbitrary(): fc.Arbitrary<Rectangle> {
  return fc.record({
    x: fc.integer({ min: 0, max: 10000 }),
    y: fc.integer({ min: 0, max: 10000 }),
    width: fc.integer({ min: 0, max: 2000 }),
    height: fc.integer({ min: 0, max: 2000 })
  });
}

function cssColorArbitrary(): fc.Arbitrary<string> {
  return fc.oneof(
    // Hex colors
    fc.hexaString({ minLength: 6, maxLength: 6 }).map(h => `#${h}`),
    // RGB
    fc.tuple(fc.integer({ min: 0, max: 255 }), fc.integer({ min: 0, max: 255 }), fc.integer({ min: 0, max: 255 }))
      .map(([r, g, b]) => `rgb(${r}, ${g}, ${b})`),
    // RGBA
    fc.tuple(fc.integer({ min: 0, max: 255 }), fc.integer({ min: 0, max: 255 }), fc.integer({ min: 0, max: 255 }), fc.float({ min: 0, max: 1 }))
      .map(([r, g, b, a]) => `rgba(${r}, ${g}, ${b}, ${a})`),
    // Named colors
    fc.constantFrom('red', 'blue', 'green', 'black', 'white', 'transparent')
  );
}

function settingsArbitrary(): fc.Arbitrary<ExtensionSettings> {
  return fc.record({
    maxCaptureDepth: fc.integer({ min: 1, max: 50 }),
    enableImageCapture: fc.boolean(),
    minElementSize: fc.integer({ min: 0, max: 100 }),
    imageSizeLimit: fc.integer({ min: 512, max: 8192 })
  });
}
```

### Unit Tests

Unit tests cover specific scenarios, edge cases, and error conditions:

**Example-Based Tests**:
```typescript
describe('Clipboard Operations', () => {
  test('notifies user on successful clipboard write', async () => {
    const mockNotify = jest.fn();
    await writeToClipboard(mockData);
    expect(mockNotify).toHaveBeenCalledWith(expect.stringContaining('ready to paste'));
  });
  
  test('shows error message on clipboard failure', async () => {
    const mockClipboard = jest.spyOn(navigator.clipboard, 'write').mockRejectedValue(new Error('Permission denied'));
    await expect(writeToClipboard(mockData)).rejects.toThrow('Permission denied');
  });
});

describe('Element Type Mapping', () => {
  test('maps div to FRAME', () => {
    const node = { type: NodeType.ELEMENT, tagName: 'div', ...mockProps };
    const figmaNode = mapToFigmaNode(node);
    expect(figmaNode.type).toBe('FRAME');
  });
  
  test('maps text node to TEXT', () => {
    const node = { type: NodeType.TEXT, textContent: 'Hello', ...mockProps };
    const figmaNode = mapToFigmaNode(node);
    expect(figmaNode.type).toBe('TEXT');
  });
  
  test('maps img to RECTANGLE with IMAGE fill', () => {
    const node = { type: NodeType.ELEMENT, tagName: 'img', imageUrl: 'http://example.com/img.png', ...mockProps };
    const figmaNode = mapToFigmaNode(node);
    expect(figmaNode.type).toBe('RECTANGLE');
    expect(figmaNode.fills[0].type).toBe('IMAGE');
  });
});
```

### Integration Tests

Integration tests verify browser API interactions and end-to-end workflows:

```typescript
describe('CDP Integration', () => {
  test('attaches debugger and captures snapshot', async () => {
    const tabId = await createTestTab('http://example.com');
    await attachDebugger(tabId);
    const snapshot = await captureSnapshot(tabId);
    
    expect(snapshot.documents).toBeDefined();
    expect(snapshot.documents.length).toBeGreaterThan(0);
    
    await detachDebugger(tabId);
  });
  
  test('handles cross-origin iframe gracefully', async () => {
    const tabId = await createTestTab('page-with-cross-origin-iframe.html');
    const tree = await executeCapture(tabId);
    
    // Should complete without throwing
    expect(tree.nodeCount).toBeGreaterThan(0);
  });
});

describe('End-to-End Capture', () => {
  test('captures page and writes to clipboard', async () => {
    const tabId = await createTestTab('simple-page.html');
    const result = await startCaptureSession(tabId);
    
    expect(result.success).toBe(true);
    expect(result.nodeCount).toBeGreaterThan(0);
    
    // Verify clipboard contains Figma data
    const clipboardHTML = await readClipboard();
    expect(clipboardHTML).toContain('<!--(figma)');
    expect(clipboardHTML).toContain('<!--(figmeta)');
  });
});
```

### Cross-Browser Testing

Manual and automated tests across supported browsers:

**Test Matrix**:
- Chrome 88+ (Windows, macOS, Linux)
- Firefox 89+ (Windows, macOS, Linux)
- Edge 88+ (Windows, macOS)

**Test Cases**:
1. Extension installation and initialization
2. Browser action button functionality
3. Keyboard shortcut registration
4. CDP availability and fallback behavior
5. Clipboard API compatibility
6. Settings persistence
7. Visual indicator rendering
8. Notification display

### Performance Testing

```typescript
describe('Performance', () => {
  test('completes capture of typical page within 10 seconds', async () => {
    const tabId = await createTestTab('typical-page.html');
    const startTime = Date.now();
    
    await startCaptureSession(tabId);
    
    const duration = Date.now() - startTime;
    expect(duration).toBeLessThan(10000);
  });
  
  test('handles large page with batching', async () => {
    const tabId = await createTestTab('large-page.html'); // 1000+ elements
    const result = await startCaptureSession(tabId);
    
    expect(result.success).toBe(true);
    expect(result.nodeCount).toBeGreaterThan(1000);
  });
});
```

### Manual Testing

**Visual Fidelity Tests**:
1. Capture various web pages (landing pages, dashboards, forms)
2. Paste into Figma
3. Compare visual appearance side-by-side
4. Document any significant differences

**User Workflow Tests**:
1. Install extension
2. Navigate to test page
3. Click capture button
4. Verify success notification
5. Open Figma
6. Paste on canvas
7. Verify design appears correctly

### Test Coverage Goals

- **Unit Test Coverage**: >80% of transformation logic
- **Property Test Coverage**: All 15 correctness properties implemented
- **Integration Test Coverage**: All browser API interactions
- **Cross-Browser Coverage**: All supported browsers and versions
- **Manual Test Coverage**: Representative sample of real-world web pages

