<script lang="ts">
  import apiReference from '$lib/content/api-reference.json';
  import AdeebLogo from '$lib/assets/Adeeb.png';
  import { Label } from '$lib/components/ui/label';
  import { Switch } from '$lib/components/ui/switch';
  import { Input } from '$lib/components/ui/input';
  import { systemService } from '$lib/services/system.service';
  import { onMount } from 'svelte';
  import { ethercatErrors, motionErrors } from '$lib/content/info-errors';
  import { ArrowLeft } from '@lucide/svelte';

  type ApiRoute = {
    method: string;
    path: string;
    description: string;
    payload?: string;
    response?: string;
  };

  type EndpointDefinition = {
    api?: ApiRoute;
    start?: ApiRoute;
    check?: ApiRoute;
  } | ApiRoute;

  const titleFor = (key: string) => key
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  function routesFor(definition: EndpointDefinition): ApiRoute[] {
    const entry = definition as { api?: ApiRoute; start?: ApiRoute; check?: ApiRoute };
    if (entry.start || entry.check) {
      return [entry.start, entry.check].filter((route): route is ApiRoute => Boolean(route));
    }
    return [entry.api ?? definition as ApiRoute];
  }

  const apiGroups = Object.entries(apiReference.api_reference.endpoints).map(([key, definitions]) => ({
    key,
    title: titleFor(key),
    endpoints: Object.entries(definitions as Record<string, EndpointDefinition>).map(([name, definition]) => ({
      name,
      routes: routesFor(definition),
    })),
  }));

  let apiSearch = $state('');
  let errorSearch = $state('');
  let navLocked = $state(true);
  let licenseStatus = $state<'loading' | 'valid' | 'invalid' | 'unavailable'>('loading');
  let softwareVersion = $state('Loading…');
  const isDevelopmentBuild = import.meta.env.NODE_ENV === 'development';

  onMount(async () => {
    const [licenseResult, versionResult] = await Promise.all([
      systemService.verifyLicense(),
      systemService.getSoftwareVersion(),
    ]);
    licenseStatus = licenseResult.success ? (licenseResult.data ? 'valid' : 'invalid') : 'unavailable';
    const backendVersion = versionResult.data?.version;
    softwareVersion = versionResult.success && backendVersion
      ? `${backendVersion}${isDevelopmentBuild && !backendVersion.toLowerCase().endsWith('-dev') ? '-dev' : ''}`
      : 'Unavailable';
  });

  const visibleApiGroups = $derived.by(() => {
    const query = apiSearch.trim().toLowerCase();
    return apiGroups
      .map((group) => ({
        ...group,
        endpoints: group.endpoints.filter(({ name, routes }) =>
          !query || `${name} ${routes.map((route) => `${route.path} ${route.description}`).join(' ')}`
            .toLowerCase()
            .includes(query)
        ),
      }))
      .filter((group) => group.endpoints.length > 0);
  });

  const visibleMotionErrors = $derived.by(() => filterErrors(motionErrors, errorSearch));
  const visibleEthercatErrors = $derived.by(() => filterErrors(ethercatErrors, errorSearch));
  function filterErrors(errors: typeof motionErrors, queryText: string) {
    const query = queryText.trim().toLowerCase();
    return errors.filter(({ code, description }) =>
      !query || `${code} ${alarmCodeFor(code) ?? ''} ${description}`.toLowerCase().includes(query)
    );
  }

  function alarmCodeFor(code: string): string | null {
    const value = Number.parseInt(code, 16);
    return value >= 0x1000 ? `0x${(value + 0x1000).toString(16).toUpperCase()}` : null;
  }
</script>

<svelte:head>
  <title>Info | Adeeb Robotics Controller</title>
  <meta name="description" content="API reference, controller error codes, and application information." />
</svelte:head>

