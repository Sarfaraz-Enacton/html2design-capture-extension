/**
 * Offscreen Document for Clipboard Access
 * Provides clipboard write capability for service worker
 */

import { FigmaClipboardData, MessageType } from '../types';

// Listen for messages from the service worker
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === MessageType.WRITE_CLIPBOARD) {
    handleClipboardWrite(message.figmaData)
      .then(() => sendResponse({ success: true }))
      .catch((error) => {
        console.error('Offscreen clipboard write error:', error);
        sendResponse({ 
          success: false, 
          error: error instanceof Error ? error.message : 'Failed to write clipboard'
        });
      });
    return true; // Keep channel open for async response
  }
  return false;
});

/**
 * Write HTML to clipboard
 */
async function handleClipboardWrite(data: FigmaClipboardData): Promise<void> {
  const clipboardItemData: Record<string, Blob> = {
    'text/html': new Blob([data.html], { type: 'text/html' })
  };

  if (data.plainText) {
    clipboardItemData['text/plain'] = new Blob([data.plainText], { type: 'text/plain' });
  }

  if (data.svg) {
    clipboardItemData['image/svg+xml'] = new Blob([data.svg], { type: 'image/svg+xml' });
  }

  const clipboardItem = new ClipboardItem(clipboardItemData);
  
  // Try to focus the window to satisfy Clipboard API requirements
  window.focus();
  
  // Small delay to ensure focus is processed
  await new Promise(resolve => setTimeout(resolve, 10));
  
  await navigator.clipboard.write([clipboardItem]);
  console.log('Clipboard write successful from offscreen document');
}
