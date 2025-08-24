import { Agent } from '@mastra/core/agent';
import { z } from 'zod';
import { getBackendSystemPrompt, getBackendUserPrompt, getBackendErrorAnalysisPrompt } from '../prompts/backend.prompts';
import { backendTools } from '../tools/backend-tools';
import { getBackendModel } from '../utils/model-router';
import { RuntimeContext } from '@mastra/core/runtime-context';
import { type PlannerOutput } from './planner-agent';

// Zod schema for backend code artifacts
const CodeArtifactSchema = z.object({
    type: z.enum(['python', 'text', 'json', 'yaml']).describe('Type of the code artifact'),
    filename: z.string().describe('Name of the file'),
    purpose: z.string().describe('Purpose of the file (e.g., main_fastapi_application, python_dependencies)'),
    dependencies: z.string().optional().describe('Comma-separated list of dependencies'),
    complexity: z.enum(['simple', 'moderate', 'complex']).describe('Complexity level of the code'),
    content: z.string().describe('Complete content of the file')
});

const BackendGenerationSchema = z.object({
    artifacts: z.array(CodeArtifactSchema).describe('Array of code artifacts generated'),
    summary: z.object({
        filesGenerated: z.number().describe('Number of files generated'),
        complexity: z.enum(['simple', 'moderate', 'complex']).describe('Overall complexity assessment'),
        features: z.array(z.string()).describe('List of implemented features'),
        endpoints: z.array(z.string()).describe('List of API endpoints created'),
        dependencies: z.array(z.string()).describe('List of Python dependencies required'),
        nextSteps: z.array(z.string()).describe('Recommended next steps for deployment/testing')
    }).describe('Summary of the generated backend'),
    deployment: z.object({
        command: z.string().describe('Command to run the server'),
        port: z.number().describe('Port the server will run on'),
        healthCheck: z.string().describe('Health check endpoint URL'),
        documentation: z.string().describe('API documentation URL')
    }).describe('Deployment information')
});

export type BackendGenerationOutput = z.infer<typeof BackendGenerationSchema>;
export type CodeArtifact = z.infer<typeof CodeArtifactSchema>;

/**
 * Backend Requirements extracted from planner output
 */
export interface BackendRequirements {
    projectName: string;
    description: string;
    features: string[];
    techStack: {
        backend: string;
        database: string;
    };
    databaseModels: Array<{
        name: string;
        fields: Array<{
            name: string;
            type: string;
            required?: boolean;
            unique?: boolean;
        }>;
        relationships?: Array<{
            type: 'one-to-one' | 'one-to-many' | 'many-to-many';
            target: string;
            description: string;
        }>;
    }>;
    apiEndpoints: Array<{
        method: string;
        path: string;
        purpose: string;
        requestBody?: string;
        responseBody?: string;
    }>;
}

/**
 * Input interface for the Backend Code Generation Agent
 * Now directly accepts PlannerOutput for seamless integration
 */
export interface BackendGenerationInput {
    plannerOutput?: PlannerOutput; // Direct integration with planner
    requirements?: BackendRequirements; // Alternative direct requirements
    modelIdentifier?: string;
    iterationMode?: boolean; // Whether this is an error-fixing iteration
    previousError?: string; // Previous error to fix
    targetFiles?: string[]; // Specific files to focus on
    threadId?: string; // For working memory context
    resourceId?: string; // For working memory context
}



/**
 * Backend Code Generation Agent - Expert Python/FastAPI backend developer
 */
export const backendCodeGenerationAgent = new Agent({
    name: 'Backend Code Generation Agent',
    description: 'Expert Python/FastAPI backend developer that generates robust, scalable backend applications with automatic error detection and fixing capabilities',
    instructions: getBackendSystemPrompt(),
    model: ({ runtimeContext }) => {
        const modelId = (runtimeContext?.get('modelIdentifier') as string) || 'openai:gpt-4o';
        const { model } = getBackendModel(modelId);
        return model;
    },
    tools: backendTools,
    defaultGenerateOptions: ({ runtimeContext }) => {
        const modelId = (runtimeContext?.get('modelIdentifier') as string) || 'openai:gpt-4o';
        const { config } = getBackendModel(modelId);

        return {
            temperature: config.temperature,
            maxTokens: config.maxTokens,
            maxRetries: 3,
            maxSteps: 20, // Increased for complex backend generation
            // experimental_output: BackendGenerationSchema,
            onStepFinish: ({ text, finishReason, usage, toolCalls }) => {
                console.log('Backend Agent Step:', {
                    textLength: text?.length || 0,
                    finishReason,
                    tokensUsed: usage?.totalTokens || 0,
                    toolCallsCount: toolCalls?.length || 0
                });
            }
        };
    }
});

