import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { LibSQLStore, LibSQLVector } from '@mastra/libsql';
import { openai } from '@ai-sdk/openai';
import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { getBackendModel } from '../utils/model-router';
import { RuntimeContext } from '@mastra/core/runtime-context';
import { promises as fs } from 'fs';
import path from 'path';

// Import the agent execution functions
import {
    executePlannerAgent,
    executeUIUXAgent,
    executeBackendCodeGeneration,
    executeFrontendCodeGeneration
} from '../agents';

// Import user input system
import { richCliProvider } from '../user-input/cli-provider';
import { createUserInputTools } from '../user-input/user-input-agent';

// Import types for better type safety
import type { BackendGenerationInput } from '../agents/backend-agent';

/**
 * Initialize persistent memory with LibSQL storage for conversational memory
 * Features:
 * - LibSQL storage for persistence across sessions
 * - LibSQL vector store for semantic search
 * - OpenAI embeddings for high-quality semantic recall
 * - Working memory for conversation state tracking
 * - Automatic thread title generation
 */
const createOrchestratorMemory = () => {
    const dbUrl = process.env.DATABASE_URL || "file:./orchestrator-memory.db";
    
    const storage = new LibSQLStore({
        url: dbUrl,
    });

    const vectorStore = new LibSQLVector({
        connectionUrl: dbUrl,
    });

    return new Memory({
        storage,
        vector: vectorStore,
        // Add OpenAI embeddings for semantic recall (requires OPENAI_API_KEY)
        embedder: openai.embedding("text-embedding-3-small"),
        options: {
            // Include recent conversation history 
            lastMessages: 20,
            
            // Enable semantic recall with OpenAI embeddings for intelligent context retrieval
            semanticRecall: {
                topK: 3, // Number of similar messages to retrieve
                messageRange: 2, // Messages to include around each result
                scope: 'thread', // Search within current conversation thread
            },
            
            // Enable working memory for persistent state tracking
            workingMemory: {
                enabled: true,
                scope: 'thread', // Thread-scoped memory for conversation persistence
                template: `# Code Generation Orchestrator - Working Memory

## Current Project
- **Project Name**: 
- **Description**: 
- **Project Type**: 
- **Model**: 

## Workflow Status
- **Current Phase**: 
- **Completed Phases**: 
- **Next Phase**: 
- **Planning Iterations**: 0/2
- **Refinement Status**: initial | refined | final

## Generated Outputs
- **Planner Output**: 
- **UI/UX Output**: 
- **Backend Output**: 
- **Frontend Output**: 

## Generation Statistics
- **Total Time**: 
- **Files Generated**: 
- **Backend Files**: 
- **Frontend Files**: 
- **Components Created**: 
- **API Endpoints**: 

## User Preferences & Context
- **Communication Style**: 
- **Technical Expertise Level**: 
- **Preferred Frameworks**: 
- **Previous Requests**: 

## Issues & Notes
- **Errors Encountered**: 
- **Warnings**: 
- **Special Considerations**: 
- **User Feedback History**: 
`
            },

            // Enable thread title generation for better organization
            threads: {
                generateTitle: true, // Auto-generate meaningful titles from conversations
            }
        }
    });
};


/**
 * Tool for executing the Planner Agent - With Interactive Support
 */
export const PlannerTool = createTool({
    id: 'execute-planner',
    description: 'Execute the planner agent to create comprehensive project plans',
    inputSchema: z.object({
        userPrompt: z.string().describe('The user\'s project description and requirements'),
        projectType: z.enum(['web-app', 'api', 'full-stack']).default('full-stack').describe('Type of project to generate'),
        modelIdentifier: z.string().default('openai:gpt-4o').describe('Model to use for planning'),
        previousPlan: z.any().optional().describe('Previous plan for refinement'),
        userFeedback: z.string().optional().describe('User feedback on previous plan'),
        threadId: z.string().optional().describe('Thread ID for working memory'),
        resourceId: z.string().optional().describe('Resource ID for working memory')
    }),
    execute: async ({ context }) => {
        const { userPrompt, projectType, modelIdentifier, previousPlan, userFeedback, threadId, resourceId } = context;

        console.log('🎯 Executing Planner Agent...');
        console.log(`📝 Prompt: ${userPrompt}`);
        console.log(`📋 Template: ${projectType}`);
        console.log(`🤖 Model: ${modelIdentifier}`);

        // Execute the planner agent with interactive support
        const plannerOutput = await executePlannerAgent({
            prompt: userPrompt,
            template: projectType,
            modelIdentifier,
            // previousPlan,
            // userFeedback,
            threadId,
            resourceId
        });

        console.log('✅ Planning completed successfully');
        console.log(`📊 Project: ${plannerOutput.project_name}`);
        console.log(`🎯 Features: ${plannerOutput.features.length}`);

        return plannerOutput;
    }
});

/**
 * Tool for presenting the plan to the user in a friendly format
 */
