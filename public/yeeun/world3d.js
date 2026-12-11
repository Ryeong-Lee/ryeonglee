/* 예은교회 3D 공간 (제페토 같은 로우폴리 월드)
   사진은 배치·색 참고용. 모든 형태는 코드로 만든 3D 모델입니다.
   단위: 1 = 1m.  x: 좌(-)우(+), y: 높이, z: 강단(-) ↔ 뒤쪽 입구(+) */

let T; // THREE

/* ---------------- 공용 도구 ---------------- */
const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
function box(w, h, d, m, x = 0, y = 0, z = 0, parent) {
  const g = new T.Mesh(new T.BoxGeometry(w, h, d), m);
  g.position.set(x, y, z);
  g.castShadow = g.receiveShadow = true;
  parent?.add(g);
  return g;
}
function cyl(rt, rb, h, m, x, y, z, parent, seg = 20) {
  const g = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m);
  g.position.set(x, y, z);
  g.castShadow = g.receiveShadow = true;
  parent?.add(g);
  return g;
}
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const FONT = '"Gowun Batang", "Noto Serif KR", "Noto Serif CJK KR", serif';
const SANS = '"NanumSquareRound", "Pretendard Variable", Pretendard, "Noto Sans KR", "Noto Sans CJK KR", sans-serif';

/* 반사용 환경맵: 밝은 실내 */
function environment(renderer) {
  const env = new T.Scene();
  const room = new T.Mesh(new T.BoxGeometry(20, 10, 20), new T.MeshBasicMaterial({ color: 0xbfb6a8, side: T.BackSide }));
  env.add(room);
  const lamp = (x, y, z, w, h, d, c = 0xffffff) => { const l = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c })); l.position.set(x, y, z); env.add(l); };
  lamp(0, 4.9, 0, 12, 0.1, 12, 0xfff6e8);
  lamp(0, 2, -9.9, 8, 4, 0.1, 0x9fd0ff);
  lamp(-9.9, 3, 0, 0.1, 3, 10, 0xfff0dd);
  lamp(9.9, 3, 0, 0.1, 3, 10, 0xfff0dd);
  const pm = new T.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.04);
  pm.dispose();
  return rt.texture;
}

/* ---------------- 대예배실 ---------------- */
function sanctuary(scene) {
  const W = 24, H = 10.5;                // 폭, 높이
  const FRONT = -15, BACK = 12;         // 앞벽(강단쪽), 뒷벽(입구)
  const D = BACK - FRONT;
  /* 계단식 회중석: 뒤로 갈수록 한 단씩 높아짐 */
  const ROWS = 14, SP = 1.0, RISE = 0.28, Z0 = -5.4;   // 줄 수, 줄 간격, 단 높이, 첫 줄 위치
  const TIER0 = Z0 - 0.55;                              // 첫 단 앞 끝
  const TOP = ROWS * RISE;                              // 맨 뒤 통로 높이
  const STAGE_Z = -8.6, STAGE_H = 0.9;  // 강단 앞 끝, 높이
  const colliders = [];

  /* 재질 */
  const wallTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#ece4d6"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(150,130,100,${Math.random() * 0.04})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    g.strokeStyle = "rgba(160,140,110,.45)"; g.lineWidth = 3;
    for (let y = 0; y <= h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (let x = 0; x <= w; x += w / 2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }, [W / 2.4, H / 2.4]);
  const slatTex = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = "#f6f3ee"; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { g.fillStyle = "rgba(120,110,95,.18)"; g.fillRect(x, 0, 3, h); g.fillStyle = "rgba(255,255,255,.7)"; g.fillRect(x + 3, 0, 2, h); }
  }, [D / 1.2, 1]);
  const floorTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#d9cbb5"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 128) {
      const o = (y / 64) % 2 ? 64 : 0;
      g.fillStyle = `hsl(32, 28%, ${70 + Math.random() * 8}%)`; g.fillRect(x + o, y, 126, 62);
    }
  }, [W / 4, D / 4]);
  const carpetTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#5f7894"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "20,30,50"},.06)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  }, [8, 3]);

  const mWall = mat(0xffffff, { map: wallTex, roughness: 0.9 });
  const mSlat = mat(0xffffff, { map: slatTex, roughness: 0.85 });
  const mFloor = mat(0xffffff, { map: floorTex, roughness: 0.55 });
  const mCeil = mat(0xf7f4ef, { roughness: 0.95 });
  const mWhite = mat(0xf3f0ea, { roughness: 0.6 });
  const mBlack = mat(0x1d1d22, { roughness: 0.4, metalness: 0.2 });
  const mWood = mat(0xb36a36, { roughness: 0.45 });
  const mWoodDark = mat(0x6e3f22, { roughness: 0.5 });
  const mGlass = new T.MeshPhysicalMaterial({ color: 0xeaf6ff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.38, clearcoat: 1, envMapIntensity: 2.2 });
  const mCrystal = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.7, clearcoat: 1, envMapIntensity: 3 });

  /* 바닥·벽·천장 */
  const floor = new T.Mesh(new T.PlaneGeometry(W, D), mFloor);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (FRONT + BACK) / 2); floor.receiveShadow = true;
  floor.userData.walk = true;
  scene.add(floor); colliders.push(floor);
  const front = new T.Mesh(new T.PlaneGeometry(W, H), mWall); front.position.set(0, H / 2, FRONT); front.receiveShadow = true; scene.add(front);
  const back = new T.Mesh(new T.PlaneGeometry(W, H), mWall); back.position.set(0, H / 2, BACK); back.rotation.y = Math.PI; back.receiveShadow = true; scene.add(back);
  for (const s of [-1, 1]) {
    const side = new T.Mesh(new T.PlaneGeometry(D, H), mSlat);
    side.position.set((s * W) / 2, H / 2, (FRONT + BACK) / 2); side.rotation.y = -s * Math.PI / 2; side.receiveShadow = true; scene.add(side);
    // 벽 아래 걸레받이
    box(0.06, 0.15, D, mWoodDark, s * (W / 2 - 0.03), 0.075, (FRONT + BACK) / 2, scene);
  }
  const ceil = new T.Mesh(new T.PlaneGeometry(W, D), mCeil); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, (FRONT + BACK) / 2); scene.add(ceil);
  // 천장 단(우물천장) + 검은 조명 레일
  box(W - 6, 0.5, D - 6, mCeil, 0, H - 0.25, (FRONT + BACK) / 2 + 1, scene).castShadow = false;
  for (const s of [-1, 1]) box(0.9, 0.2, D - 2, mBlack, s * 4.2, H - 0.62, (FRONT + BACK) / 2, scene).castShadow = false;
  // 다운라이트
  const dl = new T.InstancedMesh(new T.CircleGeometry(0.13, 20), new T.MeshBasicMaterial({ color: 0xfffbf0 }), 120);
  const ring = new T.InstancedMesh(new T.RingGeometry(0.13, 0.19, 20), new T.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.5 }), 120);
  let n = 0; const M = new T.Matrix4(), Q = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0));
  for (let z = FRONT + 2; z < BACK - 1; z += 2.4) for (const x of [-9.8, -7, -1.8, 1.8, 7, 9.8]) {
    const y = Math.abs(x) < 3 ? H - 0.51 : H - 0.01;
    M.compose(new T.Vector3(x, y, z), Q, new T.Vector3(1, 1, 1)); dl.setMatrixAt(n, M); ring.setMatrixAt(n, M); n++;
  }
  dl.count = ring.count = n; scene.add(dl, ring);
  // 레일 스포트 조명
  for (const s of [-1, 1]) for (let z = FRONT + 3; z < BACK - 2; z += 3) cyl(0.1, 0.13, 0.28, mBlack, s * 4.2, H - 0.86, z, scene, 12);

  /* 강단 */
  const stage = box(W, STAGE_H, STAGE_Z - FRONT, mWhite, 0, STAGE_H / 2, (FRONT + STAGE_Z) / 2, scene);
  stage.userData.walk = true; colliders.push(stage);
  const carpet = new T.Mesh(new T.PlaneGeometry(W - 0.4, STAGE_Z - FRONT - 0.3), mat(0xffffff, { map: carpetTex, roughness: 1 }));
  carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, STAGE_H + 0.005, (FRONT + STAGE_Z) / 2 - 0.1); carpet.receiveShadow = true; scene.add(carpet);
  carpet.userData.walk = true; colliders.push(carpet);
  // 계단 두 단
  const st1 = box(W - 4, 0.3, 0.6, mWhite, 0, 0.15, STAGE_Z + 0.9, scene); st1.userData.walk = true; colliders.push(st1);
  const st2 = box(W - 4, 0.6, 0.6, mWhite, 0, 0.3, STAGE_Z + 0.3, scene); st2.userData.walk = true; colliders.push(st2);
  // 계단 앞 간접조명
  for (const [y, z] of [[0.3, STAGE_Z + 1.21], [0.6, STAGE_Z + 0.61], [0.9, STAGE_Z + 0.01]]) {
    const strip = new T.Mesh(new T.PlaneGeometry(W - 4.2, 0.03), new T.MeshBasicMaterial({ color: 0xfff1d6 })); strip.position.set(0, y - 0.03, z); scene.add(strip);
  }

  /* 화면: 위 LED + 아래 배경막 */
  const screenTex = canvasTex(1600, 640, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#5fb3e8"); gr.addColorStop(0.55, "#8fd0f4"); gr.addColorStop(1, "#c7ecff");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const r = 8 + Math.random() * 40; g.fillStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.15})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, 7); g.fill(); }
    g.fillStyle = "#17426b"; g.textAlign = "center";
    g.font = `600 44px ${SANS}`; g.fillText("예은교회 설립 33주년", w / 2, 120);
    g.font = `700 64px ${FONT}`; g.fillText("지금까지 지내온 것", w / 2, 230);
    g.font = `700 150px ${FONT}`; g.fillText("주의 크신 은혜라", w / 2, 410);
    g.font = `500 42px ${SANS}`; g.fillText("믿음으로 살아나고, 믿음으로 살리는 교회", w / 2, 540);
  });
  const scr = new T.Mesh(new T.PlaneGeometry(9.4, 3.76), new T.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  scr.position.set(0, 5.95, FRONT + 0.1); scene.add(scr);
  box(9.7, 4.0, 0.1, mBlack, 0, 5.95, FRONT + 0.02, scene);
  const backdropTex = canvasTex(1200, 440, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2f86d6"); gr.addColorStop(1, "#cfe9fb");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.95)"; g.fillRect(w * 0.79, 70, 16, 140); g.fillRect(w * 0.79 - 42, 112, 100, 16);
    g.font = `700 40px ${SANS}`; g.fillText("예은교회", w * 0.79 + 30, 260);
  });
  const bd = new T.Mesh(new T.PlaneGeometry(8.6, 3.15), new T.MeshBasicMaterial({ map: backdropTex, toneMapped: false }));
  bd.position.set(0, STAGE_H + 1.62, FRONT + 0.05); scene.add(bd);

  /* 강대상 (아크릴 + 크리스털 기둥) */
  function pulpit(x, z, s = 1, withMic = true) {
    const gp = new T.Group(); gp.position.set(x, STAGE_H, z); gp.scale.setScalar(s); scene.add(gp);
    box(1.2, 0.08, 0.7, mBlack, 0, 0.04, 0, gp);
    const top = box(1.35, 0.08, 0.8, mGlass, 0, 1.2, 0, gp); top.rotation.x = -0.12; top.castShadow = false;
    const front = box(1.1, 0.95, 0.04, mGlass, 0, 0.66, 0.3, gp); front.castShadow = false;
    for (const [px, pz] of [[-0.45, -0.25], [0.45, -0.25], [-0.45, 0.25], [0.45, 0.25]]) {
      for (let k = 0; k < 5; k++) cyl(0.055, 0.055, 0.2, mCrystal, px, 0.18 + k * 0.21, pz, gp, 10);
    }
    if (withMic) { const mic = cyl(0.008, 0.008, 0.45, mBlack, 0.3, 1.45, -0.1, gp, 6); mic.rotation.x = 0.5; }
    return gp;
  }
  pulpit(0, FRONT + 4.6, 1.05, false);
  pulpit(-6.4, FRONT + 4.2, 0.9);
  pulpit(6.4, FRONT + 4.2, 0.9);

  /* 꽃꽂이 (크리스털 화병) */
  function flowers(x, y, z, s = 1) {
    const gp = new T.Group(); gp.position.set(x, y, z); gp.scale.setScalar(s); scene.add(gp);
    cyl(0.32, 0.14, 1.0, mCrystal, 0, 0.5, 0, gp, 16);
    const N = 70;
    const ball = new T.InstancedMesh(new T.IcosahedronGeometry(0.11, 1), mat(0xffffff, { roughness: 0.8 }), N);
    const leaf = new T.InstancedMesh(new T.ConeGeometry(0.06, 0.42, 5), mat(0x4f8a45, { roughness: 0.8 }), 40);
    const cols = ["#f7a1b5", "#ffd0dc", "#ffffff", "#f48aa6", "#ffe6ec"].map((c) => new T.Color(c));
    const m4 = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3();
    for (let i = 0; i < N; i++) {
      const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 0.55, h = 1.15 + Math.random() * 0.55 - r * 0.5;
      p.set(Math.cos(a) * r, h, Math.sin(a) * r);
      m4.compose(p, q, new T.Vector3(1, 1, 1).multiplyScalar(0.8 + Math.random() * 0.6)); ball.setMatrixAt(i, m4); ball.setColorAt(i, cols[i % cols.length]);
    }
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * 6.28, r = 0.3 + Math.random() * 0.45;
      p.set(Math.cos(a) * r, 1.1 + Math.random() * 0.5, Math.sin(a) * r);
      q.setFromEuler(new T.Euler(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1));
      m4.compose(p, q, new T.Vector3(1, 1, 1)); leaf.setMatrixAt(i, m4);
    }
    q.identity();
    ball.castShadow = leaf.castShadow = true;
    gp.add(ball, leaf);
  }
  flowers(-2.6, STAGE_H, FRONT + 3.6, 1);
  flowers(2.6, STAGE_H, FRONT + 3.6, 1);
  flowers(-1.6, STAGE_H, STAGE_Z - 0.6, 0.55);
  flowers(4.2, STAGE_H, STAGE_Z - 0.6, 0.5);

  /* 강단 양옆: 흰 의자, 모니터, 스피커 */
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const gp = new T.Group(); gp.position.set(s * (9.6 - k * 1.1), STAGE_H, FRONT + 4.6); gp.rotation.y = s * -0.5; scene.add(gp);
      box(0.8, 0.45, 0.75, mWhite, 0, 0.3, 0, gp); box(0.8, 0.7, 0.15, mWhite, 0, 0.75, -0.32, gp);
      box(0.12, 0.3, 0.75, mWhite, -0.4, 0.6, 0, gp); box(0.12, 0.3, 0.75, mWhite, 0.4, 0.6, 0, gp);
    }
    const mon = box(0.7, 0.45, 0.06, mBlack, s * 8.2, STAGE_H + 1.1, FRONT + 4.2, scene); mon.rotation.x = -0.3;
    cyl(0.02, 0.02, 0.8, mBlack, s * 8.2, STAGE_H + 0.5, FRONT + 4.25, scene, 6);
    // 벽걸이 스피커
    const spk = box(0.7, 1.6, 0.6, mBlack, s * (W / 2 - 0.5), 6.2, FRONT + 3, scene); spk.rotation.y = s * -0.35;
    // 모니터 스피커
    const wedge = box(0.45, 0.26, 0.34, mBlack, s * 1.6, STAGE_H + 0.18, STAGE_Z - 0.4, scene); wedge.rotation.x = -0.4;
    // 선풍기 기둥(사진 속 흰 타워)
    cyl(0.14, 0.16, 1.3, mWhite, s * 4.7, STAGE_H + 0.65, FRONT + 1.2, scene, 16);
  }

  /* 그랜드 피아노 */
  const piano = new T.Group(); piano.position.set(-9.8, 0, STAGE_Z + 2.2); piano.rotation.y = 0.5; scene.add(piano);
  const mPiano = mat(0x0d0d10, { roughness: 0.15, metalness: 0.2, envMapIntensity: 1.5 });
  const shape = new T.Shape(); shape.moveTo(-0.75, -1); shape.lineTo(0.75, -1); shape.lineTo(0.75, 0.2); shape.bezierCurveTo(0.75, 1.2, 0, 0.9, -0.2, 1.2); shape.lineTo(-0.75, 1.2); shape.closePath();
  const body = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: 0.32, bevelEnabled: false }), mPiano);
  body.rotation.x = -Math.PI / 2; body.position.y = 0.68; body.castShadow = true; piano.add(body);
  const lid = new T.Mesh(new T.ShapeGeometry(shape), mPiano); lid.rotation.x = -Math.PI / 2; lid.rotation.y = -0.6; lid.position.set(0.75, 1.02, 0); lid.geometry.translate(-0.75, 0, 0); lid.castShadow = true; piano.add(lid);
  for (const [lx, lz] of [[-0.6, 0.85], [0.6, 0.85], [-0.5, -1.0]]) cyl(0.05, 0.04, 0.68, mPiano, lx, 0.34, lz, piano, 8);
  box(1.4, 0.06, 0.25, mat(0xf4f1e8), 0, 0.99, 1.08, piano);

  /* 계단식 바닥 (뒤로 갈수록 높아짐) + 통로 계단 조명 */
  const mRiser = mat(0xf1ece3, { roughness: 0.7 });
  const mAisle = mat(0xffffff, { map: carpetTex, roughness: 1 });
  for (let r = 1; r <= ROWS; r++) {
    const z0 = TIER0 + r * SP, z1 = r === ROWS ? BACK : z0 + SP, hgt = r * RISE;
    const tier = new T.Mesh(new T.BoxGeometry(W, hgt, z1 - z0), [mRiser, mRiser, mFloor, mRiser, mRiser, mRiser]);
    tier.position.set(0, hgt / 2, (z0 + z1) / 2); tier.castShadow = false; tier.receiveShadow = true;
    tier.userData.walk = true; scene.add(tier); colliders.push(tier);
    // 가운데 통로 카펫
    const run = new T.Mesh(new T.PlaneGeometry(2.6, z1 - z0), mAisle); run.rotation.x = -Math.PI / 2; run.position.set(0, hgt + 0.004, (z0 + z1) / 2); run.receiveShadow = true; scene.add(run);
    // 계단 코 조명 (가운데·양옆 통로)
    for (const [x, w] of [[0, 2.6], [-W / 2 + 0.75, 1.3], [W / 2 - 0.75, 1.3]]) {
      const led = new T.Mesh(new T.PlaneGeometry(w, 0.03), new T.MeshBasicMaterial({ color: 0xfff0d0 })); led.position.set(x, hgt - 0.04, z0 - 0.005); led.rotation.y = Math.PI; scene.add(led);
    }
  }
  // 통로 난간 (가운데 계단 양옆)
  const mRail = mat(0xd9dde3, { metalness: 0.8, roughness: 0.25 });
  for (const sx of [-1.25, 1.25]) {
    const a = new T.Vector3(sx, 0.95 + RISE, TIER0 + SP), b = new T.Vector3(sx, 0.95 + TOP, TIER0 + ROWS * SP);
    const len = a.distanceTo(b);
    const rail = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, len, 8), mRail);
    rail.position.copy(a).lerp(b, 0.5); rail.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); rail.castShadow = true; scene.add(rail);
    for (let r = 1; r <= ROWS; r += 3) cyl(0.025, 0.025, 0.95, mRail, sx, r * RISE + 0.47, TIER0 + r * SP + 0.2, scene, 8);
  }

  /* 회중석: 장의자 (단마다 한 줄, 가운데 통로 기준 좌우) */
  const seatGeo = new T.BoxGeometry(1, 0.08, 0.46), backGeo = new T.BoxGeometry(1, 0.6, 0.07), endGeo = new T.BoxGeometry(0.07, 0.86, 0.62);
  const kickGeo = new T.BoxGeometry(1, 0.38, 0.04);
  for (let r = 0; r < ROWS; r++) {
    const y0 = r * RISE, z = Z0 + r * SP;
    for (const side of [-1, 1]) {
      const x0 = 1.45, x1 = W / 2 - 1.5, len = x1 - x0, cx = side * (x0 + x1) / 2;
      const pew = new T.Group(); pew.position.set(cx, y0, z); scene.add(pew);
      const seat = new T.Mesh(seatGeo, mWood); seat.scale.x = len; seat.position.set(0, 0.45, 0); pew.add(seat);
      const back = new T.Mesh(backGeo, mWood); back.scale.x = len; back.position.set(0, 0.8, 0.26); back.rotation.x = -0.12; pew.add(back);
      const kick = new T.Mesh(kickGeo, mWoodDark); kick.scale.x = len - 0.1; kick.position.set(0, 0.2, 0.2); pew.add(kick);
      for (const ex of [-len / 2, len / 2]) { const e = new T.Mesh(endGeo, mWoodDark); e.position.set(ex, 0.43, 0.06); pew.add(e); }
      // 성경·찬송가 꽂이
      const shelf = new T.Mesh(kickGeo, mWoodDark); shelf.scale.set(len - 0.2, 0.5, 2); shelf.position.set(0, 0.72, 0.33); pew.add(shelf);
      pew.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    }
  }

  /* 뒷벽: 입구 문 + 방송실 창 */
  const mDoor = mat(0x8a5a36, { roughness: 0.5 });
  for (const s of [-1, 1]) {
    box(1.1, 2.6, 0.1, mDoor, s * 0.58, TOP + 1.3, BACK - 0.06, scene);
    box(0.05, 0.5, 0.06, mat(0xd9c18a, { metalness: 0.8, roughness: 0.3 }), s * 0.12, TOP + 1.2, BACK - 0.14, scene);
    box(0.5, 0.6, 0.02, mGlass, s * 0.58, TOP + 1.9, BACK - 0.12, scene);
  }
  box(2.6, 0.2, 0.2, mWhite, 0, TOP + 2.7, BACK - 0.1, scene);
  const booth = box(6, 1.3, 0.05, mGlass, 0, TOP + 4.0, BACK - 0.05, scene); booth.castShadow = false;
  // 출입 표시
  const exitTex = canvasTex(256, 64, (g, w, h) => { g.fillStyle = "#1f9a55"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = `700 36px ${SANS}`; g.textAlign = "center"; g.fillText("로비 · 출입구", w / 2, 45); });
  const exit = new T.Mesh(new T.PlaneGeometry(1, 0.25), new T.MeshBasicMaterial({ map: exitTex })); exit.position.set(0, TOP + 3.05, BACK - 0.12); exit.rotation.y = Math.PI; scene.add(exit);

  /* 조명 */
  scene.add(new T.HemisphereLight(0xfff8ec, 0xc9b9a2, 1.15));
  const sun = new T.DirectionalLight(0xfff1dc, 1.6);
  sun.position.set(6, 16, 10); sun.target.position.set(0, 0, -2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 20, bottom: -20, near: 1, far: 40 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const stageLight = new T.SpotLight(0xfff0d6, 60, 26, 0.7, 0.6, 1.4);
  stageLight.position.set(0, H - 0.8, STAGE_Z + 6); stageLight.target.position.set(0, 1, FRONT + 3); scene.add(stageLight, stageLight.target);
  const screenGlow = new T.PointLight(0x9fd4ff, 14, 12, 1.6); screenGlow.position.set(0, 5, FRONT + 2); scene.add(screenGlow);

  /* 걸을 수 있는 높이 */
  const groundAt = (x, z) => {
    if (z < STAGE_Z) return STAGE_H;
    if (z < STAGE_Z + 0.6) return 0.6;
    if (z < STAGE_Z + 1.2) return 0.3;
    if (z < TIER0 + SP) return 0;
    return Math.min(ROWS, Math.floor((z - TIER0) / SP)) * RISE;
  };
  const bounds = { minX: -W / 2 + 0.6, maxX: W / 2 - 0.6, minZ: FRONT + 0.8, maxZ: BACK - 0.6 };

  /* 은은하게 움직이는 것들 */
  const t0 = performance.now();
  const update = (t) => {
    const k = (t - t0) / 1000;
    screenTex.offset.x = Math.sin(k * 0.05) * 0.004;
    screenGlow.intensity = 13 + Math.sin(k * 0.8) * 1.5;
  };
  const people = [
    { photo: "walk_d", path: [[0.3, 11.2], [0.3, -4.6]], oneway: true, speed: 0.7 },
    { path: [[-6, 2.1], [-8, 2.1]], loop: false, speed: 0.4 },
    ...[[-4.2, 1], [-6.5, 1], [5.2, 2], [3.6, 4], [4.1, 4], [-3, 5], [7.5, 7], [-8.2, 8], [-7.6, 8], [4.4, 10], [-2.6, 3]].map(([x, r]) => ({ path: [[x, Z0 + r * SP - 0.02]], sit: true, face: Math.PI })),
  ];
  return { colliders, groundAt, bounds, update, people, background: 0xece4d6 };
}

