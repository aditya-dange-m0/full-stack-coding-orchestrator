import { Agent } from '@mastra/core/agent';
import { z } from 'zod';
import { getPlannerModel } from '../utils/model-router';
import { getPlannerSystemPrompt, getPlannerUserPrompt, getPlannerRefinementPrompt } from '../prompts/planner.prompts';

// Balanced Zod schemas - structured outside, descriptive contracts inside
const DatabaseModelSchema = z.object({
    name: z.string().describe('Model name'),
    collection: z.string().describe('MongoDB collection name'),
    fields: z.string().describe('Fields in JSON: array of {name, type (string|number|boolean|ObjectId|Date|array|object), required, optional validation, default, index, unique, reference}'),
    relationships: z.string().optional().describe('Model relationships in JSON: array of {type (one-to-one|one-to-many|many-to-many), model, description}'),
    business_rules: z.array(z.string()).optional().describe('Business logic rules for this model')
});

const ApiEndpointSchema = z.object({
    method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']).describe('HTTP method'),
    path: z.string().describe('API endpoint path'),
    purpose: z.string().describe('What this endpoint does'),
    auth_required: z.boolean().describe('Whether authentication is required'),
    details: z.string().optional().describe('Endpoint details in JSON: {request_schema, response_schema, validation_rules, error_responses, rate_limiting, module}')
});

const FeatureSchema = z.object({
    name: z.string().describe('Feature name'),
    description: z.string().describe('Detailed feature description'),
    priority: z.enum(['high', 'medium', 'low']).describe('Feature priority'),
    complexity: z.enum(['simple', 'moderate', 'complex']).describe('Implementation complexity'),
    details: z.string().optional().describe('Feature details in JSON: {dependencies, user_stories, acceptance_criteria}')
});

const TechStackSchema = z.object({
    frontend: z.string().describe('Frontend framework'),
    backend: z.string().describe('Backend framework'),
    database: z.string().describe('Database technology'),
    additional: z.string().optional().describe('Additional tech in JSON: {authentication, styling, state_management, testing_frameworks}')
});


export const PlannerOutputSchema = z.object({
    project_name: z.string().describe('Short, descriptive project name'),
    description: z.string().describe('Brief description of the project'),

    // Enhanced feature planning
    features: z.array(FeatureSchema).describe('Detailed feature specifications with priorities and dependencies'),

    // Technology stack with more details
    tech_stack: TechStackSchema.describe('Comprehensive technology stack'),

    // Enhanced database design
    database_models: z.array(DatabaseModelSchema).describe('Database models with relationships and business rules'),

    // Enhanced API planning
    api_endpoints: z.array(ApiEndpointSchema).describe('API endpoints with authentication and validation details'),

    // Architecture and organization (flattened for LLM simplicity)
    architecture: z.string().describe('Architecture plan in JSON: {patterns: [Repository, Service Layer, etc.], principles: [architectural principles], module_structure: {backend_modules: [{name, purpose, files, dependencies}], frontend_structure: [{folder, purpose, files}]}, data_flow: [description of data flow]}'),

    // Environment and configuration (flattened for LLM simplicity)
    environment: z.string().describe('Environment config in JSON: {variables: [{name, purpose, required, default}], configuration: [config files needed]}'),

    // Implementation planning (flattened for LLM simplicity)
    implementation: z.string().describe('Implementation roadmap in JSON: {phases: [{name, description, features, tasks, dependencies, estimated_time, success_criteria}], critical_path: [blocking items], risk_factors: [risks and mitigations]}'),

    // User preferences for interactive planning (optional)
    user_preferences: z.string().optional().describe('User preferences and feedback in JSON: {changes_requested: [specific changes], priorities: [priority adjustments], additional_features: [new features], concerns: [user concerns], approval_status: "pending" | "approved" | "needs_changes"}'),

    // Legacy fields for backward compatibility
    deliverables: z.array(z.string()).describe('Project deliverables'),
    acceptance_criteria: z.array(z.string()).describe('Overall project acceptance criteria')
});

// Union schema for planner responses (either clarification request or full plan)
export const PlannerResponseSchema =
    z.object({
        type: z.literal('complete_plan'),
        data: PlannerOutputSchema
    })

