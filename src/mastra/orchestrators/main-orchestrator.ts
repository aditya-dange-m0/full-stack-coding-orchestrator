// // ============================================================================
// // LEGACY CODE (COMMENTED OUT)
// // ============================================================================

// /*
// import {
//   executePlannerAgent,
//   executeUIUXAgent,
//   executeBackendCodeGeneration,
//   executeFrontendCodeGeneration,
//   type PlannerInput,
//   type PlannerOutput,
//   type UIUXOutput,
//   type BackendGenerationOutput,
//   type FrontendGenerationOutput
// } from '../agents';
// import { promises as fs } from 'fs';
// import path from 'path';

// // All legacy code is commented out - use the new orchestratorAgent instead
// */

// // ============================================================================
// // NEW AGENT-BASED ORCHESTRATOR
// // ============================================================================

// import { Agent } from '@mastra/core/agent';
// import { Memory } from '@mastra/memory';
// import { createTool } from '@mastra/core/tools';
// import { z } from 'zod';
// import { getBackendModel } from '../utils/model-router';
// import { RuntimeContext } from '@mastra/core/runtime-context';
// import { promises as fs } from 'fs';
// import path from 'path';

// // Import the agent execution functions
// import {
//   executePlannerAgent,
//   executeUIUXAgent,
//   executeBackendCodeGeneration,
//   executeFrontendCodeGeneration,
//   type PlannerOutput,
//   type UIUXOutput,
//   type BackendGenerationOutput,
//   type FrontendGenerationOutput
// } from '../agents';

// /**
//  * Tool for executing the Planner Agent
//  */
// export const plannerTool = createTool({
//   id: 'execute-planner',
//   description: 'Execute the planner agent to create a comprehensive project plan based on user requirements',
//   inputSchema: z.object({
//     userPrompt: z.string().describe('The user\'s project description and requirements'),
//     projectType: z.enum(['web-app', 'api', 'full-stack']).default('full-stack').describe('Type of project to generate'),
//     modelIdentifier: z.string().default('openai:gpt-4o').describe('Model to use for planning')
//   }),
//   outputSchema: z.object({
//     project_name: z.string(),
//     description: z.string(),
//     features: z.array(z.string()),
//     tech_stack: z.object({
//       frontend: z.string(),
//       backend: z.string(),
//       database: z.string()
//     }),
//     database_models: z.array(z.object({
//       name: z.string(),
//       fields: z.array(z.object({
//         name: z.string(),
//         type: z.string(),
//         required: z.boolean()
//       }))
//     })),
//     api_endpoints: z.array(z.object({
//       method: z.string(),
//       path: z.string(),
//       purpose: z.string()
//     }))
//   }),
//   execute: async ({ context }) => {
//     const { userPrompt, projectType, modelIdentifier } = context;
    
//     console.log('🎯 Executing Planner Agent...');
//     console.log(`📝 Prompt: ${userPrompt}`);
//     console.log(`📋 Template: ${projectType}`);
//     console.log(`🤖 Model: ${modelIdentifier}`);

//     const plannerOutput = await executePlannerAgent({
//       prompt: userPrompt,
//       template: projectType,
//       modelIdentifier
//     });

//     console.log('✅ Planning completed successfully');
//     console.log(`📊 Project: ${plannerOutput.project_name}`);
//     console.log(`🎯 Features: ${plannerOutput.features.length}`);

//     return plannerOutput;
//   }
// });

// /**
//  * Tool for executing the UI/UX Agent
//  */
// export const uiuxTool = createTool({
//   id: 'execute-uiux',
//   description: 'Execute the UI/UX agent to create design specifications and component architecture',
//   inputSchema: z.object({
//     projectName: z.string().describe('Name of the project'),
//     description: z.string().describe('Project description'),
//     features: z.array(z.string()).describe('List of project features'),
//     modelIdentifier: z.string().default('openai:gpt-4o').describe('Model to use for UI/UX design')
//   }),
//   outputSchema: z.object({
//     design_approach: z.string(),
//     theme: z.object({
//       primary_color: z.string(),
//       secondary_color: z.string(),
//       background_color: z.string(),
//       text_color: z.string(),
//       accent_color: z.string()
//     }),
//     typography: z.object({
//       font_family: z.string(),
//       heading_style: z.string(),
//       body_style: z.string()
//     }),
//     layout_guidelines: z.array(z.string()),
//     components: z.array(z.string()),
//     user_experience: z.array(z.string()),
//     accessibility: z.array(z.string())
//   }),
//   execute: async ({ context }) => {
//     const { projectName, description, features, modelIdentifier } = context;
    
