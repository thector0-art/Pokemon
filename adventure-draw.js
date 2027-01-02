"use strict";
/* =========================================================
   몬스터 대모험 확장판 (3) 그림
   진화 장식, 옷, 마을 사람, 건물, 탐험 장소, 체육관, 내 방
   ========================================================= */
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// 짧게 쓰는 그리기: (모양, 부모 행렬, 위치, 크기, 색, {rx ry rz 회전, e 빛남, s 반짝임, a 투명도, m 방식})
const D = (g, m, x, y, z, sx, sy, sz, c, o = {}) => drawShape(g, makeMat(m, x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, sx, sy, sz), c, o.e || ZERO3, o.s === undefined ? 0.3 : o.s, o.a === undefined ? 1 : o.a, o.m || 0);
const glow = (m, x, y, z, r, c, a = 0.5) => drawShape("sphere", makeMat(m, x, y, z, 0, 0, 0, r, r, r), c, ZERO3, 0, a, 4);
const starMark = (m, x, y, z, s, c, e) => { D("rbox", m, x, y, z, s, s, s * 0.35, c, { rz: 0.785, e, s: 0.9 }); D("rbox", m, x, y, z, s, s, s * 0.35, c, { e, s: 0.9 }); };
const RAINBOW = [[1, 0.35, 0.35], [1, 0.65, 0.25], [1, 0.92, 0.35], [0.4, 0.85, 0.45], [0.35, 0.65, 1], [0.7, 0.45, 0.95]];
function drawHeart(x, y, z, s) {
  const c = [1, 0.38, 0.56], o = { e: [0.3, 0.06, 0.12], s: 0.8 }, m = rootMat(x, y, z, 0, s);
  D("sphere", m, -0.42, 0.3, 0, 0.62, 0.62, 0.4, c, o);
  D("sphere", m, 0.42, 0.3, 0, 0.62, 0.62, 0.4, c, o);
  D("cone", m, 0, 0.16, 0, 0.92, 1.2, 0.38, c, { e: o.e, s: 0.8, rx: Math.PI });
}

/* ---------- 빛과 하늘 ---------- */
function sceneUniforms(cam, env, fogNear, fogFar, time) {
  gl.uniform3fv(uLoc.uLightDir, [0.45, 0.85, 0.35]);
  gl.uniform3fv(uLoc.uCamPos, cam);
  gl.uniform3fv(uLoc.uFogColor, env.fog);
  gl.uniform3fv(uLoc.uSkyTop, env.top);
  gl.uniform3fv(uLoc.uSun, env.sun);
  gl.uniform3fv(uLoc.uAmb, env.amb);
  gl.uniform1f(uLoc.uNight, env.night || 0);
  gl.uniform1f(uLoc.uFogNear, fogNear);
  gl.uniform1f(uLoc.uFogFar, fogFar);
  gl.uniform1f(uLoc.uTime, time);
  uCache.shine = -1; uCache.alpha = -1; uCache.mode = -1;
}
// 지금 있는 곳과 시간에 맞는 하늘색·햇빛
function currentEnv() {
  const one = [1, 1, 1];
  if (gameState.screen === "title") return { fog: [0.70, 0.86, 0.98], top: [0.24, 0.55, 0.95], sun: one, amb: one, night: 0 };
  if (gameState.screen === "evo") return { fog: [0.16, 0.10, 0.34], top: [0.04, 0.03, 0.14], sun: one, amb: [0.9, 0.86, 1.1], night: 1 };
  if (gameState.screen === "room") return { fog: [0.96, 0.93, 0.88], top: [0.90, 0.88, 0.92], sun: one, amb: [1.05, 1.03, 1], night: 0 };
  if (gameState.screen === "care" || gameState.screen === "shop") {
    const c = gameState.screen === "care" ? TYPES[MONSTER_MAP[scene.id].type].color : [0.98, 0.70, 0.84];
    return { fog: lighten(c, 0.62), top: lighten(c, 0.25), sun: one, amb: one, night: 0 };
  }
  if (gameState.screen === "battle" && battle.gym) return { fog: [0.30, 0.26, 0.40], top: [0.2, 0.18, 0.3], sun: one, amb: one, night: 0 };
  const z = inZone();
  if (z) return { fog: z.fog, top: z.top, sun: z.sun, amb: z.amb, night: z.id === "cave" ? 0.6 : 0 };
  const { night, dusk } = dayPhase();
  let fog = [0.72, 0.88, 0.98];
  if (gameState.screen === "battle") { const g = BIOMES.find(v => v.id === battle.enemyForm.type).ground; fog = [g[0] * 0.3 + 0.55, g[1] * 0.3 + 0.6, g[2] * 0.3 + 0.66]; }
  fog = mix3(mix3(fog, [0.98, 0.66, 0.50], dusk * 0.85), [0.17, 0.20, 0.40], night);
  const top = mix3(mix3([0.24, 0.55, 0.95], [0.46, 0.34, 0.68], dusk * 0.8), [0.03, 0.05, 0.18], night);
  const sun = mix3(mix3(one, [1.12, 0.76, 0.52], dusk * 0.8), [0.42, 0.50, 0.82], night);
  return { fog, top, sun, amb: mix3(one, [0.58, 0.64, 0.96], night), night };
}

