/**
 * Options/Settings UI Logic
 * Handles settings form and persistence
 */

import { MessageType, ExtensionSettings, DEFAULT_SETTINGS } from '../types';

// DOM elements
let form: HTMLFormElement;
let maxCaptureDepthInput: HTMLInputElement;
let minElementSizeInput: HTMLInputElement;
let imageSizeLimitInput: HTMLInputElement;
let enableImageCaptureInput: HTMLInputElement;
let resetBtn: HTMLButtonElement;
let saveStatus: HTMLElement;

/**
 * Initialize options page
 */
document.addEventListener('DOMContentLoaded', async () => {
  // Get DOM elements
  form = document.getElementById('settingsForm') as HTMLFormElement;
  maxCaptureDepthInput = document.getElementById('maxCaptureDepth') as HTMLInputElement;
  minElementSizeInput = document.getElementById('minElementSize') as HTMLInputElement;
  imageSizeLimitInput = document.getElementById('imageSizeLimit') as HTMLInputElement;
  enableImageCaptureInput = document.getElementById('enableImageCapture') as HTMLInputElement;
  resetBtn = document.getElementById('resetBtn') as HTMLButtonElement;
  saveStatus = document.getElementById('saveStatus') as HTMLElement;
  
  // Add event listeners
  form.addEventListener('submit', handleSubmit);
  resetBtn.addEventListener('click', handleReset);
  
  // Load current settings
  await loadSettings();
  
  console.log('Options page initialized');
});

/**
 * Load settings from storage
 */
async function loadSettings(): Promise<void> {
  try {
    const response = await chrome.runtime.sendMessage({
      type: MessageType.GET_SETTINGS
    });
    
    if (response.success && response.data) {
      const settings = response.data as ExtensionSettings;
      populateForm(settings);
    } else {
      // Use defaults if loading fails
      populateForm(DEFAULT_SETTINGS);
    }
  } catch (error) {
    console.error('Failed to load settings:', error);
    populateForm(DEFAULT_SETTINGS);
  }
}

/**
 * Populate form with settings
 */
function populateForm(settings: ExtensionSettings): void {
  maxCaptureDepthInput.value = settings.maxCaptureDepth.toString();
  minElementSizeInput.value = settings.minElementSize.toString();
  imageSizeLimitInput.value = settings.imageSizeLimit.toString();
  enableImageCaptureInput.checked = settings.enableImageCapture;
}

/**
 * Handle form submission
 */
async function handleSubmit(e: Event): Promise<void> {
  e.preventDefault();
  
  try {
    // Get form values
    const settings: Partial<ExtensionSettings> = {
      maxCaptureDepth: parseInt(maxCaptureDepthInput.value),
      minElementSize: parseInt(minElementSizeInput.value),
      imageSizeLimit: parseInt(imageSizeLimitInput.value),
      enableImageCapture: enableImageCaptureInput.checked
    };
    
    // Validate
    if (settings.maxCaptureDepth! < 1 || settings.maxCaptureDepth! > 100) {
      alert('Maximum capture depth must be between 1 and 100');
      return;
    }
    
    if (settings.minElementSize! < 0 || settings.minElementSize! > 1000) {
      alert('Minimum element size must be between 0 and 1000');
      return;
    }
    
    if (settings.imageSizeLimit! < 256 || settings.imageSizeLimit! > 8192) {
      alert('Image size limit must be between 256 and 8192');
      return;
    }
    
    // Save settings
    const response = await chrome.runtime.sendMessage({
      type: MessageType.UPDATE_SETTINGS,
      settings
    });
    
    if (response.success) {
      showSaveStatus();
    } else {
      alert('Failed to save settings: ' + (response.error || 'Unknown error'));
    }
  } catch (error) {
    console.error('Failed to save settings:', error);
    alert('Failed to save settings');
  }
}

/**
 * Handle reset button click
 */
async function handleReset(): Promise<void> {
  if (confirm('Reset all settings to defaults?')) {
    populateForm(DEFAULT_SETTINGS);
    
    // Save defaults
    const response = await chrome.runtime.sendMessage({
      type: MessageType.UPDATE_SETTINGS,
      settings: DEFAULT_SETTINGS
    });
    
    if (response.success) {
      showSaveStatus();
    }
  }
}

/**
 * Show save status message
 */
function showSaveStatus(): void {
  saveStatus.classList.remove('hidden');
  
  setTimeout(() => {
    saveStatus.classList.add('hidden');
  }, 3000);
}
