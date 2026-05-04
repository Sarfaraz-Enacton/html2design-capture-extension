/**
 * Node types from DOM specification
 */
export enum NodeType {
  ELEMENT = 1,
  TEXT = 3,
  DOCUMENT = 9
}

/**
 * Error categories for extension error handling
 */
export enum ErrorCategory {
  CAPTURE = 'capture',
  TRANSFORMATION = 'transformation',
  CLIPBOARD = 'clipboard',
  CONFIGURATION = 'configuration'
}

/**
 * Figma node types
 */
export enum FigmaNodeType {
  FRAME = 'FRAME',
  TEXT = 'TEXT',
  RECTANGLE = 'RECTANGLE',
  GROUP = 'GROUP'
}

/**
 * Capture session states
 */
export enum CaptureState {
  IDLE = 'idle',
  CAPTURING = 'capturing',
  PROCESSING = 'processing',
  COMPLETE = 'complete',
  ERROR = 'error'
}
