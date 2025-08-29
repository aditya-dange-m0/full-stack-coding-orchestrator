/**
 * User Input Agent
 * Pluggable agent/tool for requesting user input during orchestrator sessions
 */

import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { UserInputProvider, ExtendedUserInputProvider, UserInputRequest, UserInputResponse } from "./types";

/**
 * Create a basic user input tool with simple text input
 */
export function createUserInputAgent(provider: UserInputProvider) {
  return createTool({
    id: "user-input",
    description: "Requests input from user via pluggable provider. Use this when you need user validation, confirmation, or additional information to proceed.",
    inputSchema: z.object({ 
      prompt: z.string().describe("The question or prompt to show to the user")
    }),
    outputSchema: z.object({ 
      response: z.string().describe("The user's response to the prompt")
    }),
    execute: async ({ context }) => {
      const { prompt } = context;
      
      console.log('\n🔔 USER INPUT REQUESTED');
      console.log('📝 Prompt:', prompt);
      
      const response = await provider(prompt);
      
      console.log('✅ User responded:', response);
      return { response };
    },
  });
}

/**
 * Create an enhanced user input tool with multiple input types
 */
export function createEnhancedUserInputAgent(provider: ExtendedUserInputProvider) {
  return createTool({
    id: "enhanced-user-input",
    description: "Requests input from user with support for different input types (text, confirmation, choices). Use this when you need specific types of user interaction.",
    inputSchema: z.object({
      prompt: z.string().describe("The question or prompt to show to the user"),
      type: z.enum(['text', 'confirm', 'choice']).optional().describe("Type of input required"),
      choices: z.array(z.string()).optional().describe("Available choices for 'choice' type"),
      defaultValue: z.string().optional().describe("Default value if user provides no input"),
      timeout: z.number().optional().describe("Timeout in milliseconds (0 = no timeout)")
    }),
    outputSchema: z.object({
      response: z.string().describe("The user's response to the prompt"),
      type: z.string().describe("The type of input that was used")
    }),
    execute: async ({ context }) => {
      const { prompt, type = 'text', choices, defaultValue, timeout } = context;
      
      console.log('\n🔔 ENHANCED USER INPUT REQUESTED');
      console.log('📝 Prompt:', prompt);
      console.log('🎯 Type:', type);
      if (choices) console.log('📋 Choices:', choices.join(', '));
      if (defaultValue) console.log('🎯 Default:', defaultValue);
      
      const response = await provider(prompt, {
        type,
        choices,
        defaultValue,
        timeout
      });
      
      console.log('✅ User responded:', response);
      return { response, type };
    },
  });
}

/**
 * Create a contextual user input tool that maintains session context
 */
