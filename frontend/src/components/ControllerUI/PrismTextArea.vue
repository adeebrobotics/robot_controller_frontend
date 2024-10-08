<script setup>
import { onMounted, ref } from 'vue';
import Textarea from 'primevue/textarea';
import Prism from 'prismjs';
import 'prismjs/themes/prism.css'
import 'prismjs/components/prism-python';

// The syntax highlighting on the textarea is implemented using the following doc:
// https://css-tricks.com/creating-an-editable-textarea-that-supports-syntax-highlighted-code/
const data = ref('');

const updateText = (text) => {
    let result_element = document.querySelector("#highlighting-content");
    // The following shouldwork with newline characters properly
    if(text[text.length-1] == "\n") { // If the last character is a newline character
        text += " "; // Add a placeholder space character to the final line 
    }
    result_element.innerHTML = text.replace(new RegExp("&", "g"), "&").replace(new RegExp("<", "g"), "<"); /* Global RegExp */;
    // Syntax Highlight
    Prism.highlightElement(result_element);
    // console.log(result_element.innerHTML);
}

// TODO: This function is not working, need to fix it
// Add `:onscroll="sync_scroll()"` to the textarea and do things...
function sync_scroll() {
  /* Scroll result to scroll coords of event - sync with textarea */
  let result_element = document.querySelector("#highlighting");
  // TODO: this is better if we can pass the element? just hack for now.
  let textarea_element = document.querySelector("#editing");
  // Get and set x and y
  result_element.scrollTop = textarea_element.scrollTop;
  result_element.scrollLeft = textarea_element.scrollLeft;
}

function check_tab(event) {
    if (event.key == "Tab") {
        // event.preventDefault();
        event.preventDefault(); // stop normal
        //TODO: make this more efficient, pass the element? just hack for now.
        let element = document.querySelector("#editing");
        let before_tab = element.value.slice(0, element.selectionStart); // text before tab
        let after_tab = element.value.slice(element.selectionEnd, element.value.length); // text after tab
        let cursor_pos = element.selectionEnd + 1; // where cursor moves after tab - moving forward by 1 char to after tab
        element.value = before_tab + "\t" + after_tab; // add tab char
        // move cursor
        element.selectionStart = cursor_pos;
        element.selectionEnd = cursor_pos;
        updateText(element.value); // Update text to include indent
    }
}

onMounted(() => {
    // Prism.highlightAll();
});
</script>

<template>
    <div class="editor-container">
        <Textarea id="editing"  spellcheck="false"
            @input="updateText($event.target.value)"
            @scroll="sync_scroll()" @keydown="check_tab($event)"
            class="w-full"></Textarea>
            
        <pre id="highlighting" aria-hidden="true">
            <code class="language-python" id="highlighting-content"></code>
        </pre>
    </div>
</template>

<style scoped>

.editor-container {
  position: relative;
  width: 100%;
  height: 150px;
}

#editing, #highlighting, #highlighting * {
  /* Also add text styles to highlighting tokens */
  font-size: 14pt;
  font-family: monospace;
  line-height: 20pt; 
}
#editing, #highlighting {
  position: absolute;
  top: 0;
  left: 0;
  margin: 0; 
  padding: 10px;
  width: 100%;
  height: 100%;
  border: none;
  box-sizing: border-box;
    /* Both elements need the same text and space styling so they are directly on top of each other */
    /* margin: 10px; */
  /* border: 0; */
  /* width: calc(100% - 32px);
  height: 150px; */
}

/* Move the textarea in front of the result */
#editing {
    z-index: 1;
    color: transparent;
    background: transparent;
    caret-color: black; /* Or choose your favorite color */
}

#highlighting {
    z-index: 0;
}



/* Can be scrolled */
#editing, #highlighting {
  overflow: auto;
  white-space: nowrap; /* Allows textarea to scroll horizontally */
}

/* No resize on textarea */
#editing {
  resize: none;
}

</style>

