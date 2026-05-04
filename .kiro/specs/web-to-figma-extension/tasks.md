# Implementation Plan: Web-to-Figma Extension

## Overview

This implementation plan breaks down the Web-to-Figma Extension into discrete coding tasks. The extension is a browser extension (Manifest V3) that captures web pages using Chrome DevTools Protocol and converts them to Figma-compatible clipboard format. The implementation follows a pipeline architecture: Capture → Transform → Output.

The tasks are organized to build incrementally, starting with core infrastructure, then implementing each major component, and finally integrating everything together. Property-based tests validate universal correctness properties, while unit tests cover specific scenarios and edge cases.

## Tasks

- [x] 1. Set up project structure and extension manifest
  - Create directory structure: `src/`, `src/background/`, `src/content/`, `src/capture/`, `src/converter/`, `src/ui/`, `src/types/`, `src/utils/`, `tests/`
  - Create `manifest.json` with Manifest V3 configuration including permissions (activeTab, clipboardWrite, storage, debugger), background service worker, content scripts, browser action, and keyboard commands
  - Set up TypeScript configuration with appropriate compiler options for browser extension development
  - Set up build tooling (webpack/rollup) to bundle extension files
  - Create package.json with dependencies: fast-check for property-based testing, jest for unit testing
  - _Requirements: 9.4_

- [x] 2. Define core TypeScript interfaces and types
  - Create `src/types/cdp.ts` with CDP data structures (DocumentSnapshot, NodeTreeSnapshot, LayoutTreeSnapshot, CDPSnapshot)
  - Create `src/types/layout.ts` with internal layout data structures (LayoutTree, LayoutNode, ComputedStyles, Rectangle, RGBAColor, BorderStyles, Shadow, Gradient)
  - Create `src/types/figma.ts` with Figma data structures (FigmaNode, FigmaClipboardData, FigmaColor, FigmaFill, FigmaStroke, FigmaEffect)
  - Create `src/types/extension.ts` with extension-specific types (ExtensionSettings, CaptureResult, CaptureStatus, Message, ExtensionError)
  - Create `src/types/enums.ts` with enumerations (NodeType, ErrorCategory, FigmaNodeType)
  - _Requirements: 1.1, 1.2, 2.1, 5.1_

- [x] 3. Implement Background Service Worker
  - [x] 3.1 Create background service worker entry point and lifecycle handlers
    - Create `src/background/background.ts` with service worker initialization
    - Implement `onInstalled()` and `onStartup()` lifecycle handlers
    - Set up message listener for communication with content scripts
    - _Requirements: 4.1, 4.2_

  - [x] 3.2 Implement capture session orchestration
    - Create `src/background/session-manager.ts` with CaptureSessionManager class
    - Implement `startCaptureSession(tabId)` to coordinate capture workflow
    - Implement session state tracking to prevent concurrent captures on same tab
    - Implement `cancelCaptureSession(sessionId)` for user cancellation
    - _Requirements: 4.2, 6.6, 7.5_

  - [x] 3.3 Implement settings management
    - Create `src/background/settings.ts` with settings persistence logic
    - Implement `getSettings()` to load settings from browser storage
    - Implement `updateSettings(settings)` to save settings to browser storage
    - Implement default settings initialization on first install
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [ ]* 3.4 Write property test for settings persistence
    - **Property 9: Settings Persistence Round-Trip**
    - **Validates: Requirements 5.5, 5.6**
    - Generate arbitrary settings objects and verify save/load round-trip preserves all values

  - [x] 3.5 Implement clipboard operations
    - Create `src/background/clipboard.ts` with clipboard write functionality
    - Implement `writeToClipboard(data)` using Clipboard API
    - Implement clipboard size validation (10MB limit)
    - Implement error handling for clipboard permission denied
    - _Requirements: 3.1, 3.2, 3.5, 6.3, 6.4_

  - [ ]* 3.6 Write unit tests for clipboard operations
    - Test successful clipboard write with notification
    - Test clipboard permission denied error handling
    - Test clipboard size limit exceeded error handling
    - _Requirements: 3.1, 3.4, 6.3, 6.4_

  - [x] 3.7 Implement user notifications
    - Create `src/background/notifications.ts` with notification helpers
    - Implement success notification for completed captures
    - Implement error notifications with specific failure reasons
    - Include paste instructions in success notifications (Ctrl+V / Cmd+V in Figma)
    - _Requirements: 3.3, 4.5, 4.6, 4.7_

