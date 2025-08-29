/**
 * Complex JSON Schema Blackboard for Multi-Agent Collaboration
 * 
 * This blackboard supports data from all types of agents:
 * - Planner: Project plans, requirements, architecture
 * - Backend: Code, APIs, database schemas, deployment configs
 * - Frontend: Components, pages, state management, routing
 * - UI/UX: Designs, wireframes, user flows, style guides
 * - Testing: Test cases, coverage reports, bug reports
 * - Debugging: Error logs, performance metrics, diagnostics
 */

import { z } from 'zod';

// ============================================================================
// PLANNER SCHEMAS
// ============================================================================

export const PlannerDataSchema = z.object({
  project: z.object({
    name: z.string(),
    description: z.string(),
    requirements: z.array(z.string()),
    scope: z.object({
      included: z.array(z.string()),
      excluded: z.array(z.string())
    })
  }),
  architecture: z.object({
    type: z.enum(['monolith', 'microservices', 'serverless', 'jamstack']),
    patterns: z.array(z.string()),
    principles: z.array(z.string()),
    constraints: z.array(z.string())
  }),
  features: z.array(z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    priority: z.enum(['critical', 'high', 'medium', 'low']),
    complexity: z.enum(['simple', 'moderate', 'complex']),
    dependencies: z.array(z.string()),
    acceptance_criteria: z.array(z.string())
  })),
  techStack: z.object({
    frontend: z.object({
      framework: z.string(),
      libraries: z.array(z.string()),
      tooling: z.array(z.string())
    }),
    backend: z.object({
      framework: z.string(),
      database: z.string(),
      caching: z.string().optional(),
      queue: z.string().optional()
    }),
    deployment: z.object({
      platform: z.string(),
      ci_cd: z.string(),
      monitoring: z.string()
    })
  }),
  timeline: z.object({
    phases: z.array(z.object({
      name: z.string(),
      duration: z.string(),
      deliverables: z.array(z.string())
    })),
    milestones: z.array(z.object({
      name: z.string(),
      date: z.string(),
      criteria: z.array(z.string())
    }))
  })
});

// ============================================================================
// BACKEND SCHEMAS
// ============================================================================

export const BackendDataSchema = z.object({
  api: z.object({
    openapi_spec: z.record(z.any()).optional(),
    endpoints: z.array(z.object({
      method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
      path: z.string(),
      summary: z.string(),
      parameters: z.array(z.object({
        name: z.string(),
        type: z.string(),
        required: z.boolean(),
        description: z.string()
      })),
      request_body: z.record(z.any()).optional(),
      responses: z.record(z.object({
        description: z.string(),
        schema: z.record(z.any())
      })),
      auth_required: z.boolean(),
      rate_limit: z.string().optional()
    }))
  }),
  database: z.object({
    type: z.enum(['postgresql', 'mysql', 'mongodb', 'sqlite', 'redis']),
    models: z.array(z.object({
      name: z.string(),
      table_name: z.string(),
      fields: z.array(z.object({
        name: z.string(),
        type: z.string(),
        constraints: z.array(z.string()),
        relationships: z.array(z.object({
          type: z.enum(['one_to_one', 'one_to_many', 'many_to_many']),
          target: z.string(),
          foreign_key: z.string()
        }))
      })),
      indexes: z.array(z.object({
        fields: z.array(z.string()),
        type: z.enum(['btree', 'hash', 'gin', 'gist']),
        unique: z.boolean()
      }))
    })),
    migrations: z.array(z.object({
      version: z.string(),
      description: z.string(),
      up_script: z.string(),
      down_script: z.string()
    }))
  }),
  code: z.object({
    files: z.array(z.object({
      path: z.string(),
      content: z.string(),
      language: z.string(),
      purpose: z.string(),
      dependencies: z.array(z.string())
    })),
    structure: z.object({
      directories: z.array(z.string()),
      entry_point: z.string(),
      config_files: z.array(z.string())
    })
  }),
  deployment: z.object({
    containerization: z.object({
      dockerfile: z.string(),
      docker_compose: z.string().optional(),
      images: z.array(z.string())
    }),
    environment: z.object({
      variables: z.record(z.string()),
      secrets: z.array(z.string()),
      config_files: z.array(z.string())
    }),
    scaling: z.object({
      horizontal: z.boolean(),
      vertical: z.boolean(),
      auto_scaling: z.object({
        min_instances: z.number(),
        max_instances: z.number(),
        triggers: z.array(z.string())
      })
    })
  })
});

