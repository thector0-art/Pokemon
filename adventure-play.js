"use strict";
/* =========================================================
   몬스터 대모험 확장판 (2) 놀이 진행
   돌보기·진화·가게·내 방 화면, 배틀과 체육관, 들판과 탐험 장소
   ========================================================= */

/* ---------- 장면: 돌보기 / 진화 / 가게 / 내 방 (3D 화면 + 옆 판) ---------- */
const scene = { kind: "", id: 0, jump: 0, snack: 0, hearts: [], tab: "hat", panel: true, evo: null, petT: -1e9, petId: 0 };
const SCENES = ["care", "evo", "shop", "room"];
function openScene(kind) {
  resetInput();
  Object.assign(scene, { kind, hearts: [], jump: 0, snack: 0 });
  gameState.screen = kind;
  $id("fieldHud").classList.add("hidden");
  $id("sceneUi").classList.remove("hidden");
  refreshScene();
}
function closeScene() {
  sfx.tap();
  gameState.screen = "field";
  $id("sceneUi").classList.add("hidden");
  $id("fieldHud").classList.remove("hidden");
  resetFollower();
  updateFieldHud();
  saveGame();
}
function refreshScene() {
  updateWallet();
  const p = $id("scenePanel");
  p.classList.toggle("hidden", scene.kind === "evo" || (scene.kind === "room" && !scene.panel));
  $id("sceneClose").classList.toggle("hidden", scene.kind === "evo");
  $id("roomToggle").classList.toggle("hidden", scene.kind !== "room");
  $id("roomToggle").textContent = scene.panel ? "👀 방 구경하기" : "🛋️ 꾸미기";
  if (scene.kind === "care") { $id("sceneTitle").textContent = "💗 몬스터 돌보기"; careHtml(p, gameState.caught[scene.id]); }
  else if (scene.kind === "evo") $id("sceneTitle").textContent = "✨ 어? 몬스터의 모습이…!";
  else {
    const shop = scene.kind === "shop";
    $id("sceneTitle").textContent = shop ? "🛍️ 반짝 옷가게" : `🏠 ${HEROES[gameState.hero].name}의 방`;
    itemPanel(p, shop ? WEAR_K : ROOM_K, shop ? adv().wear : adv().room);
  }
}
function careHtml(p, c) {
  const f = caughtForm(c), st = c.st || 0, sig = SIG[c.id], have = adv().stones;
  const lv = evoLv(c.id, st), sn = evoStone(c.id, st), ok = canEvolve(c), walking = c.id === gameState.activeId;
  p.innerHTML = `<div class="care-name">${TYPES[f.type].emoji} ${f.name} ${c.sh ? "🌈" : ""}<small>Lv.${c.level}</small></div>
    <div class="care-line">친한 정도 ${heartsHtml(c)}</div>
    <div class="care-line">필살기 <b>${sig[1]} ${sig[0]}</b> <small>${SIG_FX[sig[2]].t}</small></div>
    <div class="care-btns"><button class="btn btn-pink" id="petBtn">🤚 쓰다듬기</button><button class="btn btn-gold" id="snackBtn">🍓 간식 주기</button></div>
    ${st < maxStage(c.id)
      ? `<div class="evo-box ${ok ? "ok" : ""}"><b>🧬 ${st + 1}단계 진화</b><div>레벨 ${c.level}/${lv} ${c.level >= lv ? "✅" : ""}　💎 ${have}/${sn} ${have >= sn ? "✅" : ""}</div><button class="btn btn-purple" id="evoBtn" ${ok ? "" : "disabled"}>${ok ? "✨ 진화하기!" : "조금만 더 모아요"}</button></div>`
      : `<div class="evo-box ok"><b>🌟 가장 멋진 모습이에요!</b></div>`}
    <button class="btn ${walking ? "btn-gray" : "btn-green"}" id="walkBtn" ${walking ? "disabled" : ""}>${walking ? "🚶 지금 함께 걷고 있어요" : "🚶 이 친구와 함께 걷기"}</button>`;
  $id("petBtn").onclick = petMonster;
  $id("snackBtn").onclick = snackMonster;
  $id("walkBtn").onclick = () => { sfx.tap(); gameState.activeId = c.id; scene.jump = 0.6; saveGame(); refreshScene(); };
  if ($id("evoBtn")) $id("evoBtn").onclick = () => startEvolution(c);
}
function itemPanel(p, kinds, use) {
  const a = adv();
  if (!kinds.some(k => k[0] === scene.tab)) scene.tab = kinds[0][0];
  p.innerHTML = `<div class="tabs">${kinds.map(k => `<button data-k="${k[0]}" class="${k[0] === scene.tab ? "on" : ""}">${k[1]}</button>`).join("")}</div><div class="item-grid"></div>`;
  p.querySelectorAll(".tabs button").forEach(b => { b.onclick = () => { sfx.tap(); scene.tab = b.dataset.k; refreshScene(); }; });
  const g = p.querySelector(".item-grid");
  ITEMS.filter(i => i.k === scene.tab).forEach(it => {
    const el = document.createElement("button"), own = a.own[it.id], on = use[it.k] === it.id;
    el.className = "item" + (on ? " on" : "") + (own ? " own" : "");
    el.innerHTML = `<i>${it.e}</i><b>${it.n}</b><span>${on ? "✅ 쓰는 중" : own ? "바꾸기" : "🍬 " + it.p}</span>`;
    el.onclick = () => useItem(it, use);
    g.appendChild(el);
  });
}
function useItem(it, use) {
  const a = adv();
  if (!a.own[it.id]) {
    if (a.coins < it.p) { sfx.catchFail(); showToast(`🍬 별사탕이 ${it.p - a.coins}개 더 있어야 해요!`); say("별사탕이 조금 더 필요해요."); return; }
    gain("coins", -it.p);
    a.own[it.id] = 1;
    use[it.k] = it.id;
    sfx.catchSuccess();
  } else {
    sfx.tap();
    // 옷과 가구는 다시 누르면 벗거나 치운다 (벽지·바닥은 늘 하나가 있어야 한다)
    if (use[it.k] === it.id && it.k !== "wall" && it.k !== "floor") delete use[it.k]; else use[it.k] = it.id;
  }
  scene.jump = 0.6;
  saveGame();
  refreshScene();
}
function toggleRoomPanel() { sfx.tap(); scene.panel = !scene.panel; refreshScene(); }
function openCare(id) {
  scene.id = id;
  openScene("care");
  const n = caughtForm(gameState.caught[id]).name;
  say(`${n}${josa(n, "을를")} 돌봐 줘요!`);
}
function addHearts(n) {
  for (let i = 0; i < n; i++) scene.hearts.push({ x: (Math.random() - 0.5) * 1.8, y: 1.2 + Math.random(), t: 0, d: 1 + Math.random() * 0.6 });
}
function petMonster() {
  const c = gameState.caught[scene.id];
  scene.jump = 0.6;
  addHearts(5);
  playTone(700, 0.12, "sine", 0.12, 980); playTone(980, 0.16, "sine", 0.1, 1240, 0.12);
  // 쓰다듬기는 20초에 한 번만 친한 정도가 오른다 (계속 눌러도 하트는 나온다)
  if (performance.now() - scene.petT > 20000 || scene.petId !== c.id) { scene.petT = performance.now(); scene.petId = c.id; befriend(c, 4); }
}
function snackMonster() {
  const c = gameState.caught[scene.id];
  if (adv().berries <= 0) { sfx.catchFail(); showToast("🍓 산딸기가 없어요. 들판에서 주워 와요!"); say("산딸기가 없어요. 들판에서 주워 와요!"); return; }
  gain("berries", -1);
  scene.jump = 0.6; scene.snack = 1;
  addHearts(8);
  sfx.heal();
  questEvent("pet");
  c.hp = c.maxHp;
  befriend(c, 12);
}
function befriend(c, n) {
  const before = heartsOf(c);
  c.fr = Math.min(100, (c.fr || 0) + n);
  refreshMax(c);
  if (heartsOf(c) > before) { sfx.levelUp(); showToast(heartsOf(c) === 5 ? "💞 최고의 단짝! 배틀에서 한 번 버텨 줘요!" : "💗 더 친해졌어요! 힘이 세졌어요!"); }
  saveGame();
  refreshScene();
}
function startEvolution(c) {
  if (!canEvolve(c)) return;
  gain("stones", -evoStone(c.id, c.st || 0));
  scene.evo = { id: c.id, from: c.st || 0, sh: c.sh, t: 0, done: false };
  c.st = (c.st || 0) + 1;
  refreshMax(c, true);
  questEvent("evo");
  openScene("evo");
  saveGame();
  sfx.legendary();
}
function updateScene(dt) {
  if (scene.jump > 0) scene.jump = Math.max(0, scene.jump - dt);
  if (scene.snack > 0) scene.snack = Math.max(0, scene.snack - dt * 1.4);
  for (let i = scene.hearts.length - 1; i >= 0; i--) { const h = scene.hearts[i]; h.t += dt; if (h.t > h.d) scene.hearts.splice(i, 1); }
  if (scene.kind !== "evo") return;
  const e = scene.evo;
  e.t += dt;
  if (!e.done && e.t > 3) {
    e.done = true;
    const n = formOf(e.id, e.from + 1, e.sh).name;
    sfx.fanfare();
    $id("sceneTitle").textContent = `🎉 ${n}${josaRo(n)} 진화했어요!`;
    say(`축하해요! ${n}${josaRo(n)} 진화했어요!`);
    addHearts(14);
  }
  if (e.t > 6.2) { scene.id = e.id; openScene("care"); }
}
// "으로/로": 받침이 없거나 ㄹ이면 "로"
function josaRo(w) { const b = (w.charCodeAt(w.length - 1) - 0xAC00) % 28; return b === 0 || b === 8 ? "로" : "으로"; }