- [x] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement Content Script and CDP Integration
  - [x] 5.1 Create content script entry point
    - Create `src/content/content.ts` with content script initialization
    - Implement message listener for background service commands
    - Implement visual indicator injection during capture
    - _Requirements: 4.4_

  - [x] 5.2 Implement CDP debugger attachment
    - Create `src/content/cdp.ts` with CDP integration functions
    - Implement `attachDebugger(tabId)` using chrome.debugger API
    - Implement `detachDebugger(tabId)` with cleanup
    - Implement error handling for CDP attachment failures (browser internal pages)
    - _Requirements: 10.1, 10.4_

  - [x] 5.3 Implement CDP snapshot capture
    - Implement `captureSnapshot(tabId, options)` using DOMSnapshot.captureSnapshot
    - Configure computed styles list (position, display, visibility, dimensions, colors, typography, borders, shadows, transforms)
    - Enable DOM rects and paint order capture
    - Implement error handling for CDP command failures
    - _Requirements: 1.1, 1.2, 1.3, 10.2, 10.3_

  - [x] 5.4 Implement fallback capture for non-CDP browsers
    - Create `src/content/fallback-capture.ts` with DOM API-based capture
    - Implement tree walker to traverse visible DOM elements
    - Use `getComputedStyle()` to extract styles
    - Use `getBoundingClientRect()` to get element positions
    - Display warning notification when using fallback method
    - _Requirements: 9.5, 10.5_

  - [ ]* 5.5 Write unit tests for CDP integration
    - Test debugger attachment and detachment
    - Test snapshot capture with correct options
    - Test CDP attachment failure error handling
    - Test fallback activation when CDP unavailable
    - _Requirements: 10.1, 10.4, 10.5_

- [x] 6. Implement Capture Engine
  - [x] 6.1 Create capture engine core
    - Create `src/capture/capture-engine.ts` with CaptureEngine class
    - Implement `processSnapshot(snapshot, settings)` as main entry point
    - Implement `buildLayoutTree(nodes, layout)` to construct hierarchical tree from flat CDP arrays
    - _Requirements: 1.1, 1.2, 1.3_

  - [x] 6.2 Implement element filtering logic
    - Implement `filterVisibleElements(tree)` to exclude hidden elements (display: none, visibility: hidden)
    - Implement `filterBySize(tree, minSize)` to exclude zero-dimension elements
    - Implement cross-origin iframe detection and skipping
    - _Requirements: 1.4, 1.5, 6.2_

  - [ ]* 6.3 Write property test for element filtering
    - **Property 1: Filtering Excludes Invalid Elements**
    - **Validates: Requirements 1.4, 1.5**
    - Generate layout trees with mixed visible/hidden/zero-dimension elements and verify filtering excludes all invalid elements

  - [x] 6.4 Implement style processing
    - Create `src/capture/style-processor.ts` with style processing functions
    - Implement `computeStyles(node, styleData)` to extract computed styles from CDP data
    - Implement style caching for reused CSS classes
    - Implement `resolveColors(colorValue)` to parse CSS color formats (hex, rgb, rgba, hsl, hsla, named)
    - _Requirements: 1.2, 7.2, 8.5_

  - [ ]* 6.5 Write property test for color conversion
    - **Property 5: Color Conversion**
    - **Validates: Requirements 2.7, 8.5**
    - Generate arbitrary CSS color values and verify conversion produces valid RGBA with values in [0, 1] range

  - [x] 6.6 Implement background image extraction
    - Implement background image URL extraction from CSS background-image property
    - Parse url() values and resolve relative URLs
    - Store image URLs in layout node imageUrl field
    - _Requirements: 1.6_

  - [ ]* 6.7 Write property test for background image extraction
    - **Property 2: Background Image URL Extraction**
    - **Validates: Requirements 1.6**
    - Generate elements with background-image CSS and verify URL extraction

  - [x] 6.8 Implement shadow and gradient extraction
    - Implement `extractBoxShadow(shadowValue)` to parse box-shadow CSS into Shadow objects
    - Implement `extractGradient(gradientValue)` to parse linear-gradient and radial-gradient into Gradient objects
    - Extract gradient stops with positions and colors
    - _Requirements: 8.6, 8.7_

  - [ ]* 6.9 Write unit tests for shadow and gradient extraction
    - Test box-shadow parsing with multiple shadows
    - Test linear-gradient parsing with angle and stops
    - Test radial-gradient parsing with stops
    - Test edge cases (single stop, no angle, inset shadows)
    - _Requirements: 8.6, 8.7_

  - [x] 6.10 Implement text content extraction
    - Extract text content from text nodes
    - Extract typography properties (fontFamily, fontSize, fontWeight, lineHeight, letterSpacing, textAlign, color)
    - Handle text nodes with multiple style spans
    - _Requirements: 8.1, 8.2_

  - [ ]* 6.11 Write property test for text property extraction
    - **Property 13: Text Property Extraction**
    - **Validates: Requirements 8.1, 8.2**
    - Generate text elements with typography styles and verify all properties are captured

  - [x] 6.12 Implement image size limiting
    - Implement image dimension capping at 4096 pixels per dimension
    - Preserve aspect ratio when capping dimensions
    - _Requirements: 7.3_

  - [ ]* 6.13 Write property test for image size limiting
    - **Property 12: Image Size Limiting**
    - **Validates: Requirements 7.3**
    - Generate images with various dimensions and verify capping at 4096px while preserving aspect ratio

