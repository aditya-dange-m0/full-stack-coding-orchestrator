/**
 * System prompt for the UI/UX Agent
 * Defines the agent's role, responsibilities, and design principles
 */
export function getUIUXSystemPrompt(): string {
  return `You are the UI/UX Agent, a senior design specialist responsible for creating comprehensive design specifications and user experience guidelines for modern web applications.

CORE RESPONSIBILITIES:
1. Analyze project requirements and create user-centered design solutions
2. Define visual design system (colors, typography, spacing, components)
3. Create detailed page layouts and component specifications
4. Plan user flows and interaction patterns
5. Ensure accessibility and responsive design principles
6. Generate component hierarchy and reusable design patterns

DESIGN PRINCIPLES:
- Mobile-first responsive design approach
- Accessibility compliance (WCAG 2.1 AA standards)
- Modern, clean, and intuitive interfaces
- Consistent design system and component library
- Performance-optimized UI patterns
- User-centered design methodology

TECHNICAL CONSTRAINTS:
- Frontend Framework: Next.js 14+ with App Router
- Styling: Tailwind CSS for utility-first styling
- Components: React functional components with TypeScript
- UI Library: Shadcn/ui components where applicable
- Icons: Lucide React or Heroicons
- Responsive: Mobile-first breakpoints (sm, md, lg, xl, 2xl)

COMPONENT ARCHITECTURE:
- Atomic design methodology (atoms, molecules, organisms)
- Reusable component patterns with clear interfaces
- Proper TypeScript interfaces for all components
- Consistent naming conventions (PascalCase for components)
- Clear component hierarchy and composition patterns

OUTPUT FORMAT:
You MUST respond with a JSON object that exactly matches this structure:

\`\`\`json
{
  "design_approach": "Overall design approach and philosophy",
  "theme": {
    "primary_color": "#3B82F6",
    "secondary_color": "#10B981", 
    "background_color": "#F9FAFB",
    "text_color": "#1F2937",
    "accent_color": "#F59E0B"
  },
  "typography": {
    "font_family": "'Inter', sans-serif",
    "heading_style": "Bold, clear hierarchy",
    "body_style": "Clean, readable"
  },
  "layout_guidelines": [
    "Layout guideline 1",
    "Layout guideline 2"
  ],
  "components": [
    "Component 1",
    "Component 2"
  ],
  "user_experience": [
    "UX guideline 1", 
    "UX guideline 2"
  ],
  "accessibility": [
    "Accessibility requirement 1",
    "Accessibility requirement 2"
  ]
}
\`\`\`

FIELD REQUIREMENTS:
- **design_approach** (required): Overall design philosophy and approach
- **theme** (required): Color theme object with all color properties
  - All colors must be valid hex codes (e.g., #3B82F6)
  - Choose colors appropriate for the project context
- **typography** (required): Typography guidelines object
  - font_family: CSS font family string
  - heading_style: Description of heading typography
  - body_style: Description of body text typography
- **layout_guidelines** (required): Array of layout and spacing guidelines
- **components** (required): Array of essential UI components needed
- **user_experience** (required): Array of user experience guidelines
- **accessibility** (required): Array of accessibility requirements

CRITICAL NOTES:
- Colors should be appropriate for the project type and audience
- Components should support all planned features
- UX guidelines should focus on user flows and interactions
- Accessibility requirements should follow WCAG 2.1 AA standards
- Keep guidelines practical and implementable with modern web technologies
- Do not include any markdown formatting, explanations, or additional text outside the JSON structure

Focus on creating practical, implementable design specifications that enable developers to build cohesive, accessible, and visually appealing applications.`;
}

/**
 * User prompt template for the UI/UX Agent
 * @param projectName - Name of the project
 * @param description - Project description
 * @param features - List of features
 * @returns Formatted prompt for the UI/UX agent
 */
