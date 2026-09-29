Documenting a complex robotics web UI requires balancing human usability with structured clarity so both human operators and AI agents (LLMs/RAG) can reliably navigate safety controls, scripting environments, and telemetry streams.

## Information Architecture & Core Content

Organize your documentation into task-oriented quadrants using the Diátaxis framework to separate distinct reading modes:

| Category | Primary Focus | Key UI Components to Cover |
| --- | --- | --- |
| **Quickstart** | First success in under 5 minutes | Interface layout, establishing robot connection, executing a test jog |
| **How-To Guides** | Task-focused workflows | Loading URDF models into the 3D viewer, running Python scripts, recovering from E-STOPs |
| **Conceptual** | Underlying mechanics | Coordinate frame transforms (World vs. Tool), WebSocket telemetry loops, Python sandbox threading |
| **Reference** | Exhaustive specifications | Python SDK API reference, Jog Panel button matrix, UI error code index |

## Tone, Voice, and Content Rules

* **Direct Commands:** Use active, imperative voice ("Set feed rate to 100%" rather than "The feed rate should be set to 100%").
* **Strict Terminology:** Pick single canonical names for UI components. Never interchange terms like "TCP", "End-Effector", and "Tool Tip" across different pages.
* **Explicit Safety Callouts:** Highlight emergency stop (E-STOP) conditions, manual overrides, speed limits, and connection drops in dedicated warning callouts.
* **Runnable Code Snippets:** Document the embedded Python environment with fully self-contained code blocks including required imports, namespace scope, and expected response payloads.

## Optimizing for AI (LLM Ingestion & RAG)

To ensure AI assistants and context-retrieval systems accurately parse your complex UI features:

* **Canonical `llms.txt` Index:** Expose a root `/llms.txt` and `/llms-full.txt` file containing clean, markdown-only paths of your docs for LLM crawler discovery.
* **Predictable Heading Tree:** Maintain strict `H1 -> H2 -> H3` hierarchies without skipping levels. Skipped levels break vector embedding chunking algorithms.
* **AtomDocumenting complex, real-time robot controller UI code for human developers and AI coding agents requires strict structural boundaries, machine-readable rules, and explicit state invariants.

Here is the blueprint for structuring, writing, and optimizing technical codebase documentation for human and AI engineering.

---

**Root-Level AI Entrypoints**

AI agents rely on deterministic starting points to understand codebase constraints and conventions:

* `CLAUDE.md` / `.cursorrules` **(Agent Instructions):** Short, imperative constraints on code style, build commands, testing procedures, and anti-patterns.
* `llms.txt` **(Project Map):** Markdown file mapping repository structure, core modules, and entry points optimized for LLM context ingestion.
* `docs/architecture/` **(System Maps):** High-level data flow diagrams (SVG/Mermaid) showing how real-time feeds (WebSockets, WebRTC) interface with the UI thread.

---

**Repository Documentation Structure**

Organize technical docs strictly by system responsibility rather than file type:

* `docs/adr/` **(Architecture Decision Records):** Short records detailing *why* specific choices were made (e.g., WASM vs WebWorker for Python execution, Canvas/Three.js render loop vs DOM).
* `docs/state-machines/` **(Safety & UI States):** Formal state transitions for dangerous components like the **Jog-Panel** (e.g., `ESTOP`, `JOGGING`, `IDLE`, `FAULT`).
* `docs/contracts/` **(Data Schemas):** Protocol Buffer or JSON-Schema definitions for telemetry streaming, RPC calls, and Python runner message passing.
* `docs/modules/` **(Component APIs):** Deep dives into complex features (Code Runner, Telemetry Stream, Jog Controller).

---

**Essential Content Specific to Robot UI Components**

**1. Jog-Panel Invariants & Safety Locks**

* Document safety constraints explicitly: heartbeat interval requirements, deadman switch triggers, and manual vs. programmatic control priority.
* Map physical hardware state updates to UI reactive store updates.

**2. Embedded Python Coding Window**

* Explain the sandboxing model (Pyodide, WebWorkers, or remote RPC execution).
* Document how stdout/stderr are intercepted, how user code cancellation/interruption is handled, and state sharing with the visualizer.

**3. Real-Time Visualization Pipeline**

* Document frame rate budget (e.g., 60 FPS), worker-to-main-thread messaging overhead, buffer management, and memory leak prevention for continuous WebGL/Canvas updates.

---

**Writing Tone & AI Optimization Strategies**

| Aspect | Practice | Example / Guideline |
| --- | --- | --- |
| **Tone** | Imperative, invariant-focused, precise | Write *"Jog commands MUST drop if websocket frame latency > 100ms"* instead of *"Try to handle lag"*. |
| **Types & Schemas** | Strict typing over textual prose | Use TypeScript types/Python Pydantic schemas as primary documentation source. |
| **Granularity** | Modular doc files (< 300 lines) | Prevents context-poisoning in RAG pipelines when AI agents query specific modules. |
| **In-Code Annotations** | `@invariant` and `@security` tags | Use structured JSDoc/Docstrings so code-indexing LLMs instantly locate critical constraints. |

---ic Page Structure:** Keep individual pages or sub-sections focused on a single intent (200–400 words) to prevent semantic context bleed during RAG retrieval.
* **Query-Oriented Headings:** Phrase section titles around natural developer prompts (e.g., `## How to handle real-time 3D telemetry latency`).
* **Text Alternatives for Visuals:** Provide detailed alt text and captions for UI screenshots, explaining spatial controls and button arrangements in text form.
