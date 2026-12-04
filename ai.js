/* Computer opponent: alpha-beta search with variant-aware scoring. */
(function (root) {
  const C = root.Chess || require('./engine.js');
  const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const MATE = 100000;
  /* Ratings are rough estimates used by the ranked system. */
  const LEVELS = [
    { name: 'Pawn Bot',   rating: 400,  depth: 1, time: 200,  blunder: 0.6,  noise: 150 },
    { name: 'Rookie Bot', rating: 600,  depth: 1, time: 300,  blunder: 0.35, noise: 100 },
    { name: 'Knight Bot', rating: 800,  depth: 2, time: 500,  blunder: 0.2,  noise: 70 },
    { name: 'Bishop Bot', rating: 1000, depth: 2, time: 700,  blunder: 0.08, noise: 40 },
    { name: 'Rook Bot',   rating: 1200, depth: 3, time: 1200, blunder: 0.03, noise: 20 },
    { name: 'Queen Bot',  rating: 1400, depth: 4, time: 2000, blunder: 0,    noise: 8 },
    { name: 'King Bot',   rating: 1600, depth: 6, time: 4000, blunder: 0,    noise: 0 }
  ];

  function evaluate(s) {
    const v = C.variants[s.variant];
    let score = 0;
    for (let sq = 0; sq < 64; sq++) {
      const p = s.board[sq];
      if (!p) continue;
      const c = C.colorOf(p), t = p.toLowerCase(), f = sq & 7, r = sq >> 3;
      const center = 7 - Math.abs(f - 3.5) - Math.abs(r - 3.5);
      let x = VALUE[t];
      if (t === 'n' || t === 'b') x += center * 7;
      if (t === 'p') x += (c === 'w' ? r - 1 : 6 - r) * 8 + center * 3;
      if (t === 'q') x += center * 2;
      if (t === 'k') {
        if (v.hill) x += center * 45;
        else if (v.race) x += r * 140;
        else x -= center * 6;
      }
      if (v.anti) x = -(t === 'k' ? 200 : 100 + VALUE[t] / 10);
      score += c === s.turn ? x : -x;
    }
    const them = C.other(s.turn);
    if (v.drops) for (const t in s.pocket.w) score += (s.pocket[s.turn][t] - s.pocket[them][t]) * VALUE[t] * 1.1;
    if (v.checkLimit) score += (s.checks[s.turn] ** 2 - s.checks[them] ** 2) * 150;
    return score;
  }

  const isCapture = (s, m) => !m.drop && !m.castle && (!!s.board[m.to] || !!m.enpassant);
  function order(s, pairs) {
    const rank = ({ m }) => (isCapture(s, m) ? 1000 + VALUE[(s.board[m.to] || 'p').toLowerCase()] - VALUE[s.board[m.from].toLowerCase()] / 10 : 0) + (m.promo === 'q' ? 900 : 0);
    return pairs.map(p => [rank(p), p]).sort((a, b) => b[0] - a[0]).map(a => a[1]);
  }

  function search(s, depth, alpha, beta, ply, ctx) {
    if (ctx.limit && Date.now() > ctx.limit) throw 'time';
    const pairs = C.legalPairs(s);
    const end = C.outcome(s, pairs);
    if (end) return end.winner === null ? 0 : end.winner === s.turn ? MATE - ply : -MATE + ply;
    let list = pairs;
    if (depth <= 0) {
      const stand = evaluate(s);
      if (depth <= -4) return stand;
      if (stand >= beta) return stand;
      if (stand > alpha) alpha = stand;
      list = pairs.filter(p => isCapture(s, p.m));
      if (!list.length) return alpha;
    }
    for (const p of order(s, list)) {
      const score = -search(p.n, depth - 1, -beta, -alpha, ply + 1, ctx);
      if (score >= beta) return score;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function chooseMove(s, level, history = [], maxTime) {
    const L = LEVELS[level];
    const pairs = order(s, C.legalPairs(s));
    if (!pairs.length) return null;
    const wins = pairs.find(p => { const o = C.outcome(p.n); return o && o.winner === s.turn; });
    if (wins && Math.random() >= L.blunder) return wins.m;
    if (Math.random() < L.blunder) return pairs[Math.floor(Math.random() * pairs.length)].m;
    const ctx = { limit: 0 };
    const stop = Date.now() + Math.min(L.time, maxTime || L.time);
    let best = pairs[0], list = pairs.slice();
    for (let d = 1; d <= L.depth; d++) {
      let top = -Infinity, pick = null;
      try {
        for (const p of list) {
          const repeat = history.filter(k => k === C.key(p.n)).length >= 2;
          const floor = top === -Infinity ? -Infinity : top - L.noise;
          let score = repeat ? 0 : -search(p.n, d - 1, -Infinity, -floor, 1, ctx);
          if (L.noise) score += Math.random() * L.noise;
          if (score > top) { top = score; pick = p; }
        }
      } catch (e) { if (e !== 'time') throw e; break; }
      best = pick;
      list = [pick].concat(list.filter(p => p !== pick));
      ctx.limit = stop; /* depth 1 always finishes */
      if (Date.now() > stop || top > MATE - 100) break;
    }
    return best.m;
  }

  root.AI = { LEVELS, chooseMove, evaluate };
  if (typeof module !== 'undefined') module.exports = root.AI;
})(typeof self !== 'undefined' ? self : globalThis);
