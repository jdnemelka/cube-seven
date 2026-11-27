/* Game rules and state machine. Shared by the server and the solo (vs CPU) client. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Core = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const COLORS = ["BLACK", "DARK_GRAY", "LIGHT_GRAY", "WHITE", "LIGHT_GRAY", "DARK_GRAY", "BLACK"];
  const SIZE = 7;
  const MAX_SUM = 30;
  const MAX_SAME = 2;
  const ROUNDS = 7;
  const SETUP_MS = 5 * 60 * 1000;

  /* Returns a list of error keys; an empty list means the arrangement is legal. */
  function validate(nums) {
    const errors = [];
    if (!Array.isArray(nums) || nums.length !== SIZE) return ["fill"];
    const filled = nums.filter((n) => n !== null && n !== undefined);
    if (filled.length !== SIZE || filled.some((n) => !Number.isInteger(n) || n < 0 || n > 9)) errors.push("fill");
    const counts = {};
    for (const n of filled) counts[n] = (counts[n] || 0) + 1;
    if (Object.values(counts).some((c) => c > MAX_SAME)) errors.push("dup");
    // Order is checked across the filled slots so the warning shows up while typing.
    for (let i = 1; i < filled.length; i++) {
      if (filled[i - 1] > filled[i]) { errors.push("order"); break; }
    }
    if (filled.reduce((a, b) => a + b, 0) > MAX_SUM) errors.push("sum");
    return errors;
  }

  let cache = null;
  /* Every legal arrangement (sorted, max two of a digit, sum <= 30). */
  function allArrangements() {
    if (cache) return cache;
    const out = [];
    const cur = [];
    (function rec(min, sum) {
      if (cur.length === SIZE) { out.push(cur.slice()); return; }
      for (let n = min; n <= 9; n++) {
        if (sum + n > MAX_SUM) break;
        if (cur.length >= 2 && cur[cur.length - 2] === n) continue;
        cur.push(n);
        rec(n, sum + n);
        cur.pop();
      }
    })(0, 0);
    cache = out;
    return out;
  }

  function randomArrangement(rng = Math.random) {
    // Timeout fallback: pick among arrangements that spend nearly the whole budget.
    const pool = allArrangements().filter((a) => a.reduce((x, y) => x + y, 0) >= 28);
    return pool[Math.floor(rng() * pool.length)].slice();
  }

  function freshPlayer(name) {
    return { name, nums: null, used: Array(SIZE).fill(false), score: 0, submitted: null, ready: false };
  }

  function createMatch(names, opts = {}, now = Date.now()) {
    return {
      phase: "SETUP",
      players: [freshPlayer(names[0]), freshPlayer(names[1])],
      earlyEnd: opts.earlyEnd !== false,
      setupMs: opts.setupMs || SETUP_MS,
      deadline: now + (opts.setupMs || SETUP_MS),
      game: 1,
      round: 1,
      first: 0,
      history: [],
      winner: null,
      rev: 1,
    };
  }

  const bump = (s) => { s.rev++; return s; };

  function beginPlay(s, rng) {
    s.phase = "TURN_FIRST";
    s.deadline = null;
    s.first = rng() < 0.5 ? 0 : 1;
  }

  function submitArrangement(s, seat, nums, rng = Math.random) {
    if (s.phase !== "SETUP" || s.players[seat].nums) return { ok: false, error: "phase" };
    const errors = validate(nums);
    if (errors.length) return { ok: false, error: errors[0] };
    s.players[seat].nums = nums.slice();
    if (s.players.every((p) => p.nums)) beginPlay(s, rng);
    bump(s);
    return { ok: true };
  }

  function expireSetup(s, rng = Math.random) {
    if (s.phase !== "SETUP") return false;
    for (const p of s.players) if (!p.nums) { p.nums = randomArrangement(rng); p.auto = true; }
    beginPlay(s, rng);
    bump(s);
    return true;
  }

  function turnSeat(s) {
    if (s.phase === "TURN_FIRST") return s.first;
    if (s.phase === "TURN_SECOND") return 1 - s.first;
    return null;
  }

  function submitTube(s, seat, index) {
    if (turnSeat(s) !== seat) return { ok: false, error: "turn" };
    const p = s.players[seat];
    if (!Number.isInteger(index) || index < 0 || index >= SIZE || p.used[index]) return { ok: false, error: "tube" };
    p.used[index] = true;
    p.submitted = index;
    if (s.phase === "TURN_FIRST") s.phase = "TURN_SECOND";
    else reveal(s);
    bump(s);
    return { ok: true };
  }

  function reveal(s) {
    const first = s.first;
    const idx = s.players.map((p) => p.submitted);
    const nums = s.players.map((p, i) => p.nums[idx[i]]);
    const winner = nums[0] === nums[1] ? null : nums[0] > nums[1] ? 0 : 1;
    if (winner !== null) s.players[winner].score++;
    s.history.push({ round: s.round, first, idx, colors: idx.map((i) => COLORS[i]), nums, winner });
    s.phase = "REVEAL";
  }

  /* True when no result of the remaining rounds can change who is ahead. */
  function isDecided(s) {
    const remaining = ROUNDS - s.history.length;
    return Math.abs(s.players[0].score - s.players[1].score) > remaining;
  }

  /* Each player confirms the reveal / game-over screen; the game moves on when both have. */
  function ready(s, seat, rng = Math.random, now = Date.now()) {
    if (s.phase !== "REVEAL" && s.phase !== "GAME_OVER") return { ok: false, error: "phase" };
    s.players[seat].ready = true;
    if (s.players.every((p) => p.ready)) {
      s.players.forEach((p) => { p.ready = false; });
      if (s.phase === "REVEAL") advance(s);
      else rematch(s, now);
    }
    bump(s);
    return { ok: true };
  }

  function advance(s) {
    const last = s.history[s.history.length - 1];
    s.players.forEach((p) => { p.submitted = null; });
    if (s.history.length >= ROUNDS || (s.earlyEnd && isDecided(s))) {
      s.phase = "GAME_OVER";
      const [a, b] = s.players.map((p) => p.score);
      s.winner = a === b ? null : a > b ? 0 : 1;
      return;
    }
    // The winner of a round goes first next; a tie keeps the same first player.
    if (last.winner !== null) s.first = last.winner;
    s.round++;
    s.phase = "TURN_FIRST";
  }

  function rematch(s, now) {
    const next = createMatch(s.players.map((p) => p.name), { earlyEnd: s.earlyEnd, setupMs: s.setupMs }, now);
    next.game = s.game + 1;
    next.rev = s.rev;
    Object.assign(s, next);
  }

  /*
   * What one seat is allowed to see. While a tube is hidden only its colour is
   * included; its position and number appear once the round is revealed. The rest
   * of the opponent's numbers stay hidden until the match is over.
   */
  function view(s, seat, now = Date.now()) {
    const me = s.players[seat];
    const opp = s.players[1 - seat];
    const over = s.phase === "GAME_OVER";
    const oppUsed = Array(SIZE).fill(false);
    for (const h of s.history) oppUsed[h.idx[1 - seat]] = true;
    let oppTable = null;
    if (opp.submitted !== null) oppTable = { color: COLORS[opp.submitted], num: null };
    if (opp.submitted !== null && s.phase === "REVEAL") oppTable.num = opp.nums[opp.submitted];
    return {
      seat,
      rev: s.rev,
      phase: s.phase,
      game: s.game,
      round: s.round,
      first: s.first,
      turn: turnSeat(s),
      earlyEnd: s.earlyEnd,
      timeLeftMs: s.phase === "SETUP" ? Math.max(0, s.deadline - now) : null,
      names: s.players.map((p) => p.name),
      scores: s.players.map((p) => p.score),
      winner: s.winner,
      me: {
        nums: me.nums ? me.nums.slice() : null,
        auto: !!me.auto,
        used: me.used.slice(),
        submitted: me.submitted,
        ready: me.ready,
      },
      opp: {
        arranged: !!opp.nums,
        ready: opp.ready,
        used: oppUsed,
        table: oppTable,
        nums: over ? opp.nums.slice() : null,
      },
      history: s.history.map((h) => ({
        round: h.round,
        first: h.first,
        winner: h.winner,
        myIndex: h.idx[seat],
        myNum: h.nums[seat],
        myColor: h.colors[seat],
        oppIndex: h.idx[1 - seat],
        oppNum: h.nums[1 - seat],
        oppColor: h.colors[1 - seat],
      })),
    };
  }

  return {
    COLORS, SIZE, MAX_SUM, MAX_SAME, ROUNDS, SETUP_MS,
    validate, allArrangements, randomArrangement, createMatch,
    submitArrangement, expireSetup, submitTube, ready, turnSeat, isDecided, view,
  };
});
