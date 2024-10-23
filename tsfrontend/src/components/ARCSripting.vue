<script setup lang="ts">
import { VAceEditor } from 'vue3-ace-editor';
import { ref, onMounted } from 'vue';
import { config } from 'ace-builds'
import Button from 'primevue/button';

const content = ref('function run(){\n    return run_controller()\n}');
config.set('basePath', '/node_modules/ace-builds/src-min-noconflict');

const editorInit = (editor: any) => {
    // TODO: remove console.log and add any needed functionality
    console.log("editorInit", editor);
};

const iframeRef = ref<HTMLIFrameElement | null>(null);

const runScript = () => {
  if (iframeRef.value) {
    const iframeWindow = iframeRef.value.contentWindow;
    if (iframeWindow) {
      iframeWindow.postMessage({type: 'runScript', code: content.value}, '*');
    }
  }
};

// Add this to handle messages from the iframe
window.addEventListener('message', (event) => {
  if (event.data.type === 'log') {
    console.log(...event.data.message);
  } else if (event.data.type === 'result') {
    console.log('Result:', event.data.result);
  }
});

onMounted(() => {
  if (iframeRef.value) {
      const iframeDoc = iframeRef.value.contentDocument;
      console.log("iframeDoc", iframeDoc);
      if (iframeDoc) {
          const script = iframeDoc.createElement('script');
      script.textContent = `
        // Sandboxed environment setup
        const sandboxedEnv = {
          // Add any safe functions or objects here
          console: {
            log: function(...args) {
              window.parent.postMessage({type: 'log', message: args}, '*');
            }
          }
        };

        // Function to run user code in sandboxed environment
        function runUserCode(code) {
          try {
            const userFunction = new Function('env', \`with(env){\${code}}\`);
            return userFunction(sandboxedEnv);
          } catch (error) {
            sandboxedEnv.console.log('Error:', error.message);
          }
        }

        // Listen for messages from the parent
        window.addEventListener('message', (event) => {
          if (event.data.type === 'runScript') {
            const result = runUserCode(event.data.code);
            window.parent.postMessage({type: 'result', result: result}, '*');
          }
        });
      `;
      iframeDoc.body.appendChild(script);
    }
  }
});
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
  <iframe ref="iframeRef" title="ARC Scripting Editor" sandbox="allow-scripts allow-same-origin" style="display:none;">
    <head>
    </head>
    <body>
        haha
    </body>
  </iframe>
</template>