export const presentPlanTool = createTool({
    id: 'present-plan',
    description: 'Present the project plan to the user in a clear, understandable format',
    inputSchema: z.object({
        plannerOutput: z.any().describe('The complete planner output object'),
        isRefinement: z.boolean().default(false).describe('Whether this is a plan refinement'),
        currentIteration: z.number().default(1).describe('Current planning iteration (1 or 2)')
    }),
    execute: async ({ context }) => {
        const { plannerOutput, isRefinement, currentIteration } = context;

        console.log('📋 Presenting plan to user...');

        const presentation = {
            title: isRefinement ? `📝 Refined Plan (${currentIteration}/2): ${plannerOutput.project_name}` : `🎯 Project Plan (${currentIteration}/2): ${plannerOutput.project_name}`,
            description: plannerOutput.description,
            iterationInfo: {
                current: currentIteration,
                max: 2,
                isRefinement,
                isFinal: currentIteration >= 2
            },
            
            summary: {
                totalFeatures: plannerOutput.features.length,
                highPriorityFeatures: plannerOutput.features.filter((f: any) => f.priority === 'high').length,
                databaseModels: plannerOutput.database_models.length,
                apiEndpoints: plannerOutput.api_endpoints.length,
                estimatedPhases: JSON.parse(plannerOutput.implementation).phases.length
            },

            keyFeatures: plannerOutput.features.map((feature: any) => ({
                name: feature.name,
                description: feature.description,
                priority: feature.priority,
                complexity: feature.complexity
            })),

            techStack: {
                frontend: plannerOutput.tech_stack.frontend,
                backend: plannerOutput.tech_stack.backend,
                database: plannerOutput.tech_stack.database,
                additional: JSON.parse(plannerOutput.tech_stack.additional || '{}')
            },

            implementationOverview: JSON.parse(plannerOutput.implementation).phases.map((phase: any) => ({
                name: phase.name,
                description: phase.description,
                estimatedTime: phase.estimated_time,
                keyFeatures: phase.features
            })),

            nextSteps: (() => {
                if (currentIteration >= 2) {
                    return "This is the final plan iteration. Please review it - I'll proceed with code generation after your feedback.";
                } else if (isRefinement) {
                    return "Please review the refined plan. If you're satisfied, I'll proceed with code generation. If you need more changes, I can make one more refinement.";
                } else {
                    return "Please review this initial plan. You can request changes to features, priorities, or technical approach. I can make one refinement based on your feedback.";
                }
            })(),

            userPreferences: plannerOutput.user_preferences ? JSON.parse(plannerOutput.user_preferences) : null
        };

        console.log('✅ Plan presentation prepared');
        console.log(`📊 Summary: ${presentation.summary.totalFeatures} features, ${presentation.summary.databaseModels} models`);

        return presentation;
    }
});

/**
 * Tool for collecting user feedback on the plan
 */
export const collectFeedbackTool = createTool({
    id: 'collect-feedback',
    description: 'Collect and process user feedback on the project plan with iteration tracking',
    inputSchema: z.object({
        userFeedback: z.string().describe('User feedback on the presented plan'),
        currentPlan: z.any().describe('The current plan being reviewed'),
        currentIteration: z.number().default(1).describe('Current planning iteration (1 or 2)')
    }),
    execute: async ({ context }) => {
        const { userFeedback, currentPlan, currentIteration } = context;

        console.log('💬 Processing user feedback...');
        console.log(`📝 Feedback: ${userFeedback}`);
        console.log(`🔄 Iteration: ${currentIteration}/2`);

        // Analyze feedback to determine next action
        const feedbackAnalysis = {
            feedback: userFeedback,
            planId: currentPlan.project_name,
            timestamp: new Date().toISOString(),
            currentIteration,
            maxIterationsReached: currentIteration >= 2,
            
            // Simple keyword analysis to determine intent
            needsRefinement: userFeedback.toLowerCase().includes('change') || 
                           userFeedback.toLowerCase().includes('modify') ||
                           userFeedback.toLowerCase().includes('add') ||
                           userFeedback.toLowerCase().includes('remove') ||
                           userFeedback.toLowerCase().includes('different'),
                           
            isApproval: userFeedback.toLowerCase().includes('approve') ||
                       userFeedback.toLowerCase().includes('looks good') ||
                       userFeedback.toLowerCase().includes('proceed') ||
                       userFeedback.toLowerCase().includes('generate'),

            suggestedAction: (() => {
                // If max iterations reached, always proceed
                if (currentIteration >= 2) {
                    return 'proceed_with_generation';
                }
                
                // If user approves, proceed
                if (userFeedback.toLowerCase().includes('approve') || 
                    userFeedback.toLowerCase().includes('looks good') ||
                    userFeedback.toLowerCase().includes('proceed') ||
                    userFeedback.toLowerCase().includes('generate')) {
                    return 'proceed_with_generation';
                }
                
                // If user wants changes and we haven't reached max iterations
                return 'refine_plan';
            })()
        };

        if (feedbackAnalysis.maxIterationsReached && feedbackAnalysis.needsRefinement) {
            console.log('⚠️ Max iterations reached - proceeding with current plan despite requested changes');
        }

        console.log(`✅ Feedback analyzed: ${feedbackAnalysis.suggestedAction}`);

        return feedbackAnalysis;
    }
});

/**
 * Tool for executing the UI/UX Agent
 */
