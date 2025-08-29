/**
 * Blackboard-Aware Orchestrator
 * 
 * This orchestrator uses the enhanced blackboard pattern to coordinate
 * multi-agent workflows without rigid schema requirements.
 * 
 * The orchestrator:
 * 1. Initializes the blackboard with project requirements
 * 2. Registers all available agents
 * 3. Monitors blackboard state for workflow progress
 * 4. Provides high-level coordination and error handling
 * 5. Generates final deliverables
 */

import { EventEmitter } from 'events';
import { enhancedBlackboard, EnhancedBlackboard, AgentCapability, BlackboardEvent } from './enhanced-blackboard';
import { ComplexBlackboardData, PlannerData, BackendData, FrontendData, UIUXData, TestingData, DebuggingData } from './complex-blackboard-schemas';

// ============================================================================
// ORCHESTRATOR CONFIGURATION
// ============================================================================

export interface OrchestratorConfig {
  projectName: string;
  description: string;
  requirements: string[];
  deliverables: string[];
  timeline?: {
    start: string;
    end: string;
    milestones: Array<{ name: string; date: string; criteria: string[] }>;
  };
  constraints?: {
    budget?: number;
    team_size?: number;
    technology_stack?: string[];
    compliance?: string[];
  };
}

export interface WorkflowStep {
  id: string;
  name: string;
  description: string;
  requiredAgents: string[];
  inputs: string[];
  outputs: string[];
  dependencies: string[];
  estimatedDuration: number;
  status: 'pending' | 'active' | 'completed' | 'blocked' | 'failed';
}

// ============================================================================
// BLACKBOARD-AWARE ORCHESTRATOR
// ============================================================================

export class BlackboardOrchestrator extends EventEmitter {
  private blackboard: EnhancedBlackboard;
  private config: OrchestratorConfig;
  private workflow: Map<string, WorkflowStep> = new Map();
  private agents: Map<string, AgentCapability> = new Map();
  private isRunning: boolean = false;
  private workflowId: string;

