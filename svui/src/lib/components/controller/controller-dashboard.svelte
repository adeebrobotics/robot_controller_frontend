<script lang="ts">
    import { onMount } from 'svelte';
    import * as Resizable from "$lib/components/ui/resizable";
    import EtherCAT from "$lib/components/panels/ethercat/ethercat.svelte";

    import ServerState from "$lib/components/panels/server_state/server_state.svelte";
    import Settings from "$lib/components/panels/settings/settings.svelte";
    import Scripting from "$lib/components/panels/scripting/scripting.svelte";
    import Viz3D from "$lib/components/panels/viz3d/viz3d.svelte";
    import Jog from "$lib/components/panels/jog/jog.svelte";
    import SysTray from "$lib/components/panels/systray/systray.svelte";
    import SplashScreen from "$lib/components/splash/splash_screen.svelte";
    import PanelDialog from "$lib/components/panels/shared/panel-dialog.svelte";
    import { Button } from "$lib/components/ui/button";
    import { ExternalLink, X } from "@lucide/svelte";

    import { ui } from "$lib/stores/system/ui.svelte";
    import { jogTab } from "$lib/components/panels/jog/jog-tab.svelte";
    import { config } from "$lib/stores/controller/config.svelte";

    let leftPaneSize = 39; // Default size percentage for the left pane
    let maxLeftPaneSize = 90; // Maximum size percentage for the left pane

    const splashDismissedKey = 'adeeb-controller-setup-dismissed';
    let showSplashScreen = $state(false);
    let scriptingTitle = $state('ARC Script Editor');

    onMount(() => {
        showSplashScreen = sessionStorage.getItem(splashDismissedKey) !== 'true';
    });

    function dismissSplashScreen() {
        sessionStorage.setItem(splashDismissedKey, 'true');
        ui.closeSetup();
        showSplashScreen = false;
    }

    const panelTitles: Record<string, string> = {
        scripting: 'ARC Script Editor',
        settings: 'Settings',
        jog: 'Jog Control',
        server_state: 'Server State',
        ethercat: 'EtherCAT'
    };
</script>

