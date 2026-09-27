# API Response Types

Core types for HTTP communication with the backend.

## BaseResponse

Every backend command response extends this interface. The polling pattern (`BaseApi.reqAndWait()`) checks `done` and `rslt` to determine command completion.

```ts
// src/lib/api/types/common.ts
interface BaseResponse {
  cmd_idx?: number;    // command tracking index
  rslt: number;        // uint16 result code, 0 = success
  done: boolean;       // true when command has completed
  timestamp?: number;  // Unix ms, present on instant query responses
  isStale?: boolean;   // true if data came from backend cache
}
```

Success requires `rslt === 0` and `done === true`. Any other combination indicates failure or in-progress state.

## ApiResponse\<T\>

Client-side wrapper returned by `BaseApi.request()`. This is not a backend type — it normalizes the Axios response.

```ts
interface ApiResponse<T> {
  success: boolean;   // true if HTTP request succeeded
  data?: T;           // deserialized response body
  error?: ApiError;   // present when success === false
}

interface ApiError {
  code: string;       // "NETWORK_ERROR", "404", "MASTER_TIMEOUT", etc.
  message: string;
  details?: unknown;
}
```

## Command Response Types

```ts
interface EcatCmdData extends BaseResponse {}

interface MotnCmdData extends BaseResponse {}

interface SwVersionResponse extends BaseResponse {
  version: string;
}

interface NumSlvsData extends BaseResponse {
  num_slaves: number;  // number of EtherCAT slaves detected
}

interface ApiInfo extends BaseResponse {
  message: string;
}

interface InterfacesData extends BaseResponse {
  interfaces: string[];
}

interface ConfigSaveData {
  config: unknown;     // full Controller config object
  file_name: string;   // empty string = overwrite current config
}

interface ServerConfig {
  address: string;
  port: string;
}

interface ServerConfigResponse {
  success: boolean;
  data?: ServerConfig;
  message?: string;
  error?: string;
}
```

## Supporting Types

```ts
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface ApiConfig {
  baseUrl: string;   // e.g. '/api'
  timeout: number;   // ms, default 5000
}

interface RequestOptions {
  timeout?: number;
  headers?: Record<string, string>;
  params?: Record<string, string>;
  [key: string]: unknown;
}
```
