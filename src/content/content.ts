/**
 * Content Script
 * Runs in the context of web pages to capture DOM and communicate with background service
 */

import { Message, MessageType, CaptureCompleteMessage, CaptureErrorMessage, ErrorCategory } from '../types';
import { executeCapture } from './capture-coordinator';

let isCapturing = false;
let visualIndicator: HTMLElement | null = null;

/**
 * Initialize content script
 */
function initialize(): void {
  console.log('Web to Figma content script initialized');
  
  // Listen for messages from background service
  chrome.runtime.onMessage.addListener((message: Message, _sender, sendResponse) => {
    handleMessage(message)
      .then((response) => sendResponse(response))
      .catch((error) => {
        console.error('Content script message handler error:', error);
        sendResponse({
          success: false,
          error: error.message || 'Unknown error'
        });
      });
    
    // Return true for async response
    return true;
  });
}

/**
 * Handle messages from background service
 */
async function handleMessage(message: Message): Promise<{ success: boolean; data?: any; error?: string }> {
  switch (message.type) {
    case MessageType.START_CAPTURE:
      return handleStartCapture(message.sessionId!);
    
    case MessageType.CANCEL_CAPTURE:
      return handleCancelCapture();

    case MessageType.EXECUTE_FALLBACK_CAPTURE:
      try {
        const figmaHtml = await executeCapture();
        return { success: true, data: { figmaHtml } };
      } catch (error) {
        return { success: false, error: error instanceof Error ? error.message : 'Capture failed' };
      }

    case MessageType.SHOW_CAPTURE_INDICATOR:
      showVisualIndicator();
      return { success: true };

    case MessageType.HIDE_CAPTURE_INDICATOR:
      hideVisualIndicator();
      return { success: true };

    case MessageType.WRITE_CLIPBOARD:
      try {
        await handleClipboardWrite((message as any).figmaData);
        return { success: true };
      } catch (error) {
        return { success: false, error: error instanceof Error ? error.message : 'Failed to write clipboard' };
      }

    case 'PING' as any:
      return { success: true };
    
    default:
      return {
        success: false,
        error: `Unknown message type: ${message.type}`
      };
  }
}

/**
 * Handle start capture command
 */
async function handleStartCapture(sessionId: string): Promise<{ success: boolean; error?: string }> {
  if (isCapturing) {
    return {
      success: false,
      error: 'Capture already in progress'
    };
  }
  
  isCapturing = true;
  
  try {
    // Show visual indicator
    showVisualIndicator();
    
    // Execute capture (will use CDP or fallback)
    const figmaHtml = await executeCapture();
    
    // Send capture complete message
    const completeMessage: CaptureCompleteMessage = {
      type: MessageType.CAPTURE_COMPLETE,
      sessionId,
      figmaHtml
    };
    
    const completeResponse = await chrome.runtime.sendMessage(completeMessage);
    if (!completeResponse?.success) {
      throw new Error(completeResponse?.error || 'Failed to finalize capture');
    }
    
    return { success: true };
  } catch (error) {
    // Send error message
    const errorMessage: CaptureErrorMessage = {
      type: MessageType.CAPTURE_ERROR,
      sessionId,
      error: error instanceof Error ? error.message : 'Capture failed',
      category: ErrorCategory.CAPTURE
    };
    
    await chrome.runtime.sendMessage(errorMessage);
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Capture failed'
    };
  } finally {
    isCapturing = false;
    hideVisualIndicator();
  }
}

/**
 * Handle cancel capture command
 */
async function handleCancelCapture(): Promise<{ success: boolean }> {
  isCapturing = false;
  hideVisualIndicator();
  return { success: true };
}

/**
 * Show visual indicator during capture
 */
function showVisualIndicator(): void {
  if (visualIndicator) return;
  
  visualIndicator = document.createElement('div');
  visualIndicator.id = 'web-to-figma-indicator';
  visualIndicator.style.cssText = `
    position: fixed;
    top: 16px;
    right: 16px;
    background: #0066FF;
    color: white;
    padding: 12px 16px;
    border-radius: 8px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 14px;
    font-weight: 500;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 2147483647;
    pointer-events: none;
    animation: pulse 2s ease-in-out infinite;
  `;
  visualIndicator.textContent = 'Capturing page...';
  
  // Add pulse animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }
  `;
  document.head.appendChild(style);
  
  document.body.appendChild(visualIndicator);
}

/**
 * Hide visual indicator
 */
function hideVisualIndicator(): void {
  if (visualIndicator) {
    visualIndicator.remove();
    visualIndicator = null;
  }
}

/**
 * Write HTML to clipboard with focus check
 */
async function handleClipboardWrite(data: any): Promise<void> {
  // Wait for focus if document doesn't have it
  if (!document.hasFocus()) {
    console.log('Document not focused, waiting for focus to write to clipboard...');
    await new Promise<void>((resolve) => {
      const onFocus = () => {
        window.removeEventListener('focus', onFocus);
        resolve();
      };
      window.addEventListener('focus', onFocus);
    });
  }

  const clipboardItemData: Record<string, Blob> = {
    'text/html': new Blob([data.html], { type: 'text/html' })
  };

  if (data.plainText) {
    clipboardItemData['text/plain'] = new Blob([data.plainText], { type: 'text/plain' });
  }

  const clipboardItem = new ClipboardItem(clipboardItemData);
  await navigator.clipboard.write([clipboardItem]);
  console.log('Clipboard write successful from content script');
}

// Initialize when script loads
initialize();
