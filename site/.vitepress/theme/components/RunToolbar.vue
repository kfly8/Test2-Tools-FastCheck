<script setup>
import { computed } from 'vue';
import { download, downloadSize } from '../perl/client.js';

const props = defineProps({
  state: { type: Object, required: true },
  label: { type: String, default: 'Run' },
});
defineEmits(['run', 'stop']);

const megabytes = (downloadSize / 1e6).toFixed(0);

const status = computed(() => {
  const { isRunning, summary, error } = props.state;
  if (isRunning) {
    return { text: download.isActive ? `Downloading Perl: ${Math.round(100 * download.ratio)}% of ${megabytes} MB` : 'Running…' };
  }
  if (error) return { text: error, kind: 'is-fail' };
  if (!summary) return { text: '' };
  if (summary.aborted) return { text: 'Stopped' };
  if (summary.died) return { text: 'Died', kind: 'is-fail' };
  if (summary.exited) return { text: 'Exited' };
  if (summary.failed) return { text: `${summary.failed} of ${summary.count} failed`, kind: 'is-fail' };
  if (summary.count) return { text: `${summary.count} passed`, kind: 'is-pass' };
  return { text: 'Done' };
});
</script>

<template>
  <div class="run-toolbar">
    <button v-if="!state.isRunning" type="button" class="run-button" @click="$emit('run')">{{ label }}</button>
    <button v-else type="button" class="run-button is-secondary" @click="$emit('stop')">Stop</button>
    <slot />
    <span class="run-status" :class="status.kind" role="status">{{ status.text }}</span>
  </div>
</template>
