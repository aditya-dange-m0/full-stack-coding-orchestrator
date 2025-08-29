import { Agent } from '@mastra/core/agent';
import { z } from 'zod';
import { getPlannerModel } from '../utils/model-router';
import { getPlannerSystemPrompt, getPlannerUserPrompt } from '../prompts/planner.prompts';
import { BlackboardMemoryV2 } from '../memory/blackboard-memory-v2';
import { createBlackboardTools } from '../memory/blackboard-tools-v2';
import { sharedBlackboardMemory, sharedBlackboardTools } from '../memory/shared-blackboard';
import { RuntimeContext } from '@mastra/core/runtime-context';
import { LibSQLStore } from '@mastra/libsql';

export const DatabaseModelSchema = z.object({
  name: z.string().describe('Model name, e.g., "Task"'),
  collection: z.string().describe('MongoDB collection name, e.g., "tasks"'),
  description: z
    .string()
    .describe(
      'Textual description of model fields and purpose, e.g., "Fields: title (string), completed (boolean); Purpose: stores user tasks."'
    ),
  relationships: z
    .string()
    .optional()
    .describe('Optional description of relationships, e.g., "One-to-many with Users."'),
  business_rules: z
    .string()
    .optional()
    .describe(
      'Optional textual description of business rules, e.g., "Cannot create duplicate tasks; task title required."'
    ),
});


export const ApiEndpointSchema = z.object({
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']).describe('HTTP method'),
  path: z.string().describe('API endpoint path, e.g., "/tasks"'),
  purpose: z.string().describe('Textual description of endpoint purpose'),
  auth_required: z.boolean().describe('Whether authentication is required'),
  details: z
    .string()
    .optional()
    .describe(
      'Optional textual details, e.g., "Request: {title}, Response: {id, title, completed}, Validation: title required"'
    ),
});

export const FeatureSchema = z.object({
  name: z.string().describe('Feature name, e.g., "Task CRUD"'),
  description: z.string().describe(
    'Textual description of the feature, e.g., "Allows users to create, read, update, delete tasks."'
  ),
  priority: z.enum(['high', 'medium', 'low']).describe('Feature priority'),
  complexity: z.enum(['simple', 'moderate', 'complex']).describe('Implementation complexity'),
  details: z
    .string()
    .optional()
    .describe(
      'Optional textual details, e.g., "Dependencies: User authentication; Acceptance criteria: All CRUD operations functional."'
    ),
});

export const TechStackSchema = z.object({
  frontend: z.string().describe('Frontend framework, e.g., "React + TypeScript"'),
  backend: z.string().describe('Backend framework, e.g., "FastAPI"'),
  database: z.string().describe('Database technology, e.g., "MongoDB"'),
  additional: z
    .string()
    .optional()
    .describe(
      'Optional textual description of additional tech, e.g., "Authentication: JWT, Styling: Tailwind, State: React Context"'
    ),
});

export const PlannerOutputSchema = z.object({
  project_name: z.string().describe('Short, descriptive project name'),
  description: z.string().describe('Brief textual description of the project'),
  features: z
    .array(FeatureSchema)
    .describe('List of features with textual description, priority, complexity, optional details'),
  tech_stack: TechStackSchema.describe('Technology stack for the project with optional additions'),
  database_models: z
    .array(DatabaseModelSchema)
    .describe(
      'List of database models with textual descriptions of fields, relationships, and business rules'
    ),
  api_endpoints: z
    .array(ApiEndpointSchema)
    .describe(
      'List of API endpoints with textual description of purpose, auth, and optional details'
    ),
  architecture: z
    .string()
    .describe(
      'Textual description of architecture plan, e.g., "Patterns: Repository, Service Layer; Modules: Backend modules - task.py, user.py; Frontend structure - components, pages; Data flow: frontend API calls to backend, database operations."'
    ),
  environment: z
    .string()
    .describe(
      'Textual description of environment setup, e.g., "Variables: {MONGO_URI, PORT}; Config files: .env, config.json"'
    ),
  user_preferences: z
    .string()
    .optional()
    .describe(
      'Optional textual description of user preferences, requested changes, priorities, additional features, and approval status'
    ),
  deliverables: z
    .array(z.string())
    .describe('List of textual deliverables for the project, e.g., modules, components, APIs'),
  acceptance_criteria: z
    .array(z.string())
    .describe('List of textual acceptance criteria defining success for the project'),
});

