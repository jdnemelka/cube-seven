const test = require("node:test");
const assert = require("node:assert");
const Core = require("../public/core");
const AI = require("../public/ai");

function seeded(seed) {
  return () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
}
const A = [0, 1, 3, 5, 6, 7, 8];
const B = [2, 3, 4, 4, 5, 6, 6];
function ready(first = 0) {
  const s = Core.createMatch(["a", "b"]);
  Core.submitArrangement(s, 0, A);
  Core.submitArrangement(s, 1, B, () => (first === 0 ? 0 : 0.9));
  return s;
}
function playRound(s, i0, i1) {
  const idx = [i0, i1];
  const f = s.first;
  assert.ok(Core.submitTube(s, f, idx[f]).ok);
  assert.ok(Core.submitTube(s, 1 - f, idx[1 - f]).ok);
}
const next = (s) => { Core.ready(s, 0); Core.ready(s, 1); };

test("validation: the four placement rules", () => {
  assert.deepStrictEqual(Core.validate(A), []);
  assert.ok(Core.validate([0, 1, 2, 3, 4, 5, null]).includes("fill"));
  assert.ok(Core.validate([0, 0, 0, 1, 2, 3, 4]).includes("dup"));
  assert.ok(Core.validate([1, 0, 2, 3, 4, 5, 6]).includes("order"));
  assert.ok(Core.validate([3, 4, 5, 5, 6, 7, 8]).includes("sum"));
  assert.ok(Core.validate([0, 1, 2, 3, 4, 5, 10]).includes("fill"));
});

test("all generated arrangements are legal", () => {
  const all = Core.allArrangements();
  assert.strictEqual(all.length, 2123);
  assert.ok(all.every((a) => Core.validate(a).length === 0));
  for (let i = 0; i < 300; i++) assert.deepStrictEqual(Core.validate(AI.chooseArrangement()), []);
});

test("timeout fills missing arrangements", () => {
  const s = Core.createMatch(["a", "b"]);
  Core.submitArrangement(s, 0, A);
  assert.ok(Core.expireSetup(s));
  assert.deepStrictEqual(s.players[0].nums, A);
  assert.deepStrictEqual(Core.validate(s.players[1].nums), []);
  assert.strictEqual(s.phase, "TURN_FIRST");
});

test("scoring and first-player rotation", () => {
  const s = ready(0);
  playRound(s, 0, 0); // 0 vs 2: second player wins and goes first
  assert.deepStrictEqual(s.players.map((p) => p.score), [0, 1]);
  next(s);
  assert.strictEqual(s.first, 1);
  playRound(s, 3, 4); // 5 vs 5: tie keeps first player
  next(s);
  assert.strictEqual(s.first, 1);
  assert.deepStrictEqual(s.players.map((p) => p.score), [0, 1]);
});

test("illegal moves are rejected", () => {
  const s = ready(0);
  assert.ok(!Core.submitTube(s, 1, 0).ok);
  playRound(s, 0, 0); next(s);
  assert.ok(!Core.submitTube(s, 1, 0).ok);
  assert.ok(!Core.submitTube(s, 1, 7).ok);
});

test("early end only when the lead cannot be overturned", () => {
  const s = ready(0);
  for (const [a, b] of [[6, 0], [5, 1], [4, 2]]) { playRound(s, a, b); next(s); }
  assert.strictEqual(s.phase, "TURN_FIRST"); // 3-0 with 4 left
  playRound(s, 3, 3); // 5 vs 4 -> 4-0 with 3 left
  next(s);
  assert.strictEqual(s.phase, "GAME_OVER");
  assert.strictEqual(s.winner, 0);
});

test("level score replays from setup", () => {
  const s = Core.createMatch(["a", "b"]);
  Core.submitArrangement(s, 0, A); Core.submitArrangement(s, 1, A);
  for (let i = 0; i < 7; i++) { playRound(s, i, i); next(s); }
  assert.strictEqual(s.phase, "GAME_OVER");
  assert.strictEqual(s.winner, null);
  next(s);
  assert.strictEqual(s.phase, "SETUP");
  assert.strictEqual(s.game, 2);
  assert.strictEqual(s.players[0].nums, null);
});

