<script setup>
import { playground } from '../examples.js';
import PerlExample from './PerlExample.vue';

const props = defineProps({ file: { type: String, required: true } });
const { code } = playground.find(({ file }) => file === props.file);
</script>

<template>
  <PerlExample action="run" :encoded-code="encodeURIComponent(code)">
    <div class="language-perl"><pre><code>{{ code }}</code></pre></div>
  </PerlExample>
</template>
