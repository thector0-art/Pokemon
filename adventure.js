"use strict";
/* =========================================================
   몬스터 대모험 확장판 (1) 내용과 규칙
   A 진화·필살기·친해지기 / B 마을 부탁·내 방·옷 / C 체육관·탐험 장소
   index.html의 게임 엔진(그리기, 소리, 퀴즈)을 그대로 쓴다.
   놀이 진행은 adventure-play.js, 그림은 adventure-draw.js에 있다.
   ========================================================= */
const $id = id => document.getElementById(id);
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick1 = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp01 = v => Math.max(0, Math.min(1, v));
const readsAloudNow = () => gameState.hero !== "siwoo";
// 글을 잘 못 읽는 아이에게는 안내 글을 읽어 준다
function say(text) { if (readsAloudNow()) QUIZ.speakKo(text); }

/* ---------- 새 몬스터 12마리 (탐험 장소) ---------- */
MONSTERS.push(
  { id: 55, name: "수정박쥐", type: "fairy", zone: "cave", desc: "수정 날개를 부딪쳐 맑은 종소리를 내요!", col: [0.56, 0.44, 0.86], acc: [0.70, 1, 0.98], body: "sphere", bs: [0.58, 0.60, 0.56], hs: 0, legs: 2, ears: "cat", wings: "bird", crest: "star" },
  { id: 56, name: "등불두꺼비", type: "fire", zone: "cave", desc: "머리의 등불로 캄캄한 동굴 길을 밝혀 줘요!", col: [0.50, 0.36, 0.30], acc: [1, 0.76, 0.28], body: "box", bs: [0.80, 0.62, 0.78], hs: 0, legs: 4, ears: "round", crest: "flame" },
  { id: 57, name: "바위콩벌레", type: "dino", zone: "cave", desc: "깜짝 놀라면 동그란 바위 공으로 변해요!", col: [0.52, 0.52, 0.60], acc: [0.98, 0.72, 0.46], body: "sphere", bs: [0.82, 0.66, 0.92], hs: 0, legs: 4, horns: "two", spikes: "back" },
  { id: 58, name: "수정거인", type: "dino", zone: "cave", legendary: true, desc: "수정 동굴을 천 년 동안 지켜 온 마음 착한 거인!", col: [0.46, 0.40, 0.70], acc: [0.55, 1, 0.96], body: "box", bs: [1.05, 1.05, 0.90], hs: 0.58, legs: 2, horns: "antler", spikes: "back", crest: "star", aura: true },
  { id: 59, name: "산호말", type: "water", zone: "sea", desc: "산호 뿔로 물고기 친구들의 길을 안내해요!", col: [1, 0.56, 0.50], acc: [1, 0.90, 0.60], body: "tall", bs: [0.52, 0.86, 0.56], hs: 0.50, legs: 0, horns: "antler", fins: "dorsal", tail: "long" },
  { id: 60, name: "복어풍선", type: "water", zone: "sea", desc: "웃음이 나면 풍선처럼 빵빵하게 부풀어요!", col: [0.98, 0.84, 0.36], acc: [1, 1, 0.92], body: "sphere", bs: [0.80, 0.76, 0.80], hs: 0, legs: 0, spikes: "cactus", fins: "side", tail: "fin" },
  { id: 61, name: "전기해마", type: "electric", zone: "sea", desc: "꼬리로 찌릿찌릿 바닷속 전등을 켜요!", col: [0.36, 0.90, 0.80], acc: [1, 0.92, 0.30], body: "tall", bs: [0.50, 0.84, 0.54], hs: 0.48, legs: 0, crest: "star", fins: "side", tail: "bolt" },
  { id: 62, name: "심해용왕고래", type: "water", zone: "sea", legendary: true, desc: "깊은 바다의 노래를 부르는 바닷속 수호신!", col: [0.14, 0.26, 0.62], acc: [0.55, 0.95, 1], body: "wide", bs: [1.05, 0.90, 1.30], hs: 0, legs: 0, horns: "antler", fins: "side", tail: "fin", wings: "fairy", aura: true },
  { id: 63, name: "구름강아지", type: "fairy", zone: "sky", desc: "구름을 폴짝폴짝 밟으며 하늘을 산책해요!", col: [0.92, 0.96, 1], acc: [0.60, 0.80, 1], body: "wide", bs: [0.64, 0.62, 0.84], hs: 0.52, legs: 4, ears: "floppy", tail: "fluffy", wings: "bird" },
  { id: 64, name: "바람도토리새", type: "grass", zone: "sky", desc: "하늘섬에 씨앗을 심어 숲을 만드는 새예요!", col: [0.52, 0.80, 0.46], acc: [0.98, 0.84, 0.42], body: "sphere", bs: [0.62, 0.68, 0.62], hs: 0, legs: 2, wings: "bird", leaf: "sprout", tail: "fluffy" },
  { id: 65, name: "우르릉구름", type: "electric", zone: "sky", desc: "기분이 좋으면 우르릉, 졸리면 쿠르릉 해요!", col: [0.52, 0.56, 0.72], acc: [1, 0.90, 0.30], body: "sphere", bs: [0.86, 0.68, 0.78], hs: 0, legs: 0, horns: "two", tail: "bolt", wings: "fairy" },
  { id: 66, name: "새벽별용", type: "fairy", zone: "sky", legendary: true, desc: "가장 높은 하늘에서 별을 하나씩 켜는 용!", col: [0.36, 0.30, 0.74], acc: [1, 0.88, 0.46], body: "wide", bs: [0.94, 0.90, 1.20], hs: 0.66, legs: 4, horns: "antler", wings: "bird", tail: "long", crest: "star", aura: true }
);
MONSTERS.forEach(m => { MONSTER_MAP[m.id] = m; });

