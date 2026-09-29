# API Refactor Follow-ups

This register records intentional API changes from the transport/command/tracking separation that may require migration outside the current application source tree.

## Compatibility review

- [ ] Find external or downstream imports of `BaseApi`; replace them with `HttpApiClient`, `RobotApiClient`, or an injected `HttpApi`/`RobotApi` contract as appropriate.
- [ ] Review callers that relied on `ServerApi` inheriting `get`, `post`, `request`, `reqAndWait`, or `config`. `ServerApi` is now a composed domain facade and does not expose generic transport operations through inheritance.
- [ ] Migrate imports of `initServer`, `getServerInstance`, and `getServer` from `api/server` to `services/api-runtime`.
- [ ] Migrate configuration workflow imports from `api/config` to `services/configuration.service`.
- [ ] Migrate external uses of the removed `RequestOptions` type to `HttpRequestOptions` or `CommandOptions`.
- [ ] Migrate external uses of the removed `ApiResult<T>` alias to the canonical `ApiResponse<T>` result type.
- [ ] Migrate callers of `BaseApi.handleError()` to `normalizeApiError()` where direct error normalization is needed.
- [ ] Migrate external uses of `apiStore.waitClearVersion` to `AbortSignal` cancellation / `clearWaiting()`.
- [ ] Check consumers of `ApiResponse<T>` against its discriminated success/failure branches. Successful responses always carry `data`; failures carry `error` and no response data.
- [ ] Review any direct construction of domain API classes. Constructors now accept the operation interfaces they need rather than `BaseApi`.

## Documentation and integration

- [ ] Update public API documentation and examples after downstream compatibility requirements are known.
- [ ] Confirm runtime cancellation behavior with the robot backend and desktop WebView targets.
- [ ] Revisit command timeout policy against backend request latency and the API-store master timeout.
