/**
 * Example: Using the Planner Agent with Blackboard Memory Integration
 * 
 * This example demonstrates how to use the enhanced planner agent that 
 * integrates with the blackboard memory system for multi-agent collaboration.
 */

import { 
    executePlannerWithBlackboard, 
    getBlackboardState, 
    clearBlackboardState,
    type PlannerInput 
} from '../agents/planner-agent';

async function runPlannerExample() {
    console.log('=== PLANNER AGENT WITH BLACKBOARD INTEGRATION EXAMPLE ===\n');

    // Project configuration
    const projectId = 'todo-app-project';
    const threadId = `planning-session-${projectId}`;
    const resourceId = projectId;

    try {
        // 1. Clear any existing state (optional - for clean start)
        console.log('🧹 Clearing existing blackboard state...');
        await clearBlackboardState(threadId, resourceId);

        // 2. Prepare planner input
        const plannerInput: Omit<PlannerInput, 'useBlackboard'> = {
            prompt: `Create a comprehensive todo application that allows users to:
                - Register and login securely
                - Create, edit, delete, and mark tasks as complete
                - Organize tasks into categories or projects
                - Set due dates and priorities for tasks
                - Search and filter tasks
                - Share tasks with other users (collaboration)
                
                The application should be modern, responsive, and user-friendly.
                Include proper authentication, data validation, and error handling.`,
            
            template: 'fullstack_web_app',
            modelIdentifier: 'google:gemini-2.5-flash',
            threadId,
            resourceId
        };

        // 3. Execute planner with blackboard integration
        console.log('🎯 Executing planner with blackboard integration...');
        const plannerOutput = await executePlannerWithBlackboard(plannerInput);

        // 4. Display results
        console.log('\n📋 PLANNING RESULTS:');
        console.log(`   Project: ${plannerOutput.project_name}`);
        console.log(`   Features: ${plannerOutput.features.length}`);
        console.log(`   Database Models: ${plannerOutput.database_models.length}`);
        console.log(`   API Endpoints: ${plannerOutput.api_endpoints.length}`);
        console.log(`   Tech Stack: ${plannerOutput.tech_stack.frontend} + ${plannerOutput.tech_stack.backend}`);

        // 5. Check blackboard state after planning
        console.log('\n🧠 BLACKBOARD STATE AFTER PLANNING:');
        const blackboardState = await getBlackboardState(threadId, resourceId);
        
        if (blackboardState.hasState) {
            console.log('✅ Blackboard successfully populated:');
            console.log(`   - Goal: ${blackboardState.workingMemory?.goal}`);
            console.log(`   - Tasks created: ${blackboardState.metadata?.tasks.length || 0}`);
            console.log(`   - Decisions recorded: ${blackboardState.metadata?.decisions.length || 0}`);
            console.log(`   - Agent statuses: ${blackboardState.workingMemory?.agentStatuses.length || 0}`);
            
            // Display some task details
            if (blackboardState.metadata?.tasks.length) {
                console.log('\n📝 CREATED TASKS:');
                blackboardState.metadata.tasks.forEach((task, index) => {
                    console.log(`   ${index + 1}. [${task.agent}] ${task.title} (${task.status})`);
                });
            }
            
            // Display decisions
            if (blackboardState.metadata?.decisions.length) {
                console.log('\n🎯 RECORDED DECISIONS:');
                blackboardState.metadata.decisions.forEach((decision, index) => {
                    console.log(`   ${index + 1}. ${decision.summary}`);
                });
            }
        } else {
            console.log('❌ No blackboard state found');
        }

        // 6. Example: Simulate another agent reading the blackboard
        console.log('\n🤖 SIMULATING OTHER AGENTS ACCESSING BLACKBOARD:');
        console.log('   → Backend agent can now see planned data models and endpoints');
        console.log('   → Frontend agent can see planned components and routes');
        console.log('   → UI/UX agent can see planned user flows and guidelines');
        console.log('   → All agents can see shared decisions and current project status');

        return {
            success: true,
            plannerOutput,
            blackboardState
        };

    } catch (error) {
        console.error('❌ Example execution failed:', error);
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
        };
    }
}

/**
 * Example: Continuing from existing blackboard state
 */
async function runContinuationExample() {
    console.log('\n=== CONTINUATION EXAMPLE ===\n');

    const projectId = 'todo-app-project';
    const threadId = `planning-session-${projectId}`;
    const resourceId = projectId;

    try {
        // Check existing state
        const existingState = await getBlackboardState(threadId, resourceId);
        
        if (!existingState.hasState) {
            console.log('❌ No existing state found. Run the main example first.');
            return;
        }

        console.log('📋 Found existing project state:');
        console.log(`   - Goal: ${existingState.workingMemory?.goal}`);
        console.log(`   - Tasks: ${existingState.metadata?.tasks.length || 0}`);
        console.log(`   - Current iteration: ${existingState.workingMemory?.currentIteration || 0}`);

        // Simulate refinement request
        const refinementInput: Omit<PlannerInput, 'useBlackboard'> = {
            prompt: `Refine the existing todo application plan by adding:
                - Real-time notifications for task updates
                - Mobile app support (React Native)
                - Advanced analytics and reporting features
                - Integration with external calendar systems
                
                Update the existing plan rather than creating a new one.`,
            
            template: 'fullstack_web_app',
            modelIdentifier: 'google:gemini-2.5-flash',
            threadId,
            resourceId
        };

        console.log('\n🔄 Refining existing plan...');
        const refinedOutput = await executePlannerWithBlackboard(refinementInput);

        // Check updated state
        const updatedState = await getBlackboardState(threadId, resourceId);
        console.log('\n📈 UPDATED BLACKBOARD STATE:');
        console.log(`   - Tasks: ${updatedState.metadata?.tasks.length || 0}`);
        console.log(`   - Decisions: ${updatedState.metadata?.decisions.length || 0}`);
        console.log(`   - Current iteration: ${updatedState.workingMemory?.currentIteration || 0}`);

        return {
            success: true,
            refinedOutput,
            updatedState
        };

    } catch (error) {
        console.error('❌ Continuation example failed:', error);
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
        };
    }
}

// Export functions for use in other examples
export {
    runPlannerExample,
    runContinuationExample
};

// Run example if this file is executed directly
if (require.main === module) {
    runPlannerExample()
        .then(result => {
            if (result.success) {
                console.log('\n✅ Main example completed successfully!');
                // Run continuation example
                return runContinuationExample();
            }
        })
        .then(result => {
            if (result?.success) {
                console.log('\n✅ Continuation example completed successfully!');
            }
            console.log('\n🎉 All examples completed!');
        })
        .catch(error => {
            console.error('\n❌ Example execution failed:', error);
            process.exit(1);
        });
}
