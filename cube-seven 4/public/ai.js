/*
 * CPU opponent. It only ever receives its own view (Core.view), so it cannot peek:
 * it infers the opponent's cubes from submitted colours, revealed positions and numbers.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./core"));
  else root.AI = factory(root.Core);
})(typeof self !== "undefined" ? self : this, function (Core) {
  "use strict";

  const { COLORS, SIZE } = Core;
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const positions = (color) => COLORS.map((c, i) => (c === color ? i : -1)).filter((i) => i >= 0);
  const pick = (list, rng) => list[Math.floor(rng() * list.length)];

  function style(a) {
    const zeros = a.filter((n) => n <= 1).length;
    const highs = a.filter((n) => n >= 8).length;
    if (zeros >= 3 && highs >= 2) return "extreme"; // e.g. 0 0 1 3 8 9 9
    if (a[0] >= 2 && a[6] <= 6) return "balanced"; // e.g. 2 3 4 4 5 6 6
    return "mixed";
  }

  function chooseArrangement(rng = Math.random) {
    const pool = Core.allArrangements().filter((a) => sum(a) === Core.MAX_SUM);
    const r = rng();
    const want = r < 0.3 ? "extreme" : r < 0.55 ? "balanced" : "mixed";
    return pick(pool.filter((a) => style(a) === want), rng).slice();
  }

  /*
   * All opponent hands that agree with what has been seen.
   * seen: [{color, num, index}]; num is null and index is absent for a tube that is
   * on the table, unrevealed.
   * Returns [{weight, left: [{color, num}]}], one entry per consistent assignment.
   */
  function beliefs(seen) {
    const out = [];
    for (const arr of Core.allArrangements()) {
      // Players tend to spend most of the budget, so low-sum hands count for less.
      const prior = Math.exp((sum(arr) - Core.MAX_SUM) / 1.5);
      if (prior < 0.001) continue;
      const taken = Array(SIZE).fill(false);
      const found = [];
      (function assign(k) {
        if (k === seen.length) { found.push(taken.slice()); return; }
        const known = seen[k].index;
        for (const i of known === undefined ? positions(seen[k].color) : [known]) {
          if (taken[i] || (seen[k].num !== null && arr[i] !== seen[k].num)) continue;
          taken[i] = true;
          assign(k + 1);
          taken[i] = false;
        }
      })(0);
      for (const t of found) {
        const left = [];
        for (let i = 0; i < SIZE; i++) if (!t[i]) left.push({ color: COLORS[i], num: arr[i] });
        out.push({ weight: prior / found.length, left });
      }
    }
    return out;
  }

  /* Probability distribution (index 0..9) of an opponent number, optionally for one colour. */
  function distribution(hands, color) {
    const d = Array(10).fill(0);
    let total = 0;
    for (const h of hands) {
      const tubes = color ? h.left.filter((t) => t.color === color) : h.left;
      for (const t of tubes) {
        const w = h.weight / tubes.length;
        d[t.num] += w;
        total += w;
      }
    }
    return total ? d.map((x) => x / total) : d;
  }

  /* Expected result (+1 win, 0 tie, -1 loss) of playing number v against a distribution. */
  function edge(v, dist) {
    let e = 0;
    for (let n = 0; n < 10; n++) e += dist[n] * Math.sign(v - n);
    return e;
  }

  const myUnused = (view) => view.me.used.map((u, i) => (u ? -1 : i)).filter((i) => i >= 0);

  function oppSeen(view) {
    const seen = view.history.map((h) => ({ color: h.oppColor, num: h.oppNum, index: h.oppIndex }));
    if (view.opp.table && view.opp.table.num === null) seen.push({ color: view.opp.table.color, num: null });
    return seen;
  }

  /* Best of the scored options, with a little randomness among near-equal ones. */
  function softPick(scored, temperature, rng) {
    const best = Math.max(...scored.map((s) => s.score));
    const weights = scored.map((s) => Math.exp((s.score - best) / temperature));
    let r = rng() * sum(weights);
    for (let k = 0; k < scored.length; k++) {
      r -= weights[k];
      if (r <= 0) return scored[k].index;
    }
    return scored[scored.length - 1].index;
  }

  /*
   * Going second: the colour on the table narrows the opponent's number. Take the
   * tube whose result now most exceeds what that cube is worth if saved. This makes
   * the CPU win with the smallest cube that does the job, and dump weak cubes when beaten.
   */
  function playSecond(view, rng) {
    const color = view.opp.table.color;
    const hands = beliefs(oppSeen(view));
    const now = distribution(hands, color);
    // The tube on the table is still inside hands, so remove it from the "future" pool.
    const later = distribution(hands.map((h) => {
      const i = h.left.findIndex((t) => t.color === color);
      return { weight: h.weight, left: h.left.filter((_, k) => k !== i) };
    }));
    const lastRound = view.history.length === Core.ROUNDS - 1;
    const scored = myUnused(view).map((index) => {
      const v = view.me.nums[index];
      const keep = lastRound ? 0 : edge(v, later);
      // Winning also takes the lead for the next round (going first), valued slightly below zero.
      return { index, score: edge(v, now) - 1.15 * keep };
    });
    return softPick(scored, 0.07, rng);
  }

  /*
   * Going first: simulate a sensible reply. The opponent sees only my colour, so work
   * out what they would believe about that tube, then let them answer with each hand
   * they might hold.
   */
  function playFirst(view, rng) {
    const hands = beliefs(oppSeen(view));
    const pool = distribution(hands);
    const mySeen = view.history.map((h) => ({ color: h.myColor, num: h.myNum, index: h.myIndex }));
    const myBelievedHands = beliefs(mySeen);

    // Weighted sample of opponent hands.
    const total = sum(hands.map((h) => h.weight));
    const samples = [];
    let acc = 0, k = 0;
    const step = total / 150;
    for (let target = rng() * step; target < total && k < hands.length; target += step) {
      while (k < hands.length - 1 && acc + hands[k].weight < target) acc += hands[k++].weight;
      samples.push(hands[k]);
    }

    const mineAll = Array(10).fill(0);
    const mine = myUnused(view);
    for (const i of mine) mineAll[view.me.nums[i]] += 1 / mine.length;
    const byColor = {};

    const scored = mine.map((index) => {
      const v = view.me.nums[index];
      const color = COLORS[index];
      const theirGuess = byColor[color] || (byColor[color] = distribution(myBelievedHands, color));
      let value = 0;
      for (const h of samples) {
        let reply = null, replyScore = -Infinity;
        for (const t of h.left) {
          const s = edge(t.num, theirGuess) - 0.85 * edge(t.num, mineAll);
          if (s > replyScore) { replyScore = s; reply = t; }
        }
        // My result, plus the strength they spend, minus the strength I spend.
        value += Math.sign(v - reply.num) + 0.85 * edge(reply.num, mineAll);
      }
      return { index, score: value / samples.length - 1.3 * edge(v, pool) };
    });
    return softPick(scored, 0.2, rng);
  }

  function chooseTube(view, rng = Math.random) {
    const options = myUnused(view);
    if (options.length === 1) return options[0];
    return view.opp.table ? playSecond(view, rng) : playFirst(view, rng);
  }

  return { chooseArrangement, chooseTube, beliefs, distribution, style };
});
