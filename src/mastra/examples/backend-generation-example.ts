import { 
  executeBackendCodeGeneration, 
  executeBackendErrorFix,
  assessBackendComplexity,
  type BackendGenerationInput 
} from '../agents/backend-agent';

/**
 * Example: Simple Blog API Backend Generation
 */
export async function generateSimpleBlogAPI(): Promise<void> {
  console.log('🚀 Generating Simple Blog API Backend...');

  const input: BackendGenerationInput = {
    requirements: {
      projectName: 'Simple Blog API',
      description: 'A basic blog API with posts and comments functionality',
      features: [
        'Create and manage blog posts',
        'Add comments to posts',
        'User authentication',
        'Search posts by title'
      ],
      techStack: {
        backend: 'FastAPI',
        database: 'MongoDB'
      },
      databaseModels: [
        {
          name: 'User',
          fields: [
            { name: 'id', type: 'ObjectId', required: true },
            { name: 'username', type: 'string', required: true },
            { name: 'email', type: 'string', required: true },
            { name: 'password_hash', type: 'string', required: true },
            { name: 'created_at', type: 'datetime', required: true }
          ]
        },
        {
          name: 'Post',
          fields: [
            { name: 'id', type: 'ObjectId', required: true },
            { name: 'title', type: 'string', required: true },
            { name: 'content', type: 'string', required: true },
            { name: 'author_id', type: 'ObjectId', required: true },
            { name: 'created_at', type: 'datetime', required: true },
            { name: 'updated_at', type: 'datetime', required: false }
          ]
        },
        {
          name: 'Comment',
          fields: [
            { name: 'id', type: 'ObjectId', required: true },
            { name: 'content', type: 'string', required: true },
            { name: 'post_id', type: 'ObjectId', required: true },
            { name: 'author_id', type: 'ObjectId', required: true },
            { name: 'created_at', type: 'datetime', required: true }
          ]
        }
      ],
      apiEndpoints: [
        { method: 'POST', path: '/auth/register', purpose: 'Register a new user' },
        { method: 'POST', path: '/auth/login', purpose: 'Login user and get JWT token' },
        { method: 'GET', path: '/posts', purpose: 'Get all blog posts with pagination' },
        { method: 'POST', path: '/posts', purpose: 'Create a new blog post' },
        { method: 'GET', path: '/posts/{post_id}', purpose: 'Get a specific blog post' },
        { method: 'PUT', path: '/posts/{post_id}', purpose: 'Update a blog post' },
        { method: 'DELETE', path: '/posts/{post_id}', purpose: 'Delete a blog post' },
        { method: 'GET', path: '/posts/{post_id}/comments', purpose: 'Get comments for a post' },
        { method: 'POST', path: '/posts/{post_id}/comments', purpose: 'Add a comment to a post' },
        { method: 'GET', path: '/search/posts', purpose: 'Search posts by title' }
      ]
    },
    modelIdentifier: 'openai:gpt-4o'
  };

  try {
    // Assess complexity
    const complexity = assessBackendComplexity(input.requirements);
    console.log(`📊 Assessed complexity: ${complexity}`);

    // Generate the backend
    const result = await executeBackendCodeGeneration(input);

    console.log('\n✅ Backend Generation Results:');
    console.log(`📁 Files generated: ${result.summary.filesGenerated}`);
    console.log(`🏗️ Complexity: ${result.summary.complexity}`);
    console.log(`🔗 Endpoints: ${result.summary.endpoints.join(', ')}`);
    console.log(`📦 Dependencies: ${result.summary.dependencies.join(', ')}`);
    console.log(`🚀 Run command: ${result.deployment.command}`);
    console.log(`🏥 Health check: ${result.deployment.healthCheck}`);
    console.log(`📚 Documentation: ${result.deployment.documentation}`);

    console.log('\n📄 Generated Files:');
    result.artifacts.forEach(artifact => {
      console.log(`\n--- ${artifact.filename} (${artifact.type}) ---`);
      console.log(`Purpose: ${artifact.purpose}`);
      console.log(`Complexity: ${artifact.complexity}`);
      if (artifact.dependencies) {
        console.log(`Dependencies: ${artifact.dependencies}`);
      }
      console.log('Content preview:');
      console.log(artifact.content.substring(0, 200) + '...');
    });

  } catch (error) {
    console.error('❌ Backend generation failed:', error);
  }
}

