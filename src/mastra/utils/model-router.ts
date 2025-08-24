import { openai } from '@ai-sdk/openai';
import { google } from '@ai-sdk/google';

/**
 * Dynamic Model Selector
 * @param modelIdentifier - Format: "platform:modelName" (e.g., "openai:gpt-4o")
 * @returns The appropriate model instance
 */
export function getModel(modelIdentifier: string) {
  const [platform, modelName] = modelIdentifier.split(":");

  switch (platform) {
    case "openai":
      return openai(modelName);
    case "google":
      return google(modelName);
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
  "openai:gpt-3.5-turbo",
  "google:gemini-2.0-flash-exp",
  "google:gemini-1.5-flash",
  "google:gemini-1.5-pro",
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
  planning: ['openai:gpt-4o', 'google:gemini-1.5-pro'],
  design: ['openai:gpt-4o', 'google:gemini-2.0-flash-exp'],
  coding: ['openai:gpt-4o', 'google:gemini-1.5-pro'],
  simple: ['openai:gpt-4o-mini', 'google:gemini-1.5-flash'],
  economical: ['openai:gpt-4o-mini', 'google:gemini-1.5-flash'],
} as const;