/* ---------- A. 진화 이름 [1단계, 2단계] ---------- */
const EVO_NAMES = {
  1: ["불꽃소년", "태양불꽃왕"], 2: ["매운불룡", "마그마고추룡"], 3: ["불꽃놀이여우", "밤하늘폭죽여우"], 4: ["용암두더지", "화산대장두더지"], 5: ["마그마펭귄", "용암황제펭귄"],
  6: ["물결물개", "바다왕물개"], 7: ["폭포개구리", "소나기개구리왕"], 8: ["빙하수달", "눈보라수달왕"], 9: ["소라게기사", "바다성장군"], 10: ["물결고래", "대양고래왕"],
  11: ["잎새토끼", "숲지기토끼"], 12: ["참나무곰", "숲대장곰"], 13: ["꽃가시고슴", "사막꽃고슴왕"], 14: ["솜털양", "꽃구름양"], 15: ["송이너구리", "버섯숲너구리왕"],
  16: ["번쩍새", "천둥황금새"], 17: ["전기다람쥐", "천둥다람쥐왕"], 18: ["번개고양이", "번개호랑이"], 19: ["먹구름양", "폭풍구름양"], 20: ["형광두꺼비", "번쩍등대두꺼비"],
  21: ["뿡뿡사우루스", "대폭발사우루스"], 22: ["바위거북", "산맥거북"], 23: ["갑옷코뿔소", "강철뿔코뿔소"], 24: ["우르르티라노", "대왕티라노"], 25: ["화석도마룡", "고대화석룡"],
  26: ["별빛요정", "은하요정여왕"], 27: ["구름사탕토끼", "꿈나라토끼"], 28: ["오색나비", "하늘무지개나비"], 29: ["별빛유니콘", "은하유니콘"], 30: ["보름달부엉이", "밤하늘부엉이왕"],
  34: ["모닥불다람쥐", "화덕다람쥐왕"], 35: ["물대포오징어", "소용돌이오징어"], 36: ["새싹모자곰", "느티나무곰"], 37: ["번쩍햄찌", "발전소햄찌"], 38: ["큰뿔룡", "세뿔대장룡"], 39: ["꽃송이다람이", "꽃바람다람이"],
  40: ["불꽃사자", "태양갈기사자왕"], 41: ["비구름고래", "무지개구름고래"], 42: ["꽃선인장", "사막꽃대장"], 43: ["천둥여우", "아홉번개여우"], 44: ["정글거북", "숲섬거북"], 45: ["꿈구름양", "달구름양"],
  46: ["불꽃룡", "하늘불꽃룡왕"], 47: ["왕진주조개", "진주여왕조개"], 48: ["버섯박사", "버섯숲대현자"], 49: ["슈퍼로봇곰", "번개합체로봇곰"], 50: ["돌풍공룡", "하늘왕공룡"], 51: ["유성고양이", "은하수고양이"],
  55: ["보석박쥐", "다이아박쥐왕"], 56: ["횃불두꺼비", "용광로두꺼비"], 57: ["강철콩벌레", "운석콩벌레"], 59: ["산호해룡", "산호숲해룡왕"], 60: ["빵빵복어", "별가시복어왕"], 61: ["번개해마", "천둥해룡"],
  63: ["뭉게강아지", "하늘늑대"], 64: ["바람숲새", "하늘숲수호새"], 65: ["천둥구름", "폭풍구름왕"]
};
const EVO_LV = [6, 14], EVO_STONE = [3, 8];
const maxStage = id => (EVO_NAMES[id] ? 2 : 1);
const evoLv = (id, st) => (EVO_NAMES[id] ? EVO_LV[st] : 12);
const evoStone = (id, st) => (EVO_NAMES[id] ? EVO_STONE[st] : 10);

const EVO_PARTS = {
  fire: [["horns", "two"], ["crest", "flame"], ["wings", "bird"], ["tail", "long"], ["spikes", "back"]],
  water: [["fins", "side"], ["crest", "halo"], ["horns", "antler"], ["wings", "fairy"], ["tail", "fin"]],
  grass: [["leaf", "flower"], ["horns", "antler"], ["tail", "fluffy"], ["wings", "fairy"], ["crest", "star"]],
  electric: [["horns", "single"], ["crest", "star"], ["wings", "bird"], ["tail", "bolt"], ["spikes", "back"]],
  dino: [["spikes", "back"], ["horns", "two"], ["tail", "dino"], ["wings", "bird"], ["crest", "flame"]],
  fairy: [["crest", "star"], ["wings", "fairy"], ["horns", "single"], ["tail", "fluffy"], ["leaf", "flower"]]
};
const formCache = {};
// 진화 단계와 색다른 몬스터까지 반영한 모습. 기본 데이터는 건드리지 않는다
function formOf(id, st = 0, sh = false) {
  const base = MONSTER_MAP[id];
  if (!st && !sh) return base;
  const key = id + "_" + st + (sh ? "s" : "");
  if (formCache[key]) return formCache[key];
  const f = Object.assign({}, base);
  if (st) {
    const k = 1 + st * 0.12;
    f.bs = base.bs.map(v => v * k);
    f.hs = base.hs * (1 + st * 0.07);
    f.col = st === 2 ? [base.col[0] * 0.86, base.col[1] * 0.86, Math.min(1, base.col[2] * 0.92 + 0.05)] : base.col.map(v => v * 0.95);
    let need = st === 1 ? 1 : 3;
    for (const [p, v] of EVO_PARTS[base.type]) {
      if (!need) break;
      if (!f[p]) { f[p] = v; need--; }
    }
    f.orn = st;
    f.name = EVO_NAMES[id] ? EVO_NAMES[id][st - 1] : "황금 " + base.name;
  }
  if (sh) {
    const c = f.col;
    f.col = [c[2] * 0.55 + 0.4, c[0] * 0.55 + 0.36, c[1] * 0.55 + 0.38];
    f.shiny = true;
  }
  return (formCache[key] = f);
}
const caughtForm = c => formOf(c.id, c.st || 0, !!c.sh);
const activeMon = () => gameState.caught[gameState.activeId];
const heartsOf = c => Math.min(5, Math.floor((c.fr || 0) / 20));
function statsOf(c) {
  const s = calcStats(c.id, c.level), st = c.st || 0, h = heartsOf(c);
  return { maxHp: Math.round(s.maxHp * (1 + st * 0.15)) + h * 4, atk: Math.round(s.atk * (1 + st * 0.12)) + h };
}
function refreshMax(c, full) {
  const old = c.maxHp;
  c.maxHp = statsOf(c).maxHp;
  c.hp = full ? c.maxHp : Math.min(c.maxHp, c.hp + Math.max(0, c.maxHp - old));
}

