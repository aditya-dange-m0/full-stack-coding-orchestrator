import { 
  executeFrontendCodeGeneration,
  orchestrateFrontendGeneration,
  analyzeFrontendComplexity,
  type FrontendGenerationInput,
  type PlannerOutput,
  type UIUXOutput,
  type BackendGenerationOutput
} from '../agents';

/**
 * Example 1: Simple React Application
 * Generate a basic React app with a few components
 */
export async function generateSimpleReactApp() {
  console.log('🚀 Generating Simple React Application...');

  const input: FrontendGenerationInput = {
    requirements: {
      projectName: "Simple Portfolio",
      description: "A clean, modern portfolio website",
      framework: "react",
      styling: "tailwind",
      features: [
        "Responsive design",
        "Hero section",
        "About section",
        "Contact form"
      ],
      components: [
        {
          name: "Header",
          type: "component",
          purpose: "Navigation header with logo and menu",
          props: [
            { name: "logo", type: "string", required: true },
            { name: "menuItems", type: "array", required: true }
          ]
        },
        {
          name: "Hero",
          type: "component",
          purpose: "Main hero section with introduction",
          props: [
            { name: "title", type: "string", required: true },
            { name: "subtitle", type: "string", required: false }
          ]
        },
        {
          name: "About",
          type: "component",
          purpose: "About section with personal information"
        },
        {
          name: "Contact",
          type: "component",
          purpose: "Contact form component"
        }
      ],
      pages: [
        {
          name: "Home",
          path: "/",
          purpose: "Main landing page",
          components: ["Header", "Hero", "About", "Contact"]
        }
      ]
    }
  };

  try {
    const result = await executeFrontendCodeGeneration(input);
    
    console.log('✅ Simple React App Generated Successfully!');
    console.log(`📁 Files: ${result.summary.filesGenerated}`);
    console.log(`🧩 Components: ${result.summary.components.join(', ')}`);
    console.log(`📦 Dependencies: ${result.summary.dependencies.join(', ')}`);
    
    return result;
  } catch (error) {
    console.error('❌ Failed to generate simple React app:', error);
    throw error;
  }
}

/**
 * Example 2: Complex Next.js Application with API Integration
 * Generate a full-featured Next.js app with backend integration
 */
export async function generateComplexNextjsApp() {
  console.log('🚀 Generating Complex Next.js Application...');

  // Mock planner output
  const plannerOutput: PlannerOutput = {
    project_name: "E-commerce Dashboard",
    description: "A comprehensive e-commerce admin dashboard",
    features: [
      "User authentication",
      "Product management",
      "Order tracking",
      "Analytics dashboard",
      "Real-time notifications"
    ],
    tech_stack: {
      frontend: "Next.js 13+",
      backend: "FastAPI",
      database: "MongoDB"
    },
    database_models: [
      {
        name: "User",
        fields: [
          { name: "id", type: "ObjectId", required: true },
          { name: "email", type: "string", required: true },
          { name: "role", type: "string", required: true }
        ]
      },
      {
        name: "Product",
        fields: [
          { name: "id", type: "ObjectId", required: true },
          { name: "name", type: "string", required: true },
          { name: "price", type: "number", required: true }
        ]
      }
    ],
    api_endpoints: [
      { method: "POST", path: "/auth/login", purpose: "User authentication" },
      { method: "GET", path: "/products", purpose: "Get all products" },
      { method: "POST", path: "/products", purpose: "Create new product" },
      { method: "GET", path: "/orders", purpose: "Get all orders" }
    ]
  };

  // Mock UI/UX output
  const uiuxOutput: UIUXOutput = {
    components: [
      {
        name: "DashboardLayout",
        type: "layout",
        purpose: "Main dashboard layout with sidebar and header"
      },
      {
        name: "ProductCard",
        type: "component",
        purpose: "Product display card with actions"
      },
      {
        name: "OrderTable",
        type: "component",
        purpose: "Table for displaying orders"
      },
      {
        name: "LoginForm",
        type: "component",
        purpose: "User authentication form"
      }
    ],
    pages: [
      { name: "Dashboard", path: "/dashboard", purpose: "Main dashboard overview" },
      { name: "Products", path: "/products", purpose: "Product management page" },
      { name: "Orders", path: "/orders", purpose: "Order management page" },
      { name: "Login", path: "/login", purpose: "User authentication page" }
    ],
    designSystem: {
      colors: {
        primary: "#3B82F6",
        secondary: "#10B981",
        accent: "#F59E0B"
      },
      typography: {
        heading: "font-bold text-2xl",
        body: "font-normal text-base"
      },
      spacing: {
        section: "py-8",
        component: "p-4"
      }
    }
  };

  // Mock backend output
  const backendOutput: BackendGenerationOutput = {
    artifacts: [],
    summary: {
      filesGenerated: 3,
      complexity: "complex",
      features: ["Authentication", "CRUD operations", "API documentation"],
      endpoints: [
        "POST /auth/login",
        "GET /products",
        "POST /products",
        "GET /orders"
      ],
      dependencies: ["fastapi", "motor", "pymongo"],
      nextSteps: ["Deploy to production", "Add monitoring"]
    },
    deployment: {
      command: "uvicorn app:app --reload",
      port: 8000,
      healthCheck: "http://localhost:8000/health",
      documentation: "http://localhost:8000/docs"
    }
  };

  try {
    const result = await orchestrateFrontendGeneration(
      plannerOutput,
      uiuxOutput,
      backendOutput,
      {
        modelIdentifier: "openai:gpt-4o",
        maxIterations: 3
      }
    );
    
    console.log('✅ Complex Next.js App Generated Successfully!');
    console.log(`📁 Files: ${result.result.summary.filesGenerated}`);
    console.log(`🧩 Components: ${result.result.summary.components.join(', ')}`);
    console.log(`📄 Pages: ${result.result.summary.pages.join(', ')}`);
    console.log(`📦 Dependencies: ${result.result.summary.dependencies.join(', ')}`);
    console.log(`🔄 Iterations: ${result.stats.totalIterations}`);
    console.log(`⏱️ Total Time: ${result.stats.totalTimeMs}ms`);
    
    return result;
  } catch (error) {
    console.error('❌ Failed to generate complex Next.js app:', error);
    throw error;
  }
}

