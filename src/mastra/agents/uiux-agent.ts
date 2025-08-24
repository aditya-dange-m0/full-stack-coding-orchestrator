import { Agent } from '@mastra/core/agent';
import { z } from 'zod';
import { getUIUXModel } from '../utils/model-router';
import { getUIUXSystemPrompt, getUIUXUserPrompt } from '../prompts/uiux.prompts';

// Simplified Zod schemas for UI/UX - following the reference implementation
const ThemeSchema = z.object({
    primary_color: z.string().describe('Primary brand color'),
    secondary_color: z.string().describe('Secondary accent color'),
    background_color: z.string().describe('Main background color'),
    text_color: z.string().describe('Primary text color'),
    accent_color: z.string().describe('Accent color for highlights')
});

const TypographySchema = z.object({
    font_family: z.string().describe('Primary font family'),
    heading_style: z.string().describe('Heading style description'),
    body_style: z.string().describe('Body text style description')
});

export const UIUXOutputSchema = z.object({
    design_approach: z.string().describe('Overall design approach and philosophy'),
    theme: ThemeSchema.describe('Color theme and visual identity'),
    typography: TypographySchema.describe('Typography guidelines'),
    layout_guidelines: z.array(z.string()).describe('Layout and spacing guidelines'),
    components: z.array(z.string()).describe('Essential UI components needed'),
    user_experience: z.array(z.string()).describe('User experience guidelines'),
    accessibility: z.array(z.string()).describe('Accessibility requirements')
});

export type UIUXOutput = z.infer<typeof UIUXOutputSchema>;

/**
 * Input interface for the UI/UX Agent
 */
export interface UIUXInput {
    projectName: string;
    description: string;
    features: string[];
    modelIdentifier?: string;
}

/**
 * UI/UX Agent - Creates comprehensive design specifications for web applications
 */
export const uiuxAgent = new Agent({
    name: 'UIUX Agent',
    description: 'UI/UX design specialist that creates comprehensive design specifications and component architectures for modern web applications',
    instructions: getUIUXSystemPrompt(),
    model: ({ runtimeContext }) => {
        const modelId = (runtimeContext?.get('modelIdentifier') as string) || 'openai:gpt-4o';
        const { model } = getUIUXModel(modelId);
        return model;
    },
    defaultGenerateOptions: ({ runtimeContext }) => {
        const modelId = (runtimeContext?.get('modelIdentifier') as string) || 'openai:gpt-4o';
        const { config } = getUIUXModel(modelId);

        return {
            temperature: config.temperature,
            maxTokens: config.maxTokens,
            maxRetries: 3,
            maxSteps: 15, // UI/UX design needs moderate steps
            experimental_output: UIUXOutputSchema,
            onStepFinish: ({ text, finishReason, usage }) => {
                console.log('UI/UX Agent Step:', {
                    textLength: text?.length || 0,
                    finishReason,
                    tokensUsed: usage?.totalTokens || 0
                });
            }
        };
    }
});

/**
 * Execute the UI/UX Agent with proper error handling and validation
 * @param input - UI/UX input parameters
 * @returns Validated UI/UX output
 */
export async function executeUIUXAgent(input: UIUXInput): Promise<UIUXOutput> {
    try {
        // Validate input
        if (!input.projectName || input.projectName.trim().length === 0) {
            throw new Error('Project name is required and cannot be empty');
        }

        if (!input.description || input.description.trim().length === 0) {
            throw new Error('Project description is required and cannot be empty');
        }

        if (!input.features || input.features.length === 0) {
            throw new Error('At least one feature is required');
        }

        // Prepare runtime context
        const runtimeContext = new (await import('@mastra/core/runtime-context')).RuntimeContext();
        if (input.modelIdentifier) {
            runtimeContext.set('modelIdentifier', input.modelIdentifier);
        }

        // Generate the user prompt
        const userPrompt = getUIUXUserPrompt(input.projectName, input.description, input.features);

        console.log('🎨 Executing UI/UX Agent...');
        console.log(`📝 Project: ${input.projectName}`);
        console.log(`🎯 Features: ${input.features.length}`);
        console.log(`🤖 Model: ${input.modelIdentifier || 'openai:gpt-4o'}`);

        // Execute the agent (structured output is predefined in defaultGenerateOptions)
        const response = await uiuxAgent.generate(userPrompt, {
            runtimeContext,
            runId: `uiux-${Date.now()}`,
            telemetry: {
                isEnabled: true,
                functionId: 'uiux-agent-execution'
            }
        });

        // Validate the response
        if (!response.object) {
            throw new Error('UI/UX agent did not return structured output');
        }

        // Additional validation
        const validatedOutput = UIUXOutputSchema.parse(response.object);

        // Business logic validation
        validateUIUXOutput(validatedOutput, input.features);

        console.log('✅ UI/UX Agent execution completed successfully');
        console.log(`📊 Generated: ${validatedOutput.components.length} components`);

        return validatedOutput;

    } catch (error) {
        console.error('❌ UI/UX Agent execution failed:', error);

        if (error instanceof z.ZodError) {
            const errorMessages = error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
            throw new Error(`UI/UX output validation failed: ${errorMessages}`);
        }

        if (error instanceof Error) {
            throw new Error(`UI/UX execution failed: ${error.message}`);
        }

        throw new Error('Unknown error occurred during UI/UX execution');
    }
}

/**
 * Validate UI/UX output for business logic consistency
 * @param output - UI/UX output to validate
 * @param features - Original features for cross-validation
 */
function validateUIUXOutput(output: UIUXOutput, features: string[]): void {
    // Check if components support all planned features
    const componentNames = output.components.map(c => c.toLowerCase());
    const hasFormComponents = componentNames.some(name => name.includes('form') || name.includes('input'));
    const hasAuthFeatures = features.some(f =>
        f.toLowerCase().includes('auth') ||
        f.toLowerCase().includes('login') ||
        f.toLowerCase().includes('register')
    );

    if (hasAuthFeatures && !hasFormComponents) {
        console.warn('⚠️ Authentication features detected but no form components specified');
    }

    // Validate theme colors
    const theme = output.theme;
    if (!theme.primary_color || !theme.background_color || !theme.text_color) {
        throw new Error('Theme must include primary color, background color, and text color');
    }

    // Check if colors are valid hex codes
    const colorRegex = /^#[0-9A-Fa-f]{6}$/;
    const colors = [theme.primary_color, theme.secondary_color, theme.background_color, theme.text_color, theme.accent_color];

    for (const color of colors) {
        if (color && !colorRegex.test(color)) {
            console.warn(`⚠️ Invalid color format: ${color}. Should be hex format like #3B82F6`);
        }
    }

    // Validate typography
    if (!output.typography.font_family) {
        throw new Error('Typography must include font family');
    }

    // Check if essential components are included
    const essentialComponents = ['header', 'button', 'input', 'card'];
    const missingEssential = essentialComponents.filter(essential =>
        !componentNames.some(comp => comp.includes(essential))
    );

    if (missingEssential.length > 0) {
        console.warn(`⚠️ Missing essential components: ${missingEssential.join(', ')}`);
    }

    // Validate accessibility requirements
    if (!output.accessibility || output.accessibility.length === 0) {
        console.warn('⚠️ No accessibility requirements specified');
    }

    console.log('✅ UI/UX output validation passed');
}