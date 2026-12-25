import { runMatch } from './runner.js';

onmessage = ({ data }) => {
  try {
    postMessage({ index: data.index, result: runMatch(data.job) });
  } catch (e) {
    postMessage({ index: data.index, error: String((e && e.message) || e) });
  }
};
