# Design Architecture: Web-to-Figma Extension

## High-Level Pipeline
The core design philosophy follows a three-stage pipeline:
1. **Capture**: Extract DOM and style data.
2. **Transform**: Convert web data to Figma format.
3. **Output**: Write formatted data to the clipboard.

## Key Components

### 1. Background Service Worker
- **Role**: Orchestrates the capture workflow, manages state, and handles clipboard operations.
- **Responsibilities**: Session management, storing/retrieving user settings, writing the final Figma HTML payload to the system clipboard, and displaying success/error notifications.

### 2. Content Script
- **Role**: Injected into the active web page to communicate with the Chrome DevTools Protocol (CDP).
- **Responsibilities**: Attaching/detaching the debugger, capturing DOM snapshots via `DOMSnapshot.captureSnapshot`, and falling back to standard DOM traversal if CDP is unavailable.

### 3. Capture Engine
- **Role**: Processes the raw snapshot data into a structured layout tree.
- **Responsibilities**: 
  - Filtering hidden (`display: none`) or zero-dimension elements.
  - Computing styles, resolving color values, and extracting text/background images.
  - Ensuring image dimensions are capped at 4096px per dimension for performance.

### 4. Figma Converter
- **Role**: Transforms the extracted Layout Tree into Figma's internal clipboard format.
- **Responsibilities**:
  - Mapping HTML elements (divs, text, images) to Figma Nodes (FRAME, TEXT, RECTANGLE).
  - Mapping CSS properties (colors, borders, shadows, gradients, positioning) to Figma styles.
  - Constructing the final HTML string with embedded `<!--(figmeta)...(/figmeta)-->` and `<!--(figma)...(/figma)-->` metadata comments.

### 5. Browser Action UI
- **Role**: Provides the user interface.
- **Responsibilities**: A popup to trigger captures and display status, and an options page to configure settings like maximum capture depth and image size limits.

## Data Flow
1. User triggers capture from the popup UI.
2. Background service commands the content script.
3. Content script attaches the CDP debugger and captures the DOM snapshot.
4. Capture Engine builds a filtered layout tree with computed styles.
5. Figma Converter transforms the layout tree into Figma node JSON.
6. The JSON is wrapped in the Figma-compatible HTML format.
7. Background service writes the final HTML to the clipboard and notifies the user.
