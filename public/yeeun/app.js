import { artSVG, ART_SIZE } from "./art.js";
import { stylize, copyCanvas } from "./stylize.js";

/* ------------------------------------------------------------------ */
/* 상태                                                                 */
/* ------------------------------------------------------------------ */
const EDIT = new URLSearchParams(location.search).has("edit");
const EDIT_KEY = "yeeun-edits-v2";
const READ_KEY = "yeeun-read-v2";
const clone = (o) => JSON.parse(JSON.stringify(o));

let DATA = clone(window.YEEUN);
if (EDIT) {
  try { const saved = localStorage.getItem(EDIT_KEY); if (saved) DATA = JSON.parse(saved); } catch {}
}
const read = new Set(JSON.parse(localStorage.getItem(READ_KEY) || "[]"));
const previews = {}; // 편집 모드에서 끌어다 놓은 사진 미리보기 (sceneId → blob URL)

const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const vp = $("viewport");

let current = null;   // { id, layer, api }
let busy = false;
const trail = [];     // 지나온 장소
let selected = null;  // 편집 중인 핫스팟
let placing = null;   // 'group' | 'door'

/* 목차 묶음 */
const GROUPS = {};
DATA.book.parts.forEach((p, pi) => p.groups.forEach((g) => { GROUPS[g.key] = { ...g, part: p, pi }; }));
const ALL_IDS = Object.values(GROUPS).flatMap((g) => g.ids);
const floorOf = (sceneId) => DATA.floors.find((f) => f.id === DATA.scenes[sceneId]?.floor) || null;
const floorIdx = (sceneId) => { const i = DATA.floors.findIndex((f) => f.id === DATA.scenes[sceneId]?.floor); return i < 0 ? 99 : i; };
const sceneOfGroup = (key) => Object.keys(DATA.scenes).find((k) => DATA.scenes[k].hotspots.some((h) => h.kind === "group" && h.group === key));
/* 글 하나하나가 놓인 자리 */
const spotOfStory = (id) => { for (const [k, sc] of Object.entries(DATA.scenes)) { const h = sc.hotspots.find((x) => x.kind === "story" && +x.story === +id); if (h) return { sid: k, h }; } return null; };
const placeName = (sid) => { const sc = DATA.scenes[sid], fl = floorOf(sid); return `${fl && !sc.title.startsWith(fl.name) ? fl.name + " " : ""}${sc.title}`; };
const storyTitle = (id) => DATA.titles?.[id] || `이야기 #${id}`;
const storyAuthor = (id) => DATA.authors?.[id] || "";
const groupOfStory = (id) => Object.keys(GROUPS).find((k) => GROUPS[k].ids.includes(+id));
const storyLink = (id) => DATA.book.storyUrl.replace("{id}", id);
const groupDone = (g) => g.ids.filter((id) => read.has(String(id))).length;

/* ------------------------------------------------------------------ */
/* 핫스팟 요소                                                           */
/* ------------------------------------------------------------------ */
const ICON = (id) => `<svg viewBox="0 0 24 24"><use href="#${id}"/></svg>`;
const PALETTE = ["#7b61ff", "#ff7eb6", "#2ed3a5", "#59c3ff", "#ffa94d", "#b06bff", "#ff6b8b", "#3fb8af"];
const colorOf = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PALETTE[h % PALETTE.length]; };
const initial = (name) => (String(name || "").replace(/[^가-힣A-Za-z]/g, "")[0] || "글");
const BACKWARD = /돌아|처음|복도|밖으로|로비로|아래로|안으로|내려다/;

function hotspotEl(h, i) {
  const n = el("div", `hs hs-${h.kind}`);
  n.dataset.hid = h.id;
  const a = `style="--a:${0.25 + i * 0.12}s"`;
  if (h.kind === "group") {
    const g = GROUPS[h.group];
    if (!g) { n.innerHTML = `<div class="pin"><button class="bubble" type="button"><span class="txt"><b>(없는 묶음: ${esc(h.group)})</b></span></button></div>`; }
    else {
      const done = groupDone(g), all = done === g.ids.length;
      if (all) n.classList.add("read");
      n.innerHTML = `<div class="ground"></div><div class="pin" style="--d:${(i * 0.7) % 4}s"><div class="appear" ${a}>
        <button class="bubble" type="button">${done ? "" : `<span class="quest">NEW</span>`}
          <span class="avatar">${all ? ICON("i-check") : ICON("i-book")}<span class="cnt">${g.ids.length}</span></span>
          <span class="txt"><em>${esc(g.part.no)} · ${esc(g.part.title)}</em><b>${esc(g.title)}</b><small>${g.ids.length}편의 이야기${done ? ` · ${done}편 읽음` : ""}</small></span></button>
        <div class="tail"></div><div class="stem"></div></div></div>`;
    }
  } else if (h.kind === "story") {
    const r = read.has(String(h.story)), au = storyAuthor(h.story), g = GROUPS[groupOfStory(h.story)];
    if (r) n.classList.add("read");
    n.innerHTML = `<div class="ground"></div><div class="pin" style="--d:${(i * 0.7) % 4}s"><div class="appear" ${a}>
      <button class="bubble" type="button">${r ? "" : `<span class="quest">NEW</span>`}
        <span class="avatar author" style="--c:${colorOf(au)}">${r ? ICON("i-check") : esc(initial(au))}</span>
        <span class="txt">${h.where ? `<em>📍 ${esc(h.where)}</em>` : `<em>${esc(g?.part.no ?? "")} · ${esc(g?.title ?? "")}</em>`}<b>${esc(storyTitle(h.story))}</b><small>${esc(au)}</small></span></button>
      <div class="tail"></div><div class="stem"></div></div></div>`;
  } else {
    const t = DATA.scenes[h.to], backward = BACKWARD.test(h.label || "");
    const fl = t && DATA.floors.find((f) => f.id === t.floor);
    const lb = h.label || "";
    const icon = /올려|위로/.test(lb) ? "i-up" : /내려|아래/.test(lb) ? "i-down" : backward ? "i-arrow-back" : "i-arrow";
    n.innerHTML = `<div class="appear" ${a}><button class="portal" type="button" aria-label="${esc(h.label)}"><span class="p-wave"></span><span class="p-wave w2"></span><span class="p-ring"></span><span class="p-core">${ICON(icon)}</span></button></div>
      <div class="label">${fl ? `<span class="fchip">${esc(fl.name)}</span>` : ""}${esc(h.label || t?.title || h.to)}</div>`;
  }
  n.addEventListener("click", (e) => {
    e.stopPropagation();
    if (EDIT) { select(h); return; }
    if (h.kind === "group") openGroup(h.group);
    else if (h.kind === "story") openStory(h.story, groupOfStory(h.story), true);
    else go(h.to, { origin: h });
  });
  return n;
}

