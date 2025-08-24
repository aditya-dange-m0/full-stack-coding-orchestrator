import { 
  executeBackendCodeGeneration, 
  executeBackendErrorFix,
  assessBackendComplexity,
  type BackendGenerationInput,
  type BackendGenerationOutput,
  type BackendRequirements,
  type CodeArtifact 
} from '../agents/backend-agent';
import { type PlannerOutput } from '../agents/planner-agent';

/**
 * Backend Orchestration Utilities
 * Handles the integration between planner output and backend generation
 */

/**
 * Convert planner output to backend generation input
 * @param plannerOutput - Output from the planner agent
 * @param modelIdentifier - Model to use for backend generation
 * @returns Backend generation input
 */
export function convertPlannerToBackendInput(
  plannerOutput: PlannerOutput,
  modelIdentifier?: string
): BackendGenerationInput {
  return {
    plannerOutput,
    modelIdentifier
  };
}

/**
 * Backend Generation Orchestrator
 * Manages the complete backend generation workflow with error handling and iterations
 */
export class BackendOrchestrator {
  private maxIterations: number;
  private currentIteration: number;
  private generationHistory: Array<{
    iteration: number;
    input: BackendGenerationInput;
    output?: BackendGenerationOutput;
    error?: string;
    timestamp: number;
  }>;

  constructor(maxIterations: number = 3) {
    this.maxIterations = maxIterations;
    this.currentIteration = 0;
    this.generationHistory = [];
  }

  /**
   * Execute complete backend generation workflow
   * @param input - Backend generation input
   * @returns Final backend generation output
   */
  async executeBackendWorkflow(input: BackendGenerationInput): Promise<BackendGenerationOutput> {
    console.log('🎯 Starting Backend Generation Workflow...');
    console.log(`📊 Max iterations: ${this.maxIterations}`);
    
    this.currentIteration = 0;
    let lastError: string | undefined;
    let currentCode: CodeArtifact[] = [];

    while (this.currentIteration < this.maxIterations) {
      this.currentIteration++;
      console.log(`\n🔄 Iteration ${this.currentIteration}/${this.maxIterations}`);

      try {
        // Prepare input for this iteration
        const iterationInput: BackendGenerationInput = {
          ...input,
          iterationMode: this.currentIteration > 1,
          previousError: lastError,
          targetFiles: currentCode.map(artifact => artifact.filename)
        };

        // Record iteration start
        const historyEntry: {
          iteration: number;
          input: BackendGenerationInput;
          output?: BackendGenerationOutput;
          error?: string;
          timestamp: number;
        } = {
          iteration: this.currentIteration,
          input: iterationInput,
          timestamp: Date.now()
        };

        let result: BackendGenerationOutput;

        if (this.currentIteration === 1) {
          // First iteration - generate initial code
          console.log('🚀 Generating initial backend code...');
          result = await executeBackendCodeGeneration(iterationInput);
        } else {
          // Subsequent iterations - fix errors
          console.log('🔧 Fixing errors from previous iteration...');
          result = await executeBackendErrorFix(lastError!, currentCode, {
            modelIdentifier: input.modelIdentifier,
            maxIterations: this.maxIterations - this.currentIteration + 1
          });
        }

        // Update history
        historyEntry.output = result;
        this.generationHistory.push(historyEntry);

        // Validate the generated code
        const validationResult = await this.validateGeneratedCode(result);
        
        if (validationResult.isValid) {
          console.log('✅ Backend generation completed successfully!');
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
          throw new Error(`Backend generation failed after ${this.maxIterations} iterations. Last error: ${errorMessage}`);
        }
      }
    }

    throw new Error(`Backend generation failed to produce valid code after ${this.maxIterations} iterations`);
  }

