/**
 * Image Extractor
 * Extracts image URLs from background-image CSS and img elements
 */

/**
 * Extract image URL from background-image CSS property
 */
export function extractBackgroundImageUrl(backgroundImage: string): string | undefined {
  if (!backgroundImage || backgroundImage === 'none') {
    return undefined;
  }
  
  // Match url() function
  const urlMatch = backgroundImage.match(/url\(['"]?([^'"]+)['"]?\)/);
  if (urlMatch) {
    const url = urlMatch[1];
    
    // Resolve relative URLs
    return resolveUrl(url);
  }
  
  return undefined;
}

/**
 * Extract image URL from img element
 */
export function extractImageUrl(element: Element): string | undefined {
  if (element.tagName.toLowerCase() !== 'img') {
    return undefined;
  }
  
  const img = element as HTMLImageElement;
  return img.src || img.currentSrc || undefined;
}

/**
 * Resolve relative URL to absolute URL
 */
function resolveUrl(url: string): string {
  // If already absolute, return as-is
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  
  // Resolve relative to current page
  try {
    const resolved = new URL(url, window.location.href);
    return resolved.href;
  } catch (error) {
    console.warn('Failed to resolve URL:', url, error);
    return url;
  }
}

/**
 * Limit image dimensions
 */
export function limitImageDimensions(
  width: number,
  height: number,
  maxDimension: number
): { width: number; height: number } {
  if (width <= maxDimension && height <= maxDimension) {
    return { width, height };
  }
  
  // Calculate aspect ratio
  const aspectRatio = width / height;
  
  if (width > height) {
    // Width is larger
    return {
      width: maxDimension,
      height: Math.round(maxDimension / aspectRatio)
    };
  } else {
    // Height is larger or equal
    return {
      width: Math.round(maxDimension * aspectRatio),
      height: maxDimension
    };
  }
}

/**
 * Check if URL is a data URL
 */
export function isDataUrl(url: string): boolean {
  return url.startsWith('data:');
}

/**
 * Get image dimensions from data URL
 */
export async function getImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    
    img.onload = () => {
      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight
      });
    };
    
    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };
    
    img.src = url;
  });
}
