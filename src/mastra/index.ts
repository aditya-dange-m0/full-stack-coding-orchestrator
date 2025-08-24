
import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';
import { LibSQLStore } from '@mastra/libsql';
import { weatherWorkflow } from './workflows/weather-workflow';
import { weatherAgent } from './agents/weather-agent';
import { plannerAgent, uiuxAgent, backendCodeGenerationAgent, frontendCodeGenerationAgent } from './agents';
import { orchestratorAgent } from './orchestrators/main-orchestrator-v1';

export const mastra = new Mastra({
  workflows: { weatherWorkflow },
  agents: {
    weatherAgent,
    plannerAgent,
    uiuxAgent,
    backendCodeGenerationAgent,
    frontendCodeGenerationAgent,
    orchestratorAgent
  },
  storage: new LibSQLStore({
    // stores telemetry, evals, ... into memory storage, if it needs to persist, change to file:../mastra.db
    url: ":memory:",
  }),
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
});
