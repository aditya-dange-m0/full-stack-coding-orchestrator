/**
 * Shared Blackboard Memory Instance
 * 
 * This module provides a single shared blackboard memory instance that can be used
 * by all agents to ensure data consistency across the collaborative workflow.
 */

import { BlackboardMemoryV2 } from './blackboard-memory-v2';
import { createBlackboardTools } from './blackboard-tools-v2';
import { LibSQLStore } from '@mastra/libsql';

// Create a single shared blackboard memory instance with LibSQL storage
export const sharedBlackboardMemory = new BlackboardMemoryV2({
    storage: new LibSQLStore({
        url: ":memory:", // Use in-memory storage to avoid file conflicts
    }),
    options: {
        workingMemory: {
            enabled: true,
            scope: 'resource', // Share working memory across threads for same resource
        },
        lastMessages: 15,
    }
});

// Create shared blackboard tools
export const sharedBlackboardTools = createBlackboardTools(sharedBlackboardMemory);

// Export a function to get the shared memory instance
export function getSharedBlackboardMemory() {
    return sharedBlackboardMemory;
}

// Export a function to get the shared tools
export function getSharedBlackboardTools() {
    return sharedBlackboardTools;
}
