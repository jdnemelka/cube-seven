/* Mobile client. Solo mode runs the rules locally; online mode talks to server.js. */
(function () {
  "use strict";
  const { COLORS, SIZE, MAX_SUM, ROUNDS } = Core;
  const root = document.getElementById("root");
  const hasServer = typeof io === "function";

  const STR = {
    ko: {
      title: "큐브 세븐", subtitle: "7개의 통, 7번의 승부",
      name: "내 이름", solo: "AI와 연습하기", create: "방 만들기", join: "방 코드로 참가하기",
      codeHint: "방 코드 4자리", joinGo: "참가하기", back: "뒤로", rules: "게임 규칙", close: "닫기", home: "홈으로",
      earlyEnd: "승패가 확정되면 바로 종료", timed: "시간제한 모드 (배치 1분 · 선택 1분)", timedTag: "시간제한 모드", autoTube: "시간이 끝나 무작위 통이 나갔어요.", needServer: "온라인 대전은 서버에 올린 주소에서만 돼요.",
      errors: { not_found: "그 코드의 방이 없어요. 코드를 확인해주세요.", full: "이미 두 명이 들어간 방이에요.", server: "서버 오류가 났어요. 다시 시도해주세요." },
      share: "상대에게 코드를 알려주세요", copy: "초대 링크 복사", copied: "복사했어요", waiting: "상대가 들어오면 바로 시작해요",
      offline: "서버 연결이 끊겼어요. 다시 연결하는 중…", oppAway: "상대 연결이 끊겼어요. 돌아올 때까지 기다려요.",
      setup: "큐브 배치", sum: "합계", fill: "7칸 모두 채우기", dup: "같은 숫자는 2개까지", order: "왼쪽부터 오름차순", sumRule: "합계 30 이하",
      erase: "지우기", clear: "전체 지우기", random: "무작위 채우기", done: "배치 완료",
      waitArrange: "상대가 배치하는 중이에요…", autoFilled: "시간이 끝나 자동으로 배치됐어요.",
      round: (n) => `${n} / ${ROUNDS} 라운드`, game: (n) => `${n}번째 게임`, first: "선", second: "후", me: "나", cpu: "AI",
      oppTubes: "상대 통", lower: "낮은 쪽", higher: "높은 쪽", usedIn: (n) => `${n}R`, myTubes: "내 통",
      pickTube: "낼 통을 고르세요", play: "이 통 내기", oppTurn: "상대가 고르는 중…", flipping: "공개 중…",
      youWin: "내가 1점!", oppWin: "상대가 1점", draw: "무승부", next: "다음 라운드", result: "결과 보기", waitNext: "상대를 기다리는 중…",
      history: "기록", hRound: "R", hMine: "내가 낸 통", hOpp: "상대 통", hRes: "결과", w: "승", l: "패", t: "무", noHistory: "아직 기록이 없어요.",
      victory: "최종 승리!", defeat: "패배", tieGame: "동점 — 처음부터 재대결", rematch: "재대결", tieGo: "다시 배치하기",
      mine: "내 배치", theirs: "상대 배치", early: "남은 라운드로 뒤집을 수 없어 종료됐어요.",
      quit: "나가기", quitAsk: "한 번 더 누르면 나가요",
      colors: { BLACK: "검정", DARK_GRAY: "진회색", LIGHT_GRAY: "연회색", WHITE: "흰색" },
      ruleList: [
        "각자 통 7개에 0~9 숫자 큐브를 하나씩 비공개로 넣어요. 제한 시간은 5분이고, 시간 안에 '배치 완료'를 누르지 않으면 자동으로 배치돼요.",
        "같은 숫자는 2개까지, 왼쪽에서 오른쪽으로 오름차순(같은 숫자 가능), 합계는 30 이하여야 해요.",
        "통 색은 왼쪽부터 검정·진회색·연회색·흰색·연회색·진회색·검정으로 고정이에요.",
        "1라운드 선은 무작위예요. 선이 통 하나를 내면 상대는 색만 볼 수 있어요. 후가 색을 보고 자기 통을 골라 내요.",
        "두 숫자가 동시에 공개되고, 큰 쪽이 1점을 얻어요. 이때 낸 통의 위치(같은 색 중 낮은 쪽인지 높은 쪽인지)도 공개돼요.",
        "라운드 승자가 다음 라운드의 선이 돼요. 무승부면 0점이고 선은 그대로예요.",
        "한 번 낸 통은 다시 쓸 수 없고, 7라운드 후 점수가 높은 쪽이 이겨요. 동점이면 배치부터 다시 해요.",
        "방 설정에 따라, 남은 라운드를 모두 져도 앞서면 바로 끝나요.",
        "시간제한 모드는 배치 1분, 통 선택은 한 번에 1분이에요. 시간 안에 내지 않으면 남은 통 중 하나가 무작위로 나가요.",
      ],
    },
    en: {
      title: "Cube Seven", subtitle: "Seven tubes, seven duels",
      name: "Your name", solo: "Practice vs CPU", create: "Create Room", join: "Join with Code",
      codeHint: "4-letter room code", joinGo: "Join", back: "Back", rules: "How to Play", close: "Close", home: "Home",
      earlyEnd: "End as soon as the match is decided", timed: "Time-limited (1 min setup, 1 min per pick)", timedTag: "Time-limited", autoTube: "Time ran out, so a random tube was played.", needServer: "Online play works once the game is hosted on its server.",
      errors: { not_found: "No room with that code. Please check it.", full: "That room already has two players.", server: "Server error. Please try again." },
      share: "Share this code with your opponent", copy: "Copy invite link", copied: "Copied", waiting: "The game starts as soon as they join",
      offline: "Lost connection. Reconnecting…", oppAway: "Your opponent disconnected. Waiting for them to return.",
      setup: "Place your cubes", sum: "Total", fill: "Fill all 7", dup: "At most 2 of a number", order: "Ascending, left to right", sumRule: "Total 30 or less",
      erase: "Erase", clear: "Clear", random: "Random fill", done: "Lock In",
      waitArrange: "Waiting for your opponent to finish…", autoFilled: "Time ran out, so your cubes were placed for you.",
      round: (n) => `Round ${n} / ${ROUNDS}`, game: (n) => `Game ${n}`, first: "1st", second: "2nd", me: "You", cpu: "CPU",
      oppTubes: "Opponent tubes", lower: "Lower", higher: "Higher", usedIn: (n) => `R${n}`, myTubes: "Your tubes",
      pickTube: "Pick a tube", play: "Play This Tube", oppTurn: "Opponent is choosing…", flipping: "Revealing…",
      youWin: "You score!", oppWin: "Opponent scores", draw: "Tie", next: "Next Round", result: "See Result", waitNext: "Waiting for opponent…",
      history: "History", hRound: "R", hMine: "Your tube", hOpp: "Their tube", hRes: "Result", w: "W", l: "L", t: "T", noHistory: "No rounds yet.",
      victory: "You Win!", defeat: "You Lose", tieGame: "Level — replay from setup", rematch: "Rematch", tieGo: "Set Up Again",
      mine: "Your cubes", theirs: "Their cubes", early: "Ended early: the remaining rounds could not change the result.",
      quit: "Leave", quitAsk: "Tap again to leave",
      colors: { BLACK: "Black", DARK_GRAY: "Dark gray", LIGHT_GRAY: "Light gray", WHITE: "White" },
      ruleList: [
        "Each player secretly puts one number cube (0–9) in each of 7 tubes. You have 5 minutes; if you haven't locked in by then, cubes are placed automatically.",
        "At most two of any number, ascending from left to right (equal is fine), and a total of 30 or less.",
        "Tube colours are fixed: black, dark gray, light gray, white, light gray, dark gray, black.",
        "Round 1's first player is random. They play a tube and only its colour is shown. The second player sees that colour, then plays.",
        "Both numbers are revealed together and the higher one scores a point. The tube's position (the lower or higher one of its colour) is revealed too.",
        "The round winner goes first next. A tie scores nothing and the first player stays.",
        "Each tube is used once. Most points after 7 rounds wins; if level, you replay from setup.",
        "Depending on the room setting, the match ends once the trailing player can no longer catch up.",
        "Time-limited mode gives 1 minute for setup and 1 minute per pick. If you do not play in time, a random unused tube is played.",
      ],
    },
  };

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };

  const invite = new URLSearchParams(location.search).get("room");
  const ui = {
    lang: store.get("c7-lang"), screen: invite && hasServer ? "JOIN" : "HOME", rules: false,
    flipUntil: 0, name: store.get("c7-name") || "", code: (invite || "").toUpperCase(), earlyEnd: true, error: null,
    timed: false, draft: Array(SIZE).fill(null), cursor: 0, selected: null, view: null, mode: null,
    room: null, connected: true, oppConnected: true, copied: false, quitArmed: false, deadline: null,
  };
  const t = (key) => STR[ui.lang || "ko"][key];

  /* ---------- tiny DOM helper (text is always set as text, never as HTML) ---------- */
  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k in el && k !== "list") el[k] = v;
      else el.setAttribute(k, v);
    }
    for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) el.append(c);
    return el;
  }
  const button = (label, onclick, props = {}) => h("button", { type: "button", onclick, ...props }, label);

  const FLIP_MS = 1800;
  /* The same view as it looked just before the reveal. */
  function beforeReveal(v) {
    const last = v.history[v.history.length - 1];
    const used = v.opp.used.slice();
    used[last.oppIndex] = false;
    return {
      ...v,
      phase: "FLIPPING",
      turn: null,
      history: v.history.slice(0, -1),
      scores: v.scores.map((s, seat) => (last.winner === seat ? s - 1 : s)),
      opp: { ...v.opp, used, table: { color: last.oppColor, num: null } },
    };
  }

  /* ---------- view updates (shared by both modes) ---------- */
  function applyView(view) {
    const prev = ui.view;
    if (!view) { ui.view = null; return; }
    if (!prev || prev.game !== view.game || prev.seat !== view.seat) {
      ui.draft = Array(SIZE).fill(null); ui.cursor = 0;
    }
    if (!prev || prev.phase !== view.phase || prev.round !== view.round) ui.selected = null;
    // Hold each new reveal briefly so the possible tubes light up for both players,
    // including when the opponent picked second.
    if (view.phase !== "REVEAL") ui.flipUntil = 0;
    else if (prev && prev.phase !== "REVEAL") {
      ui.flipUntil = Date.now() + FLIP_MS;
      setTimeout(render, FLIP_MS + 20);
    }
    ui.view = view;
    ui.deadline = view.timeLeftMs === null ? null : Date.now() + view.timeLeftMs;
  }

  /* ---------- solo mode ---------- */
  let solo = null;
  function startSolo() {
    stopSession();
    ui.mode = "solo"; ui.screen = "GAME";
    solo = { match: Core.createMatch([ui.name.trim() || t("me"), t("cpu")], { earlyEnd: ui.earlyEnd, timed: ui.timed }), timer: null };
    soloSync();
  }
  function soloSync() {
    const m = solo.match;
    applyView(Core.view(m, 0));
    render();
    clearTimeout(solo.timer);
    let job = null, delay = 0;
    if (m.phase === "SETUP" && !m.players[1].nums) { job = () => Core.submitArrangement(m, 1, AI.chooseArrangement()); delay = 600; }
    else if (Core.turnSeat(m) === 1) { job = () => Core.submitTube(m, 1, AI.chooseTube(Core.view(m, 1))); delay = 1100; }
    else if ((m.phase === "REVEAL" || m.phase === "GAME_OVER") && !m.players[1].ready) { job = () => Core.ready(m, 1); delay = 0; }
    if (job) solo.timer = setTimeout(() => { job(); soloSync(); }, delay);
  }

  /* ---------- online mode ---------- */
  let socket = null;
  function connect() {
    if (socket) return;
    socket = io();
    socket.on("connect", () => {
      ui.connected = true;
      // After a dropped connection, take the same seat again with the private token.
      if (ui.room) socket.emit("room:join", ui.room, (res) => { if (!res.ok) { leaveGame(); ui.error = res.error; render(); } });
      render();
    });
    socket.on("disconnect", () => { ui.connected = false; render(); });
    socket.on("room:state", (snap) => {
      if (!ui.room || snap.code !== ui.room.code) return;
      ui.oppConnected = snap.oppConnected;
      applyView(snap.view);
      render();
    });
  }
  function enterRoom(res) {
    if (!res.ok) { ui.error = res.error; render(); return; }
    ui.room = { code: res.code, token: res.token };
    store.set("c7-token-" + res.code, res.token);
    ui.mode = "online"; ui.screen = "GAME"; ui.error = null; ui.view = null;
    // The first state broadcast can arrive before ui.room is set, so ask again.
    socket.emit("room:join", ui.room, () => {});
    render();
  }
  function createRoom() {
    stopSession(); connect();
    socket.emit("room:create", { name: ui.name, earlyEnd: ui.earlyEnd, timed: ui.timed }, enterRoom);
  }
  function joinRoom() {
    const code = ui.code.trim().toUpperCase();
    if (!code) return;
    stopSession(); connect();
    socket.emit("room:join", { code, name: ui.name, token: store.get("c7-token-" + code) }, enterRoom);
  }

  function stopSession() {
    if (solo) { clearTimeout(solo.timer); solo = null; }
    if (socket && ui.room) socket.emit("room:leave", {});
    ui.room = null; ui.view = null; ui.mode = null; ui.error = null;
  }
  function leaveGame() { stopSession(); ui.screen = "HOME"; ui.quitArmed = false; render(); }

  /* ---------- actions ---------- */
  function send(event, payload, local) {
    if (ui.mode === "solo") { local(solo.match); soloSync(); return; }
    socket.emit(event, payload, (res) => { if (res && !res.ok && res.error !== "stale") { ui.error = res.error; render(); } });
  }
  const lockIn = () => {
    const nums = ui.draft.slice();
    if (Core.validate(nums).length) return;
    send("game:arrange", { nums }, (m) => Core.submitArrangement(m, 0, nums));
  };
  const playTube = () => {
    const index = ui.selected;
    if (index === null) return;
    ui.selected = null;
    send("game:play", { index }, (m) => Core.submitTube(m, 0, index));
  };
  const sendReady = () => send("game:ready", { game: ui.view.game, round: ui.view.round }, (m) => Core.ready(m, 0));

  /* ---------- components ---------- */
  function tube(color, label, extra = {}) {
    const { used, selected, candidate, onclick, small } = extra;
    const cls = ["tube", color, used && "used", selected && "selected", candidate && "candidate", small && "small"].filter(Boolean).join(" ");
    const aria = `${t("colors")[color]}${label === "" ? "" : " " + label}`;
    return onclick !== undefined
      ? button(label, onclick, { class: cls, disabled: !onclick, "aria-label": aria, "aria-pressed": selected ? "true" : "false" })
      : h("div", { class: cls, role: "img", "aria-label": aria }, label);
  }
  // Cubes ascend left to right, so the left tube of a colour pair holds the lower number.
  const sideOf = (i) => (i === 3 ? "" : i < 3 ? t("lower") : t("higher"));
  const rack = (items, cls = "") => h("div", { class: "rack " + cls }, items);

  function leaveButton() {
    return button(ui.quitArmed ? t("quitAsk") : t("quit"), () => {
      if (ui.quitArmed) return leaveGame();
      ui.quitArmed = true; render();
      setTimeout(() => { ui.quitArmed = false; render(); }, 3000);
    }, { class: "link" });
  }

  function notices() {
    if (ui.mode !== "online") return null;
    if (!ui.connected) return h("div", { class: "error" }, t("offline"));
    if (ui.view && !ui.oppConnected) return h("div", { class: "error" }, t("oppAway"));
    if (ui.error) return h("div", { class: "error" }, t("errors")[ui.error] || t("errors").server);
    return null;
  }

  function rulesOverlay() {
    return h("div", { class: "overlay" }, h("div", { class: "screen" },
      h("h2", { class: "gold" }, t("rules")),
      h("div", { class: "scroll" }, h("ol", { class: "rules" }, t("ruleList").map((r) => h("li", null, r)))),
      button(t("close"), () => { ui.rules = false; render(); })));
  }

  /* ---------- screens ---------- */
  function langScreen() {
    const choose = (l) => () => { ui.lang = l; store.set("c7-lang", l); render(); };
    return h("div", { class: "screen center" },
      h("h1", null, "큐브 세븐"), h("div", { class: "gold" }, "Cube Seven"),
      h("div", { class: "muted" }, "언어를 선택하세요 / Choose your language"),
      h("div", { class: "row" }, button("한국어", choose("ko")), button("English", choose("en"), { class: "ghost" })));
  }

  function homeScreen() {
    const nameInput = h("input", { type: "text", id: "name", maxLength: 12, placeholder: t("name"), "aria-label": t("name"), value: ui.name,
      oninput: (e) => { ui.name = e.target.value; store.set("c7-name", ui.name); } });
    const items = [h("h1", null, t("title")), h("div", { class: "muted" }, t("subtitle")),
      rack(COLORS.map((c) => tube(c, "", { small: true }))), nameInput];
    if (ui.screen === "JOIN") {
      items.push(
        h("input", { type: "text", id: "code", maxLength: 4, placeholder: t("codeHint"), "aria-label": t("codeHint"), value: ui.code, autocapitalize: "characters",
          oninput: (e) => { ui.code = e.target.value.toUpperCase(); e.target.value = ui.code; } }),
        button(t("joinGo"), joinRoom, { class: "wide" }),
        button(t("back"), () => { ui.screen = "HOME"; ui.error = null; render(); }, { class: "ghost wide" }));
    } else {
      items.push(
        button(t("solo"), startSolo, { class: "wide" }),
        button(t("create"), createRoom, { class: "ghost wide", disabled: !hasServer }),
        button(t("join"), () => { ui.screen = "JOIN"; render(); }, { class: "ghost wide", disabled: !hasServer }),
        hasServer ? null : h("div", { class: "muted" }, t("needServer")),
        h("label", { class: "check" }, h("input", { type: "checkbox", id: "timed", checked: ui.timed, onchange: (e) => { ui.timed = e.target.checked; } }), t("timed")),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: ui.earlyEnd, onchange: (e) => { ui.earlyEnd = e.target.checked; } }), t("earlyEnd")),
        button(t("rules"), () => { ui.rules = true; render(); }, { class: "ghost wide" }),
        button(ui.lang === "ko" ? "English" : "한국어", () => { ui.lang = ui.lang === "ko" ? "en" : "ko"; store.set("c7-lang", ui.lang); render(); }, { class: "link" }));
    }
    if (ui.error) items.push(h("div", { class: "error" }, t("errors")[ui.error] || t("errors").server));
    return h("div", { class: "screen center" }, items);
  }

  function lobbyScreen() {
    const link = `${location.origin}${location.pathname}?room=${ui.room.code}`;
    return h("div", { class: "screen center" },
      h("h2", null, t("share")), h("div", { class: "code" }, ui.room.code),
      button(ui.copied ? t("copied") : t("copy"), () => {
        if (navigator.clipboard) navigator.clipboard.writeText(link).then(() => { ui.copied = true; render(); }, () => {});
      }, { class: "ghost" }),
      h("div", { class: "muted" }, t("waiting")), notices(), leaveButton());
  }

  const clock = () => {
    const s = Math.max(0, Math.ceil((ui.deadline - Date.now()) / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  const urgent = () => ui.deadline - Date.now() <= 10000;
  const timer = () => h("span", { id: "clock", role: "timer", class: urgent() ? "bad" : "gold" }, clock());

  function setupScreen(v) {
    const locked = !!v.me.nums;
    const nums = locked ? v.me.nums : ui.draft;
    const errors = Core.validate(nums);
    const total = nums.reduce((a, n) => a + (n || 0), 0);
    const filled = nums.every((n) => n !== null);
    const check = (key, label, pending) => h("li", { class: errors.includes(key) ? (pending ? "" : "bad") : "good" }, (errors.includes(key) ? (pending ? "○ " : "✕ ") : "✓ ") + label);
    const enter = (n) => () => {
      ui.draft[ui.cursor] = n;
      const nextEmpty = ui.draft.findIndex((x, i) => i > ui.cursor && x === null);
      const anyEmpty = ui.draft.indexOf(null);
      ui.cursor = nextEmpty >= 0 ? nextEmpty : anyEmpty >= 0 ? anyEmpty : Math.min(SIZE - 1, ui.cursor + 1);
      render();
    };
    return h("div", { class: "screen" },
      h("div", { class: "statusbar" }, h("span", null, t("setup")), timer()),
      v.game > 1 ? h("div", { class: "muted" }, t("game")(v.game)) : null,
      v.timed ? h("div", { class: "muted" }, t("timedTag")) : null,
      h("div", { class: "spacer" }),
      rack(COLORS.map((c, i) => h("div", null,
        tube(c, nums[i] === null ? "" : String(nums[i]), { selected: !locked && ui.cursor === i, onclick: locked ? null : () => { ui.cursor = i; render(); } }),
        h("div", { class: "slotlabel" }, String(i + 1))))),
      h("div", { class: "statusbar" }, h("span", null, t("sum")), h("span", { class: total > MAX_SUM ? "bad" : "" }, `${total} / ${MAX_SUM}`)),
      h("ul", { class: "checks" }, check("fill", t("fill"), true), check("dup", t("dup")), check("order", t("order")), check("sum", t("sumRule"))),
      h("div", { class: "spacer" }),
      locked ? h("div", { class: "banner" }, t("waitArrange")) : [
        h("div", { class: "keypad" }, Array.from({ length: 10 }, (_, n) =>
          button(String(n), enter(n), { class: "ghost", disabled: ui.draft.filter((x, i) => x === n && i !== ui.cursor).length >= Core.MAX_SAME }))),
        h("div", { class: "row" },
          button(t("erase"), () => {
            if (ui.draft[ui.cursor] === null && ui.cursor > 0) ui.cursor--;
            ui.draft[ui.cursor] = null; render();
          }, { class: "ghost" }),
          button(t("clear"), () => { ui.draft = Array(SIZE).fill(null); ui.cursor = 0; render(); }, { class: "ghost" }),
          button(t("random"), () => { ui.draft = Core.randomArrangement(); render(); }, { class: "ghost" })),
        button(t("done"), lockIn, { disabled: !filled || errors.length > 0 }),
      ],
      notices(), h("div", { class: "row" }, button(t("rules"), () => { ui.rules = true; render(); }, { class: "link" }), leaveButton()));
  }

  /*
   * Opponent's rack. While their pick is hidden, every tube of that colour that it
   * could be lights up. After the reveal, the tube they really used is marked.
   */
  function oppRack(v) {
    const hidden = v.opp.table && v.opp.table.num === null ? v.opp.table.color : null;
    const shown = v.phase === "REVEAL" ? v.history[v.history.length - 1].oppIndex : null;
    return rack(COLORS.map((c, i) => {
      if (v.opp.nums) return tube(c, String(v.opp.nums[i]));
      const justShown = shown === i;
      // An earlier tube keeps its revealed number and round, apart from the current pick.
      const past = justShown ? null : v.history.find((r) => r.oppIndex === i);
      const el = justShown
        ? tube(c, String(v.opp.table.num), { selected: true })
        : tube(c, past ? String(past.oppNum) : "", { used: !!past, candidate: hidden === c && !past });
      const label = justShown ? sideOf(i) : past ? t("usedIn")(past.round) : "";
      return h("div", null, el, h("div", { class: "slotlabel" + (justShown ? " side" : "") }, label));
    }), "opp");
  }

  const stand = (entry) => h("div", { class: "stand" }, entry ? tube(entry.color, entry.num === null ? "?" : String(entry.num)) : h("div", { class: "empty" }));

  function historyTable(v) {
    if (!v.history.length) return h("div", { class: "muted" }, t("noHistory"));
    const chip = (color, num) => h("span", { class: "chip " + color, title: t("colors")[color] }, String(num));
    return h("table", { class: "history" },
      h("thead", null, h("tr", null, [t("hRound"), t("hOpp"), t("hMine"), t("hRes")].map((x) => h("th", null, x)))),
      h("tbody", null, v.history.slice().reverse().map((r) => h("tr", null,
        h("td", null, `${r.round} `, h("span", { class: "muted" }, r.first === v.seat ? t("first") : t("second"))),
        h("td", null, chip(r.oppColor, r.oppNum), " ", h("span", { class: "muted" }, "#" + (r.oppIndex + 1))),
        h("td", null, chip(r.myColor, r.myNum), " ", h("span", { class: "muted" }, "#" + (r.myIndex + 1))),
        h("td", { class: r.winner === null ? "" : r.winner === v.seat ? "good" : "bad" }, r.winner === null ? t("t") : r.winner === v.seat ? t("w") : t("l"))))));
  }

  function scoreBar(v) {
    const side = (seat, label) => h("div", null,
      h("div", { class: "muted" }, label, h("span", { class: "badge" }, v.first === seat ? t("first") : t("second"))),
      h("div", { class: "pts" }, String(v.scores[seat])));
    return h("div", { class: "score" }, side(v.seat, v.names[v.seat]),
      h("div", { class: "mid" }, t("round")(v.round), v.timeLeftMs === null ? null : h("div", { class: "turnclock" }, timer()), v.game > 1 ? h("div", { class: "muted" }, t("game")(v.game)) : null),
      side(1 - v.seat, v.names[1 - v.seat]));
  }

  function playScreen(v) {
    const myTurn = v.turn === v.seat;
    const reveal = v.phase === "REVEAL";
    const last = v.history[v.history.length - 1];
    const myEntry = v.me.submitted !== null
      ? { color: COLORS[v.me.submitted], num: v.me.nums[v.me.submitted] }
      : myTurn && ui.selected !== null ? { color: COLORS[ui.selected], num: v.me.nums[ui.selected] } : null;
    let banner, action = null, cls = "";
    if (reveal) {
      banner = last.winner === null ? t("draw") : last.winner === v.seat ? t("youWin") : t("oppWin");
      cls = last.winner === null ? "" : last.winner === v.seat ? "good" : "bad";
      const finishing = v.history.length >= ROUNDS || (v.earlyEnd && Math.abs(v.scores[0] - v.scores[1]) > ROUNDS - v.history.length);
      action = button(v.me.ready ? t("waitNext") : finishing ? t("result") : t("next"), sendReady, { disabled: v.me.ready });
    } else if (myTurn) {
      banner = t("pickTube");
      action = button(t("play"), playTube, { disabled: ui.selected === null });
    } else banner = v.phase === "FLIPPING" ? t("flipping") : t("oppTurn");
    return h("div", { class: "screen" },
      h("div", { class: "muted" }, t("oppTubes")), oppRack(v), scoreBar(v),
      h("div", { class: "board" + (reveal ? " reveal" : "") },
        h("div", { class: "duel" }, stand(v.opp.table), h("div", { class: "banner " + cls, role: "status" }, banner), stand(myEntry))),
      h("div", { class: "muted" }, t("myTubes")),
      rack(COLORS.map((c, i) => {
        const past = v.history.find((r) => r.myIndex === i);
        const current = v.me.submitted === i;
        return h("div", null,
          tube(c, String(v.me.nums[i]), { used: v.me.used[i] && !current, selected: ui.selected === i || current,
            onclick: myTurn && !v.me.used[i] ? () => { ui.selected = i; render(); } : null }),
          h("div", { class: "slotlabel" }, past && !current ? t("usedIn")(past.round) : String(i + 1)));
      })),
      v.me.auto && v.history.length === 0 ? h("div", { class: "muted" }, t("autoFilled")) : null,
      v.me.autoTube ? h("div", { class: "muted", role: "status" }, t("autoTube")) : null,
      action, notices(),
      h("h2", null, t("history")), historyTable(v),
      h("div", { class: "row" }, button(t("rules"), () => { ui.rules = true; render(); }, { class: "link" }), leaveButton()));
  }

  function overScreen(v) {
    const tie = v.winner === null;
    const won = v.winner === v.seat;
    return h("div", { class: "screen" },
      h("div", { class: "center", style: "display:flex;flex-direction:column;gap:6px;padding-top:14px" },
        h("h2", { class: tie ? "" : won ? "good" : "bad" }, tie ? t("tieGame") : won ? t("victory") : t("defeat")),
        h("div", { class: "code" }, `${v.scores[v.seat]} : ${v.scores[1 - v.seat]}`),
        v.history.length < ROUNDS ? h("div", { class: "muted" }, t("early")) : null),
      // After a tie the replay starts from a blank board, but both hands are shown as a recap.
      h("div", { class: "muted" }, `${t("theirs")} · ${v.names[1 - v.seat]}`), oppRack(v),
      h("div", { class: "muted" }, t("mine")), rack(COLORS.map((c, i) => tube(c, String(v.me.nums[i])))),
      historyTable(v),
      h("div", { class: "spacer" }),
      button(v.me.ready ? t("waitNext") : tie ? t("tieGo") : t("rematch"), sendReady, { disabled: v.me.ready }),
      notices(), button(t("home"), leaveGame, { class: "ghost" }));
  }

  function render() {
    const focused = document.activeElement && document.activeElement.id;
    const scrollY = window.scrollY;
    let screen;
    if (!ui.lang) screen = langScreen();
    else if (ui.screen !== "GAME") screen = homeScreen();
    else if (!ui.view) screen = ui.room ? lobbyScreen() : homeScreen();
    else if (ui.view.phase === "SETUP") screen = setupScreen(ui.view);
    else if (ui.view.phase === "GAME_OVER") screen = overScreen(ui.view);
    else screen = playScreen(ui.view.phase === "REVEAL" && Date.now() < ui.flipUntil ? beforeReveal(ui.view) : ui.view);
    document.documentElement.lang = ui.lang || "ko";
    root.replaceChildren(screen, ...(ui.rules ? [rulesOverlay()] : []));
    window.scrollTo(0, scrollY);
    if (focused) { const el = document.getElementById(focused); if (el) el.focus(); }
  }

  // Only the clock text is refreshed each tick, so taps are never interrupted.
  setInterval(() => {
    if (!ui.view || ui.deadline === null) return;
    const el = document.getElementById("clock");
    if (el) { el.textContent = clock(); el.className = urgent() ? "bad" : "gold"; }
    if (ui.mode === "solo" && Date.now() >= ui.deadline && Core.expire(solo.match)) soloSync();
  }, 250);

  render();
})();
