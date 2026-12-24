<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps({
  modelValue: { type: String, required: true },
  language: { type: String, default: 'perl' },
  label: { type: String, required: true },
});
const emit = defineEmits(['update:modelValue', 'run', 'ready']);
const root = ref();
let view;

onMounted(async () => {
  const { createEditor } = await import('./editor.js');
  if (!root.value) return;
  view = createEditor({
    parent: root.value,
    doc: props.modelValue,
    language: props.language,
    label: props.label,
    onChange: (code) => emit('update:modelValue', code),
    onRun: () => emit('run'),
  });
  emit('ready');
});

onBeforeUnmount(() => view?.destroy());

watch(() => props.modelValue, (code) => {
  if (view && code !== view.state.doc.toString()) {
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } });
  }
});
</script>

<template>
  <div ref="root" class="code-editor"></div>
</template>

<style>
.code-editor .cm-editor { background: transparent; color: var(--vp-c-text-1); font-size: 14px; }
.code-editor .cm-editor.cm-focused { outline: 2px solid var(--vp-c-brand-1); outline-offset: -2px; border-radius: 8px; }
.code-editor .cm-scroller { padding: 8px 0; font-family: var(--vp-font-family-mono); line-height: 1.6; }
.code-editor .cm-line { padding: 0 16px; }
.code-editor .cm-gutters { border: 0; background: transparent; color: var(--vp-c-text-3); }
.code-editor .cm-activeLine, .code-editor .cm-activeLineGutter { background: transparent; }
.code-editor .cm-focused .cm-activeLine { background: var(--vp-c-default-soft); }
.code-editor .cm-cursor { border-left-color: var(--vp-c-text-1); }
.code-editor .cm-editor .cm-selectionBackground,
.code-editor .cm-editor.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground { background: var(--vp-c-brand-soft); }
</style>
