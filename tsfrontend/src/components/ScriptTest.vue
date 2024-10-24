<script setup lang="ts">

import { VAceEditor } from 'vue3-ace-editor';
import { ref, onMounted, computed } from 'vue';
import { config } from 'ace-builds';
import Button from 'primevue/button';
// import { quickJS } from "https://esm.sh/@sebastianwessel/quickjs@1.3.0";
// import { quickJS } from '@sebastianwessel/quickjs';

import variant from "@jitl/quickjs-wasmfile-release-sync"
import { newQuickJSWASMModuleFromVariant } from "quickjs-emscripten-core"
const QuickJS = await newQuickJSWASMModuleFromVariant(variant)

const content = ref('console.log("from guest code");');
config.set('basePath', '/node_modules/ace-builds/src-min-noconflict');

const code = computed(() => {
    return `
    function _run_sandboxed() {${content.value}}
    export default _run_sandboxed();`;
});

const editorInit = (editor: any) => {
    console.log("editorInit", editor);
};

const result = ref("null");

// TODO: IMPORTANT!! add a timeout for the guest code.
const runScript = async () => {
    const { createRuntime } = await quickJS('@jitl/quickjs-wasmfile-release-sync');
    // const { createRuntime } = await quickJS('https://esm.sh/@jitl/quickjs-wasmfile-release-sync');
    const qjsRuntime = await createRuntime({
        allowFetch: true,
        env: {
            MY_ENV_VAR: 'env var value'
        },
        console: {
            log: (message: any, ...optionalParams: any[]) => {
            console.log(`[QuickJS Log]: ${message}`, ...optionalParams);
            },
            error: (message: any, ...optionalParams: any[]) => {
            console.error(`[QuickJS Error]: ${message}`, ...optionalParams);
            }
        }
    });
    if (!qjsRuntime) {
        console.log("QuickJS runtime is not initialized.");
        return;
    }
    try {
        const res = await qjsRuntime.evalCode(code.value);
        result.value = res;
    } catch (error: any ) {
        console.error("Error evaluating code:", error);
        result.value = "Error: " + error.message;
    }
};

</script>

<template>
    <div class="arcedit m-2 p-4 border border-primary">
        <h2>ARC Scripting Editor</h2>
        <div class="editor-container m-4">
        <v-ace-editor
            v-model:value="content"
            @init="editorInit"
            lang="javascript"
            theme="chrome"
            style="height: 300px; font-size:14px" />    
        </div>
        <div class="flex flex-row-reverse editor-controls">
            <Button label="Run" icon="pi pi-play" class="mr-2" @click="runScript"/>
            <Button label="Cancel" icon="pi pi-stop" class="mr-2" disabled/>
        </div>
    </div>
</template>
