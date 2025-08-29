/**
 * Enhanced Blackboard Implementation with Complex Schema Support
 * 
 * This blackboard supports rich, structured data from all types of agents
 * while maintaining flexibility and providing powerful querying capabilities.
 */

import { EventEmitter } from 'events';
import { Memory } from '@mastra/memory';
import { LibSQLStore } from '@mastra/libsql';
import { z } from 'zod';
import { 
  ComplexBlackboardDataSchema, 
  ComplexBlackboardData,
  PlannerData,
  BackendData,
  FrontendData,
  UIUXData,
  TestingData,
  DebuggingData
} from './complex-blackboard-schemas';

// ============================================================================
// BLACKBOARD EVENT SCHEMA
// ============================================================================

export const BlackboardEventSchema = z.object({
  id: z.string(),
  type: z.enum([
    'data_added', 'data_updated', 'data_deleted',
    'agent_registered', 'agent_activated', 'agent_completed',
    'workflow_started', 'workflow_completed', 'workflow_failed',
    'dependency_resolved', 'dependency_blocked',
    'notification', 'alert', 'milestone_reached'
  ]),
  source: z.string().describe('Agent that triggered the event'),
  target: z.array(z.string()).default([]).describe('Specific agents this event is for'),
  payload: z.any().describe('Event-specific data'),
  metadata: z.object({
    timestamp: z.string(),
    priority: z.enum(['critical', 'high', 'medium', 'low']).default('medium'),
    tags: z.array(z.string()).default([]),
    context: z.record(z.any()).default({})
  })
});

export const AgentCapabilitySchema = z.object({
  agentId: z.string(),
  name: z.string(),
  description: z.string(),
  capabilities: z.object({
    reads: z.array(z.string()).describe('Data types this agent can read'),
    writes: z.array(z.string()).describe('Data types this agent can write'),
    triggers: z.array(z.string()).describe('Events that activate this agent'),
    dependencies: z.array(z.string()).describe('Other agents this depends on')
  }),
  configuration: z.object({
    priority: z.number().default(1),
    auto_activate: z.boolean().default(true),
    max_concurrent_tasks: z.number().default(1),
    timeout: z.number().default(300000) // 5 minutes
  })
});

export type BlackboardEvent = z.infer<typeof BlackboardEventSchema>;
export type AgentCapability = z.infer<typeof AgentCapabilitySchema>;

// ============================================================================
// ENHANCED BLACKBOARD IMPLEMENTATION
// ============================================================================

export class EnhancedBlackboard extends EventEmitter {
  private memory: Memory;
  private data: Map<string, ComplexBlackboardData> = new Map();
  private agents: Map<string, AgentCapability> = new Map();
  private events: Map<string, BlackboardEvent> = new Map();
  private isProcessing: boolean = false;
  private workflowState: Map<string, any> = new Map();

  constructor() {
    super();
    this.memory = new Memory({
      storage: new LibSQLStore({ url: ":memory:" }),
      options: {
        workingMemory: { enabled: true, scope: 'resource' }
      }
    });
  }

  // ========================================================================
  // AGENT MANAGEMENT
  // ========================================================================

