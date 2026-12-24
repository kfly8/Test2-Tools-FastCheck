import { createRuntime, runComparison, runSamples, runScript } from './runtime.js';

const actions = { script: runScript, samples: runSamples, comparison: runComparison };
let runtime;

self.onmessage = async ({ data }) => {
  if (data.modules) {
    runtime = createRuntime(data.interpreter, data.modules);
    return;
  }
  const { action, input, options } = data;
  try {
    const summary = await actions[action](runtime, input, {
      ...options,
      onOutput: (output) => self.postMessage({ output }),
      onRecord: (record) => self.postMessage({ record }),
    });
    self.postMessage({ done: true, summary });
  } catch (error) {
    self.postMessage({ done: true, error: String(error?.message ?? error) });
  }
};