export const PlannerResponseSchema = z.object({
  type: z.literal('complete_plan'),
  data: PlannerOutputSchema,
});

export type PlannerOutput = z.infer<typeof PlannerOutputSchema>;
export type PlannerResponse = z.infer<typeof PlannerResponseSchema>;


export interface PlannerInput {
    prompt: string;
    template: string;
    modelIdentifier?: string;
    threadId?: string; // For working memory persistence
    resourceId?: string; // For working memory persistence
    useBlackboard?: boolean; // Enable blackboard memory integration
}

// Use shared blackboard memory for planner
// Commented out local memory instance - now using shared memory
// const sharedBlackboardMemory = new BlackboardMemoryV2({
//     storage: new LibSQLStore({
//         url: ":memory:", // Use in-memory storage for now
//     }),
//     options: {
//         workingMemory: {
//             enabled: true,
//             scope: 'resource', // Share across threads for same project
//         },
//         // Semantic recall disabled for now - requires vector store configuration
//         // semanticRecall: {
//         //     topK: 3,
//         //     messageRange: { before: 2, after: 1 },
//         //     scope: 'resource',
//         // },
//         lastMessages: 15,
//     },
// });

// Use shared blackboard tools for planner
// const plannerBlackboardTools = createBlackboardTools(sharedBlackboardMemory);

export const plannerAgent = new Agent({
    name: 'Planner Agent',
    description: 'Authoritative planning agent that creates comprehensive project plans for full-stack applications with blackboard memory integration',
    instructions: getPlannerSystemPrompt(),
    model: ({ runtimeContext }) => {
        // Default to openai instead of google
        const modelId = 'openai:gpt-4o-mini';
        const { model } = getPlannerModel(modelId);
        return model;
    },
    memory: sharedBlackboardMemory,
    tools: {
        // Add blackboard tools for collaborative planning
        ...sharedBlackboardTools
    },
    defaultGenerateOptions: ({ runtimeContext }) => {
        const modelId = 'openai:gpt-4o-mini'; // Use openai as default
        const { config } = getPlannerModel(modelId);

        return {
            temperature: config.temperature,
            maxTokens: config.maxTokens,
            maxRetries: 3,
            maxSteps: 15,
            onStepFinish: ({ text, finishReason, usage }) => {
                console.log('Planner Agent Step:', {
                    textLength: text?.length || 0,
                    finishReason,
                    tokensUsed: usage?.totalTokens || 0
                });
            }
        };
    }
});

/**
 * Execute the Planner Agent with Blackboard Memory Integration
 * @param input - Planner input parameters
 * @returns Complete planner output
 */