/* ---------------- 로비 · 1층 · 2층 (가운데가 뚫린 아트리움) ----------------
   영상 참고: 1층은 뚫린 천장 둘레를 유리 난간이 감싸고, 아래로 로비의 유리 방풍실,
   위로 2층 난간의 화분 줄이 보입니다. 한쪽 벽은 통유리 창.
   x: 서(-) 동(+), z: 창(-, 북) ↔ 대예배실 쪽(+, 남), y: 높이 */
function sign(text, { w = 512, h = 128, bg = "#f7f3ec", fg = "#3b3026", size = 54, font = SANS, border = "#c9b79a" } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); }
    g.fillStyle = fg; g.font = `700 ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + 2);
  });
}
function plane(w, h, material, x, y, z, ry = 0, parent) {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), material);
  m.position.set(x, y, z); m.rotation.y = ry; parent?.add(m); return m;
}

function atrium(scene) {
  const X0 = -15, X1 = 15, Z0 = -11, Z1 = 11;              // 건물 안쪽 벽
  const LV = [0, 4.5], TOPY = 8.6, SLAB = 0.5;              // 로비, 1층 바닥 높이 (로비↔1층만 뚫림, 1층 천장은 막혀 있음)
  const VX0 = -7, VX1 = 7, VZ0 = -6, VZ1 = 4;               // 뚫린 곳(보이드)
  const colliders = [];

  /* 재질 */
  const marbleTex = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = "#e8dcc8"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(${150 + Math.random() * 40},${125 + Math.random() * 30},${95 + Math.random() * 20},${0.12 + Math.random() * 0.14})`;
      g.lineWidth = 1 + Math.random() * 3; g.beginPath();
      let x = Math.random() * w, y = 0; g.moveTo(x, y);
      while (y < h) { x += (Math.random() - 0.5) * 60; y += 20 + Math.random() * 40; g.lineTo(x, y); }
      g.stroke();
    }
    g.strokeStyle = "rgba(140,120,90,.35)"; g.lineWidth = 3;
    g.strokeRect(0, 0, w / 2, h); g.strokeRect(w / 2, 0, w / 2, h);
  }, [1, 1]);
  const mkMarble = (rx, ry) => { const t = marbleTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return mat(0xffffff, { map: t, roughness: 0.45, envMapIntensity: 0.5 }); };
  const floorTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#efe6d6"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { g.strokeStyle = `rgba(170,150,120,${0.08 + Math.random() * 0.08})`; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.random() * w, 0); g.bezierCurveTo(Math.random() * w, h / 3, Math.random() * w, h / 2, Math.random() * w, h); g.stroke(); }
    g.strokeStyle = "rgba(160,140,110,.35)"; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
  }, [1, 1]);
  floorTex.repeat.set(0.4, 0.4);
  const mFloor = mat(0xffffff, { map: floorTex, roughness: 0.22, metalness: 0.0, envMapIntensity: 0.5 });
  const mWhite = mat(0xeeebe4, { roughness: 0.6 });
  const mCeil = mat(0xf1efea, { roughness: 0.95, side: T.DoubleSide });
  const mSteel = mat(0xdfe3e8, { metalness: 0.9, roughness: 0.22 });
  const mDark = mat(0x2b2f36, { roughness: 0.5, metalness: 0.3 });
  const mGlass = new T.MeshPhysicalMaterial({ color: 0xdff3ee, roughness: 0.03, transparent: true, opacity: 0.22, clearcoat: 1, envMapIntensity: 2, side: T.DoubleSide, depthWrite: false });
  const mFrost = new T.MeshPhysicalMaterial({ color: 0x8fc7b8, roughness: 0.35, transparent: true, opacity: 0.85, clearcoat: 0.6 });
  const mWood = mat(0x9a6a43, { roughness: 0.5 });
  const mDoor = mat(0xf1eee8, { roughness: 0.5 });
  const mLeaf = mat(0x3f8a3c, { roughness: 0.8, flatShading: true });
  const mLeaf2 = mat(0x5aa64a, { roughness: 0.8, flatShading: true });
  const mPotW = mat(0xf4f4f2, { roughness: 0.4 });
  const mPotB = mat(0x2a2a2e, { roughness: 0.4 });

  /* 바닥판: 로비는 전체, 1·2층은 가운데가 뚫림 */
  const outer = () => { const s = new T.Shape(); s.moveTo(X0, Z0); s.lineTo(X1, Z0); s.lineTo(X1, Z1); s.lineTo(X0, Z1); s.closePath(); return s; };
  const holePath = () => { const r = 1.6, p = new T.Path(); p.moveTo(VX0 + r, VZ0); p.lineTo(VX1 - r, VZ0); p.quadraticCurveTo(VX1, VZ0, VX1, VZ0 + r); p.lineTo(VX1, VZ1 - r); p.quadraticCurveTo(VX1, VZ1, VX1 - r, VZ1); p.lineTo(VX0 + r, VZ1); p.quadraticCurveTo(VX0, VZ1, VX0, VZ1 - r); p.lineTo(VX0, VZ0 + r); p.quadraticCurveTo(VX0, VZ0, VX0 + r, VZ0); return p; };
  const slabGeo = (withHole) => {
    const s = outer(); if (withHole) s.holes.push(holePath());
    const g = new T.ExtrudeGeometry(s, { depth: SLAB, bevelEnabled: false, curveSegments: 10 });
    g.rotateX(Math.PI / 2); // (x, s) → (x, -d, s): 윗면 y=0, z=s
    // UV를 월드 xz 로
    const pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getZ(i));
    return g;
  };
  LV.forEach((y, i) => {
    const slab = new T.Mesh(slabGeo(i > 0), [mFloor, mWhite]);
    slab.position.y = y; slab.receiveShadow = true; slab.castShadow = i > 0;
    slab.userData.walk = true; scene.add(slab); colliders.push(slab);
    if (i > 0) { // 아래층 천장
      const cg = new T.ShapeGeometry((() => { const s = outer(); s.holes.push(holePath()); return s; })(), 10);
      cg.rotateX(Math.PI / 2);
      const c = new T.Mesh(cg, mCeil); c.position.y = y - SLAB - 0.01; scene.add(c);
    }
  });
  const roof = plane(X1 - X0, Z1 - Z0, mCeil, 0, TOPY, 0); roof.rotation.x = Math.PI / 2; scene.add(roof);

  /* 벽 (대리석) */
  const H = TOPY;
  plane(Z1 - Z0, H, mkMarble((Z1 - Z0) / 2.4, H / 1.2), X0, H / 2, 0, Math.PI / 2, scene).receiveShadow = true;
  plane(Z1 - Z0, H, mkMarble((Z1 - Z0) / 2.4, H / 1.2), X1, H / 2, 0, -Math.PI / 2, scene).receiveShadow = true;
  plane(X1 - X0, H, mkMarble((X1 - X0) / 2.4, H / 1.2), 0, H / 2, Z1, Math.PI, scene).receiveShadow = true;

  /* 북쪽 통유리 창: 해질녘 상계동 아파트 */
  const skyTex = canvasTex(2048, 900, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1d2a5c"); gr.addColorStop(0.55, "#5a5a9a"); gr.addColorStop(0.8, "#f0a7a0"); gr.addColorStop(1, "#ffd9a8");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,255,255,.7)"; g.fillRect(Math.random() * w, Math.random() * h * 0.4, 2, 2); }
    // 수락산 능선
    g.fillStyle = "#3b3f6e"; g.beginPath(); g.moveTo(0, h * 0.62);
    for (let x = 0; x <= w; x += 40) g.lineTo(x, h * (0.55 + Math.sin(x / 260) * 0.05 + Math.sin(x / 90) * 0.012));
    g.lineTo(w, h); g.lineTo(0, h); g.fill();
    // 아파트
    for (let x = 0; x < w; x += 120 + Math.random() * 60) {
      const bw = 70 + Math.random() * 40, bh = h * (0.25 + Math.random() * 0.25);
      g.fillStyle = "#262a4d"; g.fillRect(x, h - bh, bw, bh);
      for (let yy = h - bh + 10; yy < h - 8; yy += 14) for (let xx = x + 6; xx < x + bw - 8; xx += 12) if (Math.random() < 0.45) { g.fillStyle = Math.random() < 0.7 ? "#ffd98a" : "#cfe6ff"; g.fillRect(xx, yy, 6, 7); }
    }
  });
  const win = plane(X1 - X0, H, new T.MeshBasicMaterial({ map: skyTex, toneMapped: false }), 0, H / 2, Z0 - 0.4, 0, scene);
  win.material.color.setScalar(0.85);
  const glassFront = plane(X1 - X0, H, mGlass, 0, H / 2, Z0 - 0.05, 0, scene);
  for (let x = X0; x <= X1 + 0.01; x += 1.5) box(0.08, H, 0.14, mDark, x, H / 2, Z0, scene).castShadow = false;
  for (let y = 0.02; y <= H; y += 1.5) box(X1 - X0, 0.06, 0.12, mDark, 0, y, Z0, scene).castShadow = false;

  /* 다운라이트: 각 층 천장 (보이드 바깥) */
  const dl = new T.InstancedMesh(new T.CircleGeometry(0.12, 18), new T.MeshBasicMaterial({ color: 0xfffaf0 }), 400);
  let n = 0; const M4 = new T.Matrix4(), QD = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0));
  for (const cy of [LV[1] - SLAB - 0.02, TOPY - 0.02]) for (let x = X0 + 1.5; x < X1; x += 2.6) for (let z = Z0 + 1.5; z < Z1; z += 2.6) {
    if (cy < TOPY - 1 && x > VX0 - 0.6 && x < VX1 + 0.6 && z > VZ0 - 0.6 && z < VZ1 + 0.6) continue;
    M4.compose(new T.Vector3(x, cy, z), QD, new T.Vector3(1, 1, 1)); dl.setMatrixAt(n++, M4);
  }
  dl.count = n; scene.add(dl);

  /* 기둥 */
  const mCol = mkMarble(1, 6);
  for (const [x, z] of [[VX0 - 2.4, VZ0 - 2.6], [VX1 + 2.4, VZ0 - 2.6], [VX0 - 2.4, VZ1 + 2.6], [VX1 + 2.4, VZ1 + 2.6]]) box(0.75, TOPY, 0.75, mCol, x, TOPY / 2, z, scene);

  /* 유리 난간 (1·2층 보이드 둘레) */
  const rail = (y) => {
    const segs = [[VX0 + 1.6, VZ0, VX1 - 1.6, VZ0], [VX0 + 1.6, VZ1, VX1 - 1.6, VZ1], [VX0, VZ0 + 1.6, VX0, VZ1 - 1.6], [VX1, VZ0 + 1.6, VX1, VZ1 - 1.6]];
    // 모서리 곡선 근사
    const r = 1.6;
    for (const [cx, cz, a0] of [[VX1 - r, VZ0 + r, -Math.PI / 2], [VX1 - r, VZ1 - r, 0], [VX0 + r, VZ1 - r, Math.PI / 2], [VX0 + r, VZ0 + r, Math.PI]]) {
      for (let k = 0; k < 3; k++) { const a = a0 + (k / 3) * Math.PI / 2, b = a0 + ((k + 1) / 3) * Math.PI / 2; segs.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, cx + Math.cos(b) * r, cz + Math.sin(b) * r]); }
    }
    for (const [ax, az, bx, bz] of segs) {
      const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax);
      const g = new T.Mesh(new T.BoxGeometry(len, 1.0, 0.02), mGlass); g.position.set((ax + bx) / 2, y + 0.55, (az + bz) / 2); g.rotation.y = -ang; scene.add(g);
      const top = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, len, 8), mSteel); top.rotation.z = Math.PI / 2; top.rotation.y = -ang; top.position.set((ax + bx) / 2, y + 1.08, (az + bz) / 2); scene.add(top);
      const steps = Math.max(1, Math.round(len / 1.4));
      for (let k = 0; k <= steps; k++) { const t = k / steps; cyl(0.025, 0.025, 1.08, mSteel, ax + (bx - ax) * t, y + 0.54, az + (bz - az) * t, scene, 8); }
    }
  };
  rail(LV[1]);

  /* 소품 */
  function ficus(x, y, z, s = 1, black = false) {
    const g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
    if (black) box(0.5, 0.6, 0.5, mPotB, 0, 0.3, 0, g); else cyl(0.28, 0.24, 0.62, mPotW, 0, 0.31, 0, g, 18);
    cyl(0.04, 0.06, 1.3, mWood, 0, 1.2, 0, g, 6);
    const N = 9;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.28, r = 0.25 + Math.random() * 0.25;
      const b = new T.Mesh(new T.IcosahedronGeometry(0.26 + Math.random() * 0.12, 0), i % 2 ? mLeaf : mLeaf2);
      b.position.set(Math.cos(a) * r, 1.75 + Math.random() * 0.55, Math.sin(a) * r); b.castShadow = true; g.add(b);
    }
    return g;
  }
  function orchid(x, y, z) {
    const g = new T.Group(); g.position.set(x, y, z); scene.add(g);
    cyl(0.25, 0.2, 0.3, mPotW, 0, 0.15, 0, g, 16);
    const im = new T.InstancedMesh(new T.IcosahedronGeometry(0.06, 0), mat(0xffffff, { roughness: 0.7 }), 60);
    const c1 = new T.Color("#c48ae6"), c2 = new T.Color("#f6f0ff"), m = new T.Matrix4();
    for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = Math.random() * 0.35; m.makeTranslation(Math.cos(a) * r, 0.45 + Math.random() * 0.35, Math.sin(a) * r); im.setMatrixAt(i, m); im.setColorAt(i, i % 5 ? c1 : c2); }
    g.add(im);
  }
  function palm(x, y, z) {
    const g = new T.Group(); g.position.set(x, y, z); scene.add(g);
    box(0.45, 0.55, 0.45, mPotB, 0, 0.27, 0, g);
    for (let i = 0; i < 12; i++) { const l = new T.Mesh(new T.ConeGeometry(0.08, 1.2, 4), mLeaf2); const a = (i / 12) * 6.28; l.position.set(Math.cos(a) * 0.3, 1.1, Math.sin(a) * 0.3); l.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); g.add(l); }
  }
  /* 벽에 붙은 문 + 이름표 */
  function door(x, y, z, ry, label, { frost = false, icon = "", w = 1.1 } = {}) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    box(w + 0.16, 2.36, 0.06, mDark, 0, 1.18, 0.01, g);
    box(w, 2.25, 0.07, frost ? mFrost : mDoor, 0, 1.13, 0.04, g);
    box(0.04, 0.32, 0.05, mSteel, w / 2 - 0.12, 1.05, 0.1, g);
    if (icon) plane(0.22, 0.32, new T.MeshBasicMaterial({ map: sign(icon, { w: 128, h: 192, bg: "rgba(0,0,0,0)", fg: icon === "♀" ? "#e0457b" : "#2f6fe0", size: 150, border: null }), transparent: true }), 0, 1.55, 0.09, 0, g);
    if (label) plane(0.9, 0.22, new T.MeshBasicMaterial({ map: sign(label, { size: label.length > 7 ? 40 : 54 }) }), 0, 2.62, 0.05, 0, g);
    return g;
  }

  /* ===== 로비 (y=0) ===== */
  // 유리 방풍실 (북쪽 출입구)
  const vest = new T.Group(); vest.position.set(0, 0, Z0 + 1.4); scene.add(vest);
  for (const [w, d, x, z] of [[6, 0.03, 0, 1.4], [0.03, 2.8, -3, 0], [0.03, 2.8, 3, 0]]) { const p = box(w, 2.9, d, mGlass, x, 1.45, z, vest); p.castShadow = false; }
  box(6.1, 0.12, 2.9, mSteel, 0, 2.95, 0, vest);
  for (const x of [-3, -1, 1, 3]) box(0.06, 2.9, 0.06, mSteel, x, 1.45, 1.4, vest);
  box(2, 0.01, 1.2, mat(0x5b4a3a, { roughness: 1 }), 0, 0.01, 2.2, vest);
  const exitS = sign("비상구", { w: 256, h: 96, bg: "#1f9a55", fg: "#fff", size: 50, border: null });
  plane(0.6, 0.22, new T.MeshBasicMaterial({ map: exitS }), 0, 3.2, 1.46, 0, vest);
  // 대예배실 문 (남쪽 벽)
  for (const s of [-1, 1]) {
    box(1.5, 3, 0.1, mWood, s * 0.78, 1.5, Z1 - 0.06, scene);
    box(0.05, 0.7, 0.06, mat(0xd9c18a, { metalness: 0.8, roughness: 0.3 }), s * 0.12, 1.3, Z1 - 0.14, scene);
  }
  box(3.5, 0.25, 0.25, mDark, 0, 3.12, Z1 - 0.12, scene);
  plane(2.4, 0.5, new T.MeshBasicMaterial({ map: sign("대 예 배 실", { w: 768, h: 160, bg: "#3b2f25", fg: "#f3e3c3", size: 96, font: FONT, border: null }) }), 0, 3.75, Z1 - 0.06, Math.PI, scene);
  // 헌금봉투대
  const offer = new T.Group(); offer.position.set(5.2, 0, Z1 - 0.6); offer.rotation.y = Math.PI; scene.add(offer);
  box(1.6, 1.0, 0.5, mWood, 0, 0.5, 0, offer);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) box(0.22, 0.32, 0.04, mat(["#fbe7e9", "#e8f2fb", "#fff6d9"][c % 3]), -0.6 + c * 0.24, 1.12 + r * 0.03, -0.12 + r * 0.14, offer);
  plane(1.2, 0.25, new T.MeshBasicMaterial({ map: sign("헌금봉투", { size: 60 }) }), 0, 1.55, 0.24, 0, offer);
  // 벤치
  for (const z of [-2, 2]) { const b = new T.Group(); b.position.set(X0 + 1.2, 0, z); b.rotation.y = Math.PI / 2; scene.add(b); box(2.4, 0.1, 0.5, mWood, 0, 0.45, 0, b); box(0.1, 0.45, 0.45, mDark, -1.05, 0.22, 0, b); box(0.1, 0.45, 0.45, mDark, 1.05, 0.22, 0, b); }
  // 계단실 문
  door(X1 - 0.02, LV[0], 7, -Math.PI / 2, "계단 ↑1F ↓B1");
  ficus(-4.8, 0, Z0 + 1.2, 1.1); ficus(4.8, 0, Z0 + 1.2, 1.1);
  ficus(X0 + 1, 0, 6, 1.2); orchid(3.5, 0, Z1 - 0.8); orchid(-3.5, 0, Z1 - 0.8);

  /* ===== 1층 (y=4.5) : 자판기 라운지 · 주차장 출입문 · 남자 화장실 ===== */
  const y1 = LV[1];
  // 주차장 쪽 유리문 (서쪽 벽) + 크리스마스 트리
  const pd = new T.Group(); pd.position.set(X0 + 0.05, y1, 0); pd.rotation.y = Math.PI / 2; scene.add(pd);
  box(3.4, 2.9, 0.05, mGlass, 0, 1.45, 0, pd).castShadow = false;
  for (const x of [-1.7, 0, 1.7]) box(0.07, 2.9, 0.08, mDark, x, 1.45, 0, pd);
  box(3.5, 0.1, 0.1, mDark, 0, 2.92, 0, pd);
  plane(3.4, 2.9, new T.MeshBasicMaterial({ color: 0x1c2342 }), 0, 1.45, -0.06, 0, pd);
  box(1.6, 0.01, 1.0, mat(0xb38a4a, { roughness: 1 }), 0, 0.01, 0.8, pd);
  plane(0.6, 0.22, new T.MeshBasicMaterial({ map: exitS }), 0, 3.15, 0.06, 0, pd);
  const tree = new T.Group(); tree.position.set(X0 + 1.4, y1, -3.6); scene.add(tree);
  const mTree = mat(0x2f6b3a, { roughness: 0.8, flatShading: true });
  for (let i = 0; i < 4; i++) { const c = new T.Mesh(new T.ConeGeometry(1.1 - i * 0.22, 1.0, 9), mTree); c.position.y = 0.8 + i * 0.55; c.castShadow = true; tree.add(c); }
  const orn = new T.InstancedMesh(new T.IcosahedronGeometry(0.07, 1), mat(0xffffff, { roughness: 0.2, metalness: 0.4 }), 70);
  const lights = new T.InstancedMesh(new T.IcosahedronGeometry(0.025, 0), new T.MeshBasicMaterial({ color: 0xfff2b0 }), 140);
  const oc = ["#d6283b", "#f2c14e", "#e9eef5", "#c41e3a"].map((c) => new T.Color(c)), mm = new T.Matrix4();
  for (let i = 0; i < 70; i++) { const h = Math.random() * 2.2, r = (1.1 - h * 0.42) * 0.92, a = Math.random() * 6.28; mm.makeTranslation(Math.cos(a) * r, 0.45 + h, Math.sin(a) * r); orn.setMatrixAt(i, mm); orn.setColorAt(i, oc[i % 4]); }
  for (let i = 0; i < 140; i++) { const h = (i / 140) * 2.3, r = (1.1 - h * 0.42) * 0.97, a = i * 0.55; mm.makeTranslation(Math.cos(a) * r, 0.4 + h, Math.sin(a) * r); lights.setMatrixAt(i, mm); }
  tree.add(orn, lights);
  const star = new T.Mesh(new T.OctahedronGeometry(0.16), new T.MeshBasicMaterial({ color: 0xffe27a })); star.position.y = 2.95; tree.add(star);
  box(0.9, 0.3, 0.9, mat(0xffffff), 0, 0.15, 0, tree);
  const treeGlow = new T.PointLight(0xffd59a, 4, 5, 1.6); treeGlow.position.set(0.8, 1.6, 0.6); tree.add(treeGlow);
  // 라운지: 흰 원탁 + 분홍·회색 의자
  const mPink = mat(0xf3a7c0, { roughness: 0.7 }), mGrey = mat(0xc9c6c2, { roughness: 0.8 }), mGold = mat(0xd4b06a, { metalness: 0.9, roughness: 0.3 });
  function chair(x, z, ry, pink) {
    const g = new T.Group(); g.position.set(x, y1, z); g.rotation.y = ry; scene.add(g);
    const m = pink ? mPink : mGrey;
    box(0.46, 0.08, 0.44, m, 0, 0.47, 0, g); const b = box(0.46, 0.5, 0.06, m, 0, 0.76, -0.22, g); b.rotation.x = 0.1;
    for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) cyl(0.012, 0.012, 0.46, mGold, lx, 0.23, lz, g, 6);
  }
  const tables = [[-9.5, 7.6], [-6.8, 9.3], [-3.6, 7.4], [-0.8, 9.2]];
  tables.forEach(([x, z], i) => {
    cyl(0.48, 0.48, 0.04, mat(0xffffff, { roughness: 0.2 }), x, y1 + 0.74, z, scene, 28); cyl(0.05, 0.05, 0.72, mGold, x, y1 + 0.37, z, scene, 8); cyl(0.25, 0.25, 0.03, mGold, x, y1 + 0.015, z, scene, 16);
    [0, 1, 2, 3].forEach((k) => { const a = k * Math.PI / 2 + 0.4; chair(x + Math.sin(a) * 0.72, z + Math.cos(a) * 0.72, a + Math.PI, (k + i) % 2 === 0); });
  });
  // 자판기 · 정수기 · 분리수거함
  const vend = new T.Group(); vend.position.set(3.4, y1, Z1 - 0.5); vend.rotation.y = Math.PI; scene.add(vend);
  box(1.0, 1.85, 0.8, mat(0xb9b3a8, { metalness: 0.6, roughness: 0.35 }), 0, 0.93, 0, vend);
  const vtex = canvasTex(256, 384, (g, w, h) => {
    g.fillStyle = "#e9f6ff"; g.fillRect(0, 0, w, h);
    const cols = ["#e63946", "#f4a261", "#2a9d8f", "#264653", "#e9c46a", "#8ecae6"];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { g.fillStyle = cols[(r + c * 2) % 6]; g.fillRect(14 + c * 39, 18 + r * 58, 26, 44); g.fillStyle = "#fff"; g.fillRect(18 + c * 39, 24 + r * 58, 18, 8); }
  });
  plane(0.62, 1.1, new T.MeshBasicMaterial({ map: vtex, toneMapped: false }), -0.12, 1.15, 0.41, 0, vend);
  box(0.5, 1.15, 0.45, mat(0xffffff, { roughness: 0.3 }), 4.4, y1 + 0.58, Z1 - 0.4, scene);
  box(0.16, 0.2, 0.05, mat(0xf2b134), 4.4, y1 + 1.0, Z1 - 0.65, scene);
  box(0.55, 0.75, 0.4, mat(0xf6f6f2), 5.1, y1 + 0.38, Z1 - 0.35, scene);
  cyl(0.22, 0.22, 0.75, mat(0xe9e6d8), 5.75, y1 + 0.38, Z1 - 0.35, scene, 16);
  palm(2.2, y1, Z1 - 0.5);
  orchid(VX0 - 0.6, y1, VZ1 + 0.6); orchid(VX1 + 0.6, y1, VZ0 - 0.6);
  // 난간 따라 화분 줄 (동쪽 복도)
  for (let x = VX0 + 1.2; x <= VX1 - 1.2; x += 1.9) ficus(x, y1, VZ0 - 0.65, 0.95, Math.round(x) % 2 === 0);
  // 남자 화장실 · 계단실
  door(X1 - 0.02, y1, -1.5, -Math.PI / 2, "남자 화장실", { frost: true, icon: "♂", w: 1.2 });
  door(X1 - 0.02, y1, 7, -Math.PI / 2, "계단 ↑2F ↓L");
  plane(1.2, 0.3, new T.MeshBasicMaterial({ map: sign("1F", { w: 256, h: 96, bg: "#3b3026", fg: "#fff", size: 60, border: null }) }), X1 - 0.03, y1 + 3.2, 4.2, -Math.PI / 2, scene);

  /* 조명 */
  scene.add(new T.HemisphereLight(0xfff3e0, 0xa8957a, 0.85));
  const sun = new T.DirectionalLight(0xfff0d8, 0.9);
  sun.position.set(-8, 24, 14); sun.target.position.set(0, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 18, bottom: -18, near: 1, far: 60 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  for (const y of [2.6, 7.6]) { const p = new T.PointLight(0xffe2bf, 6, 14, 1.6); p.position.set(0, y, -1); scene.add(p); }

  /* 걷기: 층 높이와 보이드 막기 */
  const level = (y) => Math.max(0, Math.min(1, Math.round((y - 1.65) / 4.5)));
  const groundAt = (x, z, y = 1.65) => LV[level(y)];
  const blocked = (x, z, y = 1.65) => level(y) > 0 && x > VX0 - 0.45 && x < VX1 + 0.45 && z > VZ0 - 0.45 && z < VZ1 + 0.45;
  const bounds = { minX: X0 + 0.5, maxX: X1 - 0.5, minZ: Z0 + 0.6, maxZ: Z1 - 0.5 };
  // 층 사이 이동은 뚫린 곳 가운데를 지나서
  const via = (a, b) => (Math.abs(a[1] - b[1]) > 2 ? [0, (a[1] + b[1]) / 2, (VZ0 + VZ1) / 2] : null);
  const t0 = performance.now();
  const update = (t) => {
    const k = (t - t0) / 1000;
    lights.material.color.setHSL(0.13, 1, 0.75 + Math.sin(k * 3) * 0.1);
    star.rotation.y = k * 0.8;
  };
  const people = [
    { photo: "walk_b", path: [[-11, 0, -7], [-11, 0, 8], [10, 0, 8], [10, 0, -7]], loop: true },
    { photo: "walk_a", path: [[-3, 0, 6.5], [6, 0, 6.5]] },
    { photo: "walk_a", path: [[-10, 4.5, -8], [-10, 4.5, 6], [9, 4.5, 6]], speed: 0.8 },
    { photo: "walk_b", path: [[-6, 4.5, 8.6], [3, 4.5, 8.6]] },
    { photo: "st_boys", path: [[-8.6, 4.5, 5.2]] },
    { photo: "st_navy", path: [[4.2, 4.5, 8.8]] },
    { path: [[-5.8, 4.5, 7.6]], sit: true, face: Math.PI },
  ];
  return { colliders, groundAt, blocked, bounds, via, update, people, background: 0x1d2440, exposure: 1.0, envIntensity: 0.6 };
}
/* ---------------- 3층 식당 ----------------
   영상 참고: 긴 흰 테이블 여러 줄 + 흰 의자, 오른쪽 창가 롤스크린, 안쪽 벽 TV, 왼쪽 배식대, 흰 기둥.
   x: 서(-12, 배식대) ~ 동(+12, 창) / z: 북(-9, TV) ~ 남(+9, 입구) */
