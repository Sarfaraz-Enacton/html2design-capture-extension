# Technology Stack

## Core Technologies

- **TypeScript 5.4+** - Primary language with strict mode enabled
- **Webpack 5** - Module bundler for extension build
- **Chrome Extensions Manifest V3** - Extension platform
- **Chrome DevTools Protocol (CDP)** - DOM capture mechanism

## Build System

### Build Tool: Webpack

Entry points:
- `background.ts` → `background.js` (service worker)
- `content.ts` → `content.js` (content script)
- `popup.ts` → `popup.js` (popup UI)
- `options.ts` → `options.js` (settings UI)

Static assets copied to `dist/`:
- `manifest.json`
- HTML files (`popup.html`, `options.html`)
- CSS files (`popup.css`, `options.css`)
- Icons directory

### Common Commands

```bash
# Development
npm run dev          # Build in development mode with watch
npm run build        # Build for production

# Testing
npm test             # Run Jest tests
npm run test:watch   # Run tests in watch mode

# Code Quality
npm run lint         # Run ESLint
npm run type-check   # TypeScript type checking without emit
```

## Testing Framework

- **Jest 29** - Test runner
- **ts-jest** - TypeScript support for Jest
- **fast-check** - Property-based testing library

### Test Configuration

- Test files: `tests/**/*.test.ts`
- Coverage threshold: 80% (branches, functions, lines, statements)
- Test environment: Node
- Coverage excludes: type definitions (`*.d.ts`, `src/types/**`)

## Code Quality Tools

### ESLint

- Parser: `@typescript-eslint/parser`
- Extends: `eslint:recommended`, `plugin:@typescript-eslint/recommended`
- Target: ES2020

Key rules:
- Explicit function return types: warn
- No explicit `any`: warn
- Unused vars error (except `_` prefix)
- Console statements: warn (allow `console.warn`, `console.error`)

### TypeScript Configuration

- Target: ES2020
- Module: ES2020
- Strict mode: enabled
- Additional strict checks:
  - `noUnusedLocals`
  - `noUnusedParameters`
  - `noImplicitReturns`
  - `noFallthroughCasesInSwitch`

## Browser APIs

- **chrome.runtime** - Message passing, extension lifecycle
- **chrome.tabs** - Tab management
- **chrome.storage** - Settings persistence
- **chrome.debugger** - CDP access for capture
- **chrome.clipboardWrite** - Clipboard operations
- **chrome.notifications** - User notifications
- **chrome.commands** - Keyboard shortcuts

## Browser Compatibility

- Chrome 88+
- Firefox 89+ (with `browser_specific_settings` in manifest)
- Edge 88+

## Dependencies

**Development only** - No runtime dependencies. All dependencies are devDependencies for build/test tooling.