export async function executePlannerAgent(input: PlannerInput): Promise<PlannerOutput> {
    try {
        // Validate input
        if (!input.prompt || input.prompt.trim().length === 0) {
            throw new Error('Prompt is required and cannot be empty');
        }

        if (!input.template || input.template.trim().length === 0) {
            throw new Error('Template is required and cannot be empty');
        }

        // Prepare runtime context
        const runtimeContext = new RuntimeContext();
        // Note: RuntimeContext type constraints prevent dynamic model selection
        // Using default model for blackboard integration

        // Set default IDs if not provided
        const threadId = input.threadId || `planning-thread-${Date.now()}`;
        const resourceId = input.resourceId || 'default-project';

        console.log('🎯 Executing Planner Agent with Blackboard Integration...');
        console.log(`📝 Prompt: ${input.prompt}`);
        console.log(`📋 Template: ${input.template}`);
        console.log(`� Thread ID: ${threadId}`);
        console.log(`📁 Resource ID: ${resourceId}`);
        console.log(`�🤖 Model: ${input.modelIdentifier || 'google:gemini-2.5-flash'}`);

        // Initialize blackboard if this is a new planning session
        if (input.useBlackboard !== false) {
            try {
                const existingMemory = await sharedBlackboardMemory.getBlackboardWorkingMemory({ 
                    threadId, 
                    resourceId 
                });
                
                if (!existingMemory) {
                    console.log('🆕 Initializing new blackboard for planning session...');
                    await sharedBlackboardMemory.initializeBlackboard({
                        threadId,
                        resourceId,
                        goal: input.prompt.substring(0, 200) + '...' // Use first part of prompt as initial goal
                    });
                } else {
                    console.log('🔄 Resuming existing blackboard session...');
                }
            } catch (error) {
                console.warn('⚠️ Failed to initialize blackboard, proceeding without it:', error);
            }
        }

        // Generate user prompt
        const userPrompt = getPlannerUserPrompt(input.prompt, input.template);

        // Setup memory context for planning session
        const memoryOptions = {
            memory: {
                thread: { id: threadId },
                resource: resourceId
            }
        };

        // Execute the agent
        const response = await plannerAgent.generate(userPrompt, {
            runtimeContext,
            runId: `planner-${Date.now()}`,
            telemetry: {
                isEnabled: true,
                functionId: 'planner-agent-execution'
            },
            ...memoryOptions
        });

        // Validate the response
        let plannerOutput: PlannerOutput;
        
        if (response.object) {
            // Structured output was returned
            plannerOutput = PlannerOutputSchema.parse(response.object);
        } else if (response.text) {
            // Text output was returned, try to parse as JSON
            console.log('⚠️ Planner agent returned text output, attempting to parse JSON...');
            try {
                // Extract JSON from the text response
                const jsonMatch = response.text.match(/\{[\s\S]*\}/);
                if (!jsonMatch) {
                    throw new Error('No JSON object found in text response');
                }
                
                const jsonStr = jsonMatch[0];
                const parsedJson = JSON.parse(jsonStr);
                plannerOutput = PlannerOutputSchema.parse(parsedJson);
                console.log('✅ Successfully parsed JSON from text response');
            } catch (parseError) {
                console.error('❌ Failed to parse JSON from text response:', parseError);
                console.error('📄 Raw response text:', response.text?.substring(0, 500) + '...');
                throw new Error('Planner agent returned invalid text output that could not be parsed as JSON');
            }
        } else {
            throw new Error('Planner agent did not return any output (neither structured nor text)');
        }

        // Business logic validation
        validatePlannerOutput(plannerOutput);

        // Store plan in blackboard if enabled
        if (input.useBlackboard !== false) {
            try {
                console.log('📝 Storing plan in blackboard memory...');
                await storePlanInBlackboard(plannerOutput, threadId, resourceId);
            } catch (error) {
                console.warn('⚠️ Failed to store plan in blackboard:', error);
            }
        }
        
        console.log('✅ Planner Agent execution completed successfully');
        console.log(`📊 Generated: ${plannerOutput.features.length} features, ${plannerOutput.database_models.length} models, ${plannerOutput.api_endpoints.length} endpoints`);
        
        return plannerOutput;

    } catch (error) {
        console.error('❌ Planner Agent execution failed:', error);

        if (error instanceof z.ZodError) {
            const errorMessages = error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
            throw new Error(`Planner output validation failed: ${errorMessages}`);
        }

        if (error instanceof Error) {
            throw new Error(`Planner execution failed: ${error.message}`);
        }

        throw new Error('Unknown error occurred during planner execution');
    }
}

/**
 * Store planner output in blackboard memory for other agents to access
 * @param plannerOutput - The validated planner output
 * @param threadId - Thread ID for the planning session
 * @param resourceId - Resource ID for the project
 */
