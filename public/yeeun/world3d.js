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
  const LV = [0, 4.5, 9], TOPY = 13.2, SLAB = 0.5;          // 로비, 1층, 2층 바닥 높이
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
  for (const cy of [LV[1] - SLAB - 0.02, LV[2] - SLAB - 0.02, TOPY - 0.02]) for (let x = X0 + 1.5; x < X1; x += 2.6) for (let z = Z0 + 1.5; z < Z1; z += 2.6) {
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
  rail(LV[1]); rail(LV[2]);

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

  /* ===== 2층 (y=9) : 목양실 · 화장실 · 회의실 · 문서실 ===== */
  const y2 = LV[2];
  for (let x = VX0 + 1.8; x <= VX1 - 1.8; x += 1.8) ficus(x, y2, VZ0 - 0.6, 0.9, true);
  for (let z = VZ0 + 1; z <= VZ1 - 1; z += 2.2) ficus(VX1 + 0.6, y2, z, 0.9);
  door(-10, y2, Z1 - 0.02, Math.PI, "원로목사님 목양실", { w: 1.2 });
  door(-5.6, y2, Z1 - 0.02, Math.PI, "담임목사님 목양실", { w: 1.2 });
  door(2.4, y2, Z1 - 0.02, Math.PI, "남자 화장실", { frost: true, icon: "♂" });
  door(5.2, y2, Z1 - 0.02, Math.PI, "여자 화장실", { frost: true, icon: "♀" });
  door(X1 - 0.02, y2, -3, -Math.PI / 2, "회의실", { w: 1.6 });
  door(X0 + 0.02, y2, 3, Math.PI / 2, "문서실");
  door(X1 - 0.02, y2, 7, -Math.PI / 2, "계단 ↑3F ↓1F");
  orchid(-1.2, y2, Z1 - 0.6);
  for (let x = -12; x <= 12; x += 6) { const b = new T.Group(); b.position.set(x, y2, Z0 + 0.6); scene.add(b); if (Math.abs(x) > 1) { box(1.8, 0.1, 0.45, mWood, 0, 0.45, 0, b); box(0.08, 0.45, 0.4, mDark, -0.8, 0.22, 0, b); box(0.08, 0.45, 0.4, mDark, 0.8, 0.22, 0, b); } }

  /* 조명 */
  scene.add(new T.HemisphereLight(0xfff3e0, 0xa8957a, 0.85));
  const sun = new T.DirectionalLight(0xfff0d8, 0.9);
  sun.position.set(-8, 24, 14); sun.target.position.set(0, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 18, bottom: -18, near: 1, far: 60 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  for (const y of [2.6, 7.1, 11.6]) { const p = new T.PointLight(0xffe2bf, 7, 14, 1.6); p.position.set(0, y, -1); scene.add(p); }

  /* 걷기: 층 높이와 보이드 막기 */
  const level = (y) => Math.max(0, Math.min(2, Math.round((y - 1.65) / 4.5)));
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
  return { colliders, groundAt, blocked, bounds, via, update, background: 0x1d2440, exposure: 1.0, envIntensity: 0.6 };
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
  return { colliders, groundAt, bounds, update() {}, background: 0xe8f1f7, exposure: 0.92, envIntensity: 0.5 };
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
  return { colliders, groundAt: () => 0, blocked, bounds, update() {}, background: 0xf2f2ef, exposure: 0.85, envIntensity: 0.45 };
}

const WORLDS = { sanctuary, atrium, dining, b1 };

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
  return { scene, ...w };
}
export const HAS_WORLD = (name) => name in WORLDS;
