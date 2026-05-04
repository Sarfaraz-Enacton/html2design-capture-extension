/**
 * Popup UI Logic
 * Handles user interactions in the extension popup
 */

import { MessageType, CaptureState } from '../types';

// DOM elements
let captureBtn: HTMLButtonElement;
let statusDiv: HTMLElement;
let successDiv: HTMLElement;
let errorDiv: HTMLElement;
let errorText: HTMLElement;
let settingsLink: HTMLAnchorElement;

/**
 * Initialize popup
 */
document.addEventListener('DOMContentLoaded', () => {
  // Get DOM elements
  captureBtn = document.getElementById('captureBtn') as HTMLButtonElement;
  statusDiv = document.getElementById('status') as HTMLElement;
  successDiv = document.getElementById('success') as HTMLElement;
  errorDiv = document.getElementById('error') as HTMLElement;
  errorText = errorDiv.querySelector('.error-text') as HTMLElement;
  settingsLink = document.getElementById('settingsLink') as HTMLAnchorElement;
  
  // Add event listeners
  captureBtn.addEventListener('click', handleCaptureClick);
  settingsLink.addEventListener('click', handleSettingsClick);
  
  console.log('Popup initialized');
});

/**
 * Handle capture button click
 */
async function handleCaptureClick(): Promise<void> {
  try {
    // Get active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab || !tab.id) {
      showError('No active tab found');
      return;
    }
    
    // Show capturing status
    updateStatus(CaptureState.CAPTURING);
    
    // Send capture message to background with tabId
    const response = await chrome.runtime.sendMessage({
      type: MessageType.START_CAPTURE,
      tabId: tab.id
    });
    
    if (response.success) {
      updateStatus(CaptureState.COMPLETE);
    } else {
      showError(response.error || 'Capture failed');
    }
  } catch (error) {
    console.error('Capture error:', error);
    showError(error instanceof Error ? error.message : 'An error occurred');
  }
}

/**
 * Handle settings link click
 */
function handleSettingsClick(e: Event): void {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
}

/**
 * Update status display
 */
function updateStatus(state: CaptureState): void {
  // Hide all status divs
  statusDiv.classList.add('hidden');
  successDiv.classList.add('hidden');
  errorDiv.classList.add('hidden');
  
  switch (state) {
    case CaptureState.IDLE:
      captureBtn.disabled = false;
      break;
    
    case CaptureState.CAPTURING:
    case CaptureState.PROCESSING:
      captureBtn.disabled = true;
      statusDiv.classList.remove('hidden');
      break;
    
    case CaptureState.COMPLETE:
      captureBtn.disabled = false;
      successDiv.classList.remove('hidden');
      break;
    
    case CaptureState.ERROR:
      captureBtn.disabled = false;
      errorDiv.classList.remove('hidden');
      break;
  }
}

/**
 * Show error message
 */
function showError(message: string): void {
  errorText.textContent = message;
  updateStatus(CaptureState.ERROR);
}
