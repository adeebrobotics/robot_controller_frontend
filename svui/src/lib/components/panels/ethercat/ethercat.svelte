<!-- src/lib/components/panels/ethercat/ethercat.svelte -->

<script lang="ts" context="module">
  import { writable } from 'svelte/store';

  export type CoeRow = {
    key: string; // `${objIdx}:${index}:${subIndex}`
    objIdx: number;
    index: number;
    subIndex: number;
    indexText: string;
    name: string;
    access: string;
    baseDataType: string;
  };

  export type CoeParentRow = CoeRow & {
    elements: number;
    hasChildren: boolean;

    children: CoeRow[];
    childrenLoaded: boolean;
    childrenLoading: boolean;
    childrenError: string | null;
  };

  export type SlaveCache = {
    // Metadata cache (table structure)
    parents: CoeParentRow[];
    expanded: Set<string>;

    // Values cache (updated frequently)
    values: Map<string, string>;
    valueVersion: number;

    // Metadata paging state (load table gradually)
    metaTotal: number;
    metaCursorObjIdx: number; // next objIdx to try
    metaDone: boolean;

    // Single-flight guards
    metaCountPromise: Promise<void> | null;
    buildPromise: Promise<void> | null;
    childrenPromises: Map<string, Promise<void>>;
  };

  const COE_CACHE = new Map<number, SlaveCache>();
  export const coeCacheStore = writable(COE_CACHE);

  export function notifyCoeCacheChanged() {
    coeCacheStore.set(COE_CACHE);
  }

  export function getOrCreateCache(slvIdx: number): SlaveCache {
    let c = COE_CACHE.get(slvIdx);
    if (!c) {
      c = {
        parents: [],
        expanded: new Set<string>(),
        values: new Map<string, string>(),
        valueVersion: 0,

        metaTotal: 0,
        metaCursorObjIdx: 0,
        metaDone: false,

        metaCountPromise: null,
        buildPromise: null,
        childrenPromises: new Map<string, Promise<void>>()
      };
      COE_CACHE.set(slvIdx, c);
      notifyCoeCacheChanged();
    } else {
      c.parents = c.parents ?? [];
      c.expanded = c.expanded ?? new Set<string>();
      c.values = c.values ?? new Map<string, string>();
      c.valueVersion = c.valueVersion ?? 0;

      c.metaTotal = c.metaTotal ?? 0;
      c.metaCursorObjIdx = c.metaCursorObjIdx ?? 0;
      c.metaDone = c.metaDone ?? false;

      c.metaCountPromise = c.metaCountPromise ?? null;
      c.buildPromise = c.buildPromise ?? null;
      c.childrenPromises = c.childrenPromises ?? new Map<string, Promise<void>>();
    }
    return c;
  }
</script>

<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { getServerInstance } from '$lib/api/server';
  import CoeValueDialog from '$lib/components/CoeValueDialog.svelte';

  const META_TIMEOUT_MS = 20000;
  const READ_TIMEOUT_MS = 5000;
  const WRITE_TIMEOUT_MS = 5000;

  const META_RETRIES = 2;
  const META_BACKOFF_MS = 200;

  // Tuning knobs (kept conservative)
  let BUILD_PARALLEL = 4;
  let CHILDREN_PARALLEL = 2;
  let REFRESH_PARALLEL = 2;

  let REQUEST_SPACING_MS = 20;
  const BUSY_BACKOFF_MS = 800;

  // UI/layout constants
  const ROW_PX = 32; // matches "h-8" rows in the table
  const PREFETCH_WINDOWS = 1; // load 1 extra window ahead when near bottom

  const DROP_INDEX_ZERO = true;

  // =========================
  // Slaves UI state
  // =========================
  let slaveIdx = 0;
  let slaveCount = 0;
  let slaveList: number[] = [];
