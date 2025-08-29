import { z } from 'zod';
import { createTool } from '@mastra/core/tools';
import { BlackboardMemoryV2 } from './blackboard-memory-v2';
import { 
  AgentRole, 
  WorkItemSchema, 
  ArtifactSchema, 
  DecisionSchema,
  WorkStatus,
  PlanSchema 
} from './blackboard-schemas-v2';

/**
 * Creates blackboard tools that agents can use to interact with shared memory
 * These tools use Mastra's native memory patterns instead of custom storage
 */
export function createBlackboardTools(memory: BlackboardMemoryV2) {
  
  // Tool to read current blackboard state
  const readBlackboardTool = createTool({
    id: 'read_blackboard',
    description: 'Read the current blackboard state including plan, tasks, artifacts, and agent statuses',
    inputSchema: z.object({
      threadId: z.string(),
      resourceId: z.string(),
      includeDetails: z.boolean().optional().default(false),
    }),
    outputSchema: z.object({
      workingMemory: z.any().optional(),
      tasks: z.array(z.any()).optional(),
      artifacts: z.array(z.any()).optional(),
      decisions: z.array(z.any()).optional(),
      facts: z.record(z.any()).optional(),
      version: z.number().optional(),
    }),
    execute: async ({ context }) => {
      const { threadId, resourceId, includeDetails } = context;
      const workingMemory = await memory.getBlackboardWorkingMemory({ threadId, resourceId });
      
      if (!includeDetails) {
        return { workingMemory };
      }
      
      const metadata = await memory.getBlackboardMetadata({ threadId });
      return {
        workingMemory,
        tasks: metadata.tasks,
        artifacts: metadata.artifacts,
        decisions: metadata.decisions,
        facts: metadata.facts,
        version: metadata.version,
      };
    },
  });

  // Tool to update the shared plan
  const updatePlanTool = createTool({
    id: 'update_plan',
    description: 'Set or refine the shared project plan and specifications',
    inputSchema: z.object({
      threadId: z.string(),
      resourceId: z.string(),
      agent: AgentRole,
      plan: PlanSchema.partial(),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      plan: PlanSchema,
    }),
    execute: async ({ context }) => {
      const { threadId, resourceId, agent, plan } = context;
      const current = await memory.getBlackboardWorkingMemory({ threadId, resourceId });
      const currentPlan = current?.plan || {};
      
      // Merge plan updates
      const updatedPlan = {
        ...currentPlan,
        ...plan,
        // Merge nested objects properly
        backend: { ...currentPlan.backend, ...plan.backend },
        frontend: { ...currentPlan.frontend, ...plan.frontend },
        uiux: { ...currentPlan.uiux, ...plan.uiux },
      };
      
      await memory.updateBlackboardWorkingMemory({
        threadId,
        resourceId,
        update: { plan: updatedPlan },
        updatedBy: agent,
      });
      
      return { success: true, plan: updatedPlan };
    },
  });

  // Tool to create or update a task
  const upsertTaskTool = createTool({
    id: 'upsert_task',
    description: 'Create or update a task with status, dependencies, and iteration tracking',
    inputSchema: z.object({
      threadId: z.string(),
      resourceId: z.string(),
      agent: AgentRole,
      task: WorkItemSchema,
    }),
    outputSchema: z.object({
      success: z.boolean(),
      taskId: z.string(),
    }),
    execute: async ({ context }) => {
      const { threadId, resourceId, agent, task } = context;
      await memory.upsertWorkItem({
        threadId,
        resourceId,
        task,
        updatedBy: agent,
      });
      
      return { success: true, taskId: task.id };
    },
  });

  // Tool to update task status
  const updateTaskStatusTool = createTool({
    id: 'update_task_status',
    description: 'Update the status of an existing task with optional notes',
    inputSchema: z.object({
      threadId: z.string(),
      resourceId: z.string(),
      agent: AgentRole,
      taskId: z.string(),
      status: WorkStatus,
      notes: z.string().optional(),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      taskId: z.string(),
      status: WorkStatus,
    }),
    execute: async ({ context }) => {
      const { threadId, resourceId, agent, taskId, status, notes } = context;
      await memory.updateWorkItemStatus({
        threadId,
        resourceId,
        taskId,
        status,
        notes,
        updatedBy: agent,
      });
      
      return { success: true, taskId, status };
    },
  });

  // Tool to publish an artifact
  const publishArtifactTool = createTool({
    id: 'publish_artifact',
    description: 'Publish an artifact (code, schema, documentation) to the shared blackboard',
    inputSchema: z.object({
      threadId: z.string(),
      resourceId: z.string(),
      agent: AgentRole,
      artifact: ArtifactSchema,
    }),
    outputSchema: z.object({
      success: z.boolean(),
      artifactId: z.string(),
    }),
    execute: async ({ context }) => {
      const { threadId, resourceId, agent, artifact } = context;
      await memory.addArtifact({
        threadId,
        resourceId,
        artifact,
        updatedBy: agent,
      });
      
      return { success: true, artifactId: artifact.id };
    },
  });

  // Tool to record a decision
  const recordDecisionTool = createTool({
    id: 'record_decision',
    description: 'Record an important decision made during the project',
    inputSchema: z.object({
      threadId: z.string(),
      resourceId: z.string(),
      agent: AgentRole,
      decision: DecisionSchema,
    }),
    outputSchema: z.object({
      success: z.boolean(),
      decisionId: z.string(),
    }),
    execute: async ({ context }) => {
      const { threadId, resourceId, agent, decision } = context;
      await memory.addDecision({
        threadId,
        resourceId,
        decision,
        updatedBy: agent,
      });
      
      return { success: true, decisionId: decision.id };
    },
  });

  // Tool to set project goal
  const setGoalTool = createTool({
    id: 'set_goal',
    description: 'Set or update the project goal',
    inputSchema: z.object({
      threadId: z.string(),
      resourceId: z.string(),
      agent: AgentRole,
      goal: z.string(),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      goal: z.string(),
    }),
    execute: async ({ context }) => {
      const { threadId, resourceId, agent, goal } = context;
      await memory.updateBlackboardWorkingMemory({
        threadId,
        resourceId,
        update: { goal },
        updatedBy: agent,
      });
      
      return { success: true, goal };
    },
  });

  return {
    read_blackboard: readBlackboardTool,
    update_plan: updatePlanTool,
    upsert_task: upsertTaskTool,
    update_task_status: updateTaskStatusTool,
    publish_artifact: publishArtifactTool,
    record_decision: recordDecisionTool,
    set_goal: setGoalTool,
  };
}
