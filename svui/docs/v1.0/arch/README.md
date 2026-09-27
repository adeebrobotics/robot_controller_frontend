# Adeeb Controller and `svui` v1.0 Architecture Proposal

This directory contains only the architecture proposal source and its generated assets. The implementation roadmap remains at [`../recommended_steps.md`](../recommended_steps.md).

## Source layout

| File | Role |
| --- | --- |
| `metadata.yaml` | Single PDF metadata source |
| `00-front-matter.md` | Executive summary, scope, status, and principles |
| `01-macro-architecture.md` | System boundaries, ownership, and architecture overview |
| `02-rpc-api-architecture.md` | Controller RPC domains, envelopes, transports, and adapters |
| `03-command-lifecycle.md` | Command identity, state, queueing, cancellation, timeout, and reconnect |
| `04-telemetry-architecture.md` | Telemetry transport, freshness, buffering, backpressure, and publication |
| `05-hmi-data-layer.md` | Domain stores, projections, and reset semantics |
| `06-service-architecture.md` | Service responsibilities and dependency boundaries |
| `07-configuration-lifecycle.md` | Authority, drafts, revisions, identity, and structural reset |
| `08-workcell-domain.md` | Workcells, groups, frames, conveyors, fixtures, and cycles |
| `09-visualization-architecture.md` | Robot models, kinematics, rendering, and resource lifecycle |
| `10-scripting-and-jobs.md` | Pyodide preview, job manifests, execution, and cancellation |
| `11-integration-and-deployment.md` | Browser/Tauri deployment, proxy/gateway, security, and integration |
| `12-architecture-decisions.md` | ADRs supporting the target architecture |
| `assets/diagrams/` | SVG renderings prepared from Mermaid blocks |
| `dist/` | Generated PDF deliverables |

The numeric prefixes define the compilation order. Add new proposal chapters with a zero-padded numeric prefix; do not add unnumbered Markdown files to the compiled source set.

## Prepare diagrams

The Mermaid blocks in the numbered Markdown files are the editable diagram source. Before running Pandoc, render their corresponding SVGs into `assets/diagrams/`. The current diagrams are:

```text
03-command-lifecycle.md       -> assets/diagrams/command-lifecycle.svg
07-configuration-lifecycle.md -> assets/diagrams/configuration-lifecycle.svg
```

The SVG filenames are consumed by `mermaid-to-svg.lua`. Regenerate them whenever the Mermaid source changes. Keep the Mermaid blocks in Markdown; do not edit the SVG as the primary source.

## Compile manually

From the repository root:

```bash
cd docs/v1.0/arch
pandoc [0-9][0-9]-*.md \\
  --metadata-file=metadata.yaml \\
  --from=gfm \\
  --toc \\
  --number-sections \\
  --standalone \\
  --lua-filter=mermaid-to-svg.lua \\
  --pdf-engine=typst \\
  --resource-path=.:assets \\
  -o dist/adeeb-v1.0-architecture-proposal.pdf
```

The numeric glob includes only the numbered proposal chapters, not this README, metadata, diagram sources, or generated output. The Lua filter replaces Mermaid code blocks with the pre-rendered SVGs before Typst produces the PDF.

## Review checklist

- Confirm the PDF title is **Adeeb Controller and svui v1.0 Architecture Proposal**.
- Confirm the chapters appear in numeric order.
- Confirm the table of contents and PDF bookmarks are present.
- Confirm Mermaid source text does not appear in the extracted PDF.
- Check local Markdown links after renaming chapters.
- Review tables, diagrams, and code blocks visually before distributing the PDF.