/* ---------- 몬스터 사진 찍기 ---------- */
const THUMB = 144;
let thumbFbo = null;
function makeThumbFbo() {
  thumbFbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, thumbFbo);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, THUMB, THUMB, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const rb = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, THUMB, THUMB);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
}
// 한 프레임에 두 장씩만 찍어서 도감을 열 때 멈추지 않게 한다
function processThumbs() {
  if (!gl || !thumbQueue.length) return;
  if (!thumbFbo) makeThumbFbo();
  gl.bindFramebuffer(gl.FRAMEBUFFER, thumbFbo);
  gl.viewport(0, 0, THUMB, THUMB);
  for (let n = 0; n < 2 && thumbQueue.length; n++) {
    const job = thumbQueue.shift(), f = formOf(job.id, job.st, job.sh);
    matPoolIdx = 0; transQueue.length = 0; lastMeshDrawn = null;
    const tall = f.bs[1] * 1.8 + (f.hs || 0) * 1.5 + 0.8, wide = Math.max(f.bs[0], f.bs[2]) * 2 + (f.wings ? 1.3 : 0.7), size = Math.max(tall, wide, 2.2);
    const cam = [size * 0.6, tall * 0.62 + 0.2, size * 1.7];
    M4.perspective(projMat, 0.62, 1, 0.3, 60);
    M4.lookAt(viewMat, cam, [0, tall * 0.46, 0], [0, 1, 0]);
    M4.multiply(vpMat, projMat, viewMat);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    sceneUniforms(cam, { fog: [1, 1, 1], top: [1, 1, 1], sun: [1, 1, 1], amb: [1, 1, 1] }, 50, 90, 1);
    drawMonster(Object.assign({}, f, { noShadow: true, aura: false }), 0, 0, 0, 0.15, 1.3, 1, job.shadow, 2);
    flushTransparent();
    const px = new Uint8Array(THUMB * THUMB * 4);
    gl.readPixels(0, 0, THUMB, THUMB, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const cv = document.createElement("canvas");
    cv.width = cv.height = THUMB;
    const cx = cv.getContext("2d"), im = cx.createImageData(THUMB, THUMB), row = THUMB * 4;
    for (let y = 0; y < THUMB; y++) im.data.set(px.subarray((THUMB - 1 - y) * row, (THUMB - y) * row), y * row);
    cx.putImageData(im, 0, 0);
    thumbs[job.key] = cv.toDataURL();
    thumbWait[job.key].forEach(i => { i.src = thumbs[job.key]; });
    delete thumbWait[job.key];
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, glCanvas.width, glCanvas.height);
}

/* ---------- 진화 장식: 목걸이 보석, 어깨 갑옷, 빙글빙글 도는 속성 구슬 ---------- */
function drawOrnament(mon, root, bodyM, time, detail) {
  const c = TYPES[mon.type].color, lc = lighten(c, 0.45), gold = [1, 0.84, 0.32], b = mon.bs;
  if (mon.orn && detail >= 1) {
    const head = mon.hs > 0, ny = head ? b[1] * 0.52 : -b[1] * 0.42, nr = head ? 0.84 : 0.92;
    D("ringThick", bodyM, 0, ny, head ? b[2] * 0.08 : 0, b[0] * nr, 0.5, b[2] * nr, gold, { s: 0.95, e: [0.12, 0.08, 0] });
    D("sphere", bodyM, 0, ny, b[2] * nr + 0.05, 0.13, 0.15, 0.09, lc, { s: 1, e: darken(c, 0.35) });
  }
  if (mon.orn === 2 && detail >= 1) {
    for (const s of [-1, 1]) {
      D("sphere", bodyM, s * b[0] * 0.86, b[1] * 0.46, 0, 0.24, 0.15, 0.26, gold, { s: 0.95 });
      D("cone", bodyM, s * b[0] * 0.95, b[1] * 0.52, 0, 0.1, 0.34, 0.1, lc, { rz: -s * 0.7, s: 0.9, e: darken(c, 0.2) });
    }
    for (let i = 0; i < 3; i++) {
      const a = time * 1.5 + i * 2.09, r = Math.max(b[0], b[2]) + 0.4, y = b[1] + Math.sin(time * 2 + i) * 0.3;
      D("sphere", root, Math.cos(a) * r, y, Math.sin(a) * r, 0.08, 0.08, 0.08, lc, { e: darken(c, 0.6) });
      glow(root, Math.cos(a) * r, y, Math.sin(a) * r, 0.26, c, 0.8);
    }
  }
  if (mon.shiny && detail >= 1) for (let i = 0; i < 3; i++) {
    const v = time * 0.7 + i / 3, u = v % 1, a = i * 2.4 + Math.floor(v) * 1.7;
    glow(root, Math.cos(a) * b[0] * 1.1, 0.4 + u * 1.5, Math.sin(a) * b[2] * 1.1, 0.16, RAINBOW[(i * 2 + Math.floor(time)) % 6], Math.sin(u * 3.14));
  }
}

/* ---------- 입은 옷 ---------- */
const HAT_DRAW = {
  h_cap(H) { const r = [0.92, 0.22, 0.24]; H("sphere", 0, 0.2, -0.02, 0.42, 0.27, 0.42, r); H("sphere", 0, 0.2, 0.36, 0.3, 0.05, 0.26, darken(r, 0.85)); H("sphere", 0, 0.46, -0.02, 0.05, 0.04, 0.05, [1, 1, 1]); H("sphere", 0, 0.3, 0.33, 0.1, 0.1, 0.05, [1, 0.95, 0.9]); },
  h_party(H) { H("cone", 0, 0.28, 0, 0.27, 0.62, 0.27, [0.98, 0.42, 0.66]); for (let i = 0; i < 5; i++) { const r = 0.24 - i * 0.035; H("sphere", Math.sin(i * 2.4) * r, 0.36 + i * 0.09, Math.cos(i * 2.4) * r, 0.045, 0.045, 0.045, RAINBOW[(i + 1) % 6]); } H("sphere", 0, 0.92, 0, 0.09, 0.09, 0.09, [1, 0.92, 0.4], { e: [0.2, 0.15, 0] }); },
  h_straw(H) { H("cyl", 0, 0.24, 0, 0.62, 0.04, 0.62, [0.94, 0.80, 0.46]); H("sphere", 0, 0.26, 0, 0.38, 0.26, 0.38, [0.96, 0.84, 0.52]); H("cyl", 0, 0.3, 0, 0.39, 0.08, 0.39, [0.90, 0.32, 0.36]); },
  h_bunny(H, t) { for (const s of [-1, 1]) { const rz = -s * 0.14 + Math.sin(t * 3) * 0.05; H("sphere", s * 0.17, 0.62, 0, 0.1, 0.32, 0.07, [1, 1, 1], { rz }); H("sphere", s * 0.17, 0.61, 0.045, 0.055, 0.24, 0.04, [1, 0.7, 0.78], { rz }); } },
  h_cat(H) { for (const s of [-1, 1]) { H("cone", s * 0.23, 0.28, 0, 0.14, 0.32, 0.1, [0.96, 0.66, 0.30], { rz: -s * 0.25 }); H("cone", s * 0.23, 0.29, 0.06, 0.08, 0.2, 0.06, [1, 0.76, 0.82], { rz: -s * 0.25 }); } },
  h_flower(H) { for (let i = 0; i < 8; i++) { const x = Math.sin(i * 0.785), z = Math.cos(i * 0.785); H("sphere", x * 0.37, 0.24, z * 0.37, 0.1, 0.09, 0.1, [[1, 0.5, 0.66], [1, 0.9, 0.4], [0.72, 0.6, 1]][i % 3]); H("sphere", x * 0.45, 0.25, z * 0.45, 0.04, 0.04, 0.04, [1, 0.96, 0.8]); } },
  h_wizard(H) { const v = [0.34, 0.22, 0.66]; H("cyl", 0, 0.24, 0, 0.6, 0.04, 0.6, v); H("cone", 0, 0.24, 0, 0.36, 0.84, 0.36, v, { rx: -0.12 }); H("cyl", 0, 0.31, 0, 0.37, 0.08, 0.37, [1, 0.84, 0.3]); H("rbox", 0.1, 0.55, 0.22, 0.1, 0.1, 0.05, [1, 0.92, 0.4], { rz: 0.78, e: [0.3, 0.25, 0] }); },
  h_pirate(H) { const k = [0.14, 0.14, 0.18]; H("sphere", 0, 0.26, 0, 0.42, 0.26, 0.38, k); H("sphere", 0, 0.32, 0.26, 0.56, 0.2, 0.1, k); H("sphere", 0, 0.34, 0.36, 0.1, 0.1, 0.04, [1, 1, 1]); H("ringThick", 0, 0.26, 0, 0.44, 0.3, 0.42, [1, 0.82, 0.3], { s: 0.9 }); },
  h_dino(H) { const g = [0.40, 0.76, 0.42]; H("sphere", 0, 0.18, -0.06, 0.45, 0.34, 0.42, g); H("sphere", 0, 0.42, 0.18, 0.24, 0.13, 0.26, g); for (const s of [-1, 1]) { H("sphere", s * 0.15, 0.52, 0.2, 0.08, 0.09, 0.07, [1, 1, 1]); H("sphere", s * 0.15, 0.53, 0.26, 0.04, 0.05, 0.03, [0.1, 0.1, 0.12]); } for (let i = 0; i < 3; i++) H("cone", 0, 0.46 - i * 0.16, -0.2 - i * 0.13, 0.08, 0.18, 0.1, [1, 0.72, 0.3], { rx: -0.6 - i * 0.4 }); },
  h_crown(H) { const g = [1, 0.80, 0.22], o = { s: 0.95, e: [0.18, 0.12, 0] }; H("cyl", 0, 0.38, 0, 0.3, 0.14, 0.3, g, o); for (let i = 0; i < 6; i++) { const x = Math.sin(i * 1.047), z = Math.cos(i * 1.047); H("cone", x * 0.26, 0.42, z * 0.26, 0.08, 0.2, 0.08, g, o); H("sphere", x * 0.3, 0.38, z * 0.3, 0.045, 0.045, 0.045, RAINBOW[i], { s: 1 }); } }
};
function drawCape(B, t, c) {
  for (let i = 0; i < 4; i++) B("rbox", 0, 0.2 - i * 0.2, -0.3 - i * 0.055 - Math.sin(t * 4 - i) * 0.03, 0.56 + i * 0.09, 0.26, 0.06, darken(c, 1 - i * 0.04), { rx: 0.24, s: 0.4 });
  B("ringThick", 0, 0.32, 0, 0.27, 0.3, 0.25, [1, 0.84, 0.3], { s: 0.9 });
}
const BACK_DRAW = {
  b_red(B, t) { drawCape(B, t, [0.90, 0.18, 0.22]); },
  b_star(B, t) { drawCape(B, t, [0.24, 0.20, 0.56]); for (let i = 0; i < 6; i++) B("sphere", Math.sin(i * 2.3) * 0.24, 0.16 - i * 0.1, -0.37 - i * 0.03, 0.03, 0.03, 0.02, [1, 0.95, 0.6], { e: [0.6, 0.5, 0.2] }); },
  b_balloon(B, t) { for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.3, y = 1.5 + (i % 2) * 0.28 + Math.sin(t * 1.6 + i) * 0.06; B("capsule", x * 0.5, y * 0.5 + 0.1, -0.34, 0.012, y * 0.95, 0.012, [0.9, 0.9, 0.9]); B("sphere", x, y, -0.34, 0.2, 0.25, 0.2, RAINBOW[[0, 2, 3, 4][i]], { s: 0.9 }); } },
  b_shell(B) { B("sphere", 0, 0, -0.26, 0.42, 0.46, 0.24, [0.36, 0.62, 0.34]); B("ringThick", 0, 0, -0.24, 0.42, 0.5, 0.46, [0.92, 0.82, 0.56], { rx: 1.57 }); for (let i = 0; i < 5; i++) B("sphere", Math.cos(i * 1.257) * 0.22, Math.sin(i * 1.257) * 0.24, -0.43, 0.09, 0.09, 0.04, [0.26, 0.50, 0.26]); },
  b_angel(B, t) { const f = Math.sin(t * 5) * 0.12; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) B("sphere", s * (0.32 + i * 0.13), 0.24 + i * 0.05 - (i === 3 ? 0.06 : 0), -0.3, 0.13, 0.32 - i * 0.045, 0.06, [1, 1, 1], { rz: -s * (0.35 + i * 0.22 + f), e: [0.1, 0.1, 0.12] }); },
  b_fairy(B, t) { const f = Math.sin(t * 5) * 0.24; for (const s of [-1, 1]) { B("sphere", s * 0.42, 0.3, -0.3, 0.32, 0.4, 0.04, [0.98, 0.56, 0.86], { rz: -s * 0.6, ry: s * (0.3 + f), a: 0.85, s: 0.9 }); B("sphere", s * 0.34, -0.16, -0.3, 0.22, 0.28, 0.04, [0.56, 0.76, 1], { rz: s * 0.6, ry: s * (0.3 + f), a: 0.85, s: 0.9 }); } },
  b_jet(B, t) { for (const s of [-1, 1]) { B("capsule", s * 0.16, 0.02, -0.36, 0.14, 0.7, 0.14, [0.92, 0.94, 0.98], { s: 0.9 }); B("cone", s * 0.16, 0.3, -0.36, 0.13, 0.26, 0.13, [0.95, 0.3, 0.3], { s: 0.8 }); B("cone", s * 0.16, -0.34, -0.36, 0.1, 0.35 + Math.sin(t * 30 + s) * 0.08, 0.1, [1, 0.7, 0.2], { rx: Math.PI, e: [0.5, 0.3, 0], m: 4, a: 0.9 }); } }
};
function drawWear(head, torso, wear, t) {
  if (HAT_DRAW[wear.hat]) HAT_DRAW[wear.hat]((g, x, y, z, ...r) => D(g, head, x, y + 0.03, z, ...r), t);
  if (BACK_DRAW[wear.back]) BACK_DRAW[wear.back]((g, ...r) => D(g, torso, ...r), t);
}

