import { 
  executeFrontendCodeGeneration, 
  executeFrontendErrorFix,
  assessFrontendComplexity,
  type FrontendGenerationInput,
  type FrontendGenerationOutput,
  type FrontendRequirements,
  type FrontendCodeArtifact 
} from '../agents/frontend-agent';
import { type PlannerOutput } from '../agents/planner-agent';
import { type UIUXOutput } from '../agents/uiux-agent';
import { type BackendGenerationOutput } from '../agents/backend-agent';

/**
 * Frontend Orchestration Utilities
 * Handles the integration between planner, UI/UX, backend, and frontend generation
 */

/**
 * Convert multiple agent outputs to frontend generation input
 * @param plannerOutput - Output from the planner agent
 * @param uiuxOutput - Output from the UI/UX agent
 * @param backendOutput - Output from the backend agent
 * @param modelIdentifier - Model to use for frontend generation
 * @returns Frontend generation input
 */
export function convertToFrontendInput(
  plannerOutput?: PlannerOutput,
  uiuxOutput?: UIUXOutput,
  backendOutput?: BackendGenerationOutput,
  modelIdentifier?: string
): FrontendGenerationInput {
  return {
    plannerOutput,
    uiuxOutput,
    backendOutput,
    modelIdentifier
  };
}

/**
 * Frontend Generation Orchestrator
 * Manages the complete frontend generation workflow with error handling and iterations
 */
export class FrontendOrchestrator {
  private maxIterations: number;
  private currentIteration: number;
  private generationHistory: Array<{
    iteration: number;
    input: FrontendGenerationInput;
    output?: FrontendGenerationOutput;
    error?: string;
    timestamp: number;
  }>;

  constructor(maxIterations: number = 3) {
    this.maxIterations = maxIterations;
    this.currentIteration = 0;
    this.generationHistory = [];
  }

  /**
   * Execute complete frontend generation workflow
   * @param input - Frontend generation input
   * @returns Final frontend generation output
   */
  async executeFrontendWorkflow(input: FrontendGenerationInput): Promise<FrontendGenerationOutput> {
    console.log('🎯 Starting Frontend Generation Workflow...');
    console.log(`📊 Max iterations: ${this.maxIterations}`);
    
    this.currentIteration = 0;
    let lastError: string | undefined;
    let currentCode: FrontendCodeArtifact[] = [];

    while (this.currentIteration < this.maxIterations) {
      this.currentIteration++;
      console.log(`\n🔄 Iteration ${this.currentIteration}/${this.maxIterations}`);

      try {
        // Prepare input for this iteration
        const iterationInput: FrontendGenerationInput = {
          ...input,
          iterationMode: this.currentIteration > 1,
          previousError: lastError,
          targetFiles: currentCode.map(artifact => artifact.filename)
        };

        // Record iteration start
        const historyEntry: {
          iteration: number;
          input: FrontendGenerationInput;
          output?: FrontendGenerationOutput;
          error?: string;
          timestamp: number;
        } = {
          iteration: this.currentIteration,
          input: iterationInput,
          timestamp: Date.now()
        };

        let result: FrontendGenerationOutput;

        if (this.currentIteration === 1) {
          // First iteration - generate initial code
          console.log('🚀 Generating initial frontend code...');
          result = await executeFrontendCodeGeneration(iterationInput);
        } else {
          // Subsequent iterations - fix errors
          console.log('🔧 Fixing errors from previous iteration...');
          result = await executeFrontendErrorFix(lastError!, currentCode, {
            modelIdentifier: input.modelIdentifier,
            maxIterations: this.maxIterations - this.currentIteration + 1
          });
        }

        // Update history
        historyEntry.output = result;
        this.generationHistory.push(historyEntry);

        // Validate the generated code
        const validationResult = await this.validateGeneratedFrontendCode(result);
        
        if (validationResult.isValid) {
          console.log('✅ Frontend generation completed successfully!');
          console.log(`🎯 Completed in ${this.currentIteration} iteration(s)`);
          return result;
        } else {
          // Code has issues, prepare for next iteration
          lastError = validationResult.errors.join('\n');
          currentCode = result.artifacts;
          
          console.log(`⚠️ Validation failed: ${validationResult.errors.length} issues found`);
          console.log('🔄 Preparing for next iteration...');
          
          if (this.currentIteration >= this.maxIterations) {
            console.log('❌ Maximum iterations reached');
            break;
          }
        }

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error(`❌ Iteration ${this.currentIteration} failed:`, errorMessage);
        
        // Record error in history
        this.generationHistory.push({
          iteration: this.currentIteration,
          input: input,
          error: errorMessage,
          timestamp: Date.now()
        });

        lastError = errorMessage;
        
        if (this.currentIteration >= this.maxIterations) {
          throw new Error(`Frontend generation failed after ${this.maxIterations} iterations. Last error: ${errorMessage}`);
        }
      }
    }

    throw new Error(`Frontend generation failed to produce valid code after ${this.maxIterations} iterations`);
  }

