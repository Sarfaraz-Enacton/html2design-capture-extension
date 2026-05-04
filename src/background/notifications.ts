/**
 * User Notifications
 * Handles displaying notifications to the user
 */

/**
 * Show success notification
 */
export async function showSuccessNotification(message: string): Promise<void> {
  try {
    await chrome.notifications.create({
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/icon48.png'),
      title: 'Web to Figma',
      message: message,
      priority: 1
    });
  } catch (error) {
    console.error('Failed to show success notification:', error);
    // Fallback: log to console if notifications fail
    console.log('SUCCESS:', message);
  }
}

/**
 * Show error notification
 */
export async function showErrorNotification(message: string): Promise<void> {
  try {
    await chrome.notifications.create({
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/icon48.png'),
      title: 'Web to Figma - Error',
      message: message,
      priority: 2
    });
  } catch (error) {
    console.error('Failed to show error notification:', error);
    // Fallback: log to console if notifications fail
    console.error('ERROR:', message);
  }
}

/**
 * Show progress notification
 */
export async function showProgressNotification(
  message: string,
  progress: number
): Promise<string> {
  try {
    const notificationId = await chrome.notifications.create({
      type: 'progress',
      iconUrl: chrome.runtime.getURL('icons/icon48.png'),
      title: 'Web to Figma',
      message: message,
      progress: Math.round(progress),
      priority: 1
    });
    return notificationId ?? '';
  } catch (error) {
    console.error('Failed to show progress notification:', error);
    // Fallback: log to console if notifications fail
    console.log(`PROGRESS (${progress}%):`, message);
    return '';
  }
}

/**
 * Update an existing progress notification
 */
export async function updateProgressNotification(
  notificationId: string,
  message: string,
  progress: number
): Promise<void> {
  if (!notificationId) return;
  
  try {
    await chrome.notifications.update(notificationId, {
      message: message,
      progress: Math.round(progress)
    });
  } catch (error) {
    console.error('Failed to update progress notification:', error);
  }
}

/**
 * Clear a notification
 */
export async function clearNotification(notificationId: string): Promise<void> {
  if (!notificationId) return;
  
  try {
    await chrome.notifications.clear(notificationId);
  } catch (error) {
    console.error('Failed to clear notification:', error);
  }
}

/**
 * Show notification with action buttons
 */
export async function showNotificationWithActions(
  message: string,
  buttons: Array<{ title: string }>
): Promise<string> {
  try {
    const notificationId = await chrome.notifications.create({
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/icon48.png'),
      title: 'Web to Figma',
      message: message,
      buttons: buttons,
      priority: 1
    });
    return notificationId ?? '';
  } catch (error) {
    console.error('Failed to show notification with actions:', error);
    return '';
  }
}