/* ---------- 마을 사람·관장 ---------- */
function drawPerson(look, x, y, z, rot, t, s = 1, seed = 0) {
  drawBlobShadow(x, y, z, 0.6 * s);
  const r = rootMat(x, y, z, rot, s), H = look.hair;
  for (const k of [-1, 1]) { D("capsule", r, k * 0.17, 0.36, 0, 0.13, 0.6, 0.13, look.bottom); D("rbox", r, k * 0.17, 0.08, 0.06, 0.24, 0.16, 0.36, darken(look.bottom, 0.55)); }
  const b = makeMat(r, 0, 0.98 + Math.sin(t * 2.2 + seed) * 0.02, 0, 0, 0, 0, 1, 1, 1);
  D("rbox", b, 0, 0, 0, 0.66, 0.72, 0.46, look.top);
  D("rbox", b, 0, -0.3, 0, 0.68, 0.12, 0.48, darken(look.top, 0.82));
  D("rbox", b, 0, 0.3, 0.12, 0.3, 0.1, 0.26, lighten(look.top, 0.5));
  if (look.cape) for (let i = 0; i < 4; i++) D("rbox", b, 0, 0.2 - i * 0.24, -0.3 - i * 0.05, 0.62 + i * 0.1, 0.3, 0.06, look.cape, { rx: 0.2 });
  for (const k of [-1, 1]) {
    const a = makeMat(b, k * 0.42, 0.22, 0, 0, 0, k > 0 ? 0.25 : -0.25, 1, 1, 1);
    D("capsule", a, 0, -0.2, 0, 0.11, 0.44, 0.11, look.top); D("sphere", a, 0, -0.45, 0, 0.115, 0.115, 0.115, SKIN);
  }
  const h = makeMat(b, 0, 0.68, 0, 0, Math.sin(t * 0.9 + seed) * 0.12, 0, 1.12, 1.12, 1.12), bl = blinkAt(t, seed + 2);
  D("sphere", h, 0, 0, 0, 0.36, 0.355, 0.35, SKIN, { s: 0.15 });
  for (const k of [-1, 1]) { drawEye(h, k * 0.13, 0.03, 0.29, 0.8, [0.3, 0.2, 0.14], bl, 1); D("sphere", h, k * 0.21, -0.07, 0.27, 0.07, 0.04, 0.035, CHEEK); }
  drawSmile(h, 0, -0.12, 0.318, 0.065);
  D("sphere", h, 0, 0.1, -0.06, 0.385, 0.35, 0.36, H);
  D("sphere", h, 0, 0.22, 0.12, 0.33, 0.17, 0.24, H);
  if (look.style === "bun") D("sphere", h, 0, 0.44, -0.12, 0.17, 0.16, 0.17, H);
  if (look.style === "long") { D("sphere", h, 0, -0.16, -0.18, 0.36, 0.42, 0.22, H); for (const k of [-1, 1]) D("capsule", h, k * 0.34, -0.14, 0.02, 0.09, 0.5, 0.11, H); }
  if (look.style === "spiky") for (let i = 0; i < 7; i++) { const a = i * 0.9 - 2.7; D("cone", h, Math.sin(a) * 0.22, 0.28, Math.cos(a) * 0.16 - 0.02, 0.12, 0.28, 0.12, H, { rz: -Math.sin(a) * 0.7, rx: Math.cos(a) * 0.5 }); }
  if (look.beard) D("sphere", h, 0, -0.22, 0.2, 0.2, 0.11, 0.14, H);
  if (look.glasses) for (const k of [-1, 1]) D("ringThick", h, k * 0.135, 0.03, 0.36, 0.11, 0.1, 0.11, [0.2, 0.2, 0.26], { rx: Math.PI / 2 });
  if (look.hat === "chef") { D("cyl", h, 0, 0.36, 0, 0.3, 0.2, 0.3, [1, 1, 1]); D("sphere", h, 0, 0.54, 0, 0.38, 0.2, 0.38, [1, 1, 1]); }
  if (look.hat === "straw") { D("cyl", h, 0, 0.26, 0, 0.62, 0.04, 0.62, [0.94, 0.80, 0.46]); D("sphere", h, 0, 0.28, 0, 0.36, 0.24, 0.36, [0.96, 0.84, 0.52]); }
  if (look.hat === "cap") { D("sphere", h, 0, 0.2, -0.02, 0.41, 0.26, 0.41, [0.24, 0.62, 0.92]); D("sphere", h, 0, 0.2, 0.34, 0.28, 0.05, 0.24, [0.18, 0.50, 0.80]); }
  if (look.hat === "beret") D("sphere", h, 0.08, 0.34, -0.02, 0.42, 0.14, 0.38, [0.82, 0.24, 0.34], { rz: -0.2 });
  if (look.hat === "leaf") { D("sphere", h, 0, 0.44, 0, 0.12, 0.05, 0.26, [0.36, 0.80, 0.36], { rx: -0.5 }); D("sphere", h, 0.14, 0.42, 0.06, 0.16, 0.05, 0.09, [0.46, 0.88, 0.42], { rz: 0.4 }); }
  if (look.hat === "crown") { D("cyl", h, 0, 0.42, 0, 0.24, 0.1, 0.24, [1, 0.82, 0.3], { s: 0.95 }); for (let i = 0; i < 5; i++) D("cone", h, Math.sin(i * 1.257) * 0.2, 0.44, Math.cos(i * 1.257) * 0.2, 0.06, 0.16, 0.06, [1, 0.82, 0.3], { s: 0.95 }); }
}

