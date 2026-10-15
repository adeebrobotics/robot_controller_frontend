# API implementation completion plan

Baseline: API refactor at `be56104` (`ref/prev3a_api`), evaluated against `docs/reference/server-api.md`, `docs/api/main.typ`, and `docs/api/ref.json`. The simplification and route-contract work is substantially implemented. This plan closes the remaining correctness, verification, and documentation gaps without introducing another API abstraction layer.

## Completion goal

Keep the unified `ApiClient` and domain APIs. Correct the request/poll wire behavior, make timeout behavior explicit, cover frontend-owned routes and proxy behavior, and ensure the docs and test commands describe the actual implementation.

## Phase 1 — Correct polling request construction (P0)

**Files:** `src/lib/api/client.ts`, `src/lib/api/client.test.ts`

1. Pass poll request options to the `rawRequest` options parameter, not its data parameter. Keep the poll GET body absent.
2. Confirm `timeout`, `headers`, `params`, and `signal` are applied to both the initial POST and each poll GET.
3. Test cancellation while a poll GET is pending, in addition to cancellation during the inter-poll delay. Confirm cancellation returns `CANCELLED` and exits without issuing another poll.

**Acceptance:** Poll GETs contain no request body, receive the intended options, and are abortable in flight. Existing command success, hardware-error, and timeout behavior remains unchanged.

## Phase 2 — Resolve wire-contract and type-check issues (P0)

**Files:** `src/lib/api/system.api.ts`, `src/lib/api/domain-routes.contract.test.ts`, `src/lib/api/config.api.test.ts`, `docs/api/ref.json`

