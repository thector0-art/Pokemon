"use strict";
/* =========================================================
   몬스터 대모험 (4) 태블릿 연결 배틀: 함께 보스 물리치기, 1대1 대결
   - 연결은 놀이터의 link/link.js (PGLink). 서버 주소가 없으면 버튼이 안 보인다.
   - 방을 만든 쪽(0번)이 한 판을 계산해서 일어난 일(ev)과 결과(S)를 보내고, 두 태블릿이 똑같이 보여 준다.
   - 아이 이름 대신 정해진 별명의 번호만 보낸다. 채팅은 없고 그림 표정 여섯 가지만 있다.
   - 레벨이 달라도 공평하게 체력과 기술 세기가 모두 같다. 진화한 모습과 기술 이름은 그대로 보인다.
   - 필살기는 자기 수준의 문제를 맞혀야 나간다.
   ========================================================= */
const LK_NICKS = ["우주대장", "로봇대장", "꽃대장", "탐험대장", "번개토끼", "용감사자", "별빛고래", "씽씽치타", "무지개용", "구름곰", "달빛여우", "초코펭귄", "딸기공룡", "바람독수리", "반짝고양이", "행복돌고래"];
const LK_HEROES = ["siwoo", "yeonwoo", "rinwoo", "jiwoo"];   // 번호만 보낸다
const LK_EMO = ["👍", "😆", "😮", "🥳", "💪", "💖"];
const LK_BOSS = [31, 32, 33, 58, 62, 66];
const LK_MAX = { duel: 3, boss: 2 }, LK_NAME = { duel: "⚔️ 1대1 대결", boss: "🐉 함께 보스 물리치기" };
const LK_HP = 80, LK_POW = [13, 20, 27], LK_SIG = { big: 46, dbl: 24, stun: 32, heal: 28, shield: 28, up: 26 };
const LK_SUB = ["🛡️ 막으면서 살짝", "⚡ 힘 모으기", "💥 세게"];
let LK = null;

/* ---------- 규칙: 화면과 상관없이 한 판을 계산한다 ---------- */
// S: 모두의 상태. 0번 방을 만든 쪽, 1번 들어온 쪽, 2번 보스
function lkNew(mode, teams, R = Math.random) {
  const S = { mode, r: 1, f: R() < 0.5 ? 0 : 1, teams: teams.map(t => t.map(([i, s, h]) => ({ i, s, h, hp: LK_HP }))), cur: [0, 0], ch: [0, 0, 0], up: [0, 0, 0], sh: [0, 0, 0], stun: [0, 0, 0], warn: 0, end: null, boss: null };
  if (mode === "boss") { const hp = 80 + 90 * (teams[0].length + teams[1].length); S.boss = { i: LK_BOSS[Math.floor(R() * LK_BOSS.length)], s: 0, h: 0, hp, max: hp }; }
  return S;
}
// acts[w]: {k:'m', i:기술, b:문제를 한 번에 맞힘} {k:'s', i:바꿀 친구} {k:'c'} 응원
function lkResolve(S, acts, R = Math.random) {
  const ev = [], boss = S.mode === "boss", fell = [0, 0], cheer = [1, 1];
  const mon = w => (w === 2 ? S.boss : S.teams[w][S.cur[w]]), out = w => S.cur[w] < 0;
  const reset = w => { S.ch[w] = S.up[w] = S.sh[w] = 0; };
  const act = acts.map((a, w) => {
    if (out(w)) return { k: "c" };
    if (a && a.k === "s") { const t = S.teams[w][a.i]; if (t && t.hp > 0 && a.i !== S.cur[w]) return a; }
    const i = a && a.k === "m" && [0, 1, 2, 3].includes(a.i) ? a.i : 1;
    return { k: "m", i: i === 3 && S.ch[w] < SIG_CHARGE ? 1 : i, b: !!(a && a.b) };
  });
  function hit(from, to, pow, type) {
    const t = mon(to);
    if (S.sh[to]) { S.sh[to] = 0; return [0, t.hp, 1]; }
    const k = getMultiplier(type, MONSTER_MAP[t.i].type), guard = to < 2 && act[to].k === "m" && act[to].i === 0 && !fell[to];
    const d = Math.max(2, Math.round(pow * (k > 1.2 ? 1.4 : k) * (S.up[from] ? 1.3 : 1) * (guard ? 0.4 : 1) * (0.92 + R() * 0.16)));
    t.hp = Math.max(0, t.hp - d);
    return [d, t.hp, guard ? 2 : 0];
  }
  function down(w) {
    if (w === 2) { S.end = 3; return; }
    const n = S.teams[w].findIndex(m => m.hp > 0);
    fell[w] = 1; reset(w); S.stun[w] = 0; S.cur[w] = n;
    ev.push({ e: "down", w, n });
    if (n < 0) { if (!boss) S.end = 1 - w; else if (out(1 - w)) S.end = 2; }
  }
  const order = (S.f + S.r) % 2 ? [1, 0] : [0, 1];
  for (const w of order) if (act[w].k === "s") { S.cur[w] = act[w].i; reset(w); ev.push({ e: "swap", w, i: act[w].i }); }
  if (boss) for (const w of order) if (act[w].k === "c") { cheer[1 - w] = 1.35; ev.push({ e: "cheer", w }); }
  for (const w of order) {
    const a = act[w], to = boss ? 2 : 1 - w;
    if (S.end != null || fell[w] || a.k !== "m") continue;
    if (S.stun[w]) { S.stun[w] = 0; ev.push({ e: "rest", w }); continue; }
    const m = mon(w), type = MONSTER_MAP[m.i].type, fx = a.i === 3 ? SIG[m.i][2] : "";
    const pow = (fx ? LK_SIG[fx] * (a.b ? 1.25 : 1) : LK_POW[a.i]) * cheer[w], mt = movesOf({ id: m.i, st: m.s })[a.i].type;
    S.ch[w] = a.i === 3 ? 0 : Math.min(SIG_CHARGE, S.ch[w] + (a.i === 1 ? 1 : 0));
    const hits = [];
    for (let n = fx === "dbl" ? 2 : 1; n > 0 && mon(to).hp > 0; n--) hits.push(hit(w, to, pow, mt));
    const o = { e: "use", w, to, m: a.i, hits, k: getMultiplier(mt, MONSTER_MAP[mon(to).i].type) > 1.2 ? 1 : 0, b: a.b && fx ? 1 : 0 };
    if (fx === "heal") m.hp = Math.min(LK_HP, m.hp + 28);
    if (fx === "shield") S.sh[w] = 1;
    if (fx === "up") S.up[w] = 1;
    o.hp = m.hp; ev.push(o);
    if (mon(to).hp <= 0) down(to); else if (fx === "stun") S.stun[to] = 1;
  }
  if (boss && S.end == null) {
    const type = MONSTER_MAP[S.boss.i].type;
    const on = [0, 1].filter(w => !out(w) && !fell[w]), all = [0, 1].filter(w => !out(w));
    if (S.stun[2]) { S.stun[2] = 0; S.warn = 0; ev.push({ e: "rest", w: 2 }); }
    else if (S.warn) {
      S.warn = 0;
      const hs = all.map(w => ({ w, h: hit(2, w, 27, type) }));
      ev.push({ e: "big", hs }); for (const x of hs) if (x.h[1] <= 0) down(x.w);
    } else {
      const t = (on.length ? on : all)[Math.floor(R() * (on.length || all.length))];
      ev.push({ e: "use", w: 2, to: t, m: 1, hits: [hit(2, t, 16, type)], k: 0, b: 0, hp: S.boss.hp }); if (mon(t).hp <= 0) down(t);
    }
    if (S.end == null && S.r % 3 === 2) { S.warn = 1; ev.push({ e: "warn" }); }
  }
  S.r++;
  // 너무 길어지면 남은 체력으로 정한다
  if (S.end == null && !boss && S.r > 25) { const sum = S.teams.map(t => t.reduce((n, m) => n + m.hp, 0)); S.end = sum[0] === sum[1] ? -1 : sum[0] > sum[1] ? 0 : 1; }
  return ev;
}

