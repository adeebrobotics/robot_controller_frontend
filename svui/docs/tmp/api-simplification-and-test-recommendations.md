# API simplification and test coverage recommendations

Scope: the frontend API client, API runtime composition, and the robot-controller routes documented in `docs/reference/server-api.md`, `docs/api/main.typ`, and `docs/api/ref.json`.

> **Status: FULLY IMPLEMENTED** (October 2026)  
> All recommendations have been completed: client layers consolidated into `ApiClient`, dead aliases removed, payload defaults cleaned, instant query cache unified via `InstantQueryCache`, and parameterized contract tests added covering all 81 command routes and direct routes.

## Summary

The current API is more modular than the former `BaseApi`/large `ServerApi`, but it also adds indirection. Much of the code growth is existing endpoint behavior relocated into domain files. The most valuable new behavior is the explicit command-polling implementation, normalized errors, cancellation, and UI request tracking. Keep those outcomes while reducing the number of wrappers and duplicate contracts.

The documented controller API comprises **81 asynchronous command endpoints**, **6 instant-query endpoints**, and **6 other controller routes**. Each asynchronous command has both a `POST /<endpoint>` start request and a `GET /<endpoint>/<cmd_idx>` poll request. The frontend also has a local SvelteKit `GET`/`POST /api/config/server` route for proxy target configuration; cover it separately from robot-controller routes.

## Recommendations

### Keep

- A single HTTP transport that owns base URL, timeout, JSON transport, and conversion of transport failures into a predictable error result.
- One command helper for the controller's POST-then-poll protocol. It should add the command fields, poll until completion, treat nonzero `rslt` as failure, and support timeout/cancellation.
- Domain grouping for the public API (`motion`, `control`, `system`, `telemetry`, `config`, and `workcell`). It makes the large endpoint surface easier to find without requiring a large inherited facade.
- A consistent success/failure response shape and per-command timeout settings where controller operations have materially different durations.
- Request logging/cancellation if the UI continues to expose those capabilities.

### Simplify

1. **Reduce client layers.** `HttpApiClient` → tracked HTTP client, `CommandClient` → tracked command client, `RobotApiClient`, then `ServerApi` is a long chain for this application. Prefer one transport/client with `get`, `post`, and `reqAndWait`, plus domain API modules that call it. Keep the Svelte store dependency at one outer tracking hook rather than maintaining separate HTTP and command tracking decorators.
2. **Choose one route/type contract.** `commands/endpoints.ts` is a detailed second registry alongside the endpoint methods and backend documentation. Keep it only if the endpoint-specific compile-time request/response checks are valuable enough to maintain. Otherwise use a typed `reqAndWait<T>(endpoint, payload)` and let domain methods specify their response type. In either case, test that the implemented route set matches the documented route set.
3. **Avoid payload duplication.** `CommandClient` writes `cmd_idx`, `rslt`, and `done` after spreading the caller payload, so those same fields in `DEFAULT_PAYLOADS` are overwritten. Keep defaults only for endpoint-specific values the backend actually requires (such as empty arrays), or construct those values next to the method that uses them.
4. **Remove unused surface area.** No in-repository callers were found for the telemetry SSE scaffold or several alias methods (`axisJog`, `groupJog`, `initEthercatNetwork`, `requestOpMode`, and snake-case telemetry aliases). Defer these until there is a consumer or a backend contract requiring them. `REQ_OP_TIMEOUT_MS` also has no in-repository caller.
5. **Avoid copied cache implementations.** The telemetry and CoE instant-query clients contain near-identical cache/fallback logic. Use one small helper if that behavior remains required, or remove it if callers should receive the live API error instead of stale data.
6. **Keep validation consistent.** Some motion methods validate axis indexes while neighboring methods do not. Either apply a shared boundary validator consistently or rely on backend validation and return its error; partial hand-written checks give an uneven contract.

### Suggested simple structure

```text
ApiClient
  get / post / reqAndWait
  error normalization + request tracking hook

domain API modules
  endpoint methods and request payload mapping

initServer()
  constructs ApiClient and the domain modules once
```

