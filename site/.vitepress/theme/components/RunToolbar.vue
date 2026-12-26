<script setup>
import { useTranslation } from '../i18n.js';
import { computed } from 'vue';
import { download, downloadSize } from '../perl/client.js';

const t = useTranslation();

const props = defineProps({
  state: { type: Object, required: true },
  label: String,
});
defineEmits(['run', 'stop']);

const megabytes = (downloadSize / 1e6).toFixed(0);

const status = computed(() => {
  const { isRunning, summary, error } = props.state;
  if (isRunning) {
    if (!download.isActive) return { text: t.value.toolbar.running };
    const percent = Math.round(100 * download.ratio);
    return { text: t.value.toolbar.download(percent, megabytes) };
  }
  if (error) return { text: error, kind: 'is-fail' };
  if (!summary) return { text: '' };
  if (summary.aborted) return { text: t.value.toolbar.stopped };
  if (summary.died) return { text: t.value.toolbar.died, kind: 'is-fail' };
  if (summary.exited) return { text: t.value.toolbar.exited };
  if (summary.failed) return { text: t.value.toolbar.failed(summary.failed, summary.count), kind: 'is-fail' };
  if (summary.count) return { text: t.value.toolbar.passed(summary.count), kind: 'is-pass' };
  return { text: t.value.toolbar.done };
});
</script>

<template>
  <div class="run-toolbar">
    <button v-if="!state.isRunning" type="button" class="run-button" @click="$emit('run')">{{ label ?? t.toolbar.run }}</button>
    <button v-else type="button" class="run-button is-secondary" @click="$emit('stop')">{{ t.toolbar.stop }}</button>
    <slot />
    <span class="run-status" :class="status.kind" role="status">{{ status.text }}</span>
  </div>
</template>