/**
 * Execute the Backend Code Generation Agent with comprehensive error handling
 * @param input - Backend generation input parameters
 * @returns Generated backend code and deployment information
 */
export async function executeBackendCodeGeneration(input: BackendGenerationInput): Promise<BackendGenerationOutput> {
    try {
        // Extract requirements from input
        const requirements = extractRequirements(input);

        // Validate input
        validateBackendInput(requirements);

        // Prepare runtime context
        const runtimeContext = new RuntimeContext();
        if (input.modelIdentifier) {
            runtimeContext.set('modelIdentifier', input.modelIdentifier);
        }
        runtimeContext.set('iterationMode', input.iterationMode || false);
        runtimeContext.set('previousError', input.previousError);
        runtimeContext.set('targetFiles', input.targetFiles);

        // Convert requirements to the format expected by the prompt function
        const promptRequirements = convertToPromptFormat(requirements);

        // Generate the user prompt
        const userPrompt = getBackendUserPrompt(promptRequirements);

        console.log('🚀 Executing Backend Code Generation Agent...');
        console.log(`📝 Project: ${requirements.projectName}`);
        console.log(`🎯 Features: ${requirements.features.length}`);
        console.log(`📊 Models: ${requirements.databaseModels.length}`);
        console.log(`🔗 Endpoints: ${requirements.apiEndpoints.length}`);
        console.log(`🤖 Model: ${input.modelIdentifier || 'openai:gpt-4o'}`);
        console.log(`🔄 Iteration Mode: ${input.iterationMode ? 'Yes' : 'No'}`);

        // Execute the agent
        const response = await backendCodeGenerationAgent.generate(userPrompt, {
            runtimeContext,
            runId: `backend-gen-${Date.now()}`,
            telemetry: {
                isEnabled: true,
                functionId: 'backend-code-generation'
            }
        });

        // Validate the response
        if (!response.object) {
            throw new Error('Backend agent did not return structured output');
        }

        // Parse and validate the output
        const generatedOutput = BackendGenerationSchema.parse(response.object);

        // Post-generation validation and enhancement
        await validateGeneratedCode(generatedOutput);

        console.log('✅ Backend Code Generation completed successfully');
        console.log(`📁 Generated ${generatedOutput.summary.filesGenerated} files`);
        console.log(`🏗️ Complexity: ${generatedOutput.summary.complexity}`);
        console.log(`🔗 Endpoints: ${generatedOutput.summary.endpoints.length}`);
        console.log(`📦 Dependencies: ${generatedOutput.summary.dependencies.length}`);

        return generatedOutput;

    } catch (error) {
        console.error('❌ Backend Code Generation failed:', error);

        if (error instanceof z.ZodError) {
            const errorMessages = error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
            throw new Error(`Backend generation validation failed: ${errorMessages}`);
        }

        if (error instanceof Error) {
            throw new Error(`Backend generation failed: ${error.message}`);
        }

        throw new Error('Unknown error occurred during backend generation');
    }
}

/**
 * Execute error analysis and fixing iteration
 * @param errorLog - The error log to analyze
 * @param currentCode - Current code that has errors
 * @param context - Additional context about the error
 * @returns Fixed code artifacts
 */