/* 떠다니는 빛 먼지 (장면 분위기) */
function motes(layer) {
  const c = el("canvas", "fx"); layer.append(c);
  const ctx = c.getContext("2d");
  const dpr = Math.min(devicePixelRatio, 2);
  const ps = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 2.2, v: 0.00012 + Math.random() * 0.00035, p: Math.random() * 6.28 }));
  let raf = 0, alive = true;
  const tick = (t) => {
    if (!alive) return;
    const w = c.clientWidth, h = c.clientHeight;
    if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const q of ps) {
      q.y -= q.v; if (q.y < -0.05) { q.y = 1.05; q.x = Math.random(); }
      const x = (q.x + Math.sin(t / 3000 + q.p) * 0.015) * w, y = q.y * h;
      const a = 0.35 + 0.35 * Math.sin(t / 900 + q.p);
      const g = ctx.createRadialGradient(x, y, 0, x, y, q.r * 4);
      g.addColorStop(0, `rgba(255,250,225,${a})`); g.addColorStop(1, "rgba(255,250,225,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, q.r * 4, 0, 6.29); ctx.fill();
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { alive = false; cancelAnimationFrame(raf); };
}

/* 사진 → 그림체 (sc.style === "toon" 일 때만. 기본은 원본 사진) */
function toon(img, sc, key) {
  if (sc.style !== "toon") return null;
  const out = stylize(img, key);
  return out ? copyCanvas(out) : null;
}

/* ------------------------------------------------------------------ */
/* 일반 사진 / 일러스트 장면                                              */
/* ------------------------------------------------------------------ */
async function flatLayer(layer, sc, src) {
  const stage = el("div", "stage");
  layer.append(stage);
  let iw = ART_SIZE.w, ih = ART_SIZE.h;
  if (src) {
    const img = new Image();
    img.alt = sc.title; img.src = src; img.draggable = false;
    const media = el("div", "media"); stage.append(media);
    try { await img.decode(); iw = img.naturalWidth; ih = img.naturalHeight; media.append(toon(img, sc, src) || img); }
    catch { media.innerHTML = artSVG(sc.art); console.warn("사진을 불러오지 못했어요:", src); }
  } else stage.append(el("div", "media", artSVG(sc.art)));

  const overlay = el("div", "overlay");
  stage.append(overlay);

  let sw = 0, sh = 0, ox = null, oy = null;
  const start = sc.start || { x: 50, y: 50 };
  const clamp = () => {
    ox = Math.min(0, Math.max(innerWidth - sw, ox));
    oy = Math.min(0, Math.max(innerHeight - sh, oy));
  };
  const apply = () => { stage.style.transform = `translate3d(${ox}px, ${oy}px, 0)`; };

  return {
    layout() {
      const s = Math.max(innerWidth / iw, innerHeight / ih);
      const fx = ox == null ? start.x / 100 : (innerWidth / 2 - ox) / sw;
      const fy = oy == null ? start.y / 100 : (innerHeight / 2 - oy) / sh;
      sw = iw * s; sh = ih * s;
      stage.style.width = sw + "px"; stage.style.height = sh + "px";
      ox = innerWidth / 2 - fx * sw; oy = innerHeight / 2 - fy * sh;
      clamp(); apply();
    },
    drag(dx, dy) { ox += dx; oy += dy; clamp(); apply(); },
    toScreen: (x, y) => ({ x: ox + (x / 100) * sw, y: oy + (y / 100) * sh }),
    fromScreen: (cx, cy) => ({ x: ((cx - ox) / sw) * 100, y: ((cy - oy) / sh) * 100 }),
    renderHotspots() {
      overlay.innerHTML = "";
      sc.hotspots.forEach((h, i) => { const n = hotspotEl(h, i); this.place(n, h); overlay.append(n); });
    },
    place(n, h) { n.style.left = h.x + "%"; n.style.top = h.y + "%"; },
    overlay,
    dispose() {},
  };
}

/* ------------------------------------------------------------------ */
/* 360° 파노라마 장면 (2:1 구형 사진)                                     */
/* ------------------------------------------------------------------ */
let THREE = null;
async function panoLayer(layer, sc, src) {
  THREE ||= await import("./vendor/three.module.min.js");
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  layer.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 1100);
  const geo = new THREE.SphereGeometry(500, 64, 40);
  geo.scale(-1, 1, 1);
  const pimg = new Image(); pimg.crossOrigin = "anonymous"; pimg.src = src; await pimg.decode();
  const tc = toon(pimg, sc, src);
  const tex = tc ? new THREE.CanvasTexture(tc) : new THREE.Texture(pimg);
  tex.needsUpdate = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex }));
  scene.add(mesh);
  const overlay = el("div", "overlay");
  layer.append(overlay);

  // 사진의 % 좌표 → 구 위의 방향 (SphereGeometry 의 UV 와 동일한 규칙)
  const dir = (x, y) => {
    const phi = (x / 100) * Math.PI * 2, theta = (y / 100) * Math.PI;
    return new THREE.Vector3(Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta));
  };
  let vx = sc.start?.x ?? 50, vy = sc.start?.y ?? 50;
  const ray = new THREE.Raycaster();
  const els = [];
  let raf = 0, alive = true;

  const project = (x, y) => {
    const v = dir(x, y).multiplyScalar(400);
    const front = v.clone().normalize().dot(camera.getWorldDirection(new THREE.Vector3())) > 0.05;
    const p = v.project(camera);
    return { x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight, front };
  };
  const frame = () => {
    if (!alive) return;
    camera.lookAt(dir(vx, vy));
    renderer.render(scene, camera);
    for (const [n, h] of els) {
      const p = project(h.x, h.y);
      n.style.display = p.front ? "" : "none";
      n.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
    }
    raf = requestAnimationFrame(frame);
  };
  const onWheel = (e) => { camera.fov = Math.min(95, Math.max(35, camera.fov + e.deltaY * 0.04)); camera.updateProjectionMatrix(); };
  layer.addEventListener("wheel", onWheel, { passive: true });

  return {
    layout() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); if (!raf) frame(); },
    drag(dx, dy) {
      const k = camera.fov / innerHeight;
      vx = (((vx - (dx * k) / 3.6) % 100) + 100) % 100;
      vy = Math.min(92, Math.max(8, vy - (dy * k) / 1.8));
    },
    toScreen: (x, y) => project(x, y),
    fromScreen(cx, cy) {
      ray.setFromCamera(new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1), camera);
      const hit = ray.intersectObject(mesh)[0];
      return hit ? { x: hit.uv.x * 100, y: (1 - hit.uv.y) * 100 } : null;
    },
    renderHotspots() {
      overlay.innerHTML = ""; els.length = 0;
      sc.hotspots.forEach((h, i) => { const n = hotspotEl(h, i); n.style.left = "0"; n.style.top = "0"; overlay.append(n); els.push([n, h]); });
    },
    place() {},
    overlay,
    // 문으로 다가가는 연출: 시선을 문으로 돌리며 살짝 줌인
    focus(x, y, ms = 650) {
      const sx = vx, sy = vy, sf = camera.fov;
      let dx = x - sx; if (dx > 50) dx -= 100; if (dx < -50) dx += 100;
      const t0 = performance.now();
      return new Promise((res) => {
        const step = (t) => {
          const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
          vx = sx + dx * e; vy = sy + (y - sy) * e; camera.fov = sf + (40 - sf) * e; camera.updateProjectionMatrix();
          k < 1 ? requestAnimationFrame(step) : res();
        };
        requestAnimationFrame(step);
      });
    },
    dispose() { alive = false; cancelAnimationFrame(raf); layer.removeEventListener("wheel", onWheel); renderer.dispose(); tex.dispose(); geo.dispose(); },
  };
}