/* ---------- A. 필살기: 몬스터마다 하나씩 ---------- */
const SIG_FX = {
  big: { t: "엄청 세요!", p: 58 }, dbl: { t: "두 번 공격!", p: 30 }, stun: { t: "상대가 쉬어요!", p: 38 },
  heal: { t: "체력 회복!", p: 34 }, shield: { t: "공격을 막아요!", p: 34 }, up: { t: "힘이 세져요!", p: 32 }
};
const SIG = {
  1: ["불꽃 춤", "🔥", "up"], 2: ["매운맛 브레스", "🌶️", "big"], 3: ["팡팡 불꽃놀이", "🎆", "dbl"], 4: ["용암 온천", "♨️", "heal"], 5: ["엉덩이 미끄럼", "🐧", "stun"],
  6: ["왕방울 가두기", "🫧", "stun"], 7: ["풍덩 점프", "🐸", "big"], 8: ["얼음 간식", "🧊", "heal"], 9: ["소라 방패", "🐚", "shield"], 10: ["무지개 분수", "⛲", "heal"],
  11: ["새싹 쑥쑥", "🌱", "up"], 12: ["도토리 소나기", "🌰", "dbl"], 13: ["간질간질 가시", "🌵", "stun"], 14: ["솜털 이불", "🐑", "shield"], 15: ["달콤한 낮잠", "🍄", "heal"],
  16: ["정전기 파닥", "🐥", "stun"], 17: ["빵빵 볼 충전", "🐿️", "up"], 18: ["수염 레이저", "🐱", "big"], 19: ["구름 방패", "☁️", "shield"], 20: ["번쩍 전구", "💡", "stun"],
  21: ["슈퍼 뿡뿡", "💨", "big"], 22: ["등껍질 숨기", "🐢", "shield"], 23: ["뿔 돌격", "🦏", "big"], 24: ["쿵쿵 지진", "🦖", "dbl"], 25: ["화석의 힘", "🦴", "up"],
  26: ["별사탕 팡", "🍬", "dbl"], 27: ["솜사탕 포옹", "🍭", "heal"], 28: ["무지개 그림", "🎨", "stun"], 29: ["별빛 치료", "🦄", "heal"], 30: ["자장가", "🌙", "stun"],
  31: ["태양 폭발", "☀️", "big"], 32: ["은하수 해일", "🌌", "big"], 33: ["모두 친구 빔", "👑", "heal"],
  34: ["숯불 도토리", "🌰", "dbl"], 35: ["물총 연발", "🔫", "dbl"], 36: ["곰돌이 포옹", "🧸", "heal"], 37: ["찌릿 볼살", "🐹", "stun"], 38: ["번쩍 들기", "🦕", "big"], 39: ["꽃바람", "🌸", "stun"],
  40: ["용기의 포효", "🦁", "up"], 41: ["무지개 물줄기", "🌈", "heal"], 42: ["말랑 포옹", "🌵", "shield"], 43: ["번개 꼬리", "🦊", "dbl"], 44: ["이끼 낮잠", "🍀", "heal"], 45: ["폭신 베개", "💤", "shield"],
  46: ["하늘 불꽃", "🐉", "big"], 47: ["진주 선물", "🦪", "up"], 48: ["지혜의 버섯", "🧙", "up"], 49: ["삐빅 댄스", "🤖", "stun"], 50: ["회오리 비행", "🌪️", "dbl"], 51: ["별똥별 쾅", "☄️", "big"],
  52: ["꼭꼭 숨기", "🙈", "shield"], 53: ["보석 소나기", "💎", "dbl"], 54: ["오로라 춤", "🎇", "heal"],
  55: ["수정 종소리", "🔔", "stun"], 56: ["등불 화르르", "🏮", "big"], 57: ["데굴데굴 공", "⚫", "shield"], 58: ["수정 산맥", "🏔️", "big"],
  59: ["산호 정원", "🪸", "heal"], 60: ["빵빵 풍선", "🐡", "shield"], 61: ["바다 전등", "🔦", "stun"], 62: ["깊은 바다 노래", "🐋", "big"],
  63: ["구름 점프", "🐶", "dbl"], 64: ["씨앗 심기", "🪺", "heal"], 65: ["우르릉 쾅쾅", "⛈️", "stun"], 66: ["별 켜기", "🌟", "big"]
};
const UP_MOVES = {
  fire: [["불꽃 박치기", "🔥"], ["대화산 파이어", "🌋"]], water: [["물살 몸통", "🌊"], ["거대 해일", "🌊"]], grass: [["꽃잎 발차기", "🌺"], ["숲의 회오리", "🌳"]],
  electric: [["번개 돌진", "⚡"], ["천둥 번개쇼", "🌩️"]], dino: [["바위 박치기", "🪨"], ["공룡 대지진", "🦖"]], fairy: [["별빛 톡톡", "⭐"], ["은하수 빔", "🌌"]]
};
const SIG_LV = 3, SIG_CHARGE = 2;
function movesOf(c) {
  const m = MONSTER_MAP[c.id], st = c.st || 0;
  const mv = MOVES_BY_TYPE[m.type].map(v => Object.assign({}, v));
  if (st >= 1) Object.assign(mv[0], { name: UP_MOVES[m.type][0][0], emoji: UP_MOVES[m.type][0][1], type: m.type, power: 22 });
  if (st >= 2) Object.assign(mv[2], { name: UP_MOVES[m.type][1][0], emoji: UP_MOVES[m.type][1][1], power: 42 });
  const s = SIG[c.id];
  mv.push({ name: s[0], emoji: s[1], fx: s[2], type: m.type, power: SIG_FX[s[2]].p, sig: true });
  return mv;
}

/* ---------- C. 탐험 장소와 체육관 ---------- */
const polar = (r, a) => ({ x: Math.cos(a) * r, z: Math.sin(a) * r });
const ZONES = {
  cave: { id: "cave", name: "💎 수정 동굴", say: "수정 동굴", R: 32, need: 1, ground: [0.36, 0.32, 0.50], fog: [0.17, 0.13, 0.28], top: [0.05, 0.04, 0.12], sun: [0.75, 0.70, 0.98], amb: [0.78, 0.74, 1.0], mapHex: "#4b3f72", out: [30, -0.25] },
  sea: { id: "sea", name: "🐠 바닷속 마을", say: "바닷속 마을", R: 34, need: 3, ground: [0.86, 0.80, 0.62], fog: [0.10, 0.44, 0.62], top: [0.24, 0.72, 0.86], sun: [0.72, 0.95, 1.05], amb: [0.66, 0.92, 1.05], mapHex: "#2a9d8f", out: [22, Math.PI - 0.25] },
  sky: { id: "sky", name: "🌈 하늘섬", say: "하늘섬", R: 32, need: 5, ground: [0.58, 0.86, 0.62], fog: [0.80, 0.88, 1.0], top: [0.38, 0.52, 0.98], sun: [1.08, 1.0, 0.96], amb: [1.02, 1.0, 1.06], mapHex: "#a9def9", out: [30, Math.PI / 3 - 0.25] }
};
const inZone = () => ZONES[gameState.zone] || null;
const zoneR = () => (inZone() ? inZone().R : WORLD_RADIUS);