function dining(scene) {
  const X0 = -12, X1 = 12, Z0 = -9, Z1 = 9, H = 3.2;
  const colliders = [];
  const floorTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#e7dfd0"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "120,100,80"},.05)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = "rgba(150,130,100,.25)"; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
  }, [(X1 - X0) / 1.2, (Z1 - Z0) / 1.2]);
  const mFloor = mat(0xffffff, { map: floorTex, roughness: 0.4, envMapIntensity: 0.5 });
  const mWall = mat(0xf2efe9, { roughness: 0.9 });
  const mCeil = mat(0xf6f5f1, { roughness: 0.95 });
  const mWhite = mat(0xfbfbf8, { roughness: 0.35 });
  const mSteel = mat(0xd6dade, { metalness: 0.85, roughness: 0.25 });
  const mGrey = mat(0x9aa0a6, { roughness: 0.5 });
  const mDark = mat(0x26282d, { roughness: 0.4, metalness: 0.2 });
  const mGlass = new T.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.03, transparent: true, opacity: 0.25, clearcoat: 1, depthWrite: false });

  const floor = plane(X1 - X0, Z1 - Z0, mFloor, 0, 0, 0); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); colliders.push(floor);
  const ceil = plane(X1 - X0, Z1 - Z0, mCeil, 0, H, 0); ceil.rotation.x = Math.PI / 2; scene.add(ceil);
  plane(X1 - X0, H, mWall, 0, H / 2, Z0, 0, scene).receiveShadow = true;
  plane(X1 - X0, H, mWall, 0, H / 2, Z1, Math.PI, scene).receiveShadow = true;
  plane(Z1 - Z0, H, mWall, X0, H / 2, 0, Math.PI / 2, scene).receiveShadow = true;
  box(X1 - X0, 0.1, 0.03, mGrey, 0, 0.05, Z0 + 0.02, scene); box(0.03, 0.1, Z1 - Z0, mGrey, X0 + 0.02, 0.05, 0, scene);

  /* 동쪽 창 + 롤스크린 */
  const outTex = canvasTex(1024, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#9ec9ee"); gr.addColorStop(1, "#e8f1f7"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 90 + Math.random() * 50) { const bh = 80 + Math.random() * 120; g.fillStyle = "#c9cfd8"; g.fillRect(x, h - bh, 60, bh); g.fillStyle = "#aab2bd"; for (let y = h - bh + 8; y < h; y += 12) g.fillRect(x + 4, y, 52, 2); }
  });
  plane(Z1 - Z0, H, new T.MeshBasicMaterial({ map: outTex, toneMapped: false }), X1 + 0.3, H / 2, 0, -Math.PI / 2, scene);
  plane(Z1 - Z0, H, mGlass, X1, H / 2, 0, -Math.PI / 2, scene);
  const mBlind = mat(0xf4f1ea, { roughness: 0.95, transparent: true, opacity: 0.93, side: T.DoubleSide });
  for (let z = Z0 + 1; z < Z1 - 0.5; z += 2.0) {
    const drop = 0.9 + ((z * 7) % 3) * 0.45;
    plane(1.85, drop, mBlind, X1 - 0.12, H - drop / 2 - 0.05, z + 0.45, -Math.PI / 2, scene);
    box(0.06, 0.08, 1.9, mWhite, X1 - 0.1, H - 0.05, z + 0.45, scene);
    box(0.14, H, 0.14, mGrey, X1 - 0.05, H / 2, z - 0.55, scene).castShadow = false;
  }
  box(0.3, 0.6, Z1 - Z0, mWall, X1 - 0.15, 0.3, 0, scene); // 창 아래 턱

  /* 천장: 시스템 에어컨 + 둥근 조명 */
  for (let x = -8; x <= 8; x += 5.3) for (let z = -6; z <= 6; z += 4) {
    box(0.95, 0.06, 0.95, mat(0xe9e9e6), x, H - 0.03, z, scene).castShadow = false;
    box(0.5, 0.065, 0.5, mGrey, x, H - 0.03, z, scene).castShadow = false;
  }
  const dl = new T.InstancedMesh(new T.CircleGeometry(0.13, 18), new T.MeshBasicMaterial({ color: 0xfffaf0 }), 200);
  let n = 0; const M = new T.Matrix4(), Q = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0));
  for (let x = X0 + 1.6; x < X1; x += 2.4) for (let z = Z0 + 1.2; z < Z1; z += 2.4) { M.compose(new T.Vector3(x, H - 0.01, z), Q, new T.Vector3(1, 1, 1)); dl.setMatrixAt(n++, M); }
  dl.count = n; scene.add(dl);

  /* 기둥 */
  for (const [x, z] of [[-4.5, -3], [4.5, -3], [-4.5, 4], [4.5, 4]]) box(0.6, H, 0.6, mWhite, x, H / 2, z, scene);

  /* 북쪽 벽 TV */
  const tvTex = canvasTex(640, 360, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#ffd9a8"); gr.addColorStop(1, "#ffb3c7"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#5a2d1e"; g.textAlign = "center"; g.font = `700 54px ${FONT}`; g.fillText("오늘도 맛있게 드세요", w / 2, h / 2 - 10);
    g.font = `500 30px ${SANS}`; g.fillText("예은교회 식당", w / 2, h / 2 + 50);
  });
  box(2.3, 1.35, 0.08, mDark, -1, 1.85, Z0 + 0.05, scene);
  plane(2.18, 1.23, new T.MeshBasicMaterial({ map: tvTex, toneMapped: false }), -1, 1.85, Z0 + 0.1, 0, scene);

  /* 서쪽 배식대 */
  const counter = new T.Group(); counter.position.set(X0 + 0.9, 0, -1.5); scene.add(counter);
  box(1.2, 0.9, 9, mWhite, 0, 0.45, 0, counter);
  box(1.3, 0.05, 9.1, mSteel, 0, 0.92, 0, counter);
  box(0.02, 0.45, 9, mGlass, 0.45, 1.25, 0, counter).castShadow = false;
  box(0.6, 0.03, 9, mSteel, 0.2, 1.48, 0, counter);
  const pots = [[0xd9534f, -3], [0xf0ad4e, -1.6], [0xffffff, -0.2], [0x8cc152, 1.2], [0xffffff, 2.6]];
  for (const [c, z] of pots) { cyl(0.3, 0.28, 0.25, mSteel, -0.1, 1.06, z, counter, 20); cyl(0.27, 0.27, 0.02, mat(c, { roughness: 0.6 }), -0.1, 1.17, z, counter, 20); }
  for (let i = 0; i < 12; i++) cyl(0.12, 0.12, 0.02, mWhite, 0.2, 0.95 + i * 0.022, 3.8, counter, 16);
  plane(1.2, 0.3, new T.MeshBasicMaterial({ map: sign("배식대", { size: 60 }) }), X0 + 0.02, 2.2, -1.5, Math.PI / 2, scene);
  box(0.6, 1.0, 0.5, mWhite, X0 + 0.4, 0.5, 4.2, scene); // 정수기
  box(0.14, 0.18, 0.04, mat(0x5ab0f0), X0 + 0.68, 1.0, 4.2, scene).rotation.y = Math.PI / 2;

  /* 긴 테이블 + 흰 의자 */
  const tables = [];
  for (const cx of [-1.6, 6.2]) for (let z = -6.6; z <= 6.8; z += 2.2) tables.push([cx, z]);
  const LEN = 5.4;
  const top = new T.InstancedMesh(new T.BoxGeometry(LEN, 0.04, 0.78), mWhite, tables.length);
  const legI = new T.InstancedMesh(new T.BoxGeometry(0.05, 0.72, 0.6), mGrey, tables.length * 2);
  const seats = [];
  const m4 = new T.Matrix4(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1);
  tables.forEach(([x, z], i) => {
    m4.compose(new T.Vector3(x, 0.74, z), q, one); top.setMatrixAt(i, m4);
    m4.compose(new T.Vector3(x - LEN / 2 + 0.2, 0.36, z), q, one); legI.setMatrixAt(i * 2, m4);
    m4.compose(new T.Vector3(x + LEN / 2 - 0.2, 0.36, z), q, one); legI.setMatrixAt(i * 2 + 1, m4);
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) seats.push([x - LEN / 2 + 0.45 + k * 0.9, z + s * 0.62, s]);
  });
  const seatI = new T.InstancedMesh(new T.BoxGeometry(0.42, 0.04, 0.4), mWhite, seats.length);
  const backI = new T.InstancedMesh(new T.BoxGeometry(0.42, 0.38, 0.03), mWhite, seats.length);
  const cLegI = new T.InstancedMesh(new T.CylinderGeometry(0.015, 0.015, 0.45, 6), mWhite, seats.length * 4);
  seats.forEach(([x, z, s], i) => {
    m4.compose(new T.Vector3(x, 0.45, z), q, one); seatI.setMatrixAt(i, m4);
    m4.compose(new T.Vector3(x, 0.68, z + s * 0.2), q, one); backI.setMatrixAt(i, m4);
    [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]].forEach(([lx, lz], k) => { m4.compose(new T.Vector3(x + lx, 0.225, z + lz), q, one); cLegI.setMatrixAt(i * 4 + k, m4); });
  });
  for (const im of [top, legI, seatI, backI, cLegI]) { im.castShadow = im.receiveShadow = true; scene.add(im); }
  // 테이블 위 물티슈·컵 조금
  for (let i = 0; i < tables.length; i += 2) { const [x, z] = tables[i]; box(0.2, 0.08, 0.12, mat(0x9fd3f0), x + 1.2, 0.8, z, scene); }

  /* 남쪽 입구 문 + 계단 표지 */
  box(1.0, 2.2, 0.06, mWhite, -9.5, 1.1, Z1 - 0.04, scene);
  box(0.04, 0.3, 0.05, mSteel, -9.1, 1.0, Z1 - 0.09, scene);
  plane(0.9, 0.36, new T.MeshBasicMaterial({ map: sign("식당 CAFETERIA", { w: 512, h: 200, bg: "#5a4637", fg: "#fff", size: 54, border: null }) }), -7.8, 2.0, Z1 - 0.02, Math.PI, scene);
  // 카트
  box(0.7, 0.85, 0.5, mWhite, 10.2, 0.5, 6.5, scene);

  scene.add(new T.HemisphereLight(0xfffaf0, 0xb8a98f, 1.0));
  const sun = new T.DirectionalLight(0xfff4e2, 1.1);
  sun.position.set(14, 10, -4); sun.target.position.set(0, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 12, bottom: -12, near: 1, far: 40 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  for (const [x, z] of [[-6, -4], [3, -4], [-6, 4], [3, 4]]) { const p = new T.PointLight(0xfff0d8, 4, 9, 1.6); p.position.set(x, H - 0.4, z); scene.add(p); }

  const groundAt = () => 0;
  const bounds = { minX: X0 + 1.8, maxX: X1 - 0.6, minZ: Z0 + 0.6, maxZ: Z1 - 0.5 };
  const people = [
    { photo: "walk_a", path: [[-5, 7.6], [-5, -7.6]], speed: 0.8 },
    { photo: "walk_b", path: [[2.4, -7.6], [2.4, 7.6], [9, 7.6]] },
    { photo: "st_vest", path: [[-9.6, 5.6]] },
    { path: [[-9.8, -4], [-9.8, 3]], speed: 0.6 },
    ...[[-2.3, -4.4], [-0.9, -2.2], [-2.3, 2.2], [5.5, -4.4], [6.9, 0], [5.5, 4.4]].map(([x, z], i) => ({ path: [[x, z]], sit: true, face: i % 2 ? -Math.PI / 2 : Math.PI / 2 })),
  ];
  return { colliders, groundAt, bounds, update() {}, people, background: 0xe8f1f7, exposure: 0.92, envIntensity: 0.5 };
}
/* ---------------- B1 (지하 1층) ----------------
   영상 참고: 흰 패널 벽의 긴 복도, 청록 러너, 유리벽 소예배실(흰 의자 둥글게, 청록 격자 배경, 방송 책상),
   성가대실(파란 접이식 의자, 분홍 트리), 거울 벽 다목적실, 실내 창, 화장실, 다용도실, 엘리베이터 앞 화분.
   x: 서(-20, 계단·엘리베이터) ~ 동(+20) / z: 북쪽 방들(-11..0) | 복도(0..3) | 남쪽 방들(3..11) */