export async function executeBackendErrorFix(
    errorLog: string,
    currentCode: CodeArtifact[],
    context?: {
        modelIdentifier?: string;
        maxIterations?: number;
    }
): Promise<BackendGenerationOutput> {
    try {
        console.log('🔧 Starting Backend Error Fix iteration...');
        console.log(`📋 Analyzing error in ${currentCode.length} files`);

        // Prepare runtime context for error fixing
        const runtimeContext = new RuntimeContext();
        if (context?.modelIdentifier) {
            runtimeContext.set('modelIdentifier', context.modelIdentifier);
        }
        runtimeContext.set('errorFixingMode', true);
        runtimeContext.set('maxIterations', context?.maxIterations || 3);

        // Create error analysis prompt
        const mainFile = currentCode.find(artifact => artifact.filename === 'app.py');
        const errorAnalysisPrompt = getBackendErrorAnalysisPrompt(
            errorLog,
            mainFile?.content || ''
        );

        // Execute error analysis and fixing
        const response = await backendCodeGenerationAgent.generate(errorAnalysisPrompt, {
            runtimeContext,
            runId: `backend-error-fix-${Date.now()}`,
            telemetry: {
                isEnabled: true,
                functionId: 'backend-error-fixing'
            }
        });

        if (!response.object) {
            throw new Error('Backend agent did not return error fix output');
        }

        const fixedOutput = BackendGenerationSchema.parse(response.object);

        console.log('✅ Backend Error Fix completed');
        console.log(`🔧 Fixed ${fixedOutput.summary.filesGenerated} files`);

        return fixedOutput;

    } catch (error) {
        console.error('❌ Backend Error Fix failed:', error);
        throw new Error(`Error fixing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

/**
 * Extract requirements from input (either from plannerOutput or direct requirements)
 * @param input - Backend generation input
 * @returns Backend requirements
 */
function extractRequirements(input: BackendGenerationInput): BackendRequirements {
    if (input.requirements) {
        return input.requirements;
    }

    if (input.plannerOutput) {
        return {
            projectName: input.plannerOutput.project_name,
            description: input.plannerOutput.description,
            features: input.plannerOutput.features.map(feature => feature.name),
            techStack: {
                backend: input.plannerOutput.tech_stack.backend,
                database: "MongoDB" // Force MongoDB usage - no other databases allowed
            },
            databaseModels: input.plannerOutput.database_models.map(model => ({
                name: model.name,
                fields: JSON.parse(model.fields), // Assuming fields is a JSON string that needs parsing
                relationships: model.relationships ? JSON.parse(model.relationships) : undefined // Parse relationships if it's a JSON string
            })),
            apiEndpoints: input.plannerOutput.api_endpoints
        };
    }

    throw new Error('Either plannerOutput or requirements must be provided');
}

/**
 * Convert BackendRequirements to the format expected by the prompt function
 * @param requirements - Backend requirements
 * @returns Requirements in prompt format
 */
function convertToPromptFormat(requirements: BackendRequirements): {
    projectName: string;
    description: string;
    features: string[];
    techStack: {
        backend: string;
        database: string;
    };
    databaseModels: Array<{
        name: string;
        fields: Array<{
            name: string;
            type: string;
            required: boolean;
        }>;
    }>;
    apiEndpoints: Array<{
        method: string;
        path: string;
        purpose: string;
    }>;
} {
    return {
        projectName: requirements.projectName,
        description: requirements.description,
        features: requirements.features,
        techStack: requirements.techStack,
        databaseModels: requirements.databaseModels.map(model => ({
            name: model.name,
            fields: model.fields.map(field => ({
                name: field.name,
                type: field.type,
                required: field.required ?? false // Default to false if undefined
            }))
        })),
        apiEndpoints: requirements.apiEndpoints.map(endpoint => ({
            method: endpoint.method,
            path: endpoint.path,
            purpose: endpoint.purpose
        }))
    };
}

/**
 * Validate backend generation input
 * @param requirements - Requirements to validate
 */
function validateBackendInput(requirements: BackendRequirements): void {
    if (!requirements.projectName || requirements.projectName.trim().length === 0) {
        throw new Error('Project name is required');
    }

    if (!requirements.description || requirements.description.trim().length === 0) {
        throw new Error('Project description is required');
    }

    if (!requirements.features || requirements.features.length === 0) {
        throw new Error('At least one feature is required');
    }

    if (!requirements.databaseModels || requirements.databaseModels.length === 0) {
        throw new Error('At least one database model is required');
    }

    if (!requirements.apiEndpoints || requirements.apiEndpoints.length === 0) {
        throw new Error('At least one API endpoint is required');
    }

    // Validate database models
    requirements.databaseModels.forEach((model: any, index: number) => {
        if (!model.name || model.name.trim().length === 0) {
            throw new Error(`Database model ${index + 1} must have a name`);
        }

        if (!model.fields || model.fields.length === 0) {
            throw new Error(`Database model ${model.name} must have at least one field`);
        }

        model.fields.forEach((field: any, fieldIndex: number) => {
            if (!field.name || field.name.trim().length === 0) {
                throw new Error(`Field ${fieldIndex + 1} in model ${model.name} must have a name`);
            }

            if (!field.type || field.type.trim().length === 0) {
                throw new Error(`Field ${field.name} in model ${model.name} must have a type`);
            }
        });
    });

    // Validate API endpoints
    requirements.apiEndpoints.forEach((endpoint: any, index: number) => {
        if (!endpoint.method || !['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].includes(endpoint.method.toUpperCase())) {
            throw new Error(`API endpoint ${index + 1} must have a valid HTTP method`);
        }

        if (!endpoint.path || endpoint.path.trim().length === 0) {
            throw new Error(`API endpoint ${index + 1} must have a path`);
        }

        if (!endpoint.purpose || endpoint.purpose.trim().length === 0) {
            throw new Error(`API endpoint ${index + 1} must have a purpose description`);
        }
    });
}

/**
 * Validate generated code for common issues
 * @param output - Generated backend output to validate
 */
async function validateGeneratedCode(output: BackendGenerationOutput): Promise<void> {
    console.log('🔍 Validating generated backend code...');

    // Check if main application file exists
    const appFile = output.artifacts.find(artifact => artifact.filename === 'app.py');
    if (!appFile) {
        throw new Error('Main application file (app.py) was not generated');
    }

    // Check if requirements.txt exists
    const requirementsFile = output.artifacts.find(artifact => artifact.filename === 'requirements.txt');
    if (!requirementsFile) {
        throw new Error('Requirements file (requirements.txt) was not generated');
    }

    // Validate that all required endpoints are mentioned in the summary
    if (output.summary.endpoints.length === 0) {
        console.warn('⚠️ No API endpoints found in summary');
    }

    // Validate that dependencies are specified
    if (output.summary.dependencies.length === 0) {
        console.warn('⚠️ No dependencies found in summary');
    }

    // Check for basic FastAPI patterns in app.py
    const appContent = appFile.content.toLowerCase();
    if (!appContent.includes('fastapi')) {
        console.warn('⚠️ FastAPI import not found in main application file');
    }

    if (!appContent.includes('app = fastapi')) {
        console.warn('⚠️ FastAPI app instance not found in main application file');
    }

    console.log('✅ Code validation completed');
}

/**
 * Utility function to extract code artifacts from agent response
 * @param responseText - Raw response text from the agent
 * @returns Parsed code artifacts
 */
export function extractCodeArtifacts(responseText: string): CodeArtifact[] {
    const artifacts: CodeArtifact[] = [];

    // Regex to match codeartifact XML tags
    const artifactRegex = /<codeartifact\s+([^>]+)>([\s\S]*?)<\/codeartifact>/g;

    let match: RegExpExecArray | null;
    while ((match = artifactRegex.exec(responseText)) !== null) {
        const attributesStr = match[1];
        const content = match[2].trim();

        // Parse attributes
        const attributes: Record<string, string> = {};
        const attrRegex = /(\w+)="([^"]+)"/g;
        let attrMatch: RegExpExecArray | null;
        while ((attrMatch = attrRegex.exec(attributesStr)) !== null) {
            attributes[attrMatch[1]] = attrMatch[2];
        }

        // Create artifact object
        const artifact: CodeArtifact = {
            type: (attributes.type as 'python' | 'text' | 'json' | 'yaml') || 'text',
            filename: attributes.filename || 'unknown',
            purpose: attributes.purpose || 'unknown',
            dependencies: attributes.dependencies,
            complexity: (attributes.complexity as 'simple' | 'moderate' | 'complex') || 'simple',
            content
        };

        artifacts.push(artifact);
    }

    return artifacts;
}

/**
 * Utility function to assess backend complexity based on requirements
 * @param requirements - Backend requirements
 * @returns Complexity assessment
 */
export function assessBackendComplexity(requirements: BackendRequirements): 'simple' | 'moderate' | 'complex' {
    const endpointCount = requirements.apiEndpoints.length;
    const modelCount = requirements.databaseModels.length;
    const featureCount = requirements.features.length;

    // Calculate complexity score
    let complexityScore = 0;
    complexityScore += endpointCount * 1;
    complexityScore += modelCount * 2;
    complexityScore += featureCount * 1;

    // Check for complex features
    const complexFeatures = ['authentication', 'authorization', 'file upload', 'real-time', 'websocket', 'payment'];
    const hasComplexFeatures = requirements.features.some((feature: string) =>
        complexFeatures.some(complex => feature.toLowerCase().includes(complex))
    );

    if (hasComplexFeatures) {
        complexityScore += 5;
    }

    // Determine complexity level
    if (complexityScore <= 5) {
        return 'simple';
    } else if (complexityScore <= 12) {
        return 'moderate';
    } else {
        return 'complex';
    }
}