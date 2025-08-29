import { Memory } from '@mastra/memory';
import type { SharedMemoryConfig } from '@mastra/core/memory';
import { 
  BlackboardWorkingMemorySchema, 
  BlackboardMetadataSchema,
  AgentRole,
  WorkItem,
  Artifact,
  Decision,
  AgentStatus,
  type BlackboardWorkingMemory,
  type BlackboardMetadata
} from './blackboard-schemas-v2';

/**
 * BlackboardMemoryV2 extends Mastra's Memory class to provide blackboard-pattern 
 * shared memory for multi-agent collaboration.
 * 
 * Key features:
 * - Uses Mastra's native working memory for agent context
 * - Stores detailed data in thread metadata  
 * - Provides blackboard-specific methods for tasks, artifacts, decisions
 * - Maintains agent status tracking
 */
export class BlackboardMemoryV2 extends Memory {
  constructor(config: SharedMemoryConfig = {}) {
    // Configure Mastra memory with working memory enabled
    const blackboardConfig: SharedMemoryConfig = {
      ...config,
      options: {
        ...config.options,
        workingMemory: {
          enabled: true,
          scope: 'resource', // Share working memory across threads for same resource
          ...config.options?.workingMemory,
        },
        // Disable semantic recall for now since it requires vector store configuration
        // semanticRecall: config.options?.semanticRecall ?? {
        //   topK: 3,
        //   messageRange: { before: 2, after: 1 },
        //   scope: 'resource',
        // },
        lastMessages: 15,
        ...config.options,
      },
    };

    super(blackboardConfig);
  }

  /**
   * Get the current blackboard working memory (what agents see in context)
   */
  async getBlackboardWorkingMemory({
    threadId,
    resourceId,
  }: {
    threadId: string;
    resourceId: string;
  }): Promise<BlackboardWorkingMemory | null> {
    const workingMemoryData = await this.getWorkingMemory({
      threadId,
      resourceId,
      memoryConfig: this.threadConfig,
    });

    if (!workingMemoryData) {
      return null;
    }

    try {
      return BlackboardWorkingMemorySchema.parse(JSON.parse(workingMemoryData));
    } catch (error) {
      this.logger.warn('Failed to parse blackboard working memory:', error);
      return null;
    }
  }

  /**
   * Update the blackboard working memory (agent context)
   */
  async updateBlackboardWorkingMemory({
    threadId,
    resourceId,
    update,
    updatedBy,
  }: {
    threadId: string;
    resourceId: string;
    update: Partial<BlackboardWorkingMemory>;
    updatedBy: AgentRole;
  }): Promise<void> {
    const current = await this.getBlackboardWorkingMemory({ threadId, resourceId }) || {};
    
    const updated: BlackboardWorkingMemory = BlackboardWorkingMemorySchema.parse({
      ...current,
      ...update,
      lastUpdatedBy: updatedBy,
      lastUpdatedAt: new Date().toISOString(),
    });

    await this.updateWorkingMemory({
      threadId,
      resourceId,
      workingMemory: JSON.stringify(updated),
      memoryConfig: this.threadConfig,
    });
  }

  /**
   * Get detailed blackboard metadata (tasks, artifacts, decisions)
   */
  async getBlackboardMetadata({
    threadId,
  }: {
    threadId: string;
  }): Promise<BlackboardMetadata> {
    const thread = await this.getThreadById({ threadId });
    
    if (!thread?.metadata?.blackboard) {
      return BlackboardMetadataSchema.parse({});
    }

    try {
      return BlackboardMetadataSchema.parse(thread.metadata.blackboard);
    } catch (error) {
      this.logger.warn('Failed to parse blackboard metadata:', error);
      return BlackboardMetadataSchema.parse({});
    }
  }

  /**
   * Update blackboard metadata with optimistic concurrency control
   */
  async updateBlackboardMetadata({
    threadId,
    update,
    expectedVersion,
  }: {
    threadId: string;
    update: Partial<BlackboardMetadata>;
    expectedVersion?: number;
  }): Promise<BlackboardMetadata> {
    const thread = await this.getThreadById({ threadId });
    if (!thread) {
      throw new Error(`Thread ${threadId} not found`);
    }

    const current = await this.getBlackboardMetadata({ threadId });
    
    if (expectedVersion !== undefined && current.version !== expectedVersion) {
      throw new Error(`Version conflict: expected ${expectedVersion}, got ${current.version}`);
    }

    const updated: BlackboardMetadata = BlackboardMetadataSchema.parse({
      ...current,
      ...update,
      version: current.version + 1,
    });

    await this.updateThread({
      id: threadId,
      title: thread.title || 'Blackboard Thread',
      metadata: {
        ...thread.metadata,
        blackboard: updated,
      },
    });

    return updated;
  }

  /**
   * Add or update a work item (task)
   */
  async upsertWorkItem({
    threadId,
    resourceId,
    task,
    updatedBy,
  }: {
    threadId: string;
    resourceId: string;
    task: WorkItem;
    updatedBy: AgentRole;
  }): Promise<void> {
    const metadata = await this.getBlackboardMetadata({ threadId });
    const existingIndex = metadata.tasks.findIndex(t => t.id === task.id);
    
    const updatedTask = {
      ...task,
      updatedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      metadata.tasks[existingIndex] = updatedTask;
    } else {
      metadata.tasks.push(updatedTask);
    }

    await this.updateBlackboardMetadata({
      threadId,
      update: { tasks: metadata.tasks },
      expectedVersion: metadata.version,
    });

    // Update agent status in working memory
    await this.updateAgentStatus({ threadId, resourceId, updatedBy, currentTask: task.id });
  }

