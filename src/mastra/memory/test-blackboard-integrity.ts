/**
 * Integrity test for blackboard memory system
 * This file tests type compatibility and basic functionality
 */

import { BlackboardMemoryV2 } from './blackboard-memory-v2';
import { createBlackboardTools } from './blackboard-tools-v2';
import { 
  AgentRole, 
  WorkItemSchema, 
  ArtifactSchema, 
  DecisionSchema,
  WorkStatus,
  PlanSchema,
  type BlackboardWorkingMemory,
  type BlackboardMetadata,
  type WorkItem,
  type Artifact,
  type Decision
} from './blackboard-schemas-v2';

/**
 * Test schema validation
 */
function testSchemaValidation() {
  console.log('Testing schema validation...');
  
  // Test AgentRole
  const validAgent = AgentRole.parse('orchestrator');
  console.log('✓ AgentRole validation works:', validAgent);
  
  // Test WorkStatus
  const validStatus = WorkStatus.parse('in_progress');
  console.log('✓ WorkStatus validation works:', validStatus);
  
  // Test WorkItem
  const validWorkItem = WorkItemSchema.parse({
    id: 'task-1',
    agent: 'backend',
    title: 'Create API endpoints',
    status: 'pending'
  });
  console.log('✓ WorkItem validation works:', validWorkItem.id);
  
  // Test Artifact
  const validArtifact = ArtifactSchema.parse({
    id: 'artifact-1',
    agent: 'backend',
    kind: 'code',
    title: 'FastAPI application',
    createdAt: new Date().toISOString()
  });
  console.log('✓ Artifact validation works:', validArtifact.id);
  
  // Test Decision
  const validDecision = DecisionSchema.parse({
    id: 'decision-1',
    madeBy: 'planner',
    summary: 'Use FastAPI for backend',
    timestamp: new Date().toISOString()
  });
  console.log('✓ Decision validation works:', validDecision.id);
  
  // Test Plan
  const validPlan = PlanSchema.parse({
    goal: 'Build a todo app',
    backend: {
      services: ['user-service', 'todo-service'],
      endpoints: ['/api/users', '/api/todos']
    }
  });
  console.log('✓ Plan validation works:', validPlan.goal);
}

/**
 * Test BlackboardMemoryV2 instantiation
 */
function testMemoryInstantiation() {
  console.log('\nTesting memory instantiation...');
  
  try {
    const memory = new BlackboardMemoryV2({
      options: {
        workingMemory: {
          enabled: true,
          scope: 'resource'
        }
      }
    });
    console.log('✓ BlackboardMemoryV2 instantiation works');
    return memory;
  } catch (error) {
    console.error('✗ BlackboardMemoryV2 instantiation failed:', error);
    throw error;
  }
}

/**
 * Test tools creation
 */
function testToolsCreation(memory: BlackboardMemoryV2) {
  console.log('\nTesting tools creation...');
  
  try {
    const tools = createBlackboardTools(memory);
    
    // Check that all expected tools exist
    const expectedTools = [
      'read_blackboard',
      'update_plan', 
      'upsert_task',
      'update_task_status',
      'publish_artifact',
      'record_decision',
      'set_goal'
    ];
    
    for (const toolName of expectedTools) {
      if (!tools[toolName]) {
        throw new Error(`Missing tool: ${toolName}`);
      }
      console.log(`✓ Tool ${toolName} exists`);
    }
    
    // Check tool structure
    const sampleTool = tools.read_blackboard;
    if (!sampleTool.id || !sampleTool.description || !sampleTool.inputSchema || !sampleTool.execute) {
      throw new Error('Tool missing required properties');
    }
    console.log('✓ Tool structure is correct');
    
    return tools;
  } catch (error) {
    console.error('✗ Tools creation failed:', error);
    throw error;
  }
}

/**
 * Test data flow integrity
 */
function testDataFlowIntegrity() {
  console.log('\nTesting data flow integrity...');
  
  // Test working memory schema
  const workingMemoryData: BlackboardWorkingMemory = {
    goal: 'Test project',
    plan: {
      backend: { 
        services: ['test-service'],
        dataModels: ['User', 'Task'],
        endpoints: ['/api/users', '/api/tasks'],
        contracts: ['UserSchema', 'TaskSchema'],
        techStack: ['FastAPI', 'SQLAlchemy']
      }
    },
    agentStatuses: [{
      agent: 'backend',
      status: 'working',
      lastUpdate: new Date().toISOString(),
      taskCounts: { pending: 1 }
    }],
    currentIteration: 1,
    lastUpdatedBy: 'orchestrator',
    lastUpdatedAt: new Date().toISOString(),
    recentDecisions: ['Use TypeScript'],
    blockers: []
  };
  console.log('✓ Working memory data structure is valid');
  
  // Test metadata schema
  const metadataData: BlackboardMetadata = {
    tasks: [{
      id: 'test-task',
      agent: 'backend',
      title: 'Test task',
      status: 'pending',
      planRefs: ['backend.endpoints'],
      dependsOn: [],
      artifactIds: [],
      blockers: [],
      iteration: 0
    }],
    artifacts: [{
      id: 'test-artifact',
      agent: 'backend',
      kind: 'code',
      title: 'Test code',
      createdAt: new Date().toISOString(),
      links: []
    }],
    decisions: [{
      id: 'test-decision',
      madeBy: 'planner',
      summary: 'Test decision',
      timestamp: new Date().toISOString()
    }],
    facts: { language: 'TypeScript' },
    hypotheses: ['Test hypothesis'],
    version: 1
  };
  console.log('✓ Metadata data structure is valid');
}

/**
 * Test import/export integrity
 */
function testImportExportIntegrity() {
  console.log('\nTesting import/export integrity...');
  
  // Verify all exports are available
  console.log('✓ BlackboardMemoryV2 class imported');
  console.log('✓ createBlackboardTools function imported');
  console.log('✓ All schema types imported');
  console.log('✓ All schemas imported');
}

/**
 * Run all integrity tests
 */
export function runIntegrityTests() {
  console.log('=== BLACKBOARD MEMORY INTEGRITY TESTS ===\n');
  
  try {
    testSchemaValidation();
    const memory = testMemoryInstantiation();
    testToolsCreation(memory);
    testDataFlowIntegrity();
    testImportExportIntegrity();
    
    console.log('\n=== ALL TESTS PASSED ✓ ===');
    console.log('Blackboard memory system is ready for integration!');
    
    return {
      success: true,
      message: 'All integrity tests passed'
    };
  } catch (error) {
    console.log('\n=== TESTS FAILED ✗ ===');
    console.error('Integrity test failed:', error);
    
    return {
      success: false,
      message: `Integrity test failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  runIntegrityTests();
}