/* ---------- 연결하기 화면 ---------- */
const lkNickKey = () => "pg.link.nick." + gameState.hero;
function lkMyNick() { let n = null; try { n = parseInt(localStorage.getItem(lkNickKey()), 10); } catch (e) {} return LK_NICKS[n] ? n : Math.max(0, LK_HEROES.indexOf(gameState.hero)); }
function openLink() {
  sfx.tap();
  const has = Object.keys(gameState.caught).length;
  openAdv("🤝 친구랑 배틀", `<p class="adv-p">다른 태블릿에서도 몬스터 대모험을 열고 이 버튼을 눌러요.</p>
    <div class="lk-nick">내 별명 <b id="lkNick">${LK_NICKS[lkMyNick()]}</b><button id="lkDice" class="btn btn-purple" aria-label="다른 별명">🎲</button></div>
    <div class="lk-two"><button id="lkMake" class="lk-card" style="--c:#ef476f"><i>🏠</i><b>방 만들기</b>숫자가 나와요</button><button id="lkJoin" class="lk-card" style="--c:#118ab2"><i>🔢</i><b>들어가기</b>친구 숫자를 넣어요</button></div>`, [["닫기", "gray", closeAdv]]);
  $id("lkDice").onclick = () => { sfx.tap(); let n = lkMyNick(); n = (n + rint(1, LK_NICKS.length - 1)) % LK_NICKS.length; try { localStorage.setItem(lkNickKey(), n); } catch (e) {} $id("lkNick").textContent = LK_NICKS[n]; say(LK_NICKS[n]); };
  $id("lkMake").onclick = () => { sfx.tap(); lkAskMode(); };
  $id("lkJoin").onclick = () => { sfx.tap(); lkAskCode(); };
  if (has) say("친구랑 배틀! 방을 만들거나 친구 방에 들어가요.");
}
function lkAskMode() {
  openAdv("어떤 놀이를 할까요?", `<div class="lk-two"><button id="lkBoss" class="lk-card" style="--c:#7b2cbf"><i>🐉</i><b>함께 보스</b>둘이 한 팀이에요</button><button id="lkDuel" class="lk-card" style="--c:#e76f51"><i>⚔️</i><b>1대1 대결</b>누가 이길까요?</button></div>`, [["돌아가기", "gray", openLink]]);
  $id("lkBoss").onclick = () => lkStart("boss");
  $id("lkDuel").onclick = () => lkStart("duel");
  say("함께 보스를 물리칠까요? 대결을 할까요?");
}
function lkAskCode(msg) {
  let code = "";
  openAdv("🔢 친구 숫자를 눌러요", `<div id="lkBoxes" class="lk-code"></div><p id="lkMsg" class="adv-p"></p><div id="lkPad" class="lk-pad"></div>`, [["돌아가기", "gray", openLink]]);
  const show = () => { $id("lkBoxes").innerHTML = [0, 1, 2, 3].map(i => `<span>${code[i] || ""}</span>`).join(""); };
  for (const k of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "⌫"]) {
    const b = document.createElement("button"); b.textContent = k; if (k === "⌫") b.setAttribute("aria-label", "지우기");
    b.onclick = () => { if (code.length >= 4) return; sfx.tap(); if (k === "⌫") code = code.slice(0, -1); else { code += k; say(k); } show(); if (code.length === 4) setTimeout(() => lkStart("", code), 250); };
    $id("lkPad").appendChild(b);
  }
  $id("lkMsg").textContent = msg || ""; show();
  say(msg || "친구 태블릿에 나온 숫자 네 개를 눌러요.");
}
function lkStart(mode, code) {
  if (LK) lkClose(true);
  sfx.tap();
  const g = { net: null, role: code ? 1 : 0, mode: mode || "duel", phase: "code", g: code ? 0 : 1, foe: null, team: null, foeTeam: null, S: null, acts: [null, null], last: null, mine: null, foeDone: 0, again: [0, 0], on: false, emoAt: 0, chain: Promise.resolve() };
  LK = g;
  openAdv(code ? "🔗 방에 들어가는 중" : "🔗 방을 만드는 중", `<p class="adv-talk">잠깐만 기다려요…</p>`, [["그만하기", "gray", () => { lkClose(true); closeAdv(); }]]);
  g.net = PGLink.open({ game: "monster", on: (t, d) => { if (LK === g) lkOn(t, d); } });
  if (code) g.net.join(code); else g.net.make();
}
function lkClose(tell) { const g = LK; LK = null; if (g && tell) g.net.bye(); lkLine(""); }
const lkSend = o => LK && LK.net.send(o);
const lkFoe = () => (LK.foe ? (LK.foe.nick === lkMyNick() ? "친구 " : "") + LK_NICKS[LK.foe.nick] : "친구");
const lkSize = () => Math.min(LK_MAX[LK.mode], Object.keys(gameState.caught).length, LK.foe.cnt);
function lkLine(t) { $id("lkLine").textContent = t; $id("lkLine").classList.toggle("hidden", !t); }