//     console.log('🎨 Executing UI/UX Agent...');
//     console.log(`📝 Project: ${projectName}`);
//     console.log(`🎯 Features: ${features.length}`);

//     const uiuxOutput = await executeUIUXAgent({
//       projectName,
//       description,
//       features,
//       modelIdentifier
//     });

//     console.log('✅ UI/UX generation completed');
//     console.log(`🧩 Components: ${uiuxOutput.components?.length || 0}`);

//     return uiuxOutput;
//   }
// });

// /**
//  * Tool for executing the Backend Agent
//  */
// export const backendTool = createTool({
//   id: 'execute-backend',
//   description: 'Execute the backend agent to generate FastAPI backend code with MongoDB',
//   inputSchema: z.object({
//     plannerOutput: z.object({
//       project_name: z.string(),
//       description: z.string(),
//       features: z.array(z.string()),
//       tech_stack: z.object({
//         frontend: z.string(),
//         backend: z.string(),
//         database: z.string()
//       }),
//       database_models: z.array(z.object({
//         name: z.string(),
//         fields: z.array(z.object({
//           name: z.string(),
//           type: z.string(),
//           required: z.boolean()
//         }))
//       })),
//       api_endpoints: z.array(z.object({
//         method: z.string(),
//         path: z.string(),
//         purpose: z.string()
//       }))
//     }),
//     modelIdentifier: z.string().default('openai:gpt-4o').describe('Model to use for backend generation')
//   }),
//   outputSchema: z.object({
//     artifacts: z.array(z.object({
//       type: z.string(),
//       filename: z.string(),
//       purpose: z.string(),
//       content: z.string()
//     })),
//     summary: z.object({
//       filesGenerated: z.number(),
//       complexity: z.string(),
//       endpoints: z.array(z.string()),
//       dependencies: z.array(z.string())
//     }),
//     deployment: z.object({
//       command: z.string(),
//       port: z.number(),
//       healthCheck: z.string(),
//       documentation: z.string()
//     })
//   }),
//   execute: async ({ context }) => {
//     const { plannerOutput, modelIdentifier } = context;
    
//     console.log('� Executingo Backend Agent...');
//     console.log(`📝 Project: ${plannerOutput.project_name}`);
//     console.log(`🎯 Features: ${plannerOutput.features.length}`);

//     const backendOutput = await executeBackendCodeGeneration({
//       plannerOutput,
//       modelIdentifier
//     });

//     console.log('✅ Backend generation completed');
//     console.log(`📁 Files: ${backendOutput.summary.filesGenerated}`);
//     console.log(`🔗 Endpoints: ${backendOutput.summary.endpoints.length}`);

//     return backendOutput;
//   }
// });

// /**
//  * Tool for executing the Frontend Agent
//  */
// export const frontendTool = createTool({
//   id: 'execute-frontend',
//   description: 'Execute the frontend agent to generate React/Next.js frontend code',
//   inputSchema: z.object({
//     plannerOutput: z.object({
//       project_name: z.string(),
//       description: z.string(),
//       features: z.array(z.string()),
//       tech_stack: z.object({
//         frontend: z.string(),
//         backend: z.string(),
//         database: z.string()
//       })
//     }),
//     uiuxOutput: z.object({
//       design_approach: z.string(),
//       theme: z.object({
//         primary_color: z.string(),
//         secondary_color: z.string(),
//         background_color: z.string(),
//         text_color: z.string(),
//         accent_color: z.string()
//       }),
//       typography: z.object({
//         font_family: z.string(),
//         heading_style: z.string(),
//         body_style: z.string()
//       }),
//       components: z.array(z.string())
//     }),
//     backendOutput: z.object({
//       summary: z.object({
//         endpoints: z.array(z.string())
//       }),
//       deployment: z.object({
//         port: z.number()
//       })
//     }),
//     modelIdentifier: z.string().default('openai:gpt-4o').describe('Model to use for frontend generation')
//   }),
//   outputSchema: z.object({
//     artifacts: z.array(z.object({
//       type: z.string(),
//       filename: z.string(),
//       purpose: z.string(),
//       content: z.string()
//     })),
//     summary: z.object({
//       filesGenerated: z.number(),
//       complexity: z.string(),
//       components: z.array(z.string()),
//       pages: z.array(z.string()),
//       dependencies: z.array(z.string())
//     }),
//     deployment: z.object({
//       buildCommand: z.string(),
//       devCommand: z.string(),
//       port: z.number(),
//       framework: z.string()
//     })
//   }),
//   execute: async ({ context }) => {
//     const { plannerOutput, uiuxOutput, backendOutput, modelIdentifier } = context;
    
