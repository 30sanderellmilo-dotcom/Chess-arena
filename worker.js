importScripts('engine.js', 'custom.js', 'ai.js');
onmessage = e => {
  const { id, state, level, history, maxTime } = e.data;
  postMessage({ id, move: AI.chooseMove(state, level, history, maxTime) });
};
