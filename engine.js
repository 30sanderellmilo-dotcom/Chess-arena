/* Chess rules engine. Squares are 0..63: a1 = 0, h1 = 7, a8 = 56. */
(function (root) {
  const FILES = 'abcdefgh';
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq';
  const KNIGHT = [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
  const DIAG = [[1,1],[1,-1],[-1,-1],[-1,1]];
  const ORTH = [[1,0],[0,-1],[-1,0],[0,1]];
  const ALL = DIAG.concat(ORTH);
  const HILL = [27, 28, 35, 36];

  const variants = {
    standard:   { name: 'Standard', desc: 'Classic chess. Checkmate the king.', fen: START },
    chess960:   { name: 'Chess960', desc: 'Back rank is shuffled. To castle, click your king, then your rook.', fen: () => fen960() },
    kingofhill: { name: 'King of the Hill', desc: 'Checkmate, or walk your king to d4, e4, d5 or e5.', fen: START, hill: true },
    threecheck: { name: 'Three-Check', desc: 'Checkmate, or give check three times.', fen: START, checkLimit: 3 },
    crazyhouse: { name: 'Crazyhouse', desc: 'Captured pieces join your pocket. Drop them back on the board.', fen: START, drops: true },
    atomic:     { name: 'Atomic', desc: 'Captures explode. Blow up the enemy king to win.', fen: START, atomic: true },
    antichess:  { name: 'Antichess', desc: 'Captures are forced. Lose all your pieces (or run out of moves) to win.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w -', anti: true },
    horde:      { name: 'Horde', desc: 'White is a pawn army. Black wins by capturing it all; White wins by checkmate.', fen: 'rnbqkbnr/pppppppp/8/1PP2PP1/PPPPPPPP/PPPPPPPP/PPPPPPPP/PPPPPPPP w kq', horde: true },
    racingkings:{ name: 'Racing Kings', desc: 'First king to the top rank wins. Checks are not allowed.', fen: '8/8/8/8/8/8/krbnNBRK/qrbnNBRQ w -', race: true, noChecks: true }
  };

  function fen960() {
    const r = new Array(8).fill(null);
    const pick = list => list[Math.floor(Math.random() * list.length)];
    const free = () => [0,1,2,3,4,5,6,7].filter(i => !r[i]);
    r[pick([0,2,4,6])] = 'b';
    r[pick([1,3,5,7])] = 'b';
    r[pick(free())] = 'q';
    r[pick(free())] = 'n';
    r[pick(free())] = 'n';
    const [a, b, c] = free();
    r[a] = 'r'; r[b] = 'k'; r[c] = 'r';
    const s = r.join('');
    return s + '/pppppppp/8/8/8/8/PPPPPPPP/' + s.toUpperCase() + ' w KQkq';
  }

  const colorOf = p => (p === p.toUpperCase() ? 'w' : 'b');
  const other = c => (c === 'w' ? 'b' : 'w');
  const piece = (type, c) => (c === 'w' ? type.toUpperCase() : type.toLowerCase());
  const name = sq => FILES[sq & 7] + ((sq >> 3) + 1);
  const at = (f, r) => (f >= 0 && f < 8 && r >= 0 && r < 8 ? r * 8 + f : -1);

  function fromFEN(variant, fen) {
    const [placement, turn = 'w', rights = '-', ep = '-'] = fen.split(' ');
    const board = new Array(64).fill(null);
    placement.split('/').forEach((row, i) => {
      let f = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) f += +ch;
        else board[(7 - i) * 8 + f++] = ch;
      }
    });
    const castle = { w: [], b: [] };
    for (const ch of rights.replace('-', '')) {
      const c = colorOf(ch), base = c === 'w' ? 0 : 56;
      const king = board.indexOf(piece('k', c));
      if (king < 0) continue;
      const files = ch.toLowerCase() === 'k' ? [7,6,5,4,3,2,1,0] : [0,1,2,3,4,5,6,7];
      const f = files.find(x => board[base + x] === piece('r', c));
      if (f !== undefined) castle[c].push(base + f);
    }
    return {
      variant, board, turn, castle,
      ep: ep === '-' ? -1 : at(FILES.indexOf(ep[0]), +ep[1] - 1),
      half: 0, full: 1, checks: { w: 0, b: 0 },
      pocket: { w: { p:0,n:0,b:0,r:0,q:0 }, b: { p:0,n:0,b:0,r:0,q:0 } },
      promoted: []
    };
  }

  function newGame(id) {
    const v = variants[id];
    return fromFEN(id, typeof v.fen === 'function' ? v.fen() : v.fen);
  }

  function clone(s) {
    return {
      variant: s.variant, board: s.board.slice(), turn: s.turn,
      castle: { w: s.castle.w.slice(), b: s.castle.b.slice() },
      ep: s.ep, half: s.half, full: s.full,
      checks: { w: s.checks.w, b: s.checks.b },
      pocket: { w: Object.assign({}, s.pocket.w), b: Object.assign({}, s.pocket.b) },
      promoted: s.promoted.slice()
    };
  }

  /* Is square sq attacked by color `by`? */
  function attacked(s, sq, by) {
    const v = variants[s.variant], b = s.board, f = sq & 7, r = sq >> 3;
    if (v.atomic) {
      const k = b.indexOf(piece('k', by));
      if (k >= 0 && Math.abs((k & 7) - f) <= 1 && Math.abs((k >> 3) - r) <= 1) return false;
    }
    const dr = by === 'w' ? -1 : 1;
    for (const df of [-1, 1]) {
      const t = at(f + df, r + dr);
      if (t >= 0 && b[t] === piece('p', by)) return true;
    }
    for (const [x, y] of KNIGHT) {
      const t = at(f + x, r + y);
      if (t >= 0 && b[t] === piece('n', by)) return true;
    }
    for (const [x, y] of ALL) {
      const diag = x !== 0 && y !== 0;
      for (let i = 1; i < 8; i++) {
        const t = at(f + x * i, r + y * i);
        if (t < 0) break;
        const p = b[t];
        if (!p) continue;
        if (colorOf(p) === by) {
          const l = p.toLowerCase();
          if (l === 'q' || l === (diag ? 'b' : 'r') || (l === 'k' && i === 1 && !v.atomic)) return true;
        }
        break;
      }
    }
    return false;
  }

  function inCheck(s, c) {
    if (variants[s.variant].anti) return false;
    const k = s.board.indexOf(piece('k', c));
    return k >= 0 && attacked(s, k, other(c));
  }

  function pseudoMoves(s) {
    const v = variants[s.variant], b = s.board, us = s.turn, moves = [];
    const dir = us === 'w' ? 1 : -1;
    const addPawn = (from, to, extra) => {
      const r = to >> 3;
      if (r === 0 || r === 7) {
        for (const promo of v.anti ? ['q','r','b','n','k'] : ['q','r','b','n']) moves.push({ from, to, promo });
      } else moves.push(Object.assign({ from, to }, extra));
    };
    for (let from = 0; from < 64; from++) {
      const p = b[from];
      if (!p || colorOf(p) !== us) continue;
      const type = p.toLowerCase(), f = from & 7, r = from >> 3;
      if (type === 'p') {
        const one = at(f, r + dir);
        if (one >= 0 && !b[one]) {
          addPawn(from, one);
          const home = us === 'w' ? (r === 1 || (v.horde && r === 0)) : r === 6;
          const two = at(f, r + 2 * dir);
          if (home && two >= 0 && !b[two]) moves.push({ from, to: two, double: r !== 0 && r !== 7 });
        }
        for (const df of [-1, 1]) {
          const t = at(f + df, r + dir);
          if (t < 0) continue;
          if (b[t] && colorOf(b[t]) !== us) addPawn(from, t);
          else if (t === s.ep) moves.push({ from, to: t, enpassant: true });
        }
        continue;
      }
      const dirs = type === 'n' ? KNIGHT : type === 'b' ? DIAG : type === 'r' ? ORTH : ALL;
      const slide = type === 'b' || type === 'r' || type === 'q';
      for (const [x, y] of dirs) {
        for (let i = 1; i < 8; i++) {
          const t = at(f + x * i, r + y * i);
          if (t < 0) break;
          if (!b[t]) moves.push({ from, to: t });
          else {
            if (colorOf(b[t]) !== us && !(v.atomic && type === 'k')) moves.push({ from, to: t });
            break;
          }
          if (!slide) break;
        }
      }
      if (type === 'k') addCastles(s, from, moves);
    }
    if (v.drops) {
      for (const type of ['p','n','b','r','q']) {
        if (!s.pocket[us][type]) continue;
        for (let to = 0; to < 64; to++) {
          if (b[to] || (type === 'p' && (to < 8 || to > 55))) continue;
          moves.push({ drop: type, to });
        }
      }
    }
    return moves;
  }

  function addCastles(s, king, moves) {
    const us = s.turn, base = us === 'w' ? 0 : 56;
    if ((king >> 3) !== (base >> 3) || inCheck(s, us)) return;
    for (const rook of s.castle[us]) {
      if (s.board[rook] !== piece('r', us)) continue;
      const side = rook > king ? 'k' : 'q';
      const kTo = base + (side === 'k' ? 6 : 2), rTo = base + (side === 'k' ? 5 : 3);
      const lo = Math.min(king, rook, kTo, rTo), hi = Math.max(king, rook, kTo, rTo);
      let ok = true;
      for (let i = lo; i <= hi; i++) if (i !== king && i !== rook && s.board[i]) ok = false;
      if (!ok) continue;
      const tmp = clone(s);
      tmp.board[king] = null;
      const step = Math.sign(kTo - king);
      for (let i = king; i !== kTo && ok; ) { i += step; if (attacked(tmp, i, other(us))) ok = false; }
      if (ok) moves.push({ from: king, to: rook, castle: side });
    }
  }

  /* Apply a move and return the new position. */
  function makeMove(s, m) {
    const v = variants[s.variant], n = clone(s), b = n.board, us = s.turn, them = other(us);
    n.ep = -1;
    n.half++;
    if (m.drop) {
      b[m.to] = piece(m.drop, us);
      n.pocket[us][m.drop]--;
      if (m.drop === 'p') n.half = 0;
    } else if (m.castle) {
      const base = us === 'w' ? 0 : 56;
      b[m.from] = null; b[m.to] = null;
      b[base + (m.castle === 'k' ? 6 : 2)] = piece('k', us);
      b[base + (m.castle === 'k' ? 5 : 3)] = piece('r', us);
      n.castle[us] = [];
    } else {
      const p = b[m.from], type = p.toLowerCase();
      const capSq = m.enpassant ? m.to - (us === 'w' ? 8 : -8) : m.to;
      const captured = b[capSq];
      if (captured && v.drops) n.pocket[us][s.promoted.includes(capSq) ? 'p' : captured.toLowerCase()]++;
      b[capSq] = null;
      b[m.from] = null;
      b[m.to] = m.promo ? piece(m.promo, us) : p;
      const wasPromoted = n.promoted.includes(m.from) || !!m.promo;
      n.promoted = n.promoted.filter(x => x !== m.from && x !== capSq);
      if (wasPromoted) n.promoted.push(m.to);
      if (type === 'k') n.castle[us] = [];
      n.castle[us] = n.castle[us].filter(x => x !== m.from);
      n.castle[them] = n.castle[them].filter(x => x !== capSq);
      if (type === 'p' || captured) n.half = 0;
      if (m.double) n.ep = (m.from + m.to) / 2;
      if (captured && v.atomic) {
        const f = m.to & 7, r = m.to >> 3;
        for (const [x, y] of [[0,0]].concat(ALL)) {
          const t = at(f + x, r + y);
          if (t < 0 || !b[t] || (t !== m.to && b[t].toLowerCase() === 'p')) continue;
          if (b[t].toLowerCase() === 'k') n.castle[colorOf(b[t])] = [];
          for (const c of ['w','b']) n.castle[c] = n.castle[c].filter(q => q !== t);
          b[t] = null;
        }
      }
    }
    n.turn = them;
    if (us === 'b') n.full++;
    if (v.checkLimit && inCheck(n, them)) n.checks[us]++;
    if (v.afterMove) v.afterMove(n, m, s, api);
    return n;
  }

  function isLegal(s, m, n) {
    const v = variants[s.variant], us = s.turn;
    if (v.filter && !v.filter(s, m, n, api)) return false;
    if (v.anti) return true;
    if (v.horde && us === 'w') return true;
    if (v.atomic) {
      if (n.board.indexOf(piece('k', us)) < 0) return false;
      if (n.board.indexOf(piece('k', n.turn)) < 0) return true;
    }
    if (inCheck(n, us)) return false;
    if (v.noChecks && inCheck(n, n.turn)) return false;
    return true;
  }

  /* All legal moves, each paired with the position it leads to. */
  function legalPairs(s) {
    let moves = pseudoMoves(s);
    if (variants[s.variant].anti) {
      const caps = moves.filter(m => !m.drop && !m.castle && (s.board[m.to] || m.enpassant));
      if (caps.length) moves = caps;
    }
    const out = [];
    for (const m of moves) {
      const n = makeMove(s, m);
      if (isLegal(s, m, n)) out.push({ m, n });
    }
    return out;
  }
  const legalMoves = s => legalPairs(s).map(x => x.m);

  /* Returns null while the game is going, else { winner: 'w'|'b'|null, reason } */
  function outcome(s, pairs, history) {
    const v = variants[s.variant], us = s.turn, last = other(us), b = s.board;
    const win = (winner, reason) => ({ winner, reason });
    if (v.outcome) { const o = v.outcome(s, api); if (o) return o; }
    if (v.atomic && b.indexOf(piece('k', us)) < 0) return win(last, 'king exploded');
    if (v.hill && HILL.includes(b.indexOf(piece('k', last)))) return win(last, 'king reached the hill');
    if (v.checkLimit && s.checks[last] >= v.checkLimit) return win(last, 'three checks');
    if (v.horde && !b.some(p => p && colorOf(p) === 'w')) return win('b', 'horde destroyed');
    pairs = pairs || legalPairs(s);
    if (v.race) {
      const w = b.indexOf('K') >= 56, k = b.indexOf('k') >= 56;
      if (w && k) return win(null, 'both kings finished');
      if (k) return win('b', 'king reached the top');
      if (w && !(us === 'b' && pairs.some(x => x.n.board.indexOf('k') >= 56))) return win('w', 'king reached the top');
    }
    if (!pairs.length) {
      if (v.anti) return win(us, 'no moves left');
      if (inCheck(s, us)) return win(last, 'checkmate');
      return win(null, 'stalemate');
    }
    if (s.half >= 100 && !v.drops) return win(null, '50-move rule');
    if (history && history.filter(k => k === key(s)).length >= 3) return win(null, 'repetition');
    if (s.variant === 'standard' || s.variant === 'chess960') {
      const rest = b.filter(p => p && p.toLowerCase() !== 'k');
      if (!rest.length || (rest.length === 1 && 'nb'.includes(rest[0].toLowerCase()))) return win(null, 'insufficient material');
    }
    return null;
  }

  function key(s) {
    return s.board.map(p => p || '.').join('') + s.turn + s.castle.w + '/' + s.castle.b + '/' + s.ep +
      JSON.stringify(s.pocket) + s.checks.w + s.checks.b;
  }

  /* Short algebraic notation for the move list. */
  function notation(s, m) {
    const pairs = legalPairs(s), n = makeMove(s, m);
    let t;
    if (m.castle) t = m.castle === 'k' ? 'O-O' : 'O-O-O';
    else if (m.drop) t = m.drop.toUpperCase() + '@' + name(m.to);
    else {
      const type = s.board[m.from].toLowerCase(), cap = s.board[m.to] || m.enpassant;
      if (type === 'p') t = (cap ? FILES[m.from & 7] + 'x' : '') + name(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
      else {
        const rivals = pairs.map(x => x.m).filter(o => !o.drop && !o.castle && o.to === m.to && o.from !== m.from && s.board[o.from] === s.board[m.from]);
        let d = '';
        if (rivals.length) {
          if (!rivals.some(o => (o.from & 7) === (m.from & 7))) d = FILES[m.from & 7];
          else if (!rivals.some(o => (o.from >> 3) === (m.from >> 3))) d = String((m.from >> 3) + 1);
          else d = name(m.from);
        }
        t = type.toUpperCase() + d + (cap ? 'x' : '') + name(m.to);
      }
    }
    const o = outcome(n);
    if (o && o.reason === 'checkmate') t += '#';
    else if (inCheck(n, n.turn)) t += '+';
    return t;
  }

  const api = { variants, newGame, fromFEN, clone, makeMove, legalPairs, legalMoves, outcome, inCheck, attacked, key, notation, colorOf, other, piece, name };
  root.Chess = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