//     console.log('⚛️ Executing Frontend Agent...');
//     console.log(`📝 Project: ${plannerOutput.project_name}`);
//     console.log(`🧩 Components: ${uiuxOutput.components.length}`);

//     const frontendOutput = await executeFrontendCodeGeneration({
//       plannerOutput,
//       uiuxOutput,
//       backendOutput,
//       modelIdentifier
//     });

//     console.log('✅ Frontend generation completed');
//     console.log(`📁 Files: ${frontendOutput.summary.filesGenerated}`);
//     console.log(`🧩 Components: ${frontendOutput.summary.components.length}`);

//     return frontendOutput;
//   }
// });

// /**
//  * Tool for saving generated files
//  */
// export const saveFilesTool = createTool({
//   id: 'save-files',
//   description: 'Save all generated backend and frontend files to the output directory',
//   inputSchema: z.object({
//     backendOutput: z.object({
//       artifacts: z.array(z.object({
//         filename: z.string(),
//         content: z.string()
//       }))
//     }),
//     frontendOutput: z.object({
//       artifacts: z.array(z.object({
//         filename: z.string(),
//         content: z.string()
//       }))
//     }),
//     outputDirectory: z.string().default('./generated-code').describe('Directory to save files to')
//   }),
//   outputSchema: z.object({
//     savedFiles: z.object({
//       backend: z.array(z.string()),
//       frontend: z.array(z.string())
//     }),
//     totalFiles: z.number()
//   }),
//   execute: async ({ context }) => {
//     const { backendOutput, frontendOutput, outputDirectory } = context;
    
//     console.log('💾 Saving Generated Files...');
    
//     const savedFiles = {
//       backend: [] as string[],
//       frontend: [] as string[]
//     };

//     try {
//       // Save backend files
//       console.log('💾 Saving backend files...');
//       for (const artifact of backendOutput.artifacts) {
//         const filePath = path.join(outputDirectory, 'backend', artifact.filename);
        
//         // Ensure directory exists
//         await fs.mkdir(path.dirname(filePath), { recursive: true });
        
//         // Write file
//         await fs.writeFile(filePath, artifact.content, 'utf8');
//         savedFiles.backend.push(filePath);
        
//         console.log(`📄 Saved: backend/${artifact.filename}`);
//       }

//       // Save frontend files
//       console.log('💾 Saving frontend files...');
//       for (const artifact of frontendOutput.artifacts) {
//         const filePath = path.join(outputDirectory, 'frontend', artifact.filename);
        
//         // Ensure directory exists
//         await fs.mkdir(path.dirname(filePath), { recursive: true });
        
//         // Write file
//         await fs.writeFile(filePath, artifact.content, 'utf8');
//         savedFiles.frontend.push(filePath);
        
//         console.log(`📄 Saved: frontend/${artifact.filename}`);
//       }

//       const totalFiles = savedFiles.backend.length + savedFiles.frontend.length;
      
//       console.log(`✅ Saved ${savedFiles.backend.length} backend files`);
//       console.log(`✅ Saved ${savedFiles.frontend.length} frontend files`);

//       return {
//         savedFiles,
//         totalFiles
//       };
//     } catch (error) {
//       console.error('❌ Failed to save generated files:', error)
// // - **Planner Time**: ${result.stats.plannerTime}ms
// // - **Parallel Time**: ${result.stats.parallelTime}ms
// // - **Frontend Time**: ${result.stats.frontendTime}ms
// // - **Total Files Generated**: ${result.stats.totalFiles}

// // ### Backend Generation
// // - **Files Generated**: ${result.backend.summary.filesGenerated}
// // - **Complexity**: ${result.backend.summary.complexity}
// // - **Endpoints**: ${result.backend.summary.endpoints.length}
// // - **Dependencies**: ${result.backend.summary.dependencies.join(', ')}

// // ### Frontend Generation
// // - **Files Generated**: ${result.frontend.summary.filesGenerated}
// // - **Complexity**: ${result.frontend.summary.complexity}
// // - **Components**: ${result.frontend.summary.components.length}
// // - **Pages**: ${result.frontend.summary.pages.length}
// // - **Dependencies**: ${result.frontend.summary.dependencies.join(', ')}

