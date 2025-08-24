import { 
  executeCompleteWorkflow,
  quickStart,
  MainOrchestrator,
  type MainOrchestratorInput
} from '../orchestrators/main-orchestrator';

/**
 * Test the complete workflow with different project types
 */

/**
 * Test 1: Simple Blog Website
 */
export async function testSimpleBlogWorkflow() {
  console.log('🧪 Testing Simple Blog Website Workflow...');
  
  const userPrompt = `Create a simple blog website with the following features:
  - Homepage with hero section and recent posts
  - About page with author information
  - Individual blog post pages
  - Contact form
  - Responsive design with modern styling
  - Clean, minimalist design
  - MongoDB backend for storing blog posts
  - Admin panel for managing posts`;

  try {
    const result = await quickStart(userPrompt);
    
    console.log('✅ Simple Blog Workflow Test Completed!');
    console.log(`📊 Results:`);
    console.log(`  - Project: ${result.planner.project_name}`);
    console.log(`  - Total Time: ${result.stats.totalTime}ms`);
    console.log(`  - Total Files: ${result.stats.totalFiles}`);
    console.log(`  - Backend Files: ${result.generatedFiles.backend.length}`);
    console.log(`  - Frontend Files: ${result.generatedFiles.frontend.length}`);
    
    return result;
  } catch (error) {
    console.error('❌ Simple Blog Workflow Test Failed:', error);
    throw error;
  }
}

/**
 * Test 2: E-commerce Platform
 */
export async function testEcommercePlatformWorkflow() {
  console.log('🧪 Testing E-commerce Platform Workflow...');
  
  const userPrompt = `Build a comprehensive e-commerce platform with:
  - Product catalog with categories and search
  - Shopping cart and checkout process
  - User authentication and profiles
  - Order management system
  - Admin dashboard for inventory management
  - Payment integration (mock)
  - Product reviews and ratings
  - Responsive design for mobile and desktop
  - Real-time inventory updates
  - Email notifications for orders`;

  const input: MainOrchestratorInput = {
    userPrompt,
    projectType: 'full-stack',
    modelIdentifier: 'openai:gpt-4o',
    outputDirectory: './generated-code/ecommerce-test',
    maxIterations: 3
  };

  try {
    const result = await executeCompleteWorkflow(userPrompt, input);
    
    console.log('✅ E-commerce Platform Workflow Test Completed!');
    console.log(`📊 Results:`);
    console.log(`  - Project: ${result.planner.project_name}`);
    console.log(`  - Features: ${result.planner.features.length}`);
    console.log(`  - Database Models: ${result.planner.database_models.length}`);
    console.log(`  - API Endpoints: ${result.planner.api_endpoints.length}`);
    console.log(`  - Frontend Components: ${result.frontend.summary.components.length}`);
    console.log(`  - Total Time: ${result.stats.totalTime}ms`);
    
    return result;
  } catch (error) {
    console.error('❌ E-commerce Platform Workflow Test Failed:', error);
    throw error;
  }
}

/**
 * Test 3: Task Management App
 */
