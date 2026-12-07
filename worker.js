importScripts('engine.js', 'custom.js', 'ai.js');
onmessage = e => {
  const { id, state, level, history, maxTime } = e.data || {};
  try {
    const move = AI.chooseMove(state, level, history || [], maxTime);
    postMessage({ id, move });
  } catch (error) {
    postMessage({ id, move: null, error: String(error && error.message || error) });
  }
};