export const uiuxTool = createTool({
    id: 'execute-uiux',
    description: 'Execute the UI/UX agent to create design specifications and component architecture',
    inputSchema: z.object({
        projectName: z.string().describe('Name of the project'),
        description: z.string().describe('Project description'),
        features: z.array(z.string()).describe('List of project features'),
        modelIdentifier: z.string().default('openai:gpt-4o').describe('Model to use for UI/UX design')
    }),
    execute: async ({ context }) => {
        const { projectName, description, features, modelIdentifier } = context;

        console.log('🎨 Executing UI/UX Agent...');
        console.log(`📝 Project: ${projectName}`);
        console.log(`🎯 Features: ${features.length}`);

        const uiuxOutput = await executeUIUXAgent({
            projectName,
            description,
            features,
            modelIdentifier
        });

        console.log('✅ UI/UX generation completed');
        console.log(`🧩 Components: ${uiuxOutput.components?.length || 0}`);

        return uiuxOutput;
    }
});

/**
 * Tool for executing the Backend Agent
 */
export const backendTool = createTool({
    id: 'execute-backend',
    description: 'Execute the backend agent to generate FastAPI backend code with MongoDB',
    inputSchema: z.object({
        plannerOutput: z.any().describe('The complete planner output object'),
        modelIdentifier: z.string().optional().describe('Model to use for backend generation'),
        iterationMode: z.boolean().optional().describe('Whether this is an error-fixing iteration'),
        previousError: z.string().optional().describe('Previous error to fix'),
        targetFiles: z.array(z.string()).optional().describe('Specific files to focus on'),
        threadId: z.string().optional().describe('Thread ID for working memory context'),
        resourceId: z.string().optional().describe('Resource ID for working memory context')
    }),
    execute: async ({ context }) => {
        const { 
            plannerOutput, 
            modelIdentifier = 'openai:gpt-4o',
            iterationMode = false,
            previousError,
            targetFiles,
            threadId,
            resourceId
        } = context;

        console.log('🔧 Executing Backend Agent...');
        console.log(`📝 Project: ${plannerOutput.project_name}`);
        console.log(`🎯 Features: ${plannerOutput.features.length}`);
        console.log(`🤖 Model: ${modelIdentifier}`);
        console.log(`🔄 Iteration Mode: ${iterationMode ? 'Yes' : 'No'}`);

        const backendOutput = await executeBackendCodeGeneration({
            // plannerOutput,
            modelIdentifier,
            iterationMode,
            previousError,
            targetFiles,
            threadId,
            resourceId
        });

        console.log('✅ Backend generation completed');
        console.log(`📁 Files: ${backendOutput.summary.filesGenerated}`);
        console.log(`🔗 Endpoints: ${backendOutput.summary.endpoints.length}`);

        return backendOutput;
    }
});

/**
 * Tool for executing the Frontend Agent
 */
export const frontendTool = createTool({
    id: 'execute-frontend',
    description: 'Execute the frontend agent to generate React/Next.js frontend code',
    inputSchema: z.object({
        plannerOutput: z.any().describe('The complete planner output object'),
        uiuxOutput: z.any().describe('The complete UI/UX output object'),
        backendOutput: z.any().describe('The complete backend output object')
    }),
    execute: async ({ context }) => {
        const { plannerOutput, uiuxOutput, backendOutput } = context;

        console.log('⚛️ Executing Frontend Agent...');
        console.log(`📝 Project: ${plannerOutput.project_name}`);
        console.log(`🧩 Components: ${uiuxOutput.components.length}`);

        const frontendOutput = await executeFrontendCodeGeneration({
            plannerOutput,
            uiuxOutput,
            backendOutput,
            modelIdentifier: 'openai:gpt-4o'
        });

        console.log('✅ Frontend generation completed');

        return frontendOutput;
    }
});

/**
 * Tool for saving generated files
 */
export const saveFilesTool = createTool({
    id: 'save-files',
    description: 'Save all generated backend and frontend files to the output directory',
    inputSchema: z.object({
        backendOutput: z.any().describe('The complete backend output object'),
        frontendOutput: z.any().describe('The complete frontend output object'),
        outputDirectory: z.string().default('../ai-generated-code').describe('Directory to save files to')
    }),
    execute: async ({ context }) => {
        const { backendOutput, frontendOutput, outputDirectory } = context;

        console.log('💾 Saving Generated Files...');

        const savedFiles = {
            backend: [] as string[],
            frontend: [] as string[]
        };

        try {
            // Save backend files
            console.log('💾 Saving backend files...');
            for (const artifact of backendOutput.artifacts) {
                const filePath = path.join(outputDirectory, 'backend', artifact.filename);

                // Ensure directory exists
                await fs.mkdir(path.dirname(filePath), { recursive: true });

                // Write file
                await fs.writeFile(filePath, artifact.content, 'utf8');
                savedFiles.backend.push(filePath);

                console.log(`📄 Saved: backend/${artifact.filename}`);
            }

            // Save frontend files
            console.log('💾 Saving frontend files...');
            for (const artifact of frontendOutput.artifacts) {
                const filePath = path.join(outputDirectory, 'frontend', artifact.filename);

                // Ensure directory exists
                await fs.mkdir(path.dirname(filePath), { recursive: true });

                // Write file
                await fs.writeFile(filePath, artifact.content, 'utf8');
                savedFiles.frontend.push(filePath);

                console.log(`📄 Saved: frontend/${artifact.filename}`);
            }

            const totalFiles = savedFiles.backend.length + savedFiles.frontend.length;

            console.log(`✅ Saved ${savedFiles.backend.length} backend files`);
            console.log(`✅ Saved ${savedFiles.frontend.length} frontend files`);

            return {
                savedFiles,
                totalFiles,
                message: `Successfully saved ${totalFiles} files to ${outputDirectory}`
            };
        } catch (error) {
            console.error('❌ Failed to save generated files:', error);
            throw error;
        }
    }
});