/* ---------- 새 건물·장식 ---------- */
const nightLit = () => dayPhase().night * 0.6;
const ADV_PROP = {
  npcBody() {},
  home(p, t) {
    const m = rootMat(p.x, 0, p.z, 0, 1), lit = nightLit(), wall = [1, 0.95, 0.82];
    drawBlobShadow(p.x, 0, p.z, 3.2, 0.26);
    D("rbox", m, 0, 1.15, 0, 3.6, 2.4, 2.8, wall); D("rbox", m, 0, 0.15, 0, 3.8, 0.4, 3.0, [0.70, 0.62, 0.58]);
    for (const s of [-1, 1]) D("rbox", m, s * 0.98, 2.75, 0, 2.5, 0.22, 3.3, [0.26, 0.56, 0.86], { rz: -s * 0.62, s: 0.4 });
    D("rbox", m, 0, 2.5, 1.28, 1.6, 1.0, 0.2, wall); D("rbox", m, 1.1, 3.3, -0.5, 0.45, 1.1, 0.45, [0.82, 0.46, 0.38]);
    for (let i = 0; i < 3; i++) { const u = (t * 0.25 + i / 3) % 1, r = 0.18 + u * 0.3; D("sphere", m, 1.1 + u * 0.5, 4 + u * 1.6, -0.5, r, r, r, [1, 1, 1], { a: 0.5 * (1 - u) }); }
    D("rbox", m, 0, 0.85, 1.42, 0.95, 1.6, 0.16, [0.90, 0.42, 0.34]); D("sphere", m, 0.28, 0.85, 1.53, 0.07, 0.07, 0.07, [1, 0.86, 0.3], { s: 0.9 });
    for (const s of [-1, 1]) {
      D("rbox", m, s * 1.15, 1.3, 1.4, 0.76, 0.76, 0.14, [1, 1, 1]); D("rbox", m, s * 1.15, 1.3, 1.44, 0.6, 0.6, 0.14, [0.62, 0.88, 1], { s: 0.95, e: [0.1 + lit, 0.12 + lit * 0.8, 0.14 + lit * 0.2] });
      D("rbox", m, s * 1.15, 0.82, 1.5, 0.8, 0.2, 0.24, [0.60, 0.42, 0.28]);
      for (let i = -1; i < 2; i++) D("sphere", m, s * 1.15 + i * 0.24, 0.98, 1.52, 0.1, 0.1, 0.1, RAINBOW[(i + 6) % 6]);
    }
    D("sphere", m, 0, 2.62, 1.42, 0.24, 0.22, 0.08, [1, 0.45, 0.56], { e: [0.15, 0.03, 0.06] });
  },
  shop(p, t) {
    const m = rootMat(p.x, 0, p.z, 0, 1), lit = nightLit();
    drawBlobShadow(p.x, 0, p.z, 3.2, 0.26);
    D("rbox", m, 0, 1.3, 0, 3.6, 2.7, 2.8, [1, 0.84, 0.90]); D("rbox", m, 0, 2.75, 0, 3.8, 0.3, 3.0, [0.86, 0.36, 0.60]);
    for (let i = 0; i < 6; i++) D("rbox", m, -1.5 + i * 0.6, 2.08, 1.72, 0.58, 0.14, 0.9, i % 2 ? [1, 1, 1] : [0.96, 0.42, 0.66], { rx: 0.42 });
    D("rbox", m, 0, 0.8, 1.42, 0.9, 1.5, 0.14, [0.46, 0.28, 0.52]); D("rbox", m, 0, 0.95, 1.47, 0.66, 1.0, 0.12, [0.70, 0.92, 1], { s: 0.95 });
    for (const s of [-1, 1]) { D("rbox", m, s * 1.18, 1.05, 1.42, 0.86, 1.1, 0.14, [0.72, 0.92, 1], { s: 0.95, e: [0.08 + lit, 0.1 + lit * 0.8, 0.12] }); D("cone", m, s * 1.18, 0.62, 1.52, 0.24, 0.6, 0.1, s > 0 ? [1, 0.8, 0.3] : [0.5, 0.7, 1]); D("sphere", m, s * 1.18, 1.26, 1.52, 0.1, 0.1, 0.06, SKIN); }
    const h = makeMat(m, 0, 3.6 + Math.sin(t * 2) * 0.1, 0.6, 0, Math.sin(t * 1.2) * 0.5, 0, 1, 1, 1);
    D("rbox", h, 0, 0, 0, 0.9, 0.8, 0.4, [1, 0.62, 0.30], { s: 0.6 }); D("ringThick", h, 0, 0.42, 0, 0.22, 0.24, 0.26, [0.90, 0.46, 0.2], { rx: 1.57 }); starMark(h, 0, 0, 0.22, 0.28, [1, 0.95, 0.5], [0.25, 0.2, 0]);
  },
  gym(p, t) {
    const c = TYPES[p.type].color, m = rootMat(p.x, 0, p.z, 0, 1), dk = darken(c, 0.72);
    drawBlobShadow(p.x, 0, p.z, 4.6, 0.3);
    D("cyl", m, 0, 0.2, 0, 4.1, 0.4, 4.1, [0.88, 0.86, 0.84]); D("cyl", m, 0, 0.46, 0, 3.7, 0.2, 3.7, [0.96, 0.95, 0.93]);
    D("cyl", m, 0, 1.8, -0.2, 2.9, 2.6, 2.9, lighten(c, 0.6)); D("sphere", m, 0, 3.1, -0.2, 3.05, 1.7, 3.05, c, { s: 0.75 }); D("ringThick", m, 0, 3.1, -0.2, 3.0, 1.6, 3.0, [1, 0.88, 0.5], { s: 0.9 });
    for (let i = 0; i < 5; i++) { const a = i * 0.785, x = Math.cos(a) * 3.3, z = Math.sin(a) * 3.3; if (i === 2) continue; D("capsule", m, x, 1.7, z, 0.24, 2.6, 0.24, [1, 0.98, 0.95], { s: 0.5 }); D("sphere", m, x, 3.1, z, 0.3, 0.26, 0.3, dk, { s: 0.7 }); }
    D("rbox", m, 0, 1.35, 2.64, 1.5, 1.9, 0.24, [0.98, 0.90, 0.62], { s: 0.6 }); D("rbox", m, 0, 1.3, 2.74, 1.2, 1.7, 0.16, dk, { s: 0.4 });
    const e = makeMat(m, 0, 5.6 + Math.sin(t * 2) * 0.14, -0.2, 0, t * 0.9, 0, 1, 1, 1);
    D("sphere", e, 0, 0, 0, 0.52, 0.52, 0.52, lighten(c, 0.2), { s: 1, e: darken(c, 0.45) }); D("ringThick", e, 0, 0, 0, 0.8, 0.8, 0.8, [1, 0.88, 0.5], { rx: 0.5, s: 0.95 }); glow(e, 0, 0, 0, 1.25, c, 0.55);
    for (const s of [-1, 1]) { D("capsule", m, s * 2.7, 2.2, 3.1, 0.07, 4.2, 0.07, [0.9, 0.9, 0.92]); D("rbox", m, s * 2.7 - 0.46, 3.6 + Math.sin(t * 3 + s) * 0.03, 3.1, 0.86, 0.9, 0.06, c, { ry: Math.sin(t * 3 + s) * 0.2 }); }
    if (adv().badges[p.type]) { starMark(m, 0, 2.75, 2.95, 0.5, [1, 0.86, 0.26], [0.3, 0.22, 0]); glow(m, 0, 2.75, 3, 0.7, [1, 0.88, 0.4], 0.5); }
  },
  gate(p, t) {
    const m = rootMat(p.x, 0, p.z, 0, 1), col = { cave: [0.62, 0.42, 1], sea: [0.25, 0.80, 1], sky: [1, 0.80, 0.5] }[p.zone], stone = { cave: [0.42, 0.38, 0.52], sea: [1, 0.58, 0.50], sky: [0.98, 0.98, 1] }[p.zone];
    drawBlobShadow(p.x, 0, p.z, 3, 0.3);
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI, s = 0.62 + (i % 3) * 0.1; D(p.zone === "cave" ? "rockLump" : "sphere", m, Math.cos(a) * 2, 0.3 + Math.sin(a) * 2.6, 0, s, s, s * 0.9, i % 2 ? stone : lighten(stone, 0.18), { ry: i }); }
    if (p.zone === "cave") for (const s of [-1, 1]) { D("cone", m, s * 2.7, 0, 0.5, 0.4, 1.8, 0.4, [0.60, 0.95, 1], { s: 0.95, rz: -s * 0.2, e: [0.1, 0.25, 0.3] }); D("cone", m, s * 3.2, 0, 0.1, 0.28, 1.1, 0.28, [0.86, 0.60, 1], { s: 0.95, rz: -s * 0.4, e: [0.2, 0.1, 0.3] }); }
    if (badgeCount() >= ZONES[p.zone].need) {
      for (let i = 0; i < 4; i++) D("ring", m, 0, 1.5, 0.05 * i, 1.6 - i * 0.36, 2, 1.9 - i * 0.42, col, { rx: Math.PI / 2, m: 4, a: 0.55 + 0.3 * Math.sin(t * 4 - i) });
      glow(m, 0, 1.5, 0, 1.8, col, 0.6);
      for (let i = 0; i < 5; i++) { const u = (t * 0.4 + i / 5) % 1; glow(m, Math.sin(i * 2.1 + t) * 1.4, u * 3.2, 0.4, 0.16, lighten(col, 0.4), Math.sin(u * 3.14)); }
    } else { D("rbox", m, 0, 1.3, 0.2, 1.1, 0.95, 0.4, [0.98, 0.78, 0.28], { s: 0.9 }); D("ringThick", m, 0, 1.9, 0.2, 0.36, 0.5, 0.42, [0.76, 0.78, 0.84], { rx: Math.PI / 2, s: 0.9 }); D("sphere", m, 0, 1.3, 0.42, 0.12, 0.16, 0.06, [0.3, 0.2, 0.1]); }
  },
  exit(p, t) {
    const m = rootMat(p.x, 0, p.z, 0, 1), w = [0.96, 0.92, 0.84];
    for (const s of [-1, 1]) { D("capsule", m, s * 1.5, 1.4, 0, 0.26, 2.9, 0.26, w); D("sphere", m, s * 1.5, 2.9, 0, 0.36, 0.36, 0.36, [1, 0.86, 0.4], { e: [0.4, 0.3, 0.05] }); }
    D("rbox", m, 0, 2.7, 0, 3.0, 0.4, 0.36, w);
    glow(m, 0, 1.2, 0, 1.3, [1, 0.95, 0.7], 0.5 + Math.sin(t * 3) * 0.12);
  },
  gem(p, t, s) {
    const c = [[0.55, 0.90, 1], [0.86, 0.56, 1], [1, 0.62, 0.82], [0.60, 1, 0.76]][(p.colIdx >> 1) % 4], e = darken(c, 0.22 + Math.sin(t * 2 + p.x) * 0.08), m = rootMat(p.x, 0, p.z, p.rot, s);
    drawBlobShadow(p.x, 0, p.z, 1.3 * s, 0.3);
    D("cone", m, 0, -0.1, 0, 0.5, 3.0, 0.5, c, { s: 1, e }); D("cone", m, 0.55, -0.1, 0.2, 0.34, 1.9, 0.34, lighten(c, 0.2), { s: 1, e, rz: -0.35 }); D("cone", m, -0.5, -0.1, 0.1, 0.3, 1.5, 0.3, c, { s: 1, e, rz: 0.42 }); D("cone", m, 0.05, -0.1, 0.5, 0.24, 1.1, 0.24, lighten(c, 0.3), { s: 1, e, rx: 0.4 });
    glow(m, 0, 1, 0, 1.6, c, 0.3);
  },
  spike(p, t, s) { const m = rootMat(p.x, 0, p.z, p.rot, s); drawBlobShadow(p.x, 0, p.z, 1.2 * s, 0.3); D("cone", m, 0, 0, 0, 0.9, 3.4, 0.9, [0.40, 0.36, 0.50]); D("cone", m, 0.8, 0, 0.3, 0.55, 1.7, 0.55, [0.46, 0.42, 0.56]); },
  glowshroom(p, t, s) {
    const m = rootMat(p.x, 0, p.z, p.rot, s), c = p.colIdx % 8 > 3 ? [0.40, 1, 0.80] : [0.50, 0.70, 1];
    for (let i = 0; i < 3; i++) { const k = i ? 0.5 : 0, x = Math.cos(i * 2.1) * k, z = Math.sin(i * 2.1) * k, h = 1.1 - i * 0.28, r = 0.42 - i * 0.08; D("capsule", m, x, h * 0.5, z, 0.1, h, 0.1, [0.9, 0.95, 1]); D("sphere", m, x, h, z, r, 0.24, r, c, { e: darken(c, 0.4) }); }
    glow(m, 0, 1, 0, 1.1, c, 0.4);
  },
  rockwall(p, t, s) { D("rockLump", IDENT, p.x, 1.6 * s, p.z, 2.8 * s, 3.4 * s, 2.6 * s, p.col, { ry: p.rot, s: 0.15 }); },
  coral(p, t, s) {
    const c = [[1, 0.46, 0.52], [1, 0.68, 0.36], [0.86, 0.46, 0.92]][p.colIdx % 3], m = rootMat(p.x, 0, p.z, p.rot, s);
    drawBlobShadow(p.x, 0, p.z, 1.2 * s, 0.22);
    D("capsule", m, 0, 0.7, 0, 0.22, 1.6, 0.22, c);
    for (let i = 0; i < 5; i++) { const x = Math.cos(i * 1.257), z = Math.sin(i * 1.257), h = 0.7 + (i % 3) * 0.3; D("capsule", m, x * 0.36, h, z * 0.36, 0.14, 1.0, 0.14, lighten(c, i % 2 ? 0.2 : 0), { rz: -x * 0.7, rx: z * 0.7 }); D("sphere", m, x * 0.72, h + 0.42, z * 0.72, 0.18, 0.18, 0.18, lighten(c, 0.35)); }
  },
  weed(p, t, s) { const m = rootMat(p.x, 0, p.z, p.rot, s); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) D("sphere", m, (i - 1.5) * 0.34 + Math.sin(t * 1.4 + j * 0.8 + i + p.x) * 0.1 * j, 0.36 + j * 0.62, (i % 2) * 0.3, 0.16, 0.42, 0.08, [0.16 + j * 0.05, 0.60 + j * 0.08, 0.40]); },
  clam(p, t, s) {
    const m = rootMat(p.x, 0, p.z, 0, s), o = 0.35 + Math.sin(t + p.x) * 0.2;
    drawBlobShadow(p.x, 0, p.z, 1.1 * s, 0.2);
    D("sphere", m, 0, 0.2, 0, 0.9, 0.3, 0.75, [0.96, 0.80, 0.90]); D("sphere", m, 0, 0.5, 0.15, 0.24, 0.24, 0.24, [1, 1, 0.98], { s: 1, e: [0.2, 0.2, 0.2] }); D("sphere", m, 0, 0.5 + o * 0.5, -0.4, 0.9, 0.24, 0.75, [0.86, 0.62, 0.86], { rx: -0.5 - o });
  },
  column(p, t, s) { const m = rootMat(p.x, 0, p.z, p.rot, s); drawBlobShadow(p.x, 0, p.z, 1.1 * s, 0.22); D("cyl", m, 0, 0.16, 0, 0.8, 0.32, 0.8, [0.96, 0.94, 0.98]); D("capsule", m, 0, 1.7, 0, 0.44, 3.0, 0.44, [1, 0.99, 1], { s: 0.5 }); D("cyl", m, 0, 3.2, 0, 0.7, 0.26, 0.7, [1, 0.88, 0.56], { s: 0.8 }); starMark(m, 0, 3.8 + Math.sin(t * 2 + p.x) * 0.1, 0, 0.4, [1, 0.92, 0.45], [0.4, 0.32, 0.05]); },
  puff(p, t, s) { D("cloud", IDENT, p.x, 0.6 * s + Math.sin(t + p.x) * 0.08, p.z, 0.5 * s, 0.5 * s, 0.5 * s, [1, 1, 1], { e: [0.1, 0.1, 0.12], ry: p.rot }); },
  bow(p) { RAINBOW.forEach((c, i) => D("ring", IDENT, p.x, -1, p.z, 15 - i * 0.8, 6, 15 - i * 0.8, c, { rx: Math.PI / 2, a: 0.75, e: darken(c, 0.3) })); },
  tree2(p, t, s) { drawProp({ kind: "tree", x: p.x, z: p.z, scale: s, rot: p.rot, colIdx: 1 }, t); }
};
// 멀리 있는 것은 덜 촘촘한 모양으로 그려서 느린 기기를 돕는다
function lowWhen(cond, fn) {
  const prev = lowDetail;
  lowDetail = prev || cond;
  fn();
  lowDetail = prev;
}
function drawAdvProp(p, t, s) {
  const far = Math.hypot(p.x - gameState.player.x, p.z - gameState.player.z) > QUALITY[quality].nearDist * 0.8;
  lowWhen(gameState.screen === "field" && far, () => ADV_PROP[p.kind](p, t, s));
}
const ZONE_KINDS = { cave: ["gem", "spike", "gem", "glowshroom"], sea: ["coral", "weed", "coral", "clam"], sky: ["column", "puff", "tree2", "puff"] };
const SOLID_R = { gem: 0.9, spike: 1.1, coral: 0.9, clam: 1, column: 0.8, tree2: 1.1 };
function buildZoneProps(z) {
  const rnd = seededRand({ cave: 77, sea: 191, sky: 307 }[z.id]);
  for (let i = 0; i < 44; i++) {
    const p = polar(6 + rnd() * (z.R - 9), rnd() * 6.28), kind = ZONE_KINDS[z.id][i % 4], s = 0.8 + rnd() * 0.5, rot = rnd() * 6.28;
    // 입구, 보물 상자, 챔피언 자리는 비워 둔다
    const chest = [0, 1, 2].some(k => { const c = polar(z.R - 6, 2.6 + k * 1.6); return Math.hypot(c.x - p.x, c.z - p.z) < 3; });
    if (chest || Math.hypot(p.x, p.z - (z.R - 6)) < 5.5 || (z.id === "sky" && Math.hypot(p.x, p.z + 13) < 7) || worldProps.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 3.4)) continue;
    worldProps.push({ kind, x: p.x, z: p.z, r: (SOLID_R[kind] || 0.4) * s, solid: !!SOLID_R[kind], scale: s, rot, colIdx: i });
  }
  if (z.id === "sky") {
    for (let i = 0; i < 18; i++) { const p = polar(z.R + 3 + rnd() * 9, i * 0.349); if (p.z < 14) worldProps.push({ kind: "puff", x: p.x, z: p.z, r: 1, scale: 2 + rnd() * 1.6, rot: rnd() * 6 }); }
    worldProps.push({ kind: "bow", x: 0, z: -36, r: 20 });
  } else for (let i = 0; i < 26; i++) {
    const p = polar(z.R + 2.4, (i / 26) * 6.283);
    if (p.z < 16) worldProps.push({ kind: "rockwall", x: p.x, z: p.z, r: 1, scale: 0.8 + rnd() * 0.5, rot: rnd() * 6, col: z.id === "cave" ? [0.30, 0.26, 0.42] : [0.30, 0.50, 0.56] });
  }
  worldProps.push({ kind: "exit", x: 0, z: z.R - 3, r: 1 });
}
// 마을 건물, 체육관, 탐험 문을 놓고 겹치거나 앞을 가리는 바위·나무는 치운다
function addAdvProps() {
  const keep = [{ kind: "home", x: -7.6, z: -3.4, r: 2.2 }, { kind: "shop", x: 7.6, z: -3.4, r: 2.2 }];
  for (const t in GYMS) keep.push(Object.assign({ kind: "gym", type: t, r: 3.2 }, gymPos(t)));
  for (const z in ZONES) keep.push(Object.assign({ kind: "gate", zone: z, r: 1.4 }, polar(...ZONES[z].out)));
  for (let i = worldProps.length - 1; i >= 0; i--) {
    const w = worldProps[i];
    if (w.kind !== "healHouse" && keep.some(k => Math.hypot(k.x - w.x, k.z - w.z) < k.r + 4 || (Math.abs(k.x - w.x) < 3.4 && w.z > k.z && w.z < k.z + 10))) worldProps.splice(i, 1);
  }
  keep.forEach(k => worldProps.push(Object.assign(k, { solid: true })));
  for (const n of NPCS) worldProps.push({ kind: "npcBody", x: n.x, z: n.z, r: 0.35, solid: true });
}

