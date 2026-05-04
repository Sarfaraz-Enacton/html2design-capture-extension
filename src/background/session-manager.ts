/**
 * Capture Session Manager
 * Manages capture sessions and prevents concurrent captures
 */

import {
  CaptureSession,
  CaptureResult,
  MessageType,
  ExtensionError,
  ErrorCategory
} from '../types';
import { CaptureState } from '../types/enums';

export class CaptureSessionManager {
  private activeSessions: Map<number, CaptureSession> = new Map();
  
  /**
   * Create a new capture session
   */
  createCaptureSession(tabId: number): CaptureSession {
    // Check if capture already in progress for this tab
    if (this.activeSessions.has(tabId)) {
      const existingSession = this.activeSessions.get(tabId)!;
      throw this.createError(
        'CAPTURE_IN_PROGRESS',
        'A capture is already in progress for this tab.',
        { tabId, existingSessionId: existingSession.id },
        false
      );
    }
    
    // Create new session
    const sessionId = this.generateSessionId();
    const session: CaptureSession = {
      id: sessionId,
      tabId,
      startTime: Date.now(),
      status: {
        state: CaptureState.CAPTURING,
        progress: 0,
        message: 'Starting capture...'
      },
      cancelled: false
    };
    
    this.activeSessions.set(tabId, session);

    return session;
  }
  
  /**
   * Cancel an active capture session
   */
  cancelCaptureSession(sessionId: string): void {
    // Find session by ID
    const entry = Array.from(this.activeSessions.entries()).find(
      ([_, session]) => session.id === sessionId
    );
    
    if (!entry) {
      throw this.createError(
        'SESSION_NOT_FOUND',
        'Capture session not found.',
        { sessionId },
        false
      );
    }
    
    const [tabId, session] = entry;
    
    // Mark as cancelled
    session.cancelled = true;
    session.status = {
      state: CaptureState.ERROR,
      message: 'Capture cancelled by user'
    };
    
    // Send cancel message to content script
    chrome.tabs.sendMessage(tabId, {
      type: MessageType.CANCEL_CAPTURE,
      sessionId
    }).catch((error) => {
      console.warn('Failed to send cancel message to content script:', error);
    });
    
    // Clean up session
    this.activeSessions.delete(tabId);
  }
  
  /**
   * Complete a capture session
   */
  completeCaptureSession(tabId: number, nodeCount: number): CaptureResult {
    const session = this.activeSessions.get(tabId);
    if (!session) {
      throw this.createError(
        'SESSION_NOT_FOUND',
        'Capture session not found.',
        { tabId },
        false
      );
    }

    session.status = {
      state: CaptureState.COMPLETE,
      progress: 100,
      message: 'Capture complete'
    };

    this.activeSessions.delete(tabId);

    return {
      success: true,
      sessionId: session.id,
      nodeCount
    };
  }
  
  /**
   * Mark a capture session as failed
   */
  failCaptureSession(tabId: number, error: string): void {
    const session = this.activeSessions.get(tabId);
    if (session) {
      session.status = {
        state: CaptureState.ERROR,
        message: error
      };
      
      this.activeSessions.delete(tabId);
    }
  }
  
  /**
   * Update capture progress
   */
  updateProgress(tabId: number, progress: number, message: string): void {
    const session = this.activeSessions.get(tabId);
    if (session && !session.cancelled) {
      session.status = {
        state: CaptureState.PROCESSING,
        progress,
        message
      };
    }
  }
  
  /**
   * Check if a session is cancelled
   */
  isCancelled(sessionId: string): boolean {
    const entry = Array.from(this.activeSessions.values()).find(
      (session) => session.id === sessionId
    );
    return entry?.cancelled ?? false;
  }
  
  /**
   * Get active session for a tab
   */
  getSession(tabId: number): CaptureSession | undefined {
    return this.activeSessions.get(tabId);
  }

  getSessionById(sessionId: string): CaptureSession | undefined {
    return Array.from(this.activeSessions.values()).find((session) => session.id === sessionId);
  }
  
  /**
   * Generate a unique session ID
   */
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  /**
   * Create an extension error
   */
  private createError(
    code: string,
    message: string,
    context: Record<string, unknown>,
    recoverable: boolean
  ): ExtensionError {
    const error = new Error(message) as ExtensionError;
    error.category = ErrorCategory.CONFIGURATION;
    error.code = code;
    error.context = context;
    error.recoverable = recoverable;
    return error;
  }
}
