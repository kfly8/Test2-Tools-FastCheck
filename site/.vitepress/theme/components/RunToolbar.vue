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
    if (!download.isActive) return { text: t('Running…', '実行中…') };
    const percent = Math.round(100 * download.ratio);
    return { text: t(`Downloading Perl: ${percent}% of ${megabytes} MB`, `Perl をダウンロード中（${megabytes} MB の ${percent}%）`) };
  }
  if (error) return { text: error, kind: 'is-fail' };
  if (!summary) return { text: '' };
  if (summary.aborted) return { text: t('Stopped', '停止しました') };
  if (summary.died) return { text: t('Died', '異常終了'), kind: 'is-fail' };
  if (summary.exited) return { text: t('Exited', '終了') };
  if (summary.failed) return { text: t(`${summary.failed} of ${summary.count} failed`, `${summary.count} 件中 ${summary.failed} 件失敗`), kind: 'is-fail' };
  if (summary.count) return { text: t(`${summary.count} passed`, `${summary.count} 件成功`), kind: 'is-pass' };
  return { text: t('Done', '完了') };
});
</script>

<template>
  <div class="run-toolbar">
    <button v-if="!state.isRunning" type="button" class="run-button" @click="$emit('run')">{{ label ?? t('Run', '実行') }}</button>
    <button v-else type="button" class="run-button is-secondary" @click="$emit('stop')">{{ t('Stop', '停止') }}</button>
    <slot />
    <span class="run-status" :class="status.kind" role="status">{{ status.text }}</span>
  </div>
</template>
