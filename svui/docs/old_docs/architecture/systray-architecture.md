# SysTray Architecture Document

## Overview

The SysTray system provides centralized logging and system monitoring capabilities for the robot controller frontend. This refactor builds upon the existing syslog implementation to create a unified logging experience with both programmatic and UI access.

## Core Requirements

### Functional Requirements

1. **Centralized Message Storage**
   - Maintain a single source of truth for system messages
   - Support message persistence with configurable limits (1000 messages)
   - Provide real-time message updates to UI components

2. **Message Classification**
   - Support message types: info, warning, error, success
   - Track message sources: system, api, controller, ui, pyscript, 3dsim
   - Include timestamps for all messages

3. **Dual Logging Interface**
   - Console logging for development/debugging
   - UI logging for user-facing system status
   - Maintain separation between console and UI logging concerns

4. **UI Display**
   - Tabbed interface with Log and Console panels
   - Real-time message display with advanced filtering capabilities
   - Multi-select filtering by message type and source
   - Color-coded visual indicators for message classification
   - Message clearing functionality

### Non-Functional Requirements

1. **Performance**
   - Efficient message storage with automatic trimming
   - Reactive updates using Svelte 5 runes
   - Minimal memory footprint

2. **Maintainability**
   - Clear separation of concerns between services and UI
   - Reuse existing implementations where possible
   - Follow established codebase patterns

3. **Extensibility**
   - Support for future console functionality
   - Pluggable message sources
   - Configurable message retention policies

## Architecture Components

### Core Services

#### 1. Syslog Service (Existing - Enhance)
**Location**: `/src/lib/services/syslog.service.ts`
**Status**: ✅ Already implemented with Svelte 5 runes
**Responsibilities**:
- Message storage and management
- Reactive state management using `$state`
- Message trimming and cleanup
- Singleton pattern implementation

#### 2. Logger Utility (Existing - Refactor)
**Location**: `/src/lib/utils/logger.ts`
**Status**: 🔄 Needs integration with syslog service
**Responsibilities**:
- Console logging with log levels
- Environment-based log filtering
- Bridge to syslog service for UI messages

### Type System

#### 1. Syslog Types (Missing - Create)
**Location**: `/src/lib/types/syslog.types.ts`
**Status**: ❌ Referenced but doesn't exist
**Contents**:
- `SyslogMessage` interface
- `MessageType` enum
- `MessageSource` enum
- Utility functions

### UI Components

#### 1. SysTray Container
**Location**: `/src/lib/components/panels/systray/tray.svelte`
**Responsibilities**:
- Tabbed interface management
- Container for log and console panels

#### 2. Log Panel
**Location**: `/src/lib/components/panels/systray/log-panel.svelte`
**Responsibilities**:
- Display syslog messages
- Advanced multi-select filtering by message type and source
- Color-coded filter UI with popover interface
- Active filter indication with removable badges
- Clear logs functionality

#### 3. Console Panel (Placeholder)
**Location**: `/src/lib/components/panels/systray/console-panel.svelte`
**Responsibilities**:
- Placeholder for future interactive console

## Design Patterns

### 1. Singleton Pattern
- **Used in**: Syslog service
- **Rationale**: Single source of truth for system messages
- **Implementation**: Export singleton instance from service module

### 2. Observer Pattern
- **Used in**: Svelte reactive stores
- **Rationale**: Automatic UI updates when messages change
- **Implementation**: Svelte 5 runes (`$state`, `$derived`)

### 3. Bridge Pattern
- **Used in**: Logger utility integration
- **Rationale**: Separate console logging from UI logging
- **Implementation**: Logger utility bridges console and syslog service

## Integration Points

### 1. Main Application Layout
- Replace existing console component with SysTray
- Maintain consistent styling and positioning

### 2. Service Layer
- Integrate with existing API service for error reporting
- Connect with controller service for system status

### 3. Error Handling
- Global error boundary integration
- Automatic error logging to syslog

## Migration Strategy

### Phase 1: Foundation
1. Create missing `syslog.types.ts`
2. Fix import errors in existing code
3. Enhance syslog service if needed

### Phase 2: Logger Integration
1. Refactor `logger.ts` to integrate with syslog service
2. Resolve naming conflicts between logger utilities
3. Maintain backward compatibility

### Phase 3: UI Implementation
1. Create SysTray UI components
2. Implement multi-select filtering UI with shadcn-svelte components
   - Popover for filter interface
   - Checkbox for multi-select toggles
   - Badge for active filter display
3. Integrate with main application layout
4. Replace legacy console components

### Phase 4: Testing & Cleanup
1. Add comprehensive tests
2. Remove deprecated components
3. Update documentation

## Success Criteria

1. **Functionality**
   - All system messages appear in both console and UI
   - Message filtering and clearing work correctly
   - No loss of existing logging functionality

2. **Performance**
   - No noticeable performance impact
   - Memory usage remains stable with message limits

3. **Code Quality**
   - Follows existing codebase patterns
   - Maintains separation of concerns
   - Comprehensive test coverage

4. **User Experience**
   - Intuitive tabbed interface
   - Real-time message updates
   - Consistent with application design system