/**
 * Example: E-commerce API Backend Generation (Complex)
 */
export async function generateEcommerceAPI(): Promise<void> {
  console.log('🚀 Generating E-commerce API Backend...');

  const input: BackendGenerationInput = {
    requirements: {
      projectName: 'E-commerce API',
      description: 'A comprehensive e-commerce API with products, orders, payments, and user management',
      features: [
        'User registration and authentication',
        'Product catalog management',
        'Shopping cart functionality',
        'Order processing and tracking',
        'Payment integration',
        'Inventory management',
        'User reviews and ratings',
        'Admin dashboard endpoints',
        'Email notifications',
        'Search and filtering'
      ],
      techStack: {
        backend: 'FastAPI',
        database: 'MongoDB'
      },
      databaseModels: [
        {
          name: 'User',
          fields: [
            { name: 'id', type: 'ObjectId', required: true },
            { name: 'email', type: 'string', required: true },
            { name: 'password_hash', type: 'string', required: true },
            { name: 'first_name', type: 'string', required: true },
            { name: 'last_name', type: 'string', required: true },
            { name: 'role', type: 'string', required: true },
            { name: 'is_active', type: 'boolean', required: true },
            { name: 'created_at', type: 'datetime', required: true }
          ]
        },
        {
          name: 'Product',
          fields: [
            { name: 'id', type: 'ObjectId', required: true },
            { name: 'name', type: 'string', required: true },
            { name: 'description', type: 'string', required: true },
            { name: 'price', type: 'number', required: true },
            { name: 'category_id', type: 'ObjectId', required: true },
            { name: 'stock_quantity', type: 'number', required: true },
            { name: 'images', type: 'array', required: false },
            { name: 'is_active', type: 'boolean', required: true },
            { name: 'created_at', type: 'datetime', required: true }
          ]
        },
        {
          name: 'Order',
          fields: [
            { name: 'id', type: 'ObjectId', required: true },
            { name: 'user_id', type: 'ObjectId', required: true },
            { name: 'items', type: 'array', required: true },
            { name: 'total_amount', type: 'number', required: true },
            { name: 'status', type: 'string', required: true },
            { name: 'shipping_address', type: 'object', required: true },
            { name: 'payment_status', type: 'string', required: true },
            { name: 'created_at', type: 'datetime', required: true }
          ]
        },
        {
          name: 'Category',
          fields: [
            { name: 'id', type: 'ObjectId', required: true },
            { name: 'name', type: 'string', required: true },
            { name: 'description', type: 'string', required: false },
            { name: 'parent_id', type: 'ObjectId', required: false }
          ]
        }
      ],
      apiEndpoints: [
        // Authentication
        { method: 'POST', path: '/auth/register', purpose: 'Register a new user' },
        { method: 'POST', path: '/auth/login', purpose: 'Login user and get JWT token' },
        { method: 'POST', path: '/auth/refresh', purpose: 'Refresh JWT token' },
        { method: 'POST', path: '/auth/logout', purpose: 'Logout user' },
        
        // Products
        { method: 'GET', path: '/products', purpose: 'Get all products with filtering and pagination' },
        { method: 'POST', path: '/products', purpose: 'Create a new product (admin only)' },
        { method: 'GET', path: '/products/{product_id}', purpose: 'Get a specific product' },
        { method: 'PUT', path: '/products/{product_id}', purpose: 'Update a product (admin only)' },
        { method: 'DELETE', path: '/products/{product_id}', purpose: 'Delete a product (admin only)' },
        
        // Categories
        { method: 'GET', path: '/categories', purpose: 'Get all categories' },
        { method: 'POST', path: '/categories', purpose: 'Create a new category (admin only)' },
        
        // Cart
        { method: 'GET', path: '/cart', purpose: 'Get user cart items' },
        { method: 'POST', path: '/cart/items', purpose: 'Add item to cart' },
        { method: 'PUT', path: '/cart/items/{item_id}', purpose: 'Update cart item quantity' },
        { method: 'DELETE', path: '/cart/items/{item_id}', purpose: 'Remove item from cart' },
        
        // Orders
        { method: 'GET', path: '/orders', purpose: 'Get user orders' },
        { method: 'POST', path: '/orders', purpose: 'Create a new order' },
        { method: 'GET', path: '/orders/{order_id}', purpose: 'Get specific order details' },
        { method: 'PUT', path: '/orders/{order_id}/status', purpose: 'Update order status (admin only)' },
        
        // Search
        { method: 'GET', path: '/search/products', purpose: 'Search products by name and description' },
        
        // Admin
        { method: 'GET', path: '/admin/dashboard', purpose: 'Get admin dashboard data' },
        { method: 'GET', path: '/admin/users', purpose: 'Get all users (admin only)' }
      ]
    },
    modelIdentifier: 'openai:gpt-4o'
  };

  try {
    // Assess complexity
    const complexity = assessBackendComplexity(input.requirements);
    console.log(`📊 Assessed complexity: ${complexity}`);

    // Generate the backend
    const result = await executeBackendCodeGeneration(input);

    console.log('\n✅ E-commerce Backend Generation Results:');
    console.log(`📁 Files generated: ${result.summary.filesGenerated}`);
    console.log(`🏗️ Complexity: ${result.summary.complexity}`);
    console.log(`🔗 Endpoints: ${result.summary.endpoints.length} endpoints`);
    console.log(`📦 Dependencies: ${result.summary.dependencies.length} packages`);

    console.log('\n📋 Next Steps:');
    result.summary.nextSteps.forEach((step, index) => {
      console.log(`${index + 1}. ${step}`);
    });

  } catch (error) {
    console.error('❌ E-commerce backend generation failed:', error);
  }
}

