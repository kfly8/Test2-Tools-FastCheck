<script setup>
import { useTranslation } from '../i18n.js';
import { computed, reactive, ref, watch } from 'vue';
import { sideBySide } from '../examples.js';
import { runJavaScript, runPerl } from '../perl/client.js';
import { compareOutputs } from '../perl/report.js';
import CodeEditor from './CodeEditor.vue';
import RunToolbar from './RunToolbar.vue';
import { useExecution } from './useExecution.js';

const t = useTranslation();

const selected = ref(sideBySide[0].name);
const code = reactive({ javascript: sideBySide[0].javascript, perl: sideBySide[0].perl });
const seed = ref('');
const outputs = reactive({ javascript: '', perl: '' });
const verdict = ref();
const { state, start, stop } = useExecution();

const panes = [
  { language: 'javascript', title: 'fast-check 5.0.1, JavaScript' },
  { language: 'perl', title: 'Test2::Tools::FastCheck, Perl' },
];

const example = computed(() => sideBySide.find(({ name }) => name === selected.value));
const reset = () => {
  Object.assign(code, { javascript: example.value.javascript, perl: example.value.perl });
  Object.assign(outputs, { javascript: '', perl: '' });
  verdict.value = undefined;
};
watch(selected, reset);

const SEED = { javascript: /\bseed: -?\d+/, perl: /\bseed => -?\d+/ };

function changeSeed() {
  const value = Math.floor(Math.random() * 1e6);
  code.javascript = code.javascript.replace(SEED.javascript, `seed: ${value}`);
  code.perl = code.perl.replace(SEED.perl, `seed => ${value}`);
  run();
}

function run() {
  return start(async ({ signal }) => {
    Object.assign(outputs, { javascript: '', perl: '' });
    verdict.value = undefined;
    const collect = (language) => ({ signal, onOutput: (text) => { outputs[language] += text; } });
    const [, summary] = await Promise.all([
      runJavaScript('script', code.javascript, collect('javascript')),
      runPerl('script', code.perl, { ...collect('perl'), javascriptStrings: true }),
    ]);
    if (summary.aborted) return summary;
    verdict.value = compareOutputs(outputs.javascript, outputs.perl, t);
    return {};
  });
}
</script>

<template>
  <div class="side-by-side">
    <RunToolbar :state="state" :label="t('Run both', '両方を実行')" @run="run" @stop="stop">
      <select v-model="selected" class="run-field" :aria-label="t('Example', 'サンプル')">
        <option v-for="{ name, title, titleJa } in sideBySide" :key="name" :value="name">{{ t(title, titleJa) }}</option>
      </select>
      <button type="button" class="run-button is-secondary" :disabled="state.isRunning" @click="changeSeed">{{ t('Run with another seed', '別のシードで実行') }}</button>
      <button type="button" class="run-button is-secondary" :disabled="state.isRunning" @click="reset">{{ t('Reset', '元に戻す') }}</button>
    </RunToolbar>
    <p v-if="verdict" class="verdict" :class="verdict.isSame ? 'is-same' : 'is-different'">{{ verdict.text }}</p>
    <div class="side-by-side-panes">
      <section v-for="{ language, title } in panes" :key="language">
        <h3>{{ title }}</h3>
        <CodeEditor v-model="code[language]" :language="language" :label="title" @run="run" />
      </section>
      <pre v-for="{ language, title } in panes" :key="`${language}-output`" class="run-output" tabindex="0" :aria-label="t(`Output of ${title}`, `${title} の実行結果`)">{{ outputs[language] || (state.isRunning ? '' : t('The output goes here.', 'ここに実行結果が表示されます。')) }}</pre>
    </div>
  </div>
</template>

<style scoped>
.side-by-side { border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg-alt); }
.side-by-side h3 { margin: 0; padding: 10px 16px 0; font-size: 13px; line-height: 20px; color: var(--vp-c-text-2); }
.side-by-side-panes { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); border-top: 1px solid var(--vp-c-divider); }
.side-by-side-panes > :nth-child(even) { border-left: 1px solid var(--vp-c-divider); }
.side-by-side-panes :deep(.cm-editor) { font-size: 13px; }
.verdict { margin: 0; padding: 8px 16px; font-size: 14px; font-weight: 600; }
.verdict.is-same { background: var(--vp-c-green-soft); color: var(--vp-c-green-1); }
.verdict.is-different { background: var(--vp-c-red-soft); color: var(--vp-c-red-1); }

@media (max-width: 960px) {
  .side-by-side-panes { grid-template-columns: minmax(0, 1fr); }
  .side-by-side-panes > :nth-child(even) { border-left: 0; }
  .side-by-side-panes > section:nth-child(2) { order: 1; border-top: 1px solid var(--vp-c-divider); }
  .side-by-side-panes > pre:nth-child(4) { order: 2; }
}
</style>
