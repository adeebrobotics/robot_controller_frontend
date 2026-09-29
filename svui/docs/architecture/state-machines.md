# State Machine Architecture

Critical subsystems in the application implement explicit state machines to manage complex state transitions, enforce invariants, and prevent invalid operations. State machines provide deterministic behavior for safety-critical and operationally complex components.

## State Machine Design Principles

The application uses state machines to address three key challenges:

1. **Safety enforcement** — Prevent invalid operations (e.g., jogging during emergency stop)
2. **State consistency** — Ensure the system is always in a well-defined state
3. **Error recovery** — Provide clear paths for recovering from error states

Each state machine defines:
- **States** — Discrete operational modes
- **Transitions** — Valid state changes triggered by events
- **Guard conditions** — Preconditions that must be met for transitions
- **Side effects** — Actions executed during transitions

## Jog Panel State Machine

The jog panel implements a five-state machine to manage manual robot movement:

**States:**
- `IDLE` — Ready to accept jog commands
- `MOVING` — Command sent, waiting for backend acknowledgment
- `MOTION_DONE_WAIT` — Motion started, polling until completion
- `ERROR` — Command failed or motion error
- `ESTOP` — Emergency stop triggered

**Transition Flow:**
- `IDLE` → `MOVING` (user initiates jog)
- `MOVING` → `MOTION_DONE_WAIT` (backend acknowledges)
- `MOTION_DONE_WAIT` → `IDLE` (motion complete)
- Any state → `ESTOP` (emergency stop signal)
- `ERROR`/`ESTOP` → `IDLE` (user clears alarms)

**Guard Conditions:**
- Cannot initiate jog if state is not `IDLE`
- Cannot reset from `ESTOP` without clearing alarms first
- Movement queue processes commands sequentially to prevent race conditions

**Architectural Rationale:** The state machine prevents concurrent jog commands, which could cause undefined robot behavior. The sequential queue ensures the robot completes one motion before starting the next.

