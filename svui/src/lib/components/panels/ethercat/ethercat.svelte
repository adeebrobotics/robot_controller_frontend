<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { Pencil, RefreshCw } from '@lucide/svelte';
  import { systemService } from '$lib/services/system.service';
  import { registerVoiceAppControls } from '$lib/services/voice-app-controls';

  type CoeRow = {
    key: string;
    parameterIndex: number;
    index: number;
    subIndex: number;
    indexText: string;
    name: string;
    access: string;
    dataType: string;
    elements: number;
  };

  type CoeParent = CoeRow & {
    hasChildren: boolean;
    children: CoeRow[];
    childrenLoaded: boolean;
    childrenLoading: boolean;
    childrenError: string;
  };

  type SlaveState = {
    descriptions: Map<string, CoeRow>;
    parents: CoeParent[];
    expanded: Set<string>;
    values: Map<string, number | null>;
    metadataLoaded: boolean;
    metadataLoading: boolean;
    metadataProgress: number;
    metadataTotal: number;
    metadataError: string;
  };

  type ReadRequest = { slave: number; key: string; live: boolean };

  export let active = true;

  const READ_GAP_MS = 150;
  const LIVE_REFRESH_PAUSE_MS = 1000;

  let slaveStates = new Map<number, SlaveState>();
  let slaveList: number[] = [];
  let activeSlave = 0;
  let parents: CoeParent[] = [];
  let expandedKeys = new Set<string>();
  let displayedValues = new Map<string, number | null>();
  let pendingValueKeys = new Set<string>();
  let metadataLoading = false;
  let metadataProgress = 0;
  let metadataTotal = 0;
  let metadataError = '';
  let destroyed = false;

  let tableScrollEl: HTMLDivElement;
  let resizeObserver: ResizeObserver | null = null;
  let visibilityObserver: IntersectionObserver | null = null;
  let scanFrame = 0;
  let previousVisibleKeys = new Set<string>();

  let readQueue: ReadRequest[] = [];
  let queuedReads = new Set<string>();
  let activeRead: ReadRequest | null = null;
  let reading = false;
  let liveRefreshTimer: ReturnType<typeof setTimeout> | null = null;
  let liveReadingEnabled = false;

  onMount(() => registerVoiceAppControls({
    ethercat_live: () => toggleLiveReading(),
    ethercat_refresh: () => refreshVisibleValues(),
    ethercat_slave: (direction) => {
      if (slaveList.length === 0) return;
      const index = slaveList.indexOf(activeSlave);
      const nextIndex = direction === 'next'
        ? (index + 1) % slaveList.length
        : (index - 1 + slaveList.length) % slaveList.length;
      void selectSlave(slaveList[nextIndex]);
    },
  }));

  let dialogOpen = false;
  let editingRow: CoeRow | null = null;
  let editDecimal = '';
  let editHex = '';
  let editRaw: number | null = null;
  let editError = '';
  let isWriting = false;

  // All CoE operations share one lane so metadata reads, value reads, and
  // writes never overlap on the controller connection.
  let apiLane: Promise<void> = Promise.resolve();
  function runSerial<T>(operation: () => Promise<T>): Promise<T> {
    const result = apiLane.then(operation, operation);
    apiLane = result.then(() => undefined, () => undefined);
    return result;
  }

  function getState(slave: number): SlaveState {
    let state = slaveStates.get(slave);
    if (!state) {
      state = {
        descriptions: new Map(),
        parents: [],
        expanded: new Set(),
        values: new Map(),
        metadataLoaded: false,
        metadataLoading: false,
        metadataProgress: 0,
        metadataTotal: 0,
        metadataError: '',
      };
      slaveStates.set(slave, state);
    }
    return state;
  }

  function refreshView() {
    const state = getState(activeSlave);
    displayedValues = new Map(state.values);
    pendingValueKeys = new Set(
      readQueue
        .filter((request) => request.slave === activeSlave)
        .map((request) => request.key),
    );
    if (activeRead?.slave === activeSlave) pendingValueKeys.add(activeRead.key);
  }

  function syncActiveState() {
    const state = getState(activeSlave);
    parents = state.parents;
    expandedKeys = new Set(state.expanded);
    displayedValues = new Map(state.values);
    metadataLoading = state.metadataLoading;
    metadataProgress = state.metadataProgress;
    metadataTotal = state.metadataTotal;
    metadataError = state.metadataError;
    refreshView();
  }

  function numericWidth(type: string): 8 | 16 | 32 | null {
    switch (type.trim().toUpperCase()) {
      case 'USINT': case 'SINT': case 'BOOL': case 'U8': case 'S8': case 'BYTE': return 8;
      case 'UINT': case 'INT': case 'U16': case 'S16': case 'WORD': return 16;
      case 'UDINT': case 'DINT': case 'U32': case 'S32': case 'DWORD': return 32;
      default: return null;
    }
  }

  function isSigned(type: string): boolean {
    return ['SINT', 'INT', 'DINT', 'S8', 'S16', 'S32'].includes(type.trim().toUpperCase());
  }

  function isReadable(row: CoeRow): boolean {
    return row.access.toUpperCase().includes('R') && numericWidth(row.dataType) !== null;
  }

  function isWritable(row: CoeRow): boolean {
    return row.access.toUpperCase().includes('W') && numericWidth(row.dataType) !== null;
  }

  function formatIndex(index: number, subIndex: number): string {
    const base = `0x${index.toString(16).toUpperCase().padStart(4, '0')}`;
    return subIndex === 0 ? base : `${base}:${subIndex.toString(16).toUpperCase().padStart(2, '0')}`;
  }

  function unsignedValue(raw: number, width: 8 | 16 | 32): number {
    const modulus = 2 ** width;
    return ((raw % modulus) + modulus) % modulus;
  }

  function signedValue(raw: number, width: 8 | 16 | 32): number {
    const value = unsignedValue(raw, width);
    const sign = 2 ** (width - 1);
    return value >= sign ? value - 2 ** width : value;
  }

  function formatValue(row: CoeRow, raw: number | null | undefined): string {
    if (raw == null) return '—';
    const width = numericWidth(row.dataType);
    if (!width) return String(raw);

    if (row.subIndex === 0 && row.elements > 1 && width === 8) return `> ${raw} <`;
    if (isSigned(row.dataType)) return String(signedValue(raw, width));

    const value = unsignedValue(raw, width);
    return `0x${value.toString(16).toUpperCase().padStart(width / 4, '0')} (${value})`;
  }

  function makeRow(parameterIndex: number, subIndex: number, data: any): CoeRow {
    const index = Number(data.index);
    return {
      key: `${parameterIndex}:${subIndex}`,
      parameterIndex,
      index,
      subIndex,
      indexText: formatIndex(index, subIndex),
      name: String(data.name ?? `Sub-index ${subIndex}`),
      access: String(data.access ?? ''),
      dataType: String(data.base_data_type ?? ''),
      elements: Number(data.elements ?? 0),
    };
  }

  function sortParents(rows: CoeParent[]): CoeParent[] {
    return rows.sort((a, b) => a.index - b.index || a.parameterIndex - b.parameterIndex);
  }

  function responseError(result: any, fallback: string): Error {
    return new Error(result?.error || fallback);
  }

  async function loadSlaveMetadata(slave: number, selection: number) {
    const state = getState(slave);
    if (state.metadataLoaded || state.metadataLoading) return;

    state.metadataLoading = true;
    state.metadataError = '';
    if (slave === activeSlave) syncActiveState();

    try {
      await runSerial(async () => {
        if (destroyed || selection !== activeSelection) return;

        if (state.metadataTotal === 0) {
          const count = await systemService.getCoeObjectCount(slave);
          if (!count.success || !count.data) throw responseError(count, 'Could not get CoE object count');
          state.metadataTotal = Math.max(0, Number(count.data.num_objects) || 0);
          if (slave === activeSlave) {
            metadataTotal = state.metadataTotal;
            refreshView();
          }
        }

        for (let parameterIndex = 0; parameterIndex < state.metadataTotal; parameterIndex++) {
          if (destroyed || selection !== activeSelection) return;
          const key = `${parameterIndex}:0`;
          if (state.descriptions.has(key)) continue;

          const result = await systemService.getCoeObjectInfo(slave, parameterIndex, 0);
          if (!result.success || !result.data?.name || result.data.index == null) {
            state.metadataProgress = parameterIndex + 1;
            if (slave === activeSlave && state.metadataProgress % 10 === 0) {
              metadataProgress = state.metadataProgress;
              refreshView();
            }
            continue;
          }

          const row = makeRow(parameterIndex, 0, result.data);
          const parent: CoeParent = {
            ...row,
            hasChildren: row.elements > 1,
            children: [],
            childrenLoaded: false,
            childrenLoading: false,
            childrenError: '',
          };
          state.descriptions.set(parent.key, parent);
          state.metadataProgress = parameterIndex + 1;

          if (slave === activeSlave && state.metadataProgress % 10 === 0) {
            metadataProgress = state.metadataProgress;
            refreshView();
          }
        }
      });

      if (!destroyed && selection === activeSelection) {
        state.parents = sortParents(
          [...state.descriptions.values()].filter((row): row is CoeParent => row.subIndex === 0) as CoeParent[],
        );
        state.metadataLoaded = true;
      }
    } catch (error) {
      if (selection === activeSelection) state.metadataError = error instanceof Error ? error.message : String(error);
    } finally {
      state.metadataLoading = false;
      if (slave === activeSlave) {
        syncActiveState();
        if (state.metadataLoaded) {
          await tick();
          scanVisibleRows();
        } else if (!state.metadataError) {
          const latestSelection = activeSelection;
          queueMicrotask(() => {
            if (!destroyed && slave === activeSlave && !state.metadataLoading && !state.metadataLoaded) {
              void loadSlaveMetadata(slave, latestSelection);
            }
          });
        }
      }
    }
  }

  let activeSelection = 0;
  async function selectSlave(slave: number) {
    activeSelection++;
    activeSlave = slave;
    cancelLiveRefresh();
    readQueue = [];
    queuedReads.clear();
    previousVisibleKeys.clear();

    syncActiveState();
    await tick();
    scanVisibleRows();

    if (!getState(slave).metadataLoaded) await loadSlaveMetadata(slave, activeSelection);
  }

  function requestId(request: ReadRequest): string {
    return `${request.slave}/${request.key}`;
  }

  function rowForKey(slave: number, key: string): CoeRow | undefined {
    return getState(slave).descriptions.get(key);
  }

  function enqueueRead(slave: number, row: CoeRow, force: boolean, live = false) {
    if (!isReadable(row)) return;
    const state = getState(slave);
    const request = { slave, key: row.key, live };
    const id = requestId(request);
    if (queuedReads.has(id) || (activeRead && requestId(activeRead) === id)) return;
    if (!force && state.values.has(row.key)) return;

    queuedReads.add(id);
    readQueue.push(request);
  }

  function visibleRows(): HTMLElement[] {
    if (!tableScrollEl || tableScrollEl.clientWidth === 0 || tableScrollEl.clientHeight === 0) return [];
    const root = tableScrollEl.getBoundingClientRect();
    return Array.from(tableScrollEl.querySelectorAll<HTMLElement>('[data-coe-row-key]')).filter((element) => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0
        && rect.bottom >= root.top - 40
        && rect.top <= root.bottom + 40
        && rect.right >= root.left
        && rect.left <= root.right;
    });
  }

  function scanVisibleRows(force = false, live = false) {
    if (!active) {
      readQueue = [];
      queuedReads.clear();
      previousVisibleKeys.clear();
      cancelLiveRefresh();
      refreshView();
      return;
    }

    const currentRows = visibleRows();
    const currentKeys = new Set(currentRows.map((element) => element.dataset.coeRowKey).filter(Boolean) as string[]);
    const state = getState(activeSlave);

    // Drop work that scrolled out of view before its read started.
    readQueue = readQueue.filter((request) => request.slave === activeSlave && currentKeys.has(request.key));
    queuedReads = new Set(readQueue.map(requestId));

    for (const element of currentRows) {
      const key = element.dataset.coeRowKey;
      if (!key) continue;
      const row = state.descriptions.get(key);
      if (row && (force || !previousVisibleKeys.has(key) || !state.values.has(key))) {
        enqueueRead(activeSlave, row, force || previousVisibleKeys.has(key), live);
      }
    }

    previousVisibleKeys = currentKeys;
    refreshView();
    if (readQueue.length > 0) {
      cancelLiveRefresh();
      void pumpReads();
    } else if (currentKeys.size === 0) {
      cancelLiveRefresh();
    }
  }

  function scheduleVisibleScan() {
    if (scanFrame || destroyed) return;
    scanFrame = requestAnimationFrame(() => {
      scanFrame = 0;
      scanVisibleRows();
    });
  }

  function handleScroll() {
    scheduleVisibleScan();
  }

  function pauseHiddenPanelReads() {
    readQueue = [];
    queuedReads.clear();
    previousVisibleKeys.clear();
    cancelLiveRefresh();
    refreshView();
  }

  function cancelLiveRefresh() {
    if (liveRefreshTimer !== null) {
      clearTimeout(liveRefreshTimer);
      liveRefreshTimer = null;
    }
  }

  function scheduleLiveRefresh() {
    if (!liveReadingEnabled || destroyed || !active || liveRefreshTimer !== null || previousVisibleKeys.size === 0) return;
    liveRefreshTimer = setTimeout(() => {
      liveRefreshTimer = null;
      scanVisibleRows(true, true);
    }, LIVE_REFRESH_PAUSE_MS);
  }

  function toggleLiveReading() {
    liveReadingEnabled = !liveReadingEnabled;
    if (liveReadingEnabled) {
      scanVisibleRows(true, true);
      return;
    }

    cancelLiveRefresh();
    readQueue = readQueue.filter((request) => !request.live);
    queuedReads = new Set(readQueue.map(requestId));
    refreshView();
  }

  async function pumpReads() {
    if (reading) return;
    reading = true;

    try {
      while (!destroyed && readQueue.length > 0) {
        const request = readQueue.shift()!;
        queuedReads.delete(requestId(request));
        const row = rowForKey(request.slave, request.key);
        if (!row || request.slave !== activeSlave) continue;

        activeRead = request;
        refreshView();
        const state = getState(request.slave);
        try {
          const result = await runSerial(() => systemService.readCoeValue(
            request.slave,
            row.index,
            row.subIndex,
            numericWidth(row.dataType) as 8 | 16 | 32,
          ));
          const raw = result.success && result.data ? Number(result.data.val) : NaN;
          state.values.set(row.key, Number.isFinite(raw) ? raw : null);
        } catch {
          state.values.set(row.key, null);
        }

        activeRead = null;
        if (request.slave === activeSlave) refreshView();
        if (readQueue.length > 0) await new Promise((resolve) => setTimeout(resolve, READ_GAP_MS));
      }
    } finally {
      activeRead = null;
      reading = false;
      if (readQueue.length > 0 && !destroyed) void pumpReads();
      else scheduleLiveRefresh();
    }
  }

  async function loadChildren(parent: CoeParent) {
    const slave = activeSlave;
    const state = getState(slave);
    if (!parent.hasChildren || parent.childrenLoaded || parent.childrenLoading) return;

    parent.childrenLoading = true;
    parent.childrenError = '';
    parents = [...state.parents];
    refreshView();

    try {
      const children: CoeRow[] = [];
      await runSerial(async () => {
        for (let subIndex = 1; subIndex < parent.elements; subIndex++) {
          if (destroyed || activeSlave !== slave) return;
          const result = await systemService.getCoeObjectInfo(slave, parent.parameterIndex, subIndex);
          if (!result.success || !result.data?.name || result.data.index == null) continue;
          const row = makeRow(parent.parameterIndex, subIndex, result.data);
          state.descriptions.set(row.key, row);
          children.push(row);
        }
      });
      parent.children = children.sort((a, b) => a.subIndex - b.subIndex);
      parent.childrenLoaded = true;
    } catch (error) {
      parent.childrenError = error instanceof Error ? error.message : String(error);
    } finally {
      parent.childrenLoading = false;
      if (slave === activeSlave) {
        parents = [...state.parents];
        refreshView();
        await tick();
        scanVisibleRows();
      }
    }
  }

  async function toggleExpand(parent: CoeParent) {
    const state = getState(activeSlave);
    if (state.expanded.has(parent.key)) {
      state.expanded.delete(parent.key);
    } else {
      state.expanded.add(parent.key);
      if (!parent.childrenLoaded) void loadChildren(parent);
    }
    expandedKeys = new Set(state.expanded);
    refreshView();
    await tick();
    scanVisibleRows();
  }

  async function fetchSlaves() {
    try {
      const result = await runSerial(() => systemService.getSlaveCount());
      const count = result.success && result.data !== undefined ? Math.max(0, Number(result.data) || 0) : 1;
      slaveList = Array.from({ length: count }, (_, index) => index);
    } catch {
      slaveList = [0];
    }
  }

  function openEditor(row: CoeRow) {
    if (!isWritable(row)) return;
    editingRow = row;
    editError = '';
    const raw = getState(activeSlave).values.get(row.key);
    if (raw == null) {
      editRaw = null;
      editDecimal = '';
      editHex = '';
    } else {
      const width = numericWidth(row.dataType)!;
      editRaw = unsignedValue(raw, width);
      editDecimal = String(isSigned(row.dataType) ? signedValue(raw, width) : editRaw);
      editHex = `0x${editRaw.toString(16).toUpperCase().padStart(width / 4, '0')}`;
    }
    dialogOpen = true;
  }

  function updateDecimal(value: string) {
    editDecimal = value;
    const row = editingRow;
    if (!row || !value.trim()) {
      editRaw = null;
      editHex = '';
      return;
    }
    const number = Number(value);
    const width = numericWidth(row.dataType)!;
    const signed = isSigned(row.dataType);
    const minimum = signed ? -(2 ** (width - 1)) : 0;
    const maximum = signed ? 2 ** (width - 1) - 1 : 2 ** width - 1;
    if (!Number.isInteger(number) || number < minimum || number > maximum) {
      editRaw = null;
      editHex = '';
      return;
    }
    editRaw = number < 0 ? number + 2 ** width : number;
    editHex = `0x${editRaw.toString(16).toUpperCase().padStart(width / 4, '0')}`;
  }

  function updateHex(value: string) {
    editHex = value;
    const row = editingRow;
    if (!row || !value.trim()) {
      editRaw = null;
      editDecimal = '';
      return;
    }
    const digits = value.trim().replace(/^0x/i, '');
    const raw = Number.parseInt(digits, 16);
    const width = numericWidth(row.dataType)!;
    if (!/^[0-9a-f]+$/i.test(digits) || !Number.isInteger(raw) || raw < 0 || raw >= 2 ** width) {
      editRaw = null;
      editDecimal = '';
      return;
    }
    editRaw = raw;
    editDecimal = String(isSigned(row.dataType) ? signedValue(raw, width) : raw);
    editHex = `0x${raw.toString(16).toUpperCase().padStart(width / 4, '0')}`;
  }

  async function commitWrite() {
    if (!editingRow || editRaw === null || isWriting) {
      editError = 'Enter a valid decimal or hexadecimal value.';
      return;
    }

    const row = editingRow;
    const slave = activeSlave;
    const raw = editRaw;
    isWriting = true;
    editError = '';
    try {
      const result = await runSerial(() => systemService.writeCoeValue(
        slave,
        row.index,
        row.subIndex,
        raw,
        numericWidth(row.dataType) as 8 | 16 | 32,
      ));
      if (!result.success) throw new Error(result.error || 'Could not write this CoE value');
      getState(slave).values.set(row.key, raw);
      if (slave === activeSlave) refreshView();
      dialogOpen = false;
      editingRow = null;
    } catch (error) {
      editError = error instanceof Error ? error.message : String(error);
    } finally {
      isWriting = false;
    }
  }

  function closeEditor() {
    if (isWriting) return;
    dialogOpen = false;
    editingRow = null;
    editError = '';
  }

  function handleDialogKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') closeEditor();
    if (event.key === 'Enter') void commitWrite();
  }

  function refreshVisibleValues() {
    cancelLiveRefresh();
    scanVisibleRows(true);
  }

  onMount(async () => {
    await fetchSlaves();
    if (slaveList.length > 0) await selectSlave(slaveList[0]);
    await tick();
    if (tableScrollEl) {
      resizeObserver = new ResizeObserver(scheduleVisibleScan);
      resizeObserver.observe(tableScrollEl);
      visibilityObserver = new IntersectionObserver((entries) => {
        if (active && entries.some((entry) => entry.isIntersecting)) scheduleVisibleScan();
      });
      visibilityObserver.observe(tableScrollEl);
      if (active) scanVisibleRows();
    }
  });

  onDestroy(() => {
    destroyed = true;
    resizeObserver?.disconnect();
    visibilityObserver?.disconnect();
    cancelLiveRefresh();
    if (scanFrame) cancelAnimationFrame(scanFrame);
    readQueue = [];
    queuedReads.clear();
  });

  $: activeState = getState(activeSlave);
  $: if (active) scheduleVisibleScan();
  $: if (!active) pauseHiddenPanelReads();
  $: statusText = metadataLoading
    ? `Loading descriptions ${metadataProgress}/${metadataTotal || '…'}`
    : metadataError
      ? 'Metadata unavailable'
      : activeState.parents.length === 0
        ? 'No CoE objects'
        : reading || readQueue.length > 0
          ? 'Reading visible values'
          : 'Ready';

  function accessClass(access: string): string {
    const value = access.toUpperCase();
    if (value.includes('W')) return 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300';
    return 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300';
  }