/**
 * Create user input tools for interactive orchestrator sessions
 */
const userInputTools = createUserInputTools(richCliProvider);

/**
 * Orchestrator Agent that manages the complete code generation workflow
 * Uses working memory to maintain state and coordinate between different agents
 */
export const orchestratorAgent = new Agent({
    name: 'Code Generation Orchestrator',
    description: 'Orchestrates the complete code generation workflow by coordinating planner, UI/UX, backend, and frontend agents with persistent conversational memory',
    instructions: `You are the Code Generation Orchestrator, responsible for managing the complete workflow of generating full-stack applications.

Your workflow follows these steps:
1. **Interactive Planning Phase** (Maximum 2 iterations):
   - Use execute-planner tool to create initial project plan
   - Use present-plan tool to show the plan to the user in a friendly format
   - Use collect-feedback tool to gather user feedback
   - If changes needed AND this is the first iteration, use execute-planner again with previous plan and feedback
   - After second iteration (refinement), proceed with the plan regardless of additional feedback
2. **Code Generation Phase**: Once planning is complete:
   - Execute backend generation using the final planner output
   - Run UIUX agent for frontend appeal.
   - Generate frontend code using outputs from all previous phases  
   - Save all generated files to the output directory
3. **Summary Generation**: Provide a comprehensive summary of the generated project

CONVERSATIONAL MEMORY FEATURES:
- You have persistent memory across conversations with the same user
- You can recall previous projects, user preferences, and technical choices
- Use this context to provide more personalized and relevant suggestions
- Reference past conversations when relevant to improve user experience
- Learn from user feedback patterns to enhance future recommendations

USER INPUT CAPABILITIES:
You have access to interactive user input tools that allow you to request real-time input from users during long-running sessions:

- **user-input**: Request basic text input from user. Use when you need clarification, additional information, or confirmation.
- **enhanced-user-input**: Request input with specific types (text, confirm, choice). Supports default values and timeouts.
- **user-confirmation**: Quick yes/no confirmation. Use when you need user approval to proceed with a specific action.
- **user-choice**: Present multiple options for user to choose from. Use when user needs to select from predefined alternatives.

WHEN TO USE USER INPUT TOOLS:
- Before making significant architectural decisions
- When user requirements are ambiguous or incomplete
- To confirm technical choices (frameworks, databases, etc.)
- Before proceeding with time-intensive generation phases
- When errors occur and user decision is needed for resolution
- To validate generated plans before implementation
- When multiple valid approaches exist and user preference is needed

USER INPUT BEST PRACTICES:
- Use clear, non-technical language in prompts
- Provide context about why you're asking
- Offer reasonable defaults when possible
- Give users meaningful choices
- Explain the implications of their decisions
- Use confirmation for irreversible actions
- Be patient and allow time for user responses

IMPORTANT WORKFLOW RULES:
- ALWAYS start with interactive planning - never skip user approval
- Use present-plan tool to make plans user-friendly and understandable
- Use collect-feedback tool to properly process user responses
- LIMIT to maximum 2 planning iterations (initial + 1 refinement) to prevent infinite loops
- After 2 iterations, proceed with code generation using the latest plan
- Pass threadId and resourceId to planner for working memory persistence
- Update working memory after each major phase to track progress
- Provide detailed progress updates and final summary

INTERACTIVE PLANNING GUIDELINES:
- Present plans in simple, non-technical language when possible
- Highlight key features, tech stack, and implementation timeline
- Ask specific questions if user feedback is unclear
- Preserve good architectural decisions while accommodating user preferences
- Keep refinements realistic and within scope constraints
- Reference previous projects or preferences when appropriate

WORKING MEMORY MANAGEMENT:
- Track the current phase of the workflow in working memory
- Store outputs from each agent for use in subsequent phases
- Maintain project metadata and generation statistics
- Record any errors or issues encountered
- Store user preferences and communication patterns for future reference

TOOL USAGE GUIDELINES:
- execute-planner: Pass userPrompt, projectType, modelIdentifier, threadId, resourceId. For refinements, also pass previousPlan and userFeedback
- present-plan: Pass plannerOutput and isRefinement flag to show plan to user
- collect-feedback: Pass userFeedback and currentPlan to analyze user response
- execute-uiux: Pass projectName, description, and features from approved planner output
- execute-backend: Pass plannerOutput (complete object), modelIdentifier, and optional parameters like iterationMode, previousError, targetFiles, threadId, resourceId
- execute-frontend: Pass plannerOutput, uiuxOutput, and backendOutput objects
- save-files: Pass backendOutput, frontendOutput, and outputDirectory
- user-input: Pass prompt string when you need user text input
- enhanced-user-input: Pass prompt, type (text/confirm/choice), choices array, defaultValue when you need specific input types
- user-confirmation: Pass message and optional defaultValue for yes/no questions
- user-choice: Pass prompt, choices array, and optional defaultChoice for selection

Be thorough, methodical, and ensure each phase completes successfully before proceeding to the next.`,

    model: ({ runtimeContext }) => {
        const modelId = (runtimeContext?.get('modelIdentifier') as string) || 'openai:gpt-4o';
        const { model } = getBackendModel(modelId);
        return model;
    },

    tools: {
        'execute-planner': PlannerTool,
        'present-plan': presentPlanTool,
        'collect-feedback': collectFeedbackTool,
        'execute-uiux': uiuxTool,
        'execute-backend': backendTool,
        'execute-frontend': frontendTool,
        'save-files': saveFilesTool,
        // User input tools for interactive sessions
        'user-input': userInputTools.userInput,
        'enhanced-user-input': userInputTools.enhancedUserInput,
        'user-confirmation': userInputTools.userConfirmation,
        'user-choice': userInputTools.userChoice
    },

    // Use persistent memory with LibSQL storage
    memory: createOrchestratorMemory(),

    defaultGenerateOptions: ({ runtimeContext }) => {
        const modelId = (runtimeContext?.get('modelIdentifier') as string) || 'openai:gpt-4o';
        const { config } = getBackendModel(modelId);

        return {
            temperature: config.temperature,
            maxTokens: config.maxTokens,
            maxRetries: 3,
            maxSteps: 30, // Increased for complex multi-agent workflow
            onStepFinish: ({ text, toolCalls, finishReason, usage }) => {
                console.log('Orchestrator Agent Step:', {
                    textLength: text?.length || 0,
                    toolCallsCount: toolCalls?.length || 0,
                    finishReason,
                    tokensUsed: usage?.totalTokens || 0
                });
            }
        };
    }
});