- [ ] 7. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement Figma Converter
  - [x] 8.1 Create Figma converter core
    - Create `src/converter/figma-converter.ts` with FigmaConverter class
    - Implement `convert(layoutTree)` as main entry point
    - Implement `mapToFigmaNode(layoutNode)` to dispatch to specific mapping functions
    - _Requirements: 2.1_

  - [x] 8.2 Implement element type mapping
    - Implement `mapBlockElement(node)` to map HTML block elements (div, section, article, etc.) to Figma FRAME nodes
    - Implement `mapTextElement(node)` to map text nodes to Figma TEXT nodes
    - Implement `mapImageElement(node)` to map img elements to Figma RECTANGLE nodes with IMAGE fill
    - _Requirements: 2.2, 2.3, 2.4_

  - [ ]* 8.3 Write property test for element type mapping
    - **Property 4: Element Type Mapping**
    - **Validates: Requirements 2.2, 2.3, 2.4**
    - Generate layout nodes of different types and verify correct Figma node type mapping

  - [x] 8.4 Implement tree structure preservation
    - Recursively map child nodes to preserve parent-child hierarchy
    - Maintain node order from layout tree
    - _Requirements: 2.5_

  - [ ]* 8.5 Write property test for tree structure preservation
    - **Property 3: Tree Structure Preservation**
    - **Validates: Requirements 2.1, 2.5**
    - Generate hierarchical layout trees and verify Figma output preserves exact parent-child relationships

  - [x] 8.6 Implement style mapping
    - Create `src/converter/style-mapper.ts` with style mapping functions
    - Implement `mapStyles(styles)` to convert ComputedStyles to Figma styles
    - Implement `mapColor(color)` to convert RGBAColor (0-255) to FigmaColor (0-1)
    - Implement `mapBorders(borders)` to convert CSS borders to Figma strokes
    - Implement `mapShadows(shadows)` to convert CSS box-shadow to Figma DROP_SHADOW/INNER_SHADOW effects
    - Implement `mapGradient(gradient)` to convert CSS gradients to Figma gradient fills
    - _Requirements: 2.6, 2.7, 2.9, 2.10_

  - [ ]* 8.7 Write property test for shadow mapping
    - **Property 14: Shadow Extraction and Mapping**
    - **Validates: Requirements 8.6**
    - Generate elements with box-shadow and verify mapping to Figma effects with equivalent properties

  - [ ]* 8.8 Write property test for gradient mapping
    - **Property 15: Gradient Extraction and Mapping**
    - **Validates: Requirements 8.7**
    - Generate elements with CSS gradients and verify mapping to Figma gradient fills with equivalent stops

  - [x] 8.9 Implement dimension and position mapping
    - Map CSS dimensions (width, height) to Figma absolute dimensions
    - Map CSS position (x, y) to Figma absolute positioning relative to page origin
    - Include padding and borders in dimensions
    - _Requirements: 2.8, 8.3, 8.4_

  - [ ]* 8.10 Write property test for dimension and position mapping
    - **Property 6: Dimension and Position Mapping**
    - **Validates: Requirements 2.8, 8.3, 8.4**
    - Generate elements with various dimensions and positions and verify Figma nodes have matching bounding boxes

  - [ ]* 8.11 Write property test for border mapping
    - **Property 7: Border Mapping**
    - **Validates: Requirements 2.9, 2.10**
    - Generate elements with border properties and border-radius and verify Figma strokes and cornerRadius match

  - [x] 8.12 Implement clipboard format construction
    - Implement `formatForClipboard(nodes)` to construct Figma-compatible HTML
    - Generate figmeta comment with fileKey, nodeId, timestamp
    - Generate figma comment with version and nodes JSON
    - Wrap in required HTML structure with StartFragment/EndFragment markers
    - Extract plain text content for text/plain clipboard format
    - _Requirements: 2.11, 3.2_

  - [ ]* 8.13 Write property test for clipboard format validity
    - **Property 8: Clipboard Format Validity**
    - **Validates: Requirements 2.11**
    - Generate Figma nodes and verify clipboard output contains valid HTML with figmeta/figma comments and well-formed JSON