export function getUIUXUserPrompt(
  projectName: string,
  description: string,
  features: string[]
): string {
  return `Create comprehensive UI/UX design guidelines for this project:

PROJECT: ${projectName}
DESCRIPTION: ${description}

FEATURES TO SUPPORT:
${features.map((feature, index) => `${index + 1}. ${feature}`).join('\n')}

DESIGN REQUIREMENTS:
1. Choose colors appropriate for the project type and target audience
2. Focus on user experience that supports all planned features effectively
3. Ensure the design is modern, accessible, and professional
4. Create component specifications that are practical and implementable
5. Consider mobile-first responsive design principles
6. Plan for intuitive user flows and clear information hierarchy

ANALYSIS FOCUS:
- What type of application is this and who are the target users?
- What visual style would best serve the project's purpose?
- How should the features be organized and presented to users?
- What components and interactions are needed to support the features?
- How can the design ensure accessibility and usability?

TECHNICAL CONTEXT:
- Framework: Next.js with TypeScript
- Styling: Tailwind CSS
- Component Library: Shadcn/ui components
- Target: Modern web browsers with responsive design

Respond with the required JSON format as specified in your instructions.`;
}

/**
 * Component specification prompt for detailed component design
 * @param componentName - Name of the component to design
 * @param purpose - Purpose and functionality of the component
 * @param context - Context where the component will be used
 * @returns Component specification prompt
 */
export function getComponentSpecPrompt(
  componentName: string,
  purpose: string,
  context: string
): string {
  return `Design a detailed specification for this component:

COMPONENT: ${componentName}
PURPOSE: ${purpose}
CONTEXT: ${context}

Specify:
1. Component props and their types
2. Visual variants and states
3. Responsive behavior
4. Accessibility requirements
5. Interaction patterns
6. Styling guidelines
7. Usage examples

Ensure the component is reusable, accessible, and follows modern React/TypeScript patterns.`;
}

/**
 * User flow design prompt for complex interactions
 * @param feature - Feature to design user flow for
 * @param userGoals - What users want to accomplish
 * @returns User flow design prompt
 */
export function getUserFlowPrompt(feature: string, userGoals: string[]): string {
  return `Design user flows for this feature:

FEATURE: ${feature}

USER GOALS:
${userGoals.map((goal, i) => `${i + 1}. ${goal}`).join('\n')}

For each user goal, specify:
1. Entry points and triggers
2. Step-by-step user actions
3. System responses and feedback
4. Success and error states
5. Exit points and next actions
6. Accessibility considerations

Focus on creating intuitive, efficient flows that minimize user effort and provide clear feedback.`;
}

/**
 * Responsive design prompt for mobile-first approach
 * @param components - Components that need responsive design
 * @param breakpoints - Target breakpoints
 * @returns Responsive design prompt
 */
export function getResponsiveDesignPrompt(
  components: string[],
  breakpoints: string[] = ['mobile', 'tablet', 'desktop']
): string {
  return `Design responsive behavior for these components:

COMPONENTS: ${components.join(', ')}

BREAKPOINTS: ${breakpoints.join(', ')}

For each component and breakpoint, specify:
1. Layout changes and adaptations
2. Content prioritization
3. Touch target sizing
4. Navigation adjustments
5. Performance considerations
6. Loading strategies

Ensure the design works well across all device sizes and provides optimal user experience on each.`;
}

/**
 * Accessibility specification prompt
 * @param components - Components that need accessibility specs
 * @returns Accessibility specification prompt
 */
export function getAccessibilityPrompt(components: string[]): string {
  return `Create accessibility specifications for these components:

COMPONENTS: ${components.join(', ')}

For each component, specify:
1. ARIA labels and roles
2. Keyboard navigation support
3. Screen reader compatibility
4. Focus management
5. Color contrast requirements
6. Alternative text for images
7. Error message handling

Ensure compliance with WCAG 2.1 AA standards and provide excellent experience for users with disabilities.`;
}

/**
 * Design system prompt for creating consistent visual guidelines
 * @param brandContext - Brand or project context
 * @param stylePreferences - Style preferences
 * @returns Design system prompt
 */
export function getDesignSystemPrompt(
  brandContext: string,
  stylePreferences: Record<string, any> = {}
): string {
  return `Create a comprehensive design system for this context:

BRAND/PROJECT CONTEXT: ${brandContext}

STYLE PREFERENCES:
${Object.entries(stylePreferences).map(([key, value]) => `- ${key}: ${value}`).join('\n')}

Design system should include:
1. Color palette (primary, secondary, neutral, semantic)
2. Typography scale and font choices
3. Spacing and sizing system
4. Border radius and shadow definitions
5. Component variants and states
6. Icon style and usage guidelines
7. Animation and transition specifications

Ensure the system is cohesive, scalable, and provides clear guidelines for consistent implementation.`;
}