// ============================================================================
// FRONTEND SCHEMAS
// ============================================================================

export const FrontendDataSchema = z.object({
  structure: z.object({
    pages: z.array(z.object({
      name: z.string(),
      path: z.string(),
      components: z.array(z.string()),
      layout: z.string(),
      auth_required: z.boolean(),
      seo: z.object({
        title: z.string(),
        description: z.string(),
        keywords: z.array(z.string())
      })
    })),
    components: z.array(z.object({
      name: z.string(),
      type: z.enum(['functional', 'class', 'hook']),
      props: z.array(z.object({
        name: z.string(),
        type: z.string(),
        required: z.boolean(),
        default: z.any()
      })),
      state: z.array(z.object({
        name: z.string(),
        type: z.string(),
        initial_value: z.any()
      })),
      dependencies: z.array(z.string())
    })),
    routing: z.object({
      type: z.enum(['client_side', 'server_side', 'hybrid']),
      routes: z.array(z.object({
        path: z.string(),
        component: z.string(),
        guards: z.array(z.string()),
        params: z.array(z.string())
      }))
    })
  }),
  state_management: z.object({
    pattern: z.enum(['redux', 'zustand', 'context', 'mobx', 'recoil']),
    stores: z.array(z.object({
      name: z.string(),
      state_shape: z.record(z.any()),
      actions: z.array(z.object({
        name: z.string(),
        parameters: z.array(z.string()),
        async: z.boolean()
      })),
      selectors: z.array(z.string())
    }))
  }),
  styling: z.object({
    approach: z.enum(['css_modules', 'styled_components', 'tailwind', 'scss', 'emotion']),
    theme: z.object({
      colors: z.record(z.string()),
      typography: z.record(z.any()),
      spacing: z.record(z.string()),
      breakpoints: z.record(z.string())
    }),
    components: z.array(z.object({
      name: z.string(),
      variants: z.array(z.string()),
      responsive: z.boolean()
    }))
  }),
  code: z.object({
    files: z.array(z.object({
      path: z.string(),
      content: z.string(),
      language: z.string(),
      purpose: z.string()
    })),
    assets: z.array(z.object({
      path: z.string(),
      type: z.enum(['image', 'font', 'icon', 'video', 'audio']),
      optimized: z.boolean()
    }))
  })
});

// ============================================================================
// UI/UX SCHEMAS
// ============================================================================