This retains the separation that helps maintainability while removing pass-through interfaces/decorators that do not add distinct behavior. Avoid a broad rewrite: first remove unused API surface and redundant layers, then preserve behavior with the tests below.

## Test plan

Use three levels of tests: focused unit tests for transport and polling behavior; parameterized domain contract tests for every documented route; and a Rust dummy-backend smoke/contract suite. Route tests should use mocked transport or the dummy backend, not send every command to a live robot.

### 1. HTTP transport and error behavior

- Base URL and default timeout are applied; per-request timeout, headers, query parameters, and abort signal are forwarded.
- Falsy bodies (`false`, `0`, empty string) are sent when provided; an omitted body remains omitted.
- Successful JSON and empty-body HTTP 200 responses are handled.
- HTTP status errors, network failures, setup errors, and cancellation are normalized with the status/details preserved when available.
- Verify that tracking records one ordinary HTTP operation and always closes it on success, failure, or cancellation.

### 2. Command protocol behavior

- `POST /<endpoint>` receives the supplied endpoint payload plus `cmd_idx`, `rslt: 0xffff`, and `done: false`; the generated ID is used for `GET /<endpoint>/<cmd_idx>`.
- A completed response with `done: true, rslt: 0` succeeds; a nonzero `rslt` becomes a hardware-command error.
- `done: false` continues polling; the configured attempt limit returns a timeout.
- POST failure stops before polling; poll failure returns its normalized error.
- Malformed response, invalid options, invalid payload, pre-aborted signal, and abort during delay or HTTP request all return the expected failure.
- Verify timeout policies for ordinary commands, motion, calibration, CoE, and `req_op` against the intended application/backend deadline.
- Track a command once as a logical operation, not once per internal poll. Cancellation must stop polling and unregister tracking.

**Current mismatch to resolve:** the working-tree default in `command-client.ts` is 100 attempts × 50 ms, while `command-client.test.ts` asserts 40 × 50 ms. Choose the intended budget, update the other side, and test the resulting timeout. The request/poll count is in addition to HTTP time spent on each request.

### 3. Every domain method maps to the documented route

Add a parameterized contract test for every command listed in the route inventory below. For each method, assert the exact endpoint string and payload keys/values passed to `reqAndWait` (including camelCase-to-snake_case conversions, indexes, optional/default values, and arrays). This verifies the frontend method-to-backend mapping without duplicating the command polling tests for all 81 endpoints.

Make the test fail if a documented command is missing from the API, if the API exposes an undocumented command unintentionally, or if request/response typing is inconsistent. Use `docs/api/ref.json` as the machine-readable route inventory where practical; do not create another independently maintained route list without a drift check.

### 4. Direct, configuration, and instant-query routes

- Direct controller routes: `GET /`, `GET /get_sw_release_version`, `POST /reset`, `GET /get_config`, `POST /save_config`, and `GET /get_config_files`.
- `saveConfig` sends exactly `{ config, file_name }`, with `''` for the active startup config, and succeeds on the documented bodyless HTTP 200 response. It must not send command fields (`cmd_idx`, `rslt`, `done`).
- `getSoftwareVersion` handles the documented string response and the frontend's normalized version result. `getNumberOfSlaves` handles the backend's documented field name and any retained compatibility alias.
- Instant GET routes use the right path parameters and do not use POST/poll: status, axis/group position, axis/group alarms, and CoE object info.
- If cache fallback remains, test fresh results, stale fallback, expiry, and uncached failure; otherwise test direct error propagation.
- Test local SvelteKit `GET /api/config/server` default/valid/invalid-cookie behavior and `POST /api/config/server` validation, cookie settings, and returned config. It is an explicit frontend route, not just another command routed through the catch-all proxy.
- Test the catch-all proxy separately for path/prefix, method, query, headers/body forwarding, backend status/body preservation, and connection failure.

### 5. Dummy-backend integration