const GYMS = {
  grass: { leader: "잎새", badge: "새싹 배지", team: [14, 13, 12], look: { hair: [0.34, 0.62, 0.30], style: "long", top: [0.40, 0.78, 0.42], bottom: [0.60, 0.42, 0.26], hat: "leaf" } },
  water: { leader: "물결", badge: "물방울 배지", team: [7, 9, 10], look: { hair: [0.20, 0.36, 0.72], style: "short", top: [0.30, 0.68, 0.95], bottom: [0.16, 0.26, 0.52] } },
  fire: { leader: "불꽃", badge: "불꽃 배지", team: [3, 5, 40], look: { hair: [0.88, 0.28, 0.12], style: "spiky", top: [0.92, 0.36, 0.20], bottom: [0.24, 0.18, 0.20] } },
  electric: { leader: "번쩍", badge: "번개 배지", team: [17, 20, 43], look: { hair: [0.98, 0.84, 0.26], style: "spiky", top: [0.30, 0.32, 0.42], bottom: [0.98, 0.80, 0.20], glasses: true } },
  dino: { leader: "바위", badge: "공룡 배지", team: [22, 23, 24], look: { hair: [0.32, 0.22, 0.16], style: "short", top: [0.72, 0.52, 0.32], bottom: [0.36, 0.42, 0.28], beard: true } },
  fairy: { leader: "별님", badge: "별빛 배지", team: [28, 29, 30], look: { hair: [0.72, 0.52, 0.94], style: "long", top: [0.98, 0.64, 0.88], bottom: [0.70, 0.52, 0.92], hat: "crown" } }
};
const CHAMP = { leader: "챔피언 은하", team: [24, 41, 43, 51, 66], look: { hair: [0.86, 0.88, 0.98], style: "long", top: [0.24, 0.22, 0.52], bottom: [0.16, 0.14, 0.34], hat: "crown", cape: [0.70, 0.30, 0.86] } };
// 물 체육관만 호수를 피해 물가 앞쪽에 둔다
const gymPos = type => polar(type === "water" ? 22 : 25, BIOMES.find(b => b.id === type).a0 + (type === "water" ? 0.2 : 0.42));
const badgeCount = () => Object.keys(adv().badges).length;

/* ---------- B. 마을 사람들 ---------- */
const NPCS = [
  { id: "granny", name: "꽃님 할머니", emoji: "👵", x: -4.6, z: 3.2, kinds: ["show"], look: { hair: [0.90, 0.90, 0.92], style: "bun", top: [0.80, 0.46, 0.60], bottom: [0.54, 0.40, 0.62], glasses: true } },
  { id: "baker", name: "빵집 아저씨", emoji: "👨‍🍳", x: 4.6, z: 3.2, kinds: ["berry"], look: { hair: [0.40, 0.26, 0.16], style: "short", top: [0.98, 0.98, 0.96], bottom: [0.32, 0.42, 0.60], hat: "chef", beard: true } },
  { id: "doctor", name: "별박사님", emoji: "🧑‍🔬", x: -7.6, z: 5.4, kinds: ["win", "evo", "win"], look: { hair: [0.32, 0.30, 0.34], style: "short", top: [0.96, 0.98, 1.0], bottom: [0.34, 0.36, 0.44], glasses: true } },
  { id: "mini", name: "꼬마 민이", emoji: "🧒", x: 7.6, z: 5.4, s: 0.78, kinds: ["lost"], look: { hair: [0.30, 0.20, 0.14], style: "short", top: [0.98, 0.76, 0.26], bottom: [0.30, 0.58, 0.88], hat: "cap" } },
  { id: "painter", name: "화가 물감이", emoji: "🎨", x: -3.4, z: 8.8, kinds: ["trait"], look: { hair: [0.70, 0.34, 0.24], style: "long", top: [0.38, 0.40, 0.66], bottom: [0.86, 0.60, 0.32], hat: "beret" } },
  { id: "ranger", name: "숲지기 푸름이", emoji: "🧑‍🌾", x: 3.4, z: 8.8, kinds: ["catch", "pet"], look: { hair: [0.24, 0.18, 0.14], style: "short", top: [0.40, 0.60, 0.34], bottom: [0.52, 0.40, 0.26], hat: "straw" } }
];
const TRAITS = [
  { t: "날개가 달린", f: m => !!m.wings }, { t: "뿔이 있는", f: m => !!m.horns }, { t: "다리가 네 개인", f: m => m.legs === 4 },
  { t: "다리가 두 개인", f: m => m.legs === 2 }, { t: "꼬리가 있는", f: m => !!m.tail }, { t: "귀가 달린", f: m => !!m.ears }, { t: "몸에 가시가 있는", f: m => !!m.spikes }
];
const LOST = [["🪁", "연"], ["🧸", "곰 인형"], ["⚽", "축구공"], ["🎒", "가방"], ["🪀", "요요"], ["🚂", "장난감 기차"]];