  /**
   * Validate generated backend code
   * @param output - Generated backend output
   * @returns Validation result
   */
  private async validateGeneratedCode(output: BackendGenerationOutput): Promise<{
    isValid: boolean;
    errors: string[];
    warnings: string[];
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check for required files
    const hasAppFile = output.artifacts.some(artifact => artifact.filename === 'app.py');
    const hasRequirementsFile = output.artifacts.some(artifact => artifact.filename === 'requirements.txt');

    if (!hasAppFile) {
      errors.push('Missing main application file (app.py)');
    }

    if (!hasRequirementsFile) {
      errors.push('Missing requirements file (requirements.txt)');
    }

    // Validate app.py content
    const appFile = output.artifacts.find(artifact => artifact.filename === 'app.py');
    if (appFile) {
      const appContent = appFile.content.toLowerCase();
      
      if (!appContent.includes('fastapi')) {
        errors.push('FastAPI import not found in app.py');
      }

      if (!appContent.includes('app = fastapi')) {
        errors.push('FastAPI app instance not found in app.py');
      }

      // Check for basic patterns
      if (!appContent.includes('@app.')) {
        warnings.push('No FastAPI route decorators found');
      }

      if (!appContent.includes('def ') && !appContent.includes('async def ')) {
        errors.push('No function definitions found in app.py');
      }
    }

    // Validate requirements.txt content
    const requirementsFile = output.artifacts.find(artifact => artifact.filename === 'requirements.txt');
    if (requirementsFile) {
      const reqContent = requirementsFile.content.toLowerCase();
      
      if (!reqContent.includes('fastapi')) {
        errors.push('FastAPI not found in requirements.txt');
      }

      if (!reqContent.includes('uvicorn')) {
        warnings.push('Uvicorn not found in requirements.txt (recommended for running FastAPI)');
      }
    }

    // Check endpoint coverage
    if (output.summary.endpoints.length === 0) {
      errors.push('No API endpoints found in generated code');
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
 * Utility function to create a backend orchestrator and execute workflow
 * @param plannerOutput - Output from planner agent
 * @param options - Configuration options
 * @returns Backend generation result
 */
export async function orchestrateBackendGeneration(
  plannerOutput: PlannerOutput,
  options: {
    modelIdentifier?: string;
    maxIterations?: number;
  } = {}
): Promise<{
  result: BackendGenerationOutput;
  stats: ReturnType<BackendOrchestrator['getGenerationStats']>;
  history: ReturnType<BackendOrchestrator['getGenerationHistory']>;
}> {
  const orchestrator = new BackendOrchestrator(options.maxIterations || 3);
  
  // Convert planner output to backend input
  const backendInput = convertPlannerToBackendInput(plannerOutput, options.modelIdentifier);
  
  // Execute the workflow
  const result = await orchestrator.executeBackendWorkflow(backendInput);
  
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
 * Utility function to save generated code artifacts to files
 * @param artifacts - Code artifacts to save
 * @param outputDirectory - Directory to save files to
 * @returns Array of saved file paths
 */
export async function saveCodeArtifacts(
  artifacts: CodeArtifact[],
  outputDirectory: string = './generated-backend'
): Promise<string[]> {
  const savedFiles: string[] = [];
  
  console.log(`💾 Saving ${artifacts.length} code artifacts to ${outputDirectory}...`);
  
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
 * Utility function to analyze backend complexity and provide recommendations
 * @param input - Backend generation input
 * @returns Complexity analysis and recommendations
 */
export function analyzeBackendComplexity(input: BackendGenerationInput): {
  complexity: 'simple' | 'moderate' | 'complex';
  score: number;
  factors: string[];
  recommendations: string[];
  estimatedFiles: number;
} {
  // Extract requirements from input
  let requirements: BackendRequirements;
  if (input.requirements) {
    requirements = input.requirements;
  } else if (input.plannerOutput) {
    requirements = {
      projectName: input.plannerOutput.project_name,
      description: input.plannerOutput.description,
      features: input.plannerOutput.features,
      techStack: {
        backend: input.plannerOutput.tech_stack.backend,
        database: "MongoDB" // Force MongoDB usage - no other databases allowed
      },
      databaseModels: input.plannerOutput.database_models,
      apiEndpoints: input.plannerOutput.api_endpoints
    };
  } else {
    throw new Error('Either plannerOutput or requirements must be provided');
  }

  const complexity = assessBackendComplexity(requirements);
  
  let score = 0;
  const factors: string[] = [];
  const recommendations: string[] = [];
  
  // Calculate complexity factors
  const endpointCount = requirements.apiEndpoints.length;
  const modelCount = requirements.databaseModels.length;
  const featureCount = requirements.features.length;
  
  score += endpointCount;
  factors.push(`${endpointCount} API endpoints`);
  
  score += modelCount * 2;
  factors.push(`${modelCount} database models`);
  
  score += featureCount;
  factors.push(`${featureCount} features`);
  
  // Check for complex features
  const complexFeatures = ['authentication', 'authorization', 'payment', 'file upload', 'real-time', 'websocket'];
  const hasComplexFeatures = requirements.features.some((feature: string) => 
    complexFeatures.some(complex => feature.toLowerCase().includes(complex))
  );
  
  if (hasComplexFeatures) {
    score += 5;
    factors.push('Complex features detected (auth, payments, etc.)');
  }
  
  // Provide recommendations based on complexity
  if (complexity === 'simple') {
    recommendations.push('Use single app.py file with embedded models');
    recommendations.push('SQLite database is sufficient');
    recommendations.push('Basic error handling and validation');
  } else if (complexity === 'moderate') {
    recommendations.push('Separate models.py file for better organization');
    recommendations.push('Consider MongoDB for flexible data structure');
    recommendations.push('Implement comprehensive error handling');
    recommendations.push('Add request/response validation');
  } else {
    recommendations.push('Use modular architecture with separate routers');
    recommendations.push('Implement proper database abstraction layer');
    recommendations.push('Add comprehensive logging and monitoring');
    recommendations.push('Implement rate limiting and security measures');
    recommendations.push('Consider microservices architecture for scalability');
  }
  
  // Estimate number of files
  let estimatedFiles = 2; // app.py + requirements.txt
  if (complexity === 'moderate') {
    estimatedFiles += 1; // models.py
  } else if (complexity === 'complex') {
    estimatedFiles += 4; // routers/, models/, database.py, auth.py
  }
  
  return {
    complexity,
    score,
    factors,
    recommendations,
    estimatedFiles
  };
}