<script lang="ts">
    import { onMount, onDestroy } from 'svelte';

    let scriptFrame;

    onMount(() => {
        scriptFrame = document.getElementById('script-frame');
    });
</script>

<div class="iframe-container">
    <iframe id="script-frame" src="/pyscript_tests/index.html" class="iframe" bind:this={scriptFrame} title="ARC Script Editor"></iframe>
</div>

<style>
    .iframe-container {
        flex: 1;
        width: 100%;
        min-height: 600px;
    }

    .iframe {
        width: 100%;  
        min-height: 500px;
        border: none;
    }

</style>