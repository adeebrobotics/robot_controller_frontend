# SysTray Implementation Details

## Overview
This document provides implementation details for the syslog+console tabbed panel (SysTray) component, which replaces the old system messages tray.

## Directory Structure
- `/lib/components/panels/systray/` - Main component directory
  - `systray.svelte` - Main container with tabbed interface
  - `log-panel.svelte` - System log messages display panel
  - `console-panel.svelte` - Interactive console placeholder

## Key Components

### SysTray (systray.svelte)
- Main container component with tabbed interface
- Uses Svelte 5 runes for reactive state management
- Tabs: "System Logs" and "Console"
- Imports and uses the UI tabs component from the design system

### Log Panel (log-panel.svelte)
- Displays syslog messages with advanced filtering capabilities
- Connects directly to the syslog service for message retrieval
- Provides multi-select filtering by message type and source
  - Uses shadcn-svelte Popover component for filter UI
  - Color-coded checkboxes for each message type and source
  - Visual badges showing active filters
  - Clear all filters functionality
- Includes clear logs functionality
- Uses Svelte 5 runes for reactive state management

### Console Panel (console-panel.svelte)
- Placeholder for future interactive console functionality
- Includes basic UI for command input and history display
- Uses Svelte 5 runes for state management

## Services and Utilities

### Syslog Service (syslog.service.ts)
- Singleton service for centralized message storage
- Uses Svelte 5 runes for reactive state
- Provides methods to add, clear, and retrieve messages
- Message ID Generation: Uses `nanoid()` to generate unique IDs for messages
  - Note: nanoid generates URL-friendly unique IDs (not hash-based)
  - This ensures each message has a unique identifier for keyed iterations in UI

### Logger Integration
- Console logger (`logger.ts`) can optionally send logs to the syslog service
- Syslog logger (`syslog-logger.ts`) provides a simplified API for logging to the syslog service
- Proper mapping between logger levels and syslog message types

## UI Considerations
- Consistent styling with the application design system
- Responsive layout that adapts to available space
- Clear visual indicators for message types and sources
- Color-coded UI elements for better visual distinction:
  - Blue for info messages
  - Yellow for warning messages
  - Red for error messages
  - Green for success messages
  - Distinct colors for different message sources

## Filter Implementation
- **Multi-Select Filtering**:
  - Independent selection of multiple message types and sources
  - Filter UI presented in a popover attached to filter button
  - Uses Funnel icon from @lucide/svelte
  - AND logic between type and source filters (messages must match both)
- **Filter UI Components**:
  - shadcn-svelte Popover for filter interface
  - shadcn-svelte Checkbox for multi-select toggles
  - shadcn-svelte Badge for displaying active filters
  - Apply and Clear All buttons for filter management
- **Active Filter Display**:
  - Color-coded badges showing currently active filters
  - Click-to-remove functionality on filter badges
  - Clear indication when no filters are active
- Filtering capabilities for improved usability

## Integration Points
- Integrated into the main application layout (`/routes/+page.svelte`)
- Replaces the old console component at the bottom of the interface

## Future Enhancements
- Implement actual command execution in the console panel
- Add search functionality within messages
- Implement message persistence across page refreshes
- Add keyboard shortcuts for common actions