export function createContextualUserInputAgent(
  provider: ExtendedUserInputProvider,
  sessionContext: {
    sessionId: string;
    threadId: string;
  }
) {
  return createTool({
    id: "contextual-user-input",
    description: "Requests input from user with full session context. Use this for complex orchestrator flows where context matters.",
    inputSchema: z.object({
      prompt: z.string().describe("The question or prompt to show to the user"),
      currentStep: z.string().describe("Current step/phase in the orchestrator"),
      totalSteps: z.number().optional().describe("Total number of steps in the process"),
      type: z.enum(['text', 'confirm', 'choice']).optional().describe("Type of input required"),
      choices: z.array(z.string()).optional().describe("Available choices for 'choice' type"),
      defaultValue: z.string().optional().describe("Default value if user provides no input"),
      metadata: z.record(z.any()).optional().describe("Additional context metadata")
    }),
    outputSchema: z.object({
      response: z.string().describe("The user's response to the prompt"),
      requestId: z.string().describe("Unique ID for this input request"),
      timestamp: z.number().describe("Timestamp when response was received")
    }),
    execute: async ({ context }) => {
      const {
        prompt,
        currentStep,
        totalSteps,
        type = 'text',
        choices,
        defaultValue,
        metadata
      } = context;

      const requestId = `${sessionContext.sessionId}-${Date.now()}`;
      const timestamp = Date.now();

      // Enhanced context display
      console.log('\n' + '='.repeat(80));
      console.log('🎯 CONTEXTUAL USER INPUT REQUEST');
      console.log('='.repeat(80));
      console.log('🔗 Session ID:', sessionContext.sessionId);
      console.log('🧵 Thread ID:', sessionContext.threadId);
      console.log('📍 Current Step:', currentStep);
      if (totalSteps) console.log('📊 Progress:', `Step ${currentStep} of ${totalSteps}`);
      console.log('🆔 Request ID:', requestId);
      console.log('-'.repeat(80));
      console.log('📝 Prompt:', prompt);
      console.log('🎯 Type:', type);
      if (choices) console.log('📋 Choices:', choices.join(', '));
      if (defaultValue) console.log('🎯 Default:', defaultValue);
      if (metadata) console.log('📊 Metadata:', JSON.stringify(metadata, null, 2));
      console.log('='.repeat(80));

      const response = await provider(prompt, {
        type,
        choices,
        defaultValue
      });

      console.log('\n✅ User Input Received');
      console.log('🆔 Request ID:', requestId);
      console.log('💬 Response:', response);
      console.log('⏰ Timestamp:', new Date(timestamp).toISOString());
      console.log('='.repeat(80) + '\n');

      return { 
        response, 
        requestId, 
        timestamp 
      };
    },
  });
}

/**
 * Create user input tools for orchestrator integration
 */
export function createUserInputTools(provider: ExtendedUserInputProvider) {
  return {
    // Basic user input
    userInput: createUserInputAgent(provider),
    
    // Enhanced user input with types
    enhancedUserInput: createEnhancedUserInputAgent(provider),
    
    // Quick confirmation tool
    userConfirmation: createTool({
      id: "user-confirmation",
      description: "Ask user for yes/no confirmation. Use this when you need user approval to proceed.",
      inputSchema: z.object({
        message: z.string().describe("The confirmation message to show to the user"),
        defaultValue: z.enum(['yes', 'no']).optional().describe("Default choice if user provides no input")
      }),
      outputSchema: z.object({
        confirmed: z.boolean().describe("Whether user confirmed (true) or denied (false)"),
        response: z.string().describe("The actual response text from user")
      }),
      execute: async ({ context }) => {
        const { message, defaultValue } = context;
        
        console.log('\n❓ USER CONFIRMATION REQUESTED');
        console.log('📝 Message:', message);
        
        const response = await provider(message, {
          type: 'confirm',
          defaultValue
        });
        
        const confirmed = response.toLowerCase() === 'yes' || response.toLowerCase() === 'y';
        
        console.log('✅ User confirmation:', confirmed ? 'CONFIRMED' : 'DENIED');
        return { confirmed, response };
      }
    }),

    // Choice selection tool
    userChoice: createTool({
      id: "user-choice",
      description: "Present user with multiple choices to select from. Use this when user needs to pick from predefined options.",
      inputSchema: z.object({
        prompt: z.string().describe("The question to ask the user"),
        choices: z.array(z.string()).describe("List of choices for the user to pick from"),
        defaultChoice: z.string().optional().describe("Default choice if user provides no input")
      }),
      outputSchema: z.object({
        selectedChoice: z.string().describe("The choice selected by the user"),
        choiceIndex: z.number().describe("Zero-based index of the selected choice")
      }),
      execute: async ({ context }) => {
        const { prompt, choices, defaultChoice } = context;
        
        console.log('\n🎯 USER CHOICE REQUESTED');
        console.log('📝 Prompt:', prompt);
        console.log('📋 Choices:', choices.join(', '));
        
        const response = await provider(prompt, {
          type: 'choice',
          choices,
          defaultValue: defaultChoice
        });
        
        const choiceIndex = choices.indexOf(response);
        
        console.log('✅ User selected:', response, `(index: ${choiceIndex})`);
        return { selectedChoice: response, choiceIndex };
      }
    })
  };
}
