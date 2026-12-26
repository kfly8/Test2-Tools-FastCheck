<script setup>
import { useTranslation } from '../i18n.js';
import { computed, ref } from 'vue';
import { prefix } from '../../locales.js';
import { useData, withBase } from 'vitepress';
import { runPerl } from '../perl/client.js';
import CodeEditor from './CodeEditor.vue';
import RunToolbar from './RunToolbar.vue';
import { encodeCode } from './share.js';
import { useExecution } from './useExecution.js';

const { localeIndex } = useData();
const t = useTranslation();

const props = defineProps({
  action: { type: String, required: true }, // run or samples
  encodedCode: { type: String, required: true },
});
const original = decodeURIComponent(props.encodedCode);
const code = ref(original);
const isReady = ref(false);
const { state, start, stop } = useExecution();
const isSamples = computed(() => props.action === 'samples');

const run = () => start((options) =>
  isSamples.value
    ? runPerl('samples', code.value, { ...options, seed: Math.floor(Math.random() * 2 ** 31) })
    : runPerl('script', code.value, options));

async function openInPlayground() {
  location.href = `${withBase(prefix(localeIndex.value) + '/playground')}#code=${await encodeCode(code.value)}`;
}
</script>

<template>
  <div class="perl-example">
    <div v-if="!isReady" class="perl-example-static"><slot /></div>
    <CodeEditor v-show="isReady" v-model="code" :label="t.editor.perlCode" @ready="isReady = true" @run="run" />
    <RunToolbar :state="state" :label="isSamples ? t.editor.generate : t.toolbar.run" @run="run" @stop="stop">
      <button v-if="code !== original" type="button" class="run-button is-secondary" @click="code = original">{{ t.editor.reset }}</button>
      <button v-if="!isSamples" type="button" class="perl-example-link" @click="openInPlayground">{{ t.editor.openPlayground }}</button>
    </RunToolbar>
    <pre v-if="state.output" class="run-output" tabindex="0">{{ state.output }}</pre>
  </div>
</template>

<style scoped>
.perl-example {
  margin: 16px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-alt);
}

.perl-example-static :deep(div[class*='language-']) { margin: 0; border-radius: 8px 8px 0 0; background: transparent; }
.perl-example :deep(.run-toolbar) { border-top: 1px solid var(--vp-c-divider); }
.perl-example-link { color: var(--vp-c-brand-1); font-size: 13px; font-weight: 500; }
.perl-example-link:hover { text-decoration: underline; }
.perl-example :deep(.run-status) { margin-left: auto; }
</style>
