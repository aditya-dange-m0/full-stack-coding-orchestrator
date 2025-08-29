/**
 * Example demonstrating the collaborative workflow between planner and backend agents
 * using blackboard memory for coordination.
 * 
 * Workflow:
 * 1. Planner agent creates a plan and stores it in blackboard memory
 * 2. Backend agent reads the plan from blackboard memory  
 * 3. Backend agent generates code based on the plan
 */

import { executePlannerWithBlackboard } from '../agents/planner-agent';
import { executeBackendWithBlackboard } from '../agents/backend-agent';

/**
 * Example of planner-backend collaboration through blackboard memory
 */
export async function demonstratePlannerBackendCollaboration() {
    console.log('🚀 Starting Planner-Backend Collaboration Example...\n');
    
    // Shared identifiers for the collaboration
    const threadId = 'default';
    const resourceId = 'todo-app-project';
    
    console.log(`📋 Session Details:`);
    console.log(`   Thread ID: ${threadId}`);
    console.log(`   Resource ID: ${resourceId}\n`);
    
    try {
        // Step 1: Planner creates and stores plan in blackboard memory
        console.log('🎯 STEP 1: Planner creates plan and stores in blackboard memory...');
        
        const plannerResult = await executePlannerWithBlackboard({
            prompt: "Create a simple todo application with user authentication, task management, and priority levels",
            template: "standard", // Add template property
            threadId,
            resourceId,
            modelIdentifier: 'openai:gpt-4o-mini'
        });
        
        console.log('✅ Planner completed and stored plan in blackboard memory');
        console.log(`📊 Plan stored for resource: ${resourceId}\n`);
        
        // Step 2: Backend agent reads plan and generates code
        console.log('🔧 STEP 2: Backend agent reads plan from blackboard and generates code...');
        
        const backendResult = await executeBackendWithBlackboard({
            threadId,
            resourceId,
            modelIdentifier: 'openai:gpt-4o-mini'
        });
        
        console.log('✅ Backend agent completed code generation based on blackboard plan');
        console.log(`📁 Code generated for project: ${resourceId}\n`);
        
        // Summary
        console.log('🎉 COLLABORATION COMPLETE!');
        console.log('📋 Summary:');
        console.log('   ✅ Planner stored structured plan in blackboard memory');
        console.log('   ✅ Backend read plan from blackboard memory');
        console.log('   ✅ Backend generated code based on plan requirements');
        console.log('   ✅ Agents collaborated through shared memory state\n');
        
        return {
            success: true,
            threadId,
            resourceId,
            plannerResult,
            backendResult
        };
        
    } catch (error) {
        console.error('❌ Error during collaboration:', error);
        
        return {
            success: false,
            threadId,
            resourceId,
            error: error instanceof Error ? error.message : 'Unknown error'
        };
    }
}

/**
 * Example of checking blackboard state between agent executions
 */
export async function checkBlackboardState(threadId: string, resourceId: string) {
    console.log('🔍 Checking blackboard state...');
    
    try {
        // Import the blackboard memory and LibSQL
        const { BlackboardMemoryV2 } = await import('../memory/blackboard-memory-v2');
        const { LibSQLStore } = await import('@mastra/libsql');
        
        const blackboard = new BlackboardMemoryV2({
            storage: new LibSQLStore({
                url: ":memory:", // Use in-memory storage for now
            }),
            options: {
                workingMemory: {
                    enabled: true,
                    scope: 'resource'
                }
            }
        });
        
        // Get current blackboard state
        const workingMemory = await blackboard.getBlackboardWorkingMemory({
            threadId,
            resourceId
        });
        
        console.log('📊 Current Blackboard State:');
        console.log(JSON.stringify(workingMemory, null, 2));
        
        return workingMemory;
        
    } catch (error) {
        console.error('❌ Error checking blackboard state:', error);
        return null;
    }
}

/**
 * Run the collaboration example
 */
export async function runCollaborationExample() {
    console.log('🏁 Running Planner-Backend Collaboration Example...\n');
    
    const result = await demonstratePlannerBackendCollaboration();
    
    if (result.success) {
        console.log('🎊 Example completed successfully!');
        
        // Optionally check final blackboard state
        console.log('\n🔍 Final blackboard state:');
        await checkBlackboardState(result.threadId, result.resourceId);
        
    } else {
        console.log('💥 Example failed:', result.error);
    }
    
    return result;
}

// Export for easy testing
export default {
    demonstratePlannerBackendCollaboration,
    checkBlackboardState,
    runCollaborationExample
};
