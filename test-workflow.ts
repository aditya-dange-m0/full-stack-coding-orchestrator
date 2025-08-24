#!/usr/bin/env tsx

/**
 * Test script for the complete code generation workflow
 */

import 'dotenv/config';
import { quickStartOrchestrator } from './src/mastra/orchestrators/main-orchestrator-v1';

async function testWorkflow() {
  console.log('🧪 Starting Complete Workflow Test...\n');
  
  // Debug environment variables
  console.log('🔍 Environment Check:');
  console.log(`- OPENAI_API_KEY exists: ${!!process.env.OPENAI_API_KEY}`);
  console.log(`- OPENAI_API_KEY length: ${process.env.OPENAI_API_KEY?.length || 0}`);
  console.log('');

  const testPrompt = `
Create a simple task management web application with the following features:
- User can add new tasks with title and description
- User can mark tasks as completed
- User can delete tasks
- User can view all tasks in a list
- Simple and clean UI with modern design
- RESTful API backend with database storage
  `;

  try {
    console.log('📝 Test Prompt:', testPrompt.trim());
    console.log('\n🚀 Executing complete workflow...\n');

    const result = await quickStartOrchestrator(testPrompt.trim());

    console.log('\n✅ ORCHESTRATOR WORKFLOW COMPLETED SUCCESSFULLY!');
    console.log('\n📊 Final Results:');
    console.log(`- Success: ${result.success}`);
    console.log(`- Total Time: ${result.totalTime}ms`);
    console.log(`- Output Directory: ${result.outputDirectory}`);
    console.log(`- Thread ID: ${result.threadId}`);
    console.log(`- Resource ID: ${result.resourceId}`);
    
    console.log('\n📝 Agent Response:');
    console.log(result.response);
    
    console.log('\n🎉 Orchestrator test completed successfully!');

  } catch (error) {
    console.error('\n❌ WORKFLOW TEST FAILED:');
    console.error(error);
    process.exit(1);
  }
}

// Run the test
testWorkflow().catch(console.error);