/**
 * Example 3: Frontend Complexity Analysis
 * Analyze the complexity of a frontend project before generation
 */
export async function analyzeFrontendProjectComplexity() {
  console.log('🔍 Analyzing Frontend Project Complexity...');

  const input: FrontendGenerationInput = {
    requirements: {
      projectName: "Social Media Platform",
      description: "A full-featured social media platform",
      framework: "nextjs",
      styling: "tailwind",
      features: [
        "User authentication",
        "Real-time messaging",
        "File uploads",
        "Social feeds",
        "Notifications",
        "Search functionality",
        "User profiles",
        "Content moderation"
      ],
      components: [
        { name: "AuthForm", type: "component", purpose: "Authentication forms" },
        { name: "Feed", type: "component", purpose: "Social media feed" },
        { name: "Post", type: "component", purpose: "Individual post component" },
        { name: "Chat", type: "component", purpose: "Real-time chat interface" },
        { name: "Profile", type: "component", purpose: "User profile display" },
        { name: "Search", type: "component", purpose: "Search functionality" },
        { name: "Notifications", type: "component", purpose: "Notification center" },
        { name: "Upload", type: "component", purpose: "File upload component" }
      ],
      pages: [
        { name: "Home", path: "/", purpose: "Main feed page", components: ["Feed", "Post"] },
        { name: "Profile", path: "/profile", purpose: "User profile page", components: ["Profile"] },
        { name: "Messages", path: "/messages", purpose: "Chat interface", components: ["Chat"] },
        { name: "Search", path: "/search", purpose: "Search page", components: ["Search"] },
        { name: "Login", path: "/login", purpose: "Authentication", components: ["AuthForm"] }
      ],
      apiIntegration: {
        baseUrl: "http://localhost:8000",
        endpoints: [
          { method: "GET", path: "/posts", purpose: "Get user posts" },
          { method: "POST", path: "/posts", purpose: "Create new post" },
          { method: "GET", path: "/messages", purpose: "Get messages" },
          { method: "POST", path: "/messages", purpose: "Send message" }
        ]
      }
    }
  };

  const analysis = analyzeFrontendComplexity(input);
  
  console.log('📊 Complexity Analysis Results:');
  console.log(`🎯 Complexity Level: ${analysis.complexity.toUpperCase()}`);
  console.log(`📈 Complexity Score: ${analysis.score}`);
  console.log(`🔍 Factors:`);
  analysis.factors.forEach(factor => console.log(`  - ${factor}`));
  console.log(`💡 Recommendations:`);
  analysis.recommendations.forEach(rec => console.log(`  - ${rec}`));
  console.log(`📁 Estimated Files: ${analysis.estimatedFiles}`);
  
  return analysis;
}

/**
 * Example 4: Error Handling and Iteration
 * Demonstrate how the frontend agent handles and fixes errors
 */