function lkOn(t, d) {
  if (t === "room") {
    lkLine("");
    if (!LK.role && LK.phase === "code" && !d.peer) {
      openAdv(LK_NAME[LK.mode], `<p class="adv-talk">친구 태블릿에서 이 숫자를 눌러요</p><div class="lk-code big">${[...d.code].map(c => `<span>${c}</span>`).join("")}</div><p class="adv-p">친구를 기다리고 있어요…</p>`, [["🔊 숫자 듣기", "purple", () => QUIZ.speakKo([...d.code].join(", "))], ["그만하기", "gray", () => { lkClose(true); closeAdv(); }]]);
      say("친구에게 숫자를 알려 줘요. " + [...d.code].join(", "));
    }
  } else if (t === "peer") { LK.on = d; lkLine(d ? "" : `📶 ${lkFoe()}의 연결을 기다려요`); if (d) lkSync(); }
  else if (t === "lost") lkLine("📶 인터넷에 다시 잇는 중이에요");
  else if (t === "msg") lkMsg(d);
  else if (t === "bye") lkGone(LK.role && LK.phase === "code" ? "방이 없어졌어요." : `${lkFoe()}${josa(lkFoe(), "이가")} 놀이를 마쳤어요.`);
  else if (t === "no") {
    LK = null; lkLine("");
    if (d === "code") { lkAskCode("그 숫자의 방이 없어요. 다시 눌러 봐요."); return; }
    lkSorry(d === "wait" ? "숫자를 너무 많이 눌렀어요. 10분 뒤에 다시 해요." : d === "busy" ? "지금은 방이 꽉 찼어요. 조금 뒤에 다시 해요." : "연결이 안 돼요. 인터넷이 켜져 있는지 어른과 확인해요.");
  }
}
function lkSorry(text) { openAdv("🤝 친구랑 배틀", `<p class="adv-talk">${text}</p>`, [["알겠어요", "green", closeAdv]]); say(text); }
function lkGone(text) {
  const over = LK.phase === "over";
  lkClose(false); lkLeaveBattle();
  lkSorry(over ? text + " 다음에 또 만나요!" : text);
}
// 다시 이어졌을 때: 지금 단계에 필요한 것을 모두 다시 보낸다. 받은 쪽은 이미 아는 것을 건너뛴다
function lkSync() {
  const w = adv().wear;
  lkSend({ t: "hi", g: LK.g, mode: LK.mode, nick: lkMyNick(), hero: LK_HEROES.indexOf(gameState.hero), cnt: Object.keys(gameState.caught).length, wear: [w.hat || "", w.back || ""] });
  if (LK.team) lkSend({ t: "pick", g: LK.g, team: LK.team });
  if (!LK.role && LK.first) lkSend(LK.first);
  if (!LK.role && LK.last) lkSend(LK.last);
  if (LK.mine) lkSend(LK.mine);
  if (LK.again[LK.role]) lkSend({ t: "again", g: LK.g });
}
const lkInt = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : a);
function lkMsg(d) {
  if (!d || typeof d !== "object") return;
  const host = !LK.role;
  if (d.t === "hi") {
    const wear = {}; (Array.isArray(d.wear) ? d.wear : []).forEach(x => { const it = typeof x === "string" && Object.hasOwn(ITEM, x) && ITEM[x]; if (it && (it.k === "hat" || it.k === "back")) wear[it.k] = x; });
    LK.foe = { nick: lkInt(d.nick, 0, LK_NICKS.length - 1), hero: LK_HEROES[lkInt(d.hero, 0, 3)], cnt: lkInt(d.cnt, 1, 999), wear };
    if (host) { if (LK.phase === "code") lkPick(); }
    else if (d.g > LK.g) { LK.g = d.g; LK.mode = d.mode === "boss" ? "boss" : "duel"; LK.chain = LK.chain.then(() => { if (LK) { lkLeaveBattle(); lkPick(); } }); }
  } else if (d.t === "emo") lkBubble(1, lkInt(d.i, 0, LK_EMO.length - 1));
  else if (d.g !== LK.g || !LK.foe) return;
  else if (d.t === "pick" && host && !LK.S) {
    const n = lkSize(), t = (Array.isArray(d.team) ? d.team : []).filter(m => Array.isArray(m) && Object.hasOwn(MONSTER_MAP, m[0])).slice(0, n).map(m => [Number(m[0]), lkInt(m[1], 0, maxStage(m[0])), m[2] ? 1 : 0]);
    if (t.length === n) { LK.foeTeam = t; lkGo(); }
  } else if (d.t === "go" && !host && !LK.S) { LK.S = d.S; lkBegin(d.S); }
  else if (d.t === "act" && host && LK.S && d.r === LK.S.r) { LK.acts[1] = d.a; lkFoeReady(d.r); lkTurn(); }
  else if (d.t === "ok" && !host && LK.S && d.r === LK.S.r) lkFoeReady(d.r);
  else if (d.t === "rd" && !host && LK.S && d.S.r > LK.S.r) { LK.S = d.S; LK.mine = null; lkPlay(d.ev, d.S); }
  else if (d.t === "again") { LK.again[1 - LK.role] = 1; lkAgainCheck(); }
}