/* ------------------------------------------------------------------ */
/* 3D 공간 (걸어 다니는 월드)                                            */
/* ------------------------------------------------------------------ */
let WORLD_MOD = null;
const EYE = 1.65;
async function worldLayer(layer, sc) {
  THREE ||= await import("./vendor/three.module.min.js");
  WORLD_MOD ||= await import("./world3d.js");
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.className = "pano";
  layer.append(renderer.domElement);
  const W = WORLD_MOD.buildWorld(THREE, renderer, sc.world);
  if (W.exposure) renderer.toneMappingExposure = W.exposure;
  // 사람 눈(휴대폰 1배 렌즈)에 가까운 화각: 가로 약 64°. 세로 화면에서는 너무 좁아지지 않게 조금 넓힙니다.
  const naturalFov = (a) => a >= 1 ? Math.min(48, Math.max(36, (2 * Math.atan(Math.tan((32 * Math.PI) / 180) / a) * 180) / Math.PI)) : Math.min(68, 44 + (1 - a) * 40);
  const camera = new THREE.PerspectiveCamera(naturalFov(innerWidth / innerHeight), innerWidth / innerHeight, 0.05, 120);
  camera.rotation.order = "YXZ";
  const overlay = el("div", "overlay");
  layer.append(overlay);

  const pos = new THREE.Vector3(); let yaw = 0, pitch = 0;
  const setView = (v) => {
    pos.fromArray(v.pos);
    const d = new THREE.Vector3().fromArray(v.look).sub(pos);
    yaw = Math.atan2(-d.x, -d.z); pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
  };
  setView(sc.view);
  const ray = new THREE.Raycaster();
  const els = [];
  const keys = new Set();
  let raf = 0, alive = true, anim = null, last = performance.now(), bob = 0;
  const clampPos = () => {
    const b = W.bounds;
    pos.x = Math.min(b.maxX, Math.max(b.minX, pos.x));
    pos.z = Math.min(b.maxZ, Math.max(b.minZ, pos.z));
  };
  const project = (p) => {
    const v = new THREE.Vector3().fromArray(p);
    const dist = v.distanceTo(camera.position);
    const cam = v.clone().applyMatrix4(camera.matrixWorldInverse);
    const q = v.project(camera);
    return { x: ((q.x + 1) / 2) * innerWidth, y: ((1 - q.y) / 2) * innerHeight, front: cam.z < -0.3 && Math.abs(q.x) < 1.4, dist };
  };
  const frame = (t) => {
    if (!alive) return;
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (anim) {
      const k = Math.min(1, (t - anim.t0) / anim.ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      if (anim.via) { const u = 1 - e; pos.set(0, 0, 0).addScaledVector(anim.p0, u * u).addScaledVector(anim.via, 2 * u * e).addScaledVector(anim.p1, e * e); }
      else pos.lerpVectors(anim.p0, anim.p1, e);
      let dy = anim.y1 - anim.y0; if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI;
      yaw = anim.y0 + dy * e; pitch = anim.x0 + (anim.x1 - anim.x0) * e;
      bob += dt * 9 * (1 - Math.abs(2 * k - 1));
      if (k >= 1) { const r = anim.res; anim = null; r(); }
    } else if (keys.size) {
      const f = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
      const sd = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0);
      const turn = (keys.has("arrowleft") ? 1 : 0) - (keys.has("arrowright") ? 1 : 0);
      yaw += turn * dt * 1.6;
      const sp = 3.2 * dt;
      const px = pos.x, pz = pos.z;
      pos.x += (-Math.sin(yaw) * f + Math.cos(yaw) * sd) * sp;
      pos.z += (-Math.cos(yaw) * f - Math.sin(yaw) * sd) * sp;
      clampPos();
      if (W.blocked?.(pos.x, pos.z, pos.y)) { pos.x = px; pos.z = pz; }
      pos.y += (W.groundAt(pos.x, pos.z, pos.y) + EYE - pos.y) * Math.min(1, dt * 10);
      if (f || sd) bob += dt * 9;
    }
    camera.position.copy(pos); camera.position.y += Math.sin(bob) * 0.035;
    camera.rotation.set(pitch, yaw, 0);
    camera.updateMatrixWorld();
    W.update(t);
    renderer.render(W.scene, camera);
    for (const [n, h] of els) {
      if (!h.p) { n.style.display = "none"; continue; }
      const q = project(h.p);
      const show = q.front && q.dist < 42;
      n.style.display = show ? "" : "none";
      if (show) {
        const s = Math.max(h.kind === "story" ? 0.8 : 0.55, Math.min(1.05, 7 / q.dist)); // 멀리 있는 글도 글씨가 읽히도록
        n.style.transform = `translate3d(${q.x}px, ${q.y}px, 0) scale(${s.toFixed(3)})`;
        n.style.zIndex = String(1000 - Math.round(q.dist * 10));
      }
    }
    raf = requestAnimationFrame(frame);
  };
  const onWheel = (e) => { camera.fov = Math.min(75, Math.max(28, camera.fov + e.deltaY * 0.03)); camera.updateProjectionMatrix(); };
  const kd = (e) => { if (e.target.closest?.("input,textarea,select") || $("reader").classList.contains("open")) return; const k = e.key.toLowerCase(); if (/^(w|a|s|d|arrow\w+)$/.test(k)) { keys.add(k); e.preventDefault(); hideHint(); } };
  const ku = (e) => keys.delete(e.key.toLowerCase());
  layer.addEventListener("wheel", onWheel, { passive: true });
  addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("blur", () => keys.clear());
  const fly = (p1, look, ms = 1400) => new Promise((res) => {
    const d = new THREE.Vector3().fromArray(look).sub(new THREE.Vector3().fromArray(p1));
    const v = W.via?.(pos.toArray(), p1);
    anim = { t0: performance.now(), ms, via: v ? new THREE.Vector3().fromArray(v) : null, p0: pos.clone(), p1: new THREE.Vector3().fromArray(p1), y0: yaw, x0: pitch, y1: Math.atan2(-d.x, -d.z), x1: Math.atan2(d.y, Math.hypot(d.x, d.z)), res };
  });
  const hitAll = (cx, cy, list) => {
    ray.setFromCamera(new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1), camera);
    return ray.intersectObjects(list, true)[0];
  };

  const api = {
    world: sc.world,
    layout() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = naturalFov(camera.aspect); camera.updateProjectionMatrix(); if (!raf) raf = requestAnimationFrame(frame); },
    drag(dx, dy) { anim = null; yaw += dx * 0.0042; pitch = Math.max(-1.1, Math.min(1.1, pitch + dy * 0.0042)); },
    /* 바닥을 누르면 그곳으로 걸어가기 */
    click(cx, cy) {
      const hit = hitAll(cx, cy, W.colliders);
      if (!hit) return;
      if (Math.abs(hit.point.y - W.groundAt(hit.point.x, hit.point.z, pos.y)) > 0.7) return; // 다른 층 바닥은 걸어서 못 감
      if (W.blocked?.(hit.point.x, hit.point.z, pos.y)) return;
      const target = new THREE.Vector3(hit.point.x, 0, hit.point.z);
      const dir = target.clone().sub(new THREE.Vector3(pos.x, 0, pos.z));
      const len = dir.length(); if (len < 0.3) return;
      const stop = target.clone().sub(dir.normalize().multiplyScalar(Math.min(0.8, len * 0.3)));
      const b = W.bounds; stop.x = Math.min(b.maxX, Math.max(b.minX, stop.x)); stop.z = Math.min(b.maxZ, Math.max(b.minZ, stop.z));
      stop.y = W.groundAt(stop.x, stop.z, pos.y) + EYE;
      const look = stop.clone().add(new THREE.Vector3(-Math.sin(yaw), Math.tan(pitch) * 0.5, -Math.cos(yaw)).multiplyScalar(5));
      look.lerp(new THREE.Vector3(hit.point.x, stop.y, hit.point.z).add(dir.multiplyScalar(4)), 0.5);
      showRipple(cx, cy);
      fly(stop.toArray(), look.toArray(), Math.min(2200, 450 + len * 220));
    },
    toScreen: (x, y, h) => (h?.p ? project(h.p) : { x: innerWidth / 2, y: innerHeight / 2 }),
    fromScreen(cx, cy) {
      const hit = hitAll(cx, cy, W.scene.children.filter((o) => o.isMesh || o.isInstancedMesh || o.isGroup));
      if (!hit) return null;
      const p = hit.point;
      return { x: +p.x.toFixed(2), y: +p.z.toFixed(2), p: [+p.x.toFixed(2), +(p.y + 0.1).toFixed(2), +p.z.toFixed(2)] };
    },
    renderHotspots() {
      overlay.innerHTML = ""; els.length = 0;
      DATA.scenes[api.sceneId].hotspots.forEach((h, i) => { const n = hotspotEl(h, i); n.style.left = "0"; n.style.top = "0"; n.style.transformOrigin = "0 0"; overlay.append(n); els.push([n, h]); });
    },
    place() {},
    overlay,
    sceneId: null,
    focus(x, y, h) {
      if (!h?.p) return Promise.resolve();
      const p = new THREE.Vector3().fromArray(h.p), mid = pos.clone().lerp(new THREE.Vector3(p.x, pos.y, p.z), 0.35);
      return fly(mid.toArray(), h.p, 600);
    },
    /* 같은 3D 공간 안의 다른 장소로: 화면 전환 없이 걸어가기 */
    async travel(id) {
      const nsc = DATA.scenes[id];
      api.sceneId = id;
      overlay.classList.add("fading");
      await fly(nsc.view.pos, nsc.view.look, 1600);
      api.renderHotspots();
      overlay.classList.remove("fading");
    },
    dispose() { alive = false; cancelAnimationFrame(raf); layer.removeEventListener("wheel", onWheel); removeEventListener("keydown", kd); removeEventListener("keyup", ku); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
  return api;
}
function showRipple(x, y) {
  const r = el("div", "walk-ripple"); r.style.left = x + "px"; r.style.top = y + "px";
  document.body.append(r); setTimeout(() => r.remove(), 900);
}