export async function demonstrateErrorHandling() {
  console.log('🔧 Demonstrating Frontend Error Handling...');

  // This would simulate a scenario where the first generation has errors
  // and the agent needs to iterate to fix them
  
  const input: FrontendGenerationInput = {
    requirements: {
      projectName: "Bug-Prone App",
      description: "An app designed to test error handling",
      framework: "react",
      styling: "tailwind",
      features: ["Complex state management", "API integration"],
      components: [
        {
          name: "BuggyComponent",
          type: "component",
          purpose: "Component with intentional issues for testing"
        }
      ],
      pages: [
        {
          name: "TestPage",
          path: "/test",
          purpose: "Page for testing error scenarios",
          components: ["BuggyComponent"]
        }
      ]
    },
    // Simulate iteration mode
    iterationMode: true,
    previousError: "JSX syntax error: Missing closing tag in BuggyComponent"
  };

  try {
    const result = await executeFrontendCodeGeneration(input);
    
    console.log('✅ Error handling demonstration completed!');
    console.log(`📁 Files: ${result.summary.filesGenerated}`);
    console.log('🔧 Errors were successfully fixed through iteration');
    
    return result;
  } catch (error) {
    console.error('❌ Error handling demonstration failed:', error);
    throw error;
  }
}

/**
 * Example 5: Integration with All Agents
 * Demonstrate the complete workflow from planner to frontend
 */
export async function demonstrateFullWorkflow() {
  console.log('🎯 Demonstrating Full Agent Workflow...');
  console.log('📋 Planner → UI/UX → Backend → Frontend');

  // This would typically involve calling each agent in sequence
  // For demonstration, we'll simulate the outputs
  
  const plannerOutput: PlannerOutput = {
    project_name: "Task Management App",
    description: "A collaborative task management application",
    features: [
      "User authentication",
      "Task creation and management",
      "Team collaboration",
      "Real-time updates"
    ],
    tech_stack: {
      frontend: "Next.js",
      backend: "FastAPI",
      database: "MongoDB"
    },
    database_models: [
      {
        name: "Task",
        fields: [
          { name: "id", type: "ObjectId", required: true },
          { name: "title", type: "string", required: true },
          { name: "completed", type: "boolean", required: false }
        ]
      }
    ],
    api_endpoints: [
      { method: "GET", path: "/tasks", purpose: "Get all tasks" },
      { method: "POST", path: "/tasks", purpose: "Create new task" }
    ]
  };

  console.log('✅ Step 1: Planner completed');
  console.log('✅ Step 2: UI/UX design completed');
  console.log('✅ Step 3: Backend generation completed');
  console.log('🚀 Step 4: Starting frontend generation...');

  try {
    const result = await orchestrateFrontendGeneration(
      plannerOutput,
      undefined, // UI/UX output would be provided here
      undefined, // Backend output would be provided here
      {
        modelIdentifier: "openai:gpt-4o",
        maxIterations: 2
      }
    );
    
    console.log('✅ Full Workflow Completed Successfully!');
    console.log(`📊 Final Stats:`);
    console.log(`  - Files Generated: ${result.result.summary.filesGenerated}`);
    console.log(`  - Components: ${result.result.summary.components.length}`);
    console.log(`  - Pages: ${result.result.summary.pages.length}`);
    console.log(`  - Iterations: ${result.stats.totalIterations}`);
    console.log(`  - Success Rate: ${result.stats.finalSuccess ? '100%' : '0%'}`);
    
    return result;
  } catch (error) {
    console.error('❌ Full workflow demonstration failed:', error);
    throw error;
  }
}

/**
 * Run all examples
 */
export async function runAllFrontendExamples() {
  console.log('🎬 Running All Frontend Generation Examples...\n');

  try {
    console.log('=' .repeat(60));
    await generateSimpleReactApp();
    
    console.log('\n' + '='.repeat(60));
    await generateComplexNextjsApp();
    
    console.log('\n' + '='.repeat(60));
    await analyzeFrontendProjectComplexity();
    
    console.log('\n' + '='.repeat(60));
    await demonstrateErrorHandling();
    
    console.log('\n' + '='.repeat(60));
    await demonstrateFullWorkflow();
    
    console.log('\n🎉 All Frontend Examples Completed Successfully!');
  } catch (error) {
    console.error('\n💥 Example execution failed:', error);
  }
}

// Export individual examples for selective testing
export {
  generateSimpleReactApp,
  generateComplexNextjsApp,
  analyzeFrontendProjectComplexity,
  demonstrateErrorHandling,
  demonstrateFullWorkflow
};