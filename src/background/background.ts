/**
 * Background Service Worker
 * Main entry point for the extension background process
 */

import { Message, MessageType, MessageResponse, CaptureResult } from '../types';
import { CaptureSessionManager } from './session-manager';
import { getSettings, updateSettings } from './settings';
import { showSuccessNotification, showErrorNotification } from './notifications';

// Initialize session manager
const sessionManager = new CaptureSessionManager();

// Offscreen document management
let offscreenDocumentCreated = false;

/**
 * Create offscreen document for clipboard access
 */
async function createOffscreenDocument(): Promise<void> {
  if (offscreenDocumentCreated) return;
  
  try {
    // Check if offscreen document already exists
    const existingContexts = await chrome.runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT' as chrome.runtime.ContextType]
    });
    
    if (existingContexts.length > 0) {
      offscreenDocumentCreated = true;
      return;
    }
    
    // Create offscreen document
    await chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['CLIPBOARD' as chrome.offscreen.Reason],
      justification: 'Write captured page data to clipboard for Figma paste'
    });
    
    offscreenDocumentCreated = true;
    console.log('Offscreen document created for clipboard access');
  } catch (error) {
    console.error('Failed to create offscreen document:', error);
    throw error;
  }
}

/**
 * Extension installation handler
 */
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Web to Figma extension installed', details);
  
  if (details.reason === 'install') {
    // Initialize default settings on first install
    getSettings().then((settings) => {
      console.log('Default settings initialized:', settings);
    });
  }
});

/**
 * Extension startup handler
 */
chrome.runtime.onStartup.addListener(() => {
  console.log('Web to Figma extension started');
});

/**
 * Message handler for communication with content scripts and UI
 */
chrome.runtime.onMessage.addListener(
  (message: Message, sender, sendResponse: (response: MessageResponse) => void) => {
    handleMessage(message, sender)
      .then((response) => sendResponse(response))
      .catch((error) => {
        console.error('Message handler error:', error);
        sendResponse({
          success: false,
          error: error.message || 'Unknown error occurred'
        });
      });
    
    // Return true to indicate async response
    return true;
  }
);

/**
 * Handle incoming messages
 */
async function handleMessage(
  message: Message,
  sender: chrome.runtime.MessageSender
): Promise<MessageResponse> {
  switch (message.type) {
    case MessageType.START_CAPTURE: {
      // Get tabId from message (popup) or sender (content script)
      const tabId = (message as any).tabId || sender.tab?.id;
      return handleStartCapture(tabId);
    }
    
    case MessageType.CAPTURE_COMPLETE:
      return handleCaptureComplete(message, sender);
    
    case MessageType.CAPTURE_ERROR:
      return handleCaptureError(message, sender);
    
    case MessageType.CANCEL_CAPTURE:
      return handleCancelCapture(message.sessionId);
    
    case MessageType.GET_SETTINGS:
      return handleGetSettings();
    
    case MessageType.UPDATE_SETTINGS:
      return handleUpdateSettings(message);
    
    default:
      // Handle special messages that aren't in MessageType enum
      if ((message as any).type === 'GET_CURRENT_TAB_ID') {
        return handleGetCurrentTabId(sender);
      }
      
      return {
        success: false,
        error: `Unknown message type: ${(message as Message).type}`
      };
  }
}

/**
 * Handle get current tab ID request (for CDP capture)
 */
async function handleGetCurrentTabId(
  sender: chrome.runtime.MessageSender
): Promise<MessageResponse<{ tabId: number }>> {
  if (sender.tab?.id) {
    return {
      success: true,
      data: { tabId: sender.tab.id }
    };
  }
  
  return {
    success: false,
    error: 'No tab ID available'
  };
}

/**
 * Handle start capture request
 */
async function handleStartCapture(tabId?: number): Promise<MessageResponse<CaptureResult>> {
  if (!tabId) {
    return {
      success: false,
      error: 'No active tab found'
    };
  }
  
  try {
    sessionManager.createCaptureSession(tabId);
    await setCaptureIndicator(tabId, true);

    const figmaHtml = await captureTabLayoutWithFallback(tabId);

    console.log('Capture complete, figmaHtml received');

    await createOffscreenDocument();
    
    // Try writing to clipboard via content script first (as it's in the active tab)
    let clipboardSuccess = false;
    try {
      const contentResponse = await chrome.tabs.sendMessage(tabId, {
        type: MessageType.WRITE_CLIPBOARD,
        figmaData: { html: figmaHtml }
      });
      clipboardSuccess = !!contentResponse?.success;
    } catch (e) {
      console.warn('Failed to write to clipboard via content script, trying offscreen:', e);
    }

    if (!clipboardSuccess) {
      const clipboardResponse = await chrome.runtime.sendMessage({
        type: MessageType.WRITE_CLIPBOARD,
        figmaData: { html: figmaHtml }
      });

      if (!clipboardResponse.success) {
        throw new Error(clipboardResponse.error || 'Failed to write clipboard');
      }
    }

    const result = sessionManager.completeCaptureSession(tabId, 0);

    await showSuccessNotification(
      'Capture complete. Open the Web to Figma importer plugin in Figma and import from clipboard.'
    );

    return {
      success: true,
      data: result
    };
  } catch (error) {
    sessionManager.failCaptureSession(
      tabId,
      error instanceof Error ? error.message : 'Failed to start capture'
    );
    await showErrorNotification(
      error instanceof Error ? error.message : 'Failed to start capture'
    );
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to start capture'
    };
  } finally {
    await setCaptureIndicator(tabId, false);
  }
}

