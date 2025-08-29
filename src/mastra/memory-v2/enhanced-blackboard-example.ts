/**
 * Example: Enhanced Blackboard Pattern in Action
 * 
 * This example demonstrates how the enhanced blackboard pattern works
 * with complex schemas and flexible orchestration.
 */

import { BlackboardOrchestrator, OrchestratorConfig } from './blackboard-orchestrator';
import { enhancedBlackboard } from './enhanced-blackboard';

/**
 * Run the enhanced blackboard example
 */
export async function runEnhancedBlackboardExample(): Promise<void> {
  console.log('🚀 Enhanced Blackboard Pattern Example');
  console.log('=====================================\n');

  try {
    // Define project configuration
    const config: OrchestratorConfig = {
      projectName: 'Advanced Todo Application',
      description: 'A comprehensive todo application with advanced features',
      requirements: [
        'User authentication and authorization',
        'Task management with categories and priorities',
        'Real-time collaboration features',
        'Mobile-responsive design',
        'Comprehensive testing suite',
        'Performance monitoring and analytics'
      ],
      deliverables: [
        'Backend API with complete documentation',
        'Frontend application with modern UI',
        'Database schema and migrations',
        'Test suite with high coverage',
        'Deployment configuration',
        'User documentation'
      ],
      timeline: {
        start: new Date().toISOString(),
        end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
        milestones: [
          {
            name: 'Planning Complete',
            date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
            criteria: ['Architecture defined', 'Tech stack selected', 'Requirements validated']
          },
          {
            name: 'MVP Ready',
            date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
            criteria: ['Basic functionality working', 'Core features implemented']
          },
          {
            name: 'Production Ready',
            date: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000).toISOString(),
            criteria: ['All features complete', 'Tests passing', 'Performance optimized']
          }
        ]
      },
      constraints: {
        team_size: 6,
        technology_stack: ['TypeScript', 'React', 'Node.js', 'PostgreSQL'],
        compliance: ['GDPR', 'accessibility']
      }
    };

    // Create and initialize orchestrator
    console.log('📋 Initializing Enhanced Blackboard Orchestrator...');
    const orchestrator = new BlackboardOrchestrator(config);
    await orchestrator.initialize();

    // Set up event listeners
    orchestrator.on('workflow_completed', (workflowId: string) => {
      console.log(`🎉 Workflow completed: ${workflowId}`);
    });

    orchestrator.on('workflow_blocked', (workflowId: string) => {
      console.log(`⚠️ Workflow blocked: ${workflowId}`);
    });

    orchestrator.on('workflow_error', ({ workflowId, error }: { workflowId: string; error: any }) => {
      console.log(`💥 Workflow error: ${workflowId} - ${error.message}`);
    });

    // Start workflow
    console.log('\n🎯 Starting Enhanced Workflow...');
    await orchestrator.startWorkflow();

    // Simulate some data being added by agents
    console.log('\n🤖 Simulating Agent Activities...');
    await simulateAgentActivities();

    // Monitor for a while
    console.log('\n📊 Monitoring Workflow Progress...');
    setTimeout(async () => {
      const status = orchestrator.getWorkflowStatus();
      console.log('\n📈 Current Workflow Status:');
      console.log(`   Workflow ID: ${status.workflowId}`);
      console.log(`   Running: ${status.isRunning}`);
      console.log(`   Steps: ${status.steps.length}`);
      
      status.steps.forEach(step => {
        console.log(`   - ${step.name}: ${step.status}`);
      });

      console.log('\n📊 Blackboard Analytics:');
      const analytics = status.analytics;
      console.log(`   Total Data Items: ${analytics.dataStats.total}`);
      console.log(`   Data by Type:`, Object.keys(analytics.dataStats.byType));
      console.log(`   Recent Events: ${analytics.eventStats.recent.length}`);

      // Stop workflow for demo
      if (status.isRunning) {
        await orchestrator.stopWorkflow();
      }

      console.log('\n✅ Enhanced Blackboard Example Completed!');
    }, 5000); // Monitor for 5 seconds

  } catch (error) {
    console.error('❌ Example failed:', error);
    throw error;
  }
}

/**
 * Simulate agent activities by adding various types of data to blackboard
 */
