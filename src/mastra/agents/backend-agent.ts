import { Agent } from '@mastra/core/agent';
import { z } from 'zod';
import { getBackendSystemPrompt, getBackendUserPrompt, getBackendErrorAnalysisPrompt } from '../prompts/backend.prompts';
import { backendTools } from '../tools/backend-tools';
import { getBackendModel } from '../utils/model-router';
import { RuntimeContext } from '@mastra/core/runtime-context';
import { type PlannerOutput } from './planner-agent';
import { BlackboardMemoryV2 } from '../memory/blackboard-memory-v2';
import { createBlackboardTools } from '../memory/blackboard-tools-v2';
import { sharedBlackboardMemory, sharedBlackboardTools } from '../memory/shared-blackboard';
import { LibSQLStore } from '@mastra/libsql';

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
    }).describe('Summary of the generated backend')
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
 * Now reads from blackboard memory instead of direct requirements
 */
export interface BackendGenerationInput {
    threadId: string; // Required - must match planner's thread
    resourceId: string; // Required - must match planner's resource
    modelIdentifier?: string;
    iterationMode?: boolean; // Whether this is an error-fixing iteration
    previousError?: string; // Previous error to fix
    targetFiles?: string[]; // Specific files to focus on
    forceRegenerate?: boolean; // Force regeneration even if already done
}

// Using shared blackboard memory imported from ../memory/shared-blackboard
// No need for local memory instance - using shared memory for all agents

/**
 * Get blackboard state for backend agent
 */
async function getBackendBlackboardState(threadId: string, resourceId: string) {
    try {
        const workingMemory = await sharedBlackboardMemory.getBlackboardWorkingMemory({ 
            threadId, 
            resourceId 
        });
        
        console.log('🔍 DEBUG: Raw working memory from getBlackboardWorkingMemory:', JSON.stringify(workingMemory, null, 2));
        
        const metadata = await sharedBlackboardMemory.getBlackboardMetadata({ threadId });
        
        return {
            workingMemory,
            metadata,
            hasState: !!workingMemory
        };
    } catch (error) {
        console.error('Failed to get backend blackboard state:', error);
        return { workingMemory: null, metadata: null, hasState: false };
    }
}

/**
 * Update backend agent status in blackboard
 */
async function updateBackendAgentStatus(
    threadId: string, 
    resourceId: string, 
    status: 'idle' | 'working' | 'blocked' | 'done'
) {
    try {
        const workingMemory = await sharedBlackboardMemory.getBlackboardWorkingMemory({ 
            threadId, 
            resourceId 
        });
        
        const agentStatuses = (workingMemory as any)?.agentStatuses || [];
        
        const agentStatus = {
            agent: 'backend' as const,
            status,
            lastUpdate: new Date().toISOString(),
            taskCounts: {},
            currentTask: undefined
        };
        
        const existingIndex = agentStatuses.findIndex((s: any) => s.agent === 'backend');
        
        if (existingIndex >= 0) {
            agentStatuses[existingIndex] = agentStatus;
        } else {
            agentStatuses.push(agentStatus);
        }
        
        await sharedBlackboardMemory.updateBlackboardWorkingMemory({
            threadId,
            resourceId,
            update: { agentStatuses },
            updatedBy: 'backend',
        });
    } catch (error) {
        console.error('Failed to update backend agent status:', error);
    }
}

/**
 * Store backend artifacts in blackboard memory
 */