/* ---------- 데려갈 몬스터 고르기 ---------- */
function lkPick() {
  Object.assign(LK, { phase: "pick", team: null, foeTeam: null, S: null, first: null, last: null, mine: null, acts: [null, null], again: [0, 0] });
  const n = lkSize(), all = Object.values(gameState.caught).sort((a, b) => b.level - a.level);
  let sel = [activeMon(), ...all.filter(c => c !== activeMon())].slice(0, n).map(c => c.id);
  sfx.catchSuccess();
  openAdv(`${LK_NAME[LK.mode]}`, `<p class="adv-talk"><b>${lkFoe()}</b>${josa(lkFoe(), "과와")} 만났어요! 데려갈 친구 ${n}마리를 골라요.</p><p class="adv-p">모두 똑같은 힘으로 겨뤄요. 레벨이 낮아도 괜찮아요!</p><div id="pickGrid" class="mon-grid"></div>`,
    [["✅ 준비 됐어요!", "gold", () => { LK.team = sel.map(id => { const c = gameState.caught[id]; return [id, c.st || 0, c.sh ? 1 : 0]; }); LK.phase = "ready"; lkSend({ t: "pick", g: LK.g, team: LK.team }); openAdv(LK_NAME[LK.mode], `<p class="adv-talk">준비 끝! ${lkFoe()}${josa(lkFoe(), "이가")} 고르고 있어요…</p>`, [["그만하기", "gray", lkAskQuit]]); lkGo(); }], ["그만하기", "gray", lkAskQuit]]);
  const els = {};
  const mark = () => { for (const id in els) { const k = sel.indexOf(Number(id)); els[id].classList.toggle("lk-on", k >= 0); els[id].querySelector(".dex-tag").textContent = k >= 0 ? `${k + 1}번째로 나가요` : "누르면 골라요"; } };
  fillMonGrid($id("pickGrid"), all, c => {
    sfx.tap();
    if (sel.includes(c.id)) { if (sel.length > 1) sel = sel.filter(x => x !== c.id).concat(c.id); }
    else sel = sel.slice(0, n - 1).concat(c.id);
    mark();
  }, c => `<div class="dex-tag" data-id="${c.id}"></div>`);
  $id("pickGrid").querySelectorAll(".dex-tag").forEach(t => { els[t.dataset.id] = t.parentElement; });
  mark();
  say(`데려갈 친구 ${n}마리를 골라요!`);
}
function lkGo() {
  if (LK.role || !LK.team || !LK.foeTeam || LK.S) return;
  LK.S = lkNew(LK.mode, [LK.team, LK.foeTeam]);
  LK.first = { t: "go", g: LK.g, S: JSON.parse(JSON.stringify(LK.S)) };
  lkSend(LK.first);
  lkBegin(LK.first.S);
}