/* =========================================================
   배틀: 필살기·교대·체육관
   ========================================================= */
function resetBattle(extra) {
  Object.assign(battle, {
    phase: "idle", fieldMonster: null, consecutiveFails: 0, playerLunge: 0, enemyLunge: 0, playerShake: 0, enemyShake: 0, enemyVisible: true, orbAnim: null,
    particles: [], rings: [], proj: null, camShake: 0, hitFlashE: 0, hitFlashP: 0, charge: 0, atkUp: false, shield: false, stun: false, endured: false, quiz: false, quizPassed: false, gym: null, link: null, token: (battle.token || 0) + 1
  }, extra);
}
// 배틀이 끝난 뒤에 예약된 동작이 다음 배틀에 끼어들지 않게 한다
function later(fn, ms) {
  const k = battle.token;
  setTimeout(() => { if (battle.token === k && gameState.screen === "battle") fn(); }, ms);
}
function setEnemy(id, st, sh, lv, hp) {
  Object.assign(battle, { enemyId: id, enemyForm: formOf(id, st, sh), enemySt: st, enemySh: sh, enemyLv: lv, enemyHp: hp, enemyMaxHp: hp, enemyVisible: true, stun: false });
}
const enemyName = () => battle.enemyForm.name;
function showBattle() {
  gameState.screen = "battle";
  $id("fieldHud").classList.add("hidden");
  $id("battleUi").classList.remove("hidden");
}
function sendOut(c, word) {
  gameState.activeId = c.id;
  Object.assign(battle, { charge: 0, atkUp: false, shield: false });
  $id("battleMsg").innerHTML = `${word}, <b>${caughtForm(c).name}</b>!`;
  spawnParticles(-2.6, 1, 0.2, [1, 0.9, 0.4], "star", 14);
  refreshBattleUi();
}
function startBattle(fm) {
  resetInput();
  if (activeMon().hp <= 0) healAllTeam();
  const mon = MONSTER_MAP[fm.speciesId], st = fm.st || 0, lvl = activeMon().level, f = formOf(fm.speciesId, st, fm.sh);
  resetBattle({ fieldMonster: fm });
  setEnemy(fm.speciesId, st, !!fm.sh, Math.max(1, lvl - rint(0, 2)), Math.round(((mon.legendary ? 56 : 30) + Math.floor(lvl * 3.5)) * (1 + st * 0.15)));
  gameState.battleCount = (gameState.battleCount || 0) + 1;
  battle.quiz = !!mon.legendary || gameState.battleCount % 3 === 0;
  showBattle();
  const nm = `<b>${f.name}</b>${josa(f.name, "이가")}`;
  $id("battleMsg").innerHTML = (mon.hidden ? `🔍 숨어 있던 히든 몬스터 ${nm} 나타났다!` : mon.legendary ? `✨ 전설 몬스터 ${nm} 나타났다!` : fm.sh ? `🌈 색다른 ${nm} 나타났다! 아주 귀해요!` : `야생 ${nm} 나타났다!`) +
    (battle.quiz ? (mon.legendary ? "<br>🌟 전설 퀴즈 배틀! 어려운 문제 2개를 맞히면 잡을 수 있어요!" : "<br>📚 퀴즈 배틀! 맞히면 진화석을 많이 받아요!") : "");
  refreshBattleUi();
}
function askGym(type) {
  const champ = type === "champ", g = champ ? CHAMP : GYMS[type], won = champ ? adv().champ : adv().badges[type];
  if (champ && badgeCount() < 6) {
    openAdv("👑 챔피언 은하", `<p class="adv-talk">“배지 여섯 개를 모두 모으면 겨뤄 줄게!”</p><p class="adv-p">지금 배지 ${badgeCount()}개예요.</p>`, [["알겠어요!", "green", closeAdv]]);
    say("배지 여섯 개를 모두 모으면 겨뤄 줄게!");
    return;
  }
  const good = champ ? "" : Object.keys(GYMS).filter(t => getMultiplier(t, type) > 1.2).map(t => `${TYPES[t].emoji} ${TYPES[t].name}`).join(", ");
  const line = won ? "또 왔구나! 다시 겨뤄 볼까?" : `몬스터 ${g.team.length}마리를 이기면 ${champ ? "네가 새 챔피언이야!" : g.badge + "를 줄게!"}`;
  openAdv(champ ? "👑 챔피언 은하" : `${TYPES[type].emoji} ${TYPES[type].name} 체육관 · 관장 ${g.leader}`, `<p class="adv-talk">“${line}”</p>${good ? `<p class="adv-p">💡 ${good} 속성이 유리해요. 배틀 중에 🔁로 바꿀 수 있어요.</p>` : ""}`,
    [["⚔️ 도전하기", "pink", () => { closeAdv(); startGym(type); }], ["나중에", "gray", closeAdv]]);
  say(line);
}
function startGym(type) {
  const champ = type === "champ", g = champ ? CHAMP : GYMS[type];
  healAllTeam();
  const n = badgeCount(), top = Math.max(...Object.values(gameState.caught).map(c => c.level));
  // 상대 레벨은 배지 수에 맞추되, 아이의 가장 센 몬스터보다 너무 높지 않게 한다
  const lv = Math.max(2, Math.min(champ ? 30 : 5 + n * 3, top + (champ ? 2 : 1)));
  resetBattle({ gym: { type, champ, idx: 0, lv, st: champ || n >= 4 ? 2 : n >= 1 ? 1 : 0, leader: g.leader, team: g.team, look: g.look, faint: 0 } });
  nextGymMon();
  showBattle();
  $id("battleMsg").innerHTML = `${g.leader}: “가라, <b>${enemyName()}</b>!”`;
  refreshBattleUi();
}
function nextGymMon() {
  const g = battle.gym, id = g.team[g.idx], last = g.idx === g.team.length - 1;
  setEnemy(id, Math.min(maxStage(id), last ? g.st : Math.max(0, g.st - 1)), false, g.lv + (last ? 1 : 0), Math.round((28 + g.lv * 4.2) * (last ? 1.2 : 1)));
}
function refreshBattleUi() {
  if (battle.link) { lkUi(); return; }
  const c = activeMon(), f = caughtForm(c), e = battle.enemyForm, g = battle.gym;
  $id("bPlayerName").textContent = `${TYPES[f.type].emoji} ${f.name}`;
  $id("bPlayerLv").textContent = `Lv.${c.level}`;
  $id("bPlayerHpBar").style.width = `${Math.max(0, (c.hp / c.maxHp) * 100)}%`;
  $id("bPlayerHpText").textContent = `체력 ${c.hp} / ${c.maxHp}` + (battle.atkUp ? " · 💪 힘 업!" : "") + (battle.shield ? " · 🛡️" : "");
  $id("bEnemyName").textContent = `${TYPES[e.type].emoji} ${e.name}`;
  $id("bEnemyType").textContent = `Lv.${battle.enemyLv}`;
  $id("bEnemyHpBar").style.width = `${Math.max(0, (battle.enemyHp / battle.enemyMaxHp) * 100)}%`;
  $id("bEnemyHpText").textContent = (g ? `${g.team.map((_, i) => (i < g.idx || (i === g.idx && battle.enemyHp <= 0) ? "⚪" : "🔴")).join("")} · ` : `${TYPES[e.type].name}속성 · `) + `체력 ${battle.enemyHp} / ${battle.enemyMaxHp}`;
  const busy = battle.phase !== "idle", zero = battle.enemyHp <= 0;
  movesOf(c).forEach((mv, i) => {
    const b = $id("moveBtn" + i);
    if (mv.sig) {
      const lock = c.level < SIG_LV, ready = battle.charge >= SIG_CHARGE;
      b.innerHTML = lock ? `<span>🔒 필살기</span><small>레벨 ${SIG_LV}에 배워요</small>` : `<span>${mv.emoji} ${mv.name}</span><small>${ready ? SIG_FX[mv.fx].t : "힘 모으기 " + "⚡".repeat(battle.charge) + "▫️".repeat(SIG_CHARGE - battle.charge)}</small>`;
      b.disabled = busy || zero || lock || !ready;
      b.classList.toggle("sig-ready", !b.disabled);
    } else {
      const best = getMultiplier(mv.type, e.type) > 1.2;
      b.innerHTML = `<span>${best ? "⭐ " : ""}${mv.emoji} ${mv.name}</span>`;
      b.classList.toggle("recommend", best);
      b.disabled = busy || zero;
    }
  });
  const orb = $id("throwOrbBtn"), win = $id("finishWinBtn");
  orb.classList.toggle("hidden", !!g);
  orb.disabled = win.disabled = busy;
  win.classList.toggle("hidden", !zero || !!g);
  const half = battle.enemyHp <= battle.enemyMaxHp * 0.5, quiz = battle.quiz && !battle.quizPassed;
  orb.classList.toggle("pulse-orb", half || quiz);
  orb.textContent = quiz ? (e.legendary ? "🌟 전설 퀴즈 풀고 잡기!" : "📚 퀴즈 풀고 잡기!") : zero ? "⭐ 별구슬 (100%!)" : half ? "⭐ 별구슬 (90%↑)" : "⭐ 별구슬 던지기";
  $id("swapBtn").classList.toggle("hidden", Object.keys(gameState.caught).length < 2);
  $id("swapBtn").disabled = $id("fleeBtn").disabled = busy;
}
function useBattleMove(idx) {
  if (battle.link) { lkMove(idx); return; }
  if (battle.phase !== "idle" || battle.enemyHp <= 0) return;
  const c = activeMon(), f = caughtForm(c), mv = movesOf(c)[idx];
  if (mv.sig && (c.level < SIG_LV || battle.charge < SIG_CHARGE)) return;
  battle.phase = "animating";
  battle.charge = mv.sig ? 0 : Math.min(SIG_CHARGE, battle.charge + 1);
  refreshBattleUi();
  const mult = getMultiplier(mv.type, battle.enemyForm.type);
  const dmg = Math.max(6, Math.round((mv.power * 0.55 + statsOf(c).atk * 0.5) * mult * (battle.atkUp ? 1.35 : 1)));
  const hits = mv.fx === "dbl" ? 2 : 1, fxType = mv.type === "normal" ? f.type : mv.type, wind = mv.sig ? 450 : 0;
  $id("battleMsg").innerHTML = `${f.name}의 <b>${mv.sig ? "✨ " : ""}${mv.name}!</b>` + (mult > 1.2 ? `<span class="effect-tag">효과 최고!</span>` : "");
  if (mv.sig) {
    sfx.legendary();
    battle.rings.push({ x: -2.6, y: 0.4, z: 0.2, life: 0.7, max: 0.7, color: TYPES[f.type].color, maxR: 3.4 });
    spawnParticles(-2.6, 1, 0.2, TYPES[f.type].color, EFFECT_KIND[f.type], 20, 0.9);
  }
  for (let h = 0; h < hits; h++) {
    later(() => {
      sfx.attack(mv.type);
      battle.playerLunge = 1;
      if (mv.type !== "normal") battle.proj = { fx: -2.2, tx: 2.6, fz: 0.2, tz: -0.2, t: 0, dur: 0.36, type: fxType };
    }, wind + h * 520);
    later(() => {
      sfx.hit();
      battle.enemyShake = 0.5; battle.hitFlashE = 0.45;
      spawnTypeHit(2.6, 1, -0.2, fxType);
      if (mv.sig) battle.camShake = 0.6;
      battle.enemyHp = Math.max(0, battle.enemyHp - dmg);
      refreshBattleUi();
      if (h === hits - 1) afterPlayerHit(mv, c);
    }, wind + 380 + h * 520);
  }
}
function afterPlayerHit(mv, c) {
  if (mv.fx === "heal") { c.hp = Math.min(c.maxHp, c.hp + Math.round(c.maxHp * 0.4)); sfx.heal(); spawnParticles(-2.6, 1, 0.2, [0.5, 1, 0.6], "star", 14); }
  if (mv.fx === "shield") battle.shield = true;
  if (mv.fx === "up") battle.atkUp = true;
  if (mv.fx === "stun") battle.stun = true;
  refreshBattleUi();
  if (battle.enemyHp > 0) { later(enemyTurn, 650); return; }
  if (battle.gym) { gymEnemyDown(); return; }
  $id("battleMsg").innerHTML = `💫 ${enemyName()}${josa(enemyName(), "이가")} 어지러워해요! <b>별구슬은 100% 성공!</b>`;
  battle.phase = "idle";
  refreshBattleUi();
}
function gymEnemyDown() {
  const g = battle.gym;
  $id("battleMsg").innerHTML = `💫 ${enemyName()}${josa(enemyName(), "을를")} 이겼다!`;
  spawnParticles(2.6, 1, -0.2, [1, 0.9, 0.4], "star", 20);
  later(() => { battle.enemyVisible = false; }, 500);
  if (g.idx === g.team.length - 1) { battle.phase = "ended"; later(() => winGym(g), 1300); return; }
  later(() => {
    g.idx++;
    nextGymMon();
    battle.phase = "idle";
    $id("battleMsg").innerHTML = `${g.leader}: “다음은 <b>${enemyName()}</b>!”`;
    spawnParticles(2.6, 1, -0.2, [1, 1, 1], "star", 14);
    refreshBattleUi();
  }, 1200);
}
function winGym(g) {
  const a = adv(), first = g.champ ? !a.champ : !a.badges[g.type], before = badgeCount();
  levelUpActiveMonster();
  if (first) levelUpActiveMonster();
  const coins = g.champ ? (first ? 300 : 80) : first ? 100 : 30, stones = g.champ ? (first ? 20 : 4) : first ? 6 : 2;
  gain("coins", coins); gain("stones", stones);
  if (g.champ) a.champ++; else a.badges[g.type] = 1;
  const opened = Object.values(ZONES).find(z => before < z.need && badgeCount() >= z.need);
  healAllTeam();
  endBattleToField(false, true);
  saveGame();
  sfx.fanfare();
  startConfetti();
  window.PGPlay?.mark(g.champ ? '챔피언 대결 이김' : '체육관 이김');
  const what = g.champ ? (first ? "새 챔피언이 되었어요!" : "챔피언 자리를 지켰어요!") : first ? `${GYMS[g.type].badge}를 받았어요!` : "또 이겼어요!";
  openAdv(`${g.champ ? "👑" : "🏅"} ${what}`, `<p class="adv-talk">“${first ? "정말 대단해! 내가 졌어!" : "역시 강하구나!"}”</p><p class="adv-big">🍬 +${coins}　💎 +${stones}</p>${opened ? `<p class="adv-p">🗺️ 새 탐험 장소 <b>${opened.name}</b>${josa(opened.name, "이가")} 열렸어요! 지도에서 🌀를 찾아가요.</p>` : ""}`, [["야호!", "gold", () => { closeAdv(); stopConfetti(); }]]);
  say(what + (opened ? " 새 탐험 장소가 열렸어요!" : ""));
}
function enemyTurn() {
  const c = activeMon(), f = caughtForm(c), e = battle.enemyForm, g = battle.gym;
  if (battle.stun) {
    battle.stun = false;
    $id("battleMsg").innerHTML = `😵 ${e.name}${josa(e.name, "은는")} 어질어질해서 쉬어요!`;
    later(() => { battle.phase = "idle"; refreshBattleUi(); }, 700);
    return;
  }
  // 야생은 아주 쉽게, 체육관은 조금 세게. 어린 동생은 덜 아프게
  const kid = { siwoo: 1.05, rinwoo: 0.6 }[gameState.hero] || 0.8;
  const raw = g ? (5 + battle.enemyLv * 0.85) * kid * (0.85 + Math.random() * 0.3) * Math.min(1.3, getMultiplier(e.type, f.type)) : Math.min(9, 3 + Math.floor(c.level * 0.4) + (e.legendary ? 3 : 0));
  const dmg = Math.max(2, Math.round(raw));
  sfx.attack(e.type);
  battle.enemyLunge = 1;
  battle.proj = { fx: 2.2, tx: -2.6, fz: -0.2, tz: 0.2, t: 0, dur: 0.36, type: e.type };
  $id("battleMsg").innerHTML = `${e.name}의 ${MOVES_BY_TYPE[e.type][g ? 2 : 1].name}!`;
  later(() => {
    if (battle.shield) {
      battle.shield = false;
      playTone(900, 0.25, "triangle", 0.14, 1300);
      battle.rings.push({ x: -2.6, y: 1, z: 0.2, life: 0.5, max: 0.5, color: [0.6, 0.9, 1], maxR: 2 });
      $id("battleMsg").innerHTML = "🛡️ 방패로 막았다!";
    } else {
      sfx.hit();
      battle.playerShake = 0.45; battle.hitFlashP = 0.45;
      spawnTypeHit(-2.6, 1, 0.2, e.type);
      c.hp = Math.max(0, c.hp - dmg);
      if (c.hp <= 0 && heartsOf(c) >= 5 && !battle.endured) { c.hp = 1; battle.endured = true; $id("battleMsg").innerHTML = `💞 ${f.name}${josa(f.name, "이가")} 단짝을 위해 버텼다!`; }
    }
    if (c.hp > 0) battle.phase = "idle";
    refreshBattleUi();
    if (c.hp <= 0) onFaint(f);
  }, 380);
}
function onFaint(f) {
  const g = battle.gym, e = battle.enemyForm;
  const fit = c => c.level * getMultiplier(MONSTER_MAP[c.id].type, e.type);
  // 체육관에서는 다른 친구가 이어서 싸운다 (한 도전에 세 마리까지)
  const next = g && ++g.faint < 3 ? Object.values(gameState.caught).filter(k => k.hp > 0).sort((a, b) => fit(b) - fit(a))[0] : null;
  if (next) {
    $id("battleMsg").innerHTML = `💤 ${f.name}${josa(f.name, "이가")} 지쳤어요!`;
    later(() => { battle.phase = "idle"; sendOut(next, "부탁해"); }, 1100);
    return;
  }
  battle.phase = "ended";
  $id("battleMsg").innerHTML = `💤 ${f.name}${josa(f.name, "이가")} 지쳤어요! <b>쉬었다 다시 하자!</b>`;
  later(() => {
    healAllTeam();
    endBattleToField(false, true);
    if (inZone()) leaveZone();
    gameState.player.x = 0; gameState.player.z = 5.6;
    resetFollower();
    updateFieldHud();
    saveGame();
    showToast(g ? "💖 푹 쉬었어요! 레벨을 올리거나 유리한 속성으로 다시 도전해요!" : "💖 마을에서 푹 쉬어서 전부 회복됐어요!");
  }, 1400);
}
function throwStarOrb() {
  if (battle.phase !== "idle" || battle.gym) return;
  const e = battle.enemyForm;
  if (battle.quiz && !battle.quizPassed) {
    sfx.tap();
    QUIZ.openCatchQuiz(!!e.legendary, (passed, miss) => {
      if (gameState.screen !== "battle") return;
      if (!passed) { $id("battleMsg").innerHTML = "📚 준비되면 다시 별구슬을 눌러 퀴즈를 풀어요!"; return; }
      battle.quizPassed = true;
      const stones = (e.legendary ? 8 : 3) + (miss ? 0 : 1), coins = e.legendary ? 60 : 20;
      gain("stones", stones); gain("coins", coins); saveGame();
      $id("battleMsg").innerHTML = `🎉 정답! 💎 진화석 +${stones}, 🍬 별사탕 +${coins}${miss ? "" : "<br>한 번에 맞혀서 진화석 1개 더!"}`;
      refreshBattleUi();
      later(() => { if (battle.phase === "idle") throwStarOrb(); }, 1500);
    });
    return;
  }
  battle.phase = "catching";
  refreshBattleUi();
  sfx.throwOrb();
  $id("battleMsg").innerHTML = "⭐ 노란 별구슬을 던졌다!";
  // 체력 0, 직전 실패, 퀴즈 정답이면 100%. 체력이 절반 이하면 90% 이상
  let chance = 0.65;
  if (battle.enemyHp <= 0 || battle.consecutiveFails >= 1 || battle.quizPassed) chance = 1;
  else if (battle.enemyHp <= battle.enemyMaxHp * 0.5) chance = 0.9 + 0.1 * (1 - battle.enemyHp / (battle.enemyMaxHp * 0.5));
  battle.orbAnim = { t: 0, stage: "fly", willCatch: Math.random() < chance, wobblesDone: 0 };
}
function levelUpActiveMonster() {
  const c = activeMon();
  c.level++;
  c.fr = Math.min(100, (c.fr || 0) + 2);
  refreshMax(c, true);
  sfx.levelUp();
  const n = caughtForm(c).name, s = SIG[c.id][0];
  if (c.level === SIG_LV) setTimeout(() => showToast(`✨ 필살기 [${s}]${josa(s, "을를")} 배웠어요!`), 1800);
  else if (canEvolve(c)) setTimeout(() => showToast(`🧬 ${n}${josa(n, "이가")} 진화할 수 있어요! 🐾를 눌러 봐요!`), 1800);
}
function wonBattle(coins) {
  adv().wins++;
  gain("coins", coins);
  questEvent("win");
}
function onCatchSuccess() {
  battle.phase = "ended";
  refreshBattleUi();
  sfx.catchSuccess();
  spawnParticles(2.6, 1.2, -0.2, [1, 0.92, 0.2], "star", 26, 1.2);
  spawnParticles(2.6, 1.2, -0.2, [1, 0.6, 0.85], "orb", 14);
  battle.rings.push({ x: 2.6, y: 0.3, z: -0.2, life: 0.7, max: 0.7, color: [1, 0.9, 0.3], maxR: 3.2 }, { x: 2.6, y: 1.2, z: -0.2, life: 0.5, max: 0.5, color: [1, 1, 1], maxR: 2.2 });
  const id = battle.enemyId, nm = enemyName(), old = gameState.caught[id];
  if (old) {
    if (battle.enemySh) old.sh = true;
    gain("stones", 1);
    $id("battleMsg").innerHTML = `🎉 <b>${nm}</b>${josa(nm, "을를")} 또 잡았다! 💎 진화석 +1`;
  } else {
    const c = gameState.caught[id] = { id, level: battle.enemyLv, hp: 1, maxHp: 1, st: battle.enemySt, fr: 0, sh: battle.enemySh };
    refreshMax(c, true);
    $id("battleMsg").innerHTML = `🎉 <b>${nm}</b>${josa(nm, "을를")} 잡았다! 도감에 등록했어요!`;
  }
  wonBattle(12);
  questEvent("catch", MONSTER_MAP[id].type);
  levelUpActiveMonster();
  saveGame();
  later(() => { endBattleToField(true, false); checkAndSpawnLegendaries(false); checkEnding(); }, 1500);
}
function finishZeroHpWin() {
  if (battle.phase !== "idle" || battle.enemyHp > 0 || battle.gym) return;
  battle.phase = "ended";
  refreshBattleUi();
  wonBattle(8);
  levelUpActiveMonster();
  saveGame();
  $id("battleMsg").innerHTML = "🏆 이겼다! 내 몬스터 레벨 업! 🍬 +8";
  later(() => endBattleToField(true, false), 1100);
}
function fleeBattle() {
  if (battle.link) { sfx.tap(); lkAskQuit(); return; }
  if (battle.phase !== "idle") return;
  sfx.tap();
  battle.phase = "ended";
  if (battle.gym) healAllTeam();
  endBattleToField(false, false);
}
function endBattleToField(removeMonster, isFaintReset) {
  resetInput();
  battle.token++;
  fieldEncounterCooldown = 2.6;
  const fm = battle.fieldMonster;
  if (fm && removeMonster) {
    const i = fieldMonsters.indexOf(fm);
    if (i !== -1) fieldMonsters.splice(i, 1);
    if (!MONSTER_MAP[fm.speciesId].legendary) respawnQueue.push({ speciesId: fm.speciesId, timer: 2.5 });
  } else if (fm && !isFaintReset) fm.cooldown = 6.5;
  battle.orbAnim = null;
  battle.gym = null;
  gameState.screen = "field";
  $id("battleUi").classList.add("hidden");
  $id("fieldHud").classList.remove("hidden");
  updateFieldHud();
}