/* ---------- 들판에 있는 것들 ---------- */
const PICK_DRAW = {
  candy(m, k) { const c = RAINBOW[Math.abs(Math.floor(k.x * 3)) % 6]; D("sphere", m, 0, 0, 0, 0.24, 0.24, 0.24, c, { s: 1 }); for (const s of [-1, 1]) D("cone", m, s * 0.46, 0, 0, 0.16, 0.26, 0.06, lighten(c, 0.4), { rz: s * Math.PI / 2 }); D("ringThick", m, 0, 0, 0, 0.23, 0.2, 0.23, [1, 1, 1], { rx: 0.6 }); },
  berry(m) { D("sphere", m, 0, 0, 0, 0.25, 0.28, 0.25, [0.96, 0.20, 0.30], { s: 0.9 }); for (let i = 0; i < 5; i++) D("sphere", m, Math.sin(i * 1.257) * 0.13, 0.24, Math.cos(i * 1.257) * 0.13, 0.11, 0.03, 0.06, [0.30, 0.74, 0.30], { ry: i * 1.257 }); },
  star(m, k) { starMark(m, 0, 0.1, 0, 0.42, [1, 0.94, 0.5], [0.6, 0.5, 0.15]); glow(m, 0, 0.1, 0, 0.9, [0.7, 0.85, 1], 0.8); D("capsule", IDENT, k.x, 5, k.z, 0.06, 10, 0.06, [0.7, 0.85, 1], { m: 4, a: 0.5 }); },
  chest(_, k, t) { const b = rootMat(k.x, 0, k.z, 0, 1); D("rbox", b, 0, 0.4, 0, 1.3, 0.8, 0.9, [0.66, 0.40, 0.22]); D("rbox", b, 0, 0.88, 0, 1.36, 0.4, 0.96, [0.76, 0.48, 0.26]); for (const s of [-1, 1]) D("rbox", b, s * 0.42, 0.55, 0, 0.14, 1.12, 1.0, [1, 0.82, 0.3], { s: 0.9 }); D("rbox", b, 0, 0.66, 0.48, 0.26, 0.3, 0.12, [1, 0.88, 0.4], { s: 0.95 }); glow(b, 0, 0.8, 0, 1.2, [1, 0.88, 0.4], 0.35 + Math.sin(t * 3) * 0.12); }
};
function drawAdvField(t) {
  const px = gameState.player.x, pz = gameState.player.z, a = adv();
  for (const k of pickups) {
    if (k.wait > 0 || Math.hypot(k.x - px, k.z - pz) > 40 || !inView(k.x, 0.6, k.z, 1.5)) continue;
    drawBlobShadow(k.x, 0, k.z, k.k === "chest" ? 1 : 0.4, 0.25);
    PICK_DRAW[k.k](rootMat(k.x, 0.55 + Math.sin(t * 2.6 + k.x) * 0.1, k.z, t * 1.6 + k.x, 1), k, t);
  }
  if (!inZone()) {
    for (const n of NPCS) {
      const d = Math.hypot(n.x - px, n.z - pz);
      if (d > 45 || !inView(n.x, 1, n.z, 2)) continue;
      lowWhen(quality < 2 || d > 6, () => drawPerson(n.look, n.x, 0, n.z, d < 7 ? Math.atan2(px - n.x, pz - n.z) : 0, t, n.s || 1, n.x));
      const q = a.q[n.id], ready = q && questReady(q);
      if (q && !ready) continue;
      const y = (n.s || 1) * 2.55 + Math.sin(t * 3 + n.x) * 0.08, c = ready ? [0.4, 0.95, 0.5] : [1, 0.86, 0.28], e = darken(c, 0.4);
      D("capsule", IDENT, n.x, y + 0.28, n.z, 0.1, 0.46, 0.1, c, { e }); D("sphere", IDENT, n.x, y - 0.08, n.z, 0.1, 0.1, 0.1, c, { e });
    }
    for (const id in a.q) {
      const q = a.q[id];
      if (q.k !== "lost" || q.p || !inView(q.x, 1, q.z, 2)) continue;
      const m = rootMat(q.x, 0.7 + Math.sin(t * 2) * 0.12, q.z, t, 1), y = [1, 0.92, 0.5];
      drawBlobShadow(q.x, 0, q.z, 0.6);
      D("rbox", m, 0, 0, 0, 0.7, 0.6, 0.7, [0.98, 0.50, 0.60]); D("rbox", m, 0, 0, 0, 0.16, 0.64, 0.74, y); D("rbox", m, 0, 0, 0, 0.74, 0.64, 0.16, y);
      glow(m, 0, 0, 0, 1.2, y, 0.6); D("capsule", IDENT, q.x, 5, q.z, 0.09, 10, 0.09, y, { m: 4, a: 0.6 });
    }
  } else if (gameState.zone === "sky") {
    D("cyl", IDENT, 0, 0.12, -16, 3.4, 0.3, 3.4, [0.96, 0.94, 1]); D("ringThick", IDENT, 0, 0.26, -16, 3.3, 0.7, 3.3, [1, 0.86, 0.4], { s: 0.9 });
    drawPerson(CHAMP.look, 0, 0.26, -16, 0, t, 1.1, 5);
  } else if (gameState.zone === "sea") for (let i = 0; i < 12; i++) { const u = (t * 0.14 + i * 0.083) % 1, r = 0.14 + (i % 3) * 0.07; D("sphere", IDENT, px + Math.sin(i * 4.3) * 14, u * 11, pz - 3 + Math.cos(i * 2.7) * 10, r, r, r, [0.8, 0.96, 1], { a: 0.5 * (1 - u), s: 1 }); }
  // 발자국
  for (const k of trail) {
    const u = k.t / 1.3, al = 1 - u, y = 0.15 + u * 0.7, id = a.wear.trail;
    if (id === "t_star") starMark(rootMat(k.x, y, k.z, k.i, 1), 0, 0, 0, 0.2 * al + 0.03, [1, 0.92, 0.4], [0.4, 0.3, 0.05]);
    else if (id === "t_heart") drawHeart(k.x, y, k.z, 0.2 * al + 0.03);
    else if (id === "t_flower") D("petals", IDENT, k.x, 0.1, k.z, 1.3 * al + 0.1, 1.3, 1.3 * al + 0.1, RAINBOW[k.i % 6], { ry: k.i });
    else glow(IDENT, k.x, 0.25, k.z, 0.42, RAINBOW[k.i % 6], al);
  }
  // 밤의 반딧불
  const nk = inZone() ? 0 : dayPhase().night;
  if (nk > 0.2) for (let i = 0; i < QUALITY[quality].sparkle * 2; i++) { const an = i * 2.4 + t * 0.12; glow(IDENT, px + Math.cos(an) * (4 + i), 1 + Math.sin(t * 1.3 + i) * 0.6, pz - 4 + Math.sin(an * 1.3) * (4 + i * 0.7), 0.17, [0.8, 1, 0.45], nk * (0.5 + 0.5 * Math.sin(t * 3 + i * 1.7))); }
}
function drawFollower(t) {
  const c = activeMon();
  if (!c || c.hp <= 0) return;
  drawMonster(caughtForm(c), follower.x, follower.move > 0 ? Math.abs(Math.sin(t * 9)) * 0.22 : 0, follower.z, follower.rot, t, 0.68, false, 2);
}
// 멀리 보이는 산
function drawHorizon() {
  for (let i = 0; i < 20; i++) {
    const a = i * 0.314 + 0.1, h = 12 + hash2(i, 7) * 13, r = 9 + hash2(i, 3) * 8, p = polar(WORLD_RADIUS + 26 + hash2(i, 5) * 10, a);
    if (!inView(p.x, h * 0.5, p.z, h)) continue;
    const g = getBiomeAt(Math.cos(a) * 40, Math.sin(a) * 40).ground;
    D("cone", IDENT, p.x, -0.5, p.z, r, h, r, mix3(g, [0.44, 0.50, 0.66], 0.45), { s: 0.1, ry: i });
    D("cone", IDENT, p.x, h * 0.68 - 0.5, p.z, r * 0.34, h * 0.34, r * 0.34, [0.96, 0.98, 1], { s: 0.2, ry: i });
  }
}
function drawZone(t) {
  const z = inZone(), Q = QUALITY[quality], px = gameState.player.x, pz = gameState.player.z, sky = z.id === "sky";
  if (sky) {
    D("cyl", IDENT, 0, -0.5, 0, z.R + 1, 1, z.R + 1, z.ground, { s: 0 }); D("sphere", IDENT, 0, -7.6, 0, z.R + 0.6, 7, z.R + 0.6, [0.66, 0.52, 0.42], { s: 0.1 });
    softDisc(0, 0.02, 2, 3.4, z.R * 0.94, [1, 0.94, 0.78], 0.9);
    for (let i = 0; i < 14; i++) { const p = polar(z.R + 14 + (i % 3) * 8, i * 0.449 + t * 0.01); D("cloud", IDENT, p.x, -6 + (i % 4), p.z, 2.6, 1.7, 2.6, [1, 1, 1], { e: [0.16, 0.16, 0.2], ry: i }); }
  } else {
    D("cyl", IDENT, 0, -0.5, 0, z.R + 60, 1, z.R + 60, darken(z.ground, 0.7), { s: 0 });
    softDisc(0, 0.02, 0, z.R + 2, z.R + 2, z.ground, 1, 0, 0.75);
    for (let i = 0; i < 9; i++) { const p = polar(5 + (i * 7) % (z.R - 8), i * 2.4); softDisc(p.x, 0.03 + i * 0.0015, p.z, 5, 4, i % 2 ? lighten(z.ground, 0.16) : darken(z.ground, 0.86), 0.6, i); }
    if (z.id === "sea") for (let i = 0; i < 5; i++) D("cone", IDENT, px + Math.sin(t * 0.2 + i * 1.9) * 15, 0, pz - 10 - i * 3, 3, 24, 3, [0.7, 0.95, 1], { m: 4, a: 0.10 });
  }
  if (z.id !== "cave") drawTufts(px, pz - 4, Q.tuftR * 0.8, t, (x, k) => (Math.hypot(x, k) < z.R - 1 ? (sky ? "grass" : "water") : null), (x, k) => sky && Math.abs(x) < 3);
  for (const p of worldProps) if (inView(p.x, 2, p.z, (p.r || 1) * 2 + 5)) drawProp(p, t);
}