export async function testTaskManagementWorkflow() {
  console.log('🧪 Testing Task Management App Workflow...');
  
  const userPrompt = `Create a collaborative task management application featuring:
  - User registration and authentication
  - Project creation and management
  - Task creation with priorities and due dates
  - Team collaboration with role-based permissions
  - Real-time updates and notifications
  - Kanban board interface
  - Time tracking for tasks
  - Reporting and analytics dashboard
  - File attachments for tasks
  - Comments and activity feeds`;

  try {
    const orchestrator = new MainOrchestrator({
      outputDirectory: './generated-code/task-management-test',
      modelIdentifier: 'openai:gpt-4o',
      maxIterations: 2
    });

    const result = await orchestrator.executeWorkflow({
      userPrompt,
      projectType: 'full-stack'
    });
    
    console.log('✅ Task Management Workflow Test Completed!');
    console.log(`📊 Results:`);
    console.log(`  - Project: ${result.planner.project_name}`);
    console.log(`  - Complexity: Backend(${result.backend.summary.complexity}), Frontend(${result.frontend.summary.complexity})`);
    console.log(`  - API Endpoints: ${result.backend.summary.endpoints.length}`);
    console.log(`  - React Components: ${result.frontend.summary.components.length}`);
    console.log(`  - Pages: ${result.frontend.summary.pages.length}`);
    console.log(`  - Workflow Time Breakdown:`);
    console.log(`    - Planning: ${result.stats.plannerTime}ms`);
    console.log(`    - Parallel (UI/UX + Backend): ${result.stats.parallelTime}ms`);
    console.log(`    - Frontend: ${result.stats.frontendTime}ms`);
    console.log(`    - Total: ${result.stats.totalTime}ms`);
    
    return result;
  } catch (error) {
    console.error('❌ Task Management Workflow Test Failed:', error);
    throw error;
  }
}

/**
 * Test 4: API-Only Backend
 */
export async function testAPIOnlyWorkflow() {
  console.log('🧪 Testing API-Only Backend Workflow...');
  
  const userPrompt = `Build a RESTful API for a social media platform with:
  - User authentication with JWT
  - User profiles and following system
  - Post creation, editing, and deletion
  - Like and comment system
  - Image upload functionality
  - Search and discovery features
  - Real-time notifications
  - Content moderation tools
  - Analytics and reporting endpoints
  - Rate limiting and security measures`;

  try {
    const result = await executeCompleteWorkflow(userPrompt, {
      projectType: 'api',
      outputDirectory: './generated-code/api-only-test',
      modelIdentifier: 'openai:gpt-4o'
    });
    
    console.log('✅ API-Only Workflow Test Completed!');
    console.log(`📊 Results:`);
    console.log(`  - Project: ${result.planner.project_name}`);
    console.log(`  - API Endpoints: ${result.backend.summary.endpoints.length}`);
    console.log(`  - Database Models: ${result.planner.database_models.length}`);
    console.log(`  - Dependencies: ${result.backend.summary.dependencies.length}`);
    console.log(`  - Backend Files: ${result.generatedFiles.backend.length}`);
    
    return result;
  } catch (error) {
    console.error('❌ API-Only Workflow Test Failed:', error);
    throw error;
  }
}

/**
 * Test 5: Frontend-Only Web App
 */
export async function testFrontendOnlyWorkflow() {
  console.log('🧪 Testing Frontend-Only Web App Workflow...');
  
  const userPrompt = `Create a modern portfolio website with:
  - Animated hero section with parallax effects
  - Interactive project showcase
  - Skills and experience timeline
  - Contact form with validation
  - Blog section with markdown support
  - Dark/light theme toggle
  - Smooth scrolling navigation
  - Mobile-responsive design
  - SEO optimization
  - Performance optimizations`;

  try {
    const result = await executeCompleteWorkflow(userPrompt, {
      projectType: 'web-app',
      outputDirectory: './generated-code/frontend-only-test',
      modelIdentifier: 'openai:gpt-4o'
    });
    
    console.log('✅ Frontend-Only Workflow Test Completed!');
    console.log(`📊 Results:`);
    console.log(`  - Project: ${result.planner.project_name}`);
    console.log(`  - Components: ${result.frontend.summary.components.length}`);
    console.log(`  - Pages: ${result.frontend.summary.pages.length}`);
    console.log(`  - Features: ${result.frontend.summary.features.length}`);
    console.log(`  - Frontend Files: ${result.generatedFiles.frontend.length}`);
    
    return result;
  } catch (error) {
    console.error('❌ Frontend-Only Workflow Test Failed:', error);
    throw error;
  }
}

/**
 * Performance Test: Multiple Projects in Sequence
 */
