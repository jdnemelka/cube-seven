const path = require("path");
const crypto = require("crypto");
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const Core = require("./public/core");

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
const IDLE_MS = 6 * 60 * 60 * 1000;

function createGameServer({ setupMs, turnMs } = {}) {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server);
  app.use(express.static(path.join(__dirname, "public")));

  // In-memory rooms: a restart (or Render free-tier sleep) clears them.
  // The server owns the game state; each player only receives their own view.
  const rooms = new Map();

  function genCode() {
    let code;
    do {
      code = Array.from({ length: 4 }, () => CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join("");
    } while (rooms.has(code));
    return code;
  }

  const cleanName = (n, fallback) => String(n || "").trim().slice(0, 12) || fallback;

  function snapshot(room, seat) {
    return {
      code: room.code,
      waiting: !room.match,
      oppConnected: !!room.sockets[1 - seat],
      view: room.match ? Core.view(room.match, seat) : null,
    };
  }

  function broadcast(room) {
    room.touched = Date.now();
    schedule(room);
    room.sockets.forEach((socket, seat) => { if (socket) socket.emit("room:state", snapshot(room, seat)); });
  }

  // Clocks run on the server so neither phone can stall them.
  function schedule(room) {
    clearTimeout(room.timer);
    const m = room.match;
    if (!m || m.deadline === null) return;
    room.timer = setTimeout(() => {
      // A timer can fire a moment early; wait out the remainder.
      if (Date.now() < room.match.deadline) return schedule(room);
      if (Core.expire(room.match)) broadcast(room);
    }, Math.max(0, m.deadline - Date.now()));
  }

  function sit(socket, room, seat) {
    const old = room.sockets[seat];
    if (old && old !== socket) old.data = {};
    room.sockets[seat] = socket;
    socket.data = { code: room.code, seat };
  }

  function leave(socket) {
    const room = rooms.get(socket.data.code);
    if (room && room.sockets[socket.data.seat] === socket) {
      room.sockets[socket.data.seat] = null;
      socket.data = {};
      broadcast(room);
    }
  }

  io.on("connection", (socket) => {
    const on = (event, handler) => socket.on(event, (payload, cb) => {
      const reply = typeof cb === "function" ? cb : () => {};
      try { handler(payload || {}, reply); } catch (err) { console.error(event, err); reply({ ok: false, error: "server" }); }
    });

    on("room:create", ({ name, earlyEnd, timed }, reply) => {
      leave(socket);
      const code = genCode();
      const token = crypto.randomUUID();
      const room = { code, tokens: [token], names: [cleanName(name, "P1")], earlyEnd: earlyEnd !== false, timed: timed === true, sockets: [null, null], match: null };
      rooms.set(code, room);
      sit(socket, room, 0);
      reply({ ok: true, code, token });
      broadcast(room);
    });

    // A seat is protected by a private token, so knowing the room code alone never
    // lets anyone take over a seat and look at its cubes.
    on("room:join", ({ code, name, token }, reply) => {
      const room = rooms.get(String(code || "").trim().toUpperCase());
      if (!room) return reply({ ok: false, error: "not_found" });
      let seat = token ? room.tokens.indexOf(token) : -1;
      let myToken = token;
      // A second tab of the same browser shares the saved token: while the first
      // player is still connected and seat two is open, treat it as the opponent.
      if (seat >= 0 && room.tokens.length < 2 && room.sockets[seat] && room.sockets[seat] !== socket) seat = -1;
      if (seat < 0) {
        if (room.tokens.length >= 2) return reply({ ok: false, error: "full" });
        if (socket.data.code === room.code) return reply({ ok: false, error: "full" });
        leave(socket);
        myToken = crypto.randomUUID();
        seat = 1;
        room.tokens.push(myToken);
        room.names.push(cleanName(name, "P2"));
        room.match = Core.createMatch(room.names, { earlyEnd: room.earlyEnd, timed: room.timed, setupMs, turnMs });
      } else if (socket.data.code !== room.code) {
        leave(socket);
      }
      sit(socket, room, seat);
      reply({ ok: true, code: room.code, token: myToken });
      broadcast(room);
    });

    const action = (event, run) => on(event, (payload, reply) => {
      const room = rooms.get(socket.data.code);
      if (!room || !room.match) return reply({ ok: false, error: "not_found" });
      // Ignore a tap that was made on an earlier game or round.
      const result = run(room.match, socket.data.seat, payload);
      reply(result);
      if (result.ok) broadcast(room);
    });

    action("game:arrange", (m, seat, p) => Core.submitArrangement(m, seat, p.nums));
    action("game:play", (m, seat, p) => Core.submitTube(m, seat, p.index));
    action("game:ready", (m, seat, p) =>
      p.game === m.game && p.round === m.round ? Core.ready(m, seat) : { ok: false, error: "stale" });

    on("room:leave", (_, reply) => { leave(socket); reply({ ok: true }); });
    socket.on("disconnect", () => leave(socket));
  });

  const sweep = setInterval(() => {
    for (const [code, room] of rooms) {
      if (Date.now() - room.touched > IDLE_MS) { clearTimeout(room.timer); rooms.delete(code); }
    }
  }, 15 * 60 * 1000);
  sweep.unref();
  server.on("close", () => { clearInterval(sweep); rooms.forEach((r) => clearTimeout(r.timer)); });

  return { app, server, io };
}

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  createGameServer().server.listen(PORT, () => console.log(`Cube Seven server listening on :${PORT}`));
}

module.exports = { createGameServer };
