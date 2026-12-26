// What the components use: runPerl and runJavaScript
import { withBase } from 'vitepress';
import { reactive } from 'vue';
import assets from './assets.json';

// Shared by all the components of the page
export const download = reactive({ isActive: false, ratio: 0 });
export const downloadSize = assets.interpreter.size + assets.modules.size;

function clientError(message, japanese) {
  return Object.assign(new Error(message), { japanese });
}

let received = 0;

async function fetchAsset({ file }) {
  const response = await fetch(withBase(`/perl/${file}`));
  if (!response.ok) {
    throw clientError(`Cannot download ${file}: ${response.status}`, `${file} をダウンロードできません（${response.status}）`);
  }
  const counter = new TransformStream({
    transform(chunk, controller) {
      received += chunk.length;
      download.ratio = Math.min(received / downloadSize, 1);
      controller.enqueue(chunk);
    },
  });
  return response.body.pipeThrough(counter).pipeThrough(new DecompressionStream('gzip'));
}

let loading;

function loadPerl() {
  loading ??= (async () => {
    received = 0;
    download.isActive = true;
    try {
      const [interpreter, modules] = await Promise.all([
        fetchAsset(assets.interpreter).then((stream) =>
          WebAssembly.compileStreaming(new Response(stream, { headers: { 'Content-Type': 'application/wasm' } }))),
        fetchAsset(assets.modules).then((stream) => new Response(stream).json()),
      ]);
      return { interpreter, modules };
    } catch (error) {
      loading = undefined; // another click tries again
      throw error;
    } finally {
      download.isActive = false;
    }
  })();
  return loading;
}

// One worker per language, one execution at a time. Aborting kills the worker: it is the only way to stop a loop.
function createRunner(createWorker) {
  let worker;
  let queue = Promise.resolve();

  function execute(message, { onOutput, onRecord, signal }) {
    return new Promise((resolve, reject) => {
      const stop = () => {
        worker?.terminate();
        worker = undefined;
        resolve({ aborted: true });
      };
      if (signal?.aborted) {
        resolve({ aborted: true });
        return;
      }
      signal?.addEventListener('abort', stop, { once: true });
      const finish = (settle, value) => {
        signal?.removeEventListener('abort', stop);
        settle(value);
      };
      worker.onmessage = ({ data }) => {
        if (data.output !== undefined) onOutput?.(data.output);
        if (data.record !== undefined) onRecord?.(data.record);
        if (data.error !== undefined) finish(reject, new Error(data.error));
        else if (data.done) finish(resolve, data.summary);
      };
      worker.onerror = (event) => {
        worker = undefined;
        finish(reject, event.message ? new Error(event.message) : clientError('The worker crashed', 'ワーカーが異常終了しました'));
      };
      worker.postMessage(message);
    });
  }

  return (action, input, { onOutput, onRecord, signal, ...options } = {}) => {
    const result = queue.then(async () => {
      worker ??= await createWorker();
      return execute({ action, input, options }, { onOutput, onRecord, signal });
    });
    queue = result.catch(() => {});
    return result;
  };
}

export const runPerl = createRunner(async () => {
  const { interpreter, modules } = await loadPerl();
  const worker = new Worker(new URL('./perl.worker.js', import.meta.url), { type: 'module' });
  worker.postMessage({ interpreter, modules });
  return worker;
});

export const runJavaScript = createRunner(
  async () => new Worker(new URL('./javascript.worker.js', import.meta.url), { type: 'module' }),
);
