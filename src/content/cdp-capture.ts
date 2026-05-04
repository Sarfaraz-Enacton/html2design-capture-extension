/**
 * CDP-based Capture
 * Captures page using Chrome DevTools Protocol
 */

import { LayoutTree, ExtensionSettings, DEFAULT_SETTINGS } from '../types';
import { attachDebugger, detachDebugger, captureSnapshot, getDefaultSnapshotOptions } from './cdp';
import { CaptureEngine } from '../capture/capture-engine';

/**
 * Capture page using CDP
 */
export async function captureWithCDP(): Promise<LayoutTree> {
  // Get current tab ID
  const tabId = await getCurrentTabId();
  
  try {
    // Attach debugger
    await attachDebugger(tabId);
    
    // Capture snapshot
    const snapshot = await captureSnapshot(tabId, getDefaultSnapshotOptions());
    
    // Process snapshot into layout tree using Capture Engine
    const settings = await getSettings();
    const engine = new CaptureEngine(settings);
    const layoutTree = engine.processSnapshot(snapshot);
    
    return layoutTree;
  } finally {
    // Always detach debugger
    await detachDebugger(tabId);
  }
}

/**
 * Get current tab ID
 * Note: This is a workaround since content scripts don't have direct access to tab ID
 * We'll need to get it from the background script or use a different approach
 */
async function getCurrentTabId(): Promise<number> {
  // Request tab ID from background script
  const response = await chrome.runtime.sendMessage({
    type: 'GET_CURRENT_TAB_ID'
  });
  
  if (response && response.tabId) {
    return response.tabId;
  }
  
  throw new Error('Failed to get current tab ID');
}

/**
 * Get extension settings
 */
async function getSettings(): Promise<ExtensionSettings> {
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'GET_SETTINGS'
    });
    
    if (response && response.data) {
      return response.data;
    }
  } catch (error) {
    console.warn('Failed to get settings, using defaults:', error);
  }
  
  return DEFAULT_SETTINGS;
}