async function buildLayer(id) {
  const sc = DATA.scenes[id];
  const layer = el("div", "scene");
  layer.dataset.scene = id;
  const src = previews[id] || sc.image;
  let api;
  if (sc.type === "3d") {
    try { api = await worldLayer(layer, sc); api.sceneId = id; }
    catch (err) { console.warn("3D 공간을 열지 못했어요:", err); layer.innerHTML = ""; api = await flatLayer(layer, sc, src); }
  } else if (src && sc.type === "pano") {
    try { api = await panoLayer(layer, sc, src); }
    catch (err) { console.warn("360° 사진을 불러오지 못했어요:", err); layer.innerHTML = ""; api = await flatLayer(layer, sc, null); }
  } else api = await flatLayer(layer, sc, src);
  const stopFx = motes(layer);
  const d = api.dispose.bind(api);
  api.dispose = () => { stopFx(); d(); };
  return { id, layer, api };
}

/* ------------------------------------------------------------------ */
/* 이동                                                                 */
/* ------------------------------------------------------------------ */
async function go(to, { origin = null, back = false, push = true, instant = false } = {}) {
  if (busy || !DATA.scenes[to]) return;
  busy = true;
  closeDrawer();
  const old = current;
  const nsc = DATA.scenes[to];
  if (old && !instant && old.api.world && nsc.type === "3d" && nsc.world === old.api.world) {
    if (push && !back) trail.push(old.id);
    current = { id: to, layer: old.layer, api: old.api };
    history.replaceState(null, "", location.pathname + location.search + "#" + to);
    updateUI();
    await old.api.travel(to);
    busy = false;
    return;
  }
  if (old && !instant) { $("travel-text").textContent = `${DATA.scenes[to].title}(으)로 이동 중`; $("travel").classList.add("show"); }
  if (old && origin && old.api.focus) await old.api.focus(origin.x, origin.y, origin);
  const next = await buildLayer(to);
  $("travel").classList.remove("show");
  current = next;
  vp.append(next.layer);
  next.api.layout();
  next.api.renderHotspots();
  if (!instant) next.layer.classList.add(back ? "enter-back" : "enter-fwd");

  if (old) {
    if (push && !back) trail.push(old.id);
    if (instant) { old.api.dispose(); old.layer.remove(); }
    else {
      if (origin) { const p = old.api.toScreen(origin.x, origin.y, origin); old.layer.style.transformOrigin = `${p.x}px ${p.y}px`; }
      old.layer.style.zIndex = 2;
      old.layer.getBoundingClientRect();
      old.layer.classList.add(back ? "leave-back" : "leave-fwd");
      setTimeout(() => { old.api.dispose(); old.layer.remove(); }, 950);
    }
  }
  history.replaceState(null, "", location.pathname + location.search + "#" + to);
  selected = null;
  updateUI();
  setTimeout(() => { next.layer.classList.remove("enter-fwd", "enter-back"); busy = false; }, instant ? 0 : 900);
}

function goBack() {
  if (!trail.length || busy) return;
  go(trail.pop(), { back: true, push: false });
}

async function reloadCurrent() {
  if (!current) return;
  const id = current.id;
  busy = false;
  const keep = trail.slice();
  await go(id, { instant: true, push: false });
  trail.splice(0, trail.length, ...keep);
}