async function storePlanInBlackboard(
    plannerOutput: PlannerOutput, 
    threadId: string, 
    resourceId: string
): Promise<void> {
    try {
        // Convert planner output to blackboard plan format
        const blackboardPlan = {
            goal: plannerOutput.description,
            highLevel: plannerOutput.architecture,
            backend: {
                services: plannerOutput.database_models.map(m => m.name),
                dataModels: plannerOutput.database_models.map(m => m.name),
                endpoints: plannerOutput.api_endpoints.map(e => `${e.method} ${e.path}`),
                contracts: plannerOutput.api_endpoints.map(e => e.purpose),
                techStack: [plannerOutput.tech_stack.backend],
            },
            frontend: {
                routes: plannerOutput.api_endpoints.map(e => e.path),
                components: plannerOutput.features.map(f => f.name),
                state: plannerOutput.database_models.map(m => m.name),
                techStack: [plannerOutput.tech_stack.frontend],
            },
            uiux: {
                flows: plannerOutput.features.map(f => f.name),
                wireframes: [],
                guidelines: plannerOutput.acceptance_criteria,
                designSystem: [],
            },
        };

        // Update the blackboard working memory with the plan
        await sharedBlackboardMemory.updateBlackboardWorkingMemory({
            threadId,
            resourceId,
            update: { 
                plan: blackboardPlan,
                goal: plannerOutput.project_name 
            },
            updatedBy: 'planner',
        });

        // Create tasks for each feature
        for (const feature of plannerOutput.features) {
            const taskId = `task-${feature.name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;
            
            await sharedBlackboardMemory.upsertWorkItem({
                threadId,
                resourceId,
                task: {
                    id: taskId,
                    agent: feature.complexity === 'simple' ? 'backend' : 
                           feature.name.toLowerCase().includes('ui') || feature.name.toLowerCase().includes('frontend') ? 'frontend' :
                           feature.name.toLowerCase().includes('design') ? 'uiux' : 'backend',
                    title: feature.name,
                    description: feature.description,
                    planRefs: [`${feature.name.toLowerCase().includes('frontend') ? 'frontend' : 'backend'}.services`],
                    dependsOn: [],
                    artifactIds: [],
                    status: 'pending',
                    blockers: [],
                    iteration: 0,
                },
                updatedBy: 'planner',
            });
        }

        // Record a decision about the tech stack choice
        await sharedBlackboardMemory.addDecision({
            threadId,
            resourceId,
            decision: {
                id: `decision-techstack-${Date.now()}`,
                madeBy: 'planner',
                summary: `Selected tech stack: ${plannerOutput.tech_stack.frontend} + ${plannerOutput.tech_stack.backend} + ${plannerOutput.tech_stack.database}`,
                rationale: plannerOutput.tech_stack.additional || 'Standard full-stack technology choices',
                timestamp: new Date().toISOString(),
                context: `Project: ${plannerOutput.project_name}`,
            },
            updatedBy: 'planner',
        });

        console.log('✅ Successfully stored plan in blackboard memory');
    } catch (error) {
        console.error('❌ Failed to store plan in blackboard:', error);
        throw error;
    }
}

/**
 * Validate planner output for business logic consistency and architectural soundness
 * @param output - Planner output to validate
 */
function validatePlannerOutput(output: PlannerOutput): void {
    const warnings: string[] = [];
    const errors: string[] = [];

    // Basic required fields validation
    if (!output.project_name || output.project_name.trim().length === 0) {
        errors.push('Project name is required');
    }

    if (!output.description || output.description.trim().length === 0) {
        errors.push('Project description is required');
    }

    // Validate tech stack basics
    if (!output.tech_stack.frontend || !output.tech_stack.backend || !output.tech_stack.database) {
        errors.push('Tech stack must include frontend, backend, and database technologies');
    }

    // Basic features validation
    if (!output.features || output.features.length === 0) {
        errors.push('At least one feature is required');
    }

    // Basic database models validation
    if (!output.database_models || output.database_models.length === 0) {
        errors.push('At least one database model is required');
    }

    // Basic API endpoints validation
    if (!output.api_endpoints || output.api_endpoints.length === 0) {
        errors.push('At least one API endpoint is required');
    }

    // Check for authentication requirements (loose check)
    const hasAuthFeatures = output.features.some(f => {
        const featureText = f.name + ' ' + f.description;
        return featureText.toLowerCase().includes('auth') ||
            featureText.toLowerCase().includes('login') ||
            featureText.toLowerCase().includes('user');
    });

    const modelNames = output.database_models.map(m => m.name.toLowerCase());
    const hasUserModel = modelNames.some(name => name.includes('user') || name.includes('account'));

    if (hasAuthFeatures && !hasUserModel) {
        warnings.push('Authentication features detected but no User model found');
    }

    // Basic architecture validation
    if (!output.architecture || output.architecture.trim().length < 20) {
        warnings.push('Architecture section too brief - consider adding more detail');
    }

    // Basic environment validation
    if (!output.environment || output.environment.trim().length < 10) {
        warnings.push('Environment section missing or too brief');
    }

    // Basic deliverables validation
    if (!output.deliverables || output.deliverables.length === 0) {
        warnings.push('No deliverables specified');
    }

    // Basic acceptance criteria validation
    if (!output.acceptance_criteria || output.acceptance_criteria.length === 0) {
        warnings.push('No acceptance criteria specified');
    }

    // Log warnings and errors
    if (warnings.length > 0) {
        console.warn('⚠️ Planner validation warnings:');
        warnings.forEach(warning => console.warn(`   - ${warning}`));
    }

    if (errors.length > 0) {
        console.error('❌ Planner validation errors:');
        errors.forEach(error => console.error(`   - ${error}`));
        throw new Error(`Planner validation failed: ${errors.join('; ')}`);
    }

    console.log('✅ Planner output validation passed');
    if (warnings.length === 0) {
        console.log('🎯 No validation warnings - plan looks good');
    } else {
        console.log(`📝 ${warnings.length} minor warnings - plan is acceptable`);
    }
}

/**
 * Get the current blackboard state for a project
 * @param threadId - Thread ID for the planning session
 * @param resourceId - Resource ID for the project
 * @returns Current blackboard state or null if none exists
 */
export async function getBlackboardState(threadId: string, resourceId: string) {
    try {
        const workingMemory = await sharedBlackboardMemory.getBlackboardWorkingMemory({ 
            threadId, 
            resourceId 
        });
        
        const metadata = await sharedBlackboardMemory.getBlackboardMetadata({ threadId });
        
        return {
            workingMemory,
            metadata,
            hasState: !!workingMemory
        };
    } catch (error) {
        console.error('Failed to get blackboard state:', error);
        return { workingMemory: null, metadata: null, hasState: false };
    }
}

/**
 * Clear blackboard state for a project (useful for starting over)
 * @param threadId - Thread ID for the planning session
 * @param resourceId - Resource ID for the project
 */
export async function clearBlackboardState(threadId: string, resourceId: string) {
    try {
        // Initialize fresh blackboard
        await sharedBlackboardMemory.initializeBlackboard({
            threadId,
            resourceId,
            goal: 'New project'
        });
        console.log('✅ Blackboard state cleared and reinitialized');
    } catch (error) {
        console.error('Failed to clear blackboard state:', error);
        throw error;
    }
}

/**
 * Enhanced planner execution with blackboard memory integration
 * This is the recommended way to use the planner with blackboard memory
 */
export async function executePlannerWithBlackboard(input: Omit<PlannerInput, 'useBlackboard'>) {
    const enhancedInput: PlannerInput = {
        ...input,
        useBlackboard: true,
        threadId: input.threadId || `planning-${Date.now()}`,
        resourceId: input.resourceId || 'default-project'
    };
    
    console.log('🚀 Starting enhanced planner execution with blackboard integration...');
    
    // Check if there's existing state
    const existingState = await getBlackboardState(
        enhancedInput.threadId!, 
        enhancedInput.resourceId!
    );
    
    if (existingState.hasState) {
        console.log('📋 Found existing blackboard state for this project');
        console.log(`   - Tasks: ${existingState.metadata?.tasks.length || 0}`);
        console.log(`   - Artifacts: ${existingState.metadata?.artifacts.length || 0}`);
        console.log(`   - Decisions: ${existingState.metadata?.decisions.length || 0}`);
    }
    
    return await executePlannerAgent(enhancedInput);
}
