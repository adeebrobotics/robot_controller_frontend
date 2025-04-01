<script lang="ts">
    import Settings from "$lib/panels/settings/settings.svelte";
    import Output from "$lib/panels/output/output.svelte";
    import Console from "$lib/panels/console/console.svelte";
    import Scripting from "$lib/panels/scripting/scripting.svelte";
    import Jog from "$lib/panels/jog/jog.svelte";
    import Documentation from "$lib/panels/documentation/documentation.svelte";
    import { activePanel } from "$lib/stores/navigation.js";
    import * as Resizable from "$lib/components/ui/resizable";
    
    let leftPaneSize = 25; // Default size percentage for the left pane
    let minLeftPaneSize = 15; // Minimum size percentage for the left pane
    let maxLeftPaneSize = 40; // Maximum size percentage for the left pane
</script>

<div class="flex h-full">
    {#if $activePanel}
        <Resizable.PaneGroup direction="horizontal" class="w-full h-full">
            <!-- Left sidebar pane -->
            <Resizable.Pane defaultSize={leftPaneSize} minSize={minLeftPaneSize} maxSize={maxLeftPaneSize}>
                <div class="left-sp p-2 h-full overflow-auto">
                    <div class="relative flex-col items-start gap-8 md:flex">
                        {#if $activePanel === 'settings'}
                            <Settings />
                        {:else if $activePanel === 'scripting'}
                            <Scripting />
                        {:else if $activePanel === 'jog'}
                            <Jog />
                        {:else if $activePanel === 'documentation'}
                            <Documentation />
                        {/if}
                    </div>
                </div>
            </Resizable.Pane>
            
            <Resizable.Handle withHandle />
            
            <!-- Right content pane -->
            <Resizable.Pane>
                <div class="right-sp flex flex-col">
                    <!-- Output section - takes all available height except console -->
                    <div class="p-2 pb-0  h-full">
                        <Output />
                    </div>
                    <!-- Console section - fixed at bottom -->
                    <div class="p-2 pt-2">
                        <Console />
                    </div>
                </div>
            </Resizable.Pane>
        </Resizable.PaneGroup>
    {:else}
        <div class="right-sp w-full flex flex-col h-full">
            <div class="flex-1 p-2 pb-0 overflow-hidden">
                <Output />
            </div>
            <div class="p-2 pt-2">
                <Console />
            </div>
        </div>
    {/if}
</div>

<style lang="postcss">
    @reference "tailwindcss";
</style>