/* ---------- 배틀 화면 ---------- */
// battle.link: 화면에 보이는 상태(D)와 몬스터들의 움직임(act)
const lkForm = m => formOf(m.i, m.s, !!m.h);
function lkActor(w) {
  const L = battle.link, m = w === 2 ? L.D.boss : L.D.teams[w][Math.max(0, L.D.cur[w])], mine = w === LK.role;
  const at = w === 2 ? [2.9, -0.7] : mine ? (L.D.boss ? [-1.9, 0.9] : [-2.6, 0.2]) : L.D.boss ? [-4.1, -1.5] : [2.6, -0.2];
  return { form: lkForm(m), x: at[0], z: at[1], dir: w === 2 || (!mine && !L.D.boss) ? -1 : 1, size: w === 2 ? 2 : 1, lunge: 0, shake: 0, flash: 0, vis: w === 2 || L.D.cur[w] >= 0 };
}
function lkBegin(S0) {
  const S = JSON.parse(JSON.stringify(S0)), me = LK.role;
  LK.phase = "play";
  closeModals(); closeAdv(); resetInput();
  resetBattle({ link: { D: S, act: [], stage: { type: S.boss ? MONSTER_MAP[S.boss.i].type : "fairy", champ: false, foe: LK.foe, boss: !!S.boss } } });
  battle.link.act = [0, 1, 2].map(w => (w === 2 && !S.boss ? null : lkActor(w)));
  const e = S.boss || S.teams[1 - me][0];
  setEnemy(e.i, e.s, !!e.h, 1, 1);
  battle.phase = "animating";
  showBattle();
  $id("lkUi").classList.remove("hidden");
  const nm = lkName(S.boss ? 2 : 1 - me);
  $id("battleMsg").innerHTML = S.boss ? `🐉 <b>${nm}</b>${josa(nm, "이가")} 나타났다! 둘이 힘을 합쳐요!` : `⚔️ ${lkFoe()}의 <b>${nm}</b>${josa(nm, "이가")} 나왔어요!`;
  sfx.legendary();
  refreshBattleUi();
  later(() => lkChoose(true), 1800);
}
function lkName(w) { const D = battle.link.D; return w === 2 ? "거대 " + lkForm(D.boss).name : lkForm(D.teams[w][Math.max(0, D.cur[w])]).name; }
const lkWho = w => (w === 2 ? "" : w === LK.role ? "" : lkFoe() + " ") + lkName(w);
function lkUi() {
  const L = battle.link, D = L.D, me = LK ? LK.role : 0, foe = D.boss ? 2 : 1 - me, out = D.cur[me] < 0, idle = battle.phase === "idle";
  const mon = w => (w === 2 ? D.boss : D.teams[w][Math.max(0, D.cur[w])]);
  const balls = w => D.teams[w].map(m => (m.hp > 0 ? "🔴" : "⚪")).join("");
  const more = w => (D.up[w] ? " · 💪" : "") + (D.sh[w] ? " · 🛡️" : "") + (D.stun[w] ? " · 😵" : "");
  const card = (id, w, name, tag) => {
    const m = mon(w), max = w === 2 ? m.max : LK_HP;
    $id(id + "Name").textContent = `${TYPES[lkForm(m).type].emoji} ${name}`;
    $id(id + "HpBar").style.width = `${(m.hp / max) * 100}%`;
    $id(id + "HpText").textContent = `${w === 2 ? "" : balls(w) + " · "}체력 ${m.hp} / ${max}${more(w)}`;
    if (tag) $id(tag[0]).textContent = tag[1];
  };
  card("bPlayer", me, lkName(me), ["bPlayerLv", "나"]);
  card("bEnemy", foe, lkName(foe), ["bEnemyType", foe === 2 ? "보스" : lkFoe()]);
  $id("lkAlly").classList.toggle("hidden", !D.boss);
  if (D.boss) card("lkAlly", 1 - me, `${lkName(1 - me)} (${lkFoe()})`);
  const m = mon(me), et = lkForm(mon(foe)).type;
  movesOf({ id: m.i, st: m.s }).forEach((mv, i) => {
    const b = $id("moveBtn" + i), sig = i === 3, ready = D.ch[me] >= SIG_CHARGE;
    b.classList.toggle("hidden", out && (i > 0 || !D.boss));
    b.classList.remove("recommend", "sig-ready");
    if (out) { if (!i) { b.innerHTML = "<span>📣 응원하기</span><small>친구가 더 세져요</small>"; b.disabled = !idle; } return; }
    b.innerHTML = `<span>${!sig && getMultiplier(mv.type, et) > 1.2 ? "⭐ " : ""}${mv.emoji} ${mv.name}</span><small>${!sig ? LK_SUB[i] : ready ? "📚 문제 풀고 쓰기" : "힘 모으기 " + "⚡".repeat(D.ch[me]) + "▫️".repeat(SIG_CHARGE - D.ch[me])}</small>`;
    b.disabled = !idle || (sig && !ready);
    b.classList.toggle("sig-ready", sig && !b.disabled);
    b.classList.toggle("recommend", !i && !!D.warn && idle);
  });
  $id("throwOrbBtn").classList.add("hidden"); $id("finishWinBtn").classList.add("hidden");
  $id("swapBtn").classList.toggle("hidden", out || D.teams[me].filter(x => x.hp > 0).length < 2);
  $id("swapBtn").disabled = !idle;
  $id("fleeBtn").disabled = false; $id("fleeBtn").textContent = "🚪 그만하기";
}
function lkChoose(first) {
  if (!LK || !battle.link) return;
  battle.phase = "idle";
  const D = battle.link.D, out = D.cur[LK.role] < 0, done = LK.foeDone === D.r ? `<br>${lkFoe()}${josa(lkFoe(), "은는")} 벌써 골랐어요!` : "";
  const t = out ? "응원하면 친구가 더 세져요!" : D.warn ? "보스가 힘을 모아요! 막기가 좋아요!" : "어떤 기술을 쓸까요?";
  $id("battleMsg").innerHTML = (D.warn && !out ? "⚠️ " : "") + `<b>${t}</b>` + done;
  if (first || D.warn || out) say(t);
  refreshBattleUi();
}
function lkFoeReady(r) {
  LK.foeDone = r;
  if (battle.link && battle.phase === "idle" && battle.link.D.r === r && !$id("battleMsg").textContent.includes("벌써")) $id("battleMsg").innerHTML += `<br>${lkFoe()}${josa(lkFoe(), "은는")} 벌써 골랐어요!`;
}
function lkAct(a) {
  const r = battle.link.D.r;
  if (battle.phase !== "idle") return;
  battle.phase = "wait";
  $id("battleMsg").innerHTML = `✅ 골랐어요! ${lkFoe()}${josa(lkFoe(), "을를")} 기다려요…`;
  refreshBattleUi();
  LK.mine = LK.role ? { t: "act", g: LK.g, r, a } : { t: "ok", g: LK.g, r };
  lkSend(LK.mine);
  if (!LK.role) { LK.acts[0] = a; lkTurn(); }
}
function lkMove(i) {
  if (!LK || battle.phase !== "idle") return;
  const D = battle.link.D, me = LK.role, k = battle.token;
  if (D.cur[me] < 0) { sfx.tap(); lkAct({ k: "c" }); return; }
  if (i < 3) { sfx.tap(); lkAct({ k: "m", i }); return; }
  if (D.ch[me] < SIG_CHARGE) return;
  sfx.tap();
  const mv = movesOf({ id: D.teams[me][D.cur[me]].i, st: 0 })[3];
  QUIZ.openCatchQuiz(false, (ok, miss) => {
    if (battle.token !== k || battle.phase !== "idle") return;
    if (ok) lkAct({ k: "m", i: 3, b: !miss });
  }, { head: "✨ 필살기 퀴즈", step: `맞히면 ${mv.name} 나가요! 한 번에 맞히면 더 세요!`.replace(mv.name, `[${mv.name}]${josa(mv.name, "이가")}`), retry: "다른 문제예요. 맞히면 필살기가 나가요! 💪" });
}
function lkSwap() {
  if (!LK || battle.phase !== "idle") return;
  sfx.tap();
  const D = battle.link.D, me = LK.role, k = battle.token;
  openAdv("🔁 누구로 바꿀까요?", `<p class="adv-p">바꾸는 동안에는 공격하지 않아요.</p><div id="lkSwap" class="mon-grid"></div>`, [["안 바꿀래요", "gray", closeAdv]]);
  D.teams[me].forEach((m, i) => {
    if (i === D.cur[me] || m.hp <= 0) return;
    const f = lkForm(m), el = document.createElement("div");
    el.className = "dex-card caught"; el.innerHTML = `<div class="dex-title">${TYPES[f.type].emoji} ${f.name}</div><div class="dex-sub">체력 ${m.hp} / ${LK_HP}</div>`;
    el.prepend(monImg(m.i, m.s, !!m.h));
    el.onclick = () => { closeAdv(); if (battle.token === k) { sfx.tap(); lkAct({ k: "s", i }); } };
    $id("lkSwap").appendChild(el);
  });
}
// 방을 만든 쪽: 둘 다 골랐으면 계산해서 보낸다
function lkTurn() {
  if (LK.role || !LK.acts[0] || !LK.acts[1] || LK.S.end != null) return;
  const ev = lkResolve(LK.S, LK.acts);
  LK.acts = [null, null]; LK.mine = null;
  LK.last = { t: "rd", g: LK.g, ev, S: JSON.parse(JSON.stringify(LK.S)) };
  lkSend(LK.last);
  lkPlay(ev, LK.last.S);
}