// // ### Generated Files

// // #### Backend Files
// // ${result.generatedFiles.backend.map(file => `- ${file}`).join('\n')}

// // #### Frontend Files
// // ${result.generatedFiles.frontend.map(file => `- ${file}`).join('\n')}

// // ### Next Steps
// // #### Backend
// // ${result.backend.summary.nextSteps.map(step => `- ${step}`).join('\n')}

// // #### Frontend
// // ${result.frontend.summary.nextSteps.map(step => `- ${step}`).join('\n')}

// // ### Deployment Information

// // #### Backend
// // - **Command**: \`${result.backend.deployment.command}\`
// // - **Port**: ${result.backend.deployment.port}
// // - **Health Check**: ${result.backend.deployment.healthCheck}
// // - **Documentation**: ${result.backend.deployment.documentation}

// // #### Frontend
// // - **Build Command**: \`${result.frontend.deployment.buildCommand}\`
// // - **Dev Command**: \`${result.frontend.deployment.devCommand}\`
// // - **Port**: ${result.frontend.deployment.port}
// // - **Framework**: ${result.frontend.deployment.framework}

// // ---
// // *Generated by Mastra Code Generation Orchestrator at ${new Date().toISOString()}*
// // `;

// //       await fs.writeFile(
// //         path.join(outputDir, 'GENERATION-SUMMARY.md'),
// //         summaryReport,
// //         'utf8'
// //       );

// //       // Also save as JSON for programmatic access
// //       await fs.writeFile(
// //         path.join(outputDir, 'generation-result.json'),
// //         JSON.stringify(result, null, 2),
// //         'utf8'
// //       );

// //       console.log('📊 Summary report generated');
// //     } catch (error) {
// //       console.error('❌ Failed to generate summary report:', error);
// //     }
// //   }
// // }

// // /**
// //  * Utility function to execute the complete workflow
// //  * @param userPrompt - User's project description
// //  * @param options - Configuration options
// //  * @returns Complete generation result
// //  */
// // export async function executeCompleteWorkflow(
// //   userPrompt: string,
// //   options: {
// //     projectType?: 'web-app' | 'api' | 'full-stack';
// //     modelIdentifier?: string;
// //     outputDirectory?: string;
// //     maxIterations?: number;
// //   } = {}
// // ): Promise<MainOrchestratorOutput> {
// //   const orchestrator = new MainOrchestrator(options);

// //   return await orchestrator.executeWorkflow({
// //     userPrompt,
// //     ...options
// //   });
// // }

// // /**
// //  * Quick start function for testing
// //  * @param userPrompt - User's project description
// //  * @returns Generation result with default settings
// //  */
// // export async function quickStart(userPrompt: string): Promise<MainOrchestratorOutput> {
// //   console.log('🚀 Quick Start: Complete Code Generation');

// //   return await executeCompleteWorkflow(userPrompt, {
// //     projectType: 'full-stack',
// //     modelIdentifier: 'openai:gpt-4o',
// //     outputDirectory: './generated-code',
// //     maxIterations: 3
// //   });
// // }

// // ============================================================================
// // NEW AGENT-BASED ORCHESTRATOR
// // ============================================================================

// import { Agent } from '@mastra/core/agent';
// import { Memory } from '@mastra/memory';
// import { createTool } from '@mastra/core/tools';
// import { z } from 'zod';
// import { getBackendModel } from '../utils/model-router';
// import { RuntimeContext } from '@mastra/core/runtime-context';

// /**
//  * Tool for executing the Planner Agent
//  */
// export const plannerTool = createTool({
//   id: 'execute-planner',
//   description: 'Execute the planner agent to create a comprehensive project plan based on user requirements',
//   inputSchema: z.object({
//     userPrompt: z.string().describe('The user\'s project description and requirements'),
//     projectType: z.enum(['web-app', 'api', 'full-stack']).default('full-stack').describe('Type of project to generate'),
//     modelIdentifier: z.string().default('openai:gpt-4o').describe('Model to use for planning')
//   }),
//   outputSchema: z.object({
//     project_name: z.string(),
//     description: z.string(),
//     features: z.array(z.string()),
//     tech_stack: z.object({
//       frontend: z.string(),
//       backend: z.string(),
//       database: z.string()
//     }),
//     database_models: z.array(z.object({
//       name: z.string(),
//       fields: z.array(z.object({
//         name: z.string(),
//         type: z.string(),
//         required: z.boolean()
//       }))
//     })),
//     api_endpoints: z.array(z.object({
//       method: z.string(),
//       path: z.string(),
//       purpose: z.string()
//     }))
//   }),
//   execute: async ({ context }) => {
//     const { userPrompt, projectType, modelIdentifier } = context;
    
