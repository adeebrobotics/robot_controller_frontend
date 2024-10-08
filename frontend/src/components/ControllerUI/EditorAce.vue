<script setup>
import { VAceEditor } from 'vue3-ace-editor';
import { ref } from 'vue';
import { config } from 'ace-builds'


const content = ref('def run():\n    return run_controller()\n');
config.set('basePath', '/node_modules/ace-builds/src-min-noconflict');

const editorInit = (editor) => {
    // TODO: remove console.log and add any needed functinoality
    console.log("editorInit", editor);
};
</script>

<template>
    <v-ace-editor
    v-model:value="content"
    @init="editorInit"
    lang="python"
    theme="chrome"
    style="height: 300px; font-size:14px" />    
</template>