/* ---------- B. 옷과 가구 ---------- */
const ITEMS = [
  { id: "h_cap", k: "hat", n: "빨간 모자", e: "🧢", p: 40 }, { id: "h_party", k: "hat", n: "고깔모자", e: "🎉", p: 40 }, { id: "h_straw", k: "hat", n: "밀짚모자", e: "👒", p: 60 },
  { id: "h_bunny", k: "hat", n: "토끼 귀", e: "🐰", p: 80 }, { id: "h_cat", k: "hat", n: "고양이 귀", e: "🐱", p: 80 }, { id: "h_flower", k: "hat", n: "꽃 화관", e: "🌼", p: 90 },
  { id: "h_wizard", k: "hat", n: "마법사 모자", e: "🧙", p: 120 }, { id: "h_pirate", k: "hat", n: "해적 모자", e: "🏴‍☠️", p: 120 }, { id: "h_dino", k: "hat", n: "공룡 모자", e: "🦖", p: 150 }, { id: "h_crown", k: "hat", n: "황금 왕관", e: "👑", p: 250 },
  { id: "b_red", k: "back", n: "영웅 망토", e: "🦸", p: 80 }, { id: "b_star", k: "back", n: "별빛 망토", e: "🌌", p: 140 }, { id: "b_balloon", k: "back", n: "풍선 다발", e: "🎈", p: 100 },
  { id: "b_shell", k: "back", n: "거북 등딱지", e: "🐢", p: 110 }, { id: "b_angel", k: "back", n: "천사 날개", e: "👼", p: 180 }, { id: "b_fairy", k: "back", n: "나비 날개", e: "🦋", p: 180 }, { id: "b_jet", k: "back", n: "로켓 가방", e: "🚀", p: 220 },
  { id: "t_star", k: "trail", n: "별 발자국", e: "⭐", p: 90 }, { id: "t_heart", k: "trail", n: "하트 발자국", e: "💖", p: 90 }, { id: "t_flower", k: "trail", n: "꽃 발자국", e: "🌸", p: 110 }, { id: "t_rain", k: "trail", n: "무지개 발자국", e: "🌈", p: 160 },
  { id: "wall_0", k: "wall", n: "하늘 벽지", e: "🩵", p: 0, c: [0.72, 0.87, 0.98] }, { id: "wall_1", k: "wall", n: "분홍 벽지", e: "🩷", p: 40, c: [1.0, 0.80, 0.87] }, { id: "wall_2", k: "wall", n: "숲속 벽지", e: "🌲", p: 60, c: [0.66, 0.86, 0.68] }, { id: "wall_3", k: "wall", n: "우주 벽지", e: "🌠", p: 120, c: [0.20, 0.20, 0.46] },
  { id: "floor_0", k: "floor", n: "나무 바닥", e: "🟫", p: 0, c: [0.80, 0.60, 0.40] }, { id: "floor_1", k: "floor", n: "하얀 바닥", e: "⬜", p: 40, c: [0.94, 0.93, 0.90] }, { id: "floor_2", k: "floor", n: "잔디 바닥", e: "🟩", p: 60, c: [0.52, 0.80, 0.46] }, { id: "floor_3", k: "floor", n: "구름 바닥", e: "☁️", p: 100, c: [0.90, 0.94, 1.0] },
  { id: "bed_0", k: "bed", n: "포근 침대", e: "🛏️", p: 0 }, { id: "bed_1", k: "bed", n: "자동차 침대", e: "🏎️", p: 150 }, { id: "bed_2", k: "bed", n: "공주 침대", e: "👸", p: 150 }, { id: "bed_3", k: "bed", n: "구름 침대", e: "☁️", p: 200 },
  { id: "desk_1", k: "desk", n: "나무 책상", e: "📚", p: 50 }, { id: "desk_2", k: "desk", n: "컴퓨터 책상", e: "🖥️", p: 120 }, { id: "desk_3", k: "desk", n: "피아노", e: "🎹", p: 180 },
  { id: "rug_1", k: "rug", n: "동그란 러그", e: "🔴", p: 40 }, { id: "rug_2", k: "rug", n: "무지개 러그", e: "🌈", p: 80 }, { id: "rug_3", k: "rug", n: "별 러그", e: "⭐", p: 100 },
  { id: "lamp_1", k: "lamp", n: "달 조명", e: "🌙", p: 70 }, { id: "lamp_2", k: "lamp", n: "버섯 조명", e: "🍄", p: 80 }, { id: "lamp_3", k: "lamp", n: "미러볼", e: "🪩", p: 160 },
  { id: "toy_1", k: "toy", n: "큰 곰 인형", e: "🧸", p: 90 }, { id: "toy_2", k: "toy", n: "블록 성", e: "🏰", p: 110 }, { id: "toy_3", k: "toy", n: "미끄럼틀", e: "🛝", p: 180 }, { id: "toy_4", k: "toy", n: "우주 로켓", e: "🚀", p: 200 },
  { id: "plant_1", k: "plant", n: "초록 화분", e: "🪴", p: 30 }, { id: "plant_2", k: "plant", n: "해바라기", e: "🌻", p: 50 }, { id: "plant_3", k: "plant", n: "선인장", e: "🌵", p: 50 },
  { id: "pic_1", k: "pic", n: "무지개 그림", e: "🖼️", p: 40 }, { id: "pic_2", k: "pic", n: "큰 창문", e: "🪟", p: 70 }, { id: "pic_3", k: "pic", n: "배지 진열장", e: "🏅", p: 100 }
];
const ITEM = {}; ITEMS.forEach(i => { ITEM[i.id] = i; });
const WEAR_K = [["hat", "🎩 모자"], ["back", "🦋 등"], ["trail", "👣 발자국"]];
const ROOM_K = [["wall", "벽지"], ["floor", "바닥"], ["bed", "침대"], ["desk", "책상"], ["rug", "러그"], ["lamp", "조명"], ["toy", "장난감"], ["plant", "화분"], ["pic", "벽 장식"]];

/* ---------- 저장 데이터: 아이마다 한 칸 ---------- */
function newAdv() {
  return { coins: 30, stones: 2, berries: 3, badges: {}, q: {}, qdone: 0, own: { wall_0: 1, floor_0: 1, bed_0: 1 }, wear: {}, room: { wall: "wall_0", floor: "floor_0", bed: "bed_0" }, chest: {}, wins: 0, champ: 0, help: {} };
}
function adv() { return gameState.adv || (gameState.adv = newAdv()); }
const slotKey = hero => SAVE_KEY + "_" + hero;
// 예전에는 저장 칸이 하나였다. 그 모험을 주인공 아이의 칸으로 한 번만 옮기고, 원본은 지우지 않는다
function migrateOldSave() {
  try {
    if (localStorage.getItem(SAVE_KEY + "_moved")) return;
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      const h = d && HEROES[d.hero] ? d.hero : "jiwoo";
      if (d && d.caught && Object.keys(d.caught).length && !localStorage.getItem(slotKey(h))) localStorage.setItem(slotKey(h), raw);
    }
    localStorage.setItem(SAVE_KEY + "_moved", "1");
  } catch (e) {}
}
function peekSave(hero) {
  try {
    const d = JSON.parse(localStorage.getItem(slotKey(hero)));
    const n = d && d.caught ? Object.keys(d.caught).length : 0;
    return n ? { n, badges: d.adv && d.adv.badges ? Object.keys(d.adv.badges).length : 0 } : null;
  } catch (e) { return null; }
}
function saveGame() {
  if (gameState.screen === "title") return;
  try {
    localStorage.setItem(slotKey(gameState.hero), JSON.stringify({
      hero: gameState.hero, muted: gameState.muted, musicOff: gameState.musicOff, caught: gameState.caught, activeId: gameState.activeId,
      legendaryUnlocked: gameState.legendaryUnlocked, tutorialDone: gameState.tutorialDone, endingShown: gameState.endingShown, finalEndingShown: gameState.finalEndingShown,
      playTime: Math.floor(gameState.playTime), wavesUnlocked: gameState.wavesUnlocked, battleCount: gameState.battleCount, adv: adv()
    }));
  } catch (e) {}
}
function loadGame(hero) {
  try {
    const data = JSON.parse(localStorage.getItem(slotKey(hero)));
    if (!data || !data.caught) return false;
    const caught = {};
    for (const k in data.caught) {
      const c = data.caught[k];
      if (!MONSTER_MAP[k] || !c) continue;
      const n = { id: Number(k), level: Math.max(1, Math.floor(Number(c.level) || 1)), hp: 0, maxHp: 1, st: Math.min(maxStage(k), Number(c.st) || 0), fr: Math.min(100, Number(c.fr) || 0), sh: !!c.sh };
      n.maxHp = statsOf(n).maxHp;
      n.hp = Math.max(1, Math.min(n.maxHp, Number(c.hp) || 0));
      caught[k] = n;
    }
    if (!Object.keys(caught).length) return false;
    Object.assign(gameState, {
      hero, muted: !!data.muted, musicOff: !!data.musicOff, caught,
      activeId: caught[data.activeId] ? data.activeId : Number(Object.keys(caught)[0]),
      legendaryUnlocked: data.legendaryUnlocked || { 31: false, 32: false, 33: false },
      tutorialDone: !!data.tutorialDone, endingShown: !!data.endingShown,
      // 몬스터가 더 생겼으니 모두 모을 때까지 마지막 축하는 다시 남겨 둔다
      finalEndingShown: !!data.finalEndingShown && Object.keys(caught).length >= MONSTERS.length,
      playTime: Math.max(0, Number(data.playTime) || 0), battleCount: Math.max(0, Number(data.battleCount) || 0),
      wavesUnlocked: data.wavesUnlocked && typeof data.wavesUnlocked === "object" ? data.wavesUnlocked : {},
      adv: Object.assign(newAdv(), data.adv && typeof data.adv === "object" ? data.adv : {})
    });
    return true;
  } catch (e) { return false; }
}
function clearSavedGame() { try { localStorage.removeItem(slotKey(gameState.hero)); } catch (e) {} }