  /**
   * Register an agent with enhanced capabilities
   */
  async registerAgent(capability: AgentCapability): Promise<void> {
    this.agents.set(capability.agentId, capability);
    
    // Persist agent registration
    await this.persistState();
    
    const event: BlackboardEvent = {
      id: `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'agent_registered',
      source: 'blackboard',
      target: ['all'],
      payload: capability,
      metadata: {
        timestamp: new Date().toISOString(),
        priority: 'medium',
        tags: ['agent', 'registration'],
        context: {}
      }
    };

    await this.emitEvent(event);
    
    console.log(`🤖 Agent registered: ${capability.name} (${capability.agentId})`);
    console.log(`   Reads: [${capability.capabilities.reads.join(', ')}]`);
    console.log(`   Writes: [${capability.capabilities.writes.join(', ')}]`);
    console.log(`   Triggers: [${capability.capabilities.triggers.join(', ')}]`);
  }

  /**
   * Get registered agents by capability
   */
  getAgentsByCapability(capability: 'reads' | 'writes', dataType: string): AgentCapability[] {
    return Array.from(this.agents.values()).filter(agent =>
      agent.capabilities[capability].includes(dataType) ||
      agent.capabilities[capability].includes('all')
    );
  }

  // ========================================================================
  // DATA MANAGEMENT
  // ========================================================================

  /**
   * Add complex structured data to the blackboard
   */
  async addData(data: Omit<ComplexBlackboardData, 'id'>): Promise<string> {
    const id = `${data.type}_${data.subtype}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const blackboardData: ComplexBlackboardData = {
      ...data,
      id,
      metadata: {
        ...data.metadata,
        createdAt: new Date().toISOString(),
        version: 1
      }
    };

    // Validate the data against schema
    const validated = ComplexBlackboardDataSchema.parse(blackboardData);
    this.data.set(id, validated);
    
    // Persist to memory
    await this.persistState();

    // Create and emit event
    const event: BlackboardEvent = {
      id: `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'data_added',
      source: validated.metadata.createdBy,
      target: validated.access.notify_on_change,
      payload: validated,
      metadata: {
        timestamp: new Date().toISOString(),
        priority: validated.metadata.priority,
        tags: ['data', 'added', validated.type, validated.subtype],
        context: { dataId: id, dataType: validated.type }
      }
    };

    await this.emitEvent(event);
    
    console.log(`📝 Complex data added: ${data.type}/${data.subtype} (${id})`);
    console.log(`   Created by: ${validated.metadata.createdBy}`);
    console.log(`   Priority: ${validated.metadata.priority}`);
    console.log(`   Tags: [${validated.metadata.tags.join(', ')}]`);
    
    return id;
  }

  /**
   * Update existing data with version control
   */
  async updateData(id: string, updates: Partial<ComplexBlackboardData>, updatedBy: string): Promise<void> {
    const existing = this.data.get(id);
    if (!existing) {
      throw new Error(`Data with id ${id} not found`);
    }

    const updated: ComplexBlackboardData = {
      ...existing,
      ...updates,
      metadata: {
        ...existing.metadata,
        ...updates.metadata,
        updatedBy,
        updatedAt: new Date().toISOString(),
        version: existing.metadata.version + 1
      }
    };

    const validated = ComplexBlackboardDataSchema.parse(updated);
    this.data.set(id, validated);
    
    await this.persistState();

    const event: BlackboardEvent = {
      id: `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'data_updated',
      source: updatedBy,
      target: validated.access.notify_on_change,
      payload: { previous: existing, current: validated },
      metadata: {
        timestamp: new Date().toISOString(),
        priority: validated.metadata.priority,
        tags: ['data', 'updated', validated.type, validated.subtype],
        context: { dataId: id, version: validated.metadata.version }
      }
    };

    await this.emitEvent(event);
    
    console.log(`📝 Data updated: ${existing.type}/${existing.subtype} (${id}) v${validated.metadata.version}`);
  }

  // ========================================================================
  // POWERFUL QUERYING SYSTEM
  // ========================================================================

  /**
   * Query data by type and subtype
   */
  queryByType(type: string, subtype?: string): ComplexBlackboardData[] {
    return Array.from(this.data.values()).filter(item => {
      if (item.type !== type) return false;
      if (subtype && item.subtype !== subtype) return false;
      return true;
    });
  }

  /**
   * Query data by tags
   */
  queryByTags(tags: string[], matchAll: boolean = false): ComplexBlackboardData[] {
    return Array.from(this.data.values()).filter(item => {
      if (matchAll) {
        return tags.every(tag => item.metadata.tags.includes(tag));
      } else {
        return tags.some(tag => item.metadata.tags.includes(tag));
      }
    });
  }

  /**
   * Query data by creator
   */
  queryByCreator(createdBy: string): ComplexBlackboardData[] {
    return Array.from(this.data.values()).filter(item => 
      item.metadata.createdBy === createdBy
    );
  }

  /**
   * Query data by status
   */
  queryByStatus(status: 'draft' | 'review' | 'approved' | 'deprecated'): ComplexBlackboardData[] {
    return Array.from(this.data.values()).filter(item => 
      item.metadata.status === status
    );
  }

  /**
   * Query data by dependencies
   */
  queryByDependency(dependencyId: string): ComplexBlackboardData[] {
    return Array.from(this.data.values()).filter(item => 
      item.metadata.dependencies.includes(dependencyId)
    );
  }

  /**
   * Advanced query with multiple criteria
   */
  advancedQuery(criteria: {
    type?: string;
    subtype?: string;
    createdBy?: string;
    status?: string;
    tags?: string[];
    priority?: string;
    since?: string;
    until?: string;
  }): ComplexBlackboardData[] {
    return Array.from(this.data.values()).filter(item => {
      if (criteria.type && item.type !== criteria.type) return false;
      if (criteria.subtype && item.subtype !== criteria.subtype) return false;
      if (criteria.createdBy && item.metadata.createdBy !== criteria.createdBy) return false;
      if (criteria.status && item.metadata.status !== criteria.status) return false;
      if (criteria.priority && item.metadata.priority !== criteria.priority) return false;
      if (criteria.tags && !criteria.tags.every(tag => item.metadata.tags.includes(tag))) return false;
      if (criteria.since && new Date(item.metadata.createdAt) < new Date(criteria.since)) return false;
      if (criteria.until && new Date(item.metadata.createdAt) > new Date(criteria.until)) return false;
      return true;
    });
  }

  // ========================================================================
  // EVENT MANAGEMENT
  // ========================================================================

  /**
   * Emit an event and trigger agent activations
   */
  private async emitEvent(event: BlackboardEvent): Promise<void> {
    this.events.set(event.id, event);
    this.emit('blackboard_event', event);
    
    if (!this.isProcessing) {
      await this.processAgentActivations(event);
    }
  }

  /**
   * Process agent activations based on events
   */
  private async processAgentActivations(event: BlackboardEvent): Promise<void> {
    this.isProcessing = true;

    try {
      const interestedAgents = this.findInterestedAgents(event);
      
      if (interestedAgents.length === 0) {
        return;
      }

      console.log(`🎯 ${interestedAgents.length} agents interested in ${event.type} event`);

      // Sort by priority
      interestedAgents.sort((a, b) => b.configuration.priority - a.configuration.priority);

      // Activate agents
      for (const agent of interestedAgents) {
        if (agent.configuration.auto_activate) {
          console.log(`🚀 Auto-activating agent: ${agent.name}`);
          
          const activationEvent: BlackboardEvent = {
            id: `activation_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type: 'agent_activated',
            source: 'blackboard',
            target: [agent.agentId],
            payload: {
              agent: agent,
              triggerEvent: event,
              relevantData: this.getRelevantDataForAgent(agent.agentId)
            },
            metadata: {
              timestamp: new Date().toISOString(),
              priority: 'high',
              tags: ['activation', agent.agentId],
              context: { triggeredBy: event.id }
            }
          };

          this.emit('agent_activation', activationEvent);
        }
      }

    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Find agents interested in an event
   */
  private findInterestedAgents(event: BlackboardEvent): AgentCapability[] {
    const interested: AgentCapability[] = [];

    this.agents.forEach((agent) => {
      // Check if agent is triggered by this event type
      if (agent.capabilities.triggers.includes(event.type)) {
        interested.push(agent);
        return;
      }

      // Check if agent is explicitly targeted
      if (event.target.includes(agent.agentId) || event.target.includes('all')) {
        interested.push(agent);
        return;
      }

      // Check if agent can read the data type involved
      if (event.payload && event.payload.type && agent.capabilities.reads.includes(event.payload.type)) {
        interested.push(agent);
        return;
      }
    });

    return interested;
  }

  /**
   * Get relevant data for an agent
   */
  private getRelevantDataForAgent(agentId: string): ComplexBlackboardData[] {
    const agent = this.agents.get(agentId);
    if (!agent) return [];

    return Array.from(this.data.values()).filter(item => 
      agent.capabilities.reads.includes(item.type) ||
      agent.capabilities.reads.includes('all') ||
      item.access.readable_by.includes(agentId) ||
      item.access.readable_by.includes('all')
    );
  }

  // ========================================================================
  // STATE MANAGEMENT
  // ========================================================================

  /**
   * Persist blackboard state to memory
   */
  private async persistState(): Promise<void> {
    const state = {
      data: Object.fromEntries(this.data.entries()),
      agents: Object.fromEntries(this.agents.entries()),
      events: Object.fromEntries(Array.from(this.events.entries()).slice(-100)), // Keep last 100 events
      workflow: Object.fromEntries(this.workflowState.entries())
    };

    await this.memory.updateWorkingMemory({
      threadId: 'enhanced_blackboard',
      resourceId: 'global',
      workingMemory: JSON.stringify(state)
    });
  }

  /**
   * Get comprehensive blackboard analytics
   */
  getAnalytics(): {
    dataStats: { total: number; byType: Record<string, number>; byStatus: Record<string, number> };
    agentStats: { total: number; capabilities: Record<string, number> };
    eventStats: { total: number; byType: Record<string, number>; recent: BlackboardEvent[] };
    workflow: { active: number; completed: number; blocked: number };
  } {
    const dataByType: Record<string, number> = {};
    const dataByStatus: Record<string, number> = {};
    
    this.data.forEach((item) => {
      const typeKey = `${item.type}/${item.subtype}`;
      dataByType[typeKey] = (dataByType[typeKey] || 0) + 1;
      dataByStatus[item.metadata.status] = (dataByStatus[item.metadata.status] || 0) + 1;
    });

    const eventsByType: Record<string, number> = {};
    this.events.forEach((event) => {
      eventsByType[event.type] = (eventsByType[event.type] || 0) + 1;
    });

    const recentEvents = Array.from(this.events.values())
      .sort((a, b) => new Date(b.metadata.timestamp).getTime() - new Date(a.metadata.timestamp).getTime())
      .slice(0, 10);

    return {
      dataStats: {
        total: this.data.size,
        byType: dataByType,
        byStatus: dataByStatus
      },
      agentStats: {
        total: this.agents.size,
        capabilities: {}
      },
      eventStats: {
        total: this.events.size,
        byType: eventsByType,
        recent: recentEvents
      },
      workflow: {
        active: this.queryByStatus('review').length,
        completed: this.queryByStatus('approved').length,
        blocked: 0
      }
    };
  }

  /**
   * Clear blackboard (for testing)
   */
  async clear(): Promise<void> {
    this.data.clear();
    this.events.clear();
    this.workflowState.clear();
    await this.persistState();
    console.log('🧹 Enhanced blackboard cleared');
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

export const enhancedBlackboard = new EnhancedBlackboard();