See [JogService API](../reference/store-apis.md#jogservice) for implementation details.

## Connection State Machine

The connection store implements a four-state machine to manage backend connectivity:

**States:**
- `DISCONNECTED` — No connection attempt made
- `CONNECTING` — Attempting to connect to backend
- `CONNECTED` — Successfully connected, heartbeat active
- `HEARTBEAT_FAIL` — Connection lost, heartbeat failing

**Transition Flow:**
- `DISCONNECTED` → `CONNECTING` (user initiates connection)
- `CONNECTING` → `CONNECTED` (version check succeeds)
- `CONNECTED` → `HEARTBEAT_FAIL` (heartbeat fails)
- `HEARTBEAT_FAIL` → `CONNECTING` (user retries)
- Any state → `DISCONNECTED` (user disconnects)

**Heartbeat Mechanism:**
The connection store pings the backend every 5 seconds by requesting the software version. If the ping fails, the state transitions to `HEARTBEAT_FAIL`, requiring manual user intervention to reconnect.

**Design Decision:** The heartbeat interval (5s) balances responsiveness with network overhead. Too frequent pings waste bandwidth; too infrequent pings delay failure detection.

See [Connection Store API](../reference/store-apis.md#connection) for implementation details.

## Master Timeout State Machine

The API request tracking implements a four-state machine to detect stuck backends and prevent indefinite hangs:

**States:**
- `CLEAR` — No pending requests
- `PENDING` — Requests in flight, timeout timer running
- `TIMEOUT` — 60 seconds elapsed with pending requests
- `SERVER_DISABLED` — Server locked out, all requests rejected

**Transition Flow:**
- `CLEAR` → `PENDING` (first request begins)
- `PENDING` → `CLEAR` (all requests complete)
- `PENDING` → `TIMEOUT` → `SERVER_DISABLED` (60s elapsed)
- `SERVER_DISABLED` → `CLEAR` (user resets server state)

**Timeout Value:**
The 60-second master timeout is the circuit breaker for continuous pending API work. It aborts active requests and disables server actions until reset. Per-command polling budgets are separate: the default is 40 × 50ms (~2s, excluding HTTP time), while `requestOp` is configured for 20 × 5s. Because the `requestOp` budget exceeds 60 seconds, the master timeout is its effective upper bound. Values are hardcoded and not configurable.

**Circuit Breaker Pattern:**
Once the server enters `SERVER_DISABLED` state, all subsequent requests are rejected until the user explicitly resets the server state. This prevents cascading failures and forces the user to investigate the root cause.

See [API Store API](../reference/store-apis.md#apistore) for implementation details.

## EtherCAT State Machine

The EtherCAT subsystem implements the IEC 61158 standard state machine for industrial fieldbus communication:

**States:**
- `INIT` — Network not initialized, no communication
- `PRE_OP` — Network initialized, slaves detected, no real-time data
- `SAFE_OP` — Slaves configured, inputs working, outputs safe
- `OP` — Full operational, real-time I/O active

**Transition Flow:**
- `INIT` → `PRE_OP` (network initialization)
- `PRE_OP` → `SAFE_OP` (slave configuration)
- `SAFE_OP` → `OP` (operational mode request)
- Any state → `INIT` (network error or reset)

**Operational Constraints:**
- Cannot move axes until state reaches `OP`
- Cannot write CoE values until state is at least `PRE_OP`
- Configuration changes require transition back to `INIT`

**Design Rationale:** The state machine enforces the EtherCAT protocol specification, ensuring slaves are properly configured before enabling real-time communication. This prevents hardware damage from misconfigured slaves.

See [Server API - EtherCAT](../reference/server-api.md#ethercat) for available operations.

## Script Execution State Machine

The Python script runner implements a four-state machine to manage asynchronous script execution:

**States:**
- `IDLE` — No script running, ready to execute
- `RUNNING` — Script executing in Pyodide worker
- `COMPLETED` — Script finished successfully
- `ERROR` — Script threw an exception

**Transition Flow:**
- `IDLE` → `RUNNING` (user clicks "Run")
- `RUNNING` → `COMPLETED` (script returns without error)
- `RUNNING` → `ERROR` (script throws exception)
- `COMPLETED`/`ERROR` → `IDLE` (user resets or runs new script)

**Cancellation Mechanism:**
Script execution can be cancelled by terminating the Pyodide worker entirely. This is a hard cancellation with no graceful interrupt mechanism.

See [Pyodide Protocol](../reference/pyodide-protocol.md) for worker communication details.

## State Machine Patterns

### Guard Condition Enforcement

All state machines enforce guard conditions to prevent invalid transitions. Guards check:
- Current state validity
- System prerequisites (e.g., server enabled, connection active)
- Resource availability (e.g., no pending requests)

**Example:** The jog panel checks three guards before accepting a jog command:
1. State must be `IDLE`
2. Server must not be disabled
3. Connection must be active

### State Logging

All state transitions are logged to the syslog for debugging and audit purposes. Logs include:
- Previous state
- New state
- Transition trigger
- Timestamp

This logging enables post-incident analysis and helps identify state machine bugs.

### Error Recovery Paths

Each state machine defines explicit recovery paths:

| State Machine | Error State | Recovery Action |
|--------------|-------------|-----------------|
| Jog Panel | `ERROR` | User clears alarms, state → `IDLE` |
| Connection | `HEARTBEAT_FAIL` | User retries connection |
| Master Timeout | `SERVER_DISABLED` | User calls `resetServerState()` |
| EtherCAT | `INIT` (after error) | User reinitializes network |
| Script Runner | `ERROR` | User resets runner |

**Design Principle:** Error states require explicit user action to recover. This prevents automatic retry loops that could mask underlying issues.

## Related Architecture

- [System Architecture](architecture.md) — Overall layer separation and data flow
- [State Management](state-management.md) — Reactive state architecture
- [Store APIs](../reference/store-apis.md) — State machine method signatures
- [Error Codes](../reference/error-codes.md) — Error recovery actions
