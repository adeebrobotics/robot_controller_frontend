# Logging Architecture

The application implements a centralized logging system that provides both programmatic console logging and user-facing UI logging through the SysTray component. This architecture separates concerns between development debugging and operational monitoring.

## System Purpose

The logging system serves two distinct audiences with different needs:

**Development Logging** — Console-based logging for developers debugging the application. Uses standard browser console with log levels (debug, info, warn, error) and environment-based filtering.

**Operational Logging** — UI-based logging for users monitoring system status. Displays structured messages in the SysTray panel with filtering, search, and real-time updates.

This separation enables:
- Developers to use familiar console tools without affecting users
- Users to see relevant system status without console clutter
- Different retention policies and performance characteristics
- Independent evolution of each logging interface

## Message Classification

All log messages are classified by type and source to enable filtering and prioritization.

**Message Types:**
- **Info** — Normal operational events (connection established, configuration loaded)
- **Warning** — Potential issues that don't block operation (slow response, deprecated API)
- **Error** — Failures that prevent operation (network error, invalid configuration)
- **Success** — Successful completion of important operations (calibration complete, movement finished)

**Message Sources:**
- **System** — Application lifecycle events (startup, shutdown, initialization)
- **API** — HTTP request/response events (connection status, request failures)
- **Controller** — Robot controller events (configuration changes, status updates)
- **UI** — User interface events (user actions, validation errors)
- **PyScript** — Python script execution events (script start, completion, errors)
- **3DSim** — 3D visualization events (model loaded, position updated, render errors)

This classification system enables users to filter logs by relevance and developers to trace issues across system boundaries.

## Dual Logging Interface

The system implements two independent logging interfaces that share the same underlying message store.

**Console Logger** (`src/lib/utils/logger.ts`)
- Standard browser console integration
- Log level filtering (debug, info, warn, error)
- Environment-based configuration (development shows debug, production shows warn+)
- No UI impact, minimal performance overhead
- Intended for developer use during development and debugging

**Syslog Service** (`src/lib/services/syslog.service.ts`)
- Centralized message storage with 1000-message limit
- Reactive state management using Svelte 5 runes
- Automatic message trimming (oldest messages removed when limit reached)
- Structured message format with timestamp, type, source, and content
- Intended for user-facing operational monitoring

**Bridge Pattern:**
The logger utility acts as a bridge between console logging and syslog service. When a log message is generated:
1. Console logger formats and outputs to browser console
2. If the message should be visible to users, it's also sent to syslog service
3. Syslog service stores the message and triggers UI updates
4. SysTray component displays the message with appropriate styling

This bridge enables consistent logging without duplication in application code.

## UI Display Architecture

The SysTray component provides a tabbed interface for viewing and filtering log messages.

**Component Structure:**
- **SysTray Container** — Main panel with tab navigation (Log, Console)
- **Log Panel** — Displays syslog messages with filtering and search
- **Console Panel** — Placeholder for future interactive console (not yet implemented)

**Filtering System:**
- Multi-select filtering by message type (info, warning, error, success)
- Multi-select filtering by message source (system, api, controller, ui, pyscript, 3dsim)
- Real-time filtering as messages arrive
- Clear logs button to reset the message store

**Visual Design:**
- Color-coded message types (info: blue, warning: yellow, error: red, success: green)
- Timestamp display for each message
- Source indicator for message origin
- Compact layout optimized for high message volumes

The filtering system enables users to focus on relevant messages during troubleshooting. For example, a user debugging connection issues can filter to show only API errors.

## Design Patterns

The logging system uses several established design patterns for maintainability and extensibility.

**Singleton Pattern**
The syslog service is implemented as a singleton to ensure a single source of truth for log messages. This prevents message duplication and ensures consistent state across all components.

**Observer Pattern**
Svelte 5 runes (`$state`, `$derived`) provide automatic UI updates when messages change. Components subscribe to the message store and re-render when new messages arrive. This reactive approach eliminates manual DOM updates.

**Bridge Pattern**
The logger utility bridges console logging and syslog service, enabling a single logging call to reach both destinations. This separation allows different behavior for developers and users without code duplication.

