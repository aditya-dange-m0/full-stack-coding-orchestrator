/**
 * Test script to demonstrate the collaborative workflow between planner and backend agents
 * using blackboard memory.
 * 
 * This script shows the correct workflow:
 * "planner puts the plan in memory and then backend agent fetches that plan and uses it to code backend"
 */

import 'dotenv/config';
import { runCollaborationExample } from './src/mastra/examples/planner-backend-collaboration-example';

async function main() {
    console.log('🎯 Testing Planner-Backend Collaboration with Blackboard Memory\n');
    console.log('📋 Workflow:');
    console.log('   1. Planner creates plan and stores in blackboard memory');
    console.log('   2. Backend reads plan from blackboard memory');
    console.log('   3. Backend generates code based on plan\n');
    console.log('🚀 Starting test...\n');
    
    try {
        const result = await runCollaborationExample();
        
        if (result.success) {
            console.log('\n✅ SUCCESS: Collaborative workflow completed!');
            console.log(`📊 Thread ID: ${result.threadId}`);
            console.log(`📁 Resource ID: ${result.resourceId}`);
        } else {
            console.log('\n❌ FAILED: Collaborative workflow failed');
            console.log(`💥 Error: ${result.error}`);
        }
        
    } catch (error) {
        console.error('\n💥 UNEXPECTED ERROR:', error);
    }
}

// Run the test
main()
    .then(() => {
        console.log('\n🏁 Test completed');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Test failed:', error);
        process.exit(1);
    });

export { main as testCollaboration };