async function simulateAgentActivities(): Promise<void> {
  // Simulate planner creating a detailed plan
  await enhancedBlackboard.addData({
    type: 'planner',
    subtype: 'architecture_plan',
    payload: {
      architecture: {
        type: 'microservices',
        patterns: ['Repository Pattern', 'CQRS', 'Event Sourcing'],
        principles: ['DRY', 'SOLID', 'Clean Architecture'],
        constraints: ['Stateless services', 'Database per service']
      },
      features: [
        {
          id: 'auth',
          name: 'Authentication System',
          description: 'JWT-based authentication with refresh tokens',
          priority: 'critical',
          complexity: 'moderate',
          dependencies: [],
          acceptance_criteria: ['Users can register', 'Users can login', 'Tokens refresh automatically']
        },
        {
          id: 'tasks',
          name: 'Task Management',
          description: 'CRUD operations for tasks with categories and priorities',
          priority: 'high',
          complexity: 'simple',
          dependencies: ['auth'],
          acceptance_criteria: ['Create tasks', 'Update tasks', 'Delete tasks', 'Categorize tasks']
        }
      ],
      techStack: {
        frontend: {
          framework: 'React 18',
          libraries: ['React Router', 'React Query', 'Zustand'],
          tooling: ['Vite', 'TypeScript', 'ESLint']
        },
        backend: {
          framework: 'Express.js',
          database: 'PostgreSQL',
          caching: 'Redis',
          queue: 'Bull'
        },
        deployment: {
          platform: 'Docker + Kubernetes',
          ci_cd: 'GitHub Actions',
          monitoring: 'Prometheus + Grafana'
        }
      }
    },
    metadata: {
      createdBy: 'planner',
      createdAt: new Date().toISOString(),
      version: 1,
      priority: 'high',
      status: 'review',
      tags: ['architecture', 'planning', 'technical'],
      dependencies: ['project_requirements'],
      affects: ['backend', 'frontend', 'testing']
    },
    access: {
      readable_by: ['all'],
      writable_by: ['planner', 'orchestrator'],
      notify_on_change: ['backend', 'frontend', 'uiux']
    }
  });

  // Simulate UI/UX designer creating design system
  await enhancedBlackboard.addData({
    type: 'uiux',
    subtype: 'design_system',
    payload: {
      design_system: {
        brand: {
          name: 'TodoPro',
          colors: {
            primary: '#3B82F6',
            secondary: '#10B981',
            accent: '#F59E0B',
            neutral: {
              '50': '#F9FAFB',
              '100': '#F3F4F6',
              '500': '#6B7280',
              '900': '#111827'
            }
          },
          typography: {
            heading: {
              font_family: 'Inter',
              weights: [400, 600, 700],
              sizes: {
                'h1': '2.5rem',
                'h2': '2rem',
                'h3': '1.5rem'
              }
            },
            body: {
              font_family: 'Inter',
              weights: [400, 500],
              line_height: 1.6
            }
          }
        },
        components: [
          {
            name: 'Button',
            category: 'input',
            variants: [
              { name: 'primary', properties: { bg: 'primary', color: 'white' } },
              { name: 'secondary', properties: { bg: 'secondary', color: 'white' } },
              { name: 'outline', properties: { border: 'primary', color: 'primary' } }
            ],
            states: ['default', 'hover', 'active', 'disabled'],
            accessibility: {
              aria_labels: ['button'],
              keyboard_support: true,
              screen_reader: true
            }
          }
        ]
      }
    },
    metadata: {
      createdBy: 'uiux',
      createdAt: new Date().toISOString(),
      version: 1,
      priority: 'medium',
      status: 'draft',
      tags: ['design', 'ui', 'components'],
      dependencies: ['architecture_plan'],
      affects: ['frontend']
    },
    access: {
      readable_by: ['all'],
      writable_by: ['uiux'],
      notify_on_change: ['frontend']
    }
  });

  // Simulate backend developer creating API spec
  await enhancedBlackboard.addData({
    type: 'backend',
    subtype: 'api_specification',
    payload: {
      api: {
        endpoints: [
          {
            method: 'POST',
            path: '/auth/register',
            summary: 'Register new user',
            parameters: [],
            request_body: {
              email: { type: 'string', required: true },
              password: { type: 'string', required: true },
              name: { type: 'string', required: true }
            },
            responses: {
              '201': {
                description: 'User registered successfully',
                schema: { id: 'string', email: 'string', name: 'string' }
              },
              '400': {
                description: 'Validation error',
                schema: { error: 'string' }
              }
            },
            auth_required: false
          },
          {
            method: 'GET',
            path: '/tasks',
            summary: 'Get user tasks',
            parameters: [
              { name: 'category', type: 'string', required: false, description: 'Filter by category' },
              { name: 'priority', type: 'string', required: false, description: 'Filter by priority' }
            ],
            responses: {
              '200': {
                description: 'Tasks retrieved successfully',
                schema: { tasks: 'array' }
              }
            },
            auth_required: true
          }
        ]
      }
    },
    metadata: {
      createdBy: 'backend',
      createdAt: new Date().toISOString(),
      version: 1,
      priority: 'high',
      status: 'review',
      tags: ['api', 'backend', 'specification'],
      dependencies: ['architecture_plan'],
      affects: ['frontend', 'testing']
    },
    access: {
      readable_by: ['all'],
      writable_by: ['backend'],
      notify_on_change: ['frontend', 'testing']
    }
  });

  console.log('   ✅ Simulated planner creating architecture plan');
  console.log('   ✅ Simulated UI/UX designer creating design system');
  console.log('   ✅ Simulated backend developer creating API specification');
}
