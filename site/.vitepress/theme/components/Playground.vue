<script setup>
import { useTranslation } from '../i18n.js';
import { onMounted, ref, watch } from 'vue';
import { playground } from '../examples.js';
import { runPerl } from '../perl/client.js';
import CodeEditor from './CodeEditor.vue';
import RunToolbar from './RunToolbar.vue';
import { decodeCode, encodeCode } from './share.js';
import { useExecution } from './useExecution.js';

const t = useTranslation();

const selected = ref(playground[0].file);
const code = ref(playground[0].code);
const shareLabel = ref(t('Copy link', 'リンクをコピー'));
const { state, start, stop } = useExecution();

const run = () => start((options) => runPerl('script', code.value, options));

watch(selected, (file) => {
  const example = playground.find((e) => e.file === file);
  if (example) code.value = example.code;
});

async function readHash() {
  const [, encoded] = /^#code=([\w-]+)$/.exec(location.hash) ?? [];
  if (!encoded) return;
  try {
    code.value = await decodeCode(encoded);
    selected.value = '';
  } catch {
    // Truncated link: keep the example
  }
}

onMounted(readHash);

async function share() {
  history.replaceState(history.state, '', `#code=${await encodeCode(code.value)}`);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  try {
    await navigator.clipboard.writeText(location.href);
    shareLabel.value = t('Copied', 'コピーしました');
  } catch {
    shareLabel.value = t('Copy it from the address bar', 'アドレスバーからコピーしてください');
  }
  setTimeout(() => { shareLabel.value = t('Copy link', 'リンクをコピー'); }, 2000);
}
</script>

<template>
  <div class="playground">
    <RunToolbar :state="state" @run="run" @stop="stop">
      <select v-model="selected" class="run-field" :aria-label="t('Example', 'サンプル')">
        <option v-if="!selected" value="">{{ t('From the link', 'リンクから読み込んだコード') }}</option>
        <option v-for="example in playground" :key="example.file" :value="example.file">{{ t(example.title, example.titleJa) }}</option>
      </select>
      <button type="button" class="run-button is-secondary" @click="share">{{ shareLabel }}</button>
    </RunToolbar>
    <div class="playground-panes">
      <CodeEditor v-model="code" :label="t('Perl code', 'Perl コード')" @run="run" />
      <pre class="run-output" tabindex="0" :aria-label="t('Output', '実行結果')">{{ state.output || (state.isRunning ? '' : t('The output goes here.', 'ここに実行結果が表示されます。')) }}</pre>
    </div>
  </div>
</template>

<style scoped>
.playground { border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg-alt); }
.playground-panes { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); border-top: 1px solid var(--vp-c-divider); }
.playground-panes .code-editor { min-height: 60vh; }
.playground-panes .run-output { max-height: none; border-top: 0; border-left: 1px solid var(--vp-c-divider); }

@media (max-width: 960px) {
  .playground-panes { grid-template-columns: minmax(0, 1fr); }
  .playground-panes .code-editor { min-height: 0; }
  .playground-panes .run-output { border-top: 1px solid var(--vp-c-divider); border-left: 0; }
}
</style>
