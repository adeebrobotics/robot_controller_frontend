<!-- src/lib/components/CoeValueDialog.svelte -->
<script lang="ts">
  type CoeDialogInit = {
    title?: string;
    baseDataType?: string;      // e.g. "U8" | "U16" | "U32" | "U64" | "S16" | "INT" | ...
    initialValueText?: string;  // table cell value (decimal or 0x...)
  };

  export let open = false;
  export let init: CoeDialogInit = {};
  export let onCancel: () => void = () => {};
  export let onOk: (value: { raw: bigint; bitSize: 8 | 16 | 32 | 64; dec: string; hex: string }) => void = () => {};

  function bitSizeFromType(t: string): 8 | 16 | 32 | 64 {
    const x = (t || '').trim().toUpperCase();
    if (x.includes('64')) return 64;
    if (x.includes('32')) return 32;
    if (x.includes('16')) return 16;
    return 8;
  }

  /**
   * Signed/unsigned is a display interpretation of the same raw bits (two's complement).
   * `raw` is always stored as an unsigned bitfield; only decimal parsing/printing changes.
   */
  function isSignedType(t: string | null | undefined): boolean {
    const x = (t || '').trim().toUpperCase();
    if (!x) return false;

    if (x.startsWith('U')) return false;
    if (x.includes('USINT')) return false;
    if (x.includes('UINT')) return false;
    if (x.includes('UDINT')) return false;
    if (x.includes('ULINT')) return false;

    if (x.startsWith('S')) return true;
    if (x === 'INT') return true;
    if (x.includes('SINT')) return true;
    if (x.includes('DINT')) return true;
    if (x.includes('LINT')) return true;

    return false;
  }

  function maskForBits(bits: number): bigint {
    if (bits <= 0) return 0n;
    if (bits >= 128) throw new Error('Bit size too large');
    return (1n << BigInt(bits)) - 1n;
  }

  function clampToBitsUnsigned(v: bigint, bits: number): bigint {
    return v & maskForBits(bits);
  }

  function toSignedDec(rawBits: bigint, bits: 8 | 16 | 32 | 64): string {
    const mod = 1n << BigInt(bits);
    const signBit = 1n << BigInt(bits - 1);
    const masked = rawBits & (mod - 1n);
    const signed = (masked & signBit) !== 0n ? masked - mod : masked;
    return signed.toString(10);
  }

  function signedDecToRaw(dec: bigint, bits: 8 | 16 | 32 | 64): bigint {
    const mod = 1n << BigInt(bits);
    return ((dec % mod) + mod) % mod;
  }

  function parseDec(s: string): bigint {
    const t = s.trim();
    if (!t) return 0n;
    return BigInt(t);
  }

  function parseHex(s: string): bigint {
    const t = s.trim().toLowerCase();
    if (!t) return 0n;
    const u = t.startsWith('0x') ? t : `0x${t}`;
    return BigInt(u);
  }

  function parseBin(s: string): bigint {
    const t = s.replace(/\s+/g, '').trim();
    if (!t) return 0n;
    if (!/^[01]+$/.test(t)) throw new Error('Binary must contain only 0/1');
    return BigInt('0b' + t);
  }

  function toHex(v: bigint, bits: number): string {
    const digits = Math.ceil(bits / 4);
    return '0x' + v.toString(16).toUpperCase().padStart(digits, '0');
  }

  function toBin(v: bigint, bits: number): string {
    return v.toString(2).padStart(bits, '0');
  }

  function toGroupedBytes(v: bigint, bits: number): string {
    const bytes = Math.ceil(bits / 8);
    const hex = v.toString(16).toUpperCase().padStart(bytes * 2, '0');
    const parts: string[] = [];
    for (let i = 0; i < hex.length; i += 2) parts.push(hex.slice(i, i + 2));
    return parts.join(' ');
  }

  function u32ToFloat(u: number): number {
    const buf = new ArrayBuffer(4);
    const dv = new DataView(buf);
    dv.setUint32(0, u >>> 0, true);
    return dv.getFloat32(0, true);
  }

  function floatToU32(f: number): number {
    const buf = new ArrayBuffer(4);
    const dv = new DataView(buf);
    dv.setFloat32(0, f, true);
    return dv.getUint32(0, true);
  }

  function u64ToFloat(u: bigint): number {
    const buf = new ArrayBuffer(8);
    const dv = new DataView(buf);
    dv.setBigUint64(0, u, true);
    return dv.getFloat64(0, true);
  }

  function floatToU64(f: number): bigint {
    const buf = new ArrayBuffer(8);
    const dv = new DataView(buf);
    dv.setFloat64(0, f, true);
    return dv.getBigUint64(0, true);
  }

  // =========================
  // Internal state
  // =========================
  let bitSize: 8 | 16 | 32 | 64 = 32;
  let raw: bigint = 0n;

  let signedDisplay = false;

  let decText = '';
  let hexText = '';
  let binText = '';
  let floatText = '';
  let groupedBytesText = '';
  let error: string | null = null;

  let boolValue: 0 | 1 = 0;
  let selectedBit = 0;

  function rebuildFields() {
    raw = clampToBitsUnsigned(raw, bitSize);

    decText = signedDisplay ? toSignedDec(raw, bitSize) : raw.toString(10);
    hexText = toHex(raw, bitSize);
    binText = toBin(raw, bitSize);
    groupedBytesText = toGroupedBytes(raw, bitSize);

    boolValue = (raw & 1n) === 1n ? 1 : 0;
    if (selectedBit >= bitSize) selectedBit = bitSize - 1;

    if (bitSize === 32) {
      const u = Number(raw & 0xffff_ffffn);
      floatText = String(u32ToFloat(u));
    } else if (bitSize === 64) {
      floatText = String(u64ToFloat(raw));
    } else {
      floatText = '';
    }
  }

  function setFromDecInput(v: string) {
    error = null;
    try {
      const parsed = parseDec(v);
      raw = signedDisplay ? signedDecToRaw(parsed, bitSize) : clampToBitsUnsigned(parsed, bitSize);
      rebuildFields();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }

  function setFromHexInput(v: string) {
    error = null;
    try {
      raw = clampToBitsUnsigned(parseHex(v), bitSize);
      rebuildFields();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }

  function setFromBinInput(v: string) {
    error = null;
    try {
      raw = clampToBitsUnsigned(parseBin(v), bitSize);
      rebuildFields();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }

  function setFromFloatInput(v: string) {
    error = null;
    try {
      const f = Number(v);
      if (!Number.isFinite(f)) throw new Error('Invalid float');

      if (bitSize === 32) raw = BigInt(floatToU32(f));
      else if (bitSize === 64) raw = floatToU64(f);
      else throw new Error('Float only supported for 32/64 bits');

      raw = clampToBitsUnsigned(raw, bitSize);
      rebuildFields();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }

  function changeBitSize(b: 8 | 16 | 32 | 64) {
    bitSize = b;
    raw = clampToBitsUnsigned(raw, bitSize);
    if (selectedBit >= bitSize) selectedBit = bitSize - 1;
    rebuildFields();
  }

  function setBool(v: 0 | 1) {
    boolValue = v;
    raw = v === 1 ? (raw | 1n) : (raw & ~1n);
    rebuildFields();
  }

  function toggleSelectedBit() {
    const mask = 1n << BigInt(selectedBit);
    raw = raw ^ mask;
    rebuildFields();
  }

  // =========================
  // Initialization (when opened)
  // =========================
  let lastInitSig = '';

  $: if (open) {
    const sig = `${init.baseDataType ?? ''}|${init.initialValueText ?? ''}|${init.title ?? ''}`;
    if (sig !== lastInitSig) {
      lastInitSig = sig;

      bitSize = bitSizeFromType(init.baseDataType || 'U32');
      signedDisplay = isSignedType(init.baseDataType);

      const t = (init.initialValueText || '').trim();
      try {
        if (t.startsWith('0x') || t.startsWith('0X')) {
          raw = parseHex(t);
        } else {
          const dec = parseDec(t || '0');
          raw = signedDisplay ? signedDecToRaw(dec, bitSize) : dec;
        }
      } catch {
        raw = 0n;
      }

      raw = clampToBitsUnsigned(raw, bitSize);
      error = null;
      selectedBit = 0;
      rebuildFields();
    }
  } else {
    lastInitSig = '';
  }

  function ok() {
    if (error) return;
    onOk({ raw, bitSize, dec: decText, hex: hexText });
  }

  function focusHex() {
    const el = document.getElementById('coe-hex-input') as HTMLInputElement | null;
    el?.focus();
    el?.select();
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      ok();
      return;
    }
  }
</script>

{#if open}
  <button
    type="button"
    class="fixed inset-0 z-40 bg-black/50"
    aria-label="Close value dialog"
    on:click={onCancel}
  ></button>

  <dialog
    open
    aria-labelledby="coe-dialog-title"
    tabindex="0"
    class="fixed left-1/2 top-1/2 z-50 m-0 w-155 max-w-[calc(100vw-24px)] -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-background p-0 text-foreground shadow-2xl"
    on:keydown={onKeyDown}
  >
    <div class="p-3 border-b font-semibold text-sm flex items-center justify-between">
      <span id="coe-dialog-title">{init.title ?? 'Set Value Dialog'}</span>
      <button class="px-2 py-1 rounded border text-xs hover:bg-muted/40" on:click={focusHex}>Hex Edit…</button>
    </div>

    <div class="p-3 grid grid-cols-[90px_1fr] gap-2 items-center">
      <div class="text-xs opacity-80">Dec</div>
      <input
        class="w-full px-3 py-2 rounded-lg border bg-muted/20 font-mono outline-none"
        bind:value={decText}
        on:input={(e) => setFromDecInput((e.target as HTMLInputElement).value)}
      />

      <div class="text-xs opacity-80">Hex</div>
      <input
        id="coe-hex-input"
        class="w-full px-3 py-2 rounded-lg border bg-muted/20 font-mono outline-none"
        bind:value={hexText}
        on:input={(e) => setFromHexInput((e.target as HTMLInputElement).value)}
      />

      <div class="text-xs opacity-80">Float</div>
      <input
        class="w-full px-3 py-2 rounded-lg border bg-muted/20 font-mono outline-none disabled:opacity-50"
        bind:value={floatText}
        disabled={!(bitSize === 32 || bitSize === 64)}
        on:input={(e) => setFromFloatInput((e.target as HTMLInputElement).value)}
      />

      <div class="text-xs opacity-80">Binary</div>
      <input
        class="w-full px-3 py-2 rounded-lg border bg-muted/20 font-mono outline-none"
        bind:value={binText}
        on:input={(e) => setFromBinInput((e.target as HTMLInputElement).value)}
      />
    </div>

    <div class="px-3 pb-3 grid grid-cols-2 gap-3">
      <div class="rounded-lg border p-3">
        <div class="text-xs opacity-80 mb-2">Bool</div>
        <div class="flex gap-2">
          <button
            class="px-3 py-1 rounded border text-xs hover:bg-muted/40"
            aria-pressed={boolValue === 0}
            on:click={() => setBool(0)}
          >
            0
          </button>
          <button
            class="px-3 py-1 rounded border text-xs hover:bg-muted/40"
            aria-pressed={boolValue === 1}
            on:click={() => setBool(1)}
          >
            1
          </button>
        </div>

        <div class="text-xs opacity-80 mt-4 mb-2">Binary (bytes)</div>
        <div class="font-mono text-sm">{groupedBytesText}</div>
      </div>

      <div class="rounded-lg border p-3">
        <div class="text-xs opacity-80 mb-2">Bit Toggle</div>
        <div class="flex items-center gap-2">
          <div class="text-xs opacity-80">Bit</div>
          <input
            class="w-24 px-2 py-1 rounded border bg-muted/20 font-mono outline-none"
            type="number"
            min="0"
            max={bitSize - 1}
            bind:value={selectedBit}
          />
          <button class="px-3 py-1 rounded border text-xs hover:bg-muted/40" on:click={toggleSelectedBit}>
            Toggle
          </button>
        </div>

        <div class="text-xs opacity-80 mt-4 mb-2">Bit Size</div>
        <div class="flex gap-2 flex-wrap">
          <button
            class="px-3 py-1 rounded border text-xs hover:bg-muted/40"
            on:click={() => changeBitSize(8)}
            aria-pressed={bitSize === 8}
          >
            8
          </button>
          <button
            class="px-3 py-1 rounded border text-xs hover:bg-muted/40"
            on:click={() => changeBitSize(16)}
            aria-pressed={bitSize === 16}
          >
            16
          </button>
          <button
            class="px-3 py-1 rounded border text-xs hover:bg-muted/40"
            on:click={() => changeBitSize(32)}
            aria-pressed={bitSize === 32}
          >
            32
          </button>
          <button
            class="px-3 py-1 rounded border text-xs hover:bg-muted/40"
            on:click={() => changeBitSize(64)}
            aria-pressed={bitSize === 64}
          >
            64
          </button>
        </div>

        {#if error}
          <div class="mt-2 text-xs text-red-400">{error}</div>
        {/if}
      </div>
    </div>

    <div class="p-3 border-t flex justify-end gap-2">
      <button class="px-3 py-2 rounded-lg border hover:bg-muted/50 text-sm" on:click={onCancel}>
        Cancel
      </button>
      <button
        class="px-3 py-2 rounded-lg border bg-primary/20 hover:bg-primary/30 text-sm disabled:opacity-50"
        disabled={!!error}
        on:click={ok}
      >
        OK
      </button>
    </div>
  </dialog>
{/if}
