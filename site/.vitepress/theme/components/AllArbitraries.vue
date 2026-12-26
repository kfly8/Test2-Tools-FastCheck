<script setup>
import { useTranslation } from '../i18n.js';
import { computed, reactive, ref, shallowReactive } from 'vue';
import { runJavaScript, runPerl } from '../perl/client.js';
import { isSameResult, isSameShrink, targets } from '../perl/compare.js';
import RunToolbar from './RunToolbar.vue';
import { useExecution } from './useExecution.js';

const t = useTranslation();

const NUM_RUNS = 20;
const BATCH = 8;

const seed = ref(42);
const filter = ref('');
const usedSeed = ref();
const results = shallowReactive({ javascript: new Map(), perl: new Map() });
const version = ref(0); // the maps are not reactive
const { state, start, stop } = useExecution();
const opened = reactive(new Set());

function compare(expected, got) {
  if (!expected || !got) return { status: '' };
  if (expected.error || got.error) return { status: 'different', detail: expected.error || got.error };
  return {
    status: isSameResult(expected, got) ? 'same' : 'different',
    isSameShrink: isSameShrink(expected, got),
    expected,
    got,
  };
}

const rows = computed(() => {
  void version.value;
  return targets.map(({ name }) => ({ name, ...compare(results.javascript.get(name), results.perl.get(name)) }));
});
const visibleRows = computed(() => rows.value.filter(({ name }) => name.includes(filter.value.trim())));
const counts = computed(() => ({
  done: rows.value.filter(({ status }) => status).length,
  same: rows.value.filter(({ status }) => status === 'same').length,
}));

function run() {
  const value = Math.trunc(Number(seed.value)) || 0;
  seed.value = value;
  return start(async ({ signal }) => {
    usedSeed.value = value;
    results.javascript = new Map();
    results.perl = new Map();
    const options = { seed: value, numRuns: NUM_RUNS, signal };
    for (let i = 0; i < targets.length; i += BATCH) {
      const batch = targets.slice(i, i + BATCH).map(({ name, ignoreRepeated }) => ({ name, ignoreRepeated }));
      const record = (language) => ({
        ...options,
        onRecord: (result) => { results[language].set(result.name, result); },
      });
      const [, summary] = await Promise.all([
        runJavaScript('comparison', batch, record('javascript')),
        runPerl('comparison', batch, record('perl')),
      ]);
      ++version.value;
      if (summary?.aborted) return summary;
    }
    return {};
  });
}

function runRandom() {
  seed.value = Math.floor(Math.random() * 2 ** 31);
  run();
}

const toggle = (name) => (opened.has(name) ? opened.delete(name) : opened.add(name));
const describe = ({ path, num_shrinks: numShrinks, last }) =>
  path ? t(
    `run ${path.split(':')[0]}, ${numShrinks} shrinks, path ${path}, ends with ${last}`,
    `実行番号 ${path.split(':')[0]}、shrink ${numShrinks} 回、経路 ${path}、最終値 ${last}`,
  ) : t('no failure', '失敗なし');

const progress = computed(() => {
  const { done, same } = counts.value;
  const left = targets.length - done;
  if (!done) return t(`${left} arbitraries to compare`, `比較対象の arbitrary は ${left} 件です`);
  return t(
    `With the seed ${usedSeed.value}, ${same} of ${done} are identical` + (left ? `, ${left} left` : ''),
    `シード ${usedSeed.value} で ${done} 件中 ${same} 件が一致` + (left ? `（残り ${left} 件）` : ''),
  );
});
</script>

<template>
  <div class="all-arbitraries">
    <RunToolbar :state="state" :label="t('Compare all', 'すべて比較')" @run="run" @stop="stop">
      <label class="seed">{{ t('Seed', 'シード') }} <input v-model="seed" class="run-field" type="number" :disabled="state.isRunning" /></label>
      <button type="button" class="run-button is-secondary" :disabled="state.isRunning" @click="runRandom">{{ t('Random seed', 'ランダムなシードで実行') }}</button>
    </RunToolbar>
    <p class="total" :class="{ 'is-same': counts.done && counts.same === counts.done, 'is-different': counts.same !== counts.done }" role="status">
      {{ progress }}
    </p>
    <div class="filter"><input v-model="filter" class="run-field" type="search" :placeholder="t('Filter by name', '名前で絞り込む')" :aria-label="t('Filter by name', '名前で絞り込む')" /></div>
    <ul>
      <li v-for="row in visibleRows" :key="row.name">
        <button type="button" class="row" :disabled="!row.status" :aria-expanded="opened.has(row.name)" @click="toggle(row.name)">
          <span class="mark" :class="`is-${row.status || 'pending'}`">{{ { same: t('same', '一致'), different: t('different', '不一致') }[row.status] ?? '–' }}</span>
          <span class="name">{{ row.name }}</span>
          <span v-if="row.expected" class="preview">{{ row.expected.samples[2] }}</span>
        </button>
        <div v-if="opened.has(row.name) && row.status" class="details">
          <p v-if="row.detail">{{ row.detail }}</p>
          <table v-else>
            <thead><tr><th>{{ t('Run', '実行回') }}</th><th>fast-check</th><th>Perl</th></tr></thead>
            <tbody>
              <tr v-for="(text, i) in row.expected.samples" :key="i" :class="{ 'is-different': text !== row.got.samples[i] }">
                <td>{{ i }}</td><td>{{ text }}</td><td>{{ row.got.samples[i] }}</td>
              </tr>
              <tr :class="{ 'is-different': !row.isSameShrink }">
                <td>{{ t('Shrink', '単純化') }}</td><td>{{ describe(row.expected.shrunk) }}</td><td>{{ describe(row.got.shrunk) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.all-arbitraries { border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg-alt); }
.seed { display: inline-flex; align-items: center; gap: 8px; }
.seed input { width: 140px; }
.total { margin: 0; padding: 8px 16px; border-top: 1px solid var(--vp-c-divider); font-size: 14px; font-weight: 600; }
.total.is-same { background: var(--vp-c-green-soft); color: var(--vp-c-green-1); }
.total.is-different { background: var(--vp-c-red-soft); color: var(--vp-c-red-1); }
.filter { padding: 8px 12px; }
.filter input { width: 100%; }
ul { margin: 0; padding: 0; list-style: none; }
li { margin: 0; border-top: 1px solid var(--vp-c-divider); }
.row { display: flex; gap: 12px; width: 100%; padding: 6px 16px; text-align: left; font-size: 13px; line-height: 24px; }
.row:not(:disabled):hover { background: var(--vp-c-default-soft); }
.mark { flex: 0 0 64px; color: var(--vp-c-text-3); }
.mark.is-same { color: var(--vp-c-green-1); font-weight: 600; }
.mark.is-different { color: var(--vp-c-red-1); font-weight: 600; }
.name { flex: 0 0 auto; font-weight: 500; }
.preview { overflow: hidden; color: var(--vp-c-text-3); font-family: var(--vp-font-family-mono); text-overflow: ellipsis; white-space: nowrap; }
.details { max-height: 420px; padding: 0 16px 12px; overflow: auto; }
.details table { display: table; width: 100%; margin: 0; table-layout: fixed; font-size: 12px; }
.details th, .details td { padding: 4px 8px; vertical-align: top; }
.details th:first-child { width: 64px; }
.details td { font-family: var(--vp-font-family-mono); overflow-wrap: anywhere; }
.details tr.is-different td { background: var(--vp-c-red-soft); }
</style>
