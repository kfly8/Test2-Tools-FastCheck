import { useTranslation } from '../i18n.js';
import { onBeforeUnmount, reactive } from 'vue';

const MAX_OUTPUT = 200_000;

// State of the code executed by one component
export function useExecution() {
  const t = useTranslation();
  const state = reactive({ isRunning: false, output: '', summary: undefined, error: '', duration: 0 });
  let controller;

  async function start(execute) {
    if (state.isRunning) return;
    Object.assign(state, { isRunning: true, output: '', summary: undefined, error: '' });
    controller = new AbortController();
    let output = '';
    let isScheduled = false;
    const refresh = () => { isScheduled = false; state.output = output; };
    const begin = performance.now();
    try {
      state.summary = await execute({
        signal: controller.signal,
        onOutput: (text) => {
          if (output.length > MAX_OUTPUT) return;
          output += text;
          if (output.length > MAX_OUTPUT) output += t('\n(output truncated)\n', '\n（出力を省略しました）\n');
          if (!isScheduled) {
            isScheduled = true;
            setTimeout(refresh, 50);
          }
        },
      });
    } catch (error) {
      state.error = t(error.message, error.japanese ?? error.message);
    } finally {
      refresh();
      state.duration = performance.now() - begin;
      state.isRunning = false;
    }
  }

  const stop = () => controller?.abort();
  onBeforeUnmount(stop);
  return { state, start, stop };
}
