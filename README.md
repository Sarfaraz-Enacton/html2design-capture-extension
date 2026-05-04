# Web to Figma Extension

Convert any website into fully editable Figma designs using a simple clipboard-based workflow.

## Features

- 🎨 Capture web pages with accurate layout and styling
- 📋 Copy to clipboard - paste directly into Figma (no authentication needed)
- ⚡ Fast capture using Chrome DevTools Protocol
- 🎯 High visual fidelity preservation
- 🌐 Cross-browser support (Chrome, Firefox, Edge)
- ⚙️ Configurable capture settings

## Installation

### Development Setup

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build the extension:
   ```bash
   npm run build
   ```
4. Load the extension in your browser:
   - **Chrome/Edge**: Navigate to `chrome://extensions/`, enable "Developer mode", click "Load unpacked", select the `dist` folder
   - **Firefox**: Navigate to `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on", select any file in the `dist` folder

## Usage

1. Navigate to the web page you want to capture
2. Click the extension icon in your browser toolbar (or press `Ctrl+Shift+C` / `Cmd+Shift+C`)
3. Wait for the capture to complete
4. Open Figma and paste (`Ctrl+V` / `Cmd+V`) on your canvas

## Development

### Scripts

- `npm run dev` - Build in development mode with watch
- `npm run build` - Build for production
- `npm test` - Run tests
- `npm run test:watch` - Run tests in watch mode
- `npm run lint` - Lint code
- `npm run type-check` - Type check without emitting files

### Project Structure

```
src/
├── background/     # Background service worker
├── content/        # Content scripts
├── capture/        # DOM capture engine
├── converter/      # Figma format converter
├── ui/            # Popup and options UI
├── types/         # TypeScript type definitions
└── utils/         # Shared utilities
tests/             # Test files
```

## Configuration

Access settings by clicking the extension icon and selecting "Settings":

- **Max Capture Depth**: Maximum nesting level for elements (default: 50)
- **Enable Image Capture**: Include images in capture (default: true)
- **Min Element Size**: Filter out elements smaller than this (default: 1px)
- **Image Size Limit**: Maximum image dimension (default: 4096px)

## Browser Compatibility

- Chrome 88+
- Firefox 89+
- Edge 88+

## Known Limitations

- Cross-origin iframes are skipped due to browser security restrictions
- Very large pages (>10MB) may exceed clipboard size limits
- Some advanced CSS features may not translate perfectly to Figma

## Troubleshooting

### Capture fails with "No content found"
- Ensure the page has finished loading
- Try refreshing the page and capturing again

### Clipboard permission denied
- Grant clipboard permissions in browser settings
- On some browsers, you may need to interact with the page first

### Visual differences in Figma
- The extension aims for high fidelity but some CSS features may not have exact Figma equivalents
- Complex animations and transforms may not be captured

## License

MIT
