<script lang="ts" context="module">
  import { writable } from 'svelte/store';

  export type CoeRow = {
    key:          string;
    objIdx:       number;
    index:        number;
    subIndex:     number;
    indexText:    string;
    name:         string;
    access:       string;
    baseDataType: string;
    elements:     number;
  };

  export type CoeParentRow = CoeRow & {
    hasChildren:     boolean;
    children:        CoeRow[];
    childrenLoaded:  boolean;
    childrenLoading: boolean;
    childrenError:   string | null;
  };

  export type SlaveCache = {
    parents:          CoeParentRow[];
    expanded:         Set<string>;
    values:           Map<string, string>;
    valueVersion:     number;
    metaTotal:        number;
    metaDone:         boolean;
    valuePendingKeys: Set<string>;
    valueLastReadAt:  Map<string, number>;
    metaRunning:      boolean;
    childPromises:    Map<string, Promise<void>>;
  };

  const COE_CACHE = new Map<number, SlaveCache>();
  export const coeCacheStore = writable(COE_CACHE);

  export function getOrCreateCache(slvIdx: number): SlaveCache {
    if (!COE_CACHE.has(slvIdx)) {
      COE_CACHE.set(slvIdx, {
        parents:          [],
        expanded:         new Set(),
        values:           new Map(),
        valueVersion:     0,
        metaTotal:        0,
        metaDone:         false,
        valuePendingKeys: new Set(),
        valueLastReadAt:  new Map(),
        metaRunning:      false,
        childPromises:    new Map(),
      });
    }
    return COE_CACHE.get(slvIdx)!;
  }
</script>