**Ring Buffer Pattern**
The message store implements a ring buffer with a fixed capacity (1000 messages). When the limit is reached, the oldest messages are automatically removed. This prevents unbounded memory growth while maintaining recent history.

## Integration Points

The logging system integrates with multiple application layers to capture relevant events.

**Service Layer Integration:**
All services use the logger utility to record important events:
- API service logs connection status and request failures
- Motion service logs movement commands and errors
- Configuration service logs configuration changes
- Robot loader logs model loading events

**Error Boundary Integration:**
Global error boundaries catch unhandled exceptions and log them to both console and syslog. This ensures all errors are visible to users even if not explicitly logged by application code.

**Event Logging:**
Important user actions are logged to provide an audit trail:
- Configuration changes (before and after)
- Robot movements (axis, group, jog operations)
- Connection state changes
- Script execution events

This integration provides comprehensive visibility into system behavior without requiring explicit logging at every call site.

## Performance Considerations

The logging system is designed for minimal performance impact even under high message volumes.

**Message Storage:**
- Fixed 1000-message limit prevents unbounded memory growth
- Automatic trimming removes oldest messages efficiently
- Messages are stored as lightweight objects (timestamp, type, source, message)

**UI Rendering:**
- Reactive updates only re-render affected components
- Virtual scrolling for large message lists (planned, not yet implemented)
- Filtering happens in-memory without DOM manipulation

**Console Logging:**
- Browser console handles its own performance optimization
- Log level filtering prevents unnecessary formatting
- Development-only debug logs don't affect production performance

**Recommended Practices:**
- Avoid logging in tight loops (render loop, polling intervals)
- Use appropriate log levels (debug for development, info for operations)
- Include context in error messages for easier debugging
- Clear logs periodically during long-running sessions

## Extension Points

The logging system is designed for extensibility to support future requirements.

**New Message Sources:**
Adding a new message source requires:
1. Add source to `MessageSource` enum in syslog types
2. Use the source when logging messages from the new component
3. Update filtering UI to include the new source

No changes to the core logging infrastructure are needed.

**New Message Types:**
Adding a new message type requires:
1. Add type to `MessageType` enum in syslog types
2. Define visual styling (color, icon) for the new type
3. Update filtering UI to include the new type

The classification system makes this straightforward.

**Console Panel:**
The Console panel is a placeholder for future interactive console functionality. Potential features:
- Interactive Python REPL
- Command history
- Auto-completion
- Script templates

This would require a new component implementation but the logging infrastructure is ready.

**Log Export:**
Future enhancement to export logs for offline analysis:
- Export to JSON or CSV format
- Include filtering in export
- Support for external log analysis tools

The structured message format makes export straightforward.

## Known Limitations

The logging system has several limitations that may require attention.

**Limitation 1: No Virtual Scrolling**
The Log panel renders all visible messages in the DOM. With 1000 messages, this may cause performance issues in some browsers.

**Impact:** Slower UI updates when many messages are visible.

**Recommended Fix:** Implement virtual scrolling to render only visible messages.

**Limitation 2: No Log Persistence**
Logs are cleared when the application reloads. There is no mechanism to persist logs across sessions.

**Impact:** Users cannot review logs from previous sessions.

**Recommended Fix:** Add optional log persistence to localStorage or IndexedDB.

**Limitation 3: No Search Functionality**
The Log panel supports filtering but not full-text search.

**Impact:** Users cannot quickly find specific messages in large logs.

**Recommended Fix:** Add search input with debounced filtering.

**Limitation 4: Missing Syslog Types**
The `syslog.types.ts` file is referenced but may not be fully implemented.

**Impact:** TypeScript errors, reduced type safety.

**Recommended Fix:** Complete type definitions and add validation.

**Limitation 5: Console Panel Not Implemented**
The Console panel is a placeholder with no functionality.

**Impact:** Users cannot interact with the console directly.

**Recommended Fix:** Implement interactive console or remove the tab.

## Related Architecture

- [System Architecture](architecture.md) — Overall layer separation and data flow
- [State Management](state-management.md) — Store architecture and reactivity
- [Service Architecture](service-architecture.md) — Service layer integration
- [Store APIs](../reference/store-apis.md#syslog) — Syslog service API reference
