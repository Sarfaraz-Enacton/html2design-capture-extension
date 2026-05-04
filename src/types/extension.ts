/**
 * Extension-specific types
 * Settings, messages, errors, and capture results
 */

import { ErrorCategory, CaptureState } from './enums';
import { FigmaClipboardData } from './figma';

/**
 * Extension settings
 */
export interface ExtensionSettings {
  maxCaptureDepth: number;
  enableImageCapture: boolean;
  minElementSize: number;
  imageSizeLimit: number;
}

/**
 * Default settings
 */
export const DEFAULT_SETTINGS: ExtensionSettings = {
  maxCaptureDepth: 50,
  enableImageCapture: true,
  minElementSize: 1,
  imageSizeLimit: 4096
};

/**
 * Capture result
 */
export interface CaptureResult {
  success: boolean;
  sessionId: string;
  error?: string;
  nodeCount?: number;
  clipboardData?: FigmaClipboardData;
}

/**
 * Capture status
 */
export interface CaptureStatus {
  state: CaptureState;
  progress?: number;
  message?: string;
}

/**
 * Message types for extension communication
 */
export enum MessageType {
  START_CAPTURE = 'START_CAPTURE',
  CAPTURE_COMPLETE = 'CAPTURE_COMPLETE',
  CAPTURE_ERROR = 'CAPTURE_ERROR',
  CAPTURE_PROGRESS = 'CAPTURE_PROGRESS',
  CANCEL_CAPTURE = 'CANCEL_CAPTURE',
  GET_SETTINGS = 'GET_SETTINGS',
  UPDATE_SETTINGS = 'UPDATE_SETTINGS',
  SETTINGS_UPDATED = 'SETTINGS_UPDATED',
  WRITE_CLIPBOARD = 'WRITE_CLIPBOARD',
  EXECUTE_FALLBACK_CAPTURE = 'EXECUTE_FALLBACK_CAPTURE',
  SHOW_CAPTURE_INDICATOR = 'SHOW_CAPTURE_INDICATOR',
  HIDE_CAPTURE_INDICATOR = 'HIDE_CAPTURE_INDICATOR'
}

/**
 * Base message structure
 */
export interface BaseMessage {
  type: MessageType;
  sessionId?: string;
}

/**
 * Start capture message
 */
export interface StartCaptureMessage extends BaseMessage {
  type: MessageType.START_CAPTURE;
  tabId: number;
}

/**
 * Capture complete message
 */
export interface CaptureCompleteMessage extends BaseMessage {
  type: MessageType.CAPTURE_COMPLETE;
  figmaHtml: string;
}

/**
 * Capture error message
 */
export interface CaptureErrorMessage extends BaseMessage {
  type: MessageType.CAPTURE_ERROR;
  error: string;
  category: ErrorCategory;
}

/**
 * Capture progress message
 */
export interface CaptureProgressMessage extends BaseMessage {
  type: MessageType.CAPTURE_PROGRESS;
  progress: number;
  message: string;
}

/**
 * Cancel capture message
 */
export interface CancelCaptureMessage extends BaseMessage {
  type: MessageType.CANCEL_CAPTURE;
}

/**
 * Get settings message
 */
export interface GetSettingsMessage extends BaseMessage {
  type: MessageType.GET_SETTINGS;
}

/**
 * Update settings message
 */
export interface UpdateSettingsMessage extends BaseMessage {
  type: MessageType.UPDATE_SETTINGS;
  settings: Partial<ExtensionSettings>;
}

/**
 * Settings updated message
 */
export interface SettingsUpdatedMessage extends BaseMessage {
  type: MessageType.SETTINGS_UPDATED;
  settings: ExtensionSettings;
}

/**
 * Write clipboard message
 */
export interface WriteClipboardMessage extends BaseMessage {
  type: MessageType.WRITE_CLIPBOARD;
  figmaData: FigmaClipboardData;
}

export interface ExecuteFallbackCaptureMessage extends BaseMessage {
  type: MessageType.EXECUTE_FALLBACK_CAPTURE;
}

export interface ShowCaptureIndicatorMessage extends BaseMessage {
  type: MessageType.SHOW_CAPTURE_INDICATOR;
}

export interface HideCaptureIndicatorMessage extends BaseMessage {
  type: MessageType.HIDE_CAPTURE_INDICATOR;
}

/**
 * Union type for all messages
 */
export type Message =
  | StartCaptureMessage
  | CaptureCompleteMessage
  | CaptureErrorMessage
  | CaptureProgressMessage
  | CancelCaptureMessage
  | GetSettingsMessage
  | UpdateSettingsMessage
  | SettingsUpdatedMessage
  | WriteClipboardMessage
  | ExecuteFallbackCaptureMessage
  | ShowCaptureIndicatorMessage
  | HideCaptureIndicatorMessage;

/**
 * Message response
 */
export interface MessageResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Extension error
 */
export interface ExtensionError extends Error {
  category: ErrorCategory;
  code: string;
  context: Record<string, unknown>;
  recoverable: boolean;
}

/**
 * Capture session
 */
export interface CaptureSession {
  id: string;
  tabId: number;
  startTime: number;
  status: CaptureStatus;
  cancelled: boolean;
}

/**
 * Chrome message sender
 */
export interface MessageSender {
  tab?: chrome.tabs.Tab;
  frameId?: number;
  id?: string;
  url?: string;
}
