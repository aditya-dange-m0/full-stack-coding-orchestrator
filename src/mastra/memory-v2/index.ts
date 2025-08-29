/**
 * Memory V2 - Enhanced Blackboard Pattern Implementation
 * 
 * This module provides a comprehensive blackboard pattern implementation
 * that supports complex schemas from multiple agents while maintaining
 * flexibility and autonomy.
 */

// Core blackboard implementations
// export { TrueBlackboard, globalBlackboard } from './true-blackboard'; // Commented out due to schema mismatch
export { EnhancedBlackboard, enhancedBlackboard } from './enhanced-blackboard';

// Schema definitions
export * from './complex-blackboard-schemas';

// Orchestrator
export { BlackboardOrchestrator } from './blackboard-orchestrator';
export type { OrchestratorConfig, WorkflowStep } from './blackboard-orchestrator';

// Examples
export { runEnhancedBlackboardExample } from './enhanced-blackboard-example';

// Type exports for external use
export type {
  BlackboardEvent,
  AgentCapability
} from './enhanced-blackboard';

export type {
  ComplexBlackboardData,
  PlannerData,
  BackendData,
  FrontendData,
  UIUXData,
  TestingData,
  DebuggingData
} from './complex-blackboard-schemas';