{#if !ui.compactMode()}
<div class="flex h-full">
    <Resizable.PaneGroup direction="horizontal" class="w-full h-full">
        <!-- Left sidebar pane - collapsible based on activePanel -->
        <!-- https://next.paneforge.com/docs/examples/conditional-panes -->
        {#if ui.activePanel()}
            <Resizable.Pane
                defaultSize={leftPaneSize}
                maxSize={maxLeftPaneSize}
                collapsible={true}
                collapsedSize={0}
                order={0}
                style="min-width: 520px;"
            >
                <div class="left-sp relative p-2 h-full flex flex-col overflow-hidden">
                    <!-- Keep the ARC editor controls without reserving a header row. -->
                    {#if ui.activePanel() === 'scripting'}
                        <div class="pointer-events-none absolute right-2 top-2 z-20 flex items-center gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                class="pointer-events-auto h-7 w-7 text-muted-foreground hover:text-foreground"
                                onclick={() => ui.undock('scripting')}
                                title="Undock into separate dialog"
                                aria-label="Undock into separate dialog"
                            >
                                <ExternalLink class="size-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                class="pointer-events-auto h-7 w-7 text-muted-foreground hover:text-foreground"
                                onclick={() => ui.setPanel(null)}
                                title="Close panel"
                                aria-label="Close panel"
                            >
                                <X class="size-4" />
                            </Button>
                        </div>
                    {:else}
                    <!-- Sidebar panel header with Undock and Close actions -->
                    <div class="flex items-center justify-between pb-2 mb-0 border-b shrink-0">
                        {#if ui.activePanel() === 'jog'}
                            <div class="flex items-center gap-1">
                                <Button
                                    variant={jogTab.activeTab === 'world' ? 'default' : 'outline'}
                                    size="sm"
                                    onclick={() => jogTab.setActiveTab('world')}
                                >
                                    <span class="w-2 h-2 rounded-full bg-blue-500"></span>
                                    World Jog
                                </Button>
                                <Button
                                    variant={jogTab.activeTab === 'axis' ? 'default' : 'outline'}
                                    size="sm"
                                    onclick={() => jogTab.setActiveTab('axis')}
                                >
                                    <span class="w-2 h-2 rounded-full bg-green-500"></span>
                                    Axis Jog
                                </Button>
                            </div>
                        {:else}
                            <span class="text-heading text-sm font-semibold">{panelTitles[ui.activePanel() ?? ''] ?? ''}</span>
                        {/if}
                        <div class="flex items-center gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                class="h-7 w-7 text-muted-foreground hover:text-foreground"
                                onclick={() => ui.undock(ui.activePanel()!)}
                                title="Undock into separate dialog"
                                aria-label="Undock into separate dialog"
                            >
                                <ExternalLink class="size-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                class="h-7 w-7 text-muted-foreground hover:text-foreground"
                                onclick={() => ui.setPanel(null)}
                                title="Close panel"
                                aria-label="Close panel"
                            >
                                <X class="size-4" />
                            </Button>
                        </div>
                    </div>
                    {/if}

                    <div class="flex-1 overflow-auto">
                        <div class="relative flex-col items-start gap-8 md:flex h-full">
                            <!-- Keep docked panels mounted and toggle visibility with CSS to prevent re-mounting -->
                            {#if !ui.isUndocked('scripting')}
                                <div style:display={ui.isPanel('scripting') ? 'block' : 'none'} class="w-full h-full">
                                    <Scripting compactHeader={true} onEditorChange={(title) => scriptingTitle = title} />
                                </div>
                            {/if}

                            {#if !ui.isUndocked('settings')}
                                <div style:display={ui.isPanel('settings') ? 'block' : 'none'} class="w-full h-full">
                                    <Settings />
                                </div>
                            {/if}

                            {#if !ui.isUndocked('jog')}
                                <div style:display={ui.isPanel('jog') ? 'block' : 'none'} class="w-full h-full">
                                    {#key config.configuration()}
                                        <Jog />
                                    {/key}
                                </div>
                            {/if}

                            {#if !ui.isUndocked('server_state')}
                                <div style:display={ui.isPanel('server_state') ? 'block' : 'none'} class="w-full h-full">
                                    <ServerState />
                                </div>
                            {/if}

                            {#if !ui.isUndocked('ethercat')}
                                <div style:display={ui.isPanel('ethercat') ? 'block' : 'none'} class="w-full h-full">
                                    <EtherCAT active={ui.isPanel('ethercat')} />
                                </div>
                            {/if}
                        </div>
                    </div>
                </div>
            </Resizable.Pane>
            <Resizable.Handle withHandle />
        {/if}
        <!-- Right content pane - always shown -->
        <Resizable.Pane class="flex-1" order={1}>
            <Resizable.PaneGroup direction="vertical" class="h-full">
                <!-- Viz3D section - takes remaining space -->
                <Resizable.Pane defaultSize={75} minSize={50} order={0}>
                    <div class="p-2 pb-0 h-full overflow-auto">
                        <Viz3D showSplashScreen={showSplashScreen} />
                    </div>
                </Resizable.Pane>

                <Resizable.Handle withHandle />

                <!-- SysTray section - min 100px, default 200px or 25% -->
                <Resizable.Pane
                    defaultSize={25}
                    minSize={15}
                    maxSize={60}
                    order={1}
                    class="relative z-20 min-h-25"
                    style="min-height: 100px;"
                >
                    <div class="p-2 pt-2 h-full">
                        <SysTray />
                    </div>
                </Resizable.Pane>
            </Resizable.PaneGroup>
        </Resizable.Pane>
    </Resizable.PaneGroup>
</div>
{/if}

{#if ui.compactMode()}
<div class="flex h-full w-full flex-col overflow-hidden">
    {#if ui.activePanel()}
        <div class="h-full w-full p-2" class:overflow-hidden={ui.isPanel('server_state') || ui.isPanel('jog')} class:overflow-auto={!ui.isPanel('server_state') && !ui.isPanel('jog')}>
            {#if ui.isPanel('scripting')}
                <Scripting compactHeader={true} onEditorChange={(title) => scriptingTitle = title} />
            {:else if ui.isPanel('settings')}
                <Settings />
            {:else if ui.isPanel('jog')}
                {#key config.configuration()}
                    <Jog />
                {/key}
            {:else if ui.isPanel('server_state')}
                <ServerState />
            {:else if ui.isPanel('ethercat')}
                <EtherCAT active={true} />
            {/if}
        </div>
    {:else}
        <div class="h-full w-full overflow-hidden p-2">
            <Viz3D showSplashScreen={showSplashScreen} />
        </div>
    {/if}
</div>
{/if}

<!-- Undocked Panel Dialogs -->
{#if ui.isUndocked('scripting')}
    <PanelDialog
        panel="scripting"
        title={scriptingTitle}
        modal={false}
        draggable={true}
        resizable={true}
        hideHeader={true}
        initialWidth={980}
        initialHeight={700}
        minWidth={460}
        minHeight={340}
    >
        <Scripting compactHeader={true} onEditorChange={(title) => scriptingTitle = title} />
    </PanelDialog>
{/if}

{#if ui.isUndocked('settings')}
    <PanelDialog
        panel="settings"
        title="Settings"
        draggable={true}
        resizable={true}
        initialWidth={680}
        initialHeight={720}
        minWidth={420}
        minHeight={320}
    >
        <Settings />
    </PanelDialog>
{/if}

{#if ui.isUndocked('jog')}
    <PanelDialog
        panel="jog"
        title="Jog Control"
        modal={false}
        draggable={true}
        resizable={true}
        initialWidth={560}
        initialHeight={680}
        minWidth={440}
        minHeight={360}
    >
        {#key config.configuration()}
            <Jog />
        {/key}
    </PanelDialog>
{/if}

{#if ui.isUndocked('server_state')}
    <PanelDialog
        panel="server_state"
        title="Server State"
        draggable={true}
        resizable={true}
        initialWidth={680}
        initialHeight={600}
    >
        <ServerState />
    </PanelDialog>
{/if}

{#if ui.isUndocked('ethercat')}
    <PanelDialog
        panel="ethercat"
        title="EtherCAT"
        draggable={true}
        resizable={true}
        initialWidth={900}
        initialHeight={650}
    >
        <EtherCAT active={ui.isDialogOpen('ethercat')} />
    </PanelDialog>
{/if}

<!-- Splash Screen -->
<SplashScreen visible={showSplashScreen || ui.setupRequested()} onclose={dismissSplashScreen} />

<style lang="postcss">
    @reference "tailwindcss";
</style>