/* ------------------------------------------------------------------ */
/* 끌어서 둘러보기 / 편집 모드 드래그                                      */
/* ------------------------------------------------------------------ */
let pan = null, dragHs = null;
vp.addEventListener("pointerdown", (e) => {
  if (!current) return;
  const hs = e.target.closest(".hs");
  if (EDIT && hs) {
    const h = current.id && DATA.scenes[current.id].hotspots.find((x) => x.id === hs.dataset.hid);
    if (h) { dragHs = { h, n: hs, moved: false }; vp.setPointerCapture(e.pointerId); select(h, false); }
    return;
  }
  if (hs) return;
  pan = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
  vp.setPointerCapture(e.pointerId);
});
vp.addEventListener("pointermove", (e) => {
  if (EDIT && current) showCoord(current.api.fromScreen(e.clientX, e.clientY));
  if (dragHs) {
    const p = current.api.fromScreen(e.clientX, e.clientY);
    if (p) { dragHs.moved = true; if (p.p) dragHs.h.p = p.p; else { dragHs.h.x = +p.x.toFixed(1); dragHs.h.y = +p.y.toFixed(1); } current.api.place(dragHs.n, dragHs.h); }
    return;
  }
  if (!pan) return;
  const dx = e.clientX - pan.x, dy = e.clientY - pan.y;
  pan.x = e.clientX; pan.y = e.clientY;
  if (Math.hypot(e.clientX - pan.sx, e.clientY - pan.sy) > 5) { pan.moved = true; current.layer.classList.add("dragging"); hideHint(); }
  current.api.drag(dx, dy);
});
const endPointer = (e) => {
  if (dragHs) { if (dragHs.moved) { saveEdits(); renderEditor(); } dragHs = null; return; }
  if (!pan) return;
  current?.layer.classList.remove("dragging");
  if (EDIT && placing && !pan.moved) {
    const p = current.api.fromScreen(e.clientX, e.clientY);
    if (p) addHotspot(placing, p);
  } else if (!EDIT && !pan.moved && current.api.click) current.api.click(e.clientX, e.clientY);
  pan = null;
};
vp.addEventListener("pointerup", endPointer);
vp.addEventListener("pointercancel", endPointer);
addEventListener("resize", () => current?.api.layout());

/* ------------------------------------------------------------------ */
/* 화면 정보 (상단, 깊이, 내레이션, 목차)                                  */
/* ------------------------------------------------------------------ */
let captionTimer = 0, typeTimer = 0, hintCount = 0;
const RING_LEN = 113.1;
function updateRing(bump = false) {
  const done = ALL_IDS.filter((id) => read.has(String(id))).length;
  $("ring-n").textContent = done; $("ring-t").textContent = `/${ALL_IDS.length}`;
  $("ring-fg").style.strokeDashoffset = RING_LEN * (1 - done / ALL_IDS.length);
  if (bump) { $("ring").classList.remove("bump"); void $("ring").offsetWidth; $("ring").classList.add("bump"); }
}
const unreadOnFloor = (fid) => Object.entries(DATA.scenes).filter(([, s]) => s.floor === fid).flatMap(([, s]) => s.hotspots)
  .flatMap((h) => h.kind === "group" ? (GROUPS[h.group]?.ids || []) : h.kind === "story" ? [h.story] : []).filter((id) => !read.has(String(id))).length;
function renderMinimap(sc) {
  const mm = $("depth");
  mm.innerHTML = `<div class="mm-roof"><i></i></div>`;
  const fs = el("div", "mm-floors"); mm.append(fs);
  DATA.floors.forEach((f) => {
    const on = f.id === sc.floor, nb = unreadOnFloor(f.id);
    const b = el("button", "mm-floor" + (on ? " on" : ""), `<span class="fn">${esc(f.name.replace("층", "F").replace("로비", "L"))}</span><span class="fd">${esc(f.desc.split("·")[0])}</span>${nb ? `<span class="nb">${nb}</span>` : ""}`);
    b.title = `${f.name} · ${f.desc}`; b.dataset.f = f.id;
    b.onclick = () => { if (f.hub !== current.id) go(f.hub, { back: DATA.floors.indexOf(f) > floorIdx(current.id) }); };
    fs.append(b);
  });
  const g = el("button", "mm-ground" + (!floorOf(current.id) ? " on" : ""), "🌳 교회 밖");
  g.onclick = () => { if (current.id !== "exterior" && DATA.scenes.exterior) go("exterior", { back: true }); };
  mm.append(g);
  // 로비 ↔ 2층 뚫린 천장 표시
  requestAnimationFrame(() => {
    const a = fs.querySelector('[data-f="2F"]'), b = fs.querySelector('[data-f="L"]');
    if (!a || !b) return;
    const bar = el("div", "mm-atrium"); bar.title = "로비와 2층은 층고가 뚫려 있어요";
    bar.style.top = a.offsetTop + 4 + "px"; bar.style.height = b.offsetTop + b.offsetHeight - a.offsetTop - 8 + "px";
    fs.append(bar);
  });
}
function narrate(text, who) {
  const cap = $("caption"), p = $("caption-text");
  cap.classList.remove("show", "done");
  clearTimeout(captionTimer); clearInterval(typeTimer);
  if (!text) return;
  $("caption-who").textContent = who;
  p.textContent = "";
  setTimeout(() => {
    cap.classList.add("show");
    let k = 0; const chars = [...text];
    typeTimer = setInterval(() => {
      p.textContent = chars.slice(0, ++k).join("");
      if (k >= chars.length) { clearInterval(typeTimer); cap.classList.add("done"); captionTimer = setTimeout(() => cap.classList.remove("show"), 4500); }
    }, 38);
  }, 500);
}
function updateUI() {
  const sc = DATA.scenes[current.id], fl = floorOf(current.id);
  $("floor-chip").textContent = fl ? fl.name.replace("층", "F").replace("로비", "L") : "밖";
  $("where-chapter").textContent = fl ? `${fl.name} · ${fl.desc}` : "건물 밖";
  $("where-title").textContent = sc.title;
  const card = document.querySelector(".place-card");
  card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap");
  $("btn-back").disabled = !trail.length;
  document.title = `${sc.title} · ${DATA.book.title}`;
  renderMinimap(sc);
  updateRing();
  narrate(sc.caption, fl ? `${fl.name} · ${sc.title}` : sc.title);
  if (hintCount++ < 2 && !EDIT) { $("hint").classList.add("show"); setTimeout(hideHint, 5000); }
  renderTOC();
  if (EDIT) renderEditor();
}
const hideHint = () => $("hint").classList.remove("show");

