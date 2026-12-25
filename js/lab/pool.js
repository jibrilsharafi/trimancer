// Spreads matches over several workers, leaving two processor threads free.
const SIZE = Math.max(1, Math.min(10, (navigator.hardwareConcurrency || 4) - 2));

/** Runs every job and calls onResult(result, index) as each ends. Stops early when the signal aborts. */
export function runAll(jobs, onResult, signal) {
  return new Promise((resolve, reject) => {
    let next = 0,
      done = 0;
    const workers = [];
    const finish = error => {
      workers.forEach(k => k.terminate());
      signal.removeEventListener('abort', stop);
      error ? reject(error) : resolve();
    };
    const stop = () => finish();
    const feed = k => {
      if (next < jobs.length) k.postMessage({ index: next, job: jobs[next++] });
    };
    signal.addEventListener('abort', stop);
    for (let i = 0; i < Math.min(SIZE, jobs.length); i++) {
      const k = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      k.onmessage = ({ data }) => {
        if (data.error) return finish(Error(data.error));
        onResult(data.result, data.index);
        if (++done === jobs.length) finish();
        else feed(k);
      };
      k.onerror = e => finish(Error(e.message || 'A simulation worker did not start'));
      workers.push(k);
      feed(k);
    }
  });
}
