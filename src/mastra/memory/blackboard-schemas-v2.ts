import { z } from 'zod';

// Agent roles for the full-stack development workflow
export const AgentRole = z.enum([
  'orchestrator', 'planner', 'uiux', 'backend', 'frontend', 'qa'
]);
export type AgentRole = z.infer<typeof AgentRole>;

// Work status for tracking task progress
export const WorkStatus = z.enum(['pending', 'in_progress', 'blocked', 'done']);
export type WorkStatus = z.infer<typeof WorkStatus>;

// Shared project plan schema - stored in working memory
export const PlanSchema = z.object({
  goal: z.string().optional(),
  highLevel: z.string().optional(),
  backend: z.object({
    services: z.array(z.string()).default([]),
    dataModels: z.array(z.string()).default([]),
    endpoints: z.array(z.string()).default([]),
    contracts: z.array(z.string()).default([]),
    techStack: z.array(z.string()).default([]),
  }).optional(),
  frontend: z.object({
    routes: z.array(z.string()).default([]),
    components: z.array(z.string()).default([]),
    state: z.array(z.string()).default([]),
    techStack: z.array(z.string()).default([]),
  }).optional(),
  uiux: z.object({
    flows: z.array(z.string()).default([]),
    wireframes: z.array(z.string()).default([]),
    guidelines: z.array(z.string()).default([]),
    designSystem: z.array(z.string()).default([]),
  }).optional(),
});
export type Plan = z.infer<typeof PlanSchema>;

// Work item schema for tasks
export const WorkItemSchema = z.object({
  id: z.string(),
  agent: AgentRole,
  title: z.string(),
  description: z.string().optional(),
  planRefs: z.array(z.string()).default([]), // e.g., ['backend.endpoints', 'frontend.routes']
  dependsOn: z.array(z.string()).default([]), // other task ids
  artifactIds: z.array(z.string()).default([]),
  status: WorkStatus.default('pending'),
  blockers: z.array(z.string()).default([]),
  iteration: z.number().default(0),
  startedAt: z.string().optional(),
  updatedAt: z.string().optional(),
  completedAt: z.string().optional(),
  notes: z.string().optional(),
});
export type WorkItem = z.infer<typeof WorkItemSchema>;

// Artifact schema for generated code/docs
export const ArtifactSchema = z.object({
  id: z.string(),
  agent: AgentRole,
  kind: z.enum(['code', 'schema', 'doc', 'asset', 'contract']),
  title: z.string(),
  summary: z.string().optional(),
  path: z.string().optional(),    // file path if applicable
  uri: z.string().optional(),     // external URI if applicable
  contentHash: z.string().optional(),
  links: z.array(z.string()).default([]), // links to other artifacts
  createdAt: z.string(),
});
export type Artifact = z.infer<typeof ArtifactSchema>;

// Decision schema for tracking important decisions
export const DecisionSchema = z.object({
  id: z.string(),
  madeBy: AgentRole,
  summary: z.string(),
  rationale: z.string().optional(),
  timestamp: z.string(),
  context: z.string().optional(), // additional context
});
export type Decision = z.infer<typeof DecisionSchema>;

// Agent status schema for tracking per-agent state
export const AgentStatusSchema = z.object({
  agent: AgentRole,
  status: z.enum(['idle', 'working', 'blocked', 'done']),
  currentTask: z.string().optional(),
  lastUpdate: z.string(),
  taskCounts: z.record(z.number()).default({}), // { pending: 2, in_progress: 1, done: 3 }
  notes: z.string().optional(),
});
export type AgentStatus = z.infer<typeof AgentStatusSchema>;

// Blackboard working memory schema - this will be used as Mastra working memory template
export const BlackboardWorkingMemorySchema = z.object({
  goal: z.string().optional(),
  plan: PlanSchema.default({}),
  agentStatuses: z.array(AgentStatusSchema).default([]),
  currentIteration: z.number().default(0),
  lastUpdatedBy: AgentRole.optional(),
  lastUpdatedAt: z.string().optional(),
  recentDecisions: z.array(z.string()).default([]), // recent decision summaries
  blockers: z.array(z.string()).default([]),
});
export type BlackboardWorkingMemory = z.infer<typeof BlackboardWorkingMemorySchema>;

// Thread metadata schema for storing detailed blackboard data
export const BlackboardMetadataSchema = z.object({
  tasks: z.array(WorkItemSchema).default([]),
  artifacts: z.array(ArtifactSchema).default([]),
  decisions: z.array(DecisionSchema).default([]),
  facts: z.record(z.any()).default({}),
  hypotheses: z.array(z.string()).default([]),
  version: z.number().default(0), // for optimistic concurrency
});
export type BlackboardMetadata = z.infer<typeof BlackboardMetadataSchema>;

// Working memory summary schema for compact LLM context
export const BlackboardSummarySchema = z.object({
  goal: z.string().optional(),
  agentStatuses: z.array(z.object({
    agent: z.string(),
    status: z.string(),
    taskCounts: z.record(z.number()),
  })).default([]),
  recentUpdates: z.array(z.string()).max(8).default([]),
  currentIteration: z.number().default(0),
});
export type BlackboardSummary = z.infer<typeof BlackboardSummarySchema>;