/**
 * Example: Error Fixing Workflow
 */
export async function demonstrateErrorFixing(): Promise<void> {
  console.log('🔧 Demonstrating Backend Error Fixing...');

  // Simulate some code with errors
  const erroredCode = [
    {
      type: 'python' as const,
      filename: 'app.py',
      purpose: 'main_fastapi_application',
      complexity: 'simple' as const,
      content: `
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()

class User(BaseModel):
    name: str
    email: str

@app.get("/")
def read_root():
    return {"message": "Hello World"}

@app.post("/users")
def create_user(user: User):
    # This will cause an error - missing return statement
    print(f"Creating user: {user.name}")
    # Missing return statement will cause issues

@app.get("/users/{user_id}")
def get_user(user_id: int):
    # This will cause a type error
    return {"user_id": user_id, "name": "John", "email": user_id}  # Wrong type for email
`
    }
  ];

  const errorLog = `
Traceback (most recent call last):
  File "app.py", line 15, in create_user
    print(f"Creating user: {user.name}")
TypeError: 'NoneType' object has no attribute 'name'

Also found:
- Missing return statement in create_user function
- Type mismatch in get_user function (email should be string, not int)
`;

  try {
    const fixedResult = await executeBackendErrorFix(errorLog, erroredCode, {
      modelIdentifier: 'openai:gpt-4o',
      maxIterations: 3
    });

    console.log('\n✅ Error Fixing Results:');
    console.log(`🔧 Fixed ${fixedResult.summary.filesGenerated} files`);
    
    console.log('\n📄 Fixed Code:');
    fixedResult.artifacts.forEach(artifact => {
      console.log(`\n--- ${artifact.filename} ---`);
      console.log(artifact.content);
    });

  } catch (error) {
    console.error('❌ Error fixing failed:', error);
  }
}

/**
 * Run all backend generation examples
 */
export async function runBackendExamples(): Promise<void> {
  console.log('🎯 Running Backend Code Generation Examples...\n');

  try {
    // Run simple blog API example
    await generateSimpleBlogAPI();
    
    console.log('\n' + '='.repeat(80) + '\n');
    
    // Run complex e-commerce API example
    await generateEcommerceAPI();
    
    console.log('\n' + '='.repeat(80) + '\n');
    
    // Demonstrate error fixing
    await demonstrateErrorFixing();
    
    console.log('\n🎉 All backend examples completed!');
    
  } catch (error) {
    console.error('❌ Backend examples failed:', error);
  }
}

// Export for testing
export const backendExamples = {
  generateSimpleBlogAPI,
  generateEcommerceAPI,
  demonstrateErrorFixing,
  runBackendExamples
};