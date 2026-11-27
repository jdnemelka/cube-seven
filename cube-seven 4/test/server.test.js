const test = require("node:test");
const assert = require("node:assert");
const { io } = require("socket.io-client");
const { createGameServer } = require("../server");

const call = (s, e, p) => new Promise((r) => s.emit(e, p, r));
const waitFor = (s, pred) => new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error("timeout waiting for state")), 3000);
  const check = () => { if (s.last && pred(s.last)) { clearTimeout(t); s.off("room:state", check); resolve(s.last); } };
  s.on("room:state", check); check();
});

test("two players: join, private views, full game, rejoin, third player blocked", async () => {
  const { server, io: ioServer } = createGameServer();
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}`;
  const open = () => { const s = io(url, { transports: ["websocket"], forceNew: true }); s.on("room:state", (x) => { s.last = x; }); return s; };
  const a = open(), b = open(), c = open();
  const made = await call(a, "room:create", { name: "Joe" });
  const joined = await call(b, "room:join", { code: made.code.toLowerCase(), name: "Ella" });
  assert.ok(joined.ok);
  assert.strictEqual((await call(c, "room:join", { code: made.code })).error, "full");
  assert.strictEqual((await call(c, "game:play", { index: 0 })).ok, false);

  assert.ok((await call(a, "game:arrange", { nums: [0, 1, 3, 5, 6, 7, 8] })).ok);
  assert.strictEqual((await call(b, "game:arrange", { nums: [9, 9, 9, 9, 9, 9, 9] })).ok, false);
  assert.ok((await call(b, "game:arrange", { nums: [2, 3, 4, 4, 5, 6, 6] })).ok);
  let st = await waitFor(b, (x) => x.view && x.view.phase === "TURN_FIRST");
  assert.strictEqual(st.view.opp.nums, null);
  assert.ok(!JSON.stringify(st).includes("[0,1,3,5,6,7,8]"));

  const socks = [a, b];
  const used = [0, 0];
  for (;;) {
    st = await waitFor(a, (x) => ["TURN_FIRST", "GAME_OVER"].includes(x.view.phase));
    if (st.view.phase === "GAME_OVER") break;
    const { first, round, game } = st.view;
    for (const seat of [first, 1 - first]) {
      assert.ok((await call(socks[seat], "game:play", { index: used[seat]++ })).ok);
    }
    for (const s of socks) assert.ok((await call(s, "game:ready", { game, round })).ok);
    await waitFor(a, (x) => x.view.round !== round || x.view.phase === "GAME_OVER");
  }

  b.close();
  await waitFor(a, (x) => x.oppConnected === false);
  const b2 = open();
  assert.ok((await call(b2, "room:join", { code: made.code, token: joined.token })).ok);
  st = await waitFor(b2, (x) => x.view);
  assert.strictEqual(st.view.seat, 1);
  [a, b2, c].forEach((s) => s.close());
  ioServer.close(); server.close();
});

test("server clock auto-places cubes when setup expires", async () => {
  const { server, io: ioServer } = createGameServer({ setupMs: 200 });
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}`;
  const open = () => { const s = io(url, { transports: ["websocket"], forceNew: true }); s.on("room:state", (x) => { s.last = x; }); return s; };
  const a = open(), b = open();
  const made = await call(a, "room:create", {});
  await call(b, "room:join", { code: made.code });
  const st = await waitFor(a, (x) => x.view && x.view.phase === "TURN_FIRST");
  assert.strictEqual(st.view.me.auto, true);
  a.close(); b.close(); ioServer.close(); server.close();
});

test("time-limited room: the server plays a whole round if nobody acts", async () => {
  const { server, io: ioServer } = createGameServer({ setupMs: 150, turnMs: 150 });
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}`;
  const open = () => { const s = io(url, { transports: ["websocket"], forceNew: true }); s.on("room:state", (x) => { s.last = x; }); return s; };
  const a = open(), b = open();
  const made = await call(a, "room:create", { timed: true });
  await call(b, "room:join", { code: made.code });
  const st = await waitFor(b, (x) => x.view && x.view.phase === "REVEAL");
  assert.strictEqual(st.view.timed, true);
  assert.strictEqual(st.view.me.autoTube, true);
  assert.strictEqual(st.view.history.length, 1);
  a.close(); b.close(); ioServer.close(); server.close();
});