function renderTOC() {
  const done = ALL_IDS.filter((id) => read.has(String(id))).length;
  $("book-title").textContent = DATA.book.title;
  $("progress").innerHTML = `읽은 이야기 <b>${done}</b> / ${ALL_IDS.length}<i><b style="width:${(done / ALL_IDS.length) * 100}%"></b></i>`;
  const toc = $("toc");
  toc.innerHTML = "";
  DATA.book.parts.forEach((p, pi) => {
    const li = el("li", "", `<div class="ch-head"><div class="ch-no">${esc(p.no)}</div><div class="ch-title">${esc(p.title)}</div></div><div class="ch-desc">${esc(p.sub || "")}</div>`);
    li.style.setProperty("--i", pi);
    for (const g of p.groups) {
      const sids = [...new Set(g.ids.map((id) => spotOfStory(id)?.sid).filter(Boolean))];
      const sid = sids[0], sc = sid && DATA.scenes[sid], fl = sid && floorOf(sid);
      const here = sids.includes(current?.id);
      const dn = groupDone(g);
      const b = el("button", "place" + (here ? " here" : "") + (dn === g.ids.length ? " done" : ""), `${ICON("i-pin")}<span class="g"><span class="g-t">${esc(g.title)}</span><span class="g-loc">${sids.length ? esc(sids.slice(0, 3).map(placeName).join(" · ") + (sids.length > 3 ? ` 외 ${sids.length - 3}곳` : "")) : "미배치"}</span></span><span class="g-n">${dn ? `${dn}/` : ""}${g.ids.length}편</span>`);
      b.onclick = () => { closeDrawer(); openGroup(g.key); };
      li.append(b);
    }
    toc.append(li);
  });
}
const openDrawer = () => { $("drawer").classList.add("open"); $("scrim").classList.add("show"); $("drawer").setAttribute("aria-hidden", "false"); };
const closeDrawer = () => { $("drawer").classList.remove("open"); $("scrim").classList.remove("show"); $("drawer").setAttribute("aria-hidden", "true"); };
$("btn-toc").onclick = openDrawer;
$("btn-toc-close").onclick = closeDrawer;
$("scrim").onclick = closeDrawer;
$("btn-back").onclick = goBack;

/* ------------------------------------------------------------------ */
/* 이야기 읽기                                                           */
/* ------------------------------------------------------------------ */
function renderBody(body) {
  return body.trim().split(/\n\s*\n/).map((p) => {
    p = p.trim();
    if (p.startsWith("## ")) return `<h3>${esc(p.slice(3))}</h3>`;
    if (p.startsWith("> ")) return `<blockquote>${esc(p.slice(2))}</blockquote>`;
    return `<p>${esc(p).replace(/\n/g, "<br/>")}</p>`;
  }).join("");
}

let openId = null;
let pageNo = 1;
/* 이미 펼쳐진 책이면: 지금 펼침면을 복제해서 한 장 넘기는 연출 */
function flipPage(fill) {
  const r = $("reader"), book = $("book");
  if (!r.classList.contains("open") || innerWidth <= 720 || matchMedia("(prefers-reduced-motion: reduce)").matches) { fill(); return; }
  const oldRight = $("page-right").cloneNode(true);
  oldRight.removeAttribute("id"); oldRight.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
  oldRight.querySelector(".page-inner").scrollTop = $("page-right").querySelector(".page-inner").scrollTop;
  fill();
  const newLeft = $("page-left").cloneNode(true);
  newLeft.removeAttribute("id"); newLeft.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
  const leaf = el("div", "leaf"); leaf.append(oldRight, newLeft);
  book.querySelectorAll(".leaf").forEach((x) => x.remove());
  book.append(leaf);
  setTimeout(() => leaf.remove(), 900);
}
function fillPageNos() {
  $("r-pno-l").textContent = `— ${pageNo * 2} —`;
  $("r-pno-r").textContent = `— ${pageNo * 2 + 1} —`;
}
function showReader() {
  const r = $("reader");
  fillPageNos();
  r.querySelectorAll(".page-inner").forEach((x) => (x.scrollTop = 0));
  if (!r.classList.contains("open")) {
    r.classList.add("open");
    r.setAttribute("aria-hidden", "false");
  }
}
function markRead(id) {
  if (!read.has(String(id))) setTimeout(() => updateRing(true), 300);
  read.add(String(id));
  localStorage.setItem(READ_KEY, JSON.stringify([...read]));
}

/* 묶음 펼치기: 이 장소에 놓인 목차 묶음의 글 목록 */
function openGroup(key) {
  const g = GROUPS[key];
  if (!g) return;
  pageNo++;
  flipPage(() => fillGroup(key, g));
  showReader();
  if (!EDIT) history.replaceState(null, "", `${location.pathname}${location.search}#${current.id}/${key}`);
}
function fillGroup(key, g) {
  openId = key;
  $("r-mark").textContent = g.part.no;
  $("r-kicker").textContent = `${g.part.no} ${g.part.title}`;
  $("r-title").textContent = g.title;
  $("r-author").textContent = `${g.ids.length}편의 이야기`;
  const body = $("r-body");
  body.innerHTML = "";
  const ol = el("ol", "story-list");
  g.ids.forEach((id, i) => {
    const li = el("li");
    const has = DATA.bodies?.[id];
    li.style.setProperty("--i", i);
    const au = storyAuthor(id);
    const a = el(has ? "button" : "a", "story-item" + (read.has(String(id)) ? " read" : ""), `<span class="ava" style="--c:${colorOf(au)}">${esc(initial(au))}</span><span class="t"><b>${esc(storyTitle(id))}</b>${au ? `<small>${esc(au)}</small>` : ""}</span><span class="go">${read.has(String(id)) ? "✓ 읽음" : has ? "읽기" : "읽기 ↗"}</span>`);
    if (has) a.onclick = () => openStory(id, key);
    else { a.href = storyLink(id); a.target = "_blank"; a.rel = "noopener"; a.onclick = () => { markRead(id); setTimeout(() => openGroup(key), 300); }; }
    li.append(a);
    const sp = spotOfStory(id);
    if (sp) {
      const pin = el("button", "story-place", `📍 ${esc(placeName(sp.sid))} · ${esc(sp.h.where || "")}`);
      pin.onclick = () => goToStory(id);
      li.append(pin);
    }
    ol.append(li);
  });
  body.append(ol);
  if (EDIT) body.append(el("div", "pending", "편집 안내: 제목은 data.js 의 titles 에, 본문은 bodies 에 글 번호로 넣으면 여기서 바로 읽을 수 있어요."));
  $("r-link").hidden = false;
  $("r-link").href = DATA.book.ebook;
  $("r-link").textContent = "전자책 전체 보기 ↗";
  $("r-link").onclick = null;
  const keys = Object.keys(GROUPS), nextKey = keys[keys.indexOf(key) + 1];
  $("r-next").hidden = !nextKey;
  if (nextKey) {
    $("r-next").textContent = `다음 묶음: ${GROUPS[nextKey].title} →`;
    $("r-next").onclick = () => openGroup(nextKey);
  }
}

/* 그 글이 놓인 자리로 가서, 말풍선을 반짝이기 */
async function goToStory(id) {
  const sp = spotOfStory(id);
  if (!sp) return;
  closeStory(); closeDrawer();
  if (current?.id !== sp.sid) await go(sp.sid);
  setTimeout(() => {
    const n = document.querySelector(`.hs[data-hid="${sp.h.id}"]`);
    if (n) { n.classList.add("ping"); setTimeout(() => n.classList.remove("ping"), 3200); }
  }, 700);
}