- [ ] 9. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Implement Browser Action UI
  - [x] 10.1 Create popup HTML and CSS
    - Create `src/ui/popup.html` with capture button, status display, and settings link
    - Create `src/ui/popup.css` with extension branding and responsive layout
    - Add keyboard shortcut hint display
    - _Requirements: 4.1, 4.3_

  - [x] 10.2 Implement popup UI logic
    - Create `src/ui/popup.ts` with UI initialization and event handlers
    - Implement `onCaptureClick()` to send capture command to background service
    - Implement `updateStatus(status)` to display capture progress
    - Implement `showError(error)` and `showSuccess(message)` for notifications
    - _Requirements: 4.2, 4.5, 4.6_

  - [x] 10.3 Create settings page
    - Create `src/ui/options.html` with settings form
    - Create `src/ui/options.css` with form styling
    - Create `src/ui/options.ts` with settings form logic
    - Implement form fields for maxCaptureDepth, enableImageCapture, minElementSize, imageSizeLimit
    - Implement save and load settings functionality
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ]* 10.4 Write unit tests for UI components
    - Test capture button click triggers background message
    - Test status updates render correctly
    - Test settings form save and load
    - _Requirements: 4.2, 5.5_

- [ ] 11. Implement error handling and logging
  - [ ] 11.1 Create error handling infrastructure
    - Create `src/utils/error-handler.ts` with ExtensionError class and ErrorHandler
    - Implement error categorization (capture, transformation, clipboard, configuration)
    - Implement `handleError(error)` to route errors to appropriate handlers
    - Implement `logError(error)` to log detailed error information to console
    - Implement `notifyUser(error)` to display user-friendly error messages
    - _Requirements: 6.5_

  - [ ]* 11.2 Write property test for error logging
    - **Property 10: Error Logging**
    - **Validates: Requirements 6.5**
    - Generate arbitrary errors and verify console logging includes error type, message, and context

  - [ ] 11.3 Implement specific error handlers
    - Implement CDP attachment failure handler with user-friendly message
    - Implement cross-origin iframe handler to skip and continue
    - Implement clipboard permission denied handler with instructions
    - Implement clipboard size exceeded handler with page complexity message
    - Implement empty page handler
    - Implement concurrent capture prevention
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.6_

  - [ ]* 11.4 Write unit tests for error scenarios
    - Test CDP attachment failure on browser internal page
    - Test cross-origin iframe skipping
    - Test clipboard permission denied error
    - Test clipboard size limit exceeded error
    - Test empty page error
    - Test concurrent capture prevention
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.6_

- [ ] 12. Implement performance optimizations
  - [ ] 12.1 Implement batch processing for large pages
    - Create `src/utils/batch-processor.ts` with batch processing utilities
    - Implement element processing in batches to avoid blocking browser
    - Use requestIdleCallback or setTimeout for yielding to browser
    - _Requirements: 7.1_

  - [ ] 12.2 Implement style caching
    - Create style cache in CaptureEngine using Map keyed by CSS class names
    - Cache computed styles for first element with each class
    - Retrieve cached styles for subsequent elements with same class
    - _Requirements: 7.2_

  - [ ]* 12.3 Write property test for style caching optimization
    - **Property 11: Style Caching Optimization**
    - **Validates: Requirements 7.2**
    - Generate DOM trees with repeated CSS classes and verify style computation count is reduced

  - [ ] 12.4 Implement cancellation support
    - Add cancellation token to capture session
    - Check cancellation token at key processing points
    - Implement cleanup on cancellation
    - _Requirements: 7.5, 7.6_

  - [ ]* 12.5 Write unit tests for performance features
    - Test batch processing completes without blocking
    - Test cancellation stops processing and cleans up
    - _Requirements: 7.1, 7.5, 7.6_