Run a route smoke/contract suite against the Rust dummy backend to verify the documented paths and wire payloads agree with the real handlers. Cover every command's start and poll route with safe dummy fixtures where feasible; cover all direct and instant-query routes. Keep destructive or hardware-dependent verification out of a live-controller test run.

### Existing coverage gaps

There are focused tests for transport, command polling, configuration mapping, and `ServerApi` composition, but the domain clients do not yet have a complete route/payload contract suite. The current command tests cover the common polling flow rather than every command method. Add coverage at the method-to-route mapping layer rather than writing 81 copies of the same polling test.

## Documented route inventory for coverage

These are the command endpoint names documented in `docs/reference/server-api.md`. Each command requires both its start POST and command-index GET poll route.

| Domain | Command endpoints |
|---|---|
| Axis motion | `axis_move_pos`, `axis_move_vel`, `axis_move_rel`, `axis_motion_done`, `axis_quick_stop`, `axis_move_home`, `axis_sleep`, `axis_set_spd_prcn`, `axis_get_spd_prcn` |
| Group motion | `group_move_pos`, `group_move_rel`, `group_motion_done`, `group_get_bgn_pos`, `group_quick_stop`, `group_move_home`, `group_sleep`, `group_set_spd_prcn`, `group_get_spd_prcn` |
| Axis/group control | `axis_servo_on`, `axis_servo_off`, `group_servo_on`, `group_servo_off`, `axis_clear_alarms`, `axis_get_alarms`, `group_clear_alarms`, `group_get_alarms`, `clear_alarms`, `axis_zero`, `group_zero`, `axis_write_dig_out`, `axis_read_dig_in`, `group_write_dig_out`, `group_end_eff_engage`, `group_end_eff_eject`, `group_end_eff_clear`, `emergency_stop` |
| Network and EtherCAT | `init_network`, `init_axes`, `req_preop`, `req_op`, `get_interfaces`, `get_number_of_slaves`, `coe_wr_u8`, `coe_rd_u8`, `coe_wr_u16`, `coe_rd_u16`, `coe_wr_u32`, `coe_rd_u32`, `set_cia402_op_mode`, `get_number_of_coe_objects`, `get_coe_object_info` |
| Position commands | `axis_get_curr_pos`, `group_get_curr_pos` |
| Conveyor, vision, and container | `conv_set_spd`, `conv_get_spd`, `conv_calibrate_pos`, `cont_calibrate_pos`, `conv_cam_calibrate_pos`, `cont_cam_calibrate_pos`, `group_conv_intercept_pickup`, `group_conv_intercept_dropoff`, `group_conv_descend`, `group_conv_track_pickup`, `group_conv_track_dropoff`, `group_conv_ascend`, `group_conv_pickup`, `group_conv_dropoff`, `group_cont_intercept_dropoff`, `group_cont_intercept_pickup`, `group_cont_intercept_pickup_idx`, `group_cont_descend`, `group_cont_track_dropoff`, `group_cont_track_pickup`, `group_cont_ascend`, `group_cont_dropoff`, `group_cont_pickup`, `group_cont_pickup_idx`, `cont_set_empty`, `cont_set_full`, `cont_not_empty`, `cont_not_full` |

Documented instant GETs:

- `GET /get_status_inst`
- `GET /axis_get_curr_pos_inst/{axisIdx}`
- `GET /group_get_curr_pos_inst/{groupIdx}`
- `GET /axis_get_alarms_inst/{axisIdx}`
- `GET /group_get_alarms_inst/{groupIdx}`
- `GET /get_coe_object_info_inst/{slvIdx}/{objIdx}/{subIndex}`

The documented API explicitly says there is **no** `POST /load_config`; do not add it to route-coverage expectations until the backend implements it and the API docs are updated.

## Documentation follow-up

Keep `docs/reference/server-api.md`, `docs/api/main.typ`, and `docs/api/ref.json` aligned with the backend route implementation. `docs/reference/api-types.md` still describes the older `BaseApi` and response contract; update that reference if the simpler client/API shape is adopted. Clarify that `/config/server` is handled by the frontend SvelteKit route in this app so it is not mistaken for a request that must pass through the robot backend proxy.