</script>

<div class="flex h-full min-h-0 flex-col overflow-hidden bg-background text-foreground">
  <header class="flex shrink-0 flex-wrap items-center gap-2 border-b border-border bg-muted px-3 py-2">
    <span class="mr-1 whitespace-nowrap text-[11px] font-semibold tracking-wide text-muted-foreground">EtherCAT CoE</span>

    <div class="flex min-w-0 flex-1 flex-wrap gap-1" role="group" aria-label="EtherCAT slaves">
      {#each slaveList as slave (slave)}
        <button
          type="button"
          aria-pressed={slave === activeSlave}
          class="rounded-full border px-3 py-1 text-[11px] transition-colors {slave === activeSlave
            ? 'border-transparent bg-blue-100 font-medium text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
            : 'border-zinc-300 text-zinc-500 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-400 dark:hover:bg-zinc-700'}"
          on:click={() => selectSlave(slave)}
        >Slave {slave}</button>
      {/each}
    </div>

    <button
      type="button"
      class="inline-flex shrink-0 items-center gap-1.5 rounded border border-zinc-300 px-2 py-1 text-[10px] text-zinc-600 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-700"
      title="Read values for rows currently visible in the table"
      disabled={metadataLoading || parents.length === 0}
      on:click={refreshVisibleValues}
    >
      <RefreshCw class="size-3" />
      Refresh visible
    </button>

    <span class="shrink-0 rounded-full px-2 py-1 text-[10px] font-medium {metadataError
      ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
      : metadataLoading || reading || readQueue.length > 0
        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'}">{statusText}</span>

    <button
      type="button"
      aria-pressed={liveReadingEnabled}
      class="inline-flex shrink-0 items-center gap-1.5 rounded border px-2 py-1 text-[10px] font-medium transition-colors {liveReadingEnabled
        ? 'border-red-300 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40'
        : 'border-zinc-300 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-700'}"
      on:click={toggleLiveReading}
    >{liveReadingEnabled ? 'Stop live' : 'Start live'}</button>
  </header>

  <div
    class="min-h-0 flex-1 overflow-auto"
    bind:this={tableScrollEl}
    on:scroll={handleScroll}
  >
    {#if slaveList.length === 0}
      <div class="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-xs text-zinc-500">
        <p class="font-medium">No EtherCAT slaves found</p>
        <p>Connect a slave and initialize EtherCAT to view CoE objects.</p>
      </div>
    {:else if metadataLoading && parents.length === 0}
      <div class="flex h-full flex-col items-center justify-center gap-3 text-xs text-zinc-500">
        <span class="size-5 animate-spin rounded-full border-2 border-blue-500/30 border-t-blue-500"></span>
        <span>{statusText}</span>
      </div>
    {:else if metadataError}
      <div class="flex h-full flex-col items-center justify-center gap-3 px-4 text-center text-xs">
        <p class="text-red-500">Could not load CoE descriptions: {metadataError}</p>
        <button class="rounded bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-700" on:click={() => selectSlave(activeSlave)}>
          Retry descriptions
        </button>
      </div>
    {:else if parents.length === 0}
      <div class="flex h-full items-center justify-center text-xs text-zinc-500">No CoE objects reported for this slave.</div>
    {:else}
      <table class="w-full border-collapse text-[11px]" style="table-layout:fixed">
        <colgroup>
          <col style="width: 128px" />
          <col />
          <col style="width: 64px" />
          <col style="width: 190px" />
        </colgroup>
        <thead class="sticky top-0 z-10 bg-zinc-100 dark:bg-zinc-800">
          <tr>
            <th class="border-b border-zinc-200 px-2 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">Index</th>
            <th class="border-b border-zinc-200 px-2 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">Name</th>
            <th class="border-b border-zinc-200 px-2 py-2 text-center text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">Flags</th>
            <th class="border-b border-zinc-200 px-2 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">Value</th>
          </tr>
        </thead>
        <tbody>
          {#each parents as parent (parent.key)}
            <tr
              data-coe-row-key={parent.key}
              class="h-7.5 border-b border-cyan-100/70 odd:bg-cyan-50/60 hover:bg-cyan-100/70 dark:border-zinc-800 odd:dark:bg-cyan-950/15 dark:hover:bg-zinc-800 {isWritable(parent) ? 'cursor-pointer' : ''}"
              title={isWritable(parent) ? 'Double-click to edit this value' : undefined}
              on:dblclick={() => openEditor(parent)}
              on:keydown={(event) => event.key === 'Enter' && openEditor(parent)}
              tabindex={isWritable(parent) ? 0 : undefined}
            >
              <td class="overflow-hidden px-2">
                <div class="flex items-center gap-1 truncate">
                  {#if parent.hasChildren}
                    <button
                      type="button"
                      class="flex size-4 shrink-0 items-center justify-center rounded border border-zinc-300 text-[9px] text-zinc-500 hover:border-blue-400 hover:text-blue-600 dark:border-zinc-600 dark:text-zinc-400"
                      aria-label={expandedKeys.has(parent.key) ? `Collapse ${parent.name}` : `Expand ${parent.name}`}
                      aria-expanded={expandedKeys.has(parent.key)}
                      on:click|stopPropagation={() => toggleExpand(parent)}
                    >{expandedKeys.has(parent.key) ? '−' : '+'}</button>
                  {:else}<span class="w-4 shrink-0"></span>{/if}
                  <span class="truncate font-mono text-zinc-600 dark:text-zinc-300">{parent.indexText}</span>
                </div>
              </td>
              <td class="truncate px-2 text-zinc-800 dark:text-zinc-200" title={parent.name}>{parent.name}</td>
              <td class="px-2 text-center"><span class="rounded px-1.5 py-0.5 text-[9px] font-semibold {accessClass(parent.access)}">{parent.access || '—'}</span></td>
              <td class="px-2">
                <div class="flex min-w-0 items-center gap-1.5 font-mono text-zinc-700 dark:text-zinc-200">
                  {#if isWritable(parent)}<Pencil class="size-3 shrink-0 text-blue-500" />{/if}
                  <span class="truncate">{displayedValues.has(parent.key)
                    ? formatValue(parent, displayedValues.get(parent.key))
                    : pendingValueKeys.has(parent.key) ? '…' : ''}</span>
                </div>
              </td>
            </tr>

            {#if expandedKeys.has(parent.key)}
              {#if parent.childrenLoading}
                <tr class="h-7"><td colspan="4" class="px-9 text-[10px] italic text-zinc-500">Loading subobjects…</td></tr>
              {:else if parent.childrenError}
                <tr class="h-7"><td colspan="4" class="px-9 text-[10px] text-red-500">{parent.childrenError}</td></tr>
              {:else}
                {#each parent.children as child (child.key)}
                  <tr
                    data-coe-row-key={child.key}
                    class="h-7 border-b border-cyan-100/70 odd:bg-cyan-50/60 hover:bg-cyan-100/70 dark:border-zinc-800 odd:dark:bg-cyan-950/15 dark:hover:bg-zinc-800 {isWritable(child) ? 'cursor-pointer' : ''}"
                    title={isWritable(child) ? 'Double-click to edit this value' : undefined}
                    on:dblclick={() => openEditor(child)}
                    on:keydown={(event) => event.key === 'Enter' && openEditor(child)}
                    tabindex={isWritable(child) ? 0 : undefined}
                  >
                    <td class="overflow-hidden px-2 pl-9"><span class="truncate font-mono text-zinc-500 dark:text-zinc-400">{child.indexText}</span></td>
                    <td class="truncate px-2 text-zinc-700 dark:text-zinc-300" title={child.name}>{child.name}</td>
                    <td class="px-2 text-center"><span class="rounded px-1.5 py-0.5 text-[9px] font-semibold {accessClass(child.access)}">{child.access || '—'}</span></td>
                    <td class="px-2">
                      <div class="flex min-w-0 items-center gap-1.5 font-mono text-zinc-700 dark:text-zinc-200">
                        {#if isWritable(child)}<Pencil class="size-3 shrink-0 text-blue-500" />{/if}
                        <span class="truncate">{displayedValues.has(child.key)
                          ? formatValue(child, displayedValues.get(child.key))
                          : pendingValueKeys.has(child.key) ? '…' : ''}</span>
                      </div>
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

{#if dialogOpen && editingRow}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <button
      type="button"
      class="absolute inset-0 size-full"
      aria-label="Close CoE editor"
      on:click={closeEditor}
    ></button>
    <dialog
      open
      aria-labelledby="coe-edit-title"
      tabindex="0"
      class="relative z-10 m-0 w-full max-w-md overflow-hidden rounded-lg border border-border bg-card p-0 text-card-foreground shadow-2xl"
      on:keydown={handleDialogKeydown}
    >
      <header class="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <h2 id="coe-edit-title" class="text-sm font-semibold">Edit CoE value</h2>
          <p class="mt-0.5 text-[11px] text-zinc-500">{editingRow.indexText} · {editingRow.name}</p>
        </div>
        <button type="button" class="rounded px-2 py-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800" on:click={closeEditor} aria-label="Close">×</button>
      </header>

      <div class="space-y-3 p-4">
        <label class="grid grid-cols-[72px_1fr] items-center gap-2 text-xs">
          <span class="text-zinc-600 dark:text-zinc-400">Decimal</span>
          <input class="rounded border border-input bg-background px-2 py-1.5 font-mono" value={editDecimal} on:input={(event) => updateDecimal(event.currentTarget.value)} />
        </label>
        <label class="grid grid-cols-[72px_1fr] items-center gap-2 text-xs">
          <span class="text-zinc-600 dark:text-zinc-400">Hex</span>
          <input class="rounded border border-input bg-background px-2 py-1.5 font-mono" value={editHex} on:input={(event) => updateHex(event.currentTarget.value)} placeholder="0x…" />
        </label>
        <p class="text-[10px] text-zinc-500">Type: {editingRow.dataType} · {numericWidth(editingRow.dataType)} bits</p>
        {#if editError}<p class="rounded border border-red-300 bg-red-50 p-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{editError}</p>{/if}
      </div>

      <footer class="flex justify-end gap-2 border-t border-border bg-muted px-4 py-3">
        <button type="button" class="rounded px-3 py-1.5 text-xs text-zinc-600 hover:bg-zinc-200 disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-zinc-700" on:click={closeEditor} disabled={isWriting}>Cancel</button>
        <button type="button" class="rounded bg-blue-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50" on:click={commitWrite} disabled={isWriting}>{isWriting ? 'Writing…' : 'Write value'}</button>
      </footer>
    </dialog>
  </div>
{/if}