/* ---------- 체육관 배틀 무대 ---------- */
function drawGymStage(t, g = battle.gym) {
  const c = g.champ ? [0.56, 0.42, 0.92] : TYPES[g.type].color;
  D("cyl", IDENT, 0, -0.5, 0, 60, 1, 60, mix3(c, [0.24, 0.22, 0.34], 0.55), { s: 0.2 });
  softDisc(0, 0.02, -1, 9.5, 6.5, lighten(c, 0.72), 1, 0, 0.96);
  D("ring", IDENT, 0, 0.04, -1, 9.2, 1, 6.2, c, { s: 0.6 }); D("rbox", IDENT, 0, 0.03, -1, 0.14, 0.04, 12, c); D("ring", IDENT, 0, 0.05, -1, 1.6, 1.2, 1.6, c);
  D("rbox", IDENT, 0, 4, -13, 60, 9, 1, mix3(c, [0.96, 0.94, 0.98], 0.55), { s: 0.2 }); D("rbox", IDENT, 0, 0.6, -12.3, 60, 1.4, 0.5, darken(c, 0.6));
  for (let i = -4; i <= 4; i++) { D("capsule", IDENT, i * 4.4, 3.4, -11.6, 0.46, 7.2, 0.46, [1, 0.98, 0.95], { s: 0.5 }); D("rbox", IDENT, i * 4.4 + 2.2, 4.7 + Math.sin(t * 2 + i) * 0.05, -11.9, 1.5, 2.6, 0.1, i % 2 ? c : lighten(c, 0.35)); starMark(IDENT, i * 4.4 + 2.2, 4.9, -11.75, 0.6, [1, 0.9, 0.45], [0.2, 0.16, 0]); }
  // 응원하는 관중
  for (let i = 0; i < 16; i++) {
    const x = (i - 7.5) * 1.6, j = Math.abs(Math.sin(t * 3 + i * 1.3)) * 0.18;
    D("sphereLo", IDENT, x, 1.75 + j, -10.7, 0.42, 0.42, 0.42, RAINBOW[i % 6]); D("sphereLo", IDENT, x, 2.35 + j, -10.7, 0.34, 0.34, 0.34, i % 3 ? SKIN : lighten(RAINBOW[(i + 2) % 6], 0.3));
    for (const s of [-1, 1]) D("sphereLo", IDENT, x + s * 0.12, 2.4 + j, -10.38, 0.05, 0.06, 0.04, [0.1, 0.1, 0.14]);
  }
  // 태블릿 연결 배틀에서는 관장 대신 상대(또는 한 팀인 친구)가 서 있다
  if (g.foe) { if (g.boss) drawHero(g.foe.hero, -6.2, 0, -3.4, 0.7, 0, 1.05, g.foe.wear); else drawHero(g.foe.hero, 4.9, 0, -2.6, -0.7, 0, 1.1, g.foe.wear); }
  else drawPerson(g.look, 4.9, 0, -3.4, -0.6, t, 1.15, 3);
  drawHero(gameState.hero, -4.9, 0, -2.6, 0.7, 0, 1.1, adv().wear);
}

/* ---------- 돌보기·가게·방·진화 화면 ---------- */
function drawSceneCam(aspect) {
  const panel = !$id("scenePanel").classList.contains("hidden"), wide = aspect > 1;
  const zoom = wide ? 1 : 1.18 / Math.max(0.5, Math.min(1, aspect * 1.25));
  const room = scene.kind === "room";
  const cam = room ? [0, 5.4 * zoom, 11.4 * zoom + (panel && wide ? 3.4 : 0)] : [0, 2.3, 7.4 * zoom];
  // 옆 판이 가리지 않는 쪽으로 그림을 옮긴다
  if (panel) { if (wide) projMat[8] = 0.40; else projMat[9] = -0.46; }
  M4.lookAt(viewMat, cam, room ? [0, 1.5, -0.6] : [0, 1.2, 0], [0, 1, 0]);
  return cam;
}
function drawScene(t) {
  const hop = scene.jump > 0 ? Math.sin((1 - scene.jump / 0.6) * Math.PI) * 0.6 : 0;
  if (scene.kind === "room") { drawRoom(t, hop); return; }
  const col = scene.kind === "shop" ? [1, 0.82, 0.90] : scene.kind === "evo" ? [0.36, 0.26, 0.62] : lighten(TYPES[MONSTER_MAP[scene.id].type].color, 0.5);
  D("cyl", IDENT, 0, -0.5, 0, 60, 1, 60, col, { s: 0 });
  D("cyl", IDENT, 0, 0.06, 0, 2.2, 0.24, 2.2, [1, 1, 1], { s: 0.6 }); D("ringThick", IDENT, 0, 0.18, 0, 2.2, 0.8, 2.2, [1, 0.86, 0.45], { s: 0.9 });
  if (scene.kind === "shop") drawShopScene(t, hop);
  else if (scene.kind === "care") {
    for (let i = 0; i < 14; i++) { const p = polar(5 + (i % 3) * 2.4, 3.3 + i * 0.22); drawProp({ kind: i % 3 ? "flower" : "tree", x: p.x * 1.4, z: p.z - 3, scale: 0.9, rot: i, colIdx: i }, t); }
    const f = caughtForm(gameState.caught[scene.id]);
    drawMonster(f, 0, 0.2 + hop, 0, Math.sin(t * 0.6) * 0.35, t, fitScale(f), false, 2);
    if (scene.snack > 0) { const u = 1 - scene.snack, r = 0.24 * (1 - u * 0.6); D("sphere", IDENT, 0.9 * (1 - u), 2.4 - u * 1.2, 1.5, r, r, r, [0.96, 0.2, 0.3], { s: 0.9 }); }
  } else drawEvolution(t, hop);
  for (const h of scene.hearts) drawHeart(h.x + Math.sin(h.t * 5 + h.x) * 0.15, h.y + h.t * 1.5, 1.1, 0.24 * (1 - h.t / h.d) + 0.04);
}
// 키가 다른 몬스터도 받침대 위에서 비슷한 크기로 보이게 한다
const fitScale = f => 1.5 / Math.max(1, (f.bs[1] * 1.8 + f.hs * 1.6) / 1.9);
function drawShopScene(t, hop) {
  D("rbox", IDENT, 0, 3, -6, 40, 7, 0.4, [1, 0.88, 0.93]);
  for (const s of [-1, 1]) { D("rbox", IDENT, s * 4.6, 1.9, -4.4, 3.4, 0.14, 0.7, [0.70, 0.46, 0.34]); for (let i = 0; i < 4; i++) D("cone", IDENT, s * 4.6 + (i - 1.5) * 0.8, 0.5, -4.4, 0.36, 1.3, 0.2, RAINBOW[(i + (s > 0 ? 2 : 0)) % 6]); }
  const w = adv().wear, id = w.trail;
  drawHero(gameState.hero, 0, 0.2 + hop, 0, scene.tab === "back" ? Math.PI + Math.sin(t * 0.8) * 0.8 : Math.sin(t * 0.7) * 0.8, 0, 1.35, w);
  if (id) for (let i = 0; i < 6; i++) {
    const a = t * 1.2 + i * 1.047, x = Math.cos(a) * 1.7, z = Math.sin(a) * 1.7;
    if (id === "t_heart") drawHeart(x, 0.5, z, 0.17);
    else if (id === "t_star") starMark(IDENT, x, 0.5, z, 0.2, [1, 0.92, 0.4], [0.4, 0.3, 0.05]);
    else if (id === "t_flower") D("petals", IDENT, x, 0.4, z, 1.2, 1.2, 1.2, RAINBOW[i]);
    else glow(IDENT, x, 0.4, z, 0.45, RAINBOW[i], 0.9);
  }
}
function drawEvolution(t, hop) {
  const e = scene.evo, u = Math.min(1, e.t / 3), after = e.t - 3, swap = e.t > 1.1 && Math.sin(e.t * e.t * 5) > 0.2;
  const f = formOf(e.id, e.done || swap ? e.from + 1 : e.from, e.sh), c = TYPES[f.type].color;
  monFlash = e.done ? Math.max(0, 1 - after * 1.6) : u * 1.1;
  drawMonster(f, 0, 0.2 + (e.done ? hop : u * 0.7), 0, e.done ? Math.sin(t) * 0.4 : e.t * e.t * 1.2, t, fitScale(f), false, 2);
  monFlash = 0;
  for (let i = 0; i < 16; i++) { const a = i * 0.393 + e.t * 2.4, r = e.done ? 1.6 + after * 2.4 : 3.2 - u * 1.8; glow(IDENT, Math.cos(a) * r, 1.4 + Math.sin(i * 2.2 + e.t * 3) * 1.1, Math.sin(a) * r, 0.34, i % 2 ? c : [1, 0.94, 0.6], e.done ? Math.max(0, 1 - after * 0.6) : u); }
  glow(IDENT, 0, 1.4, 0, 1.8 + u * 1.4, lighten(c, 0.4), e.done ? Math.max(0, 0.8 - after * 0.4) : u * 0.8);
  for (let i = 0; i < 3; i++) { const q = (e.t * 0.6 + i / 3) % 1, r = 2.2 * (1 - q * 0.4); D("ring", IDENT, 0, 0.3 + q * 3, 0, r, 2, r, c, { m: 4, a: (1 - q) * 0.8 }); }
}