/* ---------- 일어난 일을 차례로 보여 주기 ---------- */
const lkWait = ms => new Promise(ok => later(ok, ms));
function lkPlay(ev, S) {
  LK.chain = LK.chain.then(async () => {
    if (!battle.link) return;
    if (!$id("quizModal").classList.contains("hidden")) quizLater();
    battle.phase = "animating"; refreshBattleUi();
    await lkWait(350);
    for (const e of ev) await lkShow(e);
    battle.link.D = JSON.parse(JSON.stringify(S));
    if (S.end != null) { battle.phase = "ended"; refreshBattleUi(); LK.phase = "over"; later(lkResult, 900); } else lkChoose();
  }).catch(e => console.error("배틀", e));
}
function lkHurt(w, [d, hp, how], type) {
  const L = battle.link, a = L.act[w], m = w === 2 ? L.D.boss : L.D.teams[w][L.D.cur[w]];
  if (how === 1) { L.D.sh[w] = 0; playTone(900, 0.25, "triangle", 0.14, 1300); battle.rings.push({ x: a.x, y: 1, z: a.z, life: 0.5, max: 0.5, color: [0.6, 0.9, 1], maxR: 2 }); }
  else { sfx.hit(); a.shake = 0.45; a.flash = 0.45; spawnTypeHit(a.x, 1, a.z, type); }
  m.hp = hp;
  refreshBattleUi();
  return how === 1 ? "🛡️ 방패로 막았다!" : how === 2 ? "🛡️ 막아서 조금만 아파요!" : "";
}
async function lkShow(e) {
  const L = battle.link, D = L.D, a = L.act[e.w], msg = t => { $id("battleMsg").innerHTML = t; }, nm = e.w != null ? lkWho(e.w) : "", tag = t => { if (t) $id("battleMsg").innerHTML += `<br>${t}`; };
  const puff = (c, n = 14) => spawnParticles(a.x, 1, a.z, c, "star", n);
  if (e.e === "swap") {
    a.vis = false; puff([1, 1, 1]); D.cur[e.w] = e.i; D.ch[e.w] = D.up[e.w] = D.sh[e.w] = 0;
    await lkWait(350); L.act[e.w] = lkActor(e.w); msg(`🔁 가라, <b>${lkWho(e.w)}</b>!`); puff([1, 0.9, 0.4]); refreshBattleUi(); await lkWait(800);
  } else if (e.e === "cheer") { msg(`📣 ${e.w === LK.role ? "힘내라, 힘!" : lkFoe() + "의 응원!"} 공격이 더 세져요!`); sfx.levelUp(); const b = L.act[1 - e.w]; spawnParticles(b.x, 1, b.z, [1, 0.6, 0.8], "star", 16); await lkWait(1000); }
  else if (e.e === "rest") { D.stun[e.w] = 0; msg(`😵 ${nm}${josa(nm, "은는")} 어질어질해서 쉬어요!`); refreshBattleUi(); await lkWait(1100); }
  else if (e.e === "warn") { D.warn = 1; msg(`⚠️ ${lkName(2)}${josa(lkName(2), "이가")} 힘을 모으고 있어요!`); sfx.wobble(); const b = L.act[2]; battle.rings.push({ x: b.x, y: 0.3, z: b.z, life: 0.9, max: 0.9, color: [1, 0.4, 0.3], maxR: 4 }); battle.camShake = 0.4; await lkWait(1200); }
  else if (e.e === "big") {
    const b = L.act[2], type = b.form.type; D.warn = 0;
    msg(`💢 ${lkName(2)}의 <b>${SIG[D.boss.i][0]}!</b>`); sfx.legendary(); await lkWait(600); b.lunge = 1; sfx.attack(type); battle.camShake = 0.7; await lkWait(350);
    for (const x of e.hs) { const t = lkHurt(x.w, x.h, type); if (x.w === LK.role) tag(t); }
    await lkWait(1000);
  } else if (e.e === "down") {
    a.vis = false; puff([1, 0.9, 0.4], 18); msg(`💤 ${nm}${josa(nm, "이가")} 지쳤어요!`); await lkWait(1000);
    D.cur[e.w] = e.n; D.ch[e.w] = D.up[e.w] = D.sh[e.w] = D.stun[e.w] = 0;
    if (e.n >= 0) { L.act[e.w] = lkActor(e.w); spawnParticles(a.x, 1, a.z, [1, 1, 1], "star", 14); msg(`부탁해, <b>${lkWho(e.w)}</b>!`); refreshBattleUi(); await lkWait(800); } else refreshBattleUi();
  } else if (e.e === "use") {
    const m = e.w === 2 ? D.boss : D.teams[e.w][D.cur[e.w]], f = a.form, mv = movesOf({ id: m.i, st: m.s })[e.m], sig = e.m === 3, to = L.act[e.to], type = mv.type === "normal" ? f.type : mv.type;
    msg(`${nm}의 <b>${sig ? "✨ " : ""}${mv.name}!</b>` + (e.k ? `<span class="effect-tag">효과 최고!</span>` : "") + (e.b ? `<span class="effect-tag">한 번에 정답!</span>` : ""));
    if (e.w < 2) D.ch[e.w] = sig ? 0 : Math.min(SIG_CHARGE, D.ch[e.w] + (e.m === 1 ? 1 : 0));
    if (sig) { sfx.legendary(); battle.rings.push({ x: a.x, y: 0.4, z: a.z, life: 0.7, max: 0.7, color: TYPES[f.type].color, maxR: 3.4 }); spawnParticles(a.x, 1, a.z, TYPES[f.type].color, EFFECT_KIND[f.type], 20, 0.9); await lkWait(450); }
    for (const h of e.hits) {
      a.lunge = 1; sfx.attack(mv.type);
      if (mv.type !== "normal") battle.proj = { fx: a.x + a.dir * 0.4, tx: to.x, fz: a.z, tz: to.z, t: 0, dur: 0.36, type };
      await lkWait(380);
      if (sig) battle.camShake = 0.6;
      tag(lkHurt(e.to, h, type));
      await lkWait(260);
    }
    if (sig) {
      const t = { heal: "💚 체력이 늘었어요!", shield: "🛡️ 다음 공격을 막아요!", up: "💪 힘이 세졌어요!", stun: "😵 상대가 어질어질해요!" }[mv.fx];
      if (mv.fx === "heal") { m.hp = e.hp; sfx.heal(); puff([0.5, 1, 0.6]); }
      if (mv.fx === "shield") D.sh[e.w] = 1;
      if (mv.fx === "up") D.up[e.w] = 1;
      if (mv.fx === "stun") D.stun[e.to] = 1;
      tag(t); refreshBattleUi(); await lkWait(600);
    }
    await lkWait(700);
  }
}