/**
 * Handle capture complete message from content script
 */
async function handleCaptureComplete(
  message: Message,
  sender: chrome.runtime.MessageSender
): Promise<MessageResponse> {
  if (message.type !== MessageType.CAPTURE_COMPLETE) {
    return { success: false, error: 'Invalid message type' };
  }
  
  try {
    const { figmaHtml } = message as any;
    
    console.log('Capture complete, figmaHtml received');
    
    // Ensure offscreen document exists
    await createOffscreenDocument();
    
    // Send clipboard write message to offscreen document
    const response = await chrome.runtime.sendMessage({
      type: MessageType.WRITE_CLIPBOARD,
      figmaData: { html: figmaHtml }
    });
    
    if (!response.success) {
      throw new Error(response.error || 'Failed to write clipboard');
    }

    if (sender.tab?.id) {
      sessionManager.completeCaptureSession(sender.tab.id, 0);
    }
    
    await showSuccessNotification(
      'Capture complete! Paste (Ctrl+V / Cmd+V) into Figma canvas.'
    );
    
    return {
      success: true,
      data: { nodeCount: 0 }
    };
  } catch (error) {
    console.error('Error handling capture complete:', error);
    if (sender.tab?.id) {
      sessionManager.failCaptureSession(
        sender.tab.id,
        error instanceof Error ? error.message : 'Failed to process capture'
      );
    }
    await showErrorNotification(
      error instanceof Error ? error.message : 'Failed to process capture'
    );
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to process capture'
    };
  }
}

/**
 * Handle capture error message from content script
 */
async function handleCaptureError(
  message: Message,
  sender: chrome.runtime.MessageSender
): Promise<MessageResponse> {
  if (message.type !== MessageType.CAPTURE_ERROR) {
    return { success: false, error: 'Invalid message type' };
  }
  
  const { error, category } = message as any;
  console.error('Capture error:', { error, category });

  if (sender.tab?.id) {
    sessionManager.failCaptureSession(sender.tab.id, error);
  }
  
  await showErrorNotification(error);
  
  return { success: true };
}

/**
 * Handle cancel capture request
 */
async function handleCancelCapture(sessionId?: string): Promise<MessageResponse> {
  if (!sessionId) {
    return {
      success: false,
      error: 'No session ID provided'
    };
  }
  
  try {
    sessionManager.cancelCaptureSession(sessionId);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to cancel capture'
    };
  }
}

/**
 * Handle get settings request
 */
async function handleGetSettings(): Promise<MessageResponse> {
  try {
    const settings = await getSettings();
    return {
      success: true,
      data: settings
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get settings'
    };
  }
}

/**
 * Handle update settings request
 */
async function handleUpdateSettings(message: Message): Promise<MessageResponse> {
  if (message.type !== MessageType.UPDATE_SETTINGS) {
    return { success: false, error: 'Invalid message type' };
  }
  
  try {
    const { settings } = message as any;
    const updatedSettings = await updateSettings(settings);
    return {
      success: true,
      data: updatedSettings
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update settings'
    };
  }
}

/**
 * Command handler for keyboard shortcuts
 */
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'capture-page') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab.id) {
      await handleStartCapture(tab.id);
    }
  }
});


/**
 * Ensure content script is injected and responding
 */
async function ensureContentScript(tabId: number): Promise<boolean> {
  try {
    // Ping content script
    await chrome.tabs.sendMessage(tabId, { type: 'PING' });
    return true;
  } catch (error) {
    console.log('Content script not responding, attempting to inject...', error);
    
    try {
      // Inject content script
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['content.js']
      });
      
      // Wait a moment for script to initialize
      await new Promise(resolve => setTimeout(resolve, 100));
      return true;
    } catch (injectError) {
      console.error('Failed to inject content script:', injectError);
      return false;
    }
  }
}

async function captureTabLayoutWithFallback(tabId: number) {
  const ready = await ensureContentScript(tabId);
  if (!ready) {
    throw new Error('Could not communicate with the page. Please refresh and try again.');
  }

  const response = await chrome.tabs.sendMessage(tabId, {
    type: MessageType.EXECUTE_FALLBACK_CAPTURE
  });

  if (!response?.success || !response.data?.figmaHtml) {
    throw new Error(response?.error || 'Fallback capture failed');
  }

  return response.data.figmaHtml;
}

async function setCaptureIndicator(tabId: number, visible: boolean): Promise<void> {
  try {
    const ready = await ensureContentScript(tabId);
    if (!ready) return;

    await chrome.tabs.sendMessage(tabId, {
      type: visible ? MessageType.SHOW_CAPTURE_INDICATOR : MessageType.HIDE_CAPTURE_INDICATOR
    });
  } catch (error) {
    console.warn('Failed to update capture indicator:', error);
  }
}