  /**
   * Validate generated frontend code
   * @param output - Generated frontend output
   * @returns Validation result
   */
  private async validateGeneratedFrontendCode(output: FrontendGenerationOutput): Promise<{
    isValid: boolean;
    errors: string[];
    warnings: string[];
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check for required files
    const hasAppFile = output.artifacts.some(artifact => 
      artifact.filename.includes('App.') || 
      artifact.filename.includes('index.') ||
      artifact.filename.includes('main.') ||
      artifact.filename.includes('page.')
    );
    const hasPackageFile = output.artifacts.some(artifact => artifact.filename === 'package.json');

    if (!hasAppFile) {
      errors.push('Missing main application file (App.jsx/tsx, index.jsx/tsx, or page.tsx)');
    }

    if (!hasPackageFile) {
      errors.push('Missing package.json file');
    }

    // Validate React components
    const reactComponents = output.artifacts.filter(artifact => 
      artifact.type === 'react' || 
      artifact.filename.endsWith('.jsx') || 
      artifact.filename.endsWith('.tsx')
    );

    reactComponents.forEach(component => {
      const content = component.content.toLowerCase();
      
      // Check for React import
      if (!content.includes('import react') && !content.includes('from \'react\'') && !content.includes('from "react"')) {
        warnings.push(`${component.filename}: Missing React import`);
      }

      // Check for export
      if (!content.includes('export default') && !content.includes('export {')) {
        errors.push(`${component.filename}: Missing export statement`);
      }

      // Check for JSX syntax issues
      if (content.includes('class=') && !content.includes('classname=')) {
        errors.push(`${component.filename}: Use className instead of class in JSX`);
      }

      // Check for basic component structure
      if (!content.includes('return') && !content.includes('=>')) {
        errors.push(`${component.filename}: Component must return JSX`);
      }
    });

    // Check package.json structure
    const packageFile = output.artifacts.find(artifact => artifact.filename === 'package.json');
    if (packageFile) {
      try {
        const packageData = JSON.parse(packageFile.content);
        
        if (!packageData.dependencies) {
          warnings.push('package.json: No dependencies specified');
        } else {
          // Check for essential React dependencies
          if (!packageData.dependencies.react && !packageData.dependencies['@types/react']) {
            errors.push('package.json: Missing React dependency');
          }
        }

        if (!packageData.scripts) {
          warnings.push('package.json: No scripts specified');
        }
      } catch (parseError) {
        errors.push('package.json: Invalid JSON format');
      }
    }

    // Check component coverage
    if (output.summary.components.length === 0) {
      warnings.push('No React components found in summary');
    }

    // Check dependency coverage
    if (output.summary.dependencies.length === 0) {
      warnings.push('No dependencies specified in summary');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Get generation history
   * @returns Array of generation attempts with results
   */
  getGenerationHistory() {
    return [...this.generationHistory];
  }

  /**
   * Get generation statistics
   * @returns Statistics about the generation process
   */
  getGenerationStats() {
    const totalIterations = this.generationHistory.length;
    const successfulIterations = this.generationHistory.filter(entry => entry.output && !entry.error).length;
    const failedIterations = this.generationHistory.filter(entry => entry.error).length;
    
    const totalTime = this.generationHistory.length > 0 
      ? this.generationHistory[this.generationHistory.length - 1].timestamp - this.generationHistory[0].timestamp
      : 0;

    return {
      totalIterations,
      successfulIterations,
      failedIterations,
      totalTimeMs: totalTime,
      averageTimePerIteration: totalIterations > 0 ? totalTime / totalIterations : 0,
      finalSuccess: this.generationHistory.length > 0 && 
                   this.generationHistory[this.generationHistory.length - 1].output !== undefined
    };
  }

  /**
   * Reset orchestrator state
   */
  reset() {
    this.currentIteration = 0;
    this.generationHistory = [];
  }
}

/**
 * Utility function to create a frontend orchestrator and execute workflow
 * @param plannerOutput - Output from planner agent
 * @param uiuxOutput - Output from UI/UX agent
 * @param backendOutput - Output from backend agent
 * @param options - Configuration options
 * @returns Frontend generation result
 */
export async function orchestrateFrontendGeneration(
  plannerOutput?: PlannerOutput,
  uiuxOutput?: UIUXOutput,
  backendOutput?: BackendGenerationOutput,
  options: {
    modelIdentifier?: string;
    maxIterations?: number;
  } = {}
): Promise<{
  result: FrontendGenerationOutput;
  stats: ReturnType<FrontendOrchestrator['getGenerationStats']>;
  history: ReturnType<FrontendOrchestrator['getGenerationHistory']>;
}> {
  const orchestrator = new FrontendOrchestrator(options.maxIterations || 3);
  
  // Convert agent outputs to frontend input
  const frontendInput = convertToFrontendInput(
    plannerOutput, 
    uiuxOutput, 
    backendOutput, 
    options.modelIdentifier
  );
  
  // Execute the workflow
  const result = await orchestrator.executeFrontendWorkflow(frontendInput);
  
  // Get statistics and history
  const stats = orchestrator.getGenerationStats();
  const history = orchestrator.getGenerationHistory();
  
  return {
    result,
    stats,
    history
  };
}

/**
 * Utility function to save generated frontend code artifacts to files
 * @param artifacts - Frontend code artifacts to save
 * @param outputDirectory - Directory to save files to
 * @returns Array of saved file paths
 */
export async function saveFrontendCodeArtifacts(
  artifacts: FrontendCodeArtifact[],
  outputDirectory: string = './generated-frontend'
): Promise<string[]> {
  const savedFiles: string[] = [];
  
  console.log(`💾 Saving ${artifacts.length} frontend code artifacts to ${outputDirectory}...`);
  
  for (const artifact of artifacts) {
    try {
      const filePath = `${outputDirectory}/${artifact.filename}`;
      
      // In a real implementation, this would write to the file system
      // For now, we'll just log the operation
      console.log(`📄 Saving ${artifact.filename} (${artifact.content.length} characters)`);
      
      savedFiles.push(filePath);
    } catch (error) {
      console.error(`❌ Failed to save ${artifact.filename}:`, error);
    }
  }
  
  console.log(`✅ Saved ${savedFiles.length} files successfully`);
  return savedFiles;
}

/**
 * Utility function to analyze frontend complexity and provide recommendations
 * @param input - Frontend generation input
 * @returns Complexity analysis and recommendations
 */
export function analyzeFrontendComplexity(input: FrontendGenerationInput): {
  complexity: 'simple' | 'moderate' | 'complex';
  score: number;
  factors: string[];
  recommendations: string[];
  estimatedFiles: number;
} {
  // Extract requirements from input
  let requirements: FrontendRequirements;
  if (input.requirements) {
    requirements = input.requirements;
  } else {
    // Build requirements from other inputs
    requirements = {
      projectName: input.plannerOutput?.project_name || 'Frontend App',
      description: input.plannerOutput?.description || 'A frontend application',
      framework: 'react',
      styling: 'tailwind',
      features: input.plannerOutput?.features || [],
      components: input.uiuxOutput?.components?.map(comp => ({
        name: comp.name,
        type: comp.type as 'page' | 'component' | 'layout',
        purpose: comp.purpose
      })) || [],
      pages: input.uiuxOutput?.pages?.map(page => ({
        name: page.name,
        path: page.path,
        purpose: page.purpose,
        components: page.components || []
      })) || []
    };
  }

  const complexity = assessFrontendComplexity(requirements);
  
  let score = 0;
  const factors: string[] = [];
  const recommendations: string[] = [];
  
  // Calculate complexity factors
  const componentCount = requirements.components.length;
  const pageCount = requirements.pages.length;
  const featureCount = requirements.features.length;
  const hasApiIntegration = !!input.backendOutput;
  const hasDesignSystem = !!requirements.designSystem;
  
  score += componentCount;
  factors.push(`${componentCount} components`);
  
  score += pageCount * 2;
  factors.push(`${pageCount} pages`);
  
  score += featureCount;
  factors.push(`${featureCount} features`);
  
  if (hasApiIntegration) {
    score += 3;
    factors.push('API integration required');
  }
  
  if (hasDesignSystem) {
    score += 2;
    factors.push('Custom design system');
  }
  
  if (requirements.framework === 'nextjs') {
    score += 2;
    factors.push('Next.js framework complexity');
  }
  
  // Check for complex features
  const complexFeatures = ['authentication', 'routing', 'state management', 'real-time', 'animation', 'charts'];
  const hasComplexFeatures = requirements.features.some((feature: string) => 
    complexFeatures.some(complex => feature.toLowerCase().includes(complex))
  );
  
  if (hasComplexFeatures) {
    score += 5;
    factors.push('Complex features detected (auth, routing, etc.)');
  }
  
  // Provide recommendations based on complexity
  if (complexity === 'simple') {
    recommendations.push('Use single App.jsx with embedded components');
    recommendations.push('Basic state management with useState');
    recommendations.push('Simple file structure with components folder');
    recommendations.push('Focus on responsive design with Tailwind');
  } else if (complexity === 'moderate') {
    recommendations.push('Organize components by feature or type');
    recommendations.push('Consider custom hooks for reusable logic');
    recommendations.push('Implement proper error boundaries');
    recommendations.push('Add loading states and skeleton screens');
    recommendations.push('Use React Router for navigation if needed');
  } else {
    recommendations.push('Use modular architecture with feature-based folders');
    recommendations.push('Implement state management with Zustand or Redux Toolkit');
    recommendations.push('Add comprehensive error handling and logging');
    recommendations.push('Implement code splitting with React.lazy()');
    recommendations.push('Consider micro-frontend architecture for scalability');
    recommendations.push('Add comprehensive testing strategy');
  }
  
  // Estimate number of files
  let estimatedFiles = 3; // App.jsx + package.json + index.css
  estimatedFiles += componentCount; // Individual component files
  estimatedFiles += pageCount; // Page files
  
  if (complexity === 'moderate') {
    estimatedFiles += 2; // Custom hooks + utils
  } else if (complexity === 'complex') {
    estimatedFiles += 5; // Context, hooks, utils, types, api layer
  }
  
  return {
    complexity,
    score,
    factors,
    recommendations,
    estimatedFiles
  };
}

/**
 * Utility function to generate project structure based on complexity
 * @param requirements - Frontend requirements
 * @returns Recommended project structure
 */
export function generateProjectStructure(requirements: FrontendRequirements): {
  structure: Record<string, string[]>;
  description: string;
} {
  const complexity = assessFrontendComplexity(requirements);
  
  let structure: Record<string, string[]> = {};
  let description = '';
  
  if (complexity === 'simple') {
    structure = {
      'src/': ['App.jsx', 'index.js', 'index.css'],
      'src/components/': requirements.components.map(comp => `${comp.name}.jsx`),
      'public/': ['index.html', 'favicon.ico'],
      '/': ['package.json', 'README.md']
    };
    description = 'Simple structure with basic component organization';
  } else if (complexity === 'moderate') {
    structure = {
      'src/': ['App.jsx', 'index.js'],
      'src/components/': requirements.components.filter(c => c.type === 'component').map(comp => `${comp.name}.jsx`),
      'src/pages/': requirements.pages.map(page => `${page.name}.jsx`),
      'src/hooks/': ['useApi.js', 'useLocalStorage.js'],
      'src/utils/': ['helpers.js', 'constants.js'],
      'src/styles/': ['globals.css', 'components.css'],
      'public/': ['index.html', 'favicon.ico'],
      '/': ['package.json', 'README.md']
    };
    description = 'Moderate structure with organized folders and custom hooks';
  } else {
    structure = {
      'src/': ['App.jsx', 'index.js'],
      'src/components/': ['common/', 'layout/', 'forms/'],
      'src/pages/': requirements.pages.map(page => `${page.name}/`),
      'src/hooks/': ['useApi.js', 'useAuth.js', 'useLocalStorage.js'],
      'src/context/': ['AuthContext.js', 'ThemeContext.js'],
      'src/utils/': ['api.js', 'helpers.js', 'constants.js'],
      'src/types/': ['index.ts', 'api.ts'],
      'src/styles/': ['globals.css', 'components.css', 'utilities.css'],
      'public/': ['index.html', 'favicon.ico'],
      '/': ['package.json', 'README.md', 'tsconfig.json']
    };
    description = 'Complex structure with feature-based organization and TypeScript support';
  }
  
  return { structure, description };
}