- [ ] 13. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 14. Integrate all components and implement end-to-end workflow
  - [ ] 14.1 Wire background service to content script
    - Implement message passing protocol between background and content scripts
    - Implement capture command message from background to content
    - Implement capture result message from content to background
    - Implement progress update messages during capture
    - _Requirements: 4.2_

  - [ ] 14.2 Wire content script to capture engine
    - Inject content script into active tab
    - Pass CDP snapshot from content script to capture engine
    - Pass settings from background to capture engine
    - Return layout tree from capture engine to content script
    - _Requirements: 1.1, 1.2_

  - [ ] 14.3 Wire capture engine to Figma converter
    - Pass layout tree from capture engine to Figma converter
    - Return Figma clipboard data from converter to background service
    - _Requirements: 2.1_

  - [ ] 14.4 Wire Figma converter to clipboard
    - Pass Figma clipboard data from background service to clipboard module
    - Trigger user notification after successful clipboard write
    - _Requirements: 3.1, 3.3_

  - [ ] 14.5 Implement complete capture workflow
    - User clicks capture button → background service starts session
    - Background service sends capture command to content script
    - Content script attaches CDP debugger and captures snapshot
    - Content script passes snapshot to capture engine
    - Capture engine processes snapshot into layout tree
    - Capture engine passes layout tree to Figma converter
    - Figma converter transforms to Figma format
    - Content script sends Figma data to background service
    - Background service writes to clipboard
    - Background service shows success notification
    - Content script detaches CDP debugger and cleans up
    - _Requirements: 1.1, 1.2, 1.3, 2.1, 3.1, 3.3, 4.2, 4.5_

  - [ ]* 14.6 Write integration tests for end-to-end workflow
    - Test complete capture workflow from button click to clipboard write
    - Test capture with CDP on simple test page
    - Test capture with fallback on non-CDP browser
    - Test capture with cross-origin iframe
    - Test capture cancellation
    - _Requirements: 1.1, 2.1, 3.1, 4.2, 6.2, 7.5_

- [ ] 15. Implement cross-browser compatibility
  - [ ] 15.1 Add browser API polyfill
    - Create `src/utils/browser-polyfill.ts` with browser namespace detection
    - Use `browser` namespace with `chrome` fallback
    - Implement feature detection for CDP (chrome.debugger)
    - _Requirements: 9.4, 9.5_

  - [ ] 15.2 Add Firefox-specific manifest configuration
    - Add `browser_specific_settings` to manifest.json for Firefox
    - Set minimum Firefox version to 89.0
    - _Requirements: 9.2, 9.4_

  - [ ] 15.3 Implement conditional CDP usage
    - Detect CDP availability at runtime
    - Use CDP capture when available
    - Fall back to DOM API capture when CDP unavailable
    - Display warning when using fallback
    - _Requirements: 9.5, 10.5_

  - [ ]* 15.4 Write integration tests for cross-browser compatibility
    - Test extension initialization in Chrome, Firefox, Edge
    - Test CDP availability detection
    - Test fallback activation in Firefox
    - Test clipboard API in all browsers
    - _Requirements: 9.1, 9.2, 9.3, 9.5_

- [ ] 16. Add visual fidelity validation
  - [ ] 16.1 Implement visual comparison utilities
    - Create test utilities to capture web page and Figma output side-by-side
    - Document visual differences for manual review
    - _Requirements: 8.8_

  - [ ]* 16.2 Write integration tests for visual fidelity
    - Test text element fidelity (font, size, weight, color, line height, letter spacing)
    - Test layout fidelity (positions, dimensions)
    - Test color fidelity (background, text, borders)
    - Test shadow fidelity
    - Test gradient fidelity
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8_

- [ ] 17. Final checkpoint and testing
  - [ ] 17.1 Run complete test suite
    - Run all property-based tests (minimum 100 iterations each)
    - Run all unit tests
    - Run all integration tests
    - Verify all tests pass
    - _Requirements: All_

  - [ ] 17.2 Perform manual testing
    - Test on sample web pages (landing pages, dashboards, forms, articles)
    - Test capture button and keyboard shortcut
    - Test paste into Figma and verify visual appearance
    - Test settings page functionality
    - Test error scenarios (no content, cross-origin iframes, clipboard permission denied)
    - Test in Chrome, Firefox, and Edge
    - _Requirements: All_

  - [ ] 17.3 Performance validation
    - Verify typical page capture completes within 10 seconds
    - Test large page handling (1000+ elements)
    - Verify cancellation works correctly
    - _Requirements: 7.1, 7.4, 7.5_

  - [ ] 17.4 Create extension documentation
    - Create README.md with installation instructions, usage guide, and troubleshooting
    - Document keyboard shortcuts
    - Document settings options
    - Document browser compatibility
    - Document known limitations (cross-origin iframes, clipboard size limits)
    - _Requirements: All_

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation throughout implementation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- Integration tests validate browser API interactions and end-to-end workflows
- The extension uses TypeScript for type safety and better developer experience
- The extension follows Manifest V3 standard for modern browser compatibility
- CDP (Chrome DevTools Protocol) provides accurate capture but has fallback for browsers without CDP support
