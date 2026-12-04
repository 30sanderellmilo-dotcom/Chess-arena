/* Run with: node test.js  -- counts move trees and compares with published numbers. */
const C = require('./engine.js');
function perft(s, d) {
  const p = C.legalPairs(s);
  if (s.variant !== 'standard' && C.outcome(s, p)) return 0;
  return d === 1 ? p.length : p.reduce((a, x) => a + perft(x.n, d - 1), 0);
}
const cases = [
  ['standard', null, 4, 197281],
  ['standard', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', 3, 97862],
  ['standard', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', 4, 43238],
  ['atomic', null, 4, 197326],
  ['crazyhouse', null, 4, 197281],
  ['antichess', null, 4, 153299],
  ['horde', null, 3, 1274],
  ['racingkings', null, 3, 11264]
];
let failed = 0;
for (const [v, fen, d, want] of cases) {
  const got = perft(fen ? C.fromFEN(v, fen) : C.newGame(v), d);
  console.log(got === want ? 'ok  ' : 'FAIL', v, 'depth', d, got, 'expected', want);
  if (got !== want) failed++;
}
process.exit(failed ? 1 : 0);
