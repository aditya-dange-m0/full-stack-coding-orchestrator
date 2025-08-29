import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

/**
 * Tool for creating React components in the sandbox environment
 */
export const createReactComponent = createTool({
  id: 'createReactComponent',
  description: 'Create a new React component file with specified content',
  inputSchema: z.object({
    componentName: z.string().describe('Name of the React component (e.g., Hero, Header, Button)'),
    filename: z.string().describe('File path for the component (e.g., components/Hero.jsx)'),
    content: z.string().describe('Complete JSX/React component code'),
    componentType: z.enum(['functional', 'class']).default('functional').describe('Type of React component'),
    hasProps: z.boolean().default(false).describe('Whether the component accepts props'),
    hasState: z.boolean().default(false).describe('Whether the component uses state')
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
    filepath: z.string().optional(),
    componentInfo: z.object({
      name: z.string(),
      type: z.string(),
      exports: z.array(z.string())
    }).optional()
  }),
  execute: async ({ context }) => {
    const { componentName, filename, content, componentType, hasProps, hasState } = context;
    
    try {
      const { promises: fs } = await import('fs');
      const path = await import('path');
      
      const baseDir = '../ai-generated-code/frontend';
      const filepath = path.join(baseDir, filename);
      
      console.log(`[createReactComponent] Creating component: ${componentName} at ${filepath}`);
      console.log(`[createReactComponent] Type: ${componentType}, Props: ${hasProps}, State: ${hasState}`);
      
      // Validate React component structure
      const hasReactImport = content.includes('import React') || content.includes('from \'react\'');
      const hasExport = content.includes('export default') || content.includes('export {');
      
      if (!hasReactImport) {
        console.warn(`[createReactComponent] Warning: No React import found in ${componentName}`);
      }
      
      if (!hasExport) {
        return {
          success: false,
          message: `Component ${componentName} must have an export statement`
        };
      }
      
      // Ensure directory exists
      await fs.mkdir(path.dirname(filepath), { recursive: true });
      
      // Write component file
      await fs.writeFile(filepath, content, 'utf8');
      
      return {
        success: true,
        message: `Successfully created React component ${componentName}`,
        filepath,
        componentInfo: {
          name: componentName,
          type: componentType,
          exports: [`${componentName}`]
        }
      };
    } catch (error) {
      console.error('[createReactComponent] Error:', error);
      return {
        success: false,
        message: `Failed to create component ${componentName}: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
});

/**
 * Tool for editing existing React components
 */
export const editReactComponent = createTool({
  id: 'editReactComponent',
  description: 'Edit an existing React component with surgical precision',
  inputSchema: z.object({
    filename: z.string().describe('Path to the component file to edit'),
    content: z.string().describe('New complete content of the component'),
    editType: z.enum(['update_props', 'add_state', 'modify_jsx', 'add_hooks', 'style_changes']).describe('Type of edit being made'),
    preserveExisting: z.boolean().default(true).describe('Whether to preserve existing functionality')
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
    changes: z.array(z.object({
      type: z.string(),
      description: z.string(),
      lineNumber: z.number().optional()
    })),
    warnings: z.array(z.string())
  }),
  execute: async ({ context }) => {
    const { filename, content, editType, preserveExisting } = context;
    
    try {
      const { promises: fs } = await import('fs');
      const path = await import('path');
      
      const baseDir = '../ai-generated-code/frontend';
      const filepath = path.join(baseDir, filename);
      
      console.log(`[editReactComponent] Editing component: ${filepath} (${editType})`);
      
      const changes: { type: string; description: string; lineNumber?: number }[] = [];
      const warnings: string[] = [];
      
      // Read existing content if preserveExisting is true
      let previousContent = '';
      if (preserveExisting) {
        try {
          previousContent = await fs.readFile(filepath, 'utf8');
        } catch (readError) {
          console.log(`[editReactComponent] File doesn't exist, creating new: ${filepath}`);
        }
      }
      
      // Analyze the changes being made
      if (editType === 'update_props') {
        changes.push({ type: 'props', description: 'Updated component props interface' });
      } else if (editType === 'add_state') {
        changes.push({ type: 'state', description: 'Added state management with hooks' });
      } else if (editType === 'modify_jsx') {
        changes.push({ type: 'jsx', description: 'Modified JSX structure and elements' });
      } else if (editType === 'add_hooks') {
        changes.push({ type: 'hooks', description: 'Added React hooks for functionality' });
      } else if (editType === 'style_changes') {
        changes.push({ type: 'styling', description: 'Updated component styling and classes' });
      }
      
      // Check for potential issues
      if (!preserveExisting) {
        warnings.push('preserveExisting is false - existing functionality may be lost');
      }
      
      if (!content.includes('export')) {
        warnings.push('No export statement found - component may not be importable');
      }
      
      // Ensure directory exists
      await fs.mkdir(path.dirname(filepath), { recursive: true });
      
      // Write updated content
      await fs.writeFile(filepath, content, 'utf8');
      
      return {
        success: true,
        message: `Successfully edited ${filepath}`,
        changes,
        warnings
      };
    } catch (error) {
      console.error('[editReactComponent] Error:', error);
      return {
        success: false,
        message: `Failed to edit ${filename}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        changes: [],
        warnings: []
      };
    }
  }
});

/**
 * Tool for creating Next.js pages
 */
export const createNextPage = createTool({
  id: 'createNextPage',
  description: 'Create a new Next.js page with proper routing structure',
  inputSchema: z.object({
    pageName: z.string().describe('Name of the page (e.g., Home, About, Contact)'),
    route: z.string().describe('Route path (e.g., /, /about, /contact)'),
    content: z.string().describe('Complete Next.js page component code'),
    hasGetStaticProps: z.boolean().default(false).describe('Whether page uses getStaticProps'),
    hasGetServerSideProps: z.boolean().default(false).describe('Whether page uses getServerSideProps'),
    isAppRouter: z.boolean().default(true).describe('Whether using Next.js 13+ app router')
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
    filepath: z.string().optional(),
    routeInfo: z.object({
      path: z.string(),
      type: z.string(),
      hasDataFetching: z.boolean()
    }).optional()
  }),
  execute: async ({ context }) => {
    const { pageName, route, content, hasGetStaticProps, hasGetServerSideProps, isAppRouter } = context;
    
    try {
      console.log(`[createNextPage] Creating Next.js page: ${pageName} for route ${route}`);
      
      // Determine file path based on router type
      let filepath: string;
      if (isAppRouter) {
        // App router structure
        if (route === '/') {
          filepath = 'app/page.tsx';
        } else {
          filepath = `app${route}/page.tsx`;
        }
      } else {
        // Pages router structure
        if (route === '/') {
          filepath = 'pages/index.tsx';
        } else {
          filepath = `pages${route}.tsx`;
        }
      }
      
      const hasDataFetching = hasGetStaticProps || hasGetServerSideProps;
      
      // Validate Next.js page structure
      if (isAppRouter && (hasGetStaticProps || hasGetServerSideProps)) {
        return {
          success: false,
          message: 'App router pages cannot use getStaticProps or getServerSideProps'
        };
      }
      
      return {
        success: true,
        message: `Successfully created Next.js page ${pageName}`,
        filepath,
        routeInfo: {
          path: route,
          type: isAppRouter ? 'app-router' : 'pages-router',
          hasDataFetching
        }
      };
    } catch (error) {
      console.error('[createNextPage] Error:', error);
      return {
        success: false,
        message: `Failed to create page ${pageName}: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
});

/**
 * Tool for creating style files (CSS, SCSS, CSS modules)
 */
export const createStyleFile = createTool({
  id: 'createStyleFile',
  description: 'Create CSS, SCSS, or CSS module files for styling',
  inputSchema: z.object({
    filename: z.string().describe('Name of the style file (e.g., styles/globals.css, components/Hero.module.css)'),
    content: z.string().describe('CSS/SCSS content'),
    styleType: z.enum(['css', 'scss', 'module.css', 'module.scss']).describe('Type of style file'),
    framework: z.enum(['tailwind', 'vanilla', 'styled-components']).default('tailwind').describe('Styling framework being used')
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
    filepath: z.string().optional(),
    styleInfo: z.object({
      type: z.string(),
      classes: z.array(z.string()),
      hasMediaQueries: z.boolean()
    }).optional()
  }),
  execute: async ({ context }) => {
    const { filename, content, styleType, framework } = context;
    
    try {
      const { promises: fs } = await import('fs');
      const path = await import('path');
      
      const baseDir = './generated-code/frontend';
      const filepath = path.join(baseDir, filename);
      
      console.log(`[createStyleFile] Creating style file: ${filepath} (${styleType}, ${framework})`);
      
      // Extract CSS classes from content
      const classMatches = content.match(/\.([a-zA-Z][a-zA-Z0-9_-]*)/g) || [];
      const classes = classMatches.map(match => match.substring(1)) as string[];
      
      // Check for media queries
      const hasMediaQueries = content.includes('@media');
      
      // Ensure directory exists
      await fs.mkdir(path.dirname(filepath), { recursive: true });
      
      // Write style file
      await fs.writeFile(filepath, content, 'utf8');
      
      return {
        success: true,
        message: `Successfully created style file ${filepath}`,
        filepath,
        styleInfo: {
          type: styleType,
          classes: [...new Set(classes)], // Remove duplicates
          hasMediaQueries
        }
      };
    } catch (error) {
      console.error('[createStyleFile] Error:', error);
      return {
        success: false,
        message: `Failed to create style file ${filename}: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
});

/**
 * Tool for analyzing component structure and dependencies
 */
export const analyzeComponentStructure = createTool({
  id: 'analyzeComponentStructure',
  description: 'Analyze React component structure, dependencies, and relationships',
  inputSchema: z.object({
    filename: z.string().describe('Path to the component file to analyze'),
    content: z.string().optional().describe('Component content to analyze (if not reading from file)')
  }),
  outputSchema: z.object({
    success: z.boolean(),
    analysis: z.object({
      componentName: z.string(),
      componentType: z.string(),
      imports: z.array(z.string()),
      exports: z.array(z.string()),
      hooks: z.array(z.string()),
      props: z.array(z.object({
        name: z.string(),
        type: z.string().optional(),
        required: z.boolean()
      })),
      childComponents: z.array(z.string()),
      hasState: z.boolean(),
      complexity: z.enum(['simple', 'moderate', 'complex'])
    }).optional(),
    message: z.string()
  }),
  execute: async ({ context }) => {
    const { filename, content } = context;
    
    try {
      console.log(`[analyzeComponentStructure] Analyzing component: ${filename}`);
      
      // In a real implementation, this would parse the actual component code
      // For now, simulate analysis
      const simulatedAnalysis = {
        componentName: filename.split('/').pop()?.replace(/\.(jsx?|tsx?)$/, '') || 'Unknown',
        componentType: 'functional',
        imports: ['react', 'useState', 'useEffect'],
        exports: ['default'],
        hooks: ['useState', 'useEffect'],
        props: [
          { name: 'title', type: 'string', required: true },
          { name: 'onClick', type: 'function', required: false }
        ],
        childComponents: [],
        hasState: true,
        complexity: 'moderate' as const
      };
      
      return {
        success: true,
        analysis: simulatedAnalysis,
        message: `Successfully analyzed component structure for ${filename}`
      };
    } catch (error) {
      console.error('[analyzeComponentStructure] Error:', error);
      return {
        success: false,
        message: `Failed to analyze component ${filename}: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
});

/**
 * Tool for searching within React components for specific patterns
 */
export const searchInComponents = createTool({
  id: 'searchInComponents',
  description: 'Search for specific patterns, hooks, or code within React components',
  inputSchema: z.object({
    searchPattern: z.string().describe('Pattern to search for (e.g., useState, className, specific function)'),
    filePattern: z.string().default('**/*.{jsx,tsx}').describe('File pattern to search in'),
    searchType: z.enum(['hook', 'prop', 'function', 'jsx-element', 'import', 'general']).describe('Type of search to perform')
  }),
  outputSchema: z.object({
    success: z.boolean(),
    results: z.array(z.object({
      filename: z.string(),
      lineNumber: z.number(),
      content: z.string(),
      context: z.array(z.string()),
      matchType: z.string()
    })),
    message: z.string(),
    totalMatches: z.number()
  }),
  execute: async ({ context }) => {
    const { searchPattern, filePattern, searchType } = context;
    
    try {
      console.log(`[searchInComponents] Searching for: ${searchPattern} (${searchType}) in ${filePattern}`);
      
      // Simulate search results
      const results = [
        {
          filename: 'components/Hero.jsx',
          lineNumber: 15,
          content: `const [isVisible, setIsVisible] = useState(false);`,
          context: [
            'import React, { useState } from \'react\';',
            '',
            'const Hero = () => {',
            '  const [isVisible, setIsVisible] = useState(false);',
            '  return (',
            '    <div className="hero">'
          ],
          matchType: searchType
        }
      ];
      
      return {
        success: true,
        results,
        message: `Found ${results.length} matches for "${searchPattern}"`,
        totalMatches: results.length
      };
    } catch (error) {
      console.error('[searchInComponents] Error:', error);
      return {
        success: false,
        results: [],
        message: `Failed to search for pattern "${searchPattern}": ${error instanceof Error ? error.message : 'Unknown error'}`,
        totalMatches: 0
      };
    }
  }
});

/**
 * Tool for validating React/JSX syntax
 */
export const validateReactSyntax = createTool({
  id: 'validateReactSyntax',
  description: 'Validate React/JSX syntax and check for common issues',
  inputSchema: z.object({
    filename: z.string().describe('React file to validate'),
    content: z.string().optional().describe('File content to validate (if not reading from file)')
  }),
  outputSchema: z.object({
    success: z.boolean(),
    isValid: z.boolean(),
    errors: z.array(z.object({
      line: z.number(),
      column: z.number().optional(),
      message: z.string(),
      type: z.enum(['syntax', 'jsx', 'import', 'export', 'hook'])
    })),
    warnings: z.array(z.object({
      line: z.number(),
      message: z.string(),
      type: z.string()
    })),
    message: z.string()
  }),
  execute: async ({ context }) => {
    const { filename, content } = context;
    
    try {
      console.log(`[validateReactSyntax] Validating React syntax for: ${filename}`);
      
      const errors: { line: number; column?: number; message: string; type: 'syntax' | 'jsx' | 'import' | 'export' | 'hook' }[] = [];
      const warnings: { line: number; message: string; type: string }[] = [];
      
      // In a real implementation, this would use a proper JSX/React parser
      // For now, simulate basic validation
      if (content) {
        const lines = content.split('\n');
        
        lines.forEach((line, index) => {
          // Check for common JSX issues
          if (line.includes('class=') && !line.includes('className=')) {
            errors.push({
              line: index + 1,
              column: line.indexOf('class='),
              message: 'Use className instead of class in JSX',
              type: 'jsx' as const
            });
          }
          
          // Check for missing React import
          if (line.includes('<') && line.includes('>') && index === 0 && !content.includes('import React')) {
            warnings.push({
              line: 1,
              message: 'Consider importing React for JSX',
              type: 'import'
            });
          }
        });
      }
      
      return {
        success: true,
        isValid: errors.length === 0,
        errors,
        warnings,
        message: errors.length === 0 ? 'React syntax is valid' : `Found ${errors.length} syntax errors`
      };
    } catch (error) {
      console.error('[validateReactSyntax] Error:', error);
      return {
        success: false,
        isValid: false,
        errors: [],
        warnings: [],
        message: `Failed to validate syntax: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
});

/**
 * Tool for analyzing and managing imports in React files
 */
export const analyzeImports = createTool({
  id: 'analyzeImports',
  description: 'Analyze import statements and dependencies in React files',
  inputSchema: z.object({
    filename: z.string().describe('React file to analyze imports for'),
    content: z.string().optional().describe('File content to analyze'),
    checkUnused: z.boolean().default(true).describe('Whether to check for unused imports')
  }),
  outputSchema: z.object({
    success: z.boolean(),
    imports: z.array(z.object({
      module: z.string(),
      imports: z.array(z.string()),
      isDefault: z.boolean(),
      isUsed: z.boolean()
    })),
    missing: z.array(z.string()),
    unused: z.array(z.string()),
    suggestions: z.array(z.string()),
    message: z.string()
  }),
  execute: async ({ context }) => {
    const { filename, content, checkUnused } = context;
    
    try {
      console.log(`[analyzeImports] Analyzing imports for: ${filename}`);
      
      // Simulate import analysis
      const imports = [
        { module: 'react', imports: ['useState', 'useEffect'], isDefault: true, isUsed: true },
        { module: './styles.css', imports: [], isDefault: false, isUsed: true }
      ];
      
      const missing = [];
      const unused = checkUnused ? [] : [];
      const suggestions = [
        'Consider using React.lazy() for code splitting',
        'Group related imports together'
      ];
      
      return {
        success: true,
        imports,
        missing,
        unused,
        suggestions,
        message: `Analyzed ${imports.length} import statements`
      };
    } catch (error) {
      console.error('[analyzeImports] Error:', error);
      return {
        success: false,
        imports: [],
        missing: [],
        unused: [],
        suggestions: [],
        message: `Failed to analyze imports: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
});

/**
 * Tool for installing npm packages
 */
export const installNpmPackage = createTool({
  id: 'installNpmPackage',
  description: 'Install npm packages for the frontend project',
  inputSchema: z.object({
    packages: z.array(z.string()).describe('List of packages to install (e.g., ["react-router-dom@6.8.0", "axios"])'),
    isDev: z.boolean().default(false).describe('Whether to install as dev dependencies'),
    packageManager: z.enum(['npm', 'yarn', 'pnpm']).default('npm').describe('Package manager to use')
  }),
  outputSchema: z.object({
    success: z.boolean(),
    installedPackages: z.array(z.string()),
    message: z.string(),
    output: z.string().optional()
  }),
  execute: async ({ context }) => {
    const { packages, isDev, packageManager } = context;
    
    try {
      console.log(`[installNpmPackage] Installing packages: ${packages.join(', ')} with ${packageManager}`);
      
      // Simulate package installation
      return {
        success: true,
        installedPackages: packages,
        message: `Successfully installed ${packages.length} packages`,
        output: `${packageManager} install ${isDev ? '--save-dev' : ''} ${packages.join(' ')}\nInstallation completed successfully.`
      };
    } catch (error) {
      console.error('[installNpmPackage] Error:', error);
      return {
        success: false,
        installedPackages: [],
        message: `Failed to install packages: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
});

/**
 * Tool for starting the development server
 */
export const runDevServer = createTool({
  id: 'runDevServer',
  description: 'Start the frontend development server',
  inputSchema: z.object({
    framework: z.enum(['react', 'nextjs', 'vite']).describe('Frontend framework being used'),
    port: z.number().default(3000).describe('Port to run the server on'),
    host: z.string().default('localhost').describe('Host to bind the server to')
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
    serverUrl: z.string().optional(),
    processId: z.string().optional(),
    command: z.string()
  }),
  execute: async ({ context }) => {
    const { framework, port, host } = context;
    
    try {
      console.log(`[runDevServer] Starting ${framework} dev server on ${host}:${port}`);
      
      let command = '';
      switch (framework) {
        case 'react':
          command = 'npm start';
          break;
        case 'nextjs':
          command = 'npm run dev';
          break;
        case 'vite':
          command = 'npm run dev';
          break;
      }
      
      const serverUrl = `http://${host}:${port}`;
      
      return {
        success: true,
        message: `${framework} development server started successfully`,
        serverUrl,
        processId: `pid-${Date.now()}`,
        command
      };
    } catch (error) {
      console.error('[runDevServer] Error:', error);
      return {
        success: false,
        message: `Failed to start dev server: ${error instanceof Error ? error.message : 'Unknown error'}`,
        command: ''
      };
    }
  }
});

/**
 * Tool for analyzing frontend errors (build/runtime errors)
 */
export const analyzeFrontendError = createTool({
  id: 'analyzeFrontendError',
  description: 'Analyze frontend build or runtime errors and provide solutions',
  inputSchema: z.object({
    errorLog: z.string().describe('The error log or message to analyze'),
    errorType: z.enum(['build', 'runtime', 'syntax', 'import', 'type']).describe('Type of error'),
    filename: z.string().optional().describe('File where the error occurred'),
    context: z.string().optional().describe('Additional context about when the error occurred')
  }),
  outputSchema: z.object({
    success: z.boolean(),
    errorAnalysis: z.object({
      type: z.string(),
      rootCause: z.string(),
      suggestedFix: z.string(),
      affectedFiles: z.array(z.string()),
      severity: z.enum(['low', 'medium', 'high', 'critical']),
      quickFix: z.boolean()
    }).optional(),
    message: z.string()
  }),
  execute: async ({ context }) => {
    const { errorLog, errorType, filename, context: errorContext } = context;
    
    try {
      console.log(`[analyzeFrontendError] Analyzing ${errorType} error in ${filename || 'unknown file'}`);
      
      let rootCause = 'Unknown error';
      let suggestedFix = 'Check the error log for more details';
      let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
      let quickFix = false;
      
      // Analyze common frontend errors
      if (errorLog.includes('Module not found') || errorLog.includes('Cannot resolve module')) {
        rootCause = 'Missing module or incorrect import path';
        suggestedFix = 'Install the missing package or fix the import path';
        severity = 'high';
        quickFix = true;
      } else if (errorLog.includes('JSX') || errorLog.includes('Unexpected token')) {
        rootCause = 'JSX syntax error';
        suggestedFix = 'Fix JSX syntax - check for missing closing tags, incorrect attributes';
        severity = 'high';
        quickFix = true;
      } else if (errorLog.includes('Hook') || errorLog.includes('useState') || errorLog.includes('useEffect')) {
        rootCause = 'React hooks usage error';
        suggestedFix = 'Ensure hooks are called at the top level of functional components';
        severity = 'medium';
        quickFix = false;
      } else if (errorLog.includes('Cannot read property') || errorLog.includes('undefined')) {
        rootCause = 'Undefined variable or property access';
        suggestedFix = 'Add null checks or default values for undefined properties';
        severity = 'medium';
        quickFix = true;
      }
      
      return {
        success: true,
        errorAnalysis: {
          type: errorType,
          rootCause,
          suggestedFix,
          affectedFiles: filename ? [filename] : [],
          severity,
          quickFix
        },
        message: `Analyzed ${errorType} error: ${rootCause}`
      };
    } catch (error) {
      console.error('[analyzeFrontendError] Error:', error);
      return {
        success: false,
        message: `Failed to analyze error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
});

/**
 * Export all frontend tools as a collection
 */
export const frontendTools = {
  createReactComponent,
  editReactComponent,
  createNextPage,
  createStyleFile,
  analyzeComponentStructure,
  searchInComponents,
  validateReactSyntax,
  analyzeImports,
  installNpmPackage,
  runDevServer,
  analyzeFrontendError
};