/* ---------- 내 방 ---------- */
const ROOM_W = 10, ROOM_L = 8;
const FURNITURE = {
  rug_1() { softDisc(0, 0.03, 0.8, 2.4, 1.8, [0.95, 0.42, 0.46], 1, 0, 0.95); softDisc(0, 0.04, 0.8, 1.7, 1.25, [1, 0.82, 0.78], 1, 0, 0.95); },
  rug_2() { RAINBOW.forEach((c, i) => softDisc(0, 0.03 + i * 0.006, 0.8, 2.6 - i * 0.38, 2 - i * 0.29, c, 1, 0, 0.96)); },
  rug_3() { softDisc(0, 0.03, 0.8, 2.6, 2, [0.24, 0.26, 0.58], 1, 0, 0.95); for (let i = 0; i < 9; i++) { const p = polar(0.4 + (i % 3) * 0.75, i * 2.4); softDisc(p.x * 1.2, 0.045, 0.8 + p.z, 0.16, 0.16, [1, 0.92, 0.5], 1, 0, 0.8); } },
  bed_0(m) { const wood = [0.66, 0.44, 0.30]; D("rbox", m, 0, 0.35, 0, 2, 0.5, 3.2, wood); D("rbox", m, 0, 0.72, 0.1, 1.85, 0.4, 3.0, [1, 1, 1]); D("rbox", m, 0, 0.82, 0.6, 1.95, 0.36, 2.0, [0.42, 0.66, 0.95]); D("rbox", m, 0, 1.0, -1.1, 1.2, 0.3, 0.6, [1, 0.96, 0.9]); D("rbox", m, 0, 0.9, -1.6, 2.1, 1.5, 0.18, wood); },
  bed_1(m) { const c = [0.92, 0.20, 0.22]; D("rbox", m, 0, 0.5, 0, 2.1, 0.7, 3.4, c, { s: 0.8 }); D("rbox", m, 0, 0.86, -0.2, 1.6, 0.3, 2.4, [1, 1, 1]); D("rbox", m, 0, 0.94, 0.3, 1.66, 0.28, 1.5, [0.98, 0.84, 0.3]); D("rbox", m, 0, 1.08, -1.1, 1.0, 0.24, 0.5, [1, 1, 1]); for (const x of [-1, 1]) { for (const z of [-1.1, 1.1]) D("cyl", m, x * 1.05, 0.36, z, 0.38, 0.22, 0.38, [0.14, 0.14, 0.18], { rz: Math.PI / 2 }); D("sphere", m, x * 0.65, 0.55, 1.7, 0.2, 0.18, 0.08, [1, 0.96, 0.7], { e: [0.4, 0.35, 0.1] }); } D("rbox", m, 0, 1.1, -1.65, 2, 0.12, 0.5, c); },
  bed_2(m) { const c = [1, 0.62, 0.80], g = [1, 0.88, 0.5]; D("rbox", m, 0, 0.4, 0, 2.1, 0.6, 3.3, [1, 0.95, 0.97]); D("rbox", m, 0, 0.8, 0.3, 2.0, 0.36, 2.5, c); D("rbox", m, 0, 1.0, -1.2, 1.2, 0.3, 0.6, [1, 1, 1]); for (const x of [-1, 1]) for (const z of [-1.55, 1.55]) { D("capsule", m, x, 1.6, z, 0.08, 3.0, 0.08, g, { s: 0.9 }); D("sphere", m, x, 3.15, z, 0.14, 0.14, 0.14, g, { s: 0.9 }); } D("cone", m, 0, 2.95, 0, 1.6, 0.9, 2.0, c, { a: 0.9 }); },
  bed_3(m, t) { D("cloud", m, 0, 0.5, 0, 0.36, 0.34, 0.8, [1, 1, 1], { e: [0.06, 0.06, 0.08] }); D("rbox", m, 0, 0.95, 0.5, 1.7, 0.3, 1.9, [0.74, 0.82, 1]); D("sphere", m, 0, 1.1, -1.0, 0.7, 0.24, 0.4, [1, 0.96, 0.8]); for (let i = 0; i < 3; i++) starMark(m, -0.8 + i * 0.8, 2.6 + Math.sin(t * 1.6 + i) * 0.14, -1.2, 0.2, [1, 0.92, 0.5], [0.4, 0.35, 0.1]); },
  desk(m) { D("rbox", m, 0, 1.1, 0, 2.4, 0.16, 1.2, [0.80, 0.58, 0.38]); for (const x of [-1, 1]) D("rbox", m, x * 1.05, 0.55, 0, 0.16, 1.1, 1.0, [0.70, 0.48, 0.32]); D("rbox", m, 0, 0.6, 1.1, 0.8, 0.14, 0.7, [0.95, 0.50, 0.42]); D("rbox", m, 0, 0.3, 1.1, 0.14, 0.6, 0.14, [0.6, 0.6, 0.66]); },
  desk_1(m) { FURNITURE.desk(m); RAINBOW.slice(0, 5).forEach((c, i) => D("rbox", m, -0.8 + i * 0.2, 1.46, -0.3, 0.17, 0.56, 0.4, c)); D("rbox", m, 0.5, 1.22, 0.1, 0.7, 0.06, 0.5, [1, 1, 1]); },
  desk_2(m, t) { FURNITURE.desk(m); D("rbox", m, 0, 1.75, -0.25, 1.4, 0.9, 0.1, [0.20, 0.22, 0.28]); D("rbox", m, 0, 1.75, -0.19, 1.24, 0.74, 0.06, [0.40, 0.80, 1], { e: [0.12, 0.22 + Math.sin(t * 2) * 0.05, 0.3] }); D("rbox", m, 0, 1.22, 0.25, 0.9, 0.06, 0.3, [0.92, 0.94, 0.98]); },
  desk_3(m) { const k = [0.18, 0.16, 0.22]; D("rbox", m, 0, 0.9, -0.2, 2.3, 1.7, 0.7, k, { s: 0.9 }); D("rbox", m, 0, 0.98, 0.32, 2.2, 0.14, 0.5, k, { s: 0.9 }); for (let i = 0; i < 12; i++) D("rbox", m, -0.93 + i * 0.17, 1.07, 0.36, 0.15, 0.06, 0.38, [1, 1, 1]); for (let i = 0; i < 11; i++) if (i % 7 !== 2 && i % 7 !== 6) D("rbox", m, -0.845 + i * 0.17, 1.12, 0.28, 0.08, 0.06, 0.22, [0.1, 0.1, 0.12]); },
  lamp_1() { D("sphere", IDENT, -1.2, 3.5, -3.5, 0.5, 0.5, 0.2, [1, 0.93, 0.6], { e: [0.5, 0.42, 0.15] }); D("sphere", IDENT, -0.98, 3.62, -3.38, 0.42, 0.42, 0.2, (ITEM[adv().room.wall] || ITEM.wall_0).c); glow(IDENT, -1.2, 3.5, -3.2, 1, [1, 0.9, 0.5], 0.4); },
  lamp_2() { D("capsule", IDENT, -1.8, 0.7, -3.3, 0.2, 1.4, 0.2, [1, 0.97, 0.9]); D("sphere", IDENT, -1.8, 1.5, -3.3, 0.7, 0.42, 0.7, [0.96, 0.34, 0.34], { e: [0.35, 0.08, 0.05] }); for (let i = 0; i < 5; i++) D("sphere", IDENT, -1.8 + Math.sin(i * 1.257) * 0.42, 1.78, -3.3 + Math.cos(i * 1.257) * 0.42, 0.1, 0.06, 0.1, [1, 1, 1]); glow(IDENT, -1.8, 1.4, -3.3, 1.2, [1, 0.6, 0.4], 0.4); },
  lamp_3(_, t) { D("capsule", IDENT, 0, 4.2, -0.5, 0.03, 1, 0.03, [0.7, 0.7, 0.7]); D("sphereLo", IDENT, 0, 3.6, -0.5, 0.44, 0.44, 0.44, [0.86, 0.90, 1], { s: 1, ry: t, e: [0.15, 0.15, 0.2] }); for (let i = 0; i < 10; i++) { const a = i * 0.628 + t * 0.8; glow(IDENT, Math.cos(a) * 4, 0.3 + (i % 4), -2.6 + Math.sin(a) * 1.2, 0.3, RAINBOW[i % 6], 0.7); } },
  toy_1(m) { const c = [0.78, 0.54, 0.34], l = [0.95, 0.80, 0.60], k = [0.12, 0.08, 0.08]; D("sphere", m, 0, 0.7, 0, 0.75, 0.75, 0.65, c); D("sphere", m, 0, 0.68, 0.28, 0.48, 0.5, 0.45, l); D("sphere", m, 0, 1.7, 0, 0.58, 0.54, 0.54, c); D("sphere", m, 0, 1.58, 0.4, 0.24, 0.18, 0.2, l); D("sphere", m, 0, 1.66, 0.58, 0.07, 0.05, 0.05, k); for (const s of [-1, 1]) { D("sphere", m, s * 0.44, 2.12, 0, 0.2, 0.2, 0.14, c); D("sphere", m, s * 0.2, 1.8, 0.46, 0.06, 0.07, 0.05, k); D("sphere", m, s * 0.7, 0.9, 0.2, 0.22, 0.36, 0.22, c, { rz: s * 0.5 }); D("sphere", m, s * 0.45, 0.2, 0.5, 0.26, 0.24, 0.4, c); } },
  toy_2(m) { for (let i = 0; i < 9; i++) D("rbox", m, (i % 3 - 1) * 0.55, 0.26 + Math.floor(i / 3) * (i % 3 === 1 ? 0.36 : 0.52), 0, 0.52, 0.5, 0.52, RAINBOW[(i * 2 + Math.floor(i / 3)) % 6]); for (const s of [-1, 1]) D("cone", m, s * 0.55, 1.56, 0, 0.36, 0.6, 0.36, [0.95, 0.36, 0.42]); },
  toy_3(m) { const y = [0.98, 0.80, 0.26]; for (const s of [-1, 1]) D("capsule", m, s * 0.4, 1, -0.9, 0.07, 2.1, 0.07, y); for (let i = 0; i < 4; i++) D("capsule", m, 0, 0.4 + i * 0.4, -0.9, 0.05, 0.8, 0.05, y, { rz: Math.PI / 2 }); D("rbox", m, 0, 1.0, 0.25, 0.8, 0.1, 2.6, [0.30, 0.70, 0.98], { rx: 0.72 }); },
  toy_4(m) { const r = [0.95, 0.32, 0.34]; D("capsule", m, 0, 1.3, 0, 0.5, 2.0, 0.5, [0.96, 0.97, 1], { s: 0.8 }); D("cone", m, 0, 2.0, 0, 0.46, 0.9, 0.46, r, { s: 0.8 }); D("sphere", m, 0, 1.6, 0.42, 0.2, 0.2, 0.12, [0.45, 0.80, 1], { s: 1 }); for (let i = 0; i < 3; i++) D("cone", m, Math.sin(i * 2.09) * 0.5, 0.05, Math.cos(i * 2.09) * 0.5, 0.2, 0.8, 0.2, r); },
  pot(m) { D("cyl", m, 0, 0.3, 0, 0.34, 0.6, 0.34, [0.88, 0.52, 0.36]); },
  plant_1(m) { FURNITURE.pot(m); for (let i = 0; i < 8; i++) { const x = Math.sin(i * 0.785), z = Math.cos(i * 0.785); D("sphere", m, x * 0.34, 1.0 + (i % 2) * 0.35, z * 0.3, 0.14, 0.46, 0.06, [0.28, 0.70 + (i % 2) * 0.1, 0.36], { rz: -x * 0.7 }); } },
  plant_2(m) { FURNITURE.pot(m); D("capsule", m, 0, 1.2, 0, 0.06, 1.5, 0.06, [0.34, 0.68, 0.30]); for (let i = 0; i < 10; i++) D("sphere", m, Math.cos(i * 0.628) * 0.34, 2.0 + Math.sin(i * 0.628) * 0.34, 0.1, 0.17, 0.11, 0.05, [1, 0.82, 0.2], { rz: i * 0.628 }); D("sphere", m, 0, 2.0, 0.14, 0.26, 0.26, 0.1, [0.44, 0.28, 0.16]); },
  plant_3(m) { FURNITURE.pot(m); D("capsule", m, 0, 1.1, 0, 0.28, 1.2, 0.28, [0.32, 0.70, 0.40]); for (const s of [-1, 1]) D("capsule", m, s * 0.38, 1.2 + s * 0.1, 0, 0.13, 0.5, 0.13, [0.36, 0.74, 0.44]); D("sphere", m, 0, 1.74, 0, 0.14, 0.1, 0.14, [1, 0.5, 0.7]); },
  pic_1(m) { D("rbox", m, 0, 0, 0, 2.2, 1.5, 0.12, [0.90, 0.70, 0.36], { s: 0.7 }); D("box", m, 0, 0, 0.06, 1.9, 1.2, 0.04, [0.76, 0.92, 1]); RAINBOW.forEach((c, i) => D("smile", m, 0, -0.4, 0.1, 0.8 - i * 0.09, 0.2, 0.8 - i * 0.09, c, { rx: -Math.PI / 2 })); },
  pic_2(m) { const n = dayPhase().night; D("rbox", m, 0, -0.2, 0, 2.4, 2.0, 0.12, [1, 1, 1]); D("box", m, 0, -0.2, 0.06, 2.1, 1.7, 0.04, mix3([0.56, 0.84, 1], [0.10, 0.12, 0.34], n), { e: mix3([0.15, 0.16, 0.16], [0.02, 0.02, 0.08], n) }); D("box", m, 0, -0.2, 0.1, 0.08, 1.7, 0.04, [1, 1, 1]); D("sphere", m, 0.5, 0.2, 0.08, 0.22, 0.22, 0.03, n > 0.5 ? [1, 0.96, 0.8] : [1, 0.86, 0.36], { e: [0.4, 0.34, 0.1] }); for (const s of [-1, 1]) D("rbox", m, s * 1.25, -0.25, 0.14, 0.44, 2.2, 0.1, [1, 0.62, 0.66]); },
  pic_3(m) { D("rbox", m, 0, -0.1, 0, 2.8, 1.7, 0.14, [0.52, 0.34, 0.24]); D("box", m, 0, -0.1, 0.07, 2.5, 1.4, 0.04, [0.20, 0.24, 0.42]); Object.keys(GYMS).forEach((g, i) => { const x = (i % 3 - 1) * 0.8, y = 0.25 - Math.floor(i / 3) * 0.7, on = adv().badges[g]; D("sphere", m, x, y, 0.12, 0.24, 0.24, 0.06, on ? [1, 0.84, 0.3] : [0.34, 0.38, 0.54], { s: 0.9 }); if (on) starMark(m, x, y, 0.18, 0.2, TYPES[g].color, darken(TYPES[g].color, 0.3)); }); }
};
const FURN_AT = { bed: [-3.5, 0, -2, 0], desk: [3.4, 0, -2.9, 0], toy: [3.7, 0, 0.9, -0.5], plant: [1.4, 0, -3.3, 0], pic: [0.4, 2.8, -ROOM_L / 2 + 0.08, 0], rug: [0, 0, 0, 0], lamp: [0, 0, 0, 0] };
const WALL_MARK = {
  wall_0: (x, y, z) => D("cloud", IDENT, x, y, z, 0.13, 0.13, 0.02, [1, 1, 1]),
  wall_1: (x, y, z) => D("sphere", IDENT, x, y, z, 0.12, 0.12, 0.02, [1, 1, 1]),
  wall_2: (x, y, z) => D("cone", IDENT, x, y - 0.3, z, 0.3, 0.8, 0.03, [0.42, 0.68, 0.46]),
  wall_3: (x, y, z) => starMark(IDENT, x, y, z, 0.12, [1, 0.94, 0.6], [0.5, 0.45, 0.2])
};
function drawRoom(t, hop) {
  const r = adv().room, wall = ITEM[r.wall] || ITEM.wall_0, floor = ITEM[r.floor] || ITEM.floor_0, back = -ROOM_L / 2;
  D("cyl", IDENT, 0, -1.2, 0, 60, 1, 60, [0.95, 0.90, 0.84], { s: 0 });
  D("rbox", IDENT, 0, -0.25, 0, ROOM_W + 0.6, 0.4, ROOM_L + 0.6, darken(floor.c, 0.8)); D("box", IDENT, 0, -0.02, 0, ROOM_W, 0.06, ROOM_L, floor.c, { s: 0.4 });
  if (floor.id === "floor_0") for (let i = -4; i < 5; i++) D("box", IDENT, i * 1.1, 0.012, 0, 0.03, 0.01, ROOM_L, darken(floor.c, 0.75));
  if (floor.id === "floor_1") for (let i = -4; i < 5; i++) for (let j = -3; j < 4; j++) if ((i + j) & 1) D("box", IDENT, i * 1.1, 0.012, j * 1.1, 1.1, 0.01, 1.1, [0.80, 0.86, 0.94], { s: 0.6 });
  D("box", IDENT, 0, 2.2, back - 0.1, ROOM_W, 4.4, 0.2, wall.c, { s: 0.1 });
  for (const s of [-1, 1]) D("box", IDENT, s * (ROOM_W / 2 + 0.1), 2.2, 0, 0.2, 4.4, ROOM_L, darken(wall.c, 0.92), { s: 0.1 });
  D("box", IDENT, 0, 0.18, back + 0.03, ROOM_W, 0.36, 0.08, [1, 1, 1]);
  for (let i = 0; i < 14; i++) WALL_MARK[wall.id](-4.5 + (i % 7) * 1.5, 1.3 + Math.floor(i / 7) * 1.7 + (i % 2) * 0.5, back + 0.02);
  for (const k in FURN_AT) if (FURNITURE[r[k]]) { const [x, y, z, ry] = FURN_AT[k]; FURNITURE[r[k]](rootMat(x, y, z, ry, 1), t); }
  // 나와 몬스터 친구들
  drawHero(gameState.hero, 0, 0.02 + hop, 0.6, Math.sin(t * 0.5) * 0.4, 0, 1.1, adv().wear);
  const first = c => (c.id === gameState.activeId ? 1e6 : 0) + (c.fr || 0) * 100 + c.level;
  Object.values(gameState.caught).sort((a, b) => first(b) - first(a)).slice(0, 4).forEach((c, i) => {
    const a = t * (0.5 + i * 0.13) + i * 2;
    drawMonster(caughtForm(c), [-1.9, 1.9, -1.3, 1.5][i] + Math.cos(a) * 0.5, Math.abs(Math.sin(t * 4 + i)) * 0.08 + 0.02, [1.8, 1.8, -1.3, -1.2][i] + Math.sin(a) * 0.35, Math.sin(a) * 0.9, t, 0.58, false, 1);
  });
}

/* ---------- 지도에 표시 ---------- */
function mapMarks(cx, cy, scale) {
  const put = (x, z, s, size) => { miniCtx.font = `${size}px sans-serif`; miniCtx.fillText(s, cx + x * scale, cy + z * scale); };
  miniCtx.textAlign = "center"; miniCtx.textBaseline = "middle"; miniCtx.fillStyle = "#fff";
  if (inZone()) { put(0, zoneR() - 4, "🚪", 13); if (gameState.zone === "sky") put(0, -16, "👑", 14); }
  else {
    for (const t in GYMS) { const p = gymPos(t); put(p.x, p.z, adv().badges[t] ? "🏅" : "🏟️", 12); }
    for (const z in ZONES) { const p = polar(...ZONES[z].out); put(p.x, p.z, badgeCount() >= ZONES[z].need ? "🌀" : "🔒", 11); }
    for (const id in adv().q) { const q = adv().q[id]; if (q.k === "lost" && !q.p) put(q.x, q.z, "❗", 15); }
  }
  for (const k of pickups) if (k.k === "chest") put(k.x, k.z, "🎁", 12); else if (k.k === "star") put(k.x, k.z, "⭐", 10);
}