export async function testPerformanceWorkflow() {
  console.log('🧪 Testing Performance with Multiple Projects...');
  
  const projects = [
    'Create a simple todo app with React and FastAPI',
    'Build a weather dashboard with location-based forecasts',
    'Design a recipe sharing platform with user ratings'
  ];

  const results = [];
  const startTime = Date.now();

  for (let i = 0; i < projects.length; i++) {
    console.log(`\n📋 Project ${i + 1}/${projects.length}: ${projects[i]}`);
    
    try {
      const result = await executeCompleteWorkflow(projects[i], {
        outputDirectory: `./generated-code/performance-test-${i + 1}`,
        maxIterations: 2
      });
      
      results.push({
        project: result.planner.project_name,
        time: result.stats.totalTime,
        files: result.stats.totalFiles
      });
      
      console.log(`✅ Project ${i + 1} completed in ${result.stats.totalTime}ms`);
    } catch (error) {
      console.error(`❌ Project ${i + 1} failed:`, error);
      results.push({
        project: `Project ${i + 1}`,
        time: 0,
        files: 0,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  const totalTime = Date.now() - startTime;
  
  console.log('\n📊 Performance Test Results:');
  console.log(`  - Total Time: ${totalTime}ms`);
  console.log(`  - Average Time per Project: ${totalTime / projects.length}ms`);
  console.log(`  - Projects Completed: ${results.filter(r => !r.error).length}/${projects.length}`);
  
  results.forEach((result, index) => {
    if (result.error) {
      console.log(`  - Project ${index + 1}: FAILED (${result.error})`);
    } else {
      console.log(`  - Project ${index + 1}: ${result.time}ms, ${result.files} files`);
    }
  });
  
  return results;
}

/**
 * Run all workflow tests
 */
export async function runAllWorkflowTests() {
  console.log('🎬 Running All Workflow Tests...\n');
  
  const tests = [
    { name: 'Simple Blog', fn: testSimpleBlogWorkflow },
    { name: 'E-commerce Platform', fn: testEcommercePlatformWorkflow },
    { name: 'Task Management', fn: testTaskManagementWorkflow },
    { name: 'API-Only Backend', fn: testAPIOnlyWorkflow },
    { name: 'Frontend-Only Web App', fn: testFrontendOnlyWorkflow },
    { name: 'Performance Test', fn: testPerformanceWorkflow }
  ];

  const results = [];
  
  for (const test of tests) {
    console.log('='.repeat(80));
    console.log(`🧪 Running ${test.name} Test`);
    console.log('='.repeat(80));
    
    const startTime = Date.now();
    
    try {
      const result = await test.fn();
      const duration = Date.now() - startTime;
      
      results.push({
        name: test.name,
        success: true,
        duration,
        result
      });
      
      console.log(`✅ ${test.name} Test PASSED (${duration}ms)\n`);
    } catch (error) {
      const duration = Date.now() - startTime;
      
      results.push({
        name: test.name,
        success: false,
        duration,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      
      console.error(`❌ ${test.name} Test FAILED (${duration}ms):`, error);
      console.log(''); // Empty line for readability
    }
  }
  
  // Final summary
  console.log('='.repeat(80));
  console.log('🎯 FINAL TEST SUMMARY');
  console.log('='.repeat(80));
  
  const passed = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  const totalTime = results.reduce((sum, r) => sum + r.duration, 0);
  
  console.log(`📊 Results: ${passed} passed, ${failed} failed`);
  console.log(`⏱️ Total Time: ${totalTime}ms`);
  console.log(`📈 Success Rate: ${(passed / results.length * 100).toFixed(1)}%`);
  
  results.forEach(result => {
    const status = result.success ? '✅' : '❌';
    console.log(`${status} ${result.name}: ${result.duration}ms`);
    if (!result.success) {
      console.log(`   Error: ${result.error}`);
    }
  });
  
  return results;
}

// Export individual test functions
export {
  testSimpleBlogWorkflow,
  testEcommercePlatformWorkflow,
  testTaskManagementWorkflow,
  testAPIOnlyWorkflow,
  testFrontendOnlyWorkflow,
  testPerformanceWorkflow
};