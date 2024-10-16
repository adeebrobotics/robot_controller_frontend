<script setup lang="ts">
import { VAceEditor } from 'vue3-ace-editor';
import { ref } from 'vue';
import { config } from 'ace-builds'
import Button from 'primevue/button';

const content = ref('def run():\n    return run_controller()\n');
config.set('basePath', '/node_modules/ace-builds/src-min-noconflict');

const editorInit = (editor: any) => {
    // TODO: remove console.log and add any needed functinoality
    console.log("editorInit", editor);
};
</script>

<template>
    <div class="arcedit m-2 p-4 border border-primary">
        <h2>ARC Sripting Editor</h2>
        <div class="editor-container m-4">
            <v-ace-editor
            v-model:value="content"
            @init="editorInit"
            lang="python"
            theme="chrome"
            style="height: 300px; font-size:14px" />    
        </div>
        <div class="flex flex-row-reverse editor-controls">
            <Button label="Submit" icon="pi pi-play" class="mr-2" disabled/>
            <Button label="Cancel" icon="pi pi-stop" class="mr-2" disabled/>
        </div>
    </div>
</template>