  /**
   * Update work item status
   */
  async updateWorkItemStatus({
    threadId,
    resourceId,
    taskId,
    status,
    notes,
    updatedBy,
  }: {
    threadId: string;
    resourceId: string;
    taskId: string;
    status: WorkItem['status'];
    notes?: string;
    updatedBy: AgentRole;
  }): Promise<void> {
    const metadata = await this.getBlackboardMetadata({ threadId });
    const task = metadata.tasks.find(t => t.id === taskId);
    
    if (!task) {
      throw new Error(`Task ${taskId} not found`);
    }

    task.status = status;
    task.updatedAt = new Date().toISOString();
    
    if (notes) {
      task.notes = [task.notes, notes].filter(Boolean).join('\n');
    }
    
    if (status === 'in_progress' && !task.startedAt) {
      task.startedAt = new Date().toISOString();
    }
    
    if (status === 'done') {
      task.completedAt = new Date().toISOString();
    }

    await this.updateBlackboardMetadata({
      threadId,
      update: { tasks: metadata.tasks },
      expectedVersion: metadata.version,
    });

    // Update agent status
    await this.updateAgentStatus({ threadId, resourceId, updatedBy });
  }

  /**
   * Add an artifact
   */
  async addArtifact({
    threadId,
    resourceId,
    artifact,
    updatedBy,
  }: {
    threadId: string;
    resourceId: string;
    artifact: Artifact;
    updatedBy: AgentRole;
  }): Promise<void> {
    const metadata = await this.getBlackboardMetadata({ threadId });
    metadata.artifacts.push(artifact);

    await this.updateBlackboardMetadata({
      threadId,
      update: { artifacts: metadata.artifacts },
      expectedVersion: metadata.version,
    });

    // Update agent status
    await this.updateAgentStatus({ threadId, resourceId, updatedBy });
  }

  /**
   * Add a decision
   */
  async addDecision({
    threadId,
    resourceId,
    decision,
    updatedBy,
  }: {
    threadId: string;
    resourceId: string;
    decision: Decision;
    updatedBy: AgentRole;
  }): Promise<void> {
    const metadata = await this.getBlackboardMetadata({ threadId });
    metadata.decisions.push(decision);

    await this.updateBlackboardMetadata({
      threadId,
      update: { decisions: metadata.decisions },
      expectedVersion: metadata.version,
    });

    // Update working memory with recent decision
    const workingMemory = await this.getBlackboardWorkingMemory({ threadId, resourceId }) || {} as BlackboardWorkingMemory;
    const recentDecisions = [...(workingMemory.recentDecisions || []), decision.summary].slice(-5);
    
    await this.updateBlackboardWorkingMemory({
      threadId,
      resourceId,
      update: { recentDecisions },
      updatedBy,
    });
  }

  /**
   * Update agent status in working memory
   */
  private async updateAgentStatus({
    threadId,
    resourceId,
    updatedBy,
    currentTask,
  }: {
    threadId: string;
    resourceId: string;
    updatedBy: AgentRole;
    currentTask?: string;
  }): Promise<void> {
    const workingMemory = await this.getBlackboardWorkingMemory({ threadId, resourceId }) || {} as BlackboardWorkingMemory;
    const metadata = await this.getBlackboardMetadata({ threadId });
    
    // Calculate task counts for this agent
    const agentTasks = metadata.tasks.filter(t => t.agent === updatedBy);
    const taskCounts = agentTasks.reduce((counts, task) => {
      counts[task.status] = (counts[task.status] || 0) + 1;
      return counts;
    }, {} as Record<string, number>);

    // Update agent status
    const agentStatuses = workingMemory.agentStatuses || [];
    const existingIndex = agentStatuses.findIndex(s => s.agent === updatedBy);
    
    const agentStatus: AgentStatus = {
      agent: updatedBy,
      status: this.getAgentStatusFromTasks(agentTasks),
      currentTask,
      lastUpdate: new Date().toISOString(),
      taskCounts,
    };

    if (existingIndex >= 0) {
      agentStatuses[existingIndex] = agentStatus;
    } else {
      agentStatuses.push(agentStatus);
    }

    await this.updateBlackboardWorkingMemory({
      threadId,
      resourceId,
      update: { agentStatuses },
      updatedBy,
    });
  }

  /**
   * Determine agent status based on their tasks
   */
  private getAgentStatusFromTasks(tasks: WorkItem[]): AgentStatus['status'] {
    if (tasks.length === 0) return 'idle';
    
    const hasInProgress = tasks.some(t => t.status === 'in_progress');
    const hasBlocked = tasks.some(t => t.status === 'blocked');
    const allDone = tasks.length > 0 && tasks.every(t => t.status === 'done');
    
    if (hasBlocked) return 'blocked';
    if (hasInProgress) return 'working';
    if (allDone) return 'done';
    return 'idle';
  }

  /**
   * Initialize a new blackboard for a project
   */
  async initializeBlackboard({
    threadId,
    resourceId,
    goal,
  }: {
    threadId: string;
    resourceId: string;
    goal: string;
  }): Promise<void> {
    // Initialize working memory
    await this.updateBlackboardWorkingMemory({
      threadId,
      resourceId,
      update: {
        goal,
        currentIteration: 0,
        agentStatuses: [],
        recentDecisions: [],
        blockers: [],
      },
      updatedBy: 'orchestrator',
    });

    // Initialize metadata
    await this.updateBlackboardMetadata({
      threadId,
      update: {
        tasks: [],
        artifacts: [],
        decisions: [],
        facts: {},
        hypotheses: [],
      },
    });
  }
}
