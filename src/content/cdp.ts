/**
 * Chrome DevTools Protocol Integration
 * Handles CDP debugger attachment and snapshot capture
 */

import {
  CDPSnapshot,
  SnapshotOptions,
  ExtensionError,
  ErrorCategory,
  CAPTURED_STYLE_PROPERTIES
} from '../types';

const CDP_VERSION = '1.3';

/**
 * Attach CDP debugger to a tab
 */
export async function attachDebugger(tabId: number): Promise<void> {
  const target = { tabId };
  
  try {
    // Attach debugger
    await chrome.debugger.attach(target, CDP_VERSION);
    
    // Enable DOMSnapshot domain
    await chrome.debugger.sendCommand(target, 'DOMSnapshot.enable');
    
    console.log('CDP debugger attached successfully', { tabId });
  } catch (error) {
    throw createCDPError(
      'CDP_ATTACH_FAILED',
      'Cannot attach debugger to this tab. This may be a browser internal page or the debugger is already attached.',
      { tabId, error: error instanceof Error ? error.message : String(error) },
      false
    );
  }
}

/**
 * Detach CDP debugger from a tab
 */
export async function detachDebugger(tabId: number): Promise<void> {
  const target = { tabId };
  
  try {
    await chrome.debugger.detach(target);
    console.log('CDP debugger detached successfully', { tabId });
  } catch (error) {
    // Log but don't throw - detachment errors are not critical
    console.warn('Failed to detach debugger:', error);
  }
}

/**
 * Capture DOM snapshot using CDP
 */
export async function captureSnapshot(
  tabId: number,
  options: SnapshotOptions
): Promise<CDPSnapshot> {
  const target = { tabId };
  
  try {
    const result = await chrome.debugger.sendCommand(
      target,
      'DOMSnapshot.captureSnapshot',
      {
        computedStyles: options.computedStyles,
        includeDOMRects: options.includeDOMRects,
        includePaintOrder: options.includePaintOrder
      }
    ) as CDPSnapshot;
    
    console.log('CDP snapshot captured successfully', {
      tabId,
      documentCount: result.documents?.length || 0,
      stringCount: result.strings?.length || 0
    });
    
    return result;
  } catch (error) {
    throw createCDPError(
      'CDP_SNAPSHOT_FAILED',
      'Failed to capture DOM snapshot. The page may have navigated or closed.',
      { tabId, error: error instanceof Error ? error.message : String(error) },
      false
    );
  }
}

/**
 * Check if CDP is available
 */
export function isCDPAvailable(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    typeof chrome.debugger !== 'undefined' &&
    typeof chrome.debugger.attach === 'function'
  );
}

/**
 * Get default snapshot options
 */
export function getDefaultSnapshotOptions(): SnapshotOptions {
  return {
    computedStyles: [...CAPTURED_STYLE_PROPERTIES],
    includeDOMRects: true,
    includePaintOrder: true
  };
}

/**
 * Create a CDP-specific error
 */
function createCDPError(
  code: string,
  message: string,
  context: Record<string, unknown>,
  recoverable: boolean
): ExtensionError {
  const error = new Error(message) as ExtensionError;
  error.category = ErrorCategory.CAPTURE;
  error.code = code;
  error.context = context;
  error.recoverable = recoverable;
  return error;
}