/* ---------- 끝나고 ---------- */
function lkResult() {
  if (!LK) return;
  const end = LK.S.end, team = LK.mode === "boss", win = team ? end === 3 : end === LK.role, draw = end === -1;
  const coins = win ? 40 : 25, stones = win ? 3 : 2;
  gain("coins", coins); gain("stones", stones);
  for (const [id] of LK.team) { const c = gameState.caught[id]; if (c) { c.fr = Math.min(100, (c.fr || 0) + 2); refreshMax(c); } }
  saveGame();
  window.PGPlay?.mark((team ? "함께 보스 " : "태블릿 대결 ") + (draw ? "비김" : win ? "이김" : team ? "도전" : "한 판"));
  const t = team ? (win ? "둘이 힘을 합쳐 보스를 이겼어요!" : "아깝다! 보스가 아주 강했어요. 다시 도전해요!") : draw ? "비겼어요! 둘 다 대단해요!" : win ? "이겼어요! 멋진 배틀이었어요!" : `${lkFoe()}${josa(lkFoe(), "이가")} 이겼어요. 끝까지 잘 싸웠어요!`;
  if (win) { sfx.fanfare(); startConfetti(); } else sfx.levelUp();
  const other = LK.mode === "boss" ? "duel" : "boss", go = mode => { LK.mode = mode; LK.again[LK.role] = 1; stopConfetti(); openAdv("🤝 한 번 더!", `<p class="adv-talk">${lkFoe()}${josa(lkFoe(), "을를")} 기다려요…</p>`, [["그만하기", "gray", lkAskQuit]]); lkSend({ t: "again", g: LK.g }); lkAgainCheck(); };
  const btn = [["🔄 한 번 더!", "gold", () => go(LK.mode)]];
  if (!LK.role) btn.push([`${LK_NAME[other]}`, "purple", () => go(other)]);
  btn.push(["그만하기", "gray", lkAskQuit]);
  openAdv(win ? "🏆 승리!" : "🤝 좋은 배틀!", `<p class="adv-talk">${t}</p><p class="adv-big">🍬 +${coins}　💎 +${stones}</p>`, btn);
  say(t);
}
function lkAgainCheck() {
  if (LK.role || !LK.again[0] || !LK.again[1] || LK.phase !== "over") return;
  LK.g++; LK.team = null; LK.first = LK.last = null;
  lkLeaveBattle(); lkPick(); lkSync();
}
function lkAskQuit() {
  const back = LK && LK.phase;
  if (!LK) { closeAdv(); return; }
  const g = LK, again = { title: $id("advTitle").textContent, open: !$id("advModal").classList.contains("hidden") && back !== "play" };
  if (again.open) { lkClose(true); lkLeaveBattle(); closeAdv(); return; }
  openAdv("🚪 그만할까요?", `<p class="adv-talk">지금 나가면 ${lkFoe()}${josa(lkFoe(), "과와")} 하던 배틀이 끝나요.</p>`, [["계속할래요!", "gold", closeAdv], ["나갈래요", "gray", () => { if (LK === g) lkClose(true); lkLeaveBattle(); closeAdv(); }]]);
}
function lkLeaveBattle() {
  if (!battle.link) return;
  if (!$id("quizModal").classList.contains("hidden")) quizLater();
  for (let i = 0; i < 4; i++) $id("moveBtn" + i).classList.remove("hidden", "recommend", "sig-ready");
  $id("fleeBtn").textContent = "🏃 도망가기"; $id("swapBtn").classList.remove("hidden");
  $id("lkUi").classList.add("hidden"); $id("lkAlly").classList.add("hidden"); $id("lkEmos").classList.add("hidden");
  stopConfetti();
  battle.link = null;
  endBattleToField(false, false);
}