/* =========================================================
   들판: 함께 걷는 몬스터, 줍기, 말 걸기, 탐험 장소
   ========================================================= */
const follower = { x: 0, z: 0, rot: 0, move: 0 };
const pickups = [], trail = [];
let spots = [], spotNow = null, trailT = 0, trailN = 0, wasNight = false;
function resetFollower() { follower.x = gameState.player.x - 1.6; follower.z = gameState.player.z + 0.6; trail.length = 0; }
function randomFieldPos() {
  for (let i = 0; i < 20; i++) {
    const p = inZone() ? polar(4 + Math.random() * (zoneR() - 8), Math.random() * 6.28) : polar(16 + Math.random() * 48, Math.random() * 6.28);
    if (!worldProps.some(w => w.solid && Math.hypot(w.x - p.x, w.z - p.z) < w.r + 1)) return p;
  }
  return polar(20, Math.random() * 6.28);
}
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-"); };
function initPickups() {
  pickups.length = 0;
  wasNight = false;
  const z = inZone();
  for (let i = 0; i < (z ? 6 : 14); i++) pickups.push(Object.assign({ k: "candy" }, randomFieldPos()));
  for (let i = 0; i < (z ? 3 : 10); i++) pickups.push(Object.assign({ k: "berry" }, randomFieldPos()));
  if (z) for (let i = 0; i < 3; i++) {
    const key = z.id + i;
    if (adv().chest[key] !== today()) pickups.push(Object.assign({ k: "chest", key }, polar(z.R - 6, 2.6 + i * 1.6)));
  }
}
function takePickup(p) {
  if (p.k === "candy") { gain("coins", 3); playTone(880, 0.1, "triangle", 0.12, 1320); }
  else if (p.k === "berry") { gain("berries", 1); questEvent("berry"); playTone(660, 0.12, "sine", 0.13, 990); }
  else if (p.k === "star") { gain("stones", 1); sfx.levelUp(); showToast("🌠 별똥별 조각! 진화석 1개를 얻었어요!"); }
  else {
    adv().chest[p.key] = today();
    gain("coins", 40); gain("stones", 3); gain("berries", 2);
    sfx.fanfare();
    showToast("🎁 보물 상자! 🍬 +40 💎 +3 🍓 +2 (내일 또 채워져요)");
  }
  saveGame();
}
function buildSpots() {
  if (inZone()) {
    const s = [{ k: "exit", x: 0, z: zoneR() - 3, r: 2.4, label: "🚪 밖으로 나가기" }];
    if (gameState.zone === "sky") s.push({ k: "champ", x: 0, z: -13.4, r: 3.2, label: "👑 챔피언에게 말 걸기" });
    return s;
  }
  const s = NPCS.map(n => ({ k: "npc", npc: n, x: n.x, z: n.z, r: 2, label: `💬 ${n.name}` }));
  s.push({ k: "room", x: -7.6, z: -0.6, r: 2.7, label: "🏠 내 방 들어가기" }, { k: "shop", x: 7.6, z: -0.6, r: 2.7, label: "🛍️ 옷가게 들어가기" }, { k: "heal", x: 0, z: -1.6, r: 2.4, label: "💖 치료하기" });
  for (const t in GYMS) { const p = gymPos(t); s.push({ k: "gym", type: t, x: p.x, z: p.z + 3.8, r: 3.2, label: `${TYPES[t].emoji} 체육관 도전` }); }
  for (const z in ZONES) { const p = polar(...ZONES[z].out); s.push({ k: "zone", zone: z, x: p.x, z: p.z + 1.6, r: 3.2, label: `🌀 ${ZONES[z].say}` }); }
  return s;
}
function doSpot() {
  const s = spotNow;
  if (!s || gameState.screen !== "field" || hasOpenModal()) return;
  sfx.tap();
  if (s.k === "npc") talkTo(s.npc);
  else if (s.k === "room") { scene.panel = false; openScene("room"); }
  else if (s.k === "shop") { openScene("shop"); say("마음에 드는 옷을 골라 봐요!"); }
  else if (s.k === "heal") healAtVillage();
  else if (s.k === "gym") askGym(s.type);
  else if (s.k === "champ") askGym("champ");
  else if (s.k === "exit") leaveZone();
  else {
    const z = ZONES[s.zone];
    if (badgeCount() >= z.need) { enterZone(s.zone); return; }
    const t = `배지 ${z.need}개를 모으면 들어갈 수 있어요.`;
    openAdv(`🔒 ${z.name}`, `<p class="adv-talk">${t}</p><p class="adv-p">지금 배지 ${badgeCount()}개! 체육관에 도전해 봐요.</p>`, [["알겠어요!", "green", closeAdv]]);
    say(t);
  }
}
function moveZone(zone, x, z) {
  gameState.zone = zone;
  gameState.player.x = x; gameState.player.z = z;
  buildWorldProps(); initFieldMonsters(); initPickups(); resetFollower();
  spots = []; fieldEncounterCooldown = 2.5;
  updateFieldHud();
}
function enterZone(id) {
  const z = ZONES[id], t = "에 도착했어요! 보물 상자와 새 몬스터를 찾아봐요!";
  sfx.legendary();
  moveZone(id, 0, z.R - 8);
  showToast(z.name + t);
  say(z.say + t);
}
function leaveZone() {
  const p = polar(...ZONES[gameState.zone].out);
  moveZone("world", p.x, p.z + 5);
}
// 낮과 밤: 9분에 한 바퀴 (낮 5분 → 노을 → 밤 2분 반 → 새벽)
function dayPhase() {
  const t = gameState.playTime % 540;
  const night = clamp01((t - 315) / 30) * (1 - clamp01((t - 495) / 45));
  const dusk = Math.max(0, 1 - Math.abs(t - 318) / 34) + Math.max(0, 1 - Math.abs(t - 515) / 26) * 0.8;
  return { night, dusk: Math.min(1, dusk) };
}
function updateAdvField(dt, moving) {
  const p = gameState.player;
  // 함께 걷는 몬스터
  const dx = p.x - follower.x, dz = p.z - follower.z, d = Math.hypot(dx, dz);
  if (d > 14) resetFollower();
  else if (d > 1.9) {
    const v = Math.min(d - 1.9, 15 * dt);
    follower.x += (dx / d) * v; follower.z += (dz / d) * v;
    follower.rot = Math.atan2(dx, dz);
    follower.move = 0.25;
  }
  follower.move = Math.max(0, follower.move - dt);
  // 줍기
  for (let i = pickups.length - 1; i >= 0; i--) {
    const k = pickups[i];
    if (k.wait > 0) { k.wait -= dt; if (k.wait <= 0) Object.assign(k, randomFieldPos()); continue; }
    if (Math.hypot(k.x - p.x, k.z - p.z) > (k.k === "chest" ? 1.8 : 1.4)) continue;
    takePickup(k);
    if (k.k === "candy" || k.k === "berry") k.wait = 25; else pickups.splice(i, 1);
  }
  // 잃어버린 물건
  if (!inZone()) for (const id in adv().q) {
    const q = adv().q[id];
    if (q.k !== "lost" || q.p || Math.hypot(q.x - p.x, q.z - p.z) > 1.8) continue;
    const l = LOST[q.v];
    sfx.catchSuccess(); questEvent("lost", id); saveGame();
    showToast(`${l[0]} ${l[1]}${josa(l[1], "을를")} 찾았어요!`);
  }
  // 밤이 되면 별똥별 조각이 떨어진다
  const night = !inZone() && dayPhase().night > 0.6;
  if (night && !wasNight) { for (let i = 0; i < 5; i++) pickups.push(Object.assign({ k: "star" }, randomFieldPos())); showToast("🌙 밤이 되었어요! 떨어진 별똥별 조각을 찾아봐요!"); }
  if (!night && wasNight) for (let i = pickups.length - 1; i >= 0; i--) if (pickups[i].k === "star") pickups.splice(i, 1);
  wasNight = night;
  // 가까운 곳 버튼
  if (!spots.length) spots = buildSpots();
  let best = null, bd = 99;
  for (const s of spots) { const q = Math.hypot(s.x - p.x, s.z - p.z); if (q < s.r && q < bd) { best = s; bd = q; } }
  if (best !== spotNow) {
    spotNow = best;
    $id("spotBtn").classList.toggle("hidden", !best);
    if (best) $id("spotBtn").textContent = best.label;
  }
  // 발자국
  trailT -= dt;
  if (moving && adv().wear.trail && trailT <= 0) { trailT = 0.11; trail.push({ x: p.x + (Math.random() - 0.5) * 0.5, z: p.z + (Math.random() - 0.5) * 0.5, t: 0, i: trailN++ }); }
  for (let i = trail.length - 1; i >= 0; i--) { trail[i].t += dt; if (trail[i].t > 1.3) trail.splice(i, 1); }
}
window.addEventListener("keydown", e => {
  if (e.repeat || !["Space", "KeyE", "Enter"].includes(e.code)) return;
  if (gameState.screen === "field" && spotNow && !hasOpenModal()) { e.preventDefault(); doSpot(); }
});
function startConfetti() {
  confetti.length = 0;
  const cols = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#6a4c93", "#ff99c8"];
  for (let i = 0; i < 110; i++) confetti.push({ x: Math.random() * innerWidth, y: -Math.random() * innerHeight, vx: (Math.random() - 0.5) * 140, vy: 120 + Math.random() * 190, size: 8 + Math.random() * 10, rot: Math.random() * 6, col: cols[i % 6] });
}
function stopConfetti() {
  confetti.length = 0;
  const c = $id("confettiCanvas");
  c.getContext("2d").clearRect(0, 0, c.width, c.height);
}