/* 본문이 data.js 에 있는 글은 이 안에서 바로 읽기 */
function openStory(id, key, single = false) {
  pageNo++;
  flipPage(() => fillStory(id, key, single));
  showReader();
}
function fillStory(id, key, single) {
  openId = key || String(id);
  const g = GROUPS[key];
  $("r-mark").textContent = g ? g.part.no : "";
  const sp = spotOfStory(id);
  $("r-kicker").textContent = [g ? `${g.part.no} ${g.part.title} · ${g.title}` : "", sp ? `📍 ${placeName(sp.sid)} · ${sp.h.where || ""}` : ""].filter(Boolean).join("  ");
  $("r-title").textContent = storyTitle(id);
  $("r-author").textContent = storyAuthor(id) ? `글 · ${storyAuthor(id)}` : "";
  const body = DATA.bodies?.[id];
  $("r-body").innerHTML = body ? renderBody(body) : `<div class="pending">이 글은 예은북 전자책에서 읽을 수 있어요.</div>`;
  $("r-link").hidden = false;
  $("r-link").href = storyLink(id);
  $("r-link").textContent = body ? "전자책에서 보기 ↗" : "전자책에서 읽기 ↗";
  $("r-link").onclick = () => { markRead(id); };
  $("r-next").hidden = !g;
  $("r-next").textContent = single ? `「${g?.title}」 묶음의 다른 글 보기` : "← 목록으로";
  $("r-next").onclick = () => openGroup(key);
  if (body) markRead(id);
}

function closeStory() {
  if (!openId) return;
  openId = null;
  $("reader").classList.remove("open");
  $("reader").setAttribute("aria-hidden", "true");
  if (!EDIT) history.replaceState(null, "", `${location.pathname}${location.search}#${current.id}`);
  current?.api.renderHotspots();
  renderTOC();
}
$("reader-close").onclick = closeStory;
$("reader").addEventListener("click", (e) => { if (e.target.id === "reader") closeStory(); });
addEventListener("keydown", (e) => {
  if (e.target.closest?.("input, textarea, select")) return;
  if (e.key === "Escape") { if (openId) closeStory(); else closeDrawer(); }
  if (e.key === "Backspace" && !openId) goBack();
});

/* ------------------------------------------------------------------ */
/* 편집 모드  (주소 뒤에 ?edit)                                           */
/* ------------------------------------------------------------------ */
function saveEdits() { try { localStorage.setItem(EDIT_KEY, JSON.stringify(DATA)); } catch {} }

function showCoord(p) {
  let c = document.querySelector(".coord");
  if (!c) { c = el("div", "coord"); document.body.append(c); }
  c.textContent = p ? (p.p ? `3D p: [${p.p.join(", ")}]` : `x: ${p.x.toFixed(1)}  y: ${p.y.toFixed(1)}`) : "—";
}

function select(h, rerender = true) {
  selected = h;
  document.querySelectorAll(".hs").forEach((n) => n.classList.toggle("sel", n.dataset.hid === h?.id));
  if (rerender) renderEditor(); else renderEditor();
}

function addHotspot(kind, p) {
  const sc = DATA.scenes[current.id];
  const h = p.p ? { id: "h-" + Date.now().toString(36), kind, p: p.p } : { id: "h-" + Date.now().toString(36), kind, x: +p.x.toFixed(1), y: +p.y.toFixed(1) };
  if (kind === "group") {
    h.group = Object.keys(GROUPS).find((k) => !sceneOfGroup(k)) || Object.keys(GROUPS)[0];
  } else if (kind === "story") {
    h.story = ALL_IDS.find((id) => !spotOfStory(id)) || ALL_IDS[0];
  } else {
    h.to = Object.keys(DATA.scenes).find((k) => k !== current.id);
    h.label = DATA.scenes[h.to].title;
  }
  sc.hotspots.push(h);
  placing = null;
  document.body.classList.remove("placing");
  saveEdits();
  current.api.renderHotspots();
  select(h);
}

function field(label, value, onChange, type = "text") {
  const wrap = el("div");
  wrap.append(el("label", "", esc(label)));
  const i = el(type === "textarea" ? "textarea" : "input");
  if (type !== "textarea") i.type = type;
  i.value = value ?? "";
  i.oninput = () => onChange(type === "number" ? +i.value : i.value);
  wrap.append(i);
  return wrap;
}
function choice(label, value, options, onChange) {
  const wrap = el("div");
  wrap.append(el("label", "", esc(label)));
  const s = el("select");
  for (const [v, t] of options) { const o = el("option"); o.value = v; o.textContent = t; if (v === value) o.selected = true; s.append(o); }
  s.onchange = () => onChange(s.value);
  wrap.append(s);
  return wrap;
}
function button(text, onClick, cls = "btn") { const b = el("button", cls, esc(text)); b.type = "button"; b.onclick = onClick; return b; }

