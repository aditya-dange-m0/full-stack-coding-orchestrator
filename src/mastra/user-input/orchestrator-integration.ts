/**
 * Orchestrator Integration for User Input
 * Provides enhanced orchestrator with user input capabilities
 */

import { Agent } from '@mastra/core/agent';
import { z } from 'zod';
import { ExtendedUserInputProvider } from './types';
import { richCliProvider } from './cli-provider';
import { createUserInputTools, createContextualUserInputAgent } from './user-input-agent';

/**
 * Create an enhanced orchestrator with user input capabilities
 */
export function createOrchestratorWithUserInput(
  baseTools: any[] = [],
  userInputProvider: ExtendedUserInputProvider = richCliProvider,
  sessionContext?: {
    sessionId: string;
    threadId: string;
  }
) {
  // Create user input tools
  const userInputTools = createUserInputTools(userInputProvider);
  
  // Create contextual user input if session context provided
  const contextualUserInput = sessionContext 
    ? createContextualUserInputAgent(userInputProvider, sessionContext)
    : null;

  // Combine all tools
  const allTools = [
    ...baseTools,
    userInputTools.userInput,
    userInputTools.enhancedUserInput,
    userInputTools.userConfirmation,
    userInputTools.userChoice,
    ...(contextualUserInput ? [contextualUserInput] : [])
  ];

  return {
    tools: allTools,
    userInputTools,
    contextualUserInput,
    
    // Helper to create agent with user input tools
    createAgent: (config: {
      name: string;
      description: string;
      instructions: string;
      model: any;
      additionalTools?: any[];
    }) => {
      return new Agent({
        name: config.name,
        description: config.description,
        instructions: config.instructions,
        model: config.model,
        tools: {
          ...Object.fromEntries(allTools.map(tool => [tool.id, tool])),
          ...Object.fromEntries((config.additionalTools || []).map(tool => [tool.id, tool]))
        }
      });
    },

    // Helper to get user input tools by category
    getUserInputTools: () => ({
      basic: userInputTools.userInput,
      enhanced: userInputTools.enhancedUserInput,
      confirmation: userInputTools.userConfirmation,
      choice: userInputTools.userChoice,
      contextual: contextualUserInput
    })
  };
}

/**
 * Enhanced orchestrator workflow with user input integration
 */
export async function executeInteractiveOrchestratorWorkflow(
  userPrompt: string,
  options: {
    projectType?: 'web-app' | 'api' | 'full-stack';
    modelIdentifier?: string;
    outputDirectory?: string;
    userInputProvider?: ExtendedUserInputProvider;
    enableUserValidation?: boolean;
    sessionId?: string;
    threadId?: string;
  } = {}
) {
  const {
    projectType = 'full-stack',
    modelIdentifier = 'openai:gpt-4o',
    outputDirectory = './generated-code',
    userInputProvider = richCliProvider,
    enableUserValidation = true,
    sessionId = `session-${Date.now()}`,
    threadId = `thread-${Date.now()}`
  } = options;

  console.log('\n🚀 STARTING INTERACTIVE ORCHESTRATOR WORKFLOW');
  console.log('================================================');
  console.log('🔗 Session ID:', sessionId);
  console.log('🧵 Thread ID:', threadId);
  console.log('📝 User Prompt:', userPrompt);
  console.log('📋 Project Type:', projectType);
  console.log('🤖 Model:', modelIdentifier);
  console.log('📁 Output Directory:', outputDirectory);
  console.log('👤 User Validation:', enableUserValidation ? 'ENABLED' : 'DISABLED');
  console.log('================================================\n');

  try {
    // Create orchestrator with user input capabilities
    const orchestrator = createOrchestratorWithUserInput(
      [], // Base tools (add existing orchestrator tools here)
      userInputProvider,
      { sessionId, threadId }
    );

    // Step 1: Initial user confirmation
    if (enableUserValidation) {
      const confirmation = await userInputProvider(
        `Are you ready to start generating a ${projectType} project based on: "${userPrompt}"?`,
        { type: 'confirm', defaultValue: 'yes' }
      );
      
      if (confirmation.toLowerCase() !== 'yes' && confirmation.toLowerCase() !== 'y') {
        console.log('❌ User cancelled the workflow');
        return { success: false, reason: 'User cancelled' };
      }
    }

    // Step 2: Planning phase with user validation
    console.log('\n📋 PHASE 1: PROJECT PLANNING');
    console.log('============================');
    
    // Here you would integrate with your existing planner agent
    // For demonstration, showing how user input would be integrated
    
    if (enableUserValidation) {
      const planningChoice = await userInputProvider(
        'How detailed should the initial plan be?',
        {
          type: 'choice',
          choices: ['Basic outline', 'Detailed specification', 'Comprehensive plan'],
          defaultValue: 'Detailed specification'
        }
      );
      
      console.log('📝 User selected planning level:', planningChoice);
    }

    // Step 3: Implementation phase with user checkpoints
    console.log('\n🛠️ PHASE 2: CODE GENERATION');
    console.log('============================');
    
    if (enableUserValidation) {
      const proceedToImplementation = await userInputProvider(
        'Proceed with code generation?',
        { type: 'confirm', defaultValue: 'yes' }
      );
      
      if (proceedToImplementation.toLowerCase() !== 'yes' && proceedToImplementation.toLowerCase() !== 'y') {
        console.log('⏸️ User paused at implementation phase');
        return { success: false, reason: 'User paused at implementation' };
      }
    }

    // Here you would integrate your existing code generation workflow
    // with periodic user validation checkpoints

    console.log('\n✅ INTERACTIVE WORKFLOW COMPLETED');
    console.log('==================================');
    
    return {
      success: true,
      sessionId,
      threadId,
      outputDirectory,
      userValidations: enableUserValidation,
      // Add other workflow results here
    };

  } catch (error) {
    console.error('❌ Interactive workflow failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      sessionId,
      threadId
    };
  }
}

/**
 * Utility function to integrate user input tools into existing orchestrator
 */
export function enhanceOrchestratorWithUserInput(
  existingTools: any[],
  userInputProvider: ExtendedUserInputProvider = richCliProvider
) {
  const userInputTools = createUserInputTools(userInputProvider);
  
  return {
    ...userInputTools,
    allTools: [
      ...existingTools,
      userInputTools.userInput,
      userInputTools.enhancedUserInput,
      userInputTools.userConfirmation,
      userInputTools.userChoice
    ]
  };
}
