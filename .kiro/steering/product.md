# Product Overview

## Web to Figma Extension

A browser extension that captures web pages and converts them into fully editable Figma designs using a clipboard-based workflow.

## Core Value Proposition

- **No authentication required** - Simple clipboard-based workflow
- **High visual fidelity** - Accurate layout and styling preservation
- **Fast capture** - Uses Chrome DevTools Protocol for efficient DOM capture
- **Cross-browser support** - Works on Chrome, Firefox, and Edge

## Key Features

- Capture web pages with accurate layout and styling
- Copy to clipboard and paste directly into Figma
- Configurable capture settings (depth, image capture, size filters)
- Visual feedback during capture process
- Keyboard shortcut support (Ctrl+Shift+C / Cmd+Shift+C)

## User Workflow

1. Navigate to target web page
2. Click extension icon or use keyboard shortcut
3. Wait for capture to complete (visual indicator shown)
4. Open Figma and paste (Ctrl+V / Cmd+V) on canvas

## Known Limitations

- Cross-origin iframes are skipped (browser security restrictions)
- Very large pages (>10MB) may exceed clipboard limits
- Some advanced CSS features may not translate perfectly to Figma
- Complex animations and transforms may not be captured