export const UIUXDataSchema = z.object({
  design_system: z.object({
    brand: z.object({
      name: z.string(),
      logo: z.string().optional(),
      colors: z.object({
        primary: z.string(),
        secondary: z.string(),
        accent: z.string(),
        neutral: z.record(z.string())
      }),
      typography: z.object({
        heading: z.object({
          font_family: z.string(),
          weights: z.array(z.number()),
          sizes: z.record(z.string())
        }),
        body: z.object({
          font_family: z.string(),
          weights: z.array(z.number()),
          line_height: z.number()
        })
      })
    }),
    components: z.array(z.object({
      name: z.string(),
      category: z.enum(['input', 'display', 'feedback', 'navigation', 'layout']),
      variants: z.array(z.object({
        name: z.string(),
        properties: z.record(z.any())
      })),
      states: z.array(z.enum(['default', 'hover', 'active', 'disabled', 'loading'])),
      accessibility: z.object({
        aria_labels: z.array(z.string()),
        keyboard_support: z.boolean(),
        screen_reader: z.boolean()
      })
    })),
    patterns: z.array(z.object({
      name: z.string(),
      description: z.string(),
      use_cases: z.array(z.string()),
      implementation: z.string()
    }))
  }),
  user_flows: z.array(z.object({
    name: z.string(),
    description: z.string(),
    steps: z.array(z.object({
      step_number: z.number(),
      page: z.string(),
      action: z.string(),
      expected_outcome: z.string(),
      error_handling: z.string().optional()
    })),
    entry_points: z.array(z.string()),
    exit_points: z.array(z.string()),
    success_metrics: z.array(z.string())
  })),
  wireframes: z.array(z.object({
    page: z.string(),
    fidelity: z.enum(['low', 'medium', 'high']),
    annotations: z.array(z.object({
      element: z.string(),
      note: z.string(),
      type: z.enum(['functionality', 'content', 'interaction'])
    })),
    responsive_breakpoints: z.array(z.string())
  })),
  prototypes: z.array(z.object({
    name: z.string(),
    tool: z.string(),
    link: z.string(),
    interactions: z.array(z.object({
      trigger: z.string(),
      action: z.string(),
      transition: z.string()
    })),
    user_testing: z.object({
      participants: z.number(),
      feedback: z.array(z.string()),
      metrics: z.record(z.number())
    }).optional()
  }))
});

// ============================================================================
// TESTING SCHEMAS
// ============================================================================

export const TestingDataSchema = z.object({
  test_strategy: z.object({
    levels: z.array(z.enum(['unit', 'integration', 'e2e', 'performance', 'security', 'accessibility'])),
    coverage_target: z.number(),
    tools: z.record(z.string()),
    ci_integration: z.boolean()
  }),
  test_cases: z.array(z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    type: z.enum(['unit', 'integration', 'e2e', 'performance', 'security']),
    priority: z.enum(['critical', 'high', 'medium', 'low']),
    preconditions: z.array(z.string()),
    steps: z.array(z.object({
      step_number: z.number(),
      action: z.string(),
      expected_result: z.string()
    })),
    test_data: z.record(z.any()),
    automated: z.boolean(),
    file_path: z.string().optional()
  })),
  coverage_reports: z.array(z.object({
    timestamp: z.string(),
    overall_coverage: z.number(),
    line_coverage: z.number(),
    branch_coverage: z.number(),
    function_coverage: z.number(),
    files: z.array(z.object({
      path: z.string(),
      coverage: z.number(),
      uncovered_lines: z.array(z.number())
    }))
  })),
  bug_reports: z.array(z.object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    severity: z.enum(['critical', 'high', 'medium', 'low']),
    priority: z.enum(['p1', 'p2', 'p3', 'p4']),
    status: z.enum(['open', 'in_progress', 'resolved', 'closed']),
    steps_to_reproduce: z.array(z.string()),
    expected_behavior: z.string(),
    actual_behavior: z.string(),
    environment: z.object({
      os: z.string(),
      browser: z.string(),
      version: z.string()
    }),
    attachments: z.array(z.string())
  })),
  performance_metrics: z.object({
    load_times: z.record(z.number()),
    memory_usage: z.record(z.number()),
    cpu_usage: z.record(z.number()),
    network_requests: z.number(),
    bundle_size: z.number(),
    lighthouse_scores: z.object({
      performance: z.number(),
      accessibility: z.number(),
      best_practices: z.number(),
      seo: z.number()
    })
  })
});

// ============================================================================
// DEBUGGING SCHEMAS
// ============================================================================