/* ---------- 그림 표정 ---------- */
function lkEmoOpen() { sfx.tap(); $id("lkEmos").classList.toggle("hidden"); }
function lkEmo(i) {
  $id("lkEmos").classList.add("hidden");
  if (!LK || Date.now() - LK.emoAt < 1500) return;
  LK.emoAt = Date.now();
  lkSend({ t: "emo", i }); lkBubble(0, i);
}
function lkBubble(side, i) {
  const b = $id(side ? "lkBubR" : "lkBubL"), ally = side && battle.link && battle.link.D.boss;
  sfx.tap();
  b.textContent = LK_EMO[i]; b.classList.toggle("ally", !!ally); b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
}

/* ---------- 그리기 ---------- */
function updateLink(dt) { for (const a of battle.link.act) if (a) { a.lunge = Math.max(0, a.lunge - dt * 3.2); a.shake = Math.max(0, a.shake - dt); a.flash = Math.max(0, a.flash - dt * 1.6); } }
function drawLinkMons(t) {
  battle.link.act.forEach((a, w) => {
    if (!a) return;
    const c = a.dir > 0 ? [0.86, 0.93, 1.0] : [1.0, 0.87, 0.9], r = w === 2 ? 2.5 : 1.45;
    D("cyl", IDENT, a.x, 0, a.z, r, 0.14, r, c, { s: 0.5 }); D("ringThick", IDENT, a.x, 0.07, a.z, r, 0.5, r, lighten(c, 0.5), { s: 0.7 });
    if (!a.vis) return;
    monFlash = a.flash;
    drawMonster(a.form, a.x + a.dir * Math.sin(a.lunge * Math.PI) * 2 + (a.shake > 0 ? Math.sin(t * 55) * 0.2 : 0), 0.05, a.z, a.dir * (battle.link.D.boss && a.dir > 0 ? 1.05 : 1.25), t, w === 2 ? Math.min(1.95, 3.8 / Math.max(a.form.bs[1] * 1.8 + a.form.hs * 1.6, a.form.bs[0] * 2.4)) : battle.link.D.boss ? 1.1 : 1.25);
    monFlash = 0;
  });
}
if (window.PGLink && PGLink.ready) $id("linkBtn").classList.remove("hidden");
$id("lkEmos").innerHTML = LK_EMO.map((e, i) => `<button onclick="lkEmo(${i})">${e}</button>`).join("");
