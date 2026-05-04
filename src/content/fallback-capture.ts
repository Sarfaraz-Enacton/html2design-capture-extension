/**
 * Fallback Capture
 * Captures page using the robust Figma HTML2Design engine
 */

import { captureDOM, generateFigmaHtmlBlob } from '../capture/figma-html2design';

/**
 * Capture page using the robust Figma HTML2Design engine
 */
export async function captureWithFallback(): Promise<string> {
  console.log('Starting capture using Figma HTML2Design engine');
  
  try {
    // captureDOM corresponds to 'he("body")' in the original script
    // It captures the DOM and returns a serialized JSON string payload
    const jsonPayload = await captureDOM('body');
    
    // generateFigmaHtmlBlob corresponds to 'at(jsonPayload)'
    // It takes the JSON payload, converts to base64, and wraps it in the Figma HTML format
    const blob: any = await generateFigmaHtmlBlob(jsonPayload);
    
    // Convert Blob to string so we can send it over Chrome messaging
    const htmlString = await blob.text();
    
    console.log('Capture complete, generated Figma clipboard HTML format');
    return htmlString;
  } catch (error) {
    console.error('Capture failed:', error);
    throw error;
  }
}
