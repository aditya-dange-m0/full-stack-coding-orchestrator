import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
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
            previousPlan,
            userFeedback,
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
        plannerOutput: z.any().describe('The complete planner output object')
    }),
    execute: async ({ context }) => {
        const { plannerOutput } = context;

        console.log('🔧 Executing Backend Agent...');
        console.log(`📝 Project: ${plannerOutput.project_name}`);
        console.log(`🎯 Features: ${plannerOutput.features.length}`);

        const backendOutput = await executeBackendCodeGeneration({
            plannerOutput,
            modelIdentifier: 'openai:gpt-4o'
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
        console.log(`📁 Files: ${frontendOutput.summary.filesGenerated}`);
        console.log(`🧩 Components: ${frontendOutput.summary.components.length}`);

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
        outputDirectory: z.string().default('./generated-code').describe('Directory to save files to')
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
 * Orchestrator Agent that manages the complete code generation workflow
 * Uses working memory to maintain state and coordinate between different agents
 */
export const orchestratorAgent = new Agent({
    name: 'Code Generation Orchestrator',
    description: 'Orchestrates the complete code generation workflow by coordinating planner, UI/UX, backend, and frontend agents',
    instructions: `You are the Code Generation Orchestrator, responsible for managing the complete workflow of generating full-stack applications.

Your workflow follows these steps:
1. **Interactive Planning Phase** (Maximum 2 iterations):
   - Use execute-planner tool to create initial project plan
   - Use present-plan tool to show the plan to the user in a friendly format
   - Use collect-feedback tool to gather user feedback
   - If changes needed AND this is the first iteration, use execute-planner again with previous plan and feedback
   - After second iteration (refinement), proceed with the plan regardless of additional feedback
2. **Code Generation Phase**: Once planning is complete:
   - Execute UI/UX and backend generation in parallel using the final planner output
   - Generate frontend code using outputs from all previous phases  
   - Save all generated files to the output directory
3. **Summary Generation**: Provide a comprehensive summary of the generated project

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

WORKING MEMORY MANAGEMENT:
- Track the current phase of the workflow in working memory
- Store outputs from each agent for use in subsequent phases
- Maintain project metadata and generation statistics
- Record any errors or issues encountered

TOOL USAGE GUIDELINES:
- execute-planner: Pass userPrompt, projectType, modelIdentifier, threadId, resourceId. For refinements, also pass previousPlan and userFeedback
- present-plan: Pass plannerOutput and isRefinement flag to show plan to user
- collect-feedback: Pass userFeedback and currentPlan to analyze user response
- execute-uiux: Pass projectName, description, and features from approved planner output
- execute-backend: Pass the complete approved plannerOutput object
- execute-frontend: Pass plannerOutput, uiuxOutput, and backendOutput objects
- save-files: Pass backendOutput, frontendOutput, and outputDirectory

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
        'save-files': saveFilesTool
    },

    memory: new Memory({
        options: {
            workingMemory: {
                enabled: true,
                scope: 'thread',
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

## Issues & Notes
- **Errors Encountered**: 
- **Warnings**: 
- **Special Considerations**: 
`
            }
        }
    }),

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
            previousPlan,
            userFeedback,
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
        outputDirectory = './generated-code',
        threadId = `orchestrator-${Date.now()}`,
        resourceId = 'code-generation-user'
    } = options;

    console.log('🚀 Starting Orchestrator-Based Code Generation Workflow...');
    console.log(`📝 User Prompt: ${userPrompt}`);
    console.log(`🎯 Project Type: ${projectType}`);
    console.log(`🤖 Model: ${modelIdentifier}`);
    console.log(`📁 Output Directory: ${outputDirectory}`);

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

        // Execute the orchestrator agent for code generation only
        const response = await orchestratorAgent.generate(
            `Please execute the code generation workflow for the following approved project plan:

User Requirements: ${userPrompt}

Project Configuration:
- Project Type: ${projectType}
- Model: ${modelIdentifier}
- Output Directory: ${outputDirectory}

Execute the following workflow:
1. Execute UI/UX and backend phases using execute-uiux and execute-backend tools
2. Execute frontend phase using execute-frontend tool with all previous outputs
3. Save all generated files using save-files tool
4. Provide a comprehensive summary

Note: Planning has already been completed. Proceed directly to code generation.

Ensure each phase completes successfully and update working memory throughout the process.`,
            {
                runtimeContext,
                memory: {
                    resource: resourceId,
                    thread: { id: threadId }
                }
            }
        );

        const totalTime = Date.now() - startTime;

        console.log('\n🎉 ORCHESTRATOR WORKFLOW COMPLETED!');
        console.log(`📊 Total Time: ${totalTime}ms`);
        console.log(`📂 Output Directory: ${outputDirectory}`);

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
        outputDirectory = './generated-code',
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

        // Execute UI/UX Agent
        console.log('🎨 Executing UI/UX Agent...');
        const uiuxOutput = await executeUIUXAgent({
            projectName: approvedPlan.project_name,
            description: approvedPlan.description,
            features: approvedPlan.features.map((f: any) => f.name),
            modelIdentifier
        });

        // Execute Backend Agent
        console.log('🔧 Executing Backend Agent...');
        const backendOutput = await executeBackendCodeGeneration({
            plannerOutput: approvedPlan,
            modelIdentifier
        });

        // Execute Frontend Agent
        console.log('⚛️ Executing Frontend Agent...');
        const frontendOutput = await executeFrontendCodeGeneration({
            plannerOutput: approvedPlan,
            uiuxOutput,
            backendOutput,
            modelIdentifier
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
 * Quick start function using the orchestrator agent (legacy)
 */
export async function quickStartOrchestrator(userPrompt: string): Promise<any> {
    console.log('🚀 Quick Start: Orchestrator-Based Code Generation');

    return await executeOrchestratorWorkflow(userPrompt, {
        projectType: 'full-stack',
        modelIdentifier: 'openai:gpt-4o',
        outputDirectory: './generated-code'
    });
}