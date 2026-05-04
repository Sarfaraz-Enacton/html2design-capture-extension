/**
 * Capture Coordinator
 * Coordinates capture using the DOM fallback path.
 *
 * The previous implementation attempted to call `chrome.debugger`
 * from the content script, which is not a reliable runtime path.
 * Keep capture in the page context for the MVP so the workflow works.
 */

import { captureWithFallback } from './fallback-capture';

/**
 * Execute capture using the robust Figma HTML2Design method.
 */
export async function executeCapture(): Promise<string> {
  console.log(
    'Using Figma HTML2Design capture mode.'
  );
  return captureWithFallback();
}