test("a view never leaks the opponent's numbers or positions", () => {
  const s = ready(0);
  Core.submitTube(s, 0, 2);
  const v = Core.view(s, 1);
  assert.strictEqual(v.opp.nums, null);
  assert.deepStrictEqual(v.opp.table, { color: "LIGHT_GRAY", num: null });
  assert.ok(v.opp.used.every((u) => !u) && !("submitted" in v.opp));
  Core.submitTube(s, 1, 0);
  assert.strictEqual(Core.view(s, 1).opp.table.num, 3);
  assert.deepStrictEqual(Core.view(s, 1).opp.used.map(Number), [0, 0, 1, 0, 0, 0, 0]);
  assert.strictEqual(Core.view(s, 1).history[0].oppIndex, 2);
  assert.strictEqual(Core.view(s, 1).opp.nums, null);
});

test("CPU belief always contains the real hand", () => {
  const rng = seeded(7);
  for (let g = 0; g < 20; g++) {
    const s = Core.createMatch(["a", "b"]);
    Core.submitArrangement(s, 0, AI.chooseArrangement(rng));
    Core.submitArrangement(s, 1, AI.chooseArrangement(rng), rng);
    while (s.phase !== "GAME_OVER") {
      const seat = Core.turnSeat(s);
      assert.ok(Core.submitTube(s, seat, AI.chooseTube(Core.view(s, seat), rng)).ok);
      if (s.phase === "REVEAL") {
        const seen = s.history.map((h) => ({ color: h.colors[0], num: h.nums[0], index: h.idx[0] }));
        const truth = s.players[0].nums.filter((_, i) => !s.players[0].used[i]).join();
        assert.ok(AI.beliefs(seen).some((h) => h.left.map((t) => t.num).join() === truth));
        next(s);
      }
    }
  }
});

test("CPU clearly beats a random player", () => {
  const rng = seeded(99);
  let cpu = 0, random = 0;
  for (let g = 0; g < 200; g++) {
    const s = Core.createMatch(["cpu", "random"]);
    Core.submitArrangement(s, 0, AI.chooseArrangement(rng));
    Core.submitArrangement(s, 1, AI.chooseArrangement(rng), rng);
    while (s.phase !== "GAME_OVER") {
      const seat = Core.turnSeat(s);
      const open = s.players[seat].used.map((u, i) => (u ? -1 : i)).filter((i) => i >= 0);
      const index = seat === 0 ? AI.chooseTube(Core.view(s, 0), rng) : open[Math.floor(rng() * open.length)];
      Core.submitTube(s, seat, index);
      if (s.phase === "REVEAL") next(s);
    }
    if (s.winner === 0) cpu++; else if (s.winner === 1) random++;
  }
  console.log(`CPU ${cpu} wins, random ${random} wins, ${200 - cpu - random} ties`);
  assert.ok(cpu > random * 2);
});

test("time-limited mode: one minute for setup and for each pick", () => {
  const s = Core.createMatch(["a", "b"], { timed: true }, 1000);
  assert.strictEqual(s.deadline, 61000);
  Core.submitArrangement(s, 0, A, () => 0, 2000);
  Core.submitArrangement(s, 1, B, () => 0, 3000);
  assert.strictEqual(s.deadline, 63000);
  Core.submitTube(s, 0, 0, 10000);
  assert.strictEqual(s.deadline, 70000);
  assert.ok(Core.expire(s, () => 0, 70000));
  assert.strictEqual(s.phase, "REVEAL");
  assert.strictEqual(s.deadline, null);
  assert.ok(Core.view(s, 1).me.autoTube);
  assert.ok(!Core.expire(s));
  Core.ready(s, 0, Math.random, 80000); Core.ready(s, 1, Math.random, 80000);
  assert.strictEqual(s.deadline, 140000);
  assert.ok(!Core.view(s, 1).me.autoTube);
});

test("normal mode keeps five minutes of setup and untimed picks", () => {
  const s = Core.createMatch(["a", "b"], {}, 0);
  assert.strictEqual(s.deadline, 300000);
  Core.submitArrangement(s, 0, A); Core.submitArrangement(s, 1, B);
  assert.strictEqual(s.deadline, null);
  assert.ok(!Core.expire(s));
});