function gain(what, n) {
  adv()[what] = Math.max(0, adv()[what] + n);
  updateWallet();
}
function updateWallet() {
  const a = adv();
  document.querySelectorAll(".wallet").forEach(el => { el.innerHTML = `<b>🍬 ${a.coins}</b><b>💎 ${a.stones}</b><b>🍓 ${a.berries}</b>`; });
}

/* ---------- 시작 화면 ---------- */
function setTitleStep(step) {
  gameState.titleStep = step === "starter" ? "starter" : "hero";
  $id("heroPickRow").classList.toggle("hidden", step !== "hero");
  $id("starterPickRow").classList.toggle("hidden", step !== "starter");
  $id("continueRow").classList.toggle("hidden", step !== "continue");
  $id("titleBackBtn").classList.toggle("hidden", step === "hero");
}
function refreshHeroCards() {
  for (const h in HEROES) {
    const s = peekSave(h);
    $id("save_" + h).textContent = s ? `▶ 몬스터 ${s.n}마리` + (s.badges ? ` · 배지 ${s.badges}개` : "") : "✨ 새 모험";
  }
}
function titleBack() {
  sfx.tap();
  $id("startPrompt").textContent = "누구랑 모험을 떠날까?";
  setTitleStep("hero");
  refreshHeroCards();
}
function selectHero(hero) {
  window.PGPlay?.who(hero);
  sfx.tap();
  if (loadGame(hero)) {
    $id("startPrompt").textContent = `${HEROES[hero].name}의 모험을 이어서 할까요?`;
    setTitleStep("continue");
    return;
  }
  gameState.hero = hero;
  $id("startPrompt").textContent = "첫 번째 몬스터 친구를 골라요!";
  setTitleStep("starter");
  say("첫 번째 몬스터 친구를 골라요!");
}
function selectStarter(id) {
  sfx.catchSuccess();
  const c = { id, level: 1, hp: 1, maxHp: 1, st: 0, fr: 20, sh: false };
  refreshMax(c, true);
  Object.assign(gameState, { adv: newAdv(), caught: { [id]: c }, activeId: id, legendaryUnlocked: { 31: false, 32: false, 33: false }, tutorialDone: false, endingShown: false, finalEndingShown: false, playTime: 0, wavesUnlocked: {}, battleCount: 0 });
  enterField();
  saveGame();
}
function continueSavedGame() { sfx.tap(); enterField(); }
function enterField() {
  gameState.zone = "world";
  gameState.player = { x: 0, z: 5.6, rotY: 0, walkPhase: 0 };
  buildWorldProps();
  initFieldMonsters();
  initPickups();
  resetFollower();
  gameState.screen = "field";
  $id("startScreen").classList.add("hidden");
  $id("fieldHud").classList.remove("hidden");
  $id("fingerGuide").classList.toggle("hidden", gameState.tutorialDone);
  updateFieldHud();
  updateWallet();
  if (!adv().help.v2) {
    adv().help.v2 = 1;
    openAdv("🎉 새 모험이 열렸어요!", `<div class="adv-list">
      <div class="adv-row"><i>🧬</i><span><b>진화</b> 레벨을 올리고 💎 진화석을 모으면 몬스터가 멋지게 변해요.</span></div>
      <div class="adv-row"><i>🏡</i><span><b>마을</b> 부탁을 들어주고 받은 🍬 별사탕으로 내 방과 옷을 꾸며요.</span></div>
      <div class="adv-row"><i>🏅</i><span><b>체육관</b> 배지를 모으면 동굴, 바닷속, 하늘섬이 열려요.</span></div>
      <div class="adv-row"><i>📚</i><span><b>퀴즈</b> 잡기 퀴즈를 맞히면 💎 진화석을 많이 받아요.</span></div></div>`, [["신난다! 출발!", "gold", closeAdv]]);
    say("새 모험이 열렸어요! 몬스터를 진화시키고, 마을 사람들을 도와주고, 체육관에 도전해 봐요!");
  }
}
function backToTitle() { saveGame(); location.reload(); }

/* ---------- 공통 창 ---------- */
function openAdv(title, html, buttons = []) {
  resetInput();
  $id("advTitle").textContent = title;
  $id("advBody").innerHTML = html;
  $id("advBody").scrollTop = 0;
  const row = $id("advBtns");
  row.innerHTML = "";
  for (const [label, color, fn] of buttons) {
    const b = document.createElement("button");
    b.className = "btn btn-" + color;
    b.innerHTML = label;
    b.onclick = () => { sfx.tap(); fn(); };
    row.appendChild(b);
  }
  $id("advModal").classList.remove("hidden");
}
function closeAdv() { $id("advModal").classList.add("hidden"); resetInput(); }

function openSettings() {
  sfx.tap();
  openAdv("⚙️ 설정", `<p class="adv-p">${HEROES[gameState.hero].name}의 모험은 저절로 저장돼요.</p>`, [
    [gameState.musicOff ? "🎵 음악 켜기" : "🎵 음악 끄기", "purple", () => { toggleMusic(); openSettings(); }],
    [gameState.muted ? "🔊 소리 켜기" : "🔇 소리 끄기", "purple", () => { toggleMute(); openSettings(); }],
    ["👧👦 다른 친구로 하기", "blue", backToTitle],
    ["🔄 처음부터 다시", "gray", () => { closeAdv(); askResetConfirm(1); }],
    ["계속하기", "gold", closeAdv]
  ]);
}

/* ---------- 모험 수첩 ---------- */
function openNote() {
  sfx.tap();
  const a = adv(), n = badgeCount();
  const badges = Object.keys(GYMS).map(t => `<div class="badge ${a.badges[t] ? "on" : ""}"><i>${a.badges[t] ? "🏅" : TYPES[t].emoji}</i>${a.badges[t] ? GYMS[t].badge : TYPES[t].name + " 체육관"}</div>`).join("");
  const places = Object.values(ZONES).map(z => `<div class="adv-row"><i>${n >= z.need ? "🔓" : "🔒"}</i><span><b>${z.name}</b> ${n >= z.need ? "갈 수 있어요! 지도에서 🌀를 찾아가요." : `배지 ${z.need}개를 모으면 열려요.`}</span></div>`).join("");
  const qs = NPCS.filter(p => a.q[p.id]).map(p => `<div class="adv-row"><i>${p.emoji}</i><span><b>${p.name}</b> ${questText(a.q[p.id])} ${questProg(a.q[p.id])}</span></div>`).join("") || `<div class="adv-row"><i>💬</i><span>마을 사람에게 말을 걸면 부탁을 들을 수 있어요.</span></div>`;
  openAdv("📒 모험 수첩", `<h3>🏅 배지 ${n} / 6 ${a.champ ? "· 👑 챔피언!" : ""}</h3><div class="badges">${badges}</div><h3>🙋 마을 부탁 (들어준 부탁 ${a.qdone}개)</h3><div class="adv-list">${qs}</div><h3>🗺️ 탐험 장소</h3><div class="adv-list">${places}</div>`, [["닫기", "pink", closeAdv]]);
}