//     console.log('🎯 Executing Planner Agent...');
//     console.log(`📝 Prompt: ${userPrompt}`);
//     console.log(`📋 Template: ${projectType}`);
//     console.log(`🤖 Model: ${modelIdentifier}`);

//     const plannerOutput = await executePlannerAgent({
//       prompt: userPrompt,
//       template: projectType,
//       modelIdentifier
//     });

//     console.log('✅ Planning completed successfully');
//     console.log(`📊 Project: ${plannerOutput.project_name}`);
//     console.log(`🎯 Features: ${plannerOutput.features.length}`);

//     return plannerOutput;
//   }
// });

// /**
//  * Tool for executing the UI/UX Agent
//  */
// export const uiuxTool = createTool({
//   id: 'execute-uiux',
//   description: 'Execute the UI/UX agent to create design specifications and component architecture',
//   inputSchema: z.object({
//     projectName: z.string().describe('Name of the project'),
//     description: z.string().describe('Project description'),
//     features: z.array(z.string()).describe('List of project features'),
//     modelIdentifier: z.string().default('openai:gpt-4o').describe('Model to use for UI/UX design')
//   }),
//   outputSchema: z.object({
//     design_approach: z.string(),
//     theme: z.object({
//       primary_color: z.string(),
//       secondary_color: z.string(),
//       background_color: z.string(),
//       text_color: z.string(),
//       accent_color: z.string()
//     }),
//     typography: z.object({
//       font_family: z.string(),
//       heading_style: z.string(),
//       body_style: z.string()
//     }),
//     layout_guidelines: z.array(z.string()),
//     components: z.array(z.string()),
//     user_experience: z.array(z.string()),
//     accessibility: z.array(z.string())
//   }),
//   execute: async ({ context }) => {
//     const { projectName, description, features, modelIdentifier } = context;
    
//     console.log('🎨 Executing UI/UX Agent...');
//     console.log(`📝 Project: ${projectName}`);
//     console.log(`🎯 Features: ${features.length}`);

//     const uiuxOutput = await executeUIUXAgent({
//       projectName,
//       description,
//       features,
//       modelIdentifier
//     });

//     console.log('✅ UI/UX generation completed');
//     console.log(`🧩 Components: ${uiuxOutput.components?.length || 0}`);

//     return uiuxOutput;
//   }
// });

// /**
//  * Tool for executing the Backend Agent
//  */
// export const backendTool = createTool({
//   id: 'execute-backend',
//   description: 'Execute the backend agent to generate FastAPI backend code with MongoDB',
//   inputSchema: z.object({
//     plannerOutput: z.object({
//       project_name: z.string(),
//       description: z.string(),
//       features: z.array(z.string()),
//       tech_stack: z.object({
//         frontend: z.string(),
//         backend: z.string(),
//         database: z.string()
//       }),
//       database_models: z.array(z.object({
//         name: z.string(),
//         fields: z.array(z.object({
//           name: z.string(),
//           type: z.string(),
//           required: z.boolean()
//         }))
//       })),
//       api_endpoints: z.array(z.object({
//         method: z.string(),
//         path: z.string(),
//         purpose: z.string()
//       }))
//     }),
//     modelIdentifier: z.string().default('openai:gpt-4o').describe('Model to use for backend generation')
//   }),
//   outputSchema: z.object({
//     artifacts: z.array(z.object({
//       type: z.string(),
//       filename: z.string(),
//       purpose: z.string(),
//       content: z.string()
//     })),
//     summary: z.object({
//       filesGenerated: z.number(),
//       complexity: z.string(),
//       endpoints: z.array(z.string()),
//       dependencies: z.array(z.string())
//     }),
//     deployment: z.object({
//       command: z.string(),
//       port: z.number(),
//       healthCheck: z.string(),
//       documentation: z.string()
//     })
//   }),
//   execute: async ({ context }) => {
//     const { plannerOutput, modelIdentifier } = context;
    
