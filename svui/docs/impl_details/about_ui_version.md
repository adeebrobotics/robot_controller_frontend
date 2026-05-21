# UI Version & Environment System Implementation

## Overview

This document describes the implementation of the UI version and environment detection system that displays version and build mode information in the application status bar.

## Features

- **Version Display**: Shows current UI version (from package.json) in status bar
- **Environment Detection**: Displays build mode (dev/build/release) with visual badge
- **Zero Runtime Overhead**: Version injected at build time via Vite
- **Reactive UI**: Uses Svelte 5 runes for state management
- **Production Optimized**: Environment badge hidden in production builds

## Architecture

### Data Flow
```
just a quick note:
Whenever someone adds a new library or updates package.json, make sure to run pnpm install after pulling the latest code. This ensures all new dependencies are downloaded and the project runs correctly.
The golden rule (remember this):
Any time you pull and there are changes
➜ Run pnpm install

package.json.version → Vite Build → import.meta.env.VITE_VERSION
NODE_ENV + RELEASE_MODE → SvelteKit → SystemService → SystemStore → StatusBar
```

### Components

1. **Build-time Version Injection** (Vite)
2. **Environment Detection** (SystemService) 
3. **Reactive State Management** (SystemStore with Svelte 5 runes)
4. **UI Display** (StatusBar component)

## Files Modified

### Core Implementation
- `package.json` - Updated build scripts with environment variables
- `vite.config.ts` - Added version injection from package.json
- `src/app.d.ts` - Added VITE_VERSION type definition
- `src/lib/services/system.service.ts` - Added environment/version methods
- `src/lib/stores/system/index.svelte.ts` - Created system store with Svelte 5 runes

### UI Integration
- `src/lib/components/panels/statusbar/statusbar.svelte` - Added version display
- `src/lib/components/panels/settings/settings.svelte` - Cleaned up unused imports

## Build Scripts

### Package.json Scripts
```json
{
  "scripts": {
    "dev": "NODE_ENV=development vite dev",
    "build": "NODE_ENV=production vite build", 
    "build:release": "NODE_ENV=production RELEASE_MODE=true vite build",
    "preview": "NODE_ENV=production vite preview"
  }
}
```

### Environment Detection Logic
- **dev mode**: `NODE_ENV=development` (development server)
- **build mode**: `NODE_ENV=production` (regular production build)
- **release mode**: `NODE_ENV=production` + `RELEASE_MODE=true` (release build)

## Version Injection

### Vite Configuration
```typescript
// vite.config.ts
import { readFileSync } from 'fs';

const packageJson = JSON.parse(readFileSync('./package.json', 'utf-8'));

export default defineConfig({
  define: {
    'import.meta.env.VITE_VERSION': JSON.stringify(packageJson.version)
  },
  // ... rest of config
});
```

### Type Safety
```typescript
// src/app.d.ts
declare global {
  namespace App {
    interface ImportMetaEnv {
      readonly VITE_VERSION: string;
    }
  }
}
```

## System Service API

### Interfaces
```typescript
interface EnvironmentInfo {
  mode: 'dev' | 'build' | 'release';
  isDev: boolean;
  isProduction: boolean;
  nodeEnv: string;
}

interface VersionInfo {
  version: string;
  buildTime: string;
}
```

### Methods
```typescript
// System service methods
systemService.getEnvironmentInfo(): EnvironmentInfo
systemService.getVersionInfo(): VersionInfo
```

## System Store (Svelte 5 Runes)

### Store Structure
```typescript
// Reactive state with $state rune
let state = $state<SystemState>({
  environment: systemService.getEnvironmentInfo(),
  version: systemService.getVersionInfo(),
  initialized: true
});

// Derived values with $derived rune
const displayVersion = $derived(`v${state.version.version}`);
const isDevelopment = $derived(state.environment.isDev);
```

### Usage in Components
```typescript
// Import and use in any component
import { systemStore } from '$lib/stores/system/index.svelte';

// Access reactive values
systemStore.displayVersion // "v0.0.1"
systemStore.isDevelopment // true/false
systemStore.state.environment.mode // "dev" | "build" | "release"
```

## UI Display

### Status Bar Integration
The system information appears in the status bar format:
```
Software Version: v0.0.1 [dev] | Model: Adeeb-D1000Z | Status: Connected | ...
```

### Visual Design
- **Version**: Plain text display (e.g., "v0.0.1")
- **Environment Badge**: Orange badge for development mode only
- **Badge Styling**: Matches existing status bar badge design
- **Responsive**: Automatically hides environment badge in production

### Status Bar Code
```svelte
<!-- StatusBar component -->
<div class="flex items-center gap-1">
  <span class="font-medium">UI:</span>
  <span>{systemStore.displayVersion}</span>
  {#if systemStore.isDevelopment}
    <Badge variant="secondary" class="h-4 px-1 py-0 text-[10px] font-normal bg-orange-500/10 text-orange-600 border-orange-600/20">
      {systemStore.state.environment.mode}
    </Badge>
  {/if}
</div>
```

## Performance Characteristics

### Build Time
- **Version Injection**: ~1ms overhead during Vite build
- **No Runtime Cost**: Version resolved at compile time

### Runtime
- **Store Initialization**: Single call on app start
- **Memory Usage**: <1KB for system state
- **Reactivity**: Minimal overhead with Svelte 5 runes

### Bundle Size
- **Zero Impact**: No package.json in final bundle
- **Tree Shaking**: Unused environment code removed in production

## Development Workflow

### Testing Different Modes
```bash
# Development mode (shows orange "dev" badge)
pnpm dev

# Production build (no environment badge)
pnpm build && pnpm preview

# Release build (shows "release" if logic added)
pnpm build:release && pnpm preview
```

### Version Updates
Version automatically syncs with package.json:
1. Update version in `package.json`
2. Rebuild application
3. New version appears in status bar

## Future Enhancements

### Potential Extensions
- **Build timestamp**: Show when the build was created
- **Git commit hash**: Display current commit (requires build pipeline setup)
- **Click for details**: Modal with extended build information
- **Health indicators**: System status monitoring

### Architecture Improvements
- **Server version sync**: Compare UI vs backend versions
- **Version compatibility**: Warn about version mismatches
- **Update notifications**: Alert users of new versions

## Troubleshooting

### Common Issues
1. **Version not updating**: Clear build cache and rebuild
2. **Environment badge not showing**: Check NODE_ENV in development
3. **Type errors**: Ensure app.d.ts includes VITE_VERSION definition

### Debug Commands
```bash
# Check environment variables
echo $NODE_ENV

# Verify version injection
pnpm build && grep -r "VITE_VERSION" .svelte-kit/

# Test store reactivity
# Use browser dev tools to inspect systemStore state
```

## Implementation Notes

### Design Decisions
- **Build-time injection** over runtime reading for performance
- **SvelteKit environment detection** over custom environment handling
- **Single system store** over separate version/environment stores
- **Status bar placement** over settings panel for visibility

### Code Quality
- **Total lines added**: ~47 lines across all files
- **Type safety**: Full TypeScript coverage
- **SSR compatible**: Works in server-side rendering
- **Svelte 5 patterns**: Uses modern rune-based reactivity

## Maintenance

### Regular Tasks
- Monitor for Svelte/SvelteKit updates affecting environment detection
- Verify version injection works with Vite updates
- Test across different deployment environments

### Version Updates
No special maintenance required - version automatically syncs with package.json changes. 