/* ---------- 부탁(퀘스트) ---------- */
function makeQuest(npc) {
  const kind = npc.kinds[adv().qdone % npc.kinds.length];
  const have = Object.values(gameState.caught);
  if (kind === "show") {
    // 절반은 이미 가진 속성, 절반은 새로 찾아야 하는 속성
    return { k: "show", v: Math.random() < 0.5 && have.length ? MONSTER_MAP[pick1(have).id].type : pick1(Object.keys(TYPES).filter(t => GYMS[t])) };
  }
  if (kind === "trait") return { k: "trait", v: rint(0, TRAITS.length - 1) };
  if (kind === "berry") return { k: "berry", n: rint(3, 5), p: 0 };
  if (kind === "win") return { k: "win", n: rint(2, 4), p: 0 };
  if (kind === "evo") return { k: "evo", n: 1, p: 0 };
  if (kind === "pet") return { k: "pet", n: 3, p: 0 };
  if (kind === "catch") return { k: "catch", v: pick1(Object.keys(GYMS)), n: 2, p: 0 };
  // 호수 안에 떨어뜨리지 않도록 물 구역은 가장자리에 둔다
  const b = pick1(BIOMES);
  let pos;
  for (let i = 0; i < 30; i++) {
    pos = polar(30 + Math.random() * 8, b.id === "water" ? b.a0 + 0.06 : b.a0 + 0.25 + Math.random() * (b.a1 - b.a0 - 0.5));
    if (!worldProps.some(w => w.solid && Math.hypot(w.x - pos.x, w.z - pos.z) < w.r + 1.2)) break;
  }
  return Object.assign({ k: "lost", v: rint(0, LOST.length - 1), biome: b.id, n: 1, p: 0 }, pos);
}
function questText(q) {
  if (q.k === "show") return `${TYPES[q.v].emoji} ${TYPES[q.v].name}속성 몬스터를 보고 싶어요.`;
  if (q.k === "trait") return `${TRAITS[q.v].t} 몬스터를 그리고 싶어요.`;
  if (q.k === "berry") return `들판에서 🍓 산딸기 ${q.n}개를 주워 주세요.`;
  if (q.k === "win") return `야생 몬스터와 겨뤄서 ${q.n}번 이기거나 잡아 봐요.`;
  if (q.k === "evo") return "몬스터가 진화하는 모습을 연구하고 싶어요. 한 마리를 진화시켜 봐요.";
  if (q.k === "pet") return "몬스터는 사랑을 좋아해요. 🍓 간식을 3번 주세요.";
  if (q.k === "catch") return `${TYPES[q.v].emoji} ${TYPES[q.v].name}속성 몬스터를 ${q.n}번 잡아 주세요.`;
  const l = LOST[q.v];
  return `${BIOMES.find(b => b.id === q.biome).name}에서 ${l[0]} ${l[1]}${josa(l[1], "을를")} 잃어버렸어요. 지도에서 ❗를 찾아 주세요.`;
}
const isPickQuest = q => q.k === "show" || q.k === "trait";
const questFits = q => Object.values(gameState.caught).filter(c => (q.k === "show" ? MONSTER_MAP[c.id].type === q.v : TRAITS[q.v].f(caughtForm(c))));
const questReady = q => (isPickQuest(q) ? questFits(q).length > 0 : q.p >= q.n);
const questProg = q => (q.n ? `<em>(${Math.min(q.p, q.n)} / ${q.n})</em>` : "");
function questEvent(k, v) {
  const a = adv();
  for (const id in a.q) {
    const q = a.q[id];
    if (q.k !== k || q.p >= q.n || (k === "catch" && q.v !== v) || (k === "lost" && v !== id)) continue;
    q.p++;
    if (q.p >= q.n) { const n = NPCS.find(x => x.id === id); setTimeout(() => showToast(`🙋 ${n.name}의 부탁 완료! 마을로 가서 알려 줘요!`), 1700); }
  }
}
function talkTo(npc) {
  const a = adv();
  if (!a.q[npc.id]) { a.q[npc.id] = makeQuest(npc); saveGame(); }
  const q = a.q[npc.id], text = questText(q);
  if (!isPickQuest(q) && questReady(q)) { finishQuest(npc); return; }
  const btns = [];
  if (isPickQuest(q)) btns.push(["🐾 몬스터 보여 주기", "gold", () => showMonsterPicker(npc)]);
  btns.push(["다른 부탁 듣기", "gray", () => { a.q[npc.id] = rerollQuest(npc, q); saveGame(); talkTo(npc); }]);
  btns.push(["알겠어요!", "green", closeAdv]);
  openAdv(`${npc.emoji} ${npc.name}`, `<p class="adv-talk">“${text}” ${questProg(q)}</p><p class="adv-p">들어주면 🍬 별사탕 30개와 💎 진화석 2개를 받아요.</p>`, btns);
  say(text);
}
function rerollQuest(npc, old) {
  const sig = q => [q.k, q.v, q.n, q.biome].join();
  let q = makeQuest(npc);
  for (let i = 0; i < 12 && sig(q) === sig(old); i++) q = makeQuest(npc);
  return q;
}
function showMonsterPicker(npc) {
  const q = adv().q[npc.id];
  openAdv(`${npc.emoji} 어떤 몬스터를 보여 줄까요?`, `<p class="adv-talk">“${questText(q)}”</p><div id="pickGrid" class="mon-grid"></div>`, [["돌아가기", "gray", () => talkTo(npc)]]);
  fillMonGrid($id("pickGrid"), Object.values(gameState.caught), (c, el) => {
    if (questFits(q).includes(c)) { finishQuest(npc, c); return; }
    el.classList.add("nope");
    sfx.catchFail();
    showToast("음, 이 친구는 아니에요. 다시 골라 봐요!");
    say("이 친구는 아니에요. 다시 골라 봐요!");
  });
}
function finishQuest(npc, c) {
  const a = adv();
  delete a.q[npc.id];
  a.qdone++;
  gain("coins", 30); gain("stones", 2);
  if (c) { c.fr = Math.min(100, (c.fr || 0) + 6); refreshMax(c); }
  let extra = "";
  if (a.qdone % 3 === 0) {
    const left = ITEMS.filter(i => !a.own[i.id] && i.p <= 120);
    if (left.length) { const it = pick1(left); a.own[it.id] = 1; extra = `<p class="adv-p">🎁 선물로 <b>${it.e} ${it.n}</b>${josa(it.n, "을를")} 받았어요!</p>`; }
  }
  saveGame();
  sfx.fanfare();
  const thanks = `정말 고마워요, ${HEROES[gameState.hero].name}!`;
  openAdv(`${npc.emoji} ${npc.name}`, `<p class="adv-talk">“${thanks}”</p><p class="adv-big">🍬 +30　💎 +2</p>${extra}`, [["야호!", "gold", closeAdv]]);
  say(thanks);
}

