import { openai } from '@ai-sdk/openai';
import { google } from '@ai-sdk/google';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';

// Initialize OpenRouter provider
const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

/**
 * Dynamic Model Selector
 * @param modelIdentifier - Format: "platform:modelName" (e.g., "openai:gpt-4o", "openrouter:anthropic/claude-3.5-sonnet")
 * @returns The appropriate model instance
 */
export function getModel(modelIdentifier: string) {
  const [platform, modelName] = modelIdentifier.split(":");

  switch (platform) {
    case "openai":
      return openai(modelName);
    case "google":
      return google(modelName);
    case "openrouter":
      return openrouter(modelName);
    default:
      console.warn(
        `Unsupported model: ${modelIdentifier}. Defaulting to GPT-4o.`
      );
      return openai("gpt-4o");
  }
}

/**
 * Get configured model for Planner Agent
 */
export function getPlannerModel(modelIdentifier: string) {
  return {
    model: getModel(modelIdentifier),
    config: {
      temperature: 0.3,
      maxTokens: 2000
    }
  };
}

/**
 * Get configured model for UI/UX Agent
 */
export function getUIUXModel(modelIdentifier: string) {
  return {
    model: getModel(modelIdentifier),
    config: {
      temperature: 0.4,
      maxTokens: 1500
    }
  };
}

/**
 * Get configured model for Backend Agent
 */
export function getBackendModel(modelIdentifier: string) {
  return {
    model: getModel(modelIdentifier),
    config: {
      temperature: 0.1, // Low temperature for precise code generation
      maxTokens: 6000   // Higher token limit for complete file generation
    }
  };
}

/**
 * Get configured model for Frontend Agent
 */
export function getFrontendModel(modelIdentifier: string) {
  return {
    model: getModel(modelIdentifier),
    config: {
      temperature: 0.3,
      maxTokens: 3000
    }
  };
}

/**
 * Get configured model for Integration Agent
 */
export function getIntegrationModel(modelIdentifier: string) {
  return {
    model: getModel(modelIdentifier),
    config: {
      temperature: 0.2,
      maxTokens: 2000
    }
  };
}

// Export supported models for reference
export const supportedModels = [
  "openai:gpt-4o",
  "openai:gpt-4o-mini", 
  "google:gemini-2.5-flash",
  "openrouter:deepseek/deepseek-chat-v3.1",
];

// Simple validation function
export function isModelSupported(modelIdentifier: string): boolean {
  return supportedModels.includes(modelIdentifier);
}

// Simple list function
export function getSupportedModelList(): string[] {
  return supportedModels;
}

// Simple recommendations
export const MODEL_RECOMMENDATIONS = {
  planning: ['openai:gpt-4o', 'google:gemini-1.5-pro', 'openrouter:anthropic/claude-3.5-sonnet'],
  design: ['openai:gpt-4o', 'google:gemini-2.0-flash-exp', 'openrouter:anthropic/claude-3.5-sonnet'],
  coding: ['openai:gpt-4o', 'google:gemini-1.5-pro', 'openrouter:anthropic/claude-3.5-sonnet'],
  simple: ['openai:gpt-4o-mini', 'google:gemini-1.5-flash', 'openrouter:openai/gpt-4o-mini'],
  economical: ['openai:gpt-4o-mini', 'google:gemini-1.5-flash', 'openrouter:anthropic/claude-3.5-haiku'],
  powerful: ['openrouter:meta-llama/llama-3.1-405b-instruct', 'openrouter:anthropic/claude-3.5-sonnet', 'openai:gpt-4o'],
} as const;