<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { getServerInstance } from '$lib/api/server';
  import type { ApiResponse } from '$lib/api/types';
  import { Pencil } from '@lucide/svelte';

  // ─── Tuning ───────────────────────────────────────────────────────────────────
  const META_CONCURRENCY   = 1;
  const UI_FLUSH_EVERY     = 2;
  const READ_TIMEOUT_MS    = 10000;
  const COOLDOWN_MAJOR_MS  = 1500;
  const COOLDOWN_MINOR_MS  = 1000;
  const MAX_READS_PER_TICK = 1;
  const SCHEDULER_INTERVAL = 150;
  const MAX_ACTIVE_KEYS = 50;
  const VALUE_TTL = 2000;
  // ─── State ────────────────────────────────────────────────────────────────────
  let slaveIdx  = 0;
  let slaveList: number[] = [];

  let parents:     CoeParentRow[] = [];
  let expanded     = new Set<string>();
  let values       = new Map<string, string>();
  let valueVersion = 0;

  let isLoadingMeta = false;
  let buildProgress = 0;
  let buildTotal    = 0;

  let destroyed    = false;
  let sessionToken = 0;

  let busyUntilMs  = 0;
  const inCooldown = () => Date.now() < busyUntilMs;
  function markBusy(msg: string) {
    const major = /timeout|disabled|reject|cancelled/i.test(msg);
    busyUntilMs = Date.now() + (major ? COOLDOWN_MAJOR_MS : COOLDOWN_MINOR_MS);
    console.warn('[CoE] cooldown', major ? COOLDOWN_MAJOR_MS : COOLDOWN_MINOR_MS, 'ms —', msg);
  }

  let dialogOpen  = false;
  let editingRow: CoeRow | null = null;
  let editValue   = '';
  let writeError  = '';
  let isWriting   = false;

  let tableScrollEl: HTMLElement;

  // ─── FIX 1: uiDirty and markUIUpdate are module-level, not inside the loop ───
  let uiDirty = false;

  function markUIUpdate() {
    if (uiDirty) return;
    uiDirty = true;
    setTimeout(() => {
      const c = getOrCreateCache(slaveIdx);
      values       = new Map(c.values);
      valueVersion = c.valueVersion;
      uiDirty      = false;
    }, 50);
  }

  // ─── FIX 2: safeCall removed — it was never wired up and caused dead globalBusy state ───
  // readRowValue calls the server directly (already has its own timeout + cooldown guard).

  function sleep(ms: number) {
    return new Promise(r => setTimeout(r, ms));
  }

  // ─── Scheduler ────────────────────────────────────────────────────────────────
  let schedulerRunning = false;

  async function schedulerLoop() {
    if (schedulerRunning) return;
    schedulerRunning = true;

    while (!destroyed) {
      if (isLoadingMeta || inCooldown()) {
        await sleep(100);
        continue;
      }

      const c = getOrCreateCache(slaveIdx);
      const keys = Array.from(c.valuePendingKeys).slice(0, MAX_READS_PER_TICK);

      if (keys.length === 0) {
        await sleep(SCHEDULER_INTERVAL);
        continue;
      }

      // ─── FIX 3: val and key are properly scoped inside the map callback ──────
      await Promise.all(
        keys.map(async (key) => {
          const row = findRowByKey(key);
          if (!row) {
            c.valuePendingKeys.delete(key);
            return;
          }

          const val = await readRowValue(row, slaveIdx);

          // These now correctly reference the `key` and `val` from this closure
          c.values.set(key, val);
          c.valueLastReadAt.set(key, Date.now());
          c.valuePendingKeys.delete(key);
          c.valueVersion++;
        })
      );

      // ─── FIX 4: markUIUpdate called once after the batch, not per-key ────────
      markUIUpdate();

      await sleep(SCHEDULER_INTERVAL);
    }

    schedulerRunning = false;
  }

  // ─── IntersectionObserver state ───────────────────────────────────────────────
  let observer: IntersectionObserver | null = null;
  const observedElements = new Map<string, Element>();

  // ─── Signed helpers ───────────────────────────────────────────────────────────
  const u8ToS8   = (v: number) => v > 0x7F       ? v - 0x100       : v;
  const u16ToS16 = (v: number) => v > 0x7FFF     ? v - 0x10000     : v;
  const u32ToS32 = (v: number) => v > 0x7FFFFFFF ? v - 0x100000000 : v;

  const normType   = (t: string) => (t || '').trim().toUpperCase();
  const isWritable = (a: string) => (a || '').toUpperCase().includes('W');

  function bitsFromType(t: string): 8 | 16 | 32 {
    const x = normType(t);
    if (x === 'USINT' || x === 'SINT' || x === 'BOOL') return 8;
    if (x === 'UINT'  || x === 'INT')                   return 16;
    return 32;
  }

  function formatRawValue(type: string, raw: number, subIndex: number, elements: number): string {
    switch (normType(type)) {
      case 'USINT':
        if (subIndex === 0 && elements > 1) return `> ${raw} <`;
        return `0x${(raw >>> 0).toString(16).toUpperCase().padStart(2, '0')}`;
      case 'UINT':
        return `0x${(raw >>> 0).toString(16).toUpperCase().padStart(4, '0')}`;
      case 'UDINT':
      case 'DWORD':
        return `0x${(raw >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
      case 'SINT':  return String(u8ToS8(raw));
      case 'INT':   return String(u16ToS16(raw));
      case 'DINT':  return String(u32ToS32(raw));
      default:      return String(raw);
    }
  }

  // ─── FIXED: Unwrap ApiResponse<T> to get the actual data payload ──────────────
  // server.ts wraps everything in { success, data?, error? }
  // We need to extract .data from that wrapper, then handle the inner payload.
  function unwrapApiResponse<T>(resp: ApiResponse<T>): T | null {
    if (!resp || !resp.success || !resp.data) return null;
    return resp.data;
  }

  // Extract rslt from an already-unwrapped payload
  function getRslt(payload: any): number {
    return payload?.rslt ?? 0;
  }

  // Extract a numeric value from CoE read payload
  function extractNumVal(payload: any): number | null {
    const v = payload?.val ?? payload?.value ?? null;
    if (v == null) return null;
    const n = /^0x/i.test(String(v)) ? parseInt(String(v), 16) : Number(v);
    return isFinite(n) ? n : null;
  }

  function toNumber(v: any, fallback = 0): number {
    if (v == null) return fallback;
    const n = /^0x/i.test(String(v)) ? parseInt(String(v), 16) : Number(v);
    return isFinite(n) ? n : fallback;
  }

  async function withSoftTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; }, ms);
    try {
      const result = await p;
      if (timedOut) return null;
      return result;
    } finally {
      clearTimeout(timer);
    }
  }

  function formatIndex(index: number, sub: number): string {
    const b = `0x${index.toString(16).toUpperCase().padStart(4, '0')}`;
    return sub === 0 ? b : `${b}:${sub.toString(16).toUpperCase().padStart(2, '0')}`;
  }

  const server = () => getServerInstance();

  // ─── Concurrency pool helper ──────────────────────────────────────────────────
  async function pooledMap<T>(
    items:       number[],
    limit:       number,
    task:        (item: number) => Promise<T | null>,
    onResult:    (item: number, result: T) => void,
    isCancelled: () => boolean,
  ): Promise<void> {
    const queue = [...items];
    let active  = 0;

    return new Promise<void>((resolve) => {
      function next() {
        while (active < limit && queue.length > 0) {
          if (isCancelled()) { resolve(); return; }
          const item = queue.shift()!;
          active++;

          task(item).then(result => {
            active--;
            if (result !== null) onResult(item, result);
            if (queue.length === 0 && active === 0) { resolve(); return; }
            next();
          }).catch(() => {
            active--;
            if (queue.length === 0 && active === 0) { resolve(); return; }
            next();
          });
        }
        if (queue.length === 0 && active === 0) resolve();
      }
      next();
    });
  }

  // ─── Read one CoE value ───────────────────────────────────────────────────────
  async function readRowValue(row: CoeRow, slv: number): Promise<string> {
    // No cooldown check — reads are always allowed

    try {
      const s    = server();
      const bits = bitsFromType(row.baseDataType);

      const apiResp = await withSoftTimeout(
        bits <= 8  ? s.coeReadU8 (slv, row.index, row.subIndex)
        : bits <= 16 ? s.coeReadU16(slv, row.index, row.subIndex)
        :              s.coeReadU32(slv, row.index, row.subIndex),
        READ_TIMEOUT_MS
      );

      if (!apiResp) return '--';

      const payload = unwrapApiResponse(apiResp);
      if (!payload) return '--';

      if (getRslt(payload) !== 0) return '--';

      const num = extractNumVal(payload);
      if (num === null) return '--';

      return formatRawValue(row.baseDataType, num, row.subIndex, row.elements);

    } catch (e: any) {
      // No markBusy here: read errors are silent, cooldown is write-only
      return '--';
    }
  }

  // ─── Write one CoE value ──────────────────────────────────────────────────────
  async function writeRowValue(row: CoeRow, slv: number, val: number): Promise<void> {
    if (inCooldown()) throw new Error('System cooling down — try again shortly');

    const s    = server();
    const bits = bitsFromType(row.baseDataType);

    const apiResp = await withSoftTimeout(
      bits <= 8  ? s.coeWriteU8 (slv, row.index, row.subIndex, val)
      : bits <= 16 ? s.coeWriteU16(slv, row.index, row.subIndex, val)
      :              s.coeWriteU32(slv, row.index, row.subIndex, val),
      READ_TIMEOUT_MS
    );

    if (!apiResp) throw new Error('Write timeout');

    const payload = unwrapApiResponse(apiResp);
    if (!payload) throw new Error('Write failed — no response from server');
    if (getRslt(payload) !== 0) throw new Error(`Write failed (rslt=${getRslt(payload)})`);
  }

  // ─── INTERSECTION OBSERVER ────────────────────────────────────────────────────
  function setupObserver() {
    if (observer) observer.disconnect();
    if (!tableScrollEl) return;

    observer = new IntersectionObserver(
      (entries) => {
        const c = getOrCreateCache(slaveIdx);
        for (const entry of entries) {
          const key = (entry.target as HTMLElement).dataset.rowKey;
          if (!key) continue;

          if (!entry.isIntersecting) {
            c.valuePendingKeys.delete(key);
            continue;
          }

          const lastReadAt = c.valueLastReadAt.get(key) ?? 0;
          if (Date.now() - lastReadAt >= VALUE_TTL) {
            c.valuePendingKeys.add(key);
          }
        }
      },
      {
        root: tableScrollEl,
        rootMargin: '50px 0px',
        threshold: 0,
      }
    );

    for (const [, el] of observedElements) {
      observer.observe(el);
    }
  }

  function rowObserver(el: HTMLElement, key: string) {
    el.dataset.rowKey = key;
    observedElements.set(key, el);
    if (observer) observer.observe(el);

    return {
      update(newKey: string) {
        if (observer) observer.unobserve(el);
        observedElements.delete(key);
        key = newKey;
        el.dataset.rowKey = newKey;
        observedElements.set(newKey, el);
        if (observer) observer.observe(el);
      },
      destroy() {
        if (observer) observer.unobserve(el);
        observedElements.delete(key);
      },
    };
  }

  function findRowByKey(key: string): CoeRow | null {
    for (const p of parents) {
      if (p.key === key) return p;
      if (p.childrenLoaded) {
        for (const ch of p.children) {
          if (ch.key === key) return ch;
        }
      }
    }
    return null;
  }

  // ─── METADATA LOADING ─────────────────────────────────────────────────────────
  async function loadAllMeta(slv: number) {
    const c = getOrCreateCache(slv);
    if (c.metaRunning || c.metaDone) return;
    c.metaRunning = true;
    isLoadingMeta = true;
    const tok = sessionToken;

    try {
      const s = server();

      if (c.metaTotal === 0) {
        const apiResp = await withSoftTimeout(s.getNumberOfCoeObjects(slv), READ_TIMEOUT_MS);
        if (!apiResp) return;

        const payload = unwrapApiResponse(apiResp);
        if (!payload) {
          console.error('[CoE] getNumberOfCoeObjects returned no data');
          return;
        }

        // FIXED: field is num_objects per CoeNumObjectsData type
        c.metaTotal = toNumber(payload.num_objects ?? (payload as any).count, 0);
        buildTotal  = c.metaTotal;
        console.info(`[CoE] Slave ${slv}: ${c.metaTotal} objects`);
      }

      if (c.metaTotal === 0) {
        console.warn('[CoE] No CoE objects reported — is EtherCAT in OP state?');
        return;
      }

      const allIndices = Array.from({ length: c.metaTotal }, (_, i) => i);
      let pendingFlush: CoeParentRow[] = [];

      await pooledMap(
        allIndices,
        META_CONCURRENCY,
        async (objIdx): Promise<CoeParentRow | null> => {
          if (destroyed || tok !== sessionToken) return null;
          try {
            const apiResp = await withSoftTimeout(
              s.getCoeObjectInfoInst(slv, objIdx, 0),
              READ_TIMEOUT_MS
            );
            if (!apiResp) return null;

            const rsp = unwrapApiResponse(apiResp) as any;
            if (!rsp) return null;
            if (getRslt(rsp) !== 0) return null;
            if (!rsp.name || rsp.index == null) return null;

            const elements = toNumber(rsp.elements, 0);
            return {
              key:             `${objIdx}:${rsp.index}:0`,
              objIdx,
              index:           rsp.index,
              subIndex:        0,
              indexText:       formatIndex(rsp.index, 0),
              name:            rsp.name,
              access:          rsp.access        || '',
              baseDataType:    rsp.base_data_type || '',
              elements,
              hasChildren:     elements > 1,
              children:        [],
              childrenLoaded:  false,
              childrenLoading: false,
              childrenError:   null,
            } satisfies CoeParentRow;
          } catch (e: any) {
            markBusy(e.message || String(e));
            await new Promise(r => setTimeout(r, COOLDOWN_MINOR_MS));
            return null;
          }
        },
        (_objIdx, parent) => {
          c.parents.push(parent as CoeParentRow);
          pendingFlush.push(parent as CoeParentRow);
          buildProgress++;

          if (pendingFlush.length >= UI_FLUSH_EVERY) {
            parents      = [...c.parents].sort((a, b) => a.index - b.index);
            pendingFlush = [];
          }
        },
        () => destroyed || tok !== sessionToken,
      );

      c.metaDone    = true;
      parents       = [...c.parents].sort((a, b) => a.index - b.index);
      buildProgress = c.metaTotal;

    } finally {
      c.metaRunning = false;
      isLoadingMeta = false;
    }
  }

  // ─── LOAD CHILDREN ───────────────────────────────────────────────────────────
  async function loadChildren(parent: CoeParentRow) {
    if (parent.childrenLoaded || parent.childrenLoading || !parent.hasChildren) return;
    const c   = getOrCreateCache(slaveIdx);
    const key = parent.key;
    if (c.childPromises.has(key)) { await c.childPromises.get(key); return; }

    const promise = (async () => {
      parent.childrenLoading = true;
      parent.childrenError   = null;
      parents = [...parents];

      try {
        const s       = server();
        const subIdxs = Array.from({ length: parent.elements - 1 }, (_, i) => i + 1);
        const collected: CoeRow[] = [];

        await pooledMap(
          subIdxs,
          META_CONCURRENCY,
          async (sub): Promise<CoeRow | null> => {
            if (destroyed) return null;
            try {
              // FIXED: Same ApiResponse unwrapping for children
              const apiResp = await withSoftTimeout(
                s.getCoeObjectInfoInst(slaveIdx, parent.objIdx, sub),
                READ_TIMEOUT_MS,
              
              );
              if (!apiResp) return null;

              const rsp = unwrapApiResponse(apiResp) as any;
              if (!rsp || getRslt(rsp) !== 0 || !rsp.name) return null;

              const idx = rsp.index     ?? parent.index;
              const si  = rsp.sub_index ?? sub;
              return {
                key:          `${parent.objIdx}:${idx}:${si}`,
                objIdx:       parent.objIdx,
                index:        idx,
                subIndex:     si,
                indexText:    formatIndex(idx, si),
                name:         rsp.name,
                access:       rsp.access        || '',
                baseDataType: rsp.base_data_type || '',
                elements:     parent.elements,
              };
            } catch (e: any) {
              markBusy(e.message || String(e));
              return null; // MUST be null, not string
            }
          },
          (_sub, child) => { collected.push(child as CoeRow); },
          () => destroyed,
        );

        parent.children       = collected.sort((a, b) => a.subIndex - b.subIndex);
        parent.childrenLoaded = true;

      } catch (e: any) {
        parent.childrenError = e.message || String(e);
      } finally {
        parent.childrenLoading = false;
        c.childPromises.delete(key);
        parents = [...parents];
      }
    })();

    c.childPromises.set(key, promise);
    await promise;
  }

  // ─── EXPAND / COLLAPSE ────────────────────────────────────────────────────────
  async function toggleExpand(parent: CoeParentRow) {
    const c = getOrCreateCache(slaveIdx);
    if (expanded.has(parent.key)) {
      c.expanded.delete(parent.key);
      expanded = new Set(c.expanded);
    } else {
      c.expanded.add(parent.key);
      expanded = new Set(c.expanded);
      loadChildren(parent);
    }
  }

  // ─── SWITCH SLAVE ─────────────────────────────────────────────────────────────
  async function switchSlave(idx: number) {
    sessionToken++;
    slaveIdx = idx;

    observer?.disconnect();
    observedElements.clear();

    const c = getOrCreateCache(idx);
    parents       = [...c.parents].sort((a, b) => a.index - b.index);
    values        = new Map(c.values);
    expanded      = new Set(c.expanded);
    buildTotal    = c.metaTotal;
    buildProgress = c.parents.length;

    if (!c.metaDone && !c.metaRunning) loadAllMeta(idx);

    await tick();
    setupObserver();
  }

  // ─── DISPLAY VALUE ────────────────────────────────────────────────────────────
  // FIX 5: void valueVersion makes Svelte track the reactive dependency correctly
  function getDisplayValue(row: CoeRow): string {
    void valueVersion;
    const v = values.get(row.key);
    if (v !== undefined) return v;
    const c = getOrCreateCache(slaveIdx);
    return c.valuePendingKeys.has(row.key) ? '…' : '';
  }

  // ─── DIALOG ───────────────────────────────────────────────────────────────────
  function openEdit(row: CoeRow) {
    if (!isWritable(row.access)) return;
    editingRow = row;
    editValue  = values.get(row.key) ?? '';
    writeError = '';
    isWriting  = false;
    dialogOpen = true;
  }

  function closeDialog() {
    if (isWriting) return;
    dialogOpen = false;
    editingRow = null;
    editValue  = '';
    writeError = '';
  }

  function parseWriteValue(s: string): number | null {
    const t = s.trim();
    const n = /^0x/i.test(t) ? parseInt(t, 16) : Number(t);
    return isFinite(n) ? Math.trunc(n) : null;
  }

  async function commitWrite() {
    if (!editingRow || isWriting) return;
    const num = parseWriteValue(editValue);
    if (num === null) { writeError = 'Enter a decimal or 0x hex number'; return; }
    isWriting = true;
    writeError = '';
    try {
      await writeRowValue(editingRow, slaveIdx, num);
      const c = getOrCreateCache(slaveIdx);
      c.values.set(
        editingRow.key,
        formatRawValue(editingRow.baseDataType, num, editingRow.subIndex, editingRow.elements),
      );
      c.valueLastReadAt.set(editingRow.key, Date.now());
      c.valueVersion++;
      // FIX 6: sync both local reactive vars so the UI re-renders
      values       = new Map(c.values);
      valueVersion = c.valueVersion;
      dialogOpen   = false;
      editingRow   = null;
      editValue    = '';
      writeError   = '';
    } catch (e: any) {
      markBusy(e.message || String(e));
      writeError = e.message || String(e);
    } finally {
      isWriting = false;
    }
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter')  commitWrite();
    if (e.key === 'Escape') closeDialog();
  }

  // ─── SLAVE DISCOVERY ──────────────────────────────────────────────────────────
  async function fetchSlaves() {
    try {
      const apiResp = await withSoftTimeout(server().getNumberOfSlaves(), READ_TIMEOUT_MS);
      if (!apiResp) { slaveList = [0]; return; }

      const payload = unwrapApiResponse(apiResp) as any;
      if (!payload) {
        console.warn('[CoE] Could not get slave count — defaulting to slave 0');
        slaveList = [0];
        return;
      }

      const count = toNumber(payload.num_slvs ?? payload.num_slaves ?? payload.count, 1);
      slaveList = Array.from({ length: Math.max(1, count) }, (_, i) => i);
      console.info(`[CoE] Found ${count} slave(s)`);
    } catch (e: any) {
      console.warn('[CoE] fetchSlaves failed:', e.message);
      slaveList = [0];
    }
  }

  // ─── LIFECYCLE ────────────────────────────────────────────────────────────────
  onMount(async () => {
    await fetchSlaves();
    await switchSlave(0);
    await tick();
    setupObserver();

    schedulerLoop(); // ONLY HERE

  });

  onDestroy(() => {
    destroyed = true;
    observer?.disconnect();
    observedElements.clear();
  });

  // ─── REACTIVE ─────────────────────────────────────────────────────────────────
  $: progressPct = buildTotal > 0 ? Math.round((buildProgress / buildTotal) * 100) : 0;

  $: statusText =
      inCooldown()  ? 'Cooling down…'
    : isLoadingMeta ? `Loading ${buildProgress} / ${buildTotal}`
    : parents.length === 0 && !isLoadingMeta ? 'No objects — no EtherCAT slaves detected'
    : 'Ready';

  $: statusCls =
      inCooldown()  ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
    : isLoadingMeta ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
    : parents.length === 0 ? 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300';

  function accessCls(access: string): string {
    const u = (access || '').toUpperCase();
    if (u.includes('R') && u.includes('W'))
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300';
    if (!u.includes('R') && u.includes('W'))
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
    return 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400';
  }
</script>

<div class="flex flex-col h-full overflow-hidden bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 select-none">

  <!-- Header / slave tabs -->
  <div class="flex items-center gap-2 px-3 py-1.5 border-b border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 shrink-0 flex-wrap">
    <span class="font-semibold tracking-wide text-zinc-600 dark:text-zinc-300 whitespace-nowrap text-[11px] mr-1">
      EtherCAT CoE
    </span>

    <div class="flex gap-1 flex-wrap flex-1" role="tablist">
      {#each slaveList as slv}
        <button
          role="tab"
          aria-selected={slv === slaveIdx}
          class="px-3 py-0.5 rounded-full border text-[11px] transition-colors
            {slv === slaveIdx
              ? 'bg-blue-100 text-blue-700 border-transparent font-medium dark:bg-blue-900/50 dark:text-blue-300'
              : 'border-zinc-300 dark:border-zinc-600 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700'}"
          on:click={() => switchSlave(slv)}
        >Slave {slv}</button>
      {/each}
    </div>

    <span class="text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0 {statusCls}">{statusText}</span>
  </div>

  <!-- Table -->
  <div class="flex-1 overflow-auto" bind:this={tableScrollEl}>
    {#if !isLoadingMeta && parents.length === 0}
      <div class="flex flex-col items-center justify-center h-full gap-3 text-zinc-400 dark:text-zinc-500">
        <svg class="w-10 h-10 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
            d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" />
        </svg>
        <p class="text-[12px] font-medium">No CoE objects loaded</p>
        <p class="text-[11px]">Make sure EtherCAT is initialised and in OP state</p>
      </div>
    {:else}
      <table class="w-full border-collapse" style="table-layout:fixed;font-size:11px">
        <colgroup>
          <col style="width:112px" />
          <col />
          <col style="width:50px" />
          <col style="width:130px" />
        </colgroup>
        <thead class="sticky top-0 z-10 bg-zinc-100 dark:bg-zinc-800">
          <tr>
            {#each ['Index','Name','Flags','Value'] as h, i}
              <th class="px-2 py-1.5 text-left border-b border-zinc-200 dark:border-zinc-700
                         text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500
                         {i === 2 ? 'text-center' : ''}">{h}</th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each parents as parent (parent.key)}
            <tr use:rowObserver={parent.key}
                class="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                style="height:30px">
              <td class="px-2 overflow-hidden">
                <span class="flex items-center gap-1">
                  {#if parent.hasChildren}
                    <button
                      class="flex items-center justify-center w-3.5 h-3.5 shrink-0 rounded
                             border border-zinc-300 dark:border-zinc-600
                             text-zinc-400 dark:text-zinc-500 text-[8px]
                             hover:bg-blue-50 dark:hover:bg-blue-900/30
                             transition-transform duration-150
                             {expanded.has(parent.key) ? 'rotate-90' : ''}"
                      aria-label={expanded.has(parent.key) ? 'Collapse' : 'Expand'}
                      on:click|stopPropagation={() => toggleExpand(parent)}
                    >▶</button>
                  {:else}
                    <span class="w-3.5 shrink-0" />
                  {/if}
                  <span class="font-mono text-zinc-500 dark:text-zinc-400 truncate">{parent.indexText}</span>
                </span>
              </td>

              <td class="px-2 truncate text-zinc-700 dark:text-zinc-300" title={parent.name}>{parent.name}</td>

              <td class="px-2 text-center">
                <span class="inline-block text-[9px] font-mono font-semibold px-1.5 py-px rounded {accessCls(parent.access)}">
                  {parent.access || '—'}
                </span>
              </td>

              <td class="px-2">
                {#if isWritable(parent.access) && !parent.hasChildren}
                  <button
                    class="flex items-center gap-1 font-mono text-blue-600 dark:text-blue-400
                           hover:bg-blue-50 dark:hover:bg-blue-900/30
                           rounded px-1 py-0.5 w-full text-left truncate transition-colors"
                    title="Edit value"
                    on:click={() => openEdit(parent)}
                  >
                    <Pencil class="size-3 shrink-0" />
                    <span class="truncate">{getDisplayValue(parent) || 'Edit'}</span>
                  </button>
                {:else}
                  <span class="font-mono text-zinc-700 dark:text-zinc-300 truncate block px-1">
                    {getDisplayValue(parent)}
                  </span>
                {/if}
              </td>
            </tr>

            {#if expanded.has(parent.key)}
              {#if parent.childrenLoading}
                <tr style="height:28px" class="border-b border-zinc-100 dark:border-zinc-800">
                  <td colspan="4" class="px-8 text-[11px] text-zinc-400 dark:text-zinc-500 italic">
                    Loading sub-objects…
                  </td>
                </tr>
              {:else if parent.childrenError}
                <tr style="height:28px" class="border-b border-zinc-100 dark:border-zinc-800">
                  <td colspan="4" class="px-8 text-[11px] text-red-500 dark:text-red-400">
                    ⚠ {parent.childrenError}
                  </td>
                </tr>
              {:else}
                {#each parent.children as child (child.key)}
                  <tr use:rowObserver={child.key}
                      class="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 bg-zinc-50/50 dark:bg-zinc-800/20"
                      style="height:28px">
                    <td class="px-2 pl-8 overflow-hidden">
                      <span class="font-mono text-zinc-500 dark:text-zinc-400 truncate text-[10px]">
                        {child.indexText}
                      </span>
                    </td>
                    <td class="px-2 truncate text-zinc-600 dark:text-zinc-400 text-[10px]" title={child.name}>
                      {child.name}
                    </td>
                    <td class="px-2 text-center">
                      <span class="inline-block text-[8px] font-mono font-semibold px-1 py-px rounded {accessCls(child.access)}">
                        {child.access || '—'}
                      </span>
                    </td>
                    <td class="px-2 text-[10px]">
                      {#if isWritable(child.access)}
                        <button
                          class="flex items-center gap-1 font-mono text-blue-600 dark:text-blue-400
                                 hover:bg-blue-50 dark:hover:bg-blue-900/30
                                 rounded px-1 py-0.5 w-full text-left truncate transition-colors"
                          title="Edit value"
                          on:click={() => openEdit(child)}
                        >
                          <Pencil class="size-3 shrink-0" />
                          <span class="truncate">{getDisplayValue(child) || 'Edit'}</span>
                        </button>
                      {:else}
                        <span class="font-mono text-zinc-600 dark:text-zinc-400 truncate block px-1">
                          {getDisplayValue(child)}
                        </span>
                      {/if}
                    </td>
                  </tr>
                {/each}
              {/if}
            {/if}
          {/each}
        </tbody>
      </table>
    {/if}
  </div>
</div>

<!-- Write dialog -->
{#if dialogOpen && editingRow}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
    <div class="bg-white dark:bg-zinc-900 rounded-lg shadow-xl border border-zinc-200 dark:border-zinc-700 w-full max-w-sm overflow-hidden flex flex-col">
      <div class="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center bg-zinc-50 dark:bg-zinc-800/50">
        <h3 class="font-semibold text-sm text-zinc-800 dark:text-zinc-200">Write Value</h3>
        <button class="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300" on:click={closeDialog}>✕</button>
      </div>

      <div class="p-4 flex flex-col gap-3">
        <div class="text-[11px] text-zinc-500 dark:text-zinc-400 break-all">
          <span class="font-mono font-medium text-zinc-700 dark:text-zinc-300">{editingRow.indexText}</span>
          — {editingRow.name}
        </div>

        <input
          type="text"
          bind:value={editValue}
          on:keydown={onKeydown}
          placeholder="e.g. 42 or 0x2A"
          class="w-full px-3 py-2 text-sm border rounded bg-white dark:bg-zinc-950
                 border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100
                 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 font-mono"
          autofocus
        />

        {#if writeError}
          <div class="text-[11px] text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-2 rounded border border-red-100 dark:border-red-900/30">
            {writeError}
          </div>
        {/if}
      </div>

      <div class="px-4 py-3 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 flex justify-end gap-2">
        <button
          class="px-3 py-1.5 text-xs font-medium rounded text-zinc-600 dark:text-zinc-300
                 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
          on:click={closeDialog}
          disabled={isWriting}
        >Cancel</button>
        <button
          class="px-4 py-1.5 text-xs font-medium rounded bg-blue-600 hover:bg-blue-700
                 text-white transition-colors disabled:opacity-50 flex items-center gap-2"
          on:click={commitWrite}
          disabled={isWriting}
        >
          {#if isWriting}
            <span class="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            Writing…
          {:else}
            Write
          {/if}
        </button>
      </div>
    </div>
  </div>
{/if}