export const DebuggingDataSchema = z.object({
  error_logs: z.array(z.object({
    timestamp: z.string(),
    level: z.enum(['error', 'warn', 'info', 'debug']),
    message: z.string(),
    stack_trace: z.string().optional(),
    context: z.record(z.any()),
    source: z.object({
      file: z.string(),
      line: z.number(),
      function: z.string()
    }),
    user_impact: z.enum(['critical', 'high', 'medium', 'low'])
  })),
  performance_profiling: z.object({
    cpu_profiles: z.array(z.object({
      timestamp: z.string(),
      duration: z.number(),
      samples: z.array(z.object({
        function_name: z.string(),
        execution_time: z.number(),
        call_count: z.number()
      }))
    })),
    memory_profiles: z.array(z.object({
      timestamp: z.string(),
      heap_size: z.number(),
      used_heap: z.number(),
      memory_leaks: z.array(z.object({
        object_type: z.string(),
        count: z.number(),
        size: z.number()
      }))
    }))
  }),
  diagnostics: z.object({
    health_checks: z.array(z.object({
      name: z.string(),
      status: z.enum(['healthy', 'degraded', 'unhealthy']),
      response_time: z.number(),
      details: z.record(z.any())
    })),
    dependencies: z.array(z.object({
      name: z.string(),
      version: z.string(),
      status: z.enum(['available', 'unavailable', 'degraded']),
      response_time: z.number()
    })),
    resource_usage: z.object({
      cpu_percent: z.number(),
      memory_percent: z.number(),
      disk_usage: z.number(),
      network_io: z.object({
        bytes_sent: z.number(),
        bytes_received: z.number()
      })
    })
  }),
  debugging_sessions: z.array(z.object({
    id: z.string(),
    timestamp: z.string(),
    issue_description: z.string(),
    breakpoints: z.array(z.object({
      file: z.string(),
      line: z.number(),
      condition: z.string().optional()
    })),
    variable_watches: z.array(z.object({
      name: z.string(),
      value: z.any(),
      type: z.string()
    })),
    call_stack: z.array(z.object({
      function_name: z.string(),
      file: z.string(),
      line: z.number()
    })),
    resolution: z.object({
      fixed: z.boolean(),
      solution: z.string(),
      time_spent: z.number()
    }).optional()
  }))
});

// ============================================================================
// UNIFIED BLACKBOARD DATA SCHEMA
// ============================================================================

export const ComplexBlackboardDataSchema = z.object({
  id: z.string(),
  type: z.enum(['planner', 'backend', 'frontend', 'uiux', 'testing', 'debugging']),
  subtype: z.string().describe('Specific data type within the main type'),
  payload: z.union([
    PlannerDataSchema,
    BackendDataSchema,
    FrontendDataSchema,
    UIUXDataSchema,
    TestingDataSchema,
    DebuggingDataSchema,
    z.record(z.any()) // Fallback for any other data
  ]),
  metadata: z.object({
    createdBy: z.string(),
    createdAt: z.string(),
    updatedBy: z.string().optional(),
    updatedAt: z.string().optional(),
    version: z.number().default(1),
    tags: z.array(z.string()).default([]),
    priority: z.enum(['critical', 'high', 'medium', 'low']).default('medium'),
    status: z.enum(['draft', 'review', 'approved', 'deprecated']).default('draft'),
    dependencies: z.array(z.string()).default([]),
    affects: z.array(z.string()).default([])
  }),
  access: z.object({
    readable_by: z.array(z.string()).default(['all']),
    writable_by: z.array(z.string()).default([]),
    notify_on_change: z.array(z.string()).default([])
  })
});

export type ComplexBlackboardData = z.infer<typeof ComplexBlackboardDataSchema>;
export type PlannerData = z.infer<typeof PlannerDataSchema>;
export type BackendData = z.infer<typeof BackendDataSchema>;
export type FrontendData = z.infer<typeof FrontendDataSchema>;
export type UIUXData = z.infer<typeof UIUXDataSchema>;
export type TestingData = z.infer<typeof TestingDataSchema>;
export type DebuggingData = z.infer<typeof DebuggingDataSchema>;
