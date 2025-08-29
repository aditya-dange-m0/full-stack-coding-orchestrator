/**
 * User Input Provider Types
 * Defines the interface for pluggable user input providers
 */

/**
 * Base user input provider function type
 * @param prompt - The prompt/question to show to the user
 * @returns Promise resolving to the user's response
 */
export type UserInputProvider = (prompt: string) => Promise<string>;

/**
 * Extended user input provider with confirmation capabilities
 * @param prompt - The prompt/question to show to the user
 * @param options - Additional options for the input request
 * @returns Promise resolving to the user's response
 */
export type ExtendedUserInputProvider = (
  prompt: string, 
  options?: {
    type?: 'text' | 'confirm' | 'choice';
    choices?: string[];
    defaultValue?: string;
    timeout?: number;
  }
) => Promise<string>;

/**
 * User input context for orchestrator sessions
 */
export interface UserInputContext {
  sessionId: string;
  threadId: string;
  currentStep: string;
  totalSteps?: number;
  metadata?: Record<string, any>;
}

/**
 * User input request structure
 */
export interface UserInputRequest {
  id: string;
  prompt: string;
  context: UserInputContext;
  type: 'text' | 'confirm' | 'choice';
  choices?: string[];
  defaultValue?: string;
  required?: boolean;
  timeout?: number;
  timestamp: number;
}

/**
 * User input response structure
 */
export interface UserInputResponse {
  id: string;
  response: string;
  timestamp: number;
  provider: string;
  context: UserInputContext;
}