function b1(scene) {
  const X0 = -20, X1 = 20, ZN = -11, ZS = 11, CZ0 = 0, CZ1 = 3, H = 3.0, T_ = 0.12;
  const colliders = [];
  const panelTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#e9e9e5"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(120,120,110,${Math.random() * 0.04})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = "rgba(150,150,140,.5)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h * 0.62); g.lineTo(w / 2, h * 0.62); g.moveTo(w / 2, h * 0.3); g.lineTo(w, h * 0.3); g.stroke();
    g.strokeRect(0, 0, w, h);
  }, [1, 1]);
  const panelMat = (len) => { const t = panelTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(len / 2.4, 1); return mat(0xffffff, { map: t, roughness: 0.8 }); };
  const tileTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#f4f3f0"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(160,160,150,.4)"; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }, [(X1 - X0) / 0.6, (ZS - ZN) / 0.6]);
  const mFloor = mat(0xffffff, { map: tileTex, roughness: 0.25, envMapIntensity: 0.6 });
  const mVinyl = mat(0x9fbcbc, { roughness: 0.6 });
  const mTeal = mat(0x5fb7c6, { roughness: 0.8 });
  const mWhite = mat(0xfbfbf8, { roughness: 0.4 });
  const mSteel = mat(0xd6dade, { metalness: 0.85, roughness: 0.25 });
  const mGrey = mat(0x8d949b, { roughness: 0.5 });
  const mDark = mat(0x24262b, { roughness: 0.4, metalness: 0.2 });
  const mGlass = new T.MeshPhysicalMaterial({ color: 0xe3f4f2, roughness: 0.03, transparent: true, opacity: 0.2, clearcoat: 1, depthWrite: false, side: T.DoubleSide });
  const mFrost = new T.MeshPhysicalMaterial({ color: 0x9ec9c0, roughness: 0.35, transparent: true, opacity: 0.85 });

  /* 바닥·천장 */
  const floor = plane(X1 - X0, ZS - ZN, mFloor, 0, 0, 0); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); colliders.push(floor);
  const chapelFloor = plane(15.8, 10.8, mVinyl, -12, 0.003, -5.5); chapelFloor.rotation.x = -Math.PI / 2; chapelFloor.receiveShadow = true; scene.add(chapelFloor); colliders.push(chapelFloor);
  const runner = plane(16, 0.7, mTeal, -12, 0.005, 0.5); runner.rotation.x = -Math.PI / 2; scene.add(runner);
  const ceil = plane(X1 - X0, ZS - ZN, mat(0xf7f7f4, { roughness: 0.95 }), 0, H, 0); ceil.rotation.x = Math.PI / 2; scene.add(ceil);
  const dl = new T.InstancedMesh(new T.CircleGeometry(0.1, 16), new T.MeshBasicMaterial({ color: 0xfffaf0 }), 300);
  let n = 0; const M = new T.Matrix4(), Q = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0));
  for (let x = X0 + 1; x < X1; x += 2.2) for (const z of [-9, -6.5, -4, -1.5, 1.5, 5, 8]) { M.compose(new T.Vector3(x, H - 0.01, z), Q, new T.Vector3(1, 1, 1)); dl.setMatrixAt(n++, M); }
  dl.count = n; scene.add(dl);

  /* 벽 도구: z 고정 벽 (x0..x1), 문 구멍 [a,b], 창 [a,b] */
  function wallX(z, x0, x1, { doors = [], windows = [], m } = {}) {
    const cuts = [...doors.map(([a, b]) => [a, b, "d"]), ...windows.map(([a, b]) => [a, b, "w"])].sort((p, q) => p[0] - q[0]);
    let x = x0; const mm = m || panelMat(x1 - x0);
    const seg = (a, b, y0, y1) => { if (b - a < 0.01) return; const s = box(b - a, y1 - y0, T_, mm, (a + b) / 2, (y0 + y1) / 2, z); s.castShadow = false; };
    for (const [a, b, k] of cuts) {
      seg(x, a, 0, H);
      if (k === "d") seg(a, b, 2.2, H);
      else { seg(a, b, 0, 1.0); seg(a, b, 2.1, H); box(b - a, 1.1, 0.02, mGlass, (a + b) / 2, 1.55, z).castShadow = false; scene.add(box(b - a, 0.05, 0.16, mGrey, (a + b) / 2, 1.0, z)); }
      x = b;
    }
    seg(x, x1, 0, H);
  }
  function wallZ(x, z0, z1, opts = {}) { // x 고정 벽
    const g = new T.Group(); g.position.set(x, 0, 0); g.rotation.y = Math.PI / 2; scene.add(g);
    const save = scene; // wallX 를 재사용하기 위해 임시로 그룹에 추가
    const len = z1 - z0, mm = panelMat(len);
    const s = box(len, H, T_, mm, -(z0 + z1) / 2, H / 2, 0, g); s.castShadow = false;
    return g;
  }
  // 바깥 벽
  for (const [z, ry] of [[ZN, 0], [ZS, Math.PI]]) plane(X1 - X0, H, panelMat(X1 - X0), 0, H / 2, z, ry, scene);
  for (const [x, ry] of [[X0, Math.PI / 2], [X1, -Math.PI / 2]]) plane(ZS - ZN, H, panelMat(ZS - ZN), x, H / 2, 0, ry, scene);

  /* 복도 북쪽: 소예배실(유리벽) · 성가대실 · 다목적실 A */
  // 소예배실 유리벽 x -20..-4
  box(16, 0.08, 0.1, mSteel, -12, H - 0.25, CZ0, scene); box(16, H - 0.25, 0.02, mGlass, -12, (H - 0.25) / 2, CZ0, scene).castShadow = false;
  box(16, 0.25, T_, panelMat(16), -12, H - 0.12, CZ0, scene);
  for (let x = -19.5; x <= -4.4; x += 1.5) box(0.05, H - 0.25, 0.08, mSteel, x, (H - 0.25) / 2, CZ0, scene);
  for (const dx of [-0.08, 0.08]) cyl(0.025, 0.025, 1.0, mSteel, -12 + dx, 1.1, CZ0 + 0.08, scene, 8);
  plane(1.2, 0.3, new T.MeshBasicMaterial({ map: sign("소예배실", { bg: "rgba(0,0,0,0)", fg: "#ffffff", border: null, size: 64 }), transparent: true }), -8, 2.4, CZ0 + 0.03, 0, scene);
  wallX(CZ0, -4, 4, { doors: [[-0.6, 0.6]] });
  wallX(CZ0, 4, 20, { doors: [[7.4, 8.6]], windows: [[10, 13], [15, 18]] });
  // 방 사이 칸막이 (z -11..0)
  for (const x of [-4, 4]) { const w = box(T_, H, 11, panelMat(11), x, H / 2, -5.5, scene); w.castShadow = false; }

  /* 복도 남쪽: 계단·엘리베이터 / 다목적실 B / 화장실 / 다용도실 / 유리 회의실 */
  wallX(CZ1, -14, -4, { doors: [[-6.6, -5.4]], windows: [[-13, -10], [-9, -7]] });
  wallX(CZ1, -4, 6, { doors: [[-2.1, -0.9], [3.0, 4.0]] });
  wallX(CZ1, 6, 10, { doors: [[7.4, 8.6]] });
  box(6, H - 0.25, 0.02, mGlass, 13, (H - 0.25) / 2, CZ1, scene).castShadow = false;
  for (let x = 10; x <= 16; x += 1.5) box(0.05, H - 0.25, 0.08, mSteel, x, (H - 0.25) / 2, CZ1, scene);
  box(6, 0.25, T_, panelMat(6), 13, H - 0.12, CZ1, scene);
  wallX(CZ1, 16, 20, {});
  for (const x of [-14, -4, 1, 6, 10, 16]) { const w = box(T_, H, 8, panelMat(8), x, H / 2, 7, scene); w.castShadow = false; }

  /* 이름표 */
  const tag = (text, x, z, ry = 0) => plane(0.8, 0.2, new T.MeshBasicMaterial({ map: sign(text, { size: text.length > 5 ? 40 : 50 }) }), x, 1.75, z, ry, scene);
  tag("성가대실", 1.1, CZ0 + 0.08); tag("다목적실 A", 9.2, CZ0 + 0.08); tag("다목적실 B", -7.2, CZ1 - 0.08, Math.PI);
  tag("유아방", 13, CZ1 - 0.08, Math.PI);

  /* 화장실 문 (남 흰 양문 / 여 유리문) · 다용도실 */
  box(1.2, 2.2, 0.06, mWhite, -1.5, 1.1, CZ1 - 0.02, scene);
  plane(0.18, 0.26, new T.MeshBasicMaterial({ map: sign("♂", { w: 128, h: 192, bg: "rgba(0,0,0,0)", fg: "#2f6fe0", size: 150, border: null }), transparent: true }), -2.4, 2.0, CZ1 - 0.06, Math.PI, scene);
  box(1.0, 2.2, 0.06, mFrost, 3.5, 1.1, CZ1 - 0.02, scene);
  plane(0.2, 0.3, new T.MeshBasicMaterial({ map: sign("♀", { w: 128, h: 192, bg: "rgba(0,0,0,0)", fg: "#e0457b", size: 150, border: null }), transparent: true }), 3.5, 1.6, CZ1 - 0.07, Math.PI, scene);
  // 다용도실 안: 세탁기, 청소 카트
  box(0.7, 0.9, 0.7, mWhite, 7, 0.45, 9.8, scene); cyl(0.22, 0.22, 0.02, mDark, 7, 0.91, 9.8, scene, 20);
  const cart = new T.Group(); cart.position.set(9, 0, 9.6); scene.add(cart);
  box(0.9, 0.03, 0.5, mSteel, 0, 0.3, 0, cart); box(0.9, 0.03, 0.5, mSteel, 0, 0.9, 0, cart);
  for (const [c, x] of [[0x5ac36a, -0.25], [0x2db3c8, 0.2]]) box(0.36, 0.25, 0.4, mat(c), x, 0.45, 0, cart);
  box(0.25, 0.4, 0.15, mat(0xc0392b), 8.2, 0.2, 10.7, scene);

  /* 서쪽: 계단·엘리베이터 앞 (화분 한 쌍, 층별 안내) */
  box(1.6, 2.3, 0.08, mSteel, -17, 1.15, ZS - 0.05, scene);
  box(0.02, 2.3, 0.1, mDark, -17, 1.15, ZS - 0.1, scene);
  plane(0.7, 1.0, new T.MeshBasicMaterial({ map: sign("층별 안내", { w: 256, h: 360, size: 34 }) }), -15.4, 1.5, ZS - 0.05, Math.PI, scene);
  box(1.0, 2.2, 0.06, mWhite, X0 + 0.05, 1.1, 6.5, scene).rotation.y = Math.PI / 2;
  plane(0.9, 0.22, new T.MeshBasicMaterial({ map: sign("계단 ↑L", { size: 54 }) }), X0 + 0.07, 2.45, 6.5, Math.PI / 2, scene);
  const dracaena = (x, z) => {
    const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
    box(0.4, 0.45, 0.4, mWhite, 0, 0.22, 0, g);
    for (let k = 0; k < 2; k++) { cyl(0.03, 0.03, 0.9 + k * 0.5, mat(0x8a6a48), 0.05 * k, 0.7 + k * 0.25, 0, g, 6);
      for (let i = 0; i < 10; i++) { const l = new T.Mesh(new T.ConeGeometry(0.04, 0.6, 4), mat(0x3f8a3c, { flatShading: true })); const a = (i / 10) * 6.28; l.position.set(Math.cos(a) * 0.15 + 0.05 * k, 1.15 + k * 0.5, Math.sin(a) * 0.15); l.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); g.add(l); } }
  };
  dracaena(-19.2, 9.8); dracaena(-18.4, 9.8);

  /* 흰 플라스틱 의자 (여러 곳) */
  function chairs(list, material) {
    const seat = new T.InstancedMesh(new T.BoxGeometry(0.42, 0.04, 0.4), material, list.length);
    const back = new T.InstancedMesh(new T.BoxGeometry(0.42, 0.36, 0.03), material, list.length);
    const leg = new T.InstancedMesh(new T.CylinderGeometry(0.015, 0.015, 0.45, 6), material, list.length * 4);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1);
    list.forEach(([x, z, ry], i) => {
      q.setFromEuler(new T.Euler(0, ry, 0));
      m4.compose(new T.Vector3(x, 0.45, z), q, one); seat.setMatrixAt(i, m4);
      const bx = x + Math.sin(ry) * -0.2, bz = z + Math.cos(ry) * -0.2;
      m4.compose(new T.Vector3(bx, 0.68, bz), q, one); back.setMatrixAt(i, m4);
      [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]].forEach(([lx, lz], k) => {
        const rx = lx * Math.cos(ry) + lz * Math.sin(ry), rz = -lx * Math.sin(ry) + lz * Math.cos(ry);
        m4.compose(new T.Vector3(x + rx, 0.225, z + rz), new T.Quaternion(), one); leg.setMatrixAt(i * 4 + k, m4);
      });
    });
    for (const im of [seat, back, leg]) { im.castShadow = true; scene.add(im); }
  }

  /* 소예배실 내부 */
  const bdTex = canvasTex(1024, 320, (g, w, h) => {
    g.fillStyle = "#2f8f95"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 3;
    for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    const cols = ["#ffd23f", "#ff6b9a", "#7ce38b", "#ffffff", "#ff9f43"];
    g.font = `900 84px ${SANS}`; g.textAlign = "center";
    [..."함께 예배해요"].forEach((c, i) => { g.fillStyle = cols[i % cols.length]; g.fillText(c, 250 + i * 88, 190 + Math.sin(i) * 14); });
  });
  plane(9, 2.6, new T.MeshBasicMaterial({ map: bdTex }), -12, 1.6, ZN + 0.02, 0, scene);
  for (const x of [-17.2, -6.8]) box(0.35, 0.5, 0.3, mDark, x, 2.5, ZN + 0.2, scene);
  const arcs = [];
  for (let r = 0; r < 3; r++) { const R = 3 + r * 1.1; for (let k = -6 - r; k <= 6 + r; k++) { const a = (k / (7 + r)) * 1.05; arcs.push([-12 + Math.sin(a) * R, -9.4 + Math.cos(a) * R, a + Math.PI]); } }
  chairs(arcs.map(([x, z, a]) => [x, z, a]), mWhite);
  // 건반 (상가 성전 시절부터 쓰던 트라이톤)
  const kb = new T.Group(); kb.position.set(-8.2, 0, -9.6); kb.rotation.y = -0.35; scene.add(kb);
  for (const s of [-1, 1]) { const l = box(0.04, 0.8, 0.04, mDark, s * 0.45, 0.4, 0, kb); l.rotation.z = s * 0.35; }
  box(1.25, 0.1, 0.36, mat(0x1b1c20, { roughness: 0.3 }), 0, 0.82, 0, kb);
  box(1.1, 0.02, 0.14, mat(0xfafaf5), 0, 0.88, 0.09, kb);
  for (let k = 0; k < 15; k++) if (k % 7 !== 2 && k % 7 !== 6) box(0.035, 0.02, 0.08, mDark, -0.5 + k * 0.071, 0.9, 0.06, kb);
  // 방송 책상
  const desk = new T.Group(); desk.position.set(-18, 0, -1.6); scene.add(desk);
  box(1.8, 0.05, 0.75, mWhite, 0, 0.74, 0, desk); box(0.05, 0.74, 0.7, mWhite, -0.85, 0.37, 0, desk); box(0.05, 0.74, 0.7, mWhite, 0.85, 0.37, 0, desk);
  for (const x of [-0.4, 0.4]) { box(0.55, 0.36, 0.03, mDark, x, 1.05, -0.2, desk); box(0.08, 0.2, 0.08, mDark, x, 0.85, -0.2, desk); }
  box(0.9, 0.06, 0.4, mDark, 0, 0.79, 0.15, desk);
  // 복도 쪽 흰 신발장
  for (const x of [-10.2, -8.7, -7.2, -5.7]) { const s = box(1.4, 1.0, 0.45, mWhite, x, 0.5, CZ0 + 0.3, scene); for (let k = 0; k < 3; k++) box(1.3, 0.02, 0.4, mat(0xdedcd6), x, 0.2 + k * 0.3, CZ0 + 0.31, scene); }

  /* 성가대실 내부: 파란 접이식 의자 + 분홍 트리(복도) */
  const mBlue = mat(0x8aa3b8, { roughness: 0.6 });
  const choirSeats = [];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) choirSeats.push([-2.7 + k * 0.9, -8.5 + r * 1.3, Math.PI]);
  chairs(choirSeats, mBlue);
  for (const x of [-2, 0, 2]) { cyl(0.01, 0.01, 1.1, mDark, x, 0.55, -10, scene, 6); const st = box(0.5, 0.35, 0.02, mDark, x, 1.15, -10, scene); st.rotation.x = -0.4; }
  const drum = cyl(0.2, 0.2, 0.15, mat(0x4646c8, { metalness: 0.4, roughness: 0.3 }), 2.8, 0.6, -2.5, scene, 20);
  const pink = new T.Group(); pink.position.set(2.6, 0, 0.55); scene.add(pink);
  const mPinkTree = mat(0xf7b2c4, { roughness: 0.7, flatShading: true });
  for (let i = 0; i < 4; i++) { const c = new T.Mesh(new T.ConeGeometry(0.55 - i * 0.11, 0.55, 9), mPinkTree); c.position.y = 0.45 + i * 0.32; c.castShadow = true; pink.add(c); }
  const pl = new T.InstancedMesh(new T.IcosahedronGeometry(0.02, 0), new T.MeshBasicMaterial({ color: 0xffe6b0 }), 90); const mm = new T.Matrix4();
  for (let i = 0; i < 90; i++) { const h = (i / 90) * 1.3, r = (0.55 - h * 0.37) * 0.98, a = i * 0.6; mm.makeTranslation(Math.cos(a) * r, 0.25 + h, Math.sin(a) * r); pl.setMatrixAt(i, mm); }
  pink.add(pl);

  /* 다목적실 A: 거울 벽 */
  const mirror = new T.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.04, envMapIntensity: 1.2 });
  box(14, 2.1, 0.03, mirror, 12, 1.25, ZN + 0.04, scene).castShadow = false;
  box(14, 0.06, 0.06, mSteel, 12, 2.33, ZN + 0.05, scene);
  for (let x = 5.5; x <= 18.5; x += 2.6) box(2.2, 0.05, 0.6, mat(0xffffff, { emissive: 0xfffbf0, emissiveIntensity: 0.6 }), x, H - 0.03, -6, scene).castShadow = false;
  const stack = []; for (let k = 0; k < 6; k++) stack.push([18.8, -3 + k * 0.55, -Math.PI / 2]);
  chairs(stack, mBlue);
  box(1.6, 1.8, 0.45, mWhite, 5.2, 0.9, -1, scene);

  /* 다목적실 B: 접이식 테이블 (실내 창으로 보임) */
  for (const [x, z] of [[-11, 6], [-8, 6], [-11, 8.5], [-8, 8.5]]) { box(1.8, 0.04, 0.6, mWhite, x, 0.72, z, scene); box(1.6, 0.7, 0.04, mGrey, x, 0.36, z, scene); }

  /* 유리 회의실: 소파 */
  box(1.8, 0.4, 0.8, mat(0x5b6b5a), 13, 0.3, 9.8, scene); box(1.8, 0.5, 0.2, mat(0x5b6b5a), 13, 0.6, 10.25, scene);

  /* 조명 */
  scene.add(new T.HemisphereLight(0xffffff, 0xa9a79c, 0.65));
  const sun = new T.DirectionalLight(0xfffaf0, 0.7);
  sun.position.set(6, 14, 8); sun.target.position.set(0, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 14, bottom: -14, near: 1, far: 40 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  for (const [x, z] of [[-12, -5], [0, -5], [12, -5], [-10, 1.5], [6, 1.5]]) { const p = new T.PointLight(0xfff4e0, 3, 9, 1.6); p.position.set(x, H - 0.3, z); scene.add(p); }

  /* 걸을 수 있는 곳 */
  const rects = [
    [X0 + 0.4, X1 - 0.4, CZ0 + 0.3, CZ1 - 0.3],     // 복도
    [-19.6, -4.4, -10.6, -0.35], [-12.8, -11.2, -0.6, 0.6],  // 소예배실 + 문
    [-3.6, 3.6, -10.6, -0.35], [-0.6, 0.6, -0.6, 0.6],        // 성가대실
    [4.4, 19.6, -10.6, -0.35], [7.4, 8.6, -0.6, 0.6],          // 다목적실 A
    [-19.6, -14.4, 2.0, 10.6],                                  // 계단·엘리베이터 앞
  ];
  const blocked = (x, z) => !rects.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d);
  const bounds = { minX: X0 + 0.4, maxX: X1 - 0.4, minZ: ZN + 0.4, maxZ: ZS - 0.4 };
  const people = [
    { photo: "walk_c", path: [[-18, 1.9], [10.6, 1.9]], oneway: true, speed: 0.85 },
    { photo: "walk_d", path: [[11, 1.0], [-17, 1.0]], oneway: true, speed: 0.8 },
    { photo: "st_coat", path: [[-3.2, 1.0]] },
    { photo: "st_teen", path: [[5.6, 2.3]] },
    { path: [[-12, 0.6], [-12, -5]], speed: 0.6 },
    { path: [[-14.5, -6.5]], sit: true, face: Math.PI * 0.85 },
    { path: [[-9.5, -6.8]], sit: true, face: -Math.PI * 0.85 },
    { path: [[-18, -1.6]], face: Math.PI },
    { path: [[0.3, -5.6]], sit: true, face: Math.PI },
  ];
  return { colliders, groundAt: () => 0, blocked, bounds, update() {}, people, background: 0xf2f2ef, exposure: 0.85, envIntensity: 0.45 };
}