//     console.log('🔧 Executing Backend Agent...');
//     console.log(`📝 Project: ${plannerOutput.project_name}`);
//     console.log(`🎯 Features: ${plannerOutput.features.length}`);

//     const backendOutput = await executeBackendCodeGeneration({
//       plannerOutput,
//       modelIdentifier
//     });

//     console.log('✅ Backend generation completed');
//     console.log(`📁 Files: ${backendOutput.summary.filesGenerated}`);
//     console.log(`🔗 Endpoints: ${backendOutput.summary.endpoints.length}`);

//     return backendOutput;
//   }
// });

// /**
//  * Tool for executing the Frontend Agent
//  */
// export const frontendTool = createTool({
//   id: 'execute-frontend',
//   description: 'Execute the frontend agent to generate React/Next.js frontend code',
//   inputSchema: z.object({
//     plannerOutput: z.object({
//       project_name: z.string(),
//       description: z.string(),
//       features: z.array(z.string()),
//       tech_stack: z.object({
//         frontend: z.string(),
//         backend: z.string(),
//         database: z.string()
//       })
//     }),
//     uiuxOutput: z.object({
//       design_approach: z.string(),
//       theme: z.object({
//         primary_color: z.string(),
//         secondary_color: z.string(),
//         background_color: z.string(),
//         text_color: z.string(),
//         accent_color: z.string()
//       }),
//       typography: z.object({
//         font_family: z.string(),
//         heading_style: z.string(),
//         body_style: z.string()
//       }),
//       components: z.array(z.string())
//     }),
//     backendOutput: z.object({
//       summary: z.object({
//         endpoints: z.array(z.string())
//       }),
//       deployment: z.object({
//         port: z.number()
//       })
//     }),
//     modelIdentifier: z.string().default('openai:gpt-4o').describe('Model to use for frontend generation')
//   }),
//   outputSchema: z.object({
//     artifacts: z.array(z.object({
//       type: z.string(),
//       filename: z.string(),
//       purpose: z.string(),
//       content: z.string()
//     })),
//     summary: z.object({
//       filesGenerated: z.number(),
//       complexity: z.string(),
//       components: z.array(z.string()),
//       pages: z.array(z.string()),
//       dependencies: z.array(z.string())
//     }),
//     deployment: z.object({
//       buildCommand: z.string(),
//       devCommand: z.string(),
//       port: z.number(),
//       framework: z.string()
//     })
//   }),
//   execute: async ({ context }) => {
//     const { plannerOutput, uiuxOutput, backendOutput, modelIdentifier } = context;
    
//     console.log('⚛️ Executing Frontend Agent...');
//     console.log(`📝 Project: ${plannerOutput.project_name}`);
//     console.log(`🧩 Components: ${uiuxOutput.components.length}`);

//     const frontendOutput = await executeFrontendCodeGeneration({
//       plannerOutput,
//       uiuxOutput,
//       backendOutput,
//       modelIdentifier
//     });

//     console.log('✅ Frontend generation completed');
//     console.log(`📁 Files: ${frontendOutput.summary.filesGenerated}`);
//     console.log(`🧩 Components: ${frontendOutput.summary.components.length}`);

//     return frontendOutput;
//   }
// });

// /**
//  * Tool for saving generated files
//  */
// export const saveFilesTool = createTool({
//   id: 'save-files',
//   description: 'Save all generated backend and frontend files to the output directory',
//   inputSchema: z.object({
//     backendOutput: z.object({
//       artifacts: z.array(z.object({
//         filename: z.string(),
//         content: z.string()
//       }))
//     }),
//     frontendOutput: z.object({
//       artifacts: z.array(z.object({
//         filename: z.string(),
//         content: z.string()
//       }))
//     }),
//     outputDirectory: z.string().default('./generated-code').describe('Directory to save files to')
//   }),
//   outputSchema: z.object({
//     savedFiles: z.object({
//       backend: z.array(z.string()),
//       frontend: z.array(z.string())
//     }),
//     totalFiles: z.number()
//   }),
//   execute: async ({ context }) => {
//     const { backendOutput, frontendOutput, outputDirectory } = context;
    
//     console.log('💾 Saving Generated Files...');
    
//     const savedFiles = {
//       backend: [] as string[],
//       frontend: [] as string[]
//     };

//     try {
//       // Save backend files
//       console.log('💾 Saving backend files...');
//       for (const artifact of backendOutput.artifacts) {
//         const filePath = path.join(outputDirectory, 'backend', artifact.filename);
        
