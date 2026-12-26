<script setup>
import { useTranslation } from '../i18n.js';

const t = useTranslation();

// The successive failures of the example of the home page. scripts/check.mjs makes sure that they are the actual ones.
defineProps({ steps: { type: Array, required: true } });
</script>

<template>
  <ol class="shrinking-steps">
    <li v-for="(numbers, index) in steps" :key="index">
      <span v-for="(number, position) in numbers" :key="position" class="shrinking-number">{{ number }}</span>
      <span v-if="index === 0" class="shrinking-label">{{ t('generated', '生成した値') }}</span>
      <span v-else-if="index === steps.length - 1" class="shrinking-label">{{ t('counterexample', '反例') }}</span>
    </li>
  </ol>
</template>

<style scoped>
.shrinking-steps {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.shrinking-steps li { display: flex; align-items: center; gap: 6px; }

.shrinking-number {
  flex: 0 1 44px;
  padding: 4px 0;
  border-radius: 6px;
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-2);
  font-family: var(--vp-font-family-mono);
  font-size: 14px;
  line-height: 24px;
  text-align: center;
}

li:last-child .shrinking-number { background: var(--vp-c-brand-3); color: #fff; font-weight: 600; }
.shrinking-label { margin-left: 8px; color: var(--vp-c-text-2); font-size: 14px; }
li:last-child .shrinking-label { color: var(--vp-c-brand-1); font-weight: 600; }
</style>
