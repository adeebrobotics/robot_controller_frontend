# Contributing to Robot Controller UI

Thank you for your interest in contributing to the Robot Controller UI! This document provides guidelines and standards for contributing to the project.

## Table of Contents

- [Development Setup](#development-setup)
- [Coding Standards](#coding-standards)
- [Project Architecture](#project-architecture)
- [Component Guidelines](#component-guidelines)
- [State Management](#state-management)
- [Testing](#testing)
- [Pull Request Process](#pull-request-process)
- [Code Review Guidelines](#code-review-guidelines)

## Development Setup

### Prerequisites

Ensure you have the required tools installed (see main [README.md](./README.md) for detailed installation instructions):

- Node.js (v18+)
- pnpm (package manager)
- Rust (for Tauri builds)
- Platform-specific dependencies

### Development Workflow

1. **Fork and Clone**
   ```bash
   git clone https://github.com/yourusername/robot_controller_frontend.git
   cd robot_controller_frontend/svui
   ```

2. **Install Dependencies**
   ```bash
   pnpm install
   ```

3. **Start Development Server**
   ```bash
   pnpm dev
   ```

4. **Run Type Checks**
   ```bash
   pnpm check
   ```

## Coding Standards

### General Principles

- **Code Quality**: Write clear, readable, and maintainable code
- **Type Safety**: Use TypeScript extensively with proper type definitions
- **Performance**: Optimize for runtime performance and bundle size
- **Accessibility**: Ensure UI components are accessible (WCAG 2.1 AA)

### File Organization

```
src/lib/
├── components/
│   ├── panels/              # Main application panels
│   ├── ui/                  # Reusable UI components
│   └── config_dialogs/      # Configuration modals
├── stores/                  # State management (Svelte 5 runes)
├── services/                # Business logic and API communication
├── api/                     # HTTP client and API definitions
├── types/                   # TypeScript type definitions
├── utils/                   # Utility functions and helpers
└── painters/                # 3D rendering and visualization
```

### Naming Conventions

#### Files and Directories
- **Components**: `PascalCase.svelte` (e.g., `JogPanel.svelte`)
- **Stores**: `camelCase.svelte.ts` (e.g., `robotState.svelte.ts`)
- **Services**: `camelCase.service.ts` (e.g., `motion.service.ts`)
- **Types**: `camelCase.ts` (e.g., `controller.types.ts`)
- **Utilities**: `kebab-case.ts` (e.g., `api-utils.ts`)

#### Variables and Functions
- **Variables**: `camelCase` 
- **Functions**: `camelCase`
- **Constants**: `SCREAMING_SNAKE_CASE`
- **Component Props**: `camelCase`

#### TypeScript Interfaces and Types
- **Interfaces**: `PascalCase` with descriptive names
- **Type Aliases**: `PascalCase`
- **Enums**: `PascalCase`

```typescript
// Good examples
interface RobotConfiguration {
  modelName: string;
  axisCount: number;
}

type ConnectionStatus = 'connected' | 'disconnected' | 'connecting';

enum OperationMode {
  Simulation = 'simulation',
  Live = 'live'
}
```

### Code Style

#### TypeScript Guidelines

- **Strict Mode**: Use strict TypeScript configuration
- **Explicit Types**: Provide explicit return types for functions
- **Interface Over Type**: Prefer interfaces for object shapes
- **Avoid `any`**: Use proper typing or `unknown` when necessary

```typescript
// ✅ Good
interface ApiResponse<T> {
  data: T;
  status: number;
  message?: string;
}

async function fetchRobotData(): Promise<ApiResponse<RobotState>> {
  // implementation
}

// ❌ Avoid
function fetchData(): any {
  // implementation
}
```

#### Svelte Component Guidelines

- **Svelte 5 Runes**: Use `$state`, `$derived`, and `$effect` for reactivity
- **Component Structure**: Follow consistent component organization
- **Props Validation**: Use TypeScript for prop validation

```svelte
<script lang="ts">
  // Props with TypeScript
  interface Props {
    robotId: string;
    isConnected: boolean;
    onStatusChange?: (status: string) => void;
  }
  
  let { robotId, isConnected, onStatusChange }: Props = $props();
  
  // Local state with runes
  let position = $state({ x: 0, y: 0, z: 0 });
  let isMoving = $derived(position.x !== 0 || position.y !== 0 || position.z !== 0);
  
  // Effects for side effects
  $effect(() => {
    if (isConnected) {
      console.log(`Robot ${robotId} connected`);
    }
  });
</script>
```

#### CSS/Styling Guidelines

- **TailwindCSS**: Use Tailwind utility classes primarily
- **Component Styles**: Use scoped styles when Tailwind is insufficient
- **Consistent Spacing**: Follow Tailwind spacing scale
- **Responsive Design**: Mobile-first responsive approach

```svelte
<!-- ✅ Good: Tailwind utilities -->
<div class="flex flex-col gap-4 p-6 bg-background border rounded-lg">
  <h2 class="text-lg font-semibold text-foreground">Panel Title</h2>
</div>

<!-- ✅ Good: Custom styles when needed -->
<style>
  .custom-gradient {
    background: linear-gradient(45deg, #ff6b6b, #4ecdc4);
  }
</style>
```

## Project Architecture

### State Management with Svelte 5 Runes

The application uses Svelte 5 runes for state management. Follow these patterns:

#### Store Creation Pattern
```typescript
// stores/example.svelte.ts
function createExampleStore() {
  let state = $state({
    data: null as ExampleData | null,
    loading: false,
    error: null as string | null
  });

  const isReady = $derived(state.data !== null && !state.loading);

  async function loadData() {
    state.loading = true;
    state.error = null;
    try {
      state.data = await api.fetchData();
    } catch (error) {
      state.error = error.message;
    } finally {
      state.loading = false;
    }
  }

  return {
    get state() { return state; },
    get isReady() { return isReady; },
    loadData
  };
}

export const exampleStore = createExampleStore();
```

#### Service Layer Pattern
```typescript
// services/example.service.ts
export class ExampleService extends BaseService {
  private static instance: ExampleService;

  public static getInstance(): ExampleService {
    if (!ExampleService.instance) {
      ExampleService.instance = new ExampleService();
    }
    return ExampleService.instance;
  }

  async performOperation(data: OperationData): Promise<OperationResult> {
    try {
      const response = await this.api.post('/operation', data);
      return response.data;
    } catch (error) {
      this.handleError(error);
      throw error;
    }
  }
}
```

## Component Guidelines

### Component Structure

Organize Svelte components with this structure:

```svelte
<script lang="ts">
  // 1. Imports
  import { onMount } from 'svelte';
  import { Button } from '$lib/components/ui/button';
  
  // 2. Props interface and destructuring
  interface Props {
    title: string;
    isVisible?: boolean;
  }
  
  let { title, isVisible = true }: Props = $props();
  
  // 3. Local state
  let count = $state(0);
  
  // 4. Derived state
  let displayText = $derived(`${title}: ${count}`);
  
  // 5. Effects
  $effect(() => {
    console.log('Count changed:', count);
  });
  
  // 6. Functions
  function increment() {
    count++;
  }
  
  // 7. Lifecycle
  onMount(() => {
    // initialization
  });
</script>

<!-- 8. Template -->
{#if isVisible}
  <div class="component-container">
    <h2>{displayText}</h2>
    <Button onclick={increment}>Increment</Button>
  </div>
{/if}

<!-- 9. Styles (if needed) -->
<style>
  .component-container {
    /* custom styles */
  }
</style>
```

### Reusable Component Guidelines

- **Single Responsibility**: Each component should have one clear purpose
- **Prop Validation**: Use TypeScript interfaces for props
- **Event Handling**: Use proper event dispatch patterns
- **Accessibility**: Include ARIA labels and keyboard navigation

### UI Component Library Usage

The project uses a custom UI library based on shadcn/ui. When creating new UI components:

1. Follow the established patterns in `src/lib/components/ui/`
2. Use `bits-ui` as the accessible foundation
3. Apply consistent styling with Tailwind
4. Export components through `index.ts` files

## State Management

### Store Design Principles

1. **Separation of Concerns**: Each store handles a specific domain
2. **Reactive Updates**: Use runes for automatic reactivity
3. **Error Handling**: Include error states in all stores
4. **Performance**: Use derived state to avoid unnecessary computations

### Store Categories

- **System Stores**: Connection, environment, runtime state
- **Controller Stores**: Robot configuration and settings
- **UI Stores**: Navigation, modals, user preferences
- **Data Stores**: Robot state, positions, sensor data

## Testing

### Testing Strategy

While comprehensive tests are still being implemented, follow these guidelines:

1. **Unit Tests**: Test individual functions and utilities
2. **Component Tests**: Test component behavior and rendering
3. **Integration Tests**: Test store and service interactions
4. **E2E Tests**: Test complete user workflows

### Testing Tools (Planned)

- **Vitest**: Unit and integration testing
- **Testing Library**: Component testing
- **Playwright**: End-to-end testing

## Pull Request Process

### Before Submitting

1. **Code Quality**
   ```bash
   pnpm check          # Type checking
   pnpm build          # Build validation
   ```

2. **Testing**
   - Ensure all existing functionality works
   - Test your changes in both web and desktop modes
   - Verify simulation and live modes (if applicable)

3. **Documentation**
   - Update relevant documentation
   - Add JSDoc comments for new public APIs
   - Update type definitions if needed

### PR Template

When submitting a PR, include:

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Tested in web mode
- [ ] Tested in desktop mode
- [ ] Tested simulation mode
- [ ] Tested live robot connection

## Checklist
- [ ] Code follows project style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No console errors or warnings
```

### Review Process

1. **Automated Checks**: Ensure CI passes
2. **Code Review**: At least one approved review required
3. **Testing**: Reviewer tests functionality
4. **Merge**: Squash and merge preferred

## Code Review Guidelines

### For Authors

- **Small PRs**: Keep changes focused and reviewable
- **Clear Descriptions**: Explain what and why
- **Self Review**: Review your own code first
- **Responsive**: Address feedback promptly

### For Reviewers

- **Constructive Feedback**: Be specific and helpful
- **Focus Areas**: Functionality, performance, maintainability
- **Style**: Ensure consistency with project standards
- **Testing**: Verify changes work as expected

### Review Checklist

- [ ] Code follows project conventions
- [ ] TypeScript types are correct and complete  
- [ ] Components are accessible and responsive
- [ ] Performance considerations addressed
- [ ] Error handling implemented
- [ ] Documentation updated if needed

## Questions?

If you have questions about contributing:

1. Check existing documentation
2. Search existing issues and discussions
3. Create a new issue with the `question` label
4. Reach out to project maintainers

Thank you for contributing to the Robot Controller UI project! 🤖 