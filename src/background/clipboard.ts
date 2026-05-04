/**
 * Clipboard Operations
 * Handles writing Figma-compatible data to system clipboard
 */

import { FigmaClipboardData, ExtensionError, ErrorCategory } from '../types';

const MAX_CLIPBOARD_SIZE = 10 * 1024 * 1024; // 10MB limit

/**
 * Write Figma data to clipboard
 */
export async function writeToClipboard(data: FigmaClipboardData): Promise<void> {
  try {
    // Validate clipboard size
    const sizeInBytes = new Blob([data.html]).size;
    
    if (sizeInBytes > MAX_CLIPBOARD_SIZE) {
      throw createClipboardError(
        'CLIPBOARD_SIZE_EXCEEDED',
        `Page is too complex (${(sizeInBytes / 1024 / 1024).toFixed(1)}MB). Try capturing a smaller section.`,
        { sizeInBytes, maxSize: MAX_CLIPBOARD_SIZE },
        false
      );
    }
    
    // Create clipboard item with HTML
    const htmlBlob = new Blob([data.html], { type: 'text/html' });
    const clipboardItem = new ClipboardItem({
      'text/html': htmlBlob
    });
    
    // Write to clipboard
    await navigator.clipboard.write([clipboardItem]);
    
    console.log('Successfully wrote to clipboard:', {
      sizeKB: (sizeInBytes / 1024).toFixed(2)
    });
  } catch (error) {
    // Handle specific clipboard errors
    if (error instanceof Error) {
      if (error.name === 'NotAllowedError') {
        throw createClipboardError(
          'CLIPBOARD_PERMISSION_DENIED',
          'Clipboard access denied. Please grant clipboard permissions in browser settings.',
          { error: error.message },
          true
        );
      }
      
      if (error.name === 'DataError') {
        throw createClipboardError(
          'CLIPBOARD_DATA_ERROR',
          'Failed to write data to clipboard. The data may be invalid.',
          { error: error.message },
          false
        );
      }
    }
    
    // Re-throw if already an ExtensionError
    if (isExtensionError(error)) {
      throw error;
    }
    
    // Generic clipboard error
    throw createClipboardError(
      'CLIPBOARD_WRITE_FAILED',
      'Failed to write to clipboard. Please try again.',
      { error: error instanceof Error ? error.message : String(error) },
      true
    );
  }
}

/**
 * Check if clipboard API is available
 */
export function isClipboardAvailable(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard !== 'undefined' &&
    typeof navigator.clipboard.write === 'function'
  );
}

/**
 * Create a clipboard-specific error
 */
function createClipboardError(
  code: string,
  message: string,
  context: Record<string, unknown>,
  recoverable: boolean
): ExtensionError {
  const error = new Error(message) as ExtensionError;
  error.category = ErrorCategory.CLIPBOARD;
  error.code = code;
  error.context = context;
  error.recoverable = recoverable;
  return error;
}

/**
 * Type guard for ExtensionError
 */
function isExtensionError(error: unknown): error is ExtensionError {
  return (
    error instanceof Error &&
    'category' in error &&
    'code' in error &&
    'context' in error &&
    'recoverable' in error
  );
}