//         // Ensure directory exists
//         await fs.mkdir(path.dirname(filePath), { recursive: true });
        
//         // Write file
//         await fs.writeFile(filePath, artifact.content, 'utf8');
//         savedFiles.backend.push(filePath);
        
//         console.log(`📄 Saved: backend/${artifact.filename}`);
//       }

//       // Save frontend files
//       console.log('💾 Saving frontend files...');
//       for (const artifact of frontendOutput.artifacts) {
//         const filePath = path.join(outputDirectory, 'frontend', artifact.filename);
        
//         // Ensure directory exists
//         await fs.mkdir(path.dirname(filePath), { recursive: true });
        
//         // Write file
//         await fs.writeFile(filePath, artifact.content, 'utf8');
//         savedFiles.frontend.push(filePath);
        
//         console.log(`📄 Saved: frontend/${artifact.filename}`);
//       }

//       const totalFiles = savedFiles.backend.length + savedFiles.frontend.length;
      
//       console.log(`✅ Saved ${savedFiles.backend.length} backend files`);
//       console.log(`✅ Saved ${savedFiles.frontend.length} frontend files`);

//       return {
//         savedFiles,
//         totalFiles
//       };
//     } catch (error) {
//       console.error('❌ Failed to save generated files:', error);
//       throw error;
//     }
//   }
// });

// /**
//  * Orchestrator Agent that manages the complete code generation workflow
//  * Uses working memory to maintain state and coordinate between different agents
//  */
// export const orchestratorAgent = new Agent({
//   name: 'Code Generation Orchestrator',
//   description: 'Orchestrates the complete code generation workflow by coordinating planner, UI/UX, backend, and frontend agents',
//   instructions: `You are the Code Generation Orchestrator, responsible for managing the complete workflow of generating full-stack applications.

// Your workflow follows these steps:
// 1. **Planning Phase**: Use the planner tool to analyze user requirements and create a comprehensive project plan
// 2. **Parallel Design & Backend Phase**: Execute UI/UX and backend generation in parallel using the planner output
// 3. **Frontend Phase**: Generate frontend code using outputs from all previous phases
// 4. **File Saving Phase**: Save all generated files to the output directory
// 5. **Summary Generation**: Provide a comprehensive summary of the generated project

// IMPORTANT WORKFLOW RULES:
// - Always start with the planner tool to understand the project requirements
// - Update working memory after each major phase to track progress
// - Use parallel execution for UI/UX and backend when possible
// - Ensure frontend generation has access to both UI/UX and backend outputs
// - Always save files after generation is complete
// - Provide detailed progress updates and final summary

// WORKING MEMORY MANAGEMENT:
// - Track the current phase of the workflow
// - Store outputs from each agent for use in subsequent phases
// - Maintain project metadata and generation statistics
// - Record any errors or issues encountered

// Be thorough, methodical, and ensure each phase completes successfully before proceeding to the next.`,

//   model: ({ runtimeContext }) => {
//     const modelId = (runtimeContext?.get('modelIdentifier') as string) || 'openai:gpt-4o';
//     const { model } = getBackendModel(modelId);
//     return model;
//   },

//   tools: {
//     plannerTool,
//     uiuxTool,
//     backendTool,
//     frontendTool,
//     saveFilesTool
//   },

//   memory: new Memory({
//     options: {
//       workingMemory: {
//         enabled: true,
//         scope: 'thread',
//         template: `# Code Generation Orchestrator - Working Memory

// ## Current Project
// - **Project Name**: 
// - **Description**: 
// - **Project Type**: 
// - **Model**: 

// ## Workflow Status
// - **Current Phase**: 
// - **Completed Phases**: 
// - **Next Phase**: 

// ## Generated Outputs
// - **Planner Output**: 
// - **UI/UX Output**: 
// - **Backend Output**: 
// - **Frontend Output**: 

// ## Generation Statistics
// - **Total Time**: 
// - **Files Generated**: 
// - **Backend Files**: 
// - **Frontend Files**: 
// - **Components Created**: 
// - **API Endpoints**: 

// ## Issues & Notes
// - **Errors Encountered**: 
// - **Warnings**: 
// - **Special Considerations**: 
// `
//       }
//     }
//   }),

//   defaultGenerateOptions: ({ runtimeContext }) => {
//     const modelId = (runtimeContext?.get('modelIdentifier') as string) || 'openai:gpt-4o';
//     const { config } = getBackendModel(modelId);