  constructor(config: OrchestratorConfig) {
    super();
    this.blackboard = enhancedBlackboard;
    this.config = config;
    this.workflowId = `workflow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    this.setupEventListeners();
  }

  // ========================================================================
  // ORCHESTRATOR INITIALIZATION
  // ========================================================================

  /**
   * Initialize the orchestrator and blackboard
   */
  async initialize(): Promise<void> {
    console.log(`🎯 Initializing Blackboard Orchestrator`);
    console.log(`   Project: ${this.config.projectName}`);
    console.log(`   Workflow ID: ${this.workflowId}`);

    // Add initial project requirements to blackboard
    await this.addProjectRequirements();
    
    // Define default workflow steps
    this.defineDefaultWorkflow();
    
    // Register standard agents
    await this.registerStandardAgents();

    console.log(`✅ Orchestrator initialized successfully`);
  }

  /**
   * Add project requirements to blackboard
   */
  private async addProjectRequirements(): Promise<void> {
    const requirementsData = {
      type: 'planner' as const,
      subtype: 'project_requirements',
      payload: {
        project: {
          name: this.config.projectName,
          description: this.config.description,
          requirements: this.config.requirements,
          scope: {
            included: this.config.deliverables,
            excluded: []
          }
        },
        timeline: this.config.timeline || {
          phases: [],
          milestones: []
        },
        constraints: this.config.constraints || {}
      } as Partial<PlannerData>,
      metadata: {
        createdBy: 'orchestrator',
        createdAt: new Date().toISOString(),
        version: 1,
        priority: 'critical' as const,
        status: 'approved' as const,
        tags: ['requirements', 'project', 'initial'],
        dependencies: [],
        affects: ['all']
      },
      access: {
        readable_by: ['all'],
        writable_by: ['orchestrator', 'planner'],
        notify_on_change: ['all']
      }
    };

    await this.blackboard.addData(requirementsData);
  }

  /**
   * Register standard agents with the blackboard
   */
  private async registerStandardAgents(): Promise<void> {
    const standardAgents: AgentCapability[] = [
      {
        agentId: 'planner',
        name: 'Project Planner',
        description: 'Creates comprehensive project plans and architecture',
        capabilities: {
          reads: ['planner'],
          writes: ['planner'],
          triggers: ['data_added', 'workflow_started'],
          dependencies: []
        },
        configuration: {
          priority: 10,
          auto_activate: true,
          max_concurrent_tasks: 1,
          timeout: 300000
        }
      },
      {
        agentId: 'backend',
        name: 'Backend Developer',
        description: 'Generates backend code, APIs, and database schemas',
        capabilities: {
          reads: ['planner', 'backend'],
          writes: ['backend'],
          triggers: ['data_added', 'data_updated'],
          dependencies: ['planner']
        },
        configuration: {
          priority: 8,
          auto_activate: true,
          max_concurrent_tasks: 2,
          timeout: 600000
        }
      },
      {
        agentId: 'frontend',
        name: 'Frontend Developer',
        description: 'Creates user interfaces and client-side functionality',
        capabilities: {
          reads: ['planner', 'backend', 'frontend', 'uiux'],
          writes: ['frontend'],
          triggers: ['data_added', 'data_updated'],
          dependencies: ['planner', 'uiux']
        },
        configuration: {
          priority: 7,
          auto_activate: true,
          max_concurrent_tasks: 2,
          timeout: 600000
        }
      },
      {
        agentId: 'uiux',
        name: 'UI/UX Designer',
        description: 'Creates user experience designs and interfaces',
        capabilities: {
          reads: ['planner', 'uiux'],
          writes: ['uiux'],
          triggers: ['data_added'],
          dependencies: ['planner']
        },
        configuration: {
          priority: 9,
          auto_activate: true,
          max_concurrent_tasks: 1,
          timeout: 400000
        }
      },
      {
        agentId: 'testing',
        name: 'Quality Assurance',
        description: 'Creates tests and ensures code quality',
        capabilities: {
          reads: ['planner', 'backend', 'frontend', 'testing'],
          writes: ['testing'],
          triggers: ['data_added', 'data_updated'],
          dependencies: ['backend', 'frontend']
        },
        configuration: {
          priority: 6,
          auto_activate: true,
          max_concurrent_tasks: 3,
          timeout: 450000
        }
      },
      {
        agentId: 'debugging',
        name: 'Debugging Specialist',
        description: 'Identifies and fixes issues in the codebase',
        capabilities: {
          reads: ['all'],
          writes: ['debugging'],
          triggers: ['alert', 'workflow_failed'],
          dependencies: []
        },
        configuration: {
          priority: 5,
          auto_activate: false, // Manual activation for debugging
          max_concurrent_tasks: 1,
          timeout: 300000
        }
      }
    ];

    for (const agent of standardAgents) {
      await this.blackboard.registerAgent(agent);
      this.agents.set(agent.agentId, agent);
    }
  }

  // ========================================================================
  // WORKFLOW MANAGEMENT
  // ========================================================================

  /**
   * Define the default workflow steps
   */
  private defineDefaultWorkflow(): void {
    const steps: WorkflowStep[] = [
      {
        id: 'planning',
        name: 'Project Planning',
        description: 'Create comprehensive project plan and architecture',
        requiredAgents: ['planner'],
        inputs: ['project_requirements'],
        outputs: ['project_plan', 'architecture_design'],
        dependencies: [],
        estimatedDuration: 30,
        status: 'pending'
      },
      {
        id: 'design',
        name: 'UI/UX Design',
        description: 'Create user experience and interface designs',
        requiredAgents: ['uiux'],
        inputs: ['project_plan'],
        outputs: ['design_system', 'wireframes', 'prototypes'],
        dependencies: ['planning'],
        estimatedDuration: 45,
        status: 'pending'
      },
      {
        id: 'backend_development',
        name: 'Backend Development',
        description: 'Implement backend services and APIs',
        requiredAgents: ['backend'],
        inputs: ['project_plan'],
        outputs: ['backend_code', 'api_spec', 'database_schema'],
        dependencies: ['planning'],
        estimatedDuration: 90,
        status: 'pending'
      },
      {
        id: 'frontend_development',
        name: 'Frontend Development',
        description: 'Implement user interface and client logic',
        requiredAgents: ['frontend'],
        inputs: ['project_plan', 'design_system', 'api_spec'],
        outputs: ['frontend_code', 'components', 'pages'],
        dependencies: ['planning', 'design', 'backend_development'],
        estimatedDuration: 75,
        status: 'pending'
      },
      {
        id: 'testing',
        name: 'Quality Assurance',
        description: 'Create and execute comprehensive tests',
        requiredAgents: ['testing'],
        inputs: ['backend_code', 'frontend_code'],
        outputs: ['test_suite', 'coverage_report', 'bug_reports'],
        dependencies: ['backend_development', 'frontend_development'],
        estimatedDuration: 60,
        status: 'pending'
      }
    ];

    for (const step of steps) {
      this.workflow.set(step.id, step);
    }
  }

  /**
   * Start the workflow execution
   */
  async startWorkflow(): Promise<void> {
    if (this.isRunning) {
      throw new Error('Workflow is already running');
    }

    this.isRunning = true;
    console.log(`🚀 Starting workflow: ${this.workflowId}`);

    try {
      // Emit workflow started event
      await this.emitWorkflowEvent('workflow_started', {
        workflowId: this.workflowId,
        config: this.config,
        steps: Array.from(this.workflow.values())
      });

      // Monitor workflow progress
      this.monitorWorkflowProgress();

    } catch (error) {
      this.isRunning = false;
      console.error(`❌ Workflow failed to start:`, error);
      throw error;
    }
  }

  /**
   * Monitor workflow progress and manage step transitions
   */
  private async monitorWorkflowProgress(): Promise<void> {
    console.log(`📊 Monitoring workflow progress...`);

    // This would typically run in intervals to check progress
    const checkInterval = setInterval(async () => {
      try {
        await this.updateWorkflowStatus();
        
        if (this.isWorkflowCompleted()) {
          clearInterval(checkInterval);
          await this.completeWorkflow();
        } else if (this.isWorkflowBlocked()) {
          clearInterval(checkInterval);
          await this.handleBlockedWorkflow();
        }
      } catch (error) {
        clearInterval(checkInterval);
        console.error(`❌ Error monitoring workflow:`, error);
        await this.handleWorkflowError(error);
      }
    }, 10000); // Check every 10 seconds
  }

  /**
   * Update workflow status based on blackboard data
   */
  private async updateWorkflowStatus(): Promise<void> {
    const analytics = this.blackboard.getAnalytics();
    
    // Update step statuses based on data availability
    this.workflow.forEach((step, stepId) => {
      if (step.status === 'completed') return;

      // Check if required inputs are available
      const inputsAvailable = step.inputs.every(input => 
        analytics.dataStats.byType[input] > 0
      );

      // Check if dependencies are completed
      const dependenciesCompleted = step.dependencies.every(depId => {
        const depStep = this.workflow.get(depId);
        return depStep?.status === 'completed';
      });

      if (inputsAvailable && dependenciesCompleted && step.status === 'pending') {
        step.status = 'active';
        console.log(`▶️ Step activated: ${step.name}`);
      }

      // Check if outputs are produced (step completed)
      const outputsProduced = step.outputs.every(output =>
        analytics.dataStats.byType[output] > 0
      );

      if (outputsProduced && step.status === 'active') {
        step.status = 'completed';
        console.log(`✅ Step completed: ${step.name}`);
      }
    });
  }

  // ========================================================================
  // WORKFLOW STATE MANAGEMENT
  // ========================================================================

  /**
   * Check if workflow is completed
   */
  private isWorkflowCompleted(): boolean {
    return Array.from(this.workflow.values()).every(step => 
      step.status === 'completed'
    );
  }

  /**
   * Check if workflow is blocked
   */
  private isWorkflowBlocked(): boolean {
    const activeSteps = Array.from(this.workflow.values()).filter(step => 
      step.status === 'active'
    );
    
    // If no steps are active and not all are completed, workflow might be blocked
    return activeSteps.length === 0 && !this.isWorkflowCompleted();
  }

  /**
   * Handle workflow completion
   */
  private async completeWorkflow(): Promise<void> {
    console.log(`🎉 Workflow completed successfully!`);
    
    await this.emitWorkflowEvent('workflow_completed', {
      workflowId: this.workflowId,
      completedAt: new Date().toISOString(),
      deliverables: await this.generateDeliverables()
    });

    this.isRunning = false;
    this.emit('workflow_completed', this.workflowId);
  }

  /**
   * Handle blocked workflow
   */
  private async handleBlockedWorkflow(): Promise<void> {
    console.log(`⚠️ Workflow appears to be blocked`);
    
    await this.emitWorkflowEvent('workflow_failed', {
      workflowId: this.workflowId,
      reason: 'blocked',
      blockedAt: new Date().toISOString()
    });

    this.isRunning = false;
    this.emit('workflow_blocked', this.workflowId);
  }

  /**
   * Handle workflow errors
   */
  private async handleWorkflowError(error: any): Promise<void> {
    console.error(`💥 Workflow error:`, error);
    
    await this.emitWorkflowEvent('workflow_failed', {
      workflowId: this.workflowId,
      error: error.message,
      failedAt: new Date().toISOString()
    });

    this.isRunning = false;
    this.emit('workflow_error', { workflowId: this.workflowId, error });
  }

  // ========================================================================
  // EVENT MANAGEMENT
  // ========================================================================

  /**
   * Setup event listeners for blackboard events
   */
  private setupEventListeners(): void {
    this.blackboard.on('blackboard_event', (event: BlackboardEvent) => {
      this.handleBlackboardEvent(event);
    });

    this.blackboard.on('agent_activation', (event: BlackboardEvent) => {
      console.log(`🤖 Agent activated: ${event.target.join(', ')}`);
    });
  }

  /**
   * Handle blackboard events
   */
  private handleBlackboardEvent(event: BlackboardEvent): void {
    // Log significant events
    if (['data_added', 'data_updated', 'agent_completed'].includes(event.type)) {
      console.log(`📡 Blackboard event: ${event.type} from ${event.source}`);
    }

    // Emit orchestrator events for external listeners
    this.emit('blackboard_event', event);
  }

  /**
   * Emit workflow-level events
   */
  private async emitWorkflowEvent(type: string, payload: any): Promise<void> {
    // Add to blackboard as an event
    // Implementation depends on blackboard event system
    console.log(`📢 Workflow event: ${type}`);
  }

  // ========================================================================
  // DELIVERABLE GENERATION
  // ========================================================================

  /**
   * Generate final deliverables from blackboard data
   */
  private async generateDeliverables(): Promise<any> {
    const analytics = this.blackboard.getAnalytics();
    
    return {
      summary: {
        project: this.config.projectName,
        workflowId: this.workflowId,
        completedAt: new Date().toISOString(),
        totalDataItems: analytics.dataStats.total,
        dataByType: analytics.dataStats.byType
      },
      artifacts: {
        planning: this.blackboard.queryByType('planner'),
        backend: this.blackboard.queryByType('backend'),
        frontend: this.blackboard.queryByType('frontend'),
        uiux: this.blackboard.queryByType('uiux'),
        testing: this.blackboard.queryByType('testing')
      },
      metrics: analytics
    };
  }

  // ========================================================================
  // PUBLIC API
  // ========================================================================

  /**
   * Get current workflow status
   */
  getWorkflowStatus(): {
    workflowId: string;
    isRunning: boolean;
    steps: WorkflowStep[];
    analytics: any;
  } {
    return {
      workflowId: this.workflowId,
      isRunning: this.isRunning,
      steps: Array.from(this.workflow.values()),
      analytics: this.blackboard.getAnalytics()
    };
  }

  /**
   * Stop the workflow
   */
  async stopWorkflow(): Promise<void> {
    if (!this.isRunning) {
      throw new Error('No workflow is currently running');
    }

    this.isRunning = false;
    console.log(`🛑 Workflow stopped: ${this.workflowId}`);
  }

  /**
   * Get blackboard instance for external access
   */
  getBlackboard(): EnhancedBlackboard {
    return this.blackboard;
  }
}