/* ---------- 몬스터 사진 (도감·팀에 실제 모습) ---------- */
const thumbs = {}, thumbWait = {}, thumbQueue = [];
function wantThumb(img, id, st = 0, sh = false, shadow = false) {
  const key = [id, st, sh ? 1 : 0, shadow ? 1 : 0].join("_");
  if (thumbs[key]) { img.src = thumbs[key]; return; }
  if (!thumbWait[key]) { thumbWait[key] = []; thumbQueue.push({ key, id, st, sh, shadow }); }
  thumbWait[key].push(img);
}
function monImg(id, st, sh, shadow) {
  const img = new Image();
  img.className = "mon-img"; img.alt = "";
  wantThumb(img, id, st, sh, shadow);
  return img;
}
const heartsHtml = c => `<span class="hearts">${"❤️".repeat(heartsOf(c))}${"🤍".repeat(5 - heartsOf(c))}</span>`;
function fillMonGrid(grid, list, onPick, sub) {
  grid.innerHTML = "";
  list.slice().sort((a, b) => b.level - a.level || a.id - b.id).forEach(c => {
    const f = caughtForm(c), el = document.createElement("div");
    el.className = "dex-card caught" + (f.legendary ? " legendary" : "") + (c.id === gameState.activeId ? " active-team" : "");
    el.innerHTML = `<div class="dex-title">${TYPES[f.type].emoji} ${f.name}${c.sh ? " 🌈" : ""}</div><div class="dex-sub">Lv.${c.level} · 체력 ${c.hp}/${c.maxHp}</div>${sub ? sub(c) : ""}`;
    el.prepend(monImg(c.id, c.st, c.sh));
    el.onclick = () => onPick(c, el);
    grid.appendChild(el);
  });
}

/* ---------- 내 팀 ---------- */
const canEvolve = c => (c.st || 0) < maxStage(c.id) && c.level >= evoLv(c.id, c.st || 0) && adv().stones >= evoStone(c.id, c.st || 0);
function openTeamModal() {
  if (battle.link) { lkSwap(); return; }
  const inBattle = gameState.screen === "battle";
  if (inBattle && battle.phase !== "idle") return;
  sfx.tap();
  resetInput();
  $id("teamTitle").textContent = inBattle ? "🔁 누구로 바꿀까요?" : "🐾 내 몬스터 (누르면 돌볼 수 있어요)";
  fillMonGrid($id("teamGrid"), Object.values(gameState.caught), c => {
    if (!inBattle) { $id("teamModal").classList.add("hidden"); openCare(c.id); return; }
    if (c.hp <= 0) { showToast("이 친구는 지쳐서 쉬어야 해요."); return; }
    sfx.tap();
    $id("teamModal").classList.add("hidden");
    if (c.id !== gameState.activeId) sendOut(c, "가라");
  }, c => {
    if (inBattle) {
      const k = getMultiplier(MONSTER_MAP[c.id].type, battle.enemyForm.type);
      return `<div class="dex-tag ${k > 1.2 ? "good" : ""}">${c.hp <= 0 ? "💤 쉬는 중" : k > 1.2 ? "⭐ 아주 유리해요!" : k < 1 ? "조금 불리해요" : "골라도 좋아요"}</div>`;
    }
    return heartsHtml(c) + `<div class="dex-tag ${canEvolve(c) ? "good" : ""}">${canEvolve(c) ? "🧬 진화할 수 있어요!" : c.id === gameState.activeId ? "🚶 함께 걷는 중" : "돌보기"}</div>`;
  });
  $id("teamModal").classList.remove("hidden");
}

/* ---------- 도감 ---------- */
function openDexModal() {
  sfx.tap();
  resetInput();
  const grid = $id("dexGrid");
  grid.innerHTML = "";
  $id("dexModalTitle").textContent = `📖 몬스터 도감 (${getTotalCaughtCount()} / ${MONSTERS.length})`;
  $id("dexDetailBar").textContent = "카드를 누르면 소개를 볼 수 있어요!";
  for (const m of MONSTERS) {
    const c = gameState.caught[m.id], t = TYPES[m.type], out = isSpeciesOut(m.id), wave = NEW_WAVES[waveOf(m.id)], f = c ? caughtForm(c) : m;
    const el = document.createElement("div");
    el.className = `dex-card ${c ? "caught" : "unknown"} ${m.legendary ? "legendary" : ""} ${m.hidden ? "hiddenmon" : ""}`;
    const where = m.zone ? ZONES[m.zone].name : `${t.name} 구역`;
    const sub = c ? `${t.emoji} ${t.name}속성${m.legendary ? " ★전설" : ""}${m.hidden ? " ✨히든" : ""}${c.sh ? " 🌈" : ""}`
      : m.hidden ? "✨ 숨은 몬스터" : m.legendary ? (m.zone ? `전설 · ${where}` : "전설의 실루엣") : !out ? `모험 ${wave.min}분이 되면 나와요` : where;
    el.innerHTML = `<div class="dex-title">${m.id}. ${c ? f.name : "???"}</div><div class="dex-sub">${sub}</div>`;
    el.prepend(monImg(m.id, c ? c.st : 0, c && c.sh, !c));
    el.onclick = () => {
      sfx.tap();
      $id("dexDetailBar").textContent = c ? `${t.emoji} [${f.name}] ${m.desc} 필살기는 ${SIG[m.id][0]}!`
        : m.hidden ? `🔍 힌트: ${m.hint}`
        : m.zone ? `${where}에 살아요. 배지 ${ZONES[m.zone].need}개를 모으면 갈 수 있어요!`
        : !out ? `모험을 ${wave.min}분 하면 새 친구로 나타나요! (지금 ${Math.floor(gameState.playTime / 60)}분)`
        : `아직 못 잡았어요! ${m.legendary ? "일반 몬스터 10/20/30마리를 모으면 나타나요!" : `${t.name} 구역을 돌아다녀 봐요!`}`;
      if (c) say(`${f.name}. ${m.desc}`);
    };
    grid.appendChild(el);
  }
  $id("dexModal").classList.remove("hidden");
}
