/**
 * Settings Management
 * Handles loading and saving extension settings to browser storage
 */

import { ExtensionSettings, DEFAULT_SETTINGS } from '../types';

const SETTINGS_KEY = 'extensionSettings';

/**
 * Get current settings from storage
 * Returns default settings if none are saved
 */
export async function getSettings(): Promise<ExtensionSettings> {
  try {
    const result = await chrome.storage.local.get(SETTINGS_KEY);
    
    if (result[SETTINGS_KEY]) {
      // Merge with defaults to ensure all properties exist
      return {
        ...DEFAULT_SETTINGS,
        ...result[SETTINGS_KEY]
      };
    }
    
    // No settings saved, initialize with defaults
    await chrome.storage.local.set({ [SETTINGS_KEY]: DEFAULT_SETTINGS });
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error('Failed to load settings:', error);
    return DEFAULT_SETTINGS;
  }
}

/**
 * Update settings in storage
 * Merges partial settings with existing settings
 */
export async function updateSettings(
  partialSettings: Partial<ExtensionSettings>
): Promise<ExtensionSettings> {
  try {
    // Get current settings
    const currentSettings = await getSettings();
    
    // Merge with new settings
    const updatedSettings: ExtensionSettings = {
      ...currentSettings,
      ...partialSettings
    };
    
    // Validate settings
    validateSettings(updatedSettings);
    
    // Save to storage
    await chrome.storage.local.set({ [SETTINGS_KEY]: updatedSettings });
    
    return updatedSettings;
  } catch (error) {
    console.error('Failed to update settings:', error);
    throw error;
  }
}

/**
 * Reset settings to defaults
 */
export async function resetSettings(): Promise<ExtensionSettings> {
  try {
    await chrome.storage.local.set({ [SETTINGS_KEY]: DEFAULT_SETTINGS });
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error('Failed to reset settings:', error);
    throw error;
  }
}

/**
 * Validate settings values
 */
function validateSettings(settings: ExtensionSettings): void {
  // Validate maxCaptureDepth
  if (settings.maxCaptureDepth < 1 || settings.maxCaptureDepth > 100) {
    throw new Error('maxCaptureDepth must be between 1 and 100');
  }
  
  // Validate minElementSize
  if (settings.minElementSize < 0 || settings.minElementSize > 1000) {
    throw new Error('minElementSize must be between 0 and 1000');
  }
  
  // Validate imageSizeLimit
  if (settings.imageSizeLimit < 256 || settings.imageSizeLimit > 8192) {
    throw new Error('imageSizeLimit must be between 256 and 8192');
  }
  
  // Validate enableImageCapture is boolean
  if (typeof settings.enableImageCapture !== 'boolean') {
    throw new Error('enableImageCapture must be a boolean');
  }
}

/**
 * Listen for settings changes
 */
export function onSettingsChanged(
  callback: (settings: ExtensionSettings) => void
): void {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes[SETTINGS_KEY]) {
      const newSettings = changes[SETTINGS_KEY].newValue as ExtensionSettings;
      callback(newSettings);
    }
  });
}