function renderEditor() {
  if (!EDIT || !current) return;
  const ed = $("editor");
  ed.hidden = false;
  ed.innerHTML = "";
  const sc = DATA.scenes[current.id];
  const refresh = () => { saveEdits(); current.api.renderHotspots(); select(selected, false); renderTOC(); };

  ed.append(el("h3", "", "✏️ 편집 모드"));
  ed.append(el("div", "muted", "핫스팟을 끌어서 옮기세요. 사진 파일을 화면에 끌어다 놓으면 이 장소의 사진으로 미리 볼 수 있어요. 바꾼 내용은 이 브라우저에 저장되고, 마지막에 <b>data.js 내보내기</b>로 파일을 받아 교체하면 됩니다."));
  ed.append(el("hr"));

  ed.append(el("h3", "", `장소: ${esc(current.id)}`));
  ed.append(field("제목", sc.title, (v) => { sc.title = v; saveEdits(); $("where-title").textContent = v; renderTOC(); }));
  ed.append(field("내레이션", sc.caption, (v) => { sc.caption = v; saveEdits(); }));
  ed.append(choice("층", sc.floor, [["out", "건물 밖"], ...DATA.floors.map((f) => [f.id, `${f.name} · ${f.desc}`])], (v) => { sc.floor = v; saveEdits(); updateUI(); }));
  ed.append(field("사진 경로 (예: photos/exterior.jpg)", sc.image || "", (v) => { sc.image = v || null; saveEdits(); }));
  ed.append(choice("사진 종류", sc.type || "flat", [["flat", "일반 사진 / 가로 파노라마"], ["pano", "360° 사진 (2:1)"]], (v) => { sc.type = v; saveEdits(); reloadCurrent(); }));
  const r0 = el("div", "row");
  r0.append(button("사진 다시 불러오기", () => reloadCurrent(), "btn ghost"));
  r0.append(button("현재 시점을 시작 시점으로", () => { const p = current.api.fromScreen(innerWidth / 2, innerHeight / 2); if (p) { sc.start = { x: +p.x.toFixed(1), y: +p.y.toFixed(1) }; saveEdits(); } }, "btn ghost"));
  ed.append(r0);

  ed.append(el("hr"));
  ed.append(el("h3", "", "핫스팟"));
  const r1 = el("div", "row");
  r1.append(button("+ 목차 묶음", () => { placing = "group"; document.body.classList.add("placing"); }, "btn"));
  r1.append(button("+ 글 한 편", () => { placing = "story"; document.body.classList.add("placing"); }, "btn"));
  r1.append(button("+ 문(이동)", () => { placing = "door"; document.body.classList.add("placing"); }, "btn"));
  ed.append(r1);
  if (placing) ed.append(el("div", "muted", "👉 화면에서 놓을 위치를 클릭하세요"));
  const list = el("div", "list");
  for (const h of sc.hotspots) {
    const t = h.kind === "story" ? `📄 ${storyTitle(h.story)}` : h.kind === "group" ? `📖 ${GROUPS[h.group]?.part.no ?? ""} ${GROUPS[h.group]?.title || h.group}` : `🚪 → ${h.label || h.to}`;
    const b = button(`${t}  (${h.x}, ${h.y})`, () => select(h), selected === h ? "sel" : "");
    list.append(b);
  }
  ed.append(list);

  if (selected && sc.hotspots.includes(selected)) {
    const h = selected;
    ed.append(el("hr"));
    if (h.kind === "story") {
      ed.append(choice("글", String(h.story), ALL_IDS.map((id) => [String(id), `${storyTitle(id)} · ${storyAuthor(id)}`]), (v) => { h.story = +v; refresh(); renderEditor(); }));
      ed.append(field("놓인 자리 (말풍선 위 📍)", h.where || "", (v) => { h.where = v; refresh(); }));
    } else if (h.kind === "group") {
      ed.append(choice("목차 묶음", h.group, Object.entries(GROUPS).map(([k, g]) => [k, `${g.part.no} · ${g.title}${sceneOfGroup(k) && sceneOfGroup(k) !== current.id ? " (다른 장소에 있음)" : ""}`]), (v) => { h.group = v; refresh(); renderEditor(); }));
    } else {
      ed.append(choice("이동할 장소", h.to, Object.entries(DATA.scenes).map(([k, s]) => [k, `${k} · ${s.title}`]), (v) => { h.to = v; refresh(); }));
      ed.append(field("문 이름", h.label, (v) => { h.label = v; refresh(); }));
    }
    ed.append(field("x (%)", h.x, (v) => { h.x = v; refresh(); }, "number"));
    ed.append(field("y (%)", h.y, (v) => { h.y = v; refresh(); }, "number"));
    const r2 = el("div", "row");
    r2.append(button(h.kind === "door" ? "이동해 보기" : "열어 보기", () => (h.kind === "group" ? openGroup(h.group) : h.kind === "story" ? openStory(h.story, groupOfStory(h.story), true) : go(h.to, { origin: h })), "btn ghost"));
    r2.append(button("삭제", () => { if (confirm("이 핫스팟을 지울까요?")) { sc.hotspots.splice(sc.hotspots.indexOf(h), 1); selected = null; refresh(); renderEditor(); } }, "btn ghost"));
    ed.append(r2);
  }

  const unplaced = ALL_IDS.filter((id) => !spotOfStory(id));
  if (unplaced.length) { ed.append(el("hr")); ed.append(el("div", "muted", `아직 어느 자리에도 없는 글: ${unplaced.map((id) => esc(storyTitle(id))).join(", ")}`)); }
  ed.append(el("hr"));
  const r3 = el("div", "row");
  r3.append(button("data.js 내보내기", exportData, "btn"));
  r3.append(button("편집 초기화", () => { if (confirm("이 브라우저에 저장된 편집 내용을 지우고 data.js 원본으로 돌아갈까요?")) { localStorage.removeItem(EDIT_KEY); location.reload(); } }, "btn ghost"));
  ed.append(r3);
}

function exportData() {
  const text = `/* 예은북 메타버스 — 내용 파일 (편집 모드에서 내보냄 ${new Date().toLocaleString("ko-KR")})
   이 파일을 public/yeeun/data.js 에 덮어쓰세요. 사진은 public/yeeun/photos/ 에 넣습니다. */\n\nwindow.YEEUN = ${JSON.stringify(DATA, null, 2)};\n`;
  const a = el("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
  a.download = "data.js";
  a.click();
  navigator.clipboard?.writeText(text).catch(() => {});
}

if (EDIT) {
  document.body.classList.add("editing");
  let dz = null;
  addEventListener("dragover", (e) => { e.preventDefault(); if (!dz) { dz = el("div", "dropzone", "이 장소의 사진으로 놓기"); document.body.append(dz); } });
  addEventListener("dragleave", (e) => { if (!e.relatedTarget && dz) { dz.remove(); dz = null; } });
  addEventListener("drop", async (e) => {
    e.preventDefault(); dz?.remove(); dz = null;
    const f = [...e.dataTransfer.files].find((f) => f.type.startsWith("image/"));
    if (!f || !current) return;
    const url = URL.createObjectURL(f);
    const img = new Image(); img.src = url; await img.decode().catch(() => {});
    const sc = DATA.scenes[current.id];
    previews[current.id] = url;
    sc.image = "photos/" + f.name;
    const ratio = img.naturalWidth / img.naturalHeight;
    sc.type = ratio > 1.95 && ratio < 2.05 && img.naturalWidth >= 2000 ? "pano" : "flat";
    saveEdits();
    reloadCurrent();
  });
}

/* ------------------------------------------------------------------ */
/* 시작                                                                 */
/* ------------------------------------------------------------------ */
$("intro-title").textContent = DATA.book.title;
const [hashScene, hashStory] = decodeURIComponent(location.hash.slice(1)).split("/");
const first = DATA.scenes[hashScene] ? hashScene : DATA.start;
/* 3D 표지판은 캔버스에 글씨를 그리므로, 글꼴이 내려받아진 뒤에 첫 장면을 만듭니다 (최대 2.5초 대기) */
const fontsReady = Promise.race([
  Promise.all(["400 20px NanumSquareRound", "700 20px NanumSquareRound", "800 20px NanumSquareRound", "700 20px \"Gowun Batang\""].map((f) => document.fonts?.load(f, "예은교회")).filter(Boolean)),
  new Promise((r) => setTimeout(r, 2500)),
]).catch(() => {});
fontsReady.then(() => go(first, { instant: true, push: false })).then(() => {
  if (hashScene && DATA.scenes[hashScene] || EDIT) {
    $("intro").classList.add("hide");
    if (hashStory && GROUPS[hashStory]) openGroup(hashStory);
  }
});
$("intro-go").onclick = () => {
  const it = $("intro");
  it.classList.add("opening");
  setTimeout(() => it.classList.add("hide"), 1100);
  setTimeout(() => current && narrate(DATA.scenes[current.id].caption, DATA.scenes[current.id].title), 1500);
};
addEventListener("hashchange", () => {
  const [sc, grp] = decodeURIComponent(location.hash.slice(1)).split("/");
  if (DATA.scenes[sc] && sc !== current?.id) go(sc, { instant: true }).then(() => { if (grp && GROUPS[grp]) openGroup(grp); });
});
