import { Agent } from '@mastra/core/agent';
import { z } from 'zod';
import { getFrontendSystemPrompt, getFrontendUserPrompt, getFrontendErrorAnalysisPrompt } from '../prompts/frontend.prompts';
import { frontendTools } from '../tools/frontend-tools';
import { getBackendModel } from '../utils/model-router';
import { RuntimeContext } from '@mastra/core/runtime-context';
import { type PlannerOutput } from './planner-agent';
import { type UIUXOutput } from './uiux-agent';
import { type BackendGenerationOutput } from './backend-agent';

// Zod schema for frontend code artifacts
const FrontendCodeArtifactSchema = z.object({
  type: z.enum(['react', 'javascript', 'typescript', 'css', 'json', 'html']).describe('Type of the code artifact'),
  filename: z.string().describe('Name of the file with path (e.g., components/Hero.jsx)'),
  purpose: z.string().describe('Purpose of the file (e.g., hero_section_component, main_app_component)'),
  dependencies: z.string().optional().describe('Comma-separated list of dependencies'),
  complexity: z.enum(['simple', 'moderate', 'complex']).describe('Complexity level of the code'),
  framework: z.enum(['react', 'nextjs', 'vite', 'tailwind']).describe('Frontend framework or styling framework being used'),
  content: z.string().describe('Complete content of the file')
});

const FrontendGenerationSchema = z.object({
  artifacts: z.array(FrontendCodeArtifactSchema).describe('Array of frontend code artifacts generated'),
  summary: z.object({
    filesGenerated: z.number().describe('Number of files generated'),
    complexity: z.enum(['simple', 'moderate', 'complex']).describe('Overall complexity assessment'),
    components: z.array(z.string()).describe('List of React components created'),
    pages: z.array(z.string()).describe('List of pages/routes created'),
    dependencies: z.array(z.string()).describe('List of npm dependencies required'),
    features: z.array(z.string()).describe('List of implemented features'),
    nextSteps: z.array(z.string()).describe('Recommended next steps for development/deployment')
  }).describe('Summary of the generated frontend'),
  deployment: z.object({
    buildCommand: z.string().describe('Command to build the application'),
    devCommand: z.string().describe('Command to start development server'),
    port: z.number().describe('Port the dev server will run on'),
    publicUrl: z.string().describe('Public URL for the application'),
    framework: z.string().describe('Frontend framework used')
  }).describe('Deployment information')
});

export type FrontendGenerationOutput = z.infer<typeof FrontendGenerationSchema>;
export type FrontendCodeArtifact = z.infer<typeof FrontendCodeArtifactSchema>;

/**
 * Frontend Requirements extracted from planner and UI/UX output
 */
export interface FrontendRequirements {
  projectName: string;
  description: string;
  framework: 'react' | 'nextjs' | 'vite';
  styling: 'tailwind' | 'css-modules' | 'styled-components';
  features: string[];
  components: Array<{
    name: string;
    type: 'page' | 'component' | 'layout';
    purpose: string;
    props?: Array<{
      name: string;
      type: string;
      required?: boolean;
    }>;
  }>;
  pages: Array<{
    name: string;
    path: string;
    purpose: string;
    components: string[];
  }>;
  apiIntegration?: {
    baseUrl: string;
    endpoints: Array<{
      method: string;
      path: string;
      purpose: string;
    }>;
  };
  designSystem?: {
    colors: Record<string, string>;
    typography: Record<string, string>;
    spacing: Record<string, string>;
  };
}

/**
 * Input interface for the Frontend Code Generation Agent
 */
export interface FrontendGenerationInput {
  plannerOutput?: PlannerOutput;
  uiuxOutput?: UIUXOutput;
  backendOutput?: BackendGenerationOutput;
  requirements?: FrontendRequirements;
  modelIdentifier?: string;
  iterationMode?: boolean;
  previousError?: string;
  targetFiles?: string[];
  threadId?: string;
  resourceId?: string;
}