//     return {
//       temperature: config.temperature,
//       maxTokens: config.maxTokens,
//       maxRetries: 3,
//       maxSteps: 10, // Allow multiple tool calls for the complete workflow
//       onStepFinish: ({ text, toolCalls, finishReason, usage }) => {
//         console.log('Orchestrator Agent Step:', {
//           textLength: text?.length || 0,
//           toolCallsCount: toolCalls?.length || 0,
//           finishReason,
//           tokensUsed: usage?.totalTokens || 0
//         });
//       }
//     };
//   }
// });

// /**
//  * Execute the complete code generation workflow using the orchestrator agent
//  */
// export async function executeOrchestratorWorkflow(
//   userPrompt: string,
//   options: {
//     projectType?: 'web-app' | 'api' | 'full-stack';
//     modelIdentifier?: string;
//     outputDirectory?: string;
//     threadId?: string;
//     resourceId?: string;
//   } = {}
// ): Promise<any> {
//   const {
//     projectType = 'full-stack',
//     modelIdentifier = 'openai:gpt-4o',
//     outputDirectory = './generated-code',
//     threadId = `orchestrator-${Date.now()}`,
//     resourceId = 'code-generation-user'
//   } = options;

//   console.log('🚀 Starting Orchestrator-Based Code Generation Workflow...');
//   console.log(`📝 User Prompt: ${userPrompt}`);
//   console.log(`🎯 Project Type: ${projectType}`);
//   console.log(`🤖 Model: ${modelIdentifier}`);
//   console.log(`📁 Output Directory: ${outputDirectory}`);

//   // Setup runtime context
//   const runtimeContext = new RuntimeContext();
//   runtimeContext.set('modelIdentifier', modelIdentifier);
//   runtimeContext.set('projectType', projectType);
//   runtimeContext.set('outputDirectory', outputDirectory);

//   // Setup output directory
//   await fs.mkdir(outputDirectory, { recursive: true });
//   await fs.mkdir(path.join(outputDirectory, 'backend'), { recursive: true });
//   await fs.mkdir(path.join(outputDirectory, 'frontend'), { recursive: true });
//   await fs.mkdir(path.join(outputDirectory, 'planning'), { recursive: true });

//   try {
//     const startTime = Date.now();

//     // Execute the orchestrator agent
//     const response = await orchestratorAgent.generate(
//       `Please execute the complete code generation workflow for the following project:

// User Requirements: ${userPrompt}

// Project Configuration:
// - Project Type: ${projectType}
// - Model: ${modelIdentifier}
// - Output Directory: ${outputDirectory}

// Please follow the complete workflow:
// 1. Execute planning phase
// 2. Execute UI/UX and backend phases in parallel
// 3. Execute frontend phase with all previous outputs
// 4. Save all generated files
// 5. Provide a comprehensive summary

// Ensure each phase completes successfully and update working memory throughout the process.`,
//       {
//         runtimeContext,
//         memory: {
//           resourceId,
//           threadId
//         },
//         maxSteps: 15 // Allow enough steps for the complete workflow
//       }
//     );

//     const totalTime = Date.now() - startTime;

//     console.log('\n🎉 ORCHESTRATOR WORKFLOW COMPLETED!');
//     console.log(`📊 Total Time: ${totalTime}ms`);
//     console.log(`📂 Output Directory: ${outputDirectory}`);

//     return {
//       success: true,
//       response: response.text,
//       totalTime,
//       outputDirectory,
//       threadId,
//       resourceId
//     };

//   } catch (error) {
//     console.error('❌ Orchestrator workflow failed:', error);
//     throw new Error(`Orchestrator workflow failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
//   }
// }

// /**
//  * Quick start function using the orchestrator agent
//  */
// export async function quickStartOrchestrator(userPrompt: string): Promise<any> {
//   console.log('🚀 Quick Start: Orchestrator-Based Code Generation');
  
//   return await executeOrchestratorWorkflow(userPrompt, {
//     projectType: 'full-stack',
//     modelIdentifier: 'openai:gpt-4o',
//     outputDirectory: './generated-code'
//   });
// }*/


// // ============================================================================
// // NOTE: The new orchestrator agent has been moved to main-orchestrator-v1.ts
// // This file contains legacy code that has been commented out.
// // Use the orchestratorAgent from main-orchestrator-v1.ts instead.
// // ============================================================================