/* ---------------- 2층 복도 ----------------
   영상 참고: 계단실 흰 문 → 좁고 긴 복도. 베이지 대리석 타일 벽, 광택 크림 바닥, 다운라이트.
   한쪽 끝: 금색 엘리베이터 + INFORMATION 층 안내판, 검은 화분의 팜파스, 젖빛 창.
   왼쪽(-x): 여자 화장실(초록 젖빛 유리문) · 소화전 · 남자 화장실 · 재정부실 · 문서실(투명 유리문)
   오른쪽(+x): 계단 문 · 원로목사실 · 담임목사실 (흰 문)
   맞은편 끝: 유리 칸막이 너머 회의실(연두 의자). */
function floor2(scene) {
  const XL = -1.25, XR = 1.25, ZE = 4, ZG = -11.5, H = 2.7;
  const colliders = [];
  const tile = (base, line, w, h, gw, gh, gloss) => canvasTex(512, 512, (g, W, Hh) => {
    g.fillStyle = base; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(140,125,100,${Math.random() * 0.05})`; g.fillRect(Math.random() * W, Math.random() * Hh, 3, 2); }
    for (let i = 0; i < 6; i++) { g.strokeStyle = `rgba(170,155,130,${0.08 + Math.random() * 0.08})`; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.random() * W, 0); g.bezierCurveTo(Math.random() * W, Hh / 3, Math.random() * W, Hh / 2, Math.random() * W, Hh); g.stroke(); }
    g.strokeStyle = line; g.lineWidth = 3; g.strokeRect(0, 0, W, Hh);
  }, [w / gw, h / gh]);
  const wallMat = (len) => mat(0xffffff, { map: tile("#e6ddd0", "rgba(150,135,115,.45)", len, H, 1.2, 0.6), roughness: 0.18, envMapIntensity: 0.9 });
  const mFloor = mat(0xffffff, { map: tile("#e9e3d8", "rgba(150,140,120,.5)", XR - XL + 8, ZE - ZG + 6, 0.6, 1.2), roughness: 0.08, envMapIntensity: 1.1 });
  const mWhite = mat(0xfafaf7, { roughness: 0.35 });
  const mSteel = mat(0xd6dade, { metalness: 0.85, roughness: 0.22 });
  const mDark = mat(0x2a2b2f, { roughness: 0.4 });
  const mGold = mat(0xb99a5c, { metalness: 0.9, roughness: 0.28 });
  const mGreen = new T.MeshPhysicalMaterial({ color: 0x8fb5aa, roughness: 0.3, transparent: true, opacity: 0.92 });
  const mGlass = new T.MeshPhysicalMaterial({ color: 0xe8f2f0, roughness: 0.03, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false, side: T.DoubleSide });

  /* 바닥 · 천장 · 다운라이트 */
  const fl = plane(XR - XL + 8, ZE - ZG + 6, mFloor, 0, 0, (ZE + ZG) / 2 - 3); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl); colliders.push(fl);
  const ce = plane(XR - XL + 8, ZE - ZG + 6, mat(0xf6f5f1, { roughness: 0.95 }), 0, H, (ZE + ZG) / 2 - 3); ce.rotation.x = Math.PI / 2; scene.add(ce);
  const dlM = new T.MeshBasicMaterial({ color: 0xfffdf5 });
  for (let z = ZE - 0.9; z > ZG - 4; z -= 1.6) { const d = new T.Mesh(new T.CircleGeometry(0.08, 16), dlM); d.position.set(0, H - 0.005, z); d.rotation.x = Math.PI / 2; scene.add(d); }

  /* 벽 */
  const L = ZE - ZG;
  plane(L, H, wallMat(L), XL, H / 2, (ZE + ZG) / 2, Math.PI / 2, scene);
  plane(L, H, wallMat(L), XR, H / 2, (ZE + ZG) / 2, -Math.PI / 2, scene);
  plane(XR - XL, H, wallMat(XR - XL), 0, H / 2, ZE, Math.PI, scene);
  // 끝 벽의 젖빛 창 (블라인드)
  box(1.7, 2.2, 0.04, mat(0xe4e6e8, { roughness: 0.9, emissive: 0xf0f2f4, emissiveIntensity: 0.25 }), 0, 1.25, ZE - 0.03, scene).castShadow = false;
  box(1.74, 0.05, 0.06, mSteel, 0, 2.37, ZE - 0.04, scene);

  /* 문 도구: 벽(side -1 왼쪽, +1 오른쪽)의 z 위치 */
  function door(side, z, kind, label, w = 0.95) {
    const g = new T.Group(); g.position.set(side < 0 ? XL + 0.01 : XR - 0.01, 0, z); g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(g);
    if (kind === "white") {
      box(w + 0.14, 2.24, 0.05, mWhite, 0, 1.12, 0.01, g);
      box(w, 2.15, 0.06, mWhite, 0, 1.08, 0.04, g);
      for (const [y, hh] of [[1.55, 0.95], [0.5, 0.7]]) box(w - 0.24, hh, 0.01, mat(0xf1f0ec, { roughness: 0.5 }), 0, y, 0.075, g);
      box(0.12, 0.03, 0.05, mSteel, -w / 2 + 0.12, 1.0, 0.1, g);
    } else {
      box(w + 0.1, 2.3, 0.05, mSteel, 0, 1.15, 0.01, g);
      box(w, 2.2, 0.04, kind === "green" ? mGreen : mGlass, 0, 1.12, 0.04, g).castShadow = false;
      cyl(0.015, 0.015, 0.9, mSteel, w / 2 - 0.14, 1.05, 0.1, g, 8);
    }
    if (label) plane(0.56, 0.17, new T.MeshBasicMaterial({ map: sign(label, { w: 384, h: 116, bg: "#ffffff", fg: "#222", size: label.length > 4 ? 46 : 54, border: "#d8d8d8" }) }), side < 0 ? -0.05 : 0.05, 2.45, 0.1, 0, g)
      .rotation.y = 0;
    return g;
  }
  const icon = (side, z, ch, col) => plane(0.13, 0.2, new T.MeshBasicMaterial({ map: sign(ch, { w: 128, h: 192, bg: "rgba(0,0,0,0)", fg: col, size: 150, border: null }), transparent: true }), side < 0 ? XL + 0.08 : XR - 0.08, 1.75, z, side < 0 ? Math.PI / 2 : -Math.PI / 2, scene);

  // 왼쪽 (-x)
  door(-1, 0.3, "green", null); icon(-1, 0.3, "♀", "#e8743b");
  const hyd = new T.Group(); hyd.position.set(XL + 0.03, 0, -1.4); hyd.rotation.y = Math.PI / 2; scene.add(hyd);
  box(0.75, 1.15, 0.05, mSteel, 0, 0.95, 0, hyd); cyl(0.09, 0.09, 0.03, mat(0xd8312b), -0.1, 1.3, 0.04, hyd, 20).rotation.x = Math.PI / 2;
  plane(0.42, 0.5, new T.MeshBasicMaterial({ map: sign("소화전", { w: 160, h: 200, bg: "#c9cdd1", fg: "#b08a2e", size: 46, border: null }) }), 0.05, 0.75, 0.03, 0, hyd);
  door(-1, -2.8, "green", null); icon(-1, -2.8, "♂", "#2f6fe0");
  door(-1, -6.4, "green", "재정부실");
  door(-1, -9.6, "glass", "문서실");
  // 엘리베이터 (금색) + 안내판
  const ev = new T.Group(); ev.position.set(XL + 0.02, 0, 2.55); ev.rotation.y = Math.PI / 2; scene.add(ev);
  box(1.35, 2.35, 0.06, mSteel, 0, 1.17, 0, ev); box(1.1, 2.15, 0.06, mGold, 0, 1.08, 0.04, ev);
  box(0.01, 2.15, 0.07, mat(0x5a4a2a), 0, 1.08, 0.05, ev);
  plane(0.2, 0.26, new T.MeshBasicMaterial({ map: sign("2", { w: 128, h: 160, bg: "rgba(0,0,0,0)", fg: "#4a3a2c", size: 140, border: null }), transparent: true }), 0, 2.55, 0.03, 0, ev);
  box(0.12, 0.42, 0.03, mSteel, -0.95, 1.1, 0.03, ev);
  const info = canvasTex(512, 600, (g, W, Hh) => {
    g.fillStyle = "#f4f6f5"; g.fillRect(0, 0, W, Hh);
    g.fillStyle = "#555"; g.font = `700 34px ${SANS}`; g.textAlign = "left"; g.fillText("INFORMATION", 40, 60);
    const rows = [["R", "예은라운지"], ["3", "식당"], ["2", "담임목사실 · 원로목사실 · 회의실 · 문서실 · 재정부실"], ["1", "주차장 · 코너라운지"], ["L", "로비 · 대예배실"], ["B1", "소예배실 · 성가대실 · 다목적실"]];
    rows.forEach(([f, t], i) => {
      const y = 100 + i * 78;
      if (f === "2") { g.fillStyle = "#6b5444"; g.fillRect(0, y - 8, W, 84); }
      g.fillStyle = f === "2" ? "#fff" : "#333"; g.font = `800 40px ${SANS}`; g.fillText(f, 40, y + 46);
      g.font = `600 ${t.length > 16 ? 22 : 28}px ${SANS}`; g.fillText(t, 120, y + 44);
    });
    g.fillStyle = "#6b5444"; g.font = `700 22px ${SANS}`; g.textAlign = "right"; g.fillText("예은교회", W - 30, Hh - 24);
  });
  plane(0.72, 0.85, new T.MeshBasicMaterial({ map: info }), XL + 0.03, 1.75, 1.45, Math.PI / 2, scene);
  // 팜파스 화분
  const pam = new T.Group(); pam.position.set(-0.75, 0, ZE - 0.45); scene.add(pam);
  cyl(0.24, 0.17, 0.7, mat(0x1d1e22, { roughness: 0.35 }), 0, 0.35, 0, pam, 20);
  const mGrass = mat(0x8fa9a0, { roughness: 0.8 }), mPlume = mat(0xf7f4ec, { roughness: 1 });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, b = new T.Mesh(new T.ConeGeometry(0.012, 0.8, 3), mGrass); b.position.set(Math.cos(a) * 0.1, 1.0, Math.sin(a) * 0.1); b.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); pam.add(b); }
  for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.08 + (i % 3) * 0.08; cyl(0.006, 0.006, 0.7, mat(0x9a8a5a), Math.cos(a) * r * 0.6, 1.05, Math.sin(a) * r * 0.6, pam, 4);
    const p = new T.Mesh(new T.SphereGeometry(0.075, 8, 8), mPlume); p.scale.set(1, 2.2, 1); p.position.set(Math.cos(a) * r, 1.45 + (i % 4) * 0.1, Math.sin(a) * r); pam.add(p); }

  // 오른쪽 (+x)
  door(1, 2.2, "white", null);
  plane(0.24, 0.24, new T.MeshBasicMaterial({ map: sign("2 ↔ 3", { w: 200, h: 200, bg: "#ffffff", fg: "#333", size: 56, border: null }) }), XR - 0.03, 1.75, 1.25, -Math.PI / 2, scene);
  door(1, -4.6, "white", "원로목사실");
  door(1, -9.2, "white", "담임목사실");
  box(0.55, 0.01, 0.38, mat(0xb88d50, { roughness: 1 }), 0.6, 0.006, 2.2, scene); // 발매트
  for (const z of [3.4]) { cyl(0.08, 0.08, 0.45, mat(0xc62a22), XR - 0.2, 0.23, z, scene, 14); }

  /* 끝: 유리 칸막이 + 회의실 */
  box(XR - XL, 2.3, 0.03, mGlass, 0, 1.15, ZG, scene).castShadow = false;
  box(XR - XL, 0.3, 0.06, wallMat(XR - XL), 0, H - 0.15, ZG, scene);
  for (const x of [XL + 0.02, 0.05, XR - 0.02]) box(0.05, 2.4, 0.08, mSteel, x, 1.2, ZG, scene);
  box(XR - XL, 0.05, 0.08, mSteel, 0, 2.38, ZG, scene);
  plane(0.3, 0.17, new T.MeshBasicMaterial({ map: sign("회의실", { w: 256, h: 140, bg: "#ffffff", fg: "#222", size: 56, border: null }) }), -0.6, 1.55, ZG + 0.03, 0, scene);
  const RZ = ZG - 5;
  plane(8, H, wallMat(8), 0, H / 2, RZ, 0, scene);
  plane(5, H, wallMat(5), -4, H / 2, ZG - 2.5, Math.PI / 2, scene);
  plane(5, H, wallMat(5), 4, H / 2, ZG - 2.5, -Math.PI / 2, scene);
  box(0.1, H, 5, wallMat(5), 0.35, H / 2, ZG - 2.6, scene);
  for (const x of [-4, 4]) box(2.8, H, 0.1, wallMat(2.8), x * 0.95 - Math.sign(x) * 0.3, H / 2, ZG, scene);
  const tbl = new T.Group(); tbl.position.set(-1.9, 0, ZG - 2.6); scene.add(tbl);
  box(1.3, 0.04, 2.8, mWhite, 0, 0.74, 0, tbl); for (const [x, z] of [[-0.55, -1.2], [0.55, -1.2], [-0.55, 1.2], [0.55, 1.2]]) cyl(0.02, 0.02, 0.72, mSteel, x, 0.36, z, tbl, 8);
  const mChair = mat(0x9bbf3b, { roughness: 0.7 });
  for (const s of [-1, 1]) for (const z of [-0.9, 0, 0.9]) {
    const c = new T.Group(); c.position.set(-1.9 + s * 0.95, 0, ZG - 2.6 + z); c.rotation.y = s * Math.PI / 2; scene.add(c);
    box(0.46, 0.05, 0.44, mChair, 0, 0.46, 0, c); box(0.46, 0.45, 0.04, mChair, 0, 0.75, -0.22, c);
    box(0.5, 0.03, 0.03, mWhite, 0, 0.98, -0.23, c);
    for (const lx of [-0.21, 0.21]) for (const lz of [-0.18, 0.18]) cyl(0.012, 0.012, 0.46, mWhite, lx, 0.23, lz, c, 6);
  }
  // 오른쪽 어두운 계단실 앞 + 소화기
  for (const z of [ZG - 3.5, ZG - 3.2]) cyl(0.08, 0.08, 0.45, mat(0xc62a22), 2.4, 0.23, z, scene, 14);
  plane(0.5, 0.18, new T.MeshBasicMaterial({ map: sign("비상구", { w: 256, h: 96, bg: "#1f9a55", fg: "#fff", size: 50, border: null }) }), 2, 2.3, RZ + 0.03, 0, scene);

  /* 조명 */
  scene.add(new T.HemisphereLight(0xfffaf2, 0xb8ad9c, 0.75));
  for (let z = ZE - 1; z > ZG; z -= 3) { const p = new T.PointLight(0xfff3e0, 2.6, 6, 1.6); p.position.set(0, H - 0.2, z); scene.add(p); }
  const pr = new T.PointLight(0xfff3e0, 2, 6, 1.6); pr.position.set(-1.9, H - 0.2, ZG - 2.6); scene.add(pr);
  const sun = new T.DirectionalLight(0xffffff, 0.35); sun.position.set(2, 8, 6); scene.add(sun);

  const blocked = (x, z) => !(x > XL + 0.3 && x < XR - 0.3 && z > ZG + 0.35 && z < ZE - 0.4);
  const bounds = { minX: XL + 0.3, maxX: XR - 0.3, minZ: ZG + 0.35, maxZ: ZE - 0.4 };
  const people = [
    { photo: "walk_d", path: [[0.35, 1.2], [0.35, -10.8]], oneway: true, speed: 0.75 },
    { photo: "walk_c", path: [[-0.35, -10.8], [-0.35, 1.6]], oneway: true, speed: 0.7 },
    { photo: "st_phone", path: [[0.55, -7.2]] },
  ];
  return { colliders, groundAt: () => 0, blocked, bounds, update() {}, people, background: 0xeeeae2, exposure: 0.9, envIntensity: 0.6 };
}

/* ---------------- 로비층 ----------------
   영상 참고: 유리 방풍실 출입구, 베이지 대리석 큰 타일 벽, 광택 바닥, 다운라이트 낮은 천장.
   서쪽 벽: 흰 문 · 계단 입구 · 흰 문 · 스테인리스 테 젖빛 유리문 / 남쪽 벽: 회색 대형 문 '대예배실 GRAND WORSHIP HALL'
   남서 모퉁이: 흰 크리스마스트리, 귤 바구니가 놓인 흰 벤치, MERRY CHRISTMAS 가로등, 금색 선물 상자
   동쪽: 포인세티아, 원목 책장, 벽걸이 TV, 흰 수거함 */
function lobbyL(scene) {
  const X0 = -8, X1 = 8, Z0 = -6, Z1 = 6, H = 2.9;
  const colliders = [];
  const tile = (base, w, h, gw, gh) => canvasTex(512, 512, (g, W, Hh) => {
    g.fillStyle = base; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(140,120,95,${Math.random() * 0.05})`; g.fillRect(Math.random() * W, Math.random() * Hh, 3, 2); }
    for (let i = 0; i < 8; i++) { g.strokeStyle = `rgba(175,155,125,${0.08 + Math.random() * 0.1})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, Math.random() * Hh); g.bezierCurveTo(W / 3, Math.random() * Hh, W / 2, Math.random() * Hh, W, Math.random() * Hh); g.stroke(); }
    g.strokeStyle = "rgba(150,135,110,.5)"; g.lineWidth = 3; g.strokeRect(0, 0, W, Hh);
  }, [w / gw, h / gh]);
  const wallMat = (len) => mat(0xffffff, { map: tile("#e4d9c8", len, H, 1.6, 0.8), roughness: 0.25, envMapIntensity: 0.8 });
  const mFloor = mat(0xffffff, { map: tile("#e8e1d4", X1 - X0, Z1 - Z0 + 4, 1.2, 0.8), roughness: 0.08, envMapIntensity: 1.1 });
  const mWhite = mat(0xf7f6f1, { roughness: 0.35 });
  const mGreyDoor = mat(0xc9c9c6, { roughness: 0.55 });
  const mSteel = mat(0xd6dade, { metalness: 0.85, roughness: 0.22 });
  const mDark = mat(0x1f2024, { roughness: 0.35 });
  const mWood = mat(0xd9be8c, { roughness: 0.6 });
  const mGlass = new T.MeshPhysicalMaterial({ color: 0xe8f2f0, roughness: 0.03, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false, side: T.DoubleSide });
  const mFrost = new T.MeshPhysicalMaterial({ color: 0x6f8a86, roughness: 0.35, transparent: true, opacity: 0.9 });

  const fl = plane(X1 - X0, Z1 - Z0 + 4, mFloor, 0, 0, -2); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl); colliders.push(fl);
  /* 천장: 가운데가 1층까지 뚫려 있음 (1층 바닥판 SL 두께, 1층 천장 HT) */
  const HX0 = -3.2, HX1 = 3.4, HZ0 = -2.8, HZ1 = 1.8, SL = 0.35, Y1 = H + SL, HT = Y1 + 3.3;
  const mCe = mat(0xf7f6f2, { roughness: 0.95 });
  for (const [x0, x1, z0, z1] of [[X0, X1, Z0, HZ0], [X0, X1, HZ1, Z1], [X0, HX0, HZ0, HZ1], [HX1, X1, HZ0, HZ1]]) {
    const c = plane(x1 - x0, z1 - z0, mCe, (x0 + x1) / 2, H, (z0 + z1) / 2); c.rotation.x = Math.PI / 2; scene.add(c);
    const u = plane(x1 - x0, z1 - z0, mFloor, (x0 + x1) / 2, Y1, (z0 + z1) / 2); u.rotation.x = -Math.PI / 2; u.receiveShadow = true; scene.add(u);
  }
  for (const [w, d, x, z] of [[HX1 - HX0, 0.02, (HX0 + HX1) / 2, HZ0], [HX1 - HX0, 0.02, (HX0 + HX1) / 2, HZ1], [0.02, HZ1 - HZ0, HX0, (HZ0 + HZ1) / 2], [0.02, HZ1 - HZ0, HX1, (HZ0 + HZ1) / 2]]) {
    box(w || 0.02, SL, d || 0.02, mWhite, x, H + SL / 2, z, scene).castShadow = false;
    box(Math.max(w, 0.02), 1.0, Math.max(d, 0.02), mGlass, x, Y1 + 0.5, z, scene).castShadow = false;
    const r = box(Math.max(w, 0.05), 0.05, Math.max(d, 0.05), mSteel, x, Y1 + 1.02, z, scene); r.castShadow = false;
  }
  for (const [x, z] of [[HX0, HZ0], [HX1, HZ0], [HX0, HZ1], [HX1, HZ1], [0.1, HZ0], [0.1, HZ1], [HX0, -0.5], [HX1, -0.5]]) cyl(0.025, 0.025, 1.0, mSteel, x, Y1 + 0.5, z, scene, 8);
  const top = plane(X1 - X0, Z1 - Z0, mCe, 0, HT, 0); top.rotation.x = Math.PI / 2; scene.add(top);
  for (const [w, x, z, ry] of [[Z1 - Z0, X0, 0, Math.PI / 2], [Z1 - Z0, X1, 0, -Math.PI / 2], [X1 - X0, 0, Z1, Math.PI], [X1 - X0, 0, Z0, 0]]) plane(w, HT - H, wallMat(w), x, (H + HT) / 2, z, ry, scene);
  const dlM = new T.MeshBasicMaterial({ color: 0xfffdf5 });
  for (let x = X0 + 1.2; x < X1; x += 2.2) for (let z = Z0 + 1.2; z < Z1; z += 2.2) {
    const d2 = new T.Mesh(new T.CircleGeometry(0.09, 16), dlM); d2.position.set(x, HT - 0.005, z); d2.rotation.x = Math.PI / 2; scene.add(d2);
    if (x > HX0 - 0.3 && x < HX1 + 0.3 && z > HZ0 - 0.3 && z < HZ1 + 0.3) continue;
    const d = new T.Mesh(new T.CircleGeometry(0.09, 16), dlM); d.position.set(x, H - 0.005, z); d.rotation.x = Math.PI / 2; scene.add(d);
  }
  /* 1층 (난간 너머로 보이는 것들): 카페 테이블, 트리, 자판기, 화분 */
  const mPink = mat(0xf2b8c6, { roughness: 0.6 }), mGreyC = mat(0xb9bcc2, { roughness: 0.6 }), mGoldL = mat(0xc9a55a, { metalness: 0.8, roughness: 0.3 });
  for (const [tx, tz] of [[-5.4, -1.2], [-5.4, 1.4], [5.6, 0.6]]) {
    cyl(0.4, 0.4, 0.03, mWhite, tx, Y1 + 0.74, tz, scene, 20); cyl(0.02, 0.02, 0.72, mGoldL, tx, Y1 + 0.37, tz, scene, 6);
    [[0.6, 0], [-0.6, 0], [0, 0.6]].forEach(([dx, dz], i) => { const m = i % 2 ? mGreyC : mPink; box(0.4, 0.05, 0.4, m, tx + dx, Y1 + 0.46, tz + dz, scene); box(0.4, 0.4, 0.05, m, tx + dx * 1.35, Y1 + 0.7, tz + dz * 1.35, scene).rotation.y = Math.atan2(dx, dz); });
  }
  const tr = new T.Group(); tr.position.set(5.8, Y1, -4.2); scene.add(tr);
  const mTr = mat(0x2f6b3a, { flatShading: true, roughness: 0.8 });
  for (let i = 0; i < 4; i++) { const c = new T.Mesh(new T.ConeGeometry(0.85 - i * 0.17, 0.75, 9), mTr); c.position.y = 0.5 + i * 0.42; tr.add(c); }
  for (let i = 0; i < 26; i++) { const b = new T.Mesh(new T.SphereGeometry(0.05, 8, 6), mat([0xd62828, 0xf2c14e, 0xffffff][i % 3], { emissive: 0x331100 })); const h = (i / 26) * 1.6, r = 0.8 - h * 0.42, an = i * 1.3; b.position.set(Math.cos(an) * r, 0.3 + h, Math.sin(an) * r); tr.add(b); }
  box(0.95, 1.85, 0.75, mat(0xb9b3a8, { metalness: 0.6, roughness: 0.35 }), -1.6, Y1 + 0.93, Z0 + 0.45, scene);
  plane(0.6, 1.0, new T.MeshBasicMaterial({ color: 0x9fd0ff }), -1.7, Y1 + 1.15, Z0 + 0.83, 0, scene);
  plane(0.9, 0.22, new T.MeshBasicMaterial({ map: sign("1F 코너라운지", { size: 44 }) }), X1 - 0.03, Y1 + 2.4, -0.4, -Math.PI / 2, scene);
  const lt = new T.PointLight(0xfff1dc, 2.4, 9, 1.6); lt.position.set(0, HT - 0.3, -0.5); scene.add(lt);

  // 벽 (북쪽은 가운데 유리 출입구)
  plane(Z1 - Z0, H, wallMat(Z1 - Z0), X0, H / 2, 0, Math.PI / 2, scene);
  plane(Z1 - Z0, H, wallMat(Z1 - Z0), X1, H / 2, 0, -Math.PI / 2, scene);
  plane(X1 - X0, H, wallMat(X1 - X0), 0, H / 2, Z1, Math.PI, scene);
  plane(5, H, wallMat(5), X0 + 2.5, H / 2, Z0, 0, scene);
  plane(4, H, wallMat(4), X1 - 2, H / 2, Z0, 0, scene);
  plane(7, 0.4, wallMat(7), 0.5, H - 0.2, Z0, 0, scene);

  /* 유리 방풍실 (x -3..4, 밖으로 2.6m) */
  const VX0 = -3, VX1 = 4, VD = 2.6;
  box(VX1 - VX0, H - 0.4, 0.03, mGlass, 0.5, (H - 0.4) / 2, Z0, scene).castShadow = false;
  box(VX1 - VX0, H - 0.4, 0.03, mGlass, 0.5, (H - 0.4) / 2, Z0 - VD, scene).castShadow = false;
  for (const x of [VX0, VX1]) box(0.03, H - 0.4, VD, mGlass, x, (H - 0.4) / 2, Z0 - VD / 2, scene).castShadow = false;
  for (let x = VX0; x <= VX1 + 0.01; x += 1.75) for (const z of [Z0, Z0 - VD]) box(0.07, H - 0.4, 0.07, mSteel, x, (H - 0.4) / 2, z, scene);
  for (const z of [Z0, Z0 - VD]) box(VX1 - VX0, 0.08, 0.1, mSteel, 0.5, H - 0.44, z, scene);
  for (const x of [-0.3, 1.3]) for (const z of [Z0 + 0.06, Z0 - VD + 0.06]) cyl(0.018, 0.018, 1.1, mSteel, x, 1.1, z, scene, 8);
  const vc = plane(VX1 - VX0, VD, mat(0xf2f2f0), 0.5, H - 0.4, Z0 - VD / 2); vc.rotation.x = Math.PI / 2; scene.add(vc);
  for (const [x, z] of [[-1.4, Z0 - 1.3], [1.8, Z0 - 1.3], [0.5, Z0 + 0.8]]) { const m = plane(1.4, 0.9, mat(0x3a3a3c, { roughness: 1 }), x, 0.006, z); m.rotation.x = -Math.PI / 2; scene.add(m); }
  plane(12, 5, new T.MeshBasicMaterial({ color: 0x23304a }), 0.5, 2.2, Z0 - VD - 3, 0, scene); // 바깥 밤
  for (const [x, c] of [[2.7, 0x2fb44a], [3.35, 0x2f6fd0]]) box(0.55, 0.45, 0.4, mat(c, { roughness: 0.5 }), x, 0.23, Z0 - 0.4, scene);
  plane(0.55, 0.2, new T.MeshBasicMaterial({ map: sign("비상구", { w: 256, h: 96, bg: "#1f9a55", fg: "#fff", size: 50, border: null }) }), -2.2, H - 0.25, Z0 + 0.02, 0, scene);

  /* 화분 도구 */
  const pot = (x, z, s = 1, flower = null) => {
    const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    cyl(0.16, 0.12, 0.25, mat(flower ? 0xffffff : 0xc0703e), 0, 0.12, 0, g, 14);
    for (let i = 0; i < 9; i++) { const a = i * 0.7, l = new T.Mesh(new T.SphereGeometry(0.09, 6, 5), mat(0x4f8a3a, { flatShading: true })); l.scale.set(1, 0.5, 1.6); l.position.set(Math.cos(a) * 0.1, 0.32 + (i % 3) * 0.05, Math.sin(a) * 0.1); g.add(l); }
    if (flower) for (let i = 0; i < 7; i++) { const a = i * 0.9, f = new T.Mesh(new T.IcosahedronGeometry(0.05, 0), mat(flower)); f.position.set(Math.cos(a) * 0.09, 0.42, Math.sin(a) * 0.09); g.add(f); }
    return g;
  };
  const poinsettia = (x, z) => {
    const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
    cyl(0.17, 0.14, 0.4, mWhite, 0, 0.2, 0, g, 18);
    const red = mat(0xc8102e, { roughness: 0.6, flatShading: true }), grn = mat(0x2f5e2a, { flatShading: true });
    for (let i = 0; i < 26; i++) { const a = i * 2.39, r = 0.08 + (i % 5) * 0.05, l = new T.Mesh(new T.ConeGeometry(0.06, 0.18, 4), i % 4 ? red : grn); l.position.set(Math.cos(a) * r, 0.55 + (i % 3) * 0.06, Math.sin(a) * r); l.rotation.set(Math.PI / 2 - 0.4, 0, -a); g.add(l); }
  };

  /* 서쪽 벽: 젖빛 유리문 · 흰 문 · 계단 입구 · 흰 문 */
  const wDoor = (z, w, kind) => {
    const g = new T.Group(); g.position.set(X0 + 0.01, 0, z); g.rotation.y = Math.PI / 2; scene.add(g);
    if (kind === "frost") {
      box(w + 0.12, 2.35, 0.05, mSteel, 0, 1.17, 0.01, g); box(w, 2.25, 0.04, mFrost, 0, 1.13, 0.04, g);
      plane(0.3, 0.36, new T.MeshBasicMaterial({ map: canvasTex(128, 160, (c, W) => { c.fillStyle = "#e8f6ea"; c.fillRect(0, 0, W, 160); c.fillStyle = "#2c8a5a"; c.font = `800 28px ${SANS}`; c.textAlign = "center"; c.fillText("예은", W / 2, 90); }) }), 0, 1.75, 0.07, 0, g);
    } else if (kind === "stair") {
      box(w + 0.14, 2.3, 0.05, mWhite, 0, 1.15, -0.02, g);
      plane(w, 2.2, new T.MeshBasicMaterial({ color: 0xe9ecee }), 0, 1.1, -1.8, 0, g);
      const sf = plane(w, 1.8, mat(0xcfd3d6), 0, 0.002, -0.9, 0, g); sf.rotation.x = -Math.PI / 2;
      for (const s of [-1, 1]) plane(1.8, 2.2, mat(0xe1e4e6), s * (w / 2 + 0.01), 1.1, -0.9, s < 0 ? Math.PI / 2 : -Math.PI / 2, g);
      for (let k = 0; k < 4; k++) box(0.04, 0.9, 0.04, mSteel, -w / 2 + 0.25, 0.45, -0.3 - k * 0.3, g);
      box(0.04, 0.04, 1.2, mSteel, -w / 2 + 0.25, 0.92, -0.75, g);
    } else {
      box(w + 0.1, 2.3, 0.05, mWhite, 0, 1.15, 0.01, g); box(w, 2.22, 0.05, mWhite, 0, 1.11, 0.04, g);
      cyl(0.03, 0.03, 0.05, mSteel, -w / 2 + 0.1, 1.0, 0.08, g, 10).rotation.x = Math.PI / 2;
    }
  };
  wDoor(-2.0, 1.05, "frost");
  wDoor(-0.2, 1.05, "white");
  wDoor(1.4, 1.2, "stair");
  wDoor(3.0, 1.05, "white");
  pot(X0 + 0.4, -2.9, 1, 0xf2d43a); pot(X0 + 0.4, -3.5, 0.9);
  for (const z of [-4.4, -4.9]) { box(0.5, 0.45, 0.45, mWhite, X0 + 0.35, 0.23, z, scene); box(0.5, 0.45, 0.45, mWhite, X0 + 0.35, 0.69, z, scene); }
  const ficus = new T.Group(); ficus.position.set(-3.6, 0, Z0 + 0.5); scene.add(ficus);
  cyl(0.25, 0.2, 0.5, mWhite, 0, 0.25, 0, ficus, 16); cyl(0.03, 0.04, 1.4, mat(0x7a5a3a), 0, 1.1, 0, ficus, 6);
  for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.15 + (i % 3) * 0.12, l = new T.Mesh(new T.IcosahedronGeometry(0.16, 0), mat(0x5e9a3c, { flatShading: true })); l.position.set(Math.cos(a) * r, 1.3 + (i % 5) * 0.15, Math.sin(a) * r); ficus.add(l); }
  for (const x of [-4.4, -5]) pot(x, Z0 + 0.35, 0.8, 0xe8417b);
  // 명찰 테이블
  const tb = new T.Group(); tb.position.set(-6.4, 0, 4.0); tb.rotation.y = 0.15; scene.add(tb);
  box(1.6, 0.04, 0.7, mWhite, 0, 0.74, 0, tb);
  for (const [x, z] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]]) cyl(0.015, 0.015, 0.72, mSteel, x, 0.36, z, tb, 6);
  for (let i = 0; i < 10; i++) box(0.1, 0.005, 0.14, mat(["#2bb07f", "#3d6fd6", "#e8a33a", "#f05d8a"][i % 4]), -0.6 + (i % 5) * 0.28, 0.765, -0.15 + Math.floor(i / 5) * 0.3, tb);

  /* 남쪽 벽: 대예배실 문 */
  const DX0 = -2.6, DX1 = 5.4, nP = 5, pw = (DX1 - DX0) / nP;
  box(DX1 - DX0 + 0.1, 2.75, 0.06, mat(0xb9b9b6), (DX0 + DX1) / 2, 1.38, Z1 - 0.04, scene);
  for (let i = 0; i < nP; i++) {
    const cx = DX0 + pw * (i + 0.5), hx = cx + (i % 2 ? -1 : 1) * (pw / 2 - 0.18);
    box(pw - 0.04, 2.7, 0.08, mGreyDoor, cx, 1.35, Z1 - 0.08, scene);
    cyl(0.022, 0.022, 1.9, mSteel, hx, 1.25, Z1 - 0.2, scene, 10);
    for (const y of [0.35, 2.15]) box(0.03, 0.03, 0.1, mSteel, hx, y, Z1 - 0.15, scene);
  }
  plane(2.6, 0.22, new T.MeshBasicMaterial({ map: sign("대예배실  GRAND WORSHIP HALL", { w: 1024, h: 88, bg: "rgba(0,0,0,0)", fg: "#3b3026", size: 58, border: null }), transparent: true }), -0.6, 2.8, Z1 - 0.02, Math.PI, scene);

  /* 남서 모퉁이: 크리스마스 */
  const tree = new T.Group(); tree.position.set(-7.1, 0, 5.1); scene.add(tree);
  cyl(0.45, 0.45, 0.04, mWhite, 0, 0.02, 0, tree, 24);
  const mTree = mat(0xf4f1ea, { roughness: 0.8, flatShading: true, emissive: 0xfff2d0, emissiveIntensity: 0.12 });
  for (let i = 0; i < 5; i++) { const c = new T.Mesh(new T.ConeGeometry(0.75 - i * 0.13, 0.65, 10), mTree); c.position.y = 0.45 + i * 0.36; c.castShadow = true; tree.add(c); }
  const tl = new T.InstancedMesh(new T.IcosahedronGeometry(0.025, 0), new T.MeshBasicMaterial({ color: 0xffd88a }), 160); const mm = new T.Matrix4();
  for (let i = 0; i < 160; i++) { const h = (i / 160) * 1.9, r = (0.75 - h * 0.36) * 0.98, a = i * 0.55; mm.makeTranslation(Math.cos(a) * r, 0.2 + h, Math.sin(a) * r); tl.setMatrixAt(i, mm); }
  tree.add(tl);
  const tLight = new T.PointLight(0xffd9a0, 2.2, 4, 1.8); tLight.position.set(-6.6, 1.3, 4.6); scene.add(tLight);
  const bench = new T.Group(); bench.position.set(-5.3, 0, 5.55); bench.rotation.y = Math.PI; scene.add(bench);
  box(1.3, 0.05, 0.45, mWhite, 0, 0.45, 0, bench);
  for (let k = 0; k < 9; k++) box(0.06, 0.45, 0.03, mWhite, -0.6 + k * 0.15, 0.72, -0.21, bench);
  box(1.34, 0.05, 0.05, mWhite, 0, 0.96, -0.21, bench);
  for (const s of [-1, 1]) { box(0.05, 0.45, 0.45, mWhite, s * 0.63, 0.23, 0, bench); box(0.05, 0.05, 0.45, mWhite, s * 0.63, 0.65, 0, bench); }
  const mOrange = mat(0xf08a1c, { roughness: 0.55 });
  for (let k = 0; k < 2; k++) {
    box(0.5, 0.08, 0.32, mat(0x9a6a3a), -0.3 + k * 0.6, 0.51, 0.02, bench);
    for (let i = 0; i < 12; i++) { const o = new T.Mesh(new T.SphereGeometry(0.04, 8, 6), mOrange); o.position.set(-0.48 + k * 0.6 + (i % 4) * 0.12, 0.59, -0.08 + Math.floor(i / 4) * 0.1); bench.add(o); }
  }
  const lamp = new T.Group(); lamp.position.set(-4.3, 0, 5.4); scene.add(lamp);
  cyl(0.04, 0.06, 2.0, mWhite, 0, 1.0, 0, lamp, 10); box(0.24, 0.34, 0.24, mat(0xffffff, { emissive: 0xfff3d6, emissiveIntensity: 0.7 }), 0, 2.15, 0, lamp);
  const cone = new T.Mesh(new T.ConeGeometry(0.2, 0.18, 4), mWhite); cone.position.y = 2.4; cone.rotation.y = Math.PI / 4; lamp.add(cone);
  plane(0.46, 0.28, new T.MeshBasicMaterial({ transparent: true, map: canvasTex(256, 160, (c, W, Hh) => { c.fillStyle = "#c8102e"; c.beginPath(); c.ellipse(W / 2, Hh / 2, W / 2 - 4, Hh / 2 - 10, 0, 0, 6.3); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 6; c.stroke(); c.fillStyle = "#fff"; c.font = `800 34px ${SANS}`; c.textAlign = "center"; c.fillText("MERRY", W / 2, 72); c.fillText("CHRISTMAS", W / 2, 110); }) }), 0, 1.6, -0.05, Math.PI, lamp);
  const mGoldBox = mat(0xd7b46a, { metalness: 0.6, roughness: 0.35 });
  for (const [x, z, s] of [[-4.7, 5.0, 0.3], [-4.45, 5.2, 0.22]]) box(s, s, s, mGoldBox, x, s / 2, z, scene).rotation.y = x;

  /* 동쪽: 포인세티아 · 책장 · TV · 수거함 · 통로 */
  for (const [x, z] of [[6.0, 5.5], [6.6, 5.4], [5.9, 4.8]]) poinsettia(x, z);
  const shelf = new T.Group(); shelf.position.set(X1 - 0.3, 0, 4.2); shelf.rotation.y = -Math.PI / 2; scene.add(shelf);
  box(1.3, 0.12, 0.6, mat(0xcfcac0), 0, 0.06, 0, shelf);
  box(1.3, 0.85, 0.55, mWood, 0, 0.52, 0, shelf);
  box(1.3, 0.02, 0.6, mGlass, 0, 0.96, 0, shelf);
  box(1.3, 1.3, 0.3, mWood, 0, 1.62, -0.14, shelf);
  for (let r = 0; r < 4; r++) {
    box(1.2, 0.02, 0.26, mWood, 0, 1.08 + r * 0.3, -0.06, shelf);
    for (let k = 0; k < 10; k++) box(0.06, 0.2, 0.15, mat(["#dfe6ee", "#cfd9e6", "#f1f1ef"][k % 3]), -0.5 + k * 0.11, 1.19 + r * 0.3, -0.04, shelf);
  }
  const stand = new T.Group(); stand.position.set(X1 - 0.9, 0, 3.0); stand.rotation.y = -Math.PI / 2 - 0.3; scene.add(stand);
  cyl(0.18, 0.18, 0.02, mSteel, 0, 0.01, 0, stand, 20); cyl(0.012, 0.012, 1.1, mSteel, 0, 0.56, 0, stand, 6);
  const st = plane(0.32, 0.44, new T.MeshBasicMaterial({ map: canvasTex(200, 280, (c, W, Hh) => { c.fillStyle = "#cfe9e4"; c.fillRect(0, 0, W, Hh); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(W / 2, Hh / 2, 80, 110, 0, 0, 6.3); c.fill(); c.fillStyle = "#333"; c.font = `700 22px ${SANS}`; c.textAlign = "center"; c.fillText("카페는", W / 2, 110); c.fillStyle = "#d33"; c.fillText("← →", W / 2, 140); c.fillStyle = "#333"; c.fillText("옆으로", W / 2, 172); c.fillText("돌아가 주세요", W / 2, 198); }) }), 0, 1.3, 0.02, 0, stand);
  st.rotation.x = -0.25;
  box(0.06, 0.55, 0.95, mDark, X1 - 0.05, 2.25, 4.2, scene);
  for (const z of [0.6, 1.15]) box(0.45, 0.75, 0.45, mWhite, X1 - 0.3, 0.38, z, scene);
  // 동쪽 통로 (엘리베이터 쪽)
  box(0.06, 2.35, 1.9, mWhite, X1 - 0.02, 1.17, -2.2, scene);
  plane(1.7, 2.25, new T.MeshBasicMaterial({ color: 0x303236 }), X1 - 0.06, 1.13, -2.2, -Math.PI / 2, scene);
  plane(0.9, 0.2, new T.MeshBasicMaterial({ map: sign("엘리베이터", { w: 512, h: 112, size: 52 }) }), X1 - 0.07, 2.55, -2.2, -Math.PI / 2, scene);

  /* 조명 */
  scene.add(new T.HemisphereLight(0xfffaf0, 0xb3a690, 0.8));
  for (const [x, z] of [[-4, -2], [3, -2], [-4, 3], [3, 3]]) { const p = new T.PointLight(0xfff1dc, 1.6, 7, 1.8); p.position.set(x, H - 0.25, z); scene.add(p); }
  const sun = new T.DirectionalLight(0xffffff, 0.4); sun.position.set(3, 9, -4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 30 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  scene.add(sun);

  const blocked = (x, z) => {
    if (x > VX0 + 0.3 && x < VX1 - 0.3 && z < Z0 + 0.3 && z > Z0 - VD + 0.3) return false;
    return !(x > X0 + 0.5 && x < X1 - 0.5 && z > Z0 + 0.4 && z < Z1 - 0.5);
  };
  const bounds = { minX: X0 + 0.5, maxX: X1 - 0.5, minZ: Z0 - VD + 0.3, maxZ: Z1 - 0.5 };
  const people = [
    { photo: "walk_a", path: [[-6, -3.8], [2.5, -0.6]], speed: 0.8 },
    { photo: "walk_c", path: [[-2.5, 5.0], [2.6, -1.8]], oneway: true, speed: 0.75 },
    { photo: "walk_d", path: [[0.5, -7.4], [-1.2, 5.0]], oneway: true, speed: 0.8 },
    { photo: "st_black", path: [[-3.7, 4.3]] },
    { photo: "st_tangerine", path: [[6.5, 2.3]] },
    { photo: "sit_pair", path: [[6.9, -0.4]] },
    { photo: "st_vest", path: [[-6.7, -2.2]] },
    { path: [[-5.6, Y1, -4.5], [-5.6, Y1, 4], [5, Y1, 4], [5, Y1, -2.4]], speed: 0.7 },
    { path: [[-6, Y1, -1.2]], sit: true, face: Math.PI / 2 },
  ];
  return { colliders, groundAt: (x, z, y = 1.65) => (y > H + 1 ? Y1 : 0), blocked, bounds, update() {}, people, background: 0xece7de, exposure: 0.7, envIntensity: 0.45 };
}

/* ---------------- 걸어다니는 사람들 ----------------
   path: [[x, z] 또는 [x, y, z], ...] 를 따라 왕복(loop:false) 또는 순환(loop:true).
   path 가 한 점이면 그 자리에 서 있거나(sit:false) 앉아 있습니다(sit:true). */
const SKIN = [0xf0c8a4, 0xe6b48c, 0xf3d2b4, 0xd8a47c, 0xeabf9a];
const TOPS = [0x2b2d33, 0x6b4a32, 0x3d5a80, 0xe7e2d8, 0x8a8f99, 0x9e2f35, 0x40664a, 0xc9a26a, 0x4b4d6e, 0xf0ece4, 0x1f2a44, 0x7c6a5a];
const PANTS = [0x23252b, 0x3a3f4a, 0x5a5048, 0x2c3e5a, 0xcfc8b8, 0x46413b];
const HAIR = [0x16130f, 0x241a14, 0x3a2a1e, 0x5a4030, 0x9a9a98, 0xd6d3cf];
/* 사람 한 명: 허벅지·정강이·위팔·아래팔이 관절로 이어지고, 옷(코트/니트/치마)·머리 모양·안경이 사람마다 다릅니다. */
function person(rand) {
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const g = new T.Group();
  const woman = rand() < 0.55, elder = rand() < 0.25;
  const skin = mat(pick(SKIN), { roughness: 0.62 });
  const topC = pick(TOPS), top = mat(topC, { roughness: 0.9 }), pants = mat(pick(PANTS), { roughness: 0.85 });
  const hairC = elder ? pick(HAIR.slice(3)) : pick(HAIR.slice(0, 4)), hair = mat(hairC, { roughness: 0.75 });
  const shoe = mat(rand() < 0.7 ? 0x1b1b1d : 0xe9e6e0, { roughness: 0.5 });
  const coat = rand() < 0.45, skirt = woman && !coat && rand() < 0.45;
  const H = (woman ? 0.95 : 1.0) * (0.96 + rand() * 0.08); g.scale.setScalar(H);
  const cap = (r, len, m) => new T.Mesh(new T.CapsuleGeometry(r, len, 6, 14), m);
  const lathe = (pts, m, sz = 0.66) => { const l = new T.Mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 24), m); l.scale.z = sz; return l; };

  /* 다리: 엉덩이 → 무릎 → 발 */
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new T.Group(); hip.position.set(side * 0.09, 0.9, 0); g.add(hip);
    const thigh = cap(0.074, 0.32, skirt ? skin : pants); thigh.position.y = -0.22; thigh.scale.z = 0.95; hip.add(thigh);
    const knee = new T.Group(); knee.position.y = -0.44; hip.add(knee);
    const shin = cap(0.056, 0.34, skirt ? mat(0x2a2422, { roughness: 0.6 }) : pants); shin.position.y = -0.21; knee.add(shin);
    const foot = new T.Mesh(new T.CapsuleGeometry(0.045, 0.14, 4, 10), shoe); foot.rotation.x = Math.PI / 2; foot.scale.set(1.15, 1, 0.75); foot.position.set(0, -0.43, 0.05); knee.add(foot);
    legs.push({ hip, knee });
  }
  /* 몸통 (허리가 잘록하고 어깨가 넓은 곡선) */
  const torso = lathe(woman
    ? [[0.001, 0.86], [0.15, 0.87], [0.165, 0.95], [0.135, 1.1], [0.15, 1.25], [0.165, 1.36], [0.15, 1.44], [0.07, 1.49], [0.001, 1.5]]
    : [[0.001, 0.86], [0.155, 0.87], [0.16, 0.95], [0.15, 1.1], [0.17, 1.27], [0.19, 1.39], [0.17, 1.46], [0.07, 1.5], [0.001, 1.51]], top, 0.62);
  g.add(torso);
  if (coat) { // 겨울 코트: 허벅지까지 내려옴, 옷깃
    const cm = mat(pick([0x2a2a2e, 0x6e5a48, 0x8a7a68, 0x1e2a3a, 0xbfb2a0, 0x4a3a32]), { roughness: 0.92 });
    const c = lathe([[0.001, 0.5], [0.2, 0.5], [0.19, 0.7], [0.175, 0.95], [0.165, 1.1], [0.18, 1.27], [0.2, 1.39], [0.18, 1.465], [0.075, 1.51], [0.001, 1.52]], cm, 0.66); g.add(c);
    const collar = new T.Mesh(new T.TorusGeometry(0.075, 0.025, 6, 16), cm); collar.rotation.x = Math.PI / 2; collar.position.y = 1.49; g.add(collar);
    top.color.copy(cm.color);
    for (let k = 0; k < 3; k++) { const b = new T.Mesh(new T.SphereGeometry(0.012, 6, 4), mat(0x222222)); b.position.set(0.02, 1.0 + k * 0.13, 0.12); g.add(b); }
  } else if (skirt) {
    const sk = lathe([[0.001, 0.52], [0.23, 0.52], [0.2, 0.7], [0.16, 0.9], [0.001, 0.92]], mat(pick([0x2c2c34, 0x6b4a3a, 0x8a8f99, 0x3b4a6a]), { roughness: 0.9 }), 0.8); g.add(sk);
  } else {
    const belt = new T.Mesh(new T.TorusGeometry(0.15, 0.012, 4, 20), mat(0x1a1a1a)); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.64; belt.position.y = 0.9; g.add(belt);
  }
  /* 팔: 어깨 → 팔꿈치 → 손 */
  const arms = [];
  for (const side of [-1, 1]) {
    const sh = new T.Group(); sh.position.set(side * (woman ? 0.185 : 0.205), 1.42, 0); sh.rotation.z = side * 0.06; g.add(sh);
    const upper = cap(0.048, 0.22, top); upper.position.y = -0.14; sh.add(upper);
    const elbow = new T.Group(); elbow.position.y = -0.29; sh.add(elbow);
    const fore = cap(0.04, 0.2, top); fore.position.y = -0.12; elbow.add(fore);
    const hand = new T.Mesh(new T.SphereGeometry(0.042, 10, 8), skin); hand.scale.set(0.8, 1.25, 0.55); hand.position.y = -0.28; elbow.add(hand);
    arms.push({ sh, elbow });
  }
  /* 목 · 머리 · 얼굴 */
  const neck = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 0.1, 12), skin); neck.position.y = 1.53; g.add(neck);
  const headG = new T.Group(); headG.position.y = 1.66; g.add(headG);
  const head = new T.Mesh(new T.SphereGeometry(0.1, 24, 18), skin); head.scale.set(0.92, 1.18, 1.02); headG.add(head);
  const jaw = new T.Mesh(new T.SphereGeometry(0.075, 16, 10), skin); jaw.position.set(0, -0.055, 0.02); jaw.scale.set(1, 0.9, 1); headG.add(jaw);
  const nose = new T.Mesh(new T.ConeGeometry(0.014, 0.04, 6), skin); nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.005, 0.105); headG.add(nose);
  for (const s of [-1, 1]) {
    const ear = new T.Mesh(new T.SphereGeometry(0.022, 8, 6), skin); ear.scale.set(0.5, 1, 0.8); ear.position.set(s * 0.092, 0, 0); headG.add(ear);
    const eye = new T.Mesh(new T.SphereGeometry(0.011, 8, 6), mat(0x1a1410, { roughness: 0.2 })); eye.position.set(s * 0.034, 0.018, 0.093); headG.add(eye);
    const brow = new T.Mesh(new T.BoxGeometry(0.03, 0.006, 0.006), hair); brow.position.set(s * 0.034, 0.04, 0.097); brow.rotation.z = s * -0.1; headG.add(brow);
  }
  const mouth = new T.Mesh(new T.BoxGeometry(0.03, 0.005, 0.004), mat(0xa0584e)); mouth.position.set(0, -0.045, 0.094); headG.add(mouth);
  if (elder || rand() < 0.2) for (const s of [-1, 1]) { const ring = new T.Mesh(new T.TorusGeometry(0.018, 0.0025, 4, 14), mat(0x2a2a2a, { metalness: 0.5 })); ring.position.set(s * 0.034, 0.018, 0.106); headG.add(ring); }
  /* 머리 모양 */
  const style = woman ? pick(["bob", "long", "pony", "short"]) : pick(["short", "short", "side", "bald"]);
  const crown = new T.Mesh(new T.SphereGeometry(0.106, 22, 14, 0, Math.PI * 2, 0, style === "bald" ? 0.9 : 1.75), hair);
  crown.scale.set(0.96, 1.16, 1.06); crown.position.set(0, 0.012, -0.008); crown.rotation.x = -0.35; headG.add(crown);
  if (style === "bob" || style === "long") {
    const back = new T.Mesh(new T.CylinderGeometry(0.1, style === "long" ? 0.11 : 0.1, style === "long" ? 0.3 : 0.14, 20, 1, true, Math.PI * 0.22, Math.PI * 1.56), hair);
    back.material = hair.clone(); back.material.side = T.DoubleSide;
    back.scale.z = 0.95; back.position.set(0, style === "long" ? -0.1 : -0.03, -0.012); headG.add(back);
  }
  if (style === "pony") { const p = cap(0.035, 0.12, hair); p.position.set(0, -0.03, -0.12); p.rotation.x = 0.35; headG.add(p); }
  if (style === "side") { const f = new T.Mesh(new T.SphereGeometry(0.06, 10, 6), hair); f.scale.set(1.4, 0.4, 0.8); f.position.set(0.02, 0.09, 0.06); headG.add(f); }
  if (!coat && rand() < 0.3) { const bag = new T.Mesh(new T.BoxGeometry(0.22, 0.2, 0.07), mat(pick([0x5a3a28, 0x1d1d1d, 0xc8b89a]), { roughness: 0.5 })); bag.position.set(0.24, 1.0, 0.02); g.add(bag); }

  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; } });
  return { g, legs, arms, headG };
}
/* 영상에서 오려낸 실제 사람 (people/*.webp). 걷는 사람은 가로로 이어 붙인 프레임을 넘겨 걸음을 보여 줍니다.
   facing: "side"(오른쪽을 향해 걷는 옆모습 — 화면 기준 방향에 맞춰 좌우 반전) | "front" | "back" */
const PHOTOS = {
  walk_a: { frames: 8, aspect: 0.514, h: 1.74, facing: "side" },
  walk_b: { frames: 7, aspect: 0.553, h: 1.72, facing: "side" },
  walk_c: { frames: 7, aspect: 0.476, h: 1.72, facing: "front" },
  walk_d: { frames: 5, aspect: 0.453, h: 1.63, facing: "back" },
  st_black: { aspect: 0.384, h: 1.72 }, st_tangerine: { aspect: 0.305, h: 1.75 }, sit_pair: { aspect: 0.746, h: 1.0 },
  st_vest: { aspect: 0.512, h: 1.6 }, st_boys: { aspect: 0.555, h: 1.62 }, st_navy: { aspect: 0.421, h: 1.74 },
  st_coat: { aspect: 0.457, h: 1.76 }, st_phone: { aspect: 0.373, h: 1.64 }, st_teen: { aspect: 0.302, h: 1.7 },
};
const texCache = {};
function photoPerson(sp) {
  const info = PHOTOS[sp.photo], frames = info.frames || 1;
  let tex = texCache[sp.photo];
  if (!tex) { tex = texCache[sp.photo] = new T.TextureLoader().load(`people/${sp.photo}.webp`); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; }
  const map = frames > 1 ? tex.clone() : tex; map.repeat.set(1 / frames, 1); map.needsUpdate = true;
  const m = new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.25, side: T.DoubleSide, toneMapped: false, color: new T.Color(sp.tint ?? 0.97, sp.tint ?? 0.97, sp.tint ?? 0.97) });
  const H = (sp.h ?? info.h), geo = new T.PlaneGeometry(H * info.aspect, H); geo.translate(0, H / 2, 0);
  const g = new T.Group(), mesh = new T.Mesh(geo, m); g.add(mesh);
  const blob = new T.Mesh(new T.CircleGeometry(H * info.aspect * 0.42, 20), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; blob.scale.y = 0.55; g.add(blob);
  const P = { g, mesh, map, frames, facing: info.facing, photo: true, dir: new T.Vector3(1, 0, 0), frame: 0, ef: 1 };
  const cr = new T.Vector3();
  mesh.onBeforeRender = (r, sc, cam) => { // 항상 카메라를 향하되, 옆모습은 걷는 방향에 맞춰 뒤집기
    g.updateWorldMatrix(true, false);
    const wx = g.matrixWorld.elements[12], wz = g.matrixWorld.elements[14];
    mesh.rotation.y = Math.atan2(cam.position.x - wx, cam.position.z - wz);
    const near = Math.hypot(cam.position.x - wx, cam.position.z - wz);       // 너무 가까우면 흐려지기
    m.opacity = P.ef * Math.min(1, Math.max(0, (near - 1.6) / 1.6));
    if (P.facing === "side") { cr.setFromMatrixColumn(cam.matrixWorld, 0); mesh.scale.x = cr.x * P.dir.x + cr.z * P.dir.z >= 0 ? 1 : -1; }
    mesh.updateMatrixWorld();
  };
  return P;
}
function crowd(scene, specs, groundAt) {
  let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const list = specs.map((sp) => {
    const p = sp.photo ? photoPerson(sp) : person(rand);
    const pts = sp.path.map((q) => q.length === 3 ? new T.Vector3(q[0], q[1], q[2]) : new T.Vector3(q[0], null, q[1]));
    const segs = []; let total = 0;
    const n = sp.loop ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const len = Math.hypot(b.x - a.x, b.z - a.z); segs.push({ a, b, len }); total += len; }
    scene.add(p.g);
    return { ...p, pts, segs, total, sp, d: rand() * Math.max(total, 1) * (sp.loop || sp.oneway ? 1 : 2), speed: sp.speed ?? 0.9 + rand() * 0.35, phase: rand() * 6 };
  });
  const yAt = (v, x, z) => v.y != null ? groundAt(x, z, v.y + 1.65) : groundAt(x, z);
  let lastT = null;
  return (t) => {
    const dt = lastT == null ? 0 : Math.min(0.05, (t - lastT) / 1000); lastT = t;
    for (const P of list) {
      if (!P.segs.length) { // 서 있거나 앉은 사람
        const v = P.pts[0];
        P.g.position.set(v.x, yAt(v, v.x, v.z), v.z); P.g.rotation.y = P.sp.face ?? 0;
        if (P.photo) { P.g.rotation.y = 0; continue; }
        const b = Math.sin(t / 1100 + P.phase);
        if (P.sp.sit) {
          for (const l of P.legs) { l.hip.rotation.x = -1.5; l.knee.rotation.x = 1.5; }
          P.g.position.y -= 0.42 * P.g.scale.y;
          for (const a of P.arms) { a.sh.rotation.x = -0.35; a.elbow.rotation.x = -0.9; }
          P.headG.rotation.y = b * 0.25; P.headG.rotation.x = 0.08;
        } else {
          P.legs[0].knee.rotation.x = 0.06; P.arms[0].elbow.rotation.x = -0.15; P.arms[1].elbow.rotation.x = -0.15;
          P.headG.rotation.y = b * 0.35; P.g.rotation.y += Math.sin(t / 2300 + P.phase) * 0.06;
        }
        continue;
      }
      P.d += P.speed * dt;
      const span = P.sp.loop || P.sp.oneway ? P.total : P.total * 2;
      P.d %= span;
      let d = P.d, back = false;
      if (!P.sp.loop && d > P.total) { d = span - d; back = true; }
      let seg = P.segs[0];
      for (const s of P.segs) { if (d <= s.len) { seg = s; break; } d -= s.len; }
      const k = seg.len ? Math.min(1, d / seg.len) : 0;
      const x = seg.a.x + (seg.b.x - seg.a.x) * k, z = seg.a.z + (seg.b.z - seg.a.z) * k;
      const ya = seg.a.y, yb = seg.b.y;
      const yv = ya != null ? { y: ya + ((yb ?? ya) - ya) * k } : { y: null };
      P.g.position.set(x, yAt(yv, x, z), z);
      let dx = seg.b.x - seg.a.x, dz = seg.b.z - seg.a.z; if (back) { dx = -dx; dz = -dz; }
      if (P.photo) { // 사진 속 사람: 걸음 프레임 넘기기
        P.dir.set(dx, 0, dz);
        if (P.sp.oneway) P.ef = Math.min(1, Math.min(P.d, P.total - P.d) / 1.0);
        P.frame = (P.frame + dt * 10 * (P.speed / 0.9)) % P.frames;
        P.map.offset.x = Math.floor(P.frame) / P.frames;
        continue;
      }
      const target = Math.atan2(dx, dz);
      let diff = target - P.g.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      P.g.rotation.y += diff * Math.min(1, dt * 6);
      const w = (P.d / 0.55) * Math.PI + P.phase;
      P.legs.forEach((l, i) => {
        const ph = w + i * Math.PI, sw = Math.sin(ph);
        l.hip.rotation.x = -sw * 0.42;                                  // 앞뒤로 내딛기
        l.knee.rotation.x = Math.max(0, Math.cos(ph)) * 0.75 + 0.05;    // 뒤로 차올릴 때 무릎 굽힘
      });
      P.arms.forEach((a, i) => { const sw = Math.sin(w + i * Math.PI); a.sh.rotation.x = sw * 0.32; a.elbow.rotation.x = -0.2 - Math.max(0, -sw) * 0.35; });
      P.g.position.y += Math.abs(Math.cos(w)) * 0.03 - 0.015;
      P.headG.rotation.y = Math.sin(t / 1700 + P.phase) * 0.12;
    }
  };
}

const WORLDS = { sanctuary, atrium, dining, b1, floor2, lobbyL };

export function buildWorld(THREE, renderer, name) {
  T = THREE;
  const scene = new T.Scene();
  const make = WORLDS[name];
  if (!make) throw new Error("없는 3D 공간: " + name);
  scene.environment = environment(renderer);
  const w = make(scene);
  scene.background = new T.Color(w.background);
  scene.fog = new T.Fog(w.background, 40, 80);
  if (w.envIntensity != null) scene.environmentIntensity = w.envIntensity;
  if (w.people?.length) {
    const tick = crowd(scene, w.people, w.groundAt), base = w.update;
    w.update = (t) => { base?.(t); tick(t); };
  }
  return { scene, ...w };
}
export const HAS_WORLD = (name) => name in WORLDS;