<div class="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6 lg:px-8">
  <div class="mb-5 pt-6">
    <a href="/" class="mb-4 inline-flex items-center gap-2 rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm font-medium text-primary transition-colors hover:border-primary/50 hover:bg-primary/15">
      <ArrowLeft class="size-4" />
      Back to controller
    </a>
    <p class="text-sm font-medium uppercase tracking-[0.18em] text-primary">Adeeb Robotics Controller</p>
    <h1 class="mt-2 text-3xl font-semibold tracking-tight">Information</h1>
    <p class="mt-2 max-w-3xl text-muted-foreground">
      Browse the controller API, understand motion and EtherCAT result codes, and view application details.
    </p>
  </div>

  <nav
    class="z-20 mb-8 flex flex-wrap items-center gap-2 rounded-xl border bg-background/95 p-2 shadow-sm backdrop-blur"
    class:sticky={navLocked}
    class:top-0={navLocked}
    aria-label="Info page sections"
  >
    <a class="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90" href="/">
      <ArrowLeft class="size-4" />
      Back to controller
    </a>
    <a class="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent" href="#api-reference">API Reference</a>
    <a class="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent" href="#error-codes">Error Codes</a>
    <a class="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent" href="#about">About</a>
    <span class="flex-1"></span>
    <div class="flex items-center gap-2">
      <Label for="info-nav-lock" class="text-sm">Locking Option</Label>
      <Switch id="info-nav-lock" bind:checked={navLocked} aria-label="Keep section bar fixed while scrolling" />
    </div>
  </nav>

  <section id="api-reference" class="scroll-mt-20 space-y-5">
    <div>
      <h2 class="text-2xl font-semibold">API Reference</h2>
      <p class="mt-1 text-sm text-muted-foreground">
        Controller routes are grouped by function. Most commands use POST to start and GET to poll the same command’s result.
      </p>
    </div>

    <Input bind:value={apiSearch} placeholder="Search API names, routes, or descriptions..." aria-label="Search APIs" />

    {#if visibleApiGroups.length === 0}
      <p class="rounded-lg border p-5 text-sm text-muted-foreground">No APIs match that search.</p>
    {:else}
      <div class="space-y-4">
        {#each visibleApiGroups as group (group.key)}
          <section class="overflow-hidden rounded-xl border bg-card">
            <h3 class="border-b bg-muted/40 px-4 py-3 text-lg font-medium">{group.title}</h3>
            <div class="divide-y">
              {#each group.endpoints as endpoint (endpoint.name)}
                <details class="group px-4 py-3">
                  <summary class="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1">
                    <code class="text-sm font-semibold text-primary">{endpoint.name}</code>
                    <span class="text-xs text-muted-foreground">{endpoint.routes.length} route{endpoint.routes.length === 1 ? '' : 's'}</span>
                    <span class="ml-auto text-xs text-muted-foreground group-open:hidden">Show details</span>
                    <span class="ml-auto hidden text-xs text-muted-foreground group-open:inline">Hide details</span>
                  </summary>
                  <div class="mt-3 space-y-3 pl-1">
                    {#each endpoint.routes as route, routeIndex (`${route.method}-${route.path}-${routeIndex}`)}
                      <div class="rounded-lg bg-muted/30 p-3">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="rounded bg-primary/10 px-2 py-1 text-xs font-bold text-primary">{route.method}</span>
                          <code class="break-all text-xs">{route.path}</code>
                        </div>
                        <p class="mt-2 text-sm">{route.description}</p>
                        <div class="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                          {#if route.payload}<span>Payload: <code>{route.payload}</code></span>{/if}
                          {#if route.response}<span>Response: <code>{route.response}</code></span>{/if}
                        </div>
                      </div>
                    {/each}
                  </div>
                </details>
              {/each}
            </div>
          </section>
        {/each}
      </div>
    {/if}
  </section>

  <section id="error-codes" class="mt-14 scroll-mt-20 space-y-5">
    <div>
      <h2 class="text-2xl font-semibold">Error Codes</h2>
      <p class="mt-1 max-w-4xl text-sm text-muted-foreground">
        Motion alarm codes use the 0x2000 range: each is 0x1000 plus its corresponding Appendix B motion error code. For example, joint velocity limits error 0x100B maps to alarm 0x200B. An alarm triggers a quick stop and blocks motion and I/O commands until cleared; clearing alarms also clears queued motion and I/O commands. Axis and group alarm states are reported separately.
      </p>
    </div>

    <Input bind:value={errorSearch} placeholder="Search error or alarm codes..." aria-label="Search error codes" />

    <section class="overflow-hidden rounded-xl border bg-card">
      <h3 class="border-b bg-muted/40 px-4 py-3 text-lg font-medium">Motion result codes and alarm equivalents</h3>
      <div class="divide-y">
        {#each visibleMotionErrors as error (error.code)}
          <div class="grid gap-1 px-4 py-3 sm:grid-cols-[6rem_6rem_minmax(0,1fr)] sm:gap-4">
            <code class="text-sm font-semibold text-primary">{error.code}</code>
            <span class="text-xs text-muted-foreground">{alarmCodeFor(error.code) ?? '—'}</span>
            <p class="text-sm leading-relaxed">{error.description}</p>
          </div>
        {/each}
        {#if visibleMotionErrors.length === 0}
          <p class="px-4 py-5 text-sm text-muted-foreground">No motion codes match that search.</p>
        {/if}
      </div>
    </section>

    <section class="overflow-hidden rounded-xl border bg-card">
      <h3 class="border-b bg-muted/40 px-4 py-3 text-lg font-medium">EtherCAT and CoE result codes</h3>
      <div class="divide-y">
        {#each visibleEthercatErrors as error (error.code)}
          <div class="grid gap-1 px-4 py-3 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-4">
            <code class="text-sm font-semibold text-primary">{error.code}</code>
            <p class="text-sm leading-relaxed">{error.description}</p>
          </div>
        {/each}
        {#if visibleEthercatErrors.length === 0}
          <p class="px-4 py-5 text-sm text-muted-foreground">No EtherCAT codes match that search.</p>
        {/if}
      </div>
    </section>
  </section>

  <section id="about" class="mt-14 scroll-mt-20 space-y-5">
    <div>
      <h2 class="text-2xl font-semibold">About</h2>
      <p class="mt-1 text-sm text-muted-foreground">Application and license information.</p>
    </div>

    <div class="grid gap-5 rounded-xl border bg-card p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div class="space-y-4">
        <div>
          <h3 class="text-lg font-semibold">Adeeb Robotics Controller</h3>
          <p class="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Operator interface for connecting to the robot controller, managing configuration, jogging axes and groups, viewing the 3D robot, inspecting EtherCAT devices, and working with scripts.
          </p>
        </div>
        <dl class="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt class="text-muted-foreground">Software version</dt>
            <dd class="mt-1 font-medium">{softwareVersion}</dd>
          </div>
          <div>
            <dt class="text-muted-foreground">License status</dt>
            <dd class="mt-1 font-medium">
              {licenseStatus === 'loading' ? 'Checking…' : licenseStatus === 'valid' ? 'Valid' : licenseStatus === 'invalid' ? 'Invalid' : 'Unavailable'}
            </dd>
          </div>
        </dl>
      </div>
      <img src={AdeebLogo} alt="Adeeb Robotics" class="h-auto w-56 max-w-full" />
    </div>
  </section>
</div>