$: {
    // This watches slaveCount. If it is 0, slaveList becomes empty [].
    if (slaveCount <= 0) {
      slaveList = [];
    } else {
      // If slaveCount is 2, slaveList becomes [0, 1]
      if (slaveList.length !== slaveCount) {
        slaveList = Array.from({ length: slaveCount }, (_, i) => i);
      }
    }
  }
  // =========================
  // Active slave (from cache)
  // =========================
  let parents: CoeParentRow[] = [];
  let expanded = new Set<string>();

  let values = new Map<string, string>();
  let valueVersion = 0;

  let isLoading = false;
  let loadError: string | null = null;

  let buildDone = false;
  let buildTotal = 0;
  let buildProgress = 0;

  let isRefreshing = false;
  let refreshError: string | null = null;

  // =========================
  // Auto Update (UI requirement)
  // - Keep the pill toggle style
  // - Default enabled (ON)
  // - Must NOT read all objects; only the visible window
  // =========================
  let autoUpdateEnabled = true;
  const AUTO_UPDATE_INTERVAL_MS = 1000;
  let autoTimer: ReturnType<typeof setInterval> | null = null;

  let destroyed = false;
  let sessionToken = 0;

  function bumpSession() {
    sessionToken++;
  }

  // =========================
  // Dialog
  // =========================
  let dialogOpen = false;
  let editingRow: CoeRow | null = null;

  // Keep null in production; useful for quick display testing
  const DIALOG_TYPE_OVERRIDE: string | null = null;

  function isWritable(access: string | null | undefined): boolean {
    const a = (access || '').toUpperCase();
    return a.includes('W') || a.includes('WRITE') || a === 'RW';
  }

  function openEdit(row: CoeRow) {
    if (!isWritable(row.access)) return;
    editingRow = row;
    dialogOpen = true;
  }

  function closeDialog() {
    dialogOpen = false;
    editingRow = null;
  }

  // =========================
  // DOM refs / viewport sizing
  // =========================
  let tableScrollEl: HTMLDivElement | null = null;

  // Computed window size (how many rows fit in the visible area)
  let windowRows = 25;

  function computeWindowRows() {
    if (!tableScrollEl) return;
    const h = tableScrollEl.clientHeight || 0;
    // Small buffer avoids frequent paging when scrollbar appears
    const fit = Math.max(5, Math.floor(h / ROW_PX));
    windowRows = fit;
  }

  // =========================
  // Flatten visible rows for "visible window only" reads
  // =========================
  function getFlatRows(): CoeRow[] {
    const out: CoeRow[] = [];
    for (const p of parents) {
      out.push(p);
      if (expanded.has(p.key) && p.childrenLoaded && p.children.length > 0) out.push(...p.children);
    }
    return out;
  }

  function getVisibleRange(rowsCount: number): { start: number; end: number } {
    if (!tableScrollEl) return { start: 0, end: Math.max(0, rowsCount - 1) };

    const top = tableScrollEl.scrollTop || 0;
    const viewH = tableScrollEl.clientHeight || 0;

    // Include a small buffer so values update smoothly while scrolling
    const buffer = 3;

    const start = Math.max(0, Math.floor(top / ROW_PX) - buffer);
    const end = Math.min(Math.max(0, rowsCount - 1), Math.ceil((top + viewH) / ROW_PX) + buffer);

    return { start, end };
  }

  // =========================
  // Utilities
  // =========================
  async function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    });

    try {
      return await Promise.race([p, timeout]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function delay(ms: number) {
    return new Promise((r) => setTimeout(r, ms));
  }

  function isBusyErrorText(msg: string): boolean {
    const m = msg.toLowerCase();
    return (
      m.includes('busy') ||
      m.includes('503') ||
      m.includes('disabled') ||
      m.includes('rejecting request') ||
      m.includes('no recent cache') ||
      m.includes('master timeout')
    );
  }

  function isNotReady(resp: any): boolean {
    return resp?.done === false || resp?.data?.done === false;
  }

  async function withRetry<T>(fn: () => Promise<T>, label: string, retries: number, backoffMs: number): Promise<T> {
    let lastErr: unknown = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await fn();
      } catch (e) {
        lastErr = e;
        if (attempt >= retries) break;

        const wait = isBusyErrorText(String(e)) ? BUSY_BACKOFF_MS : backoffMs * (attempt + 1);

        if (isBusyErrorText(String(e))) {
          // Backend pressure control: slow down and reduce concurrency when "busy" signals appear.
          REQUEST_SPACING_MS = Math.min(60, REQUEST_SPACING_MS + 10);
          BUILD_PARALLEL = Math.max(2, Math.floor(BUILD_PARALLEL * 0.75));
          CHILDREN_PARALLEL = Math.max(1, Math.floor(CHILDREN_PARALLEL * 0.75));
          REFRESH_PARALLEL = Math.max(1, Math.floor(REFRESH_PARALLEL * 0.75));
        }

        await delay(wait);
      }
    }

    if (lastErr instanceof Error) throw lastErr;
    throw new Error(`${label} failed`);
  }

  function formatIndex(index: number, sub: number) {
    const base = `0x${index.toString(16).toUpperCase().padStart(4, '0')}`;
    return sub === 0 ? base : `${base}:${sub.toString(16).toUpperCase().padStart(2, '0')}`;
  }

  function pickObjectPayload(resp: any) {
    const d = resp?.data;
    if (d && typeof d === 'object' && Object.keys(d).length) return d;
    return resp ?? {};
  }

  function extractVal(resp: any) {
    return resp?.data?.val ?? resp?.data?.value ?? resp?.val ?? resp?.value ?? null;
  }

  function toNumber(v: any, fallback = 0) {
    if (v === null || v === undefined) return fallback;
    if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
    if (typeof v === 'string') {
      const s = v.trim();
      if (!s) return fallback;
      if (s.startsWith('0x') || s.startsWith('0X')) {
        const n = parseInt(s, 16);
        return Number.isFinite(n) ? n : fallback;
      }
      const n = parseInt(s, 10);
      return Number.isFinite(n) ? n : fallback;
    }
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function shouldDropIndex(index: number): boolean {
    if (!DROP_INDEX_ZERO) return false;
    // Drop index 0x0000 (and invalid markers if needed)
    return index === 0 || index === 0xffff;
  }

  function isMetaEmpty(o: any): boolean {
    const name = String(o?.name ?? '').trim();
    const access = String(o?.access ?? '').trim();
    const base = String(o?.base_data_type ?? '').trim();
    return !name && !access && !base;
  }

  // =========================
  // Backend busy cooldown (prevents request spam + warnings)
  // =========================
  const BUSY_COOLDOWN_MS = 1500;
  let busyUntilMs = 0;
  let busyResumeTimer: ReturnType<typeof setTimeout> | null = null;

  function isBackendInCooldown(): boolean {
    return Date.now() < busyUntilMs;
  }

  function markBackendBusy(msg: string) {
    if (!isBusyErrorText(msg)) return;

    // Enter a short cooldown window to avoid spamming the backend.
    busyUntilMs = Math.max(busyUntilMs, Date.now() + BUSY_COOLDOWN_MS);

    // Pause auto-update briefly, then resume.
    if (autoUpdateEnabled) {
      stopAutoUpdate();

      if (busyResumeTimer) clearTimeout(busyResumeTimer);
      busyResumeTimer = setTimeout(() => {
        if (destroyed) return;
        if (!autoUpdateEnabled) return;
        startAutoUpdate();
      }, BUSY_COOLDOWN_MS);
    }
  }

  // =========================
  // Value formatting (signed/unsigned display)
  // =========================
  function normType(t: string) {
    return (t || '').trim().toUpperCase();
  }

  function isSignedType(t: string | null | undefined): boolean {
    const x = (t || '').trim().toUpperCase();
    if (!x) return false;

    if (x.startsWith('U')) return false;
    if (x === 'USINT' || x === 'UINT' || x === 'UDINT' || x === 'ULINT') return false;

    if (x.startsWith('S')) return true;
    if (x === 'INT' || x === 'SINT' || x === 'DINT' || x === 'LINT') return true;

    if (/^I(8|16|32|64)$/.test(x)) return true;
    if (x.includes('SIGNED')) return true;

    return false;
  }
function bitsFromTypeAny(t: string): number | null {
  const x = (t || '').trim().toUpperCase();

  if (x.includes('64')) return 64;
  if (x.includes('32')) return 32;
  if (x.includes('16')) return 16;
  if (x.includes('8')) return 8;

  const m = x.match(/(\d{1,3})/);
  if (m) {
    const b = parseInt(m[1], 10);
    if (Number.isFinite(b) && b > 0 && b <= 256) return b;
  }

  return null; 
}

function toSignedDecStringAny(u: bigint, bits: number): string {
  if (bits <= 0) return u.toString();
  const signBit = 1n << BigInt(bits - 1);
  const mod = 1n << BigInt(bits);
  const signed = (u & signBit) !== 0n ? (u - mod) : u;
  return signed.toString();
}

function toHexFixedAny(u: bigint, bits: number): string {
  const digits = Math.max(1, Math.ceil(bits / 4));
  const masked = bits >= 64 ? u : (u & ((1n << BigInt(bits)) - 1n));
  return `0x${masked.toString(16).toUpperCase().padStart(digits, '0')}`;
}

function formatValueForRow(row: CoeRow, rawText: string): string {
  if (rawText === null || rawText === undefined) return '--';
  const txt = String(rawText).trim();
  if (!txt || txt === '—' || txt === '--') return '--';

  const t = normType(row.baseDataType);

  const bits = bitsFromTypeAny(t);
  if (bits === null) return txt;

  const signed = isSignedType(t);

  let n: bigint;
  try {
    if (/^0x/i.test(txt)) n = BigInt(txt);
    else n = BigInt(toNumber(txt, NaN));
  } catch {
    return txt;
  }

  const mask = bits >= 64 ? ((1n << 64n) - 1n) : ((1n << BigInt(bits)) - 1n);
  const u = n & mask;
  if (!signed) return `0x${u.toString(16).toUpperCase()}`;

  return toSignedDecStringAny(u, bits);
}

  async function mapLimit<T, R>(items: readonly T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
    const out: R[] = new Array(items.length);
    let i = 0;

    const workers = new Array(Math.min(limit, items.length)).fill(0).map(async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx], idx);
        if (REQUEST_SPACING_MS > 0) await delay(REQUEST_SPACING_MS);
      }
    });

    await Promise.all(workers);
    return out;
  }

  // =========================
  // Slaves list
  // =========================
  async function loadSlaveCount() {
    try {
      const server = getServerInstance();

      // Try common method names safely
      const fn = (server as any).getNumberOfSlaves ?? (server as any).get_number_of_slaves ?? (server as any).getSlaveCount;

      if (!fn) {
        slaveCount = 0;
        slaveList = [];
        return;
      }

      const resp = await withTimeout(Promise.resolve(fn.call(server)), 8000, 'getNumberOfSlaves');
      const n =
        typeof resp?.data === 'number'
          ? resp.data
          : typeof resp === 'number'
            ? resp
            : toNumber(resp?.data?.count ?? resp?.data?.num_slaves ?? resp?.count ?? resp?.num_slaves, 0);

      if (n > 0) {
        slaveCount = n;
        slaveList = Array.from({ length: slaveCount }, (_, i) => i);
        
        // Keep selected slave valid
        if (slaveIdx >= slaveCount) switchSlave(0);
      } else {
        slaveCount = 0;
        slaveList = [];
      }
    } catch (e) {
      // If error (laptop not connected / master down), show "No slave found"
      slaveCount = 0;
      slaveList = [];
    }
  }

  // =========================
  // Slave switching
  // =========================
  function switchSlave(newSlaveIdx: number) {
    if (newSlaveIdx === slaveIdx) return;

    stopAutoUpdate();
    bumpSession();

    slaveIdx = newSlaveIdx;

    const c = getOrCreateCache(slaveIdx);
    parents = c.parents;
    expanded = new Set(c.expanded);
    values = c.values;
    valueVersion = c.valueVersion;

    isLoading = false;
    loadError = null;

    buildDone = c.parents.length > 0;
    buildTotal = c.metaTotal || c.parents.length;
    buildProgress = c.parents.length;

    isRefreshing = false;
    refreshError = null;

    closeDialog();

    // Always recompute window size on slave change (same table viewport, different data)
    computeWindowRows();

    // Load first window for this slave (table builds gradually and stays cached)
    void ensureInitialWindowLoaded(slaveIdx);

    // Auto-update reads visible window only
    if (autoUpdateEnabled) startAutoUpdate();
  }

  // =========================
  // Metadata: get total objects once
  // =========================
  async function ensureMetaCountLoaded(slvIdx: number) {
    const c = getOrCreateCache(slvIdx);

    if (c.metaTotal > 0 || c.metaDone) return;
    if (c.metaCountPromise) {
      await c.metaCountPromise;
      return;
    }

    const mySession = sessionToken;

    c.metaCountPromise = (async () => {
      try {
        const server = getServerInstance();

        const n = await withRetry(
          () => withTimeout(server.getNumberOfCoeObjects(slvIdx), META_TIMEOUT_MS, 'getNumberOfCoeObjects'),
          'getNumberOfCoeObjects',
          META_RETRIES,
          META_BACKOFF_MS
        );

        if (destroyed || mySession !== sessionToken) return;
        if (!n?.success || isNotReady(n)) throw new Error('CoE metadata not ready (done=false).');

        const numObjects = typeof n?.data === 'number' ? n.data : toNumber(n?.data?.num_objects, 0);
        if (!Number.isFinite(numObjects) || numObjects <= 0) throw new Error('No CoE objects returned.');

        c.metaTotal = numObjects;
        buildTotal = numObjects;
        notifyCoeCacheChanged();
      } catch (e) {
        if (destroyed || mySession !== sessionToken) return;
        const msg = e instanceof Error ? e.message : String(e);
        markBackendBusy(msg);
        loadError = msg;
      }
    })();

    try {
      await c.metaCountPromise;
    } finally {
      c.metaCountPromise = null;
    }
  }

  // =========================
  // Metadata: load "window" of parent rows (incremental)
  // =========================
  async function loadMoreParentsWindow(slvIdx: number, targetNewRows: number) {
    const c = getOrCreateCache(slvIdx);

    // Prevent concurrent metadata paging per slave
    if (c.buildPromise) {
      await c.buildPromise;
      return;
    }

    // Do not hit backend while it is in cooldown.
    if (isBackendInCooldown()) return;

    const mySession = sessionToken;

    c.buildPromise = (async () => {
      try {
        await ensureMetaCountLoaded(slvIdx);
        if (destroyed || mySession !== sessionToken) return;

        if (c.metaDone) return;

        isLoading = true;
        loadError = null;

        // Gentle defaults when paging
        BUILD_PARALLEL = 4;
        CHILDREN_PARALLEL = 2;
        REFRESH_PARALLEL = 2;
        REQUEST_SPACING_MS = 20;

        // Build until we collected "targetNewRows" valid rows OR we reach metaTotal.
        const server = getServerInstance();

        const endCursor = c.metaTotal;
        if (!Number.isFinite(endCursor) || endCursor <= 0) {
          c.metaDone = true;
          return;
        }

        let added = 0;

        while (c.metaCursorObjIdx < endCursor && added < targetNewRows) {
          if (destroyed || mySession !== sessionToken) return;

          // Stop paging if backend is in cooldown (prevents spam).
          if (isBackendInCooldown()) return;

          const batchStart = c.metaCursorObjIdx;
          const batchEnd = Math.min(endCursor, batchStart + BUILD_PARALLEL);

          const objIdxBatch = Array.from({ length: batchEnd - batchStart }, (_, i) => batchStart + i);
          c.metaCursorObjIdx = batchEnd;

          const results = await mapLimit(objIdxBatch, BUILD_PARALLEL, async (objIdx) => {
            try {
              const info0 = await withRetry(
                () =>
                  withTimeout(server.getCoeObjectInfoInst(slvIdx, objIdx, 0), META_TIMEOUT_MS, `getCoeObjectInfoInst(${objIdx},0)`),
                `getCoeObjectInfoInst(${objIdx},0)`,
                META_RETRIES,
                META_BACKOFF_MS
              );

              if (!info0?.success || isNotReady(info0)) return null;

              const o: any = pickObjectPayload(info0);
              const idxNum = toNumber(o.index, NaN);
              if (!Number.isFinite(idxNum)) return null;

              if (shouldDropIndex(idxNum)) return null;
              if (isMetaEmpty(o)) return null;

              const elements = toNumber(o.elements, 0);

              const row: CoeParentRow = {
                key: `${objIdx}:${idxNum}:0`,
                objIdx,
                index: idxNum,
                subIndex: 0,
                indexText: formatIndex(idxNum, 0),
                name: o.name ?? '',
                access: o.access ?? '',
                baseDataType: o.base_data_type ?? '',
                elements,
                hasChildren: elements > 1,
                children: [],
                childrenLoaded: false,
                childrenLoading: false,
                childrenError: null
              };

              return row;
            } catch (e) {
              // Swallow individual object failures; cooldown is handled at higher levels.
              const msg = e instanceof Error ? e.message : String(e);
              markBackendBusy(msg);
              return null;
            }
          });

          if (destroyed || mySession !== sessionToken) return;

          const newRows: CoeParentRow[] = [];
          for (const r of results) if (r) newRows.push(r);

          if (newRows.length > 0) {
            // Table structure is appended once; values are updated later.
            c.parents = [...c.parents, ...newRows].sort((a, b) => a.index - b.index);
            parents = c.parents;

            // Seed default values; actual reads happen separately (visible window only).
            for (const r of newRows) {
              if (!c.values.has(r.key)) c.values.set(r.key, '--');
            }

            c.valueVersion++;
            values = c.values;
            valueVersion = c.valueVersion;

            buildProgress = c.parents.length;
            buildDone = true;

            notifyCoeCacheChanged();

            added += newRows.length;
          } else {
            buildProgress = c.parents.length;
            buildDone = true;
          }

          // Yield to UI
          await delay(0);
        }

        if (c.metaCursorObjIdx >= endCursor) c.metaDone = true;
      } catch (e) {
        if (destroyed || mySession !== sessionToken) return;
        const msg = e instanceof Error ? e.message : String(e);
        markBackendBusy(msg);
        loadError = msg;
      } finally {
        if (destroyed || mySession !== sessionToken) return;
        isLoading = false;
      }
    })();

    try {
      await c.buildPromise;
    } finally {
      c.buildPromise = null;
    }
  }

  async function ensureInitialWindowLoaded(slvIdx: number) {
    const mySession = sessionToken;

    computeWindowRows();

    const target = windowRows;
    const c = getOrCreateCache(slvIdx);

    if (c.parents.length >= target) {
      parents = c.parents;
      expanded = new Set(c.expanded);
      values = c.values;
      valueVersion = c.valueVersion;

      buildDone = true;
      buildProgress = c.parents.length;
      buildTotal = c.metaTotal || c.parents.length;

      // Auto Update is ON by default: immediately read values for the visible window.
      if (autoUpdateEnabled) void refreshVisibleValuesOnce();
      return;
    }

    await loadMoreParentsWindow(slvIdx, target - c.parents.length);

    if (destroyed || mySession !== sessionToken) return;

    // Immediately read values for the currently visible window (no user action required)
    if (autoUpdateEnabled) void refreshVisibleValuesOnce();
  }

  // =========================
  // Read / Refresh (visible window only)
  // =========================
  async function readRowValue(server: any, slvIdx: number, row: CoeRow): Promise<string> {
  const t = normType(row.baseDataType);

  const bits = bitsFromTypeAny(t) ?? 32; 

  let resp: any;
  try {
    if (bits <= 8) {
      resp = await withTimeout(server.coeReadU8(slvIdx, row.index, row.subIndex), READ_TIMEOUT_MS, 'coeReadU8');
    } else if (bits <= 16) {
      resp = await withTimeout(server.coeReadU16(slvIdx, row.index, row.subIndex), READ_TIMEOUT_MS, 'coeReadU16');
    } else {
      resp = await withTimeout(server.coeReadU32(slvIdx, row.index, row.subIndex), READ_TIMEOUT_MS, 'coeReadU32');
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (isBusyErrorText(msg)) throw new Error(msg);
    return '--';
  }

  if (!resp?.success) return '--';
  if (isNotReady(resp)) return '--';

  const v = extractVal(resp);
  return v === null || v === undefined ? '--' : String(v);
}


  async function refreshVisibleValuesOnce() {
    if (isRefreshing) return;
    if (parents.length === 0) return;
    if (isLoading) return;

    // Do not hit backend while it is in cooldown.
    if (isBackendInCooldown()) return;

    const mySession = sessionToken;

    isRefreshing = true;
    refreshError = null;

    try {
      const server = getServerInstance();
      const c = getOrCreateCache(slaveIdx);

      const flat = getFlatRows();
      if (flat.length === 0) return;

      const { start, end } = getVisibleRange(flat.length);
      const rowsToRead = flat.slice(start, end + 1);

      try {
        await mapLimit(rowsToRead, REFRESH_PARALLEL, async (row) => {
          if (destroyed || mySession !== sessionToken) return;
          const raw = await readRowValue(server, slaveIdx, row);
          const display = formatValueForRow(row, raw);
          c.values.set(row.key, display);
        });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        markBackendBusy(msg);
        refreshError = `Backend busy/disabled while reading: ${msg}`;
      }

      if (destroyed || mySession !== sessionToken) return;

      c.valueVersion++;
      valueVersion = c.valueVersion;
      values = c.values;
    } catch (e) {
      if (destroyed || mySession !== sessionToken) return;
      const msg = e instanceof Error ? e.message : String(e);
      markBackendBusy(msg);
      refreshError = msg;
    } finally {
      if (destroyed || mySession !== sessionToken) return;
      isRefreshing = false;
    }
  }

  // =========================
  // Children (lazy load per parent)
  // =========================
  async function ensureChildrenLoaded(parentKey: string) {
    const p = parents.find((x) => x.key === parentKey);
    if (!p || !p.hasChildren || p.childrenLoaded || p.childrenLoading) return;

    // Do not hit backend while it is in cooldown.
    if (isBackendInCooldown()) return;

    const c = getOrCreateCache(slaveIdx);

    const existing = c.childrenPromises.get(parentKey);
    if (existing) {
      await existing;
      return;
    }

    const mySession = sessionToken;

    // Mark loading without rebuilding the table structure
    parents = parents.map((x) => (x.key === parentKey ? { ...x, childrenLoading: true, childrenError: null } : x));
    c.parents = parents;
    notifyCoeCacheChanged();

    const promise = (async () => {
      try {
        const server = getServerInstance();
        const subIdxList = Array.from({ length: Math.max(0, p.elements - 1) }, (_, i) => i + 1);

        const results = await mapLimit(subIdxList, CHILDREN_PARALLEL, async (si) => {
          try {
            if (destroyed || mySession !== sessionToken) return null;

            // Stop child loads if backend is in cooldown (prevents spam).
            if (isBackendInCooldown()) return null;

            const sub = await withRetry(
              () =>
                withTimeout(server.getCoeObjectInfoInst(slaveIdx, p.objIdx, si), META_TIMEOUT_MS, `getCoeObjectInfoInst(${p.objIdx},${si})`),
              `getCoeObjectInfoInst(${p.objIdx},${si})`,
              META_RETRIES,
              META_BACKOFF_MS
            );

            if (!sub?.success || isNotReady(sub)) return null;

            const s: any = pickObjectPayload(sub);
            const idxNum = toNumber(s.index, NaN);
            if (!Number.isFinite(idxNum) || shouldDropIndex(idxNum) || isMetaEmpty(s)) return null;

            return {
              key: `${p.objIdx}:${p.index}:${si}`,
              objIdx: p.objIdx,
              index: p.index,
              subIndex: si,
              indexText: formatIndex(p.index, si),
              name: s.name ?? '',
              access: s.access ?? '',
              baseDataType: s.base_data_type ?? ''
            } as CoeRow;
          } catch (e) {
            const msg = e instanceof Error ? e.message : String(e);
            markBackendBusy(msg);
            return null;
          }
        });

        if (destroyed || mySession !== sessionToken) return;

        const children: CoeRow[] = [];
        for (const r of results) if (r) children.push(r);

        for (const ch of children) {
         if (!c.values.has(ch.key)) c.values.set(ch.key, '--');
        }

        parents = parents.map((x) =>
          x.key === parentKey ? { ...x, children, childrenLoaded: true, childrenLoading: false, childrenError: null } : x
        );

        c.parents = parents;
        notifyCoeCacheChanged();

        // Auto Update ON: immediately read visible window (children may now be visible)
        if (autoUpdateEnabled && expanded.has(parentKey)) void refreshVisibleValuesOnce();
      } catch (e) {
        if (destroyed || mySession !== sessionToken) return;

        const msg = e instanceof Error ? e.message : String(e);
        markBackendBusy(msg);

        parents = parents.map((x) =>
          x.key === parentKey ? { ...x, childrenLoading: false, childrenLoaded: false, childrenError: msg } : x
        );

        c.parents = parents;
        notifyCoeCacheChanged();
      }
    })();

    c.childrenPromises.set(parentKey, promise);
    try {
      await promise;
    } finally {
      c.childrenPromises.delete(parentKey);
    }
  }

  async function onToggle(parentKey: string) {
    if (expanded.has(parentKey)) {
      expanded.delete(parentKey);
      expanded = new Set(expanded);

      const c = getOrCreateCache(slaveIdx);
      c.expanded = new Set(expanded);
      notifyCoeCacheChanged();

      // Rows shift after collapsing; refresh visible values to match the new viewport.
      if (autoUpdateEnabled) void refreshVisibleValuesOnce();
      return;
    }

    await ensureChildrenLoaded(parentKey);

    expanded.add(parentKey);
    expanded = new Set(expanded);

    const c = getOrCreateCache(slaveIdx);
    c.expanded = new Set(expanded);
    notifyCoeCacheChanged();

    // Auto Update ON: read values for the visible window immediately.
    if (autoUpdateEnabled) void refreshVisibleValuesOnce();
  }

  // =========================
  // Auto Update control (interval)
  // =========================
  function stopAutoUpdate() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  function startAutoUpdate() {
    stopAutoUpdate();

    autoTimer = setInterval(() => {
      if (!autoUpdateEnabled) return;
      if (destroyed) return;
      if (isLoading) return;
      if (parents.length === 0) return;

      // Visible-window only (never read the full table)
      void refreshVisibleValuesOnce();
    }, AUTO_UPDATE_INTERVAL_MS);
  }

  function toggleAutoUpdate() {
    autoUpdateEnabled = !autoUpdateEnabled;

    if (autoUpdateEnabled) {
      // Immediately read visible values when enabling
      void refreshVisibleValuesOnce();
      startAutoUpdate();
    } else {
      stopAutoUpdate();
    }
  }

  // =========================
  // Scroll handling (reduced request pressure)
  // - Debounce refresh while scrolling
  // - Single-flight load-more requests
  // =========================
  let scrollTicking = false;
  let refreshDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  let scrollLoadPromise: Promise<void> | null = null;

  function scheduleRefreshAfterScroll() {
    if (!autoUpdateEnabled) return;

    // Debounce refresh while user is scrolling to prevent request spam.
    if (refreshDebounceTimer) clearTimeout(refreshDebounceTimer);
    refreshDebounceTimer = setTimeout(() => {
      if (destroyed) return;
      void refreshVisibleValuesOnce();
    }, 150);
  }

  async function onTableScroll() {
    if (!tableScrollEl) return;
    if (scrollTicking) return;
    scrollTicking = true;

    requestAnimationFrame(() => {
      scrollTicking = false;
      if (destroyed) return;

      // Debounced visible-window refresh (keeps UI responsive without spamming backend).
      scheduleRefreshAfterScroll();

      // Do not load/refresh while backend is in cooldown.
      if (isBackendInCooldown()) return;

      const el = tableScrollEl!;
      const nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - ROW_PX * windowRows * PREFETCH_WINDOWS;

      // Single-flight: do not stack multiple load-more calls.
      if (nearBottom && !scrollLoadPromise) {
        scrollLoadPromise = (async () => {
          try {
            await loadMoreParentsWindow(slaveIdx, windowRows);

            // After new rows are appended, refresh visible window values again.
            if (autoUpdateEnabled) void refreshVisibleValuesOnce();
          } finally {
            scrollLoadPromise = null;
          }
        })();
      }
    });
  }

  // =========================
  // Write (dialog)
  // =========================
  async function applyDialog(res: { raw: bigint; bitSize: 8 | 16 | 32 | 64; dec: string; hex: string }) {
    if (!editingRow) return;

    const mySession = sessionToken;
    const row = editingRow;

    const server = getServerInstance();
    const t = (row.baseDataType || '').toUpperCase().trim();

    const bits: 8 | 16 | 32 | 64 =
      t.includes('64') ? 64 : t.includes('32') ? 32 : t.includes('16') ? 16 : t.includes('8') ? 8 : res.bitSize ?? 32;

    try {
      if (bits === 64) throw new Error('64-bit write is not supported.');

      let wresp: any;

      if (bits === 8) {
        wresp = await withTimeout(server.coeWriteU8(slaveIdx, row.index, row.subIndex, Number(res.raw & 0xffn)), WRITE_TIMEOUT_MS, 'coeWriteU8');
      } else if (bits === 16) {
        wresp = await withTimeout(server.coeWriteU16(slaveIdx, row.index, row.subIndex, Number(res.raw & 0xffffn)), WRITE_TIMEOUT_MS, 'coeWriteU16');
      } else {
        wresp = await withTimeout(server.coeWriteU32(slaveIdx, row.index, row.subIndex, Number(res.raw & 0xffff_ffffn)), WRITE_TIMEOUT_MS, 'coeWriteU32');
      }

      if (destroyed || mySession !== sessionToken) return;
      if (!wresp?.success || isNotReady(wresp)) throw new Error('Write not completed (done=false).');

      // Read-back to confirm and update display value
      const readBackRaw = await readRowValue(server, slaveIdx, row);
      if (destroyed || mySession !== sessionToken) return;

      const display = formatValueForRow(row, readBackRaw);

      const c = getOrCreateCache(slaveIdx);
      c.values.set(row.key, display);
      c.valueVersion++;

      values = c.values;
      valueVersion = c.valueVersion;

      closeDialog();
    } catch (e) {
      if (destroyed || mySession !== sessionToken) return;
      const msg = e instanceof Error ? e.message : String(e);
      markBackendBusy(msg);
      refreshError = msg;
      closeDialog();
    }
  }

  // =========================
  // Lifecycle
  // =========================
  let ro: ResizeObserver | null = null;

  onMount(async () => {
    destroyed = false;

    const c = getOrCreateCache(slaveIdx);
    parents = c.parents;
    expanded = new Set(c.expanded);
    values = c.values;
    valueVersion = c.valueVersion;

    // Ensure DOM refs are bound before measuring
    await tick();
    computeWindowRows();

    // Load only the first window and immediately read values for it (Auto Update ON by default)
    void ensureInitialWindowLoaded(slaveIdx);

    // Load slave count for left panel buttons
    void loadSlaveCount();

    // Start auto update loop (safe even if table not ready yet)
    if (autoUpdateEnabled) startAutoUpdate();

    // Keep windowRows updated on resize (affects paging and visible-window reads)
    ro = new ResizeObserver(() => {
      computeWindowRows();
      // Optionally refresh visible values after resize (viewport changed)
      if (autoUpdateEnabled) void refreshVisibleValuesOnce();
    });

    if (tableScrollEl) ro.observe(tableScrollEl);
  });

  onDestroy(() => {
    destroyed = true;
    bumpSession();
    stopAutoUpdate();

    if (busyResumeTimer) {
      clearTimeout(busyResumeTimer);
      busyResumeTimer = null;
    }

    if (refreshDebounceTimer) {
      clearTimeout(refreshDebounceTimer);
      refreshDebounceTimer = null;
    }

    if (ro) {
      ro.disconnect();
      ro = null;
    }

    dialogOpen = false;
    editingRow = null;
  });

  function getDisplayValue(row: CoeRow): string {
    void valueVersion; // reactive dependency
    return values.get(row.key) ?? '--';
  }
</script>

<!--
  Layout goals:
  - Left slave buttons must NOT move when the table scrolls (only the table scrolls).
  - Selected slave must be visually obvious at a glance (stronger highlight).
  - Table loads metadata progressively on scroll (window-sized paging).
  - Auto Update (ON by default) reads ONLY visible window values.
-->
<div class="h-full p-2 overflow-hidden">
  <!-- Reduced the left column width to give the table more space. -->
  <div class="grid h-full gap-3 [grid-template-columns:140px_1fr] overflow-hidden">
    <!-- Left: Slaves column (sticky + stronger selected highlight) -->
    <aside class="h-full rounded-xl border bg-background/30 overflow-hidden sticky top-0 self-start">
      <div class="h-full p-2 flex flex-col overflow-hidden">
        <div class="flex-1 overflow-auto pr-1">
  <div class="flex flex-col gap-2">
    {#if slaveList.length > 0}
      {#each slaveList as s (s)}
        <button
          class="w-full px-3 py-2 rounded-xl border text-xs transition
                 hover:bg-muted/30
                 {s === slaveIdx
                   ? 'bg-muted/40 border-foreground/40 ring-1 ring-foreground/30 shadow-sm'
                   : 'bg-transparent border-border/60'}"
          on:click={() => switchSlave(s)}
          title={`Select Slave ${s}`}
        >
          Slave {s}
        </button>
      {/each}
    {:else}
      <div class="px-3 py-4 text-xs text-center text-muted-foreground border border-dashed rounded-xl">
        No slave found
      </div>
    {/if}
  </div>
</div>

        <!-- Removed "Count" label (not needed in UI). -->
      </div>
    </aside>

    <!-- Right: Main -->
    <section class="h-full flex flex-col min-w-0 overflow-hidden">
      <div class="mb-2 flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-base font-semibold">EtherCAT CoE Parameters</div>

          {#if isLoading}
            <div class="text-xs opacity-80 mt-0.5">Loading CoE objects… ({buildProgress}/{buildTotal || '—'})</div>
          {:else if loadError}
            <div class="text-xs text-red-400 mt-0.5">Error: {loadError}</div>
          {:else if refreshError}
            <div class="text-xs text-red-400 mt-0.5">Error: {refreshError}</div>
          {:else}
            <div class="text-xs opacity-80 mt-0.5">Ready.</div>
          {/if}
        </div>

        <!-- Auto Update toggle (keep the same pill style, default ON) -->
        <button
          class="px-4 py-2 rounded-full border text-xs transition hover:bg-muted/30 disabled:opacity-50
                 {autoUpdateEnabled ? 'bg-muted/30' : 'bg-transparent'}"
          disabled={!!loadError}
          on:click={toggleAutoUpdate}
          title={autoUpdateEnabled ? 'Click to pause auto updates' : 'Click to resume auto updates'}
        >
          <span class="inline-flex items-center gap-3">
            <span>Auto Update</span>

            <!-- Switch -->
            <span class="relative inline-flex items-center w-10 h-5 rounded-full border transition" aria-hidden="true">
              <span
                class="absolute top-0.5 left-0.5 w-4 h-4 rounded-full transition-transform bg-foreground
                       {autoUpdateEnabled ? 'translate-x-5' : 'translate-x-0'}"
              />
            </span>
          </span>
        </button>
      </div>

      <!-- Table scroll container (only this area scrolls) -->
      <div
        class="flex-1 rounded-xl border overflow-auto min-w-0"
        bind:this={tableScrollEl}
        on:scroll={onTableScroll}
      >
        <table class="w-full table-auto border-collapse text-xs leading-[1.15]">
          <thead class="sticky top-0 bg-background z-10">
            <tr class="border-b h-8">
              <th class="text-left px-2 py-1 w-[140px]">Index</th>
              <th class="text-left px-2 py-1 w-[420px]">Name</th>
              <th class="text-left px-2 py-1 w-[70px]">Flags</th>
              <th class="text-left px-2 py-1 w-[320px]">Value</th>
            </tr>
          </thead>

          <tbody>
            {#if buildDone && !loadError && parents.length === 0}
              <tr class="h-8">
                <td class="px-2 py-1 text-xs opacity-80" colspan="4">No CoE objects returned.</td>
              </tr>
            {/if}

            {#each parents as p (p.key)}
              <tr class="border-b hover:bg-muted/30 h-8">
                <td class="px-2 py-1 font-mono whitespace-nowrap">
                  {#if p.hasChildren}
                    <button
                      class="inline-flex items-center justify-center w-4 h-4 mr-1 rounded border hover:bg-muted/50 text-[10px] leading-none"
                      on:click={() => void onToggle(p.key)}
                      title="Expand/Collapse"
                      disabled={p.childrenLoading}
                    >
                      {#if p.childrenLoading}
                        …
                      {:else if expanded.has(p.key)}
                        −
                      {:else}
                        +
                      {/if}
                    </button>
                  {:else}
                    <span class="inline-block w-4 h-4 mr-1"></span>
                  {/if}
                  {p.indexText}
                </td>

                <td class="px-2 py-1 w-[420px] max-w-[420px] truncate">{p.name}</td>
                <td class="px-2 py-1">{p.access}</td>

                <td
                  class="px-2 py-1"
                  on:dblclick|stopPropagation={() => openEdit(p)}
                  title={isWritable(p.access) ? 'Double-click to edit' : ''}
                  style={isWritable(p.access) ? 'cursor:pointer' : 'cursor:default'}
                >
                  <span class="font-mono">{getDisplayValue(p)}</span>
                  {#if p.childrenError}
                    <div class="text-[11px] text-red-400 mt-0.5">Expand error: {p.childrenError}</div>
                  {/if}
                </td>
              </tr>

              {#if expanded.has(p.key)}
                {#if p.childrenLoaded && p.children.length === 0}
                  <tr class="border-b h-8">
                    <td class="px-2 py-1 pl-8 text-xs opacity-80" colspan="4">No sub-objects.</td>
                  </tr>
                {:else}
                  {#each p.children as c (c.key)}
                    <tr class="border-b hover:bg-muted/20 h-8">
                      <td class="px-2 py-1 font-mono pl-8 opacity-90 whitespace-nowrap">{c.indexText}</td>
                      <td class="px-2 py-1 opacity-90 w-[420px] max-w-[420px] truncate">{c.name}</td>
                      <td class="px-2 py-1 opacity-90">{c.access}</td>

                      <td
                        class="px-2 py-1"
                        on:dblclick|stopPropagation={() => openEdit(c)}
                        title={isWritable(c.access) ? 'Double-click to edit' : ''}
                        style={isWritable(c.access) ? 'cursor:pointer' : 'cursor:default'}
                      >
                        <span class="font-mono opacity-90">{getDisplayValue(c)}</span>
                      </td>
                    </tr>
                  {/each}
                {/if}
              {/if}
            {/each}
          </tbody>
        </table>
      </div>

      {#if dialogOpen}
        <CoeValueDialog
          open={dialogOpen}
          init={{
            title: 'Set Value Dialog',
            baseDataType: DIALOG_TYPE_OVERRIDE ?? editingRow?.baseDataType,
            initialValueText: getDisplayValue(editingRow as CoeRow)
          }}
          onCancel={closeDialog}
          onOk={applyDialog}
        />
      {/if}
    </section>
  </div>
</div>