export type PlannerOutput = z.infer<typeof PlannerOutputSchema>;
export type PlannerResponse = z.infer<typeof PlannerResponseSchema>;

/**
 * Input interface for the Planner Agent - With Interactive Support
 */
export interface PlannerInput {
    prompt: string;
    template: string;
    modelIdentifier?: string;
    previousPlan?: PlannerOutput; // For refinement iterations
    userFeedback?: string; // User feedback on previous plan
    threadId?: string; // For working memory persistence
    resourceId?: string; // For working memory persistence
}

/**
 * Planner Agent - Creates comprehensive project plans for full-stack applications
 */
export const plannerAgent = new Agent({
    name: 'Planner Agent',
    description: 'Authoritative planning agent that creates comprehensive project plans for full-stack applications',
    instructions: getPlannerSystemPrompt(),
    model: ({ runtimeContext }) => {
        const modelId = (runtimeContext?.get('modelIdentifier') as string) || 'openai:gpt-4o';
        const { model } = getPlannerModel(modelId);
        return model;
    },
    memory: new (await import('@mastra/memory')).Memory({
        options: {
            workingMemory: {
                enabled: true,
                scope: 'thread',
                template: `# Planning Session Context

## Current Project
- **Project Name**: 
- **User Request**: 
- **Project Type**: 
- **Planning Status**: initial | refined | approved

## User Preferences & Feedback
- **Previous Feedback**: 
- **Requested Changes**: 
- **Priority Adjustments**: 
- **Additional Features**: 
- **Concerns Raised**: 

## Planning History
- **Initial Plan Created**: 
- **Refinement Iterations**: 
- **Key Decisions Made**: 

## Technical Context
- **Complexity Level**: 
- **Authentication Required**: 
- **Main Business Entities**: 
- **Special Requirements**: 
`
            }
        }
    }),
    defaultGenerateOptions: ({ runtimeContext }) => {
        const modelId = (runtimeContext?.get('modelIdentifier') as string) || 'openai:gpt-4o';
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
 * Execute the Planner Agent - Simplified and Direct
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
        const runtimeContext = new (await import('@mastra/core/runtime-context')).RuntimeContext();
        if (input.modelIdentifier) {
            runtimeContext.set('modelIdentifier', input.modelIdentifier);
        }

        // Generate comprehensive user prompt (with refinement support)
        const userPrompt = input.previousPlan && input.userFeedback 
            ? getPlannerRefinementPrompt(input.prompt, input.template, input.previousPlan, input.userFeedback)
            : getPlannerUserPrompt(input.prompt, input.template);

        console.log('🎯 Executing Planner Agent...');
        console.log(`📝 Prompt: ${input.prompt}`);
        console.log(`📋 Template: ${input.template}`);
        console.log(`🤖 Model: ${input.modelIdentifier || 'openai:gpt-4o'}`);
        if (input.previousPlan) {
            console.log(`🔄 Refining previous plan based on user feedback`);
        }

        // Setup memory context for interactive planning
        const memoryOptions = input.threadId ? {
            memory: {
                thread: { id: input.threadId },
                resource: input.resourceId || 'planner-user'
            }
        } : {};

        // Execute the agent (structured output is predefined in defaultGenerateOptions)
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
 * Validate planner output for business logic consistency and architectural soundness
 * @param output - Planner output to validate
 */
function validatePlannerOutput(output: PlannerOutput): void {
    const warnings: string[] = [];
    const errors: string[] = [];

    // Check if database models support the planned features
    const modelNames = output.database_models.map(m => m.name.toLowerCase());
    const hasUserModel = modelNames.some(name => name.includes('user') || name.includes('account'));

    // Check for authentication requirements (handle both old and new schema)
    const hasAuthFeatures = Array.isArray(output.features) && output.features.some(f => {
        const featureText = typeof f === 'string' ? f : f.name + ' ' + f.description;
        return featureText.toLowerCase().includes('auth') ||
            featureText.toLowerCase().includes('login') ||
            featureText.toLowerCase().includes('register') ||
            featureText.toLowerCase().includes('user');
    });

    const hasAuthEndpoints = output.api_endpoints.some(e =>
        e.path.toLowerCase().includes('auth') ||
        e.path.toLowerCase().includes('login') ||
        e.path.toLowerCase().includes('register') ||
        e.path.toLowerCase().includes('user')
    );

    if (hasAuthFeatures && !hasUserModel) {
        warnings.push('Authentication features detected but no User model found');
    }

    if (hasAuthFeatures && !hasAuthEndpoints) {
        warnings.push('Authentication features detected but no auth endpoints planned');
    }

    // Check for proper CRUD coverage
    const methods = output.api_endpoints.map(e => e.method.toUpperCase());
    const hasBasicCrud = ['GET', 'POST'].every(method => methods.includes(method));
    const hasFullCrud = ['GET', 'POST', 'PUT', 'DELETE'].every(method => methods.includes(method));

    if (!hasBasicCrud) {
        warnings.push('Basic CRUD operations (GET, POST) not fully covered in API endpoints');
    }

    if (!hasFullCrud && output.features.some(f => {
        const featureText = typeof f === 'string' ? f : f.name + ' ' + f.description;
        return featureText.toLowerCase().includes('crud');
    })) {
        warnings.push('Full CRUD operations requested but not all HTTP methods planned');
    }

    // Validate database model completeness (flattened schema)
    output.database_models.forEach(model => {
        if (typeof model.fields === 'string') {
            const fieldsText = model.fields.toLowerCase();
            const hasId = fieldsText.includes('id') || fieldsText.includes('_id');
            const hasTimestamp = fieldsText.includes('created') || fieldsText.includes('updated') || fieldsText.includes('timestamp');

            if (!hasId) {
                warnings.push(`Model ${model.name} missing ID field in fields specification`);
            }

            if (!hasTimestamp) {
                warnings.push(`Model ${model.name} missing timestamp fields (created_at, updated_at) in specification`);
            }
        }
    });

    // Validate tech stack
    if (!output.tech_stack.frontend || !output.tech_stack.backend || !output.tech_stack.database) {
        errors.push('Tech stack must include frontend, backend, and database technologies');
    }

    // Validate project name
    if (!output.project_name || output.project_name.trim().length === 0) {
        errors.push('Project name is required');
    }

    // Validate features are specific and actionable (handle both old and new schema)
    const vagueFeatures = output.features.filter(f => {
        const featureText = typeof f === 'string' ? f : f.description;
        return featureText.toLowerCase().includes('modern') ||
            featureText.toLowerCase().includes('nice') ||
            featureText.toLowerCase().includes('good') ||
            featureText.length < 20;
    });

    if (vagueFeatures.length > 0) {
        const vagueTexts = vagueFeatures.map(f => typeof f === 'string' ? f : f.name);
        warnings.push(`Some features are too vague: ${vagueTexts.join(', ')}`);
    }

    // Validate new schema features have priorities and complexity
    if (output.features.length > 0 && typeof output.features[0] === 'object') {
        const featuresWithoutPriority = output.features.filter(f =>
            typeof f === 'object' && !f.priority
        );
        if (featuresWithoutPriority.length > 0) {
            warnings.push('Some features missing priority levels');
        }
    }

    // Check for architectural consistency and completeness (flattened schema)
    if (output.architecture) {
        if (typeof output.architecture === 'string' && output.architecture.length < 50) {
            warnings.push('Architecture section too brief - needs more detail');
        }
        
        if (typeof output.architecture === 'string' && !output.architecture.includes('patterns')) {
            warnings.push('Architecture section missing architectural patterns');
        }
        
        if (typeof output.architecture === 'string' && !output.architecture.includes('module_structure')) {
            warnings.push('Architecture section missing module structure planning');
        }
    }



    // Check implementation planning (flattened schema)
    if (output.implementation) {
        if (typeof output.implementation === 'string' && output.implementation.length < 100) {
            warnings.push('Implementation section too brief - needs detailed phases');
        }
        
        if (typeof output.implementation === 'string' && !output.implementation.includes('phases')) {
            warnings.push('Implementation section missing phase planning');
        }
        
        if (typeof output.implementation === 'string' && !output.implementation.includes('estimated_time')) {
            warnings.push('Implementation phases missing time estimates');
        }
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
        console.log('🎯 No architectural warnings - excellent planning quality');
    }
}