async function storeBackendArtifactsInBlackboard(
    output: BackendGenerationOutput,
    threadId: string,
    resourceId: string
) {
    try {
        // Store each code artifact
        for (const artifact of output.artifacts) {
            const artifactId = `backend-${artifact.filename}-${Date.now()}`;
            
            await sharedBlackboardMemory.addArtifact({
                threadId,
                resourceId,
                artifact: {
                    id: artifactId,
                    agent: 'backend',
                    kind: 'code',
                    title: artifact.filename,
                    summary: artifact.purpose,
                    path: `./backend/${artifact.filename}`,
                    contentHash: generateContentHash(artifact.content),
                    links: [],
                    createdAt: new Date().toISOString(),
                },
                updatedBy: 'backend',
            });
        }

        // Record a decision about the backend implementation
        await sharedBlackboardMemory.addDecision({
            threadId,
            resourceId,
            decision: {
                id: `backend-implementation-${Date.now()}`,
                madeBy: 'backend',
                summary: `Implemented backend with ${output.summary.filesGenerated} files and ${output.summary.endpoints.length} endpoints`,
                rationale: `Generated ${output.summary.complexity} complexity backend using best practices`,
                timestamp: new Date().toISOString(),
                context: `Features: ${output.summary.features.join(', ')}`,
            },
            updatedBy: 'backend',
        });

        // Update working memory with backend completion status
        await sharedBlackboardMemory.updateBlackboardWorkingMemory({
            threadId,
            resourceId,
            update: {
                recentDecisions: [`Backend implementation completed with ${output.summary.filesGenerated} files`]
            },
            updatedBy: 'backend',
        });

        console.log('✅ Successfully stored backend artifacts in blackboard');
    } catch (error) {
        console.error('❌ Failed to store backend artifacts:', error);
        throw error;
    }
}

/**
 * Simple content hash generator
 */
function generateContentHash(content: string): string {
    // Simple hash for content identification
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
        const char = content.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16);
}

/**
 * Read plan from blackboard memory and convert to backend requirements
 */
async function readPlanFromBlackboard(threadId: string, resourceId: string): Promise<BackendRequirements> {
    const blackboardState = await getBackendBlackboardState(threadId, resourceId);
    
    if (!blackboardState.hasState || !blackboardState.workingMemory?.plan) {
        throw new Error('No plan found in blackboard memory. Please run the planner first.');
    }
    
    const plan = blackboardState.workingMemory.plan;
    const goal = blackboardState.workingMemory.goal || 'Backend Development';
    
    console.log('🔍 DEBUG: Full plan structure:', JSON.stringify(plan, null, 2));
    
    // Convert blackboard plan to backend requirements
    const requirements: BackendRequirements = {
        projectName: goal.split(' ').slice(0, 3).join(' '), // Use first 3 words of goal as project name
        description: plan.highLevel || goal,
        features: [
            ...(plan.backend?.services || []),
            ...(plan.backend?.dataModels || []),
        ],
        techStack: {
            backend: plan.backend?.techStack?.[0] || 'FastAPI',
            database: 'MongoDB' // Default database
        },
        databaseModels: (plan.backend?.dataModels || []).map(modelName => ({
            name: modelName,
            fields: [
                { name: 'id', type: 'ObjectId', required: true, unique: true },
                { name: 'created_at', type: 'datetime', required: true },
                { name: 'updated_at', type: 'datetime', required: true }
            ]
        })),
        apiEndpoints: (plan.backend?.endpoints || []).map(endpoint => {
            const [method, path] = endpoint.split(' ');
            return {
                method: method || 'GET',
                path: path || '/api/default',
                purpose: `Handle ${method} requests for ${path}`,
                requestBody: method === 'POST' || method === 'PUT' ? 'JSON body' : undefined,
                responseBody: 'JSON response'
            };
        })
    };
    
    console.log('📋 Successfully read plan from blackboard:', {
        projectName: requirements.projectName,
        features: requirements.features.length,
        models: requirements.databaseModels.length,
        endpoints: requirements.apiEndpoints.length
    });
    
    return requirements;
}

/**
 * Enhanced backend execution with blackboard memory integration
 */
