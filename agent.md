# Agent Context: Web-to-Figma Extension

## Project Overview
This project is a browser extension (Manifest V3) designed to capture web pages and convert them into a Figma-compatible clipboard format. Users can then paste the captured design directly into Figma without needing any authentication.

## Architecture
The extension uses a pipeline architecture:
1. **Capture Stage**: Uses Chrome DevTools Protocol (CDP) to extract the DOM structure and computed styles.
2. **Transform Stage**: Converts the extracted web data into a Figma-compatible clipboard format.
3. **Output Stage**: Writes the formatted data to the system clipboard.

## Tech Stack
- **Language**: TypeScript
- **Extension API**: Manifest V3 (Chrome, Firefox, Edge)
- **Key APIs**: Chrome DevTools Protocol (`chrome.debugger`), Clipboard API
- **Build Tools**: webpack / rollup, Jest for testing

## Current State
Based on the implementation plan, the following core components have been implemented:
- Project structure and manifest configuration.
- Background Service Worker (Session orchestration, settings, clipboard operations).
- Content Script with CDP Integration and fallback capture.
- Capture Engine (Element filtering, style processing, text/image extraction).
- Figma Converter (Element mapping, tree preservation, style mapping, clipboard formatting).
- Browser Action UI (Popup and Settings page).

Remaining tasks primarily involve error handling, logging, performance optimizations (batch processing, style caching), cross-browser compatibility refinements, integration testing, and visual fidelity validation.

## AI Agent Guidelines
- Always ensure type safety by leveraging the defined interfaces in `src/types/`.
- Prioritize using Chrome DevTools Protocol (`chrome.debugger`) for layout and style extraction, but maintain fallback support for standard DOM APIs.
- Pay special attention to asynchronous message passing between the background worker and content scripts.
- When making changes, update or add property-based tests using `fast-check` to validate universal correctness properties.