/**
 * Frontend Code Generation Agent - Expert React/Next.js developer
 */
export const frontendCodeGenerationAgent = new Agent({
  name: 'Frontend Code Generation Agent',
  description: 'Expert React/Next.js developer that generates modern, responsive frontend applications with automatic error detection and fixing capabilities',
  instructions: getFrontendSystemPrompt(),
  model: ({ runtimeContext }) => {
    const modelId = (runtimeContext?.get('modelIdentifier') as string) || 'openai:gpt-4o';
    const { model } = getBackendModel(modelId);
    return model;
  },
  tools: frontendTools,
  defaultGenerateOptions: ({ runtimeContext }) => {
    const modelId = (runtimeContext?.get('modelIdentifier') as string) || 'openai:gpt-4o';
    const { config } = getBackendModel(modelId);

    return {
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      maxRetries: 3,
      maxSteps: 20, // Increased for complex frontend generation
      // experimental_output: FrontendGenerationSchema,
      onStepFinish: ({ text, finishReason, usage, toolCalls }) => {
        console.log('Frontend Agent Step:', {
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
 * Execute the Frontend Code Generation Agent with comprehensive error handling
 * @param input - Frontend generation input parameters
 * @returns Generated frontend code and deployment information
 */
export async function executeFrontendCodeGeneration(input: FrontendGenerationInput): Promise<FrontendGenerationOutput> {
  try {
    // Extract requirements from input
    const requirements = extractFrontendRequirements(input);
    
    // Validate input
    validateFrontendInput(requirements);

    // Prepare runtime context
    const runtimeContext = new RuntimeContext();
    if (input.modelIdentifier) {
      runtimeContext.set('modelIdentifier', input.modelIdentifier);
    }
    runtimeContext.set('iterationMode', input.iterationMode || false);
    runtimeContext.set('previousError', input.previousError);
    runtimeContext.set('targetFiles', input.targetFiles);

    // Convert requirements to the format expected by the prompt function
    const promptRequirements = convertToFrontendPromptFormat(requirements);

    // Generate the user prompt
    const userPrompt = getFrontendUserPrompt(promptRequirements);

    console.log('🚀 Executing Frontend Code Generation Agent...');
    console.log(`📝 Project: ${requirements.projectName}`);
    console.log(`⚛️ Framework: ${requirements.framework}`);
    console.log(`🎨 Styling: ${requirements.styling}`);
    console.log(`🧩 Components: ${requirements.components.length}`);
    console.log(`📄 Pages: ${requirements.pages.length}`);
    console.log(`🎯 Features: ${requirements.features.length}`);
    console.log(`🤖 Model: ${input.modelIdentifier || 'openai:gpt-4o'}`);
    console.log(`🔄 Iteration Mode: ${input.iterationMode ? 'Yes' : 'No'}`);

    // Execute the agent
    const response = await frontendCodeGenerationAgent.generate(userPrompt, {
      runtimeContext,
      runId: `frontend-gen-${Date.now()}`,
      telemetry: {
        isEnabled: true,
        functionId: 'frontend-code-generation'
      }
    });

    // Validate the response
    if (!response.object) {
      throw new Error('Frontend agent did not return structured output');
    }

    // Parse and validate the output
    const generatedOutput = FrontendGenerationSchema.parse(response.object);

    // Post-generation validation and enhancement
    await validateGeneratedFrontendCode(generatedOutput);

    console.log('✅ Frontend Code Generation completed successfully');
    console.log(`📁 Generated ${generatedOutput.summary.filesGenerated} files`);
    console.log(`🏗️ Complexity: ${generatedOutput.summary.complexity}`);
    console.log(`🧩 Components: ${generatedOutput.summary.components.length}`);
    console.log(`📄 Pages: ${generatedOutput.summary.pages.length}`);
    console.log(`📦 Dependencies: ${generatedOutput.summary.dependencies.length}`);

    return generatedOutput;

  } catch (error) {
    console.error('❌ Frontend Code Generation failed:', error);

    if (error instanceof z.ZodError) {
      const errorMessages = error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
      throw new Error(`Frontend generation validation failed: ${errorMessages}`);
    }

    if (error instanceof Error) {
      throw new Error(`Frontend generation failed: ${error.message}`);
    }

    throw new Error('Unknown error occurred during frontend generation');
  }
}

/**
 * Execute error analysis and fixing iteration for frontend code
 * @param errorLog - The error log to analyze
 * @param currentCode - Current code that has errors
 * @param context - Additional context about the error
 * @returns Fixed code artifacts
 */
export async function executeFrontendErrorFix(
  errorLog: string,
  currentCode: FrontendCodeArtifact[],
  context?: {
    modelIdentifier?: string;
    maxIterations?: number;
  }
): Promise<FrontendGenerationOutput> {
  try {
    console.log('🔧 Starting Frontend Error Fix iteration...');
    console.log(`📋 Analyzing error in ${currentCode.length} files`);

    // Prepare runtime context for error fixing
    const runtimeContext = new RuntimeContext();
    if (context?.modelIdentifier) {
      runtimeContext.set('modelIdentifier', context.modelIdentifier);
    }
    runtimeContext.set('errorFixingMode', true);
    runtimeContext.set('maxIterations', context?.maxIterations || 3);

    // Create error analysis prompt
    const mainFile = currentCode.find(artifact => 
      artifact.filename.includes('App.') || 
      artifact.filename.includes('index.') ||
      artifact.filename.includes('main.')
    );
    const errorAnalysisPrompt = getFrontendErrorAnalysisPrompt(
      errorLog,
      mainFile?.content || ''
    );

    // Execute error analysis and fixing
    const response = await frontendCodeGenerationAgent.generate(errorAnalysisPrompt, {
      runtimeContext,
      runId: `frontend-error-fix-${Date.now()}`,
      telemetry: {
        isEnabled: true,
        functionId: 'frontend-error-fixing'
      }
    });

    if (!response.object) {
      throw new Error('Frontend agent did not return error fix output');
    }

    const fixedOutput = FrontendGenerationSchema.parse(response.object);

    console.log('✅ Frontend Error Fix completed');
    console.log(`🔧 Fixed ${fixedOutput.summary.filesGenerated} files`);

    return fixedOutput;

  } catch (error) {
    console.error('❌ Frontend Error Fix failed:', error);
    throw new Error(`Error fixing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Extract frontend requirements from input sources
 * @param input - Frontend generation input
 * @returns Frontend requirements
 */
function extractFrontendRequirements(input: FrontendGenerationInput): FrontendRequirements {
  if (input.requirements) {
    return input.requirements;
  }
  
  // Build requirements from planner, UI/UX, and backend outputs
  let requirements: FrontendRequirements = {
    projectName: 'Frontend Application',
    description: 'A modern frontend application',
    framework: 'react',
    styling: 'tailwind',
    features: [],
    components: [],
    pages: []
  };

  // Extract from planner output
  if (input.plannerOutput) {
    requirements.projectName = input.plannerOutput.project_name;
    requirements.description = input.plannerOutput.description;
    requirements.features = input.plannerOutput.features.map(feature => feature.name);
    
    // Determine framework based on tech stack
    if (input.plannerOutput.tech_stack.frontend.toLowerCase().includes('next')) {
      requirements.framework = 'nextjs';
    } else if (input.plannerOutput.tech_stack.frontend.toLowerCase().includes('vite')) {
      requirements.framework = 'vite';
    } else {
      requirements.framework = 'react';
    }
  }

  // Extract from UI/UX output
  if (input.uiuxOutput) {
    // Convert UI/UX component strings to component objects
    requirements.components = input.uiuxOutput.components?.map((componentName, index) => ({
      name: componentName,
      type: 'component' as const,
      purpose: `UI component: ${componentName}`
    })) || [];

    // Create default pages based on project type
    requirements.pages = [
      {
        name: 'Home',
        path: '/',
        purpose: 'Main landing page',
        components: input.uiuxOutput.components || []
      }
    ];

    // Convert UI/UX theme to design system
    if (input.uiuxOutput.theme) {
      requirements.designSystem = {
        colors: {
          primary: input.uiuxOutput.theme.primary_color,
          secondary: input.uiuxOutput.theme.secondary_color,
          background: input.uiuxOutput.theme.background_color,
          text: input.uiuxOutput.theme.text_color,
          accent: input.uiuxOutput.theme.accent_color
        },
        typography: {
          fontFamily: input.uiuxOutput.typography?.font_family || 'Inter, sans-serif',
          headingStyle: input.uiuxOutput.typography?.heading_style || 'font-bold',
          bodyStyle: input.uiuxOutput.typography?.body_style || 'font-normal'
        },
        spacing: {
          section: 'py-8',
          component: 'p-4',
          element: 'p-2'
        }
      };
    }
  }

  // Extract API integration from backend output
  if (input.backendOutput) {
    // Construct server URL from port and default host
    const serverUrl = `http://localhost:${input.backendOutput.deployment.port}`;
    
    requirements.apiIntegration = {
      baseUrl: serverUrl,
      endpoints: input.backendOutput.summary.endpoints.map(endpoint => {
        const [method, path] = endpoint.split(' ');
        return {
          method: method || 'GET',
          path: path || endpoint,
          purpose: `API endpoint for ${endpoint}`
        };
      })
    };
  }

  return requirements;
}

/**
 * Convert frontend requirements to the format expected by the prompt function
 * @param requirements - Frontend requirements
 * @returns Requirements in prompt format
 */
function convertToFrontendPromptFormat(requirements: FrontendRequirements): any {
  return {
    projectName: requirements.projectName,
    description: requirements.description,
    framework: requirements.framework,
    styling: requirements.styling,
    features: requirements.features,
    components: requirements.components.map(comp => ({
      name: comp.name,
      type: comp.type,
      purpose: comp.purpose,
      props: comp.props || []
    })),
    pages: requirements.pages.map(page => ({
      name: page.name,
      path: page.path,
      purpose: page.purpose,
      components: page.components
    })),
    apiIntegration: requirements.apiIntegration,
    designSystem: requirements.designSystem
  };
}

/**
 * Validate frontend generation input
 * @param requirements - Requirements to validate
 */
function validateFrontendInput(requirements: FrontendRequirements): void {
  if (!requirements.projectName || requirements.projectName.trim().length === 0) {
    throw new Error('Project name is required');
  }

  if (!requirements.description || requirements.description.trim().length === 0) {
    throw new Error('Project description is required');
  }

  if (!requirements.framework || !['react', 'nextjs', 'vite'].includes(requirements.framework)) {
    throw new Error('Valid framework is required (react, nextjs, or vite)');
  }

  if (!requirements.styling || !['tailwind', 'css-modules', 'styled-components'].includes(requirements.styling)) {
    throw new Error('Valid styling approach is required');
  }

  if (!requirements.features || requirements.features.length === 0) {
    throw new Error('At least one feature is required');
  }

  // Validate components
  requirements.components.forEach((component, index) => {
    if (!component.name || component.name.trim().length === 0) {
      throw new Error(`Component ${index + 1} must have a name`);
    }

    if (!component.type || !['page', 'component', 'layout'].includes(component.type)) {
      throw new Error(`Component ${component.name} must have a valid type`);
    }

    if (!component.purpose || component.purpose.trim().length === 0) {
      throw new Error(`Component ${component.name} must have a purpose`);
    }
  });

  // Validate pages
  requirements.pages.forEach((page, index) => {
    if (!page.name || page.name.trim().length === 0) {
      throw new Error(`Page ${index + 1} must have a name`);
    }

    if (!page.path || page.path.trim().length === 0) {
      throw new Error(`Page ${page.name} must have a path`);
    }

    if (!page.purpose || page.purpose.trim().length === 0) {
      throw new Error(`Page ${page.name} must have a purpose`);
    }
  });
}

/**
 * Validate generated frontend code for common issues
 * @param output - Generated frontend output to validate
 */
async function validateGeneratedFrontendCode(output: FrontendGenerationOutput): Promise<void> {
  console.log('🔍 Validating generated frontend code...');

  // Check if main application file exists
  const appFile = output.artifacts.find(artifact => 
    artifact.filename.includes('App.') || 
    artifact.filename.includes('index.') ||
    artifact.filename.includes('main.')
  );
  if (!appFile) {
    throw new Error('Main application file (App.jsx/tsx or index.jsx/tsx) was not generated');
  }

  // Check if package.json exists (warn if missing but don't fail)
  const packageFile = output.artifacts.find(artifact => artifact.filename === 'package.json');
  if (!packageFile) {
    console.warn('⚠️ Package.json file was not generated - this may need to be created manually');
  }

  // Validate that all required components are mentioned in the summary
  if (output.summary.components.length === 0) {
    console.warn('⚠️ No React components found in summary');
  }

  // Validate that dependencies are specified
  if (output.summary.dependencies.length === 0) {
    console.warn('⚠️ No dependencies found in summary');
  }

  // Check for basic React patterns in main file
  const appContent = appFile.content.toLowerCase();
  if (!appContent.includes('react')) {
    console.warn('⚠️ React import not found in main application file');
  }

  if (!appContent.includes('export') && !appContent.includes('function')) {
    console.warn('⚠️ No component export found in main application file');
  }

  console.log('✅ Frontend code validation completed');
}

/**
 * Utility function to extract frontend code artifacts from agent response
 * @param responseText - Raw response text from the agent
 * @returns Parsed frontend code artifacts
 */
export function extractFrontendCodeArtifacts(responseText: string): FrontendCodeArtifact[] {
  const artifacts: FrontendCodeArtifact[] = [];
  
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
    const artifact: FrontendCodeArtifact = {
      type: (attributes.type as 'react' | 'javascript' | 'typescript' | 'css' | 'json' | 'html') || 'react',
      filename: attributes.filename || 'unknown',
      purpose: attributes.purpose || 'unknown',
      dependencies: attributes.dependencies,
      complexity: (attributes.complexity as 'simple' | 'moderate' | 'complex') || 'simple',
      framework: (attributes.framework as 'react' | 'nextjs' | 'vite') || 'react',
      content
    };
    
    artifacts.push(artifact);
  }
  
  return artifacts;
}

/**
 * Utility function to assess frontend complexity based on requirements
 * @param requirements - Frontend requirements
 * @returns Complexity assessment
 */
export function assessFrontendComplexity(requirements: FrontendRequirements): 'simple' | 'moderate' | 'complex' {
  const componentCount = requirements.components.length;
  const pageCount = requirements.pages.length;
  const featureCount = requirements.features.length;
  const hasApiIntegration = !!requirements.apiIntegration;
  const hasDesignSystem = !!requirements.designSystem;
  
  // Calculate complexity score
  let complexityScore = 0;
  complexityScore += componentCount * 1;
  complexityScore += pageCount * 2;
  complexityScore += featureCount * 1;
  
  if (hasApiIntegration) complexityScore += 3;
  if (hasDesignSystem) complexityScore += 2;
  if (requirements.framework === 'nextjs') complexityScore += 2;
  
  // Check for complex features
  const complexFeatures = ['authentication', 'routing', 'state management', 'real-time', 'animation', 'charts'];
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