export async function executeBackendWithBlackboard(input: BackendGenerationInput) {
    const enhancedInput: BackendGenerationInput = {
        ...input,
        threadId: input.threadId || `backend-${Date.now()}`,
        resourceId: input.resourceId || 'default-project'
    };
    
    console.log('🚀 Starting enhanced backend execution with blackboard integration...');
    
    // Check if there's existing state
    const existingState = await getBackendBlackboardState(
        enhancedInput.threadId!, 
        enhancedInput.resourceId!
    );
    
    if (existingState.hasState) {
        console.log('📋 Found existing blackboard state for this project');
        console.log(`   - Total tasks: ${existingState.metadata?.tasks.length || 0}`);
        console.log(`   - Backend tasks: ${existingState.metadata?.tasks.filter(t => t.agent === 'backend').length || 0}`);
        console.log(`   - Artifacts: ${existingState.metadata?.artifacts.length || 0}`);
        console.log(`   - Goal: ${existingState.workingMemory?.goal || 'Not set'}`);
    }
    
    return await executeBackendCodeGeneration(enhancedInput);
}

/**
 * Get backend blackboard state (exported for external use)
 */
export async function getBackendBlackboardStateExternal(threadId: string, resourceId: string) {
    return await getBackendBlackboardState(threadId, resourceId);
}



/**
 * Backend Code Generation Agent - Expert Python/FastAPI backend developer
 */