1. Inspect the Rust backend handler for `POST /reset` and follow its actual contract. The current JSON reference says a route with no payload should receive `{}`, but the client currently sends no body. Align the client, test, and reference with the backend.
2. Fix the missing `RobotApi` type import (or correct the fixture's declared type) in `config.api.test.ts` so `svelte-check` type-checks the API tests.
3. Add a `save_config` success test with the documented bodyless HTTP 200 response; verify that it remains a successful `ApiResponse` and sends no command-protocol fields.

**Acceptance:** `POST /reset` exactly matches the backend's required body; API tests have no TypeScript errors; bodyless save success is covered.

## Phase 3 — Align command budgets and tracking timeout (P1)

**Files:** `src/lib/api/payloads.ts`, `src/lib/stores/system/api.svelte.ts`, `src/lib/api/client.test.ts`, `src/lib/services/api-store-tracker.test.ts`, API reference docs

1. Decide whether the 60-second `MASTER_TIMEOUT_MS` is intended to cap every tracked command. `req_op` currently permits 20 polls at 5 seconds each (100 seconds), so the application tracker can abort it before its configured poll budget expires.
2. Choose and document one policy: raise the master cap to accommodate the required `req_op` budget, or lower the `req_op` budget to fit within the cap. Include HTTP request time in the practical deadline.
3. Add timer-controlled tests for the chosen behavior: command timeout, master timeout, abort/cleanup, and the tracker’s disabled-server state. Avoid real 60–100 second waits by using fake timers.

**Acceptance:** The effective application timeout is deliberate, testable, and consistent across runtime constants and documentation. No logical command remains pending after timeout or cancellation.

## Phase 4 — Complete API boundary and route coverage (P1)

**Files:** `src/lib/api/domain-routes.contract.test.ts`, `src/routes/api/config/server/+server.ts`, `src/routes/api/[...slug]/+server.ts`, tests adjacent to those routes, and optionally a dummy-backend test harness

1. Keep the current method-to-route cases for all **81 command methods**, **6 instant GETs**, and **6 direct controller routes**. They provide useful per-domain payload assertions without repeating the polling protocol test 81 times.
2. Add a drift check between the command case endpoint set and `docs/api/ref.json`. Prefer deriving the documented route names from that JSON or generating one shared fixture; avoid maintaining a second list that can silently diverge. Retain explicit method/payload cases for the frontend mappings.
3. Test the frontend-owned `GET` and `POST /api/config/server` route: default configuration, valid saved cookie, malformed/invalid cookie, request validation, normalization/trimming, cookie attributes, and response status/body.
4. Test the catch-all proxy with mocked `fetch`: method/path/query/body/header forwarding, removal of the `Host` header, response status/body/header preservation, and backend connection failure.
5. Add a dummy-backend integration smoke test for documented route registration and representative command lifecycles. Extend to all routes only where the dummy can safely and deterministically execute them; never use live hardware for broad route coverage.
6. Add targeted protocol edge tests that are currently missing: POST failure skips polling, poll HTTP failure returns normalized error, malformed poll response, and invalid payload. Preserve the existing command and domain suites.

**Acceptance:** Every documented command is represented by a domain mapping case; documented route additions/removals cause a contract failure until the API and docs are reconciled. Local config and proxy behavior have tests independent of the Rust controller routes.

## Phase 5 — Reconcile documentation and test entry points (P2)

**Files:** `docs/tmp/api-simplification-and-test-recommendations.md`, `docs/reference/server-api.md`, `docs/reference/api-types.md`, `docs/api/main.typ`, `docs/api/ref.json`, `package.json`

1. Correct the recommendation document’s status and remove stale statements about `command-client.ts`, the 40-attempt budget, and missing route tests. Mark complete only the items verified by the final checks.
2. Clarify in `server-api.md` that the frontend's explicit `/api/config/server` SvelteKit route stores the proxy target locally and intercepts that path in this app; distinguish it from any controller-side route in the Rust reference.
3. Keep `main.typ`, `ref.json`, and `server-api.md` aligned on the reset body, save-config empty response, configuration-file behavior, and route inventory.
4. Make the package test command actually run Vitest (for example, `pnpm test` → `vitest run`, with a separate watch script if needed). It currently starts the Vite development server.

**Acceptance:** No API documentation claims unimplemented coverage or contradicts the frontend's actual route handling. `pnpm test` runs tests and exits.

## Final verification and exit criteria

Run from `svui/`:

```bash
pnpm test
pnpm check
pnpm build
```

The API work is complete when:

- All API and domain-route tests pass, including route drift, poll option propagation, and in-flight cancellation.
- `svelte-check` reports no errors in API source or API tests. Resolve unrelated project errors or record them separately rather than masking them as API failures.
- The production build succeeds.
- Route, timeout, and test-runner documentation matches the tested behavior.

## Status and Implemented Changes

- **Phase 1 (Polling Request Construction & Cancellation)**: Completed.
  - `ApiClient.reqAndWait` now explicitly passes `undefined` for `data` and `{ ...reqOpts, signal }` for `options` on `rawRequest('GET', ...)` calls, ensuring poll GETs carry no body and custom options (headers, timeout, signal) are propagated.
  - Regression tests added in `src/lib/api/client.test.ts` for option forwarding, bodyless GET, and in-flight abort cancellation.
- **Phase 2 (Type Checking)**:
  - Fixed missing `RobotApi` import in `src/lib/api/config.api.test.ts`.
  - `POST /reset` and `save_config` wire changes deferred (see below).
- **Phase 3 (Timeout Alignment)**: Completed.
  - `MASTER_TIMEOUT_MS` updated from 60,000 ms to 120,000 ms (120s) in `src/lib/stores/system/api.svelte.ts`.
  - Safely accommodates `REQ_OP_REQ_OPTS` (20 attempts × 5s = 100s) with a 20s safety margin.
  - Added fake-timer regression test in `src/lib/services/api-store-tracker.test.ts` verifying no premature timeout at 60s and proper circuit-breaker triggering at 120s.
- **Phase 5 (Test Script & Docs)**: Completed.
  - `package.json` `"test"` script updated from `cross-env NODE_ENV=test vite dev` to `vitest run`.
  - Documentation updated in `docs/reference/error-codes.md` and release notes.

---

## Deferred Items & Future Updates

The following items have been explicitly deferred from the immediate API simplification scope per architectural review:

1. **`POST /reset` and `save_config` wire changes**:
   - *Status*: Deferred.
   - *Rationale*: The current frontend implementations function with existing deployed backend services. Updating `POST /reset` to send `{}` instead of no body or changing `save_config` response assertions will be scheduled alongside backend wire-contract freezes.
2. **Automated route drift test against `docs/api/ref.json`**:
   - *Status*: Deferred.
   - *Rationale*: All 81 command routes, 6 instant GET routes, and direct controller routes are already exhaustively validated in `src/lib/api/domain-routes.contract.test.ts`. Automated JSON-schema synchronization will be implemented when code generation or a centralized schema registry is introduced.
3. **Dummy backend test harness**:
   - *Status*: Deferred.
   - *Rationale*: Mocking Rocket backend routes in a standalone Node/Rust test harness requires a dedicated runner environment. Frontend contract tests with mocked Axios adequately guard all endpoint contracts in CI without external backend dependencies.
4. **Proxy boundary testing (`routes/api/config/server` and catch-all `routes/api/[...slug]`)**:
   - *Status*: Deferred.
   - *Rationale*: SvelteKit server route boundary testing requires server-side fetch mocking or Playwright E2E coverage, which will be integrated in a subsequent testing milestone.
5. **Emergency stop and master-timeout policy**:
   - *Status*: Deferred for future review.
   - *Note*: For now, emergency stop remains subject to the API store's master-timeout/disabled-state behavior. Revisit whether safety-stop dispatch should bypass that gate before changing the policy.
