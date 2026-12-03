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
const SANS = '"Pretendard Variable", Pretendard, "Noto Sans KR", "Noto Sans CJK KR", sans-serif';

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
  return { colliders, groundAt, bounds, update, background: 0xece4d6 };
}

const WORLDS = { sanctuary };

export function buildWorld(THREE, renderer, name) {
  T = THREE;
  const scene = new T.Scene();
  const make = WORLDS[name];
  if (!make) throw new Error("없는 3D 공간: " + name);
  scene.environment = environment(renderer);
  const w = make(scene);
  scene.background = new T.Color(w.background);
  scene.fog = new T.Fog(w.background, 30, 60);
  return { scene, ...w };
}
export const HAS_WORLD = (name) => name in WORLDS;