export const backendCodeGenerationAgent = new Agent({
    name: 'Backend Code Generation Agent',
    description: 'Expert Python/FastAPI backend developer with blackboard memory integration for collaborative development',
    instructions: getBackendSystemPrompt(),
    model: ({ runtimeContext }) => {
        const modelId = 'openai:gpt-4o'; // Default model for now
        const { model } = getBackendModel(modelId);
        return model;
    },
    memory: sharedBlackboardMemory,
    tools: {
        // Add original backend tools
        ...backendTools,
        // Add blackboard tools for collaboration
        ...sharedBlackboardTools
    },
    defaultGenerateOptions: ({ runtimeContext }) => {
        const modelId = 'openai:gpt-4o'; // Default model for now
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
        console.log('🚀 BACKEND DEBUG: Starting backend code generation with blackboard integration...');
        console.log('📥 BACKEND DEBUG: Input received:', JSON.stringify(input, null, 2));
        
        const { threadId, resourceId } = input;
        
        console.log(`🧠 Thread ID: ${threadId}`);
        console.log(`📁 Resource ID: ${resourceId}`);
        
        // Check if backend work is already done (unless forced)
        const blackboardState = await getBackendBlackboardState(threadId, resourceId);
        if (!input.forceRegenerate && blackboardState.hasState) {
            const backendArtifacts = blackboardState.metadata?.artifacts.filter(a => a.agent === 'backend') || [];
            if (backendArtifacts.length > 0) {
                console.log('✅ Backend artifacts already exist. Use forceRegenerate=true to regenerate.');
                console.log(`   Found ${backendArtifacts.length} existing artifacts`);
                // Return mock output since artifacts already exist
                return {
                    artifacts: [],
                    summary: {
                        filesGenerated: backendArtifacts.length,
                        complexity: 'moderate' as const,
                        features: [],
                        endpoints: [],
                        dependencies: [],
                        nextSteps: ['Backend already implemented']
                    }
                };
            }
        }
        
        // Update backend agent status to working
        await updateBackendAgentStatus(threadId, resourceId, 'working');
        
        // Read plan from blackboard memory
        console.log('🔍 BACKEND DEBUG: Reading plan from blackboard memory...');
        const requirements = await readPlanFromBlackboard(threadId, resourceId);
        console.log('✅ BACKEND DEBUG: Plan extracted from blackboard:', JSON.stringify(requirements, null, 2));

        // Validate input
        console.log('🔍 BACKEND DEBUG: Validating backend input...');
        validateBackendInput(requirements);
        console.log('✅ BACKEND DEBUG: Input validation passed');

        // Prepare runtime context
        console.log('🔍 BACKEND DEBUG: Preparing runtime context...');
        const runtimeContext = new RuntimeContext();
        if (input.modelIdentifier) {
            runtimeContext.set('modelIdentifier', input.modelIdentifier);
        }
        runtimeContext.set('iterationMode', input.iterationMode || false);
        runtimeContext.set('previousError', input.previousError);
        runtimeContext.set('targetFiles', input.targetFiles);
        console.log('✅ BACKEND DEBUG: Runtime context prepared');

        // Convert requirements to the format expected by the prompt function
        console.log('🔍 BACKEND DEBUG: Converting requirements to prompt format...');
        const promptRequirements = convertToPromptFormat(requirements);
        console.log('✅ BACKEND DEBUG: Prompt requirements:', JSON.stringify(promptRequirements, null, 2));

        // Generate the user prompt
        console.log('🔍 BACKEND DEBUG: Generating user prompt...');
        const userPrompt = getBackendUserPrompt(promptRequirements);
        console.log('✅ BACKEND DEBUG: User prompt generated');
        
        console.log('📝 DEBUGGING: Generated User Prompt');
        console.log('=====================================');
        console.log(userPrompt);
        console.log('=====================================');

        console.log('🚀 Executing Backend Code Generation Agent...');
        console.log(`📝 Project: ${requirements.projectName}`);
        console.log(`🎯 Features: ${requirements.features.length}`);
        console.log(`📊 Models: ${requirements.databaseModels.length}`);
        console.log(`🔗 Endpoints: ${requirements.apiEndpoints.length}`);
        console.log(`🤖 Model: ${input.modelIdentifier || 'openai:gpt-4o'}`);
        console.log(`🔄 Iteration Mode: ${input.iterationMode ? 'Yes' : 'No'}`);

        // Execute the agent
        console.log('🔍 BACKEND DEBUG: About to call backendCodeGenerationAgent.generate...');
        const response = await backendCodeGenerationAgent.generate(userPrompt, {
            runtimeContext,
            runId: `backend-gen-${Date.now()}`,
            telemetry: {
                isEnabled: true,
                functionId: 'backend-code-generation'
            }
        });
        console.log('✅ BACKEND DEBUG: Agent generate call completed');

        // COMPREHENSIVE LOGGING FOR DEBUGGING
        console.log('🔍 DEBUGGING: Agent Response Analysis');
        console.log('=====================================');
        console.log(`📄 Response has object: ${!!response.object}`);
        console.log(`📄 Response has text: ${!!response.text}`);
        console.log(`📄 Response text length: ${response.text?.length || 0}`);
        console.log(`📄 Response steps: ${response.steps?.length || 0}`);
        console.log(`📄 Response usage: ${JSON.stringify(response.usage) || 'none'}`);
        
        if (response.text) {
            console.log('📝 Response text preview (first 1000 chars):');
            console.log('---');
            console.log(response.text.substring(0, 1000));
            console.log('---');
            console.log('📝 Response text preview (last 500 chars):');
            console.log('---');
            console.log(response.text.substring(Math.max(0, response.text.length - 500)));
            console.log('---');
        }
        
        if (response.object) {
            console.log('📦 Response object keys:', Object.keys(response.object));
            console.log('📦 Response object:', JSON.stringify(response.object, null, 2));
        }

        if (response.steps && response.steps.length > 0) {
            console.log('📋 Response steps:');
            response.steps.forEach((step, index) => {
                console.log(`  Step ${index + 1}:`, {
                    text: step.text?.substring(0, 100) + '...',
                    toolCalls: step.toolCalls?.length || 0,
                    finishReason: step.finishReason
                });
            });
        }
        console.log('=====================================');

        // Check if we have structured object output
        let generatedOutput: BackendGenerationOutput;
        
        if (response.object) {
            console.log('✅ Using structured object output');
            // Parse and validate the structured output
            generatedOutput = BackendGenerationSchema.parse(response.object);
        } else if (response.text) {
            // Priority 1: Check for artifacts from tool results (createFileInSandbox)
            let artifacts: CodeArtifact[] = [];
            
            if (response.steps && response.steps.length > 0) {
                console.log(`🔧 BACKEND DEBUG: Checking ${response.steps.length} steps for tool results`);
                
                for (const step of response.steps) {
                    if (step.toolCalls && step.toolCalls.length > 0) {
                        for (const toolCall of step.toolCalls) {
                            if (toolCall.toolName === 'createFileInSandbox') {
                                const args = toolCall.args;
                                if (args.filename && args.content) {
                                    console.log(`� BACKEND DEBUG: Found tool-created file: ${args.filename}`);
                                    
                                    // Determine file type and purpose
                                    const type = args.filename.endsWith('.py') ? 'python' : 
                                               args.filename.endsWith('.txt') ? 'text' :
                                               args.filename.endsWith('.json') ? 'json' :
                                               args.filename.endsWith('.yml') || args.filename.endsWith('.yaml') ? 'yaml' : 'text';
                                    
                                    const purpose = args.filename === 'app.py' ? 'main_fastapi_application' :
                                                  args.filename === 'requirements.txt' ? 'python_dependencies' :
                                                  args.filename.includes('model') ? 'database_model' :
                                                  args.filename.includes('route') ? 'api_route' :
                                                  'backend_module';
                                    
                                    artifacts.push({
                                        type: type as 'python' | 'text' | 'json' | 'yaml',
                                        filename: args.filename,
                                        purpose,
                                        complexity: 'simple',
                                        content: args.content
                                    });
                                }
                            }
                        }
                    }
                }
                
                console.log(`✅ BACKEND DEBUG: Extracted ${artifacts.length} artifacts from tool results`);
            }
            
            // Priority 2: Extract from <file> tags (like route.ts does)
            if (artifacts.length === 0) {
                console.log('🔄 BACKEND DEBUG: No tool artifacts found, checking for <file> tags...');
                const fileRegex = /<file path="([^"]+)">([\s\S]*?)<\/file>/g;
                let fileMatch;
                
                while ((fileMatch = fileRegex.exec(response.text)) !== null) {
                    const filePath = fileMatch[1];
                    const content = fileMatch[2].trim();
                    const filename = filePath.split('/').pop() || filePath;
                    
                    console.log(`📄 BACKEND DEBUG: Found <file> tag: ${filename}`);
                    
                    const type = filename.endsWith('.py') ? 'python' : 
                               filename.endsWith('.txt') ? 'text' :
                               filename.endsWith('.json') ? 'json' :
                               filename.endsWith('.yml') || filename.endsWith('.yaml') ? 'yaml' : 'text';
                    
                    const purpose = filename === 'app.py' ? 'main_fastapi_application' :
                                  filename === 'requirements.txt' ? 'python_dependencies' :
                                  filename.includes('model') ? 'database_model' :
                                  filename.includes('route') ? 'api_route' :
                                  'backend_module';
                    
                    artifacts.push({
                        type: type as 'python' | 'text' | 'json' | 'yaml',
                        filename,
                        purpose,
                        complexity: 'simple',
                        content
                    });
                }
                
                console.log(`✅ BACKEND DEBUG: Extracted ${artifacts.length} artifacts from <file> tags`);
            }
            
            // Priority 3: Extract from XML codeartifact tags (original method)
            if (artifacts.length === 0) {
                console.log('🔄 BACKEND DEBUG: No <file> tags found, checking for XML codeartifact tags...');
                
                // Look for XML codeartifact tags
                const xmlMatches = response.text.match(/<codeartifact[^>]*>[\s\S]*?<\/codeartifact>/g);
                console.log(`🔍 BACKEND DEBUG: Found ${xmlMatches?.length || 0} XML codeartifact blocks`);
                
                artifacts = extractCodeArtifacts(response.text);
                console.log(`🔍 BACKEND DEBUG: Extracted ${artifacts.length} artifacts using extractCodeArtifacts function`);
            }
            
            // Priority 4: Extract from markdown code blocks (fallback)
            if (artifacts.length === 0) {
                console.log('🔄 BACKEND DEBUG: No XML artifacts found, checking markdown code blocks...');
                
                // Look for markdown code blocks
                const markdownMatches = response.text.match(/```[a-zA-Z]*\n[\s\S]*?\n```/g);
                console.log(`🔍 BACKEND DEBUG: Found ${markdownMatches?.length || 0} markdown code blocks`);
                
                if (artifacts.length > 0) {
                    artifacts.forEach((artifact, index) => {
                        console.log(`📄 BACKEND DEBUG: Artifact ${index + 1}:`, {
                            type: artifact.type,
                            filename: artifact.filename,
                            purpose: artifact.purpose,
                            contentLength: artifact.content.length,
                            contentPreview: artifact.content.substring(0, 100) + '...'
                        });
                    });
                }
            }
            
            // Final fallback: Create default artifacts
            if (artifacts.length === 0) {
                console.log('⚠️ BACKEND DEBUG: No artifacts found, attempting to create fallback artifacts...');
                
                // Try to extract Python code from markdown blocks
                const pythonCodeBlocks = response.text.match(/```python\n([\s\S]*?)\n```/g);
                console.log(`🔍 BACKEND DEBUG: Found ${pythonCodeBlocks?.length || 0} Python code blocks`);
                
                // Try other common patterns
                const anyCodeBlocks = response.text.match(/```[\w]*\n([\s\S]*?)\n```/g);
                console.log(`🔍 BACKEND DEBUG: Found ${anyCodeBlocks?.length || 0} total code blocks`);
                
                if (pythonCodeBlocks && pythonCodeBlocks.length > 0) {
                    console.log('📝 BACKEND DEBUG: Creating artifacts from Python code blocks...');
                    
                    pythonCodeBlocks.forEach((block, index) => {
                        const content = block.replace(/```python\n/, '').replace(/\n```$/, '');
                        console.log(`📄 BACKEND DEBUG: Processing Python block ${index + 1}, length: ${content.length}`);
                        artifacts.push({
                            type: 'python',
                            filename: index === 0 ? 'app.py' : `module_${index}.py`,
                            purpose: 'main_fastapi_application',
                            complexity: 'simple',
                            content: content.trim()
                        });
                    });
                    console.log(`✅ BACKEND DEBUG: Created ${pythonCodeBlocks.length} Python artifacts`);
                }
                
                // Always add requirements.txt
                const requirementsContent = `fastapi==0.104.1
uvicorn[standard]==0.24.0
motor==3.3.2
pymongo==4.6.0
pydantic==2.5.0
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
python-multipart==0.0.6
python-dotenv==1.0.0`;

                artifacts.push({
                    type: 'text',
                    filename: 'requirements.txt',
                    purpose: 'python_dependencies',
                    complexity: 'simple',
                    content: requirementsContent
                });
                
                console.log(`✅ BACKEND DEBUG: Created ${artifacts.length} fallback artifacts (including requirements.txt)`);
            }
            
            if (artifacts.length === 0) {
                console.error('❌ CRITICAL: Still no artifacts after all extraction attempts');
                console.error('📄 Full response text:');
                console.error(response.text);
                throw new Error('No code artifacts found in agent response');
            }
            
            // Create structured output from extracted artifacts
            const complexity = assessBackendComplexity(requirements);
            const endpoints = requirements.apiEndpoints.map(ep => `${ep.method} ${ep.path}`);
            const dependencies = ['fastapi', 'uvicorn', 'motor', 'pymongo', 'pydantic']; // Default dependencies
            
            generatedOutput = {
                artifacts,
                summary: {
                    filesGenerated: artifacts.length,
                    complexity,
                    features: requirements.features,
                    endpoints,
                    dependencies,
                    nextSteps: [
                        'Install dependencies: pip install -r requirements.txt',
                        'Set up MongoDB connection',
                        'Run the server: uvicorn app:app --reload',
                        'Test API endpoints',
                        'Configure environment variables'
                    ]
                }
            };
        } else {
            console.error('❌ CRITICAL: Backend agent returned neither object nor text');
            throw new Error('Backend agent did not return any usable output');
        }

        // Post-generation validation and enhancement
        await validateGeneratedCode(generatedOutput);

        // Store artifacts in blackboard memory
        console.log('📝 Storing backend artifacts in blackboard...');
        await storeBackendArtifactsInBlackboard(generatedOutput, threadId, resourceId);
        await updateBackendAgentStatus(threadId, resourceId, 'done');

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
 * Extract requirements from input
 * NOTE: This function is deprecated. The backend agent now reads from blackboard memory.
 * Keeping for backward compatibility but should not be used in new workflows.
 */
function extractRequirements(input: BackendGenerationInput): BackendRequirements {
    console.log('⚠️ WARNING: extractRequirements is deprecated. Use readPlanFromBlackboard instead.');
    
    // This function is deprecated - backend agent should read from blackboard memory
    throw new Error('This function is deprecated. Use readPlanFromBlackboard to read from blackboard memory.');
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
}{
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

    console.log('🔍 EXTRACT_CODE_ARTIFACTS: Starting extraction...');
    console.log(`📄 Input text length: ${responseText.length}`);

    // Regex to match codeartifact XML tags
    const artifactRegex = /<codeartifact\s+([^>]+)>([\s\S]*?)<\/codeartifact>/g;
    
    console.log('🔍 EXTRACT_CODE_ARTIFACTS: Looking for XML codeartifact tags...');
    
    // Test the regex
    const testMatches = responseText.match(artifactRegex);
    console.log(`🔍 EXTRACT_CODE_ARTIFACTS: Regex test found ${testMatches?.length || 0} matches`);

    let match: RegExpExecArray | null;
    let matchCount = 0;
    
    while ((match = artifactRegex.exec(responseText)) !== null) {
        matchCount++;
        console.log(`🔍 EXTRACT_CODE_ARTIFACTS: Processing match ${matchCount}`);
        
        const attributesStr = match[1];
        const content = match[2].trim();
        
        console.log(`📄 Match ${matchCount} attributes: ${attributesStr}`);
        console.log(`📄 Match ${matchCount} content length: ${content.length}`);
        console.log(`📄 Match ${matchCount} content preview: ${content.substring(0, 100)}...`);

        // Parse attributes
        const attributes: Record<string, string> = {};
        const attrRegex = /(\w+)="([^"]+)"/g;
        let attrMatch: RegExpExecArray | null;
        while ((attrMatch = attrRegex.exec(attributesStr)) !== null) {
            attributes[attrMatch[1]] = attrMatch[2];
            console.log(`🔧 Attribute: ${attrMatch[1]} = "${attrMatch[2]}"`);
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

        console.log(`✅ Created artifact: ${artifact.filename} (${artifact.type})`);
        artifacts.push(artifact);
    }

    console.log(`🔍 EXTRACT_CODE_ARTIFACTS: Completed. Found ${artifacts.length} artifacts total`);
    
    if (artifacts.length === 0) {
        console.log('⚠️ EXTRACT_CODE_ARTIFACTS: No XML artifacts found, checking for other patterns...');
        
        // Look for any XML-like structures
        const xmlPatterns = [
            /<codeartifact[\s\S]*?<\/codeartifact>/g,
            /<artifact[\s\S]*?<\/artifact>/g,
            /<code[\s\S]*?<\/code>/g
        ];
        
        xmlPatterns.forEach((pattern, index) => {
            const matches = responseText.match(pattern);
            console.log(`🔍 Pattern ${index + 1} found ${matches?.length || 0} matches`);
        });
        
        // Check for markdown code blocks
        const markdownPattern = /```[\w]*\n([\s\S]*?)\n```/g;
        const markdownMatches = responseText.match(markdownPattern);
        console.log(`🔍 Markdown code blocks found: ${markdownMatches?.length || 0}`);
        
        if (markdownMatches) {
            markdownMatches.forEach((block, index) => {
                console.log(`📝 Markdown block ${index + 1} preview: ${block.substring(0, 100)}...`);
            });
        }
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