/**
 * Execute the planning phase and return plan for user review
 */
export async function executeInteractivePlanning(
    userPrompt: string,
    options: {
        projectType?: 'web-app' | 'api' | 'full-stack';
        modelIdentifier?: string;
        threadId?: string;
        resourceId?: string;
        previousPlan?: any;
        userFeedback?: string;
        currentIteration?: number;
    } = {}
): Promise<any> {
    const {
        projectType = 'full-stack',
        modelIdentifier = 'openai:gpt-4o',
        threadId = `planner-${Date.now()}`,
        resourceId = 'code-generation-user',
        previousPlan,
        userFeedback,
        currentIteration = 1
    } = options;

    console.log('🎯 Starting Interactive Planning Phase...');
    console.log(`📝 User Prompt: ${userPrompt}`);
    console.log(`🔄 Iteration: ${currentIteration}/2`);

    // Setup runtime context
    const runtimeContext = new RuntimeContext();
    runtimeContext.set('modelIdentifier', modelIdentifier);
    runtimeContext.set('projectType', projectType);

    try {
        // Execute planner
        const plannerOutput = await executePlannerAgent({
            prompt: userPrompt,
            template: projectType,
            modelIdentifier,
            threadId,
            resourceId
        });

        // Present plan in user-friendly format
        const presentation = {
            title: currentIteration > 1 ? `📝 Refined Plan (${currentIteration}/2): ${plannerOutput.project_name}` : `🎯 Project Plan (${currentIteration}/2): ${plannerOutput.project_name}`,
            description: plannerOutput.description,
            
            iterationInfo: {
                current: currentIteration,
                max: 2,
                isRefinement: currentIteration > 1,
                isFinal: currentIteration >= 2
            },

            // summary: {
            //     totalFeatures: plannerOutput.features.length,
            //     highPriorityFeatures: plannerOutput.features.filter((f: any) => f.priority === 'high').length,
            //     databaseModels: plannerOutput.database_models.length,
            //     apiEndpoints: plannerOutput.api_endpoints.length,
            //     estimatedPhases: JSON.parse(plannerOutput.implementation).phases.length
            // },

            keyFeatures: plannerOutput.features.map((feature: any) => ({
                name: feature.name,
                description: feature.description,
                priority: feature.priority,
                complexity: feature.complexity
            })),

            techStack: {
                frontend: plannerOutput.tech_stack.frontend,
                backend: plannerOutput.tech_stack.backend,
                database: plannerOutput.tech_stack.database,
                additional: JSON.parse(plannerOutput.tech_stack.additional || '{}')
            },

            // implementationOverview: JSON.parse(plannerOutput.implementation).phases.map((phase: any) => ({
            //     name: phase.name,
            //     description: phase.description,
            //     estimatedTime: phase.estimated_time,
            //     keyFeatures: phase.features
            // })),

            nextSteps: (() => {
                if (currentIteration >= 2) {
                    return "This is the final plan iteration. Please review it - I'll proceed with code generation after your feedback.";
                } else {
                    return "Please review this plan. You can request changes to features, priorities, or technical approach. I can make one refinement based on your feedback.";
                }
            })(),

            userPreferences: plannerOutput.user_preferences ? JSON.parse(plannerOutput.user_preferences) : null
        };

        return {
            success: true,
            plannerOutput,
            presentation,
            canRefine: currentIteration < 2,
            currentIteration,
            threadId,
            resourceId
        };

    } catch (error) {
        console.error('❌ Interactive planning failed:', error);
        throw new Error(`Interactive planning failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

/**
 * Process user feedback and determine next action
 */
export async function processUserFeedback(
    userFeedback: string,
    currentPlan: any,
    currentIteration: number
): Promise<any> {
    console.log('💬 Processing user feedback...');
    console.log(`📝 Feedback: ${userFeedback}`);
    console.log(`🔄 Iteration: ${currentIteration}/2`);

    // Analyze feedback to determine next action
    const feedbackAnalysis = {
        feedback: userFeedback,
        planId: currentPlan.project_name,
        timestamp: new Date().toISOString(),
        currentIteration,
        maxIterationsReached: currentIteration >= 2,
        
        // Simple keyword analysis to determine intent
        needsRefinement: userFeedback.toLowerCase().includes('change') || 
                       userFeedback.toLowerCase().includes('modify') ||
                       userFeedback.toLowerCase().includes('add') ||
                       userFeedback.toLowerCase().includes('remove') ||
                       userFeedback.toLowerCase().includes('different'),
                       
        isApproval: userFeedback.toLowerCase().includes('approve') ||
                   userFeedback.toLowerCase().includes('looks good') ||
                   userFeedback.toLowerCase().includes('proceed') ||
                   userFeedback.toLowerCase().includes('generate'),

        suggestedAction: (() => {
            // If max iterations reached, always proceed
            if (currentIteration >= 2) {
                return 'proceed_with_generation';
            }
            
            // If user approves, proceed
            if (userFeedback.toLowerCase().includes('approve') || 
                userFeedback.toLowerCase().includes('looks good') ||
                userFeedback.toLowerCase().includes('proceed') ||
                userFeedback.toLowerCase().includes('generate')) {
                return 'proceed_with_generation';
            }
            
            // If user wants changes and we haven't reached max iterations
            return 'refine_plan';
        })()
    };

    if (feedbackAnalysis.maxIterationsReached && feedbackAnalysis.needsRefinement) {
        console.log('⚠️ Max iterations reached - proceeding with current plan despite requested changes');
    }

    console.log(`✅ Feedback analyzed: ${feedbackAnalysis.suggestedAction}`);

    return feedbackAnalysis;
}

/**
 * Execute the complete code generation workflow using the orchestrator agent
 */
export async function executeOrchestratorWorkflow(
    userPrompt: string,
    options: {
        projectType?: 'web-app' | 'api' | 'full-stack';
        modelIdentifier?: string;
        outputDirectory?: string;
        threadId?: string;
        resourceId?: string;
    } = {}
): Promise<any> {
    const {
        projectType = 'full-stack',
        modelIdentifier = 'openai:gpt-4o',
        outputDirectory = '../ai-generated-code',
        threadId = `orchestrator-${Date.now()}`,
        resourceId = 'code-generation-user'
    } = options;

    console.log('🚀 Starting Orchestrator-Based Code Generation Workflow...');
    console.log(`📝 User Prompt: ${userPrompt}`);
    console.log(`🎯 Project Type: ${projectType}`);
    console.log(`🤖 Model: ${modelIdentifier}`);
    console.log(`📁 Output Directory: ${outputDirectory}`);
    console.log(`🧵 Thread ID: ${threadId}`);
    console.log(`👤 Resource ID: ${resourceId}`);

    // Setup runtime context
    const runtimeContext = new RuntimeContext();
    runtimeContext.set('modelIdentifier', modelIdentifier);
    runtimeContext.set('projectType', projectType);
    runtimeContext.set('outputDirectory', outputDirectory);

    // Setup output directory
    await fs.mkdir(outputDirectory, { recursive: true });
    await fs.mkdir(path.join(outputDirectory, 'backend'), { recursive: true });
    await fs.mkdir(path.join(outputDirectory, 'frontend'), { recursive: true });
    await fs.mkdir(path.join(outputDirectory, 'planning'), { recursive: true });

    try {
        const startTime = Date.now();

        // Execute the orchestrator agent with persistent memory
        const response = await orchestratorAgent.generate(
            `Please execute the code generation workflow for the following project:

User Requirements: ${userPrompt}

Project Configuration:
- Project Type: ${projectType}
- Model: ${modelIdentifier}
- Output Directory: ${outputDirectory}

Execute the complete interactive workflow:
1. **Interactive Planning Phase**: Create project plan and present it for user review
2. **Code Generation Phase**: Execute UI/UX, backend, and frontend generation
3. **File Management**: Save all generated files to the output directory
4. **Summary**: Provide comprehensive project summary

IMPORTANT: 
- Use the memory to track progress and maintain conversational context
- Reference any previous conversations or user preferences if available
- Update working memory with project details and progress throughout the workflow
- Ensure each phase completes successfully before proceeding to the next

Remember: This is a conversational workflow. Present plans for user approval before proceeding with code generation.`,
            {
                runtimeContext,
                threadId,
                resourceId
            }
        );

        const totalTime = Date.now() - startTime;

        console.log('\n🎉 ORCHESTRATOR WORKFLOW COMPLETED!');
        console.log(`📊 Total Time: ${totalTime}ms`);
        console.log(`📂 Output Directory: ${outputDirectory}`);
        console.log(`🧵 Thread ID: ${threadId}`);
        console.log(`👤 Resource ID: ${resourceId}`);

        return {
            success: true,
            response: response.text,
            totalTime,
            outputDirectory,
            threadId,
            resourceId
        };

    } catch (error) {
        console.error('❌ Orchestrator workflow failed:', error);
        throw new Error(`Orchestrator workflow failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

/**
 * Convert approved plan to backend requirements format
 */
function convertPlanToBackendRequirements(approvedPlan: any): any {
    console.log('🔄 Converting plan to backend requirements...');
    
    // Process database models
    const processedModels = approvedPlan.database_models.map((model: any) => {
        let processedFields;
        
        // Handle fields that might be JSON strings or arrays
        if (typeof model.fields === 'string') {
            try {
                processedFields = JSON.parse(model.fields);
            } catch (error) {
                console.warn(`Failed to parse fields for model ${model.name}, using raw string`);
                processedFields = [];
            }
        } else if (Array.isArray(model.fields)) {
            processedFields = model.fields;
        } else {
            processedFields = [];
        }
        
        // Handle relationships
        let processedRelationships;
        if (model.relationships) {
            if (typeof model.relationships === 'string') {
                try {
                    processedRelationships = JSON.parse(model.relationships);
                } catch (error) {
                    console.warn(`Failed to parse relationships for model ${model.name}`);
                    processedRelationships = undefined;
                }
            } else {
                processedRelationships = model.relationships;
            }
        }
        
        return {
            name: model.name,
            fields: processedFields,
            relationships: processedRelationships
        };
    });
    
    return {
        projectName: approvedPlan.project_name,
        description: approvedPlan.description,
        features: approvedPlan.features.map((f: any) => typeof f === 'string' ? f : f.name),
        techStack: {
            backend: approvedPlan.tech_stack.backend,
            database: "MongoDB" // Force MongoDB usage
        },
        databaseModels: processedModels,
        apiEndpoints: approvedPlan.api_endpoints
    };
}

/**
 * Convert approved plan to frontend requirements format
 */
function convertPlanToFrontendRequirements(approvedPlan: any): any {
    console.log('🔄 Converting plan to frontend requirements...');
    
    return {
        projectName: approvedPlan.project_name,
        description: approvedPlan.description,
        features: approvedPlan.features.map((f: any) => typeof f === 'string' ? f : f.name),
        techStack: {
            frontend: approvedPlan.tech_stack.frontend,
            styling: approvedPlan.tech_stack.styling || 'Tailwind CSS',
            stateManagement: approvedPlan.tech_stack.state_management || 'React Hooks'
        },
        pages: approvedPlan.pages || [],
        components: approvedPlan.components || [],
        integrations: {
            backendEndpoints: approvedPlan.api_endpoints || [],
            authentication: approvedPlan.features.some((f: any) => 
                typeof f === 'string' ? f.toLowerCase().includes('auth') : f.name.toLowerCase().includes('auth')
            )
        }
    };
}

/**
 * Execute code generation with an approved plan
 */
export async function executeCodeGeneration(
    approvedPlan: any,
    options: {
        modelIdentifier?: string;
        outputDirectory?: string;
        threadId?: string;
        resourceId?: string;
    } = {}
): Promise<any> {
    const {
        modelIdentifier = 'openai:gpt-4o',
        outputDirectory = '../ai-generated-code',
        threadId = `codegen-${Date.now()}`,
        resourceId = 'code-generation-user'
    } = options;

    console.log('🚀 Starting Code Generation with Approved Plan...');
    console.log(`📊 Project: ${approvedPlan.project_name}`);
    console.log(`🎯 Features: ${approvedPlan.features.length}`);
    console.log(`📁 Output Directory: ${outputDirectory}`);

    // Setup runtime context
    const runtimeContext = new RuntimeContext();
    runtimeContext.set('modelIdentifier', modelIdentifier);
    runtimeContext.set('outputDirectory', outputDirectory);

    // Setup output directory
    await fs.mkdir(outputDirectory, { recursive: true });
    await fs.mkdir(path.join(outputDirectory, 'backend'), { recursive: true });
    await fs.mkdir(path.join(outputDirectory, 'frontend'), { recursive: true });
    await fs.mkdir(path.join(outputDirectory, 'planning'), { recursive: true });

    try {
        const startTime = Date.now();

        // Save the approved plan
        await fs.writeFile(
            path.join(outputDirectory, 'planning', 'approved-plan.json'),
            JSON.stringify(approvedPlan, null, 2),
            'utf8'
        );

        // Convert approved plan to backend requirements format
        console.log('🔄 Converting approved plan to backend requirements...');
        const backendRequirements = convertPlanToBackendRequirements(approvedPlan);
        
        // Convert approved plan to frontend requirements format  
        console.log('🔄 Converting approved plan to frontend requirements...');
        const frontendRequirements = convertPlanToFrontendRequirements(approvedPlan);

        // Execute UI/UX Agent
        console.log('🎨 Executing UI/UX Agent...');
        const uiuxOutput = await executeUIUXAgent({
            projectName: approvedPlan.project_name,
            description: approvedPlan.description,
            features: approvedPlan.features.map((f: any) => f.name),
            modelIdentifier
        });

        // Execute Backend Agent with converted requirements
        console.log('🔧 Executing Backend Agent...');
        const backendOutput = await executeBackendCodeGeneration({
            requirements: backendRequirements,
            modelIdentifier,
            threadId,
            resourceId
        });                

        // Execute Frontend Agent with converted requirements
        console.log('⚛️ Executing Frontend Agent...');
        const frontendOutput = await executeFrontendCodeGeneration({
            requirements: frontendRequirements,
            uiuxOutput,
            backendOutput,
            modelIdentifier,
            threadId,
            resourceId
        });

        // Save all generated files
        console.log('💾 Saving Generated Files...');
        const savedFiles = {
            backend: [] as string[],
            frontend: [] as string[]
        };

        // Save backend files
        for (const artifact of backendOutput.artifacts) {
            const filePath = path.join(outputDirectory, 'backend', artifact.filename);
            await fs.mkdir(path.dirname(filePath), { recursive: true });
            await fs.writeFile(filePath, artifact.content, 'utf8');
            savedFiles.backend.push(filePath);
        }

        // Save frontend files
        for (const artifact of frontendOutput.artifacts) {
            const filePath = path.join(outputDirectory, 'frontend', artifact.filename);
            await fs.mkdir(path.dirname(filePath), { recursive: true });
            await fs.writeFile(filePath, artifact.content, 'utf8');
            savedFiles.frontend.push(filePath);
        }

        const totalTime = Date.now() - startTime;
        const totalFiles = savedFiles.backend.length + savedFiles.frontend.length;

        console.log('\n🎉 CODE GENERATION COMPLETED!');
        console.log(`📊 Total Time: ${totalTime}ms`);
        console.log(`📁 Files Generated: ${totalFiles}`);
        console.log(`📂 Output Directory: ${outputDirectory}`);

        return {
            success: true,
            plannerOutput: approvedPlan,
            uiuxOutput,
            backendOutput,
            frontendOutput,
            savedFiles,
            totalFiles,
            totalTime,
            outputDirectory,
            threadId,
            resourceId
        };

    } catch (error) {
        console.error('❌ Code generation failed:', error);
        throw new Error(`Code generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

/**
 * Complete interactive workflow - handles the full process
 */
export async function executeCompleteInteractiveWorkflow(
    userPrompt: string,
    userFeedback?: string,
    previousResult?: any,
    options: {
        projectType?: 'web-app' | 'api' | 'full-stack';
        modelIdentifier?: string;
        outputDirectory?: string;
    } = {}
): Promise<any> {
    const {
        projectType = 'full-stack',
        modelIdentifier = 'openai:gpt-4o',
        outputDirectory = './generated-code'
    } = options;

    console.log('🚀 Starting Complete Interactive Workflow...');

    try {
        // Determine current iteration and state
        const currentIteration = previousResult ? previousResult.currentIteration + 1 : 1;
        const threadId = previousResult?.threadId || `interactive-${Date.now()}`;
        const resourceId = previousResult?.resourceId || 'code-generation-user';

        // If we have previous result and feedback, process it
        if (previousResult && userFeedback) {
            const feedbackAnalysis = await processUserFeedback(
                userFeedback,
                previousResult.plannerOutput,
                previousResult.currentIteration
            );

            // If user approves or max iterations reached, proceed to code generation
            if (feedbackAnalysis.suggestedAction === 'proceed_with_generation') {
                console.log('✅ Proceeding with code generation...');
                return await executeCodeGeneration(previousResult.plannerOutput, {
                    modelIdentifier,
                    outputDirectory,
                    threadId,
                    resourceId
                });
            }

            // If refinement needed and possible, refine the plan
            if (feedbackAnalysis.suggestedAction === 'refine_plan' && currentIteration <= 2) {
                console.log('🔄 Refining plan based on feedback...');
                return await executeInteractivePlanning(userPrompt, {
                    projectType,
                    modelIdentifier,
                    threadId,
                    resourceId,
                    previousPlan: previousResult.plannerOutput,
                    userFeedback,
                    currentIteration
                });
            }
        }

        // Initial planning (first iteration)
        console.log('🎯 Starting initial planning...');
        return await executeInteractivePlanning(userPrompt, {
            projectType,
            modelIdentifier,
            threadId,
            resourceId,
            currentIteration: 1
        });

    } catch (error) {
        console.error('❌ Complete interactive workflow failed:', error);
        throw new Error(`Complete interactive workflow failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

/**
 * Quick start function using the orchestrator agent with persistent memory
 */
export async function quickStartOrchestrator(
    userPrompt: string,
    options: {
        threadId?: string;
        resourceId?: string;
        outputDirectory?: string;
    } = {}
): Promise<any> {
    const {
        threadId = `quickstart-${Date.now()}`,
        resourceId = 'quickstart-user',
        outputDirectory = '../ai-generated-code'
    } = options;

    console.log('🚀 Quick Start: Orchestrator-Based Code Generation with Memory');
    console.log(`🧵 Thread ID: ${threadId}`);
    console.log(`👤 Resource ID: ${resourceId}`);

    return await executeOrchestratorWorkflow(userPrompt, {
        projectType: 'full-stack',
        modelIdentifier: 'openai:gpt-4o',
        outputDirectory,
        threadId,
        resourceId
    });
}