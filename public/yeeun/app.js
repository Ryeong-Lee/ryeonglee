import { artSVG, ART_SIZE } from "./art.js";

/* ------------------------------------------------------------------ */
/* 상태                                                                 */
/* ------------------------------------------------------------------ */
const EDIT = new URLSearchParams(location.search).has("edit");
const EDIT_KEY = "yeeun-edits-v1";
const READ_KEY = "yeeun-read-v1";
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
let placing = null;   // 'story' | 'door'

const chapterOf = (sceneId) => DATA.chapters.find((c) => c.id === DATA.scenes[sceneId]?.chapter) || DATA.chapters[0];
const chapterIdx = (chId) => DATA.chapters.findIndex((c) => c.id === chId);
const scenesOf = (chId) => Object.keys(DATA.scenes).filter((k) => DATA.scenes[k].chapter === chId);
const sceneOfStory = (sid) => Object.keys(DATA.scenes).find((k) => DATA.scenes[k].hotspots.some((h) => h.kind === "story" && h.story === sid));

/* ------------------------------------------------------------------ */
/* 핫스팟 요소                                                           */
/* ------------------------------------------------------------------ */
const ARROW = `<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const BACK_ARROW = `<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>`;

function hotspotEl(h, i) {
  const n = el("div", `hs hs-${h.kind}`);
  n.dataset.hid = h.id;
  if (h.kind === "story") {
    const s = DATA.stories[h.story] || { title: "(없는 이야기: " + h.story + ")" };
    if (read.has(h.story)) n.classList.add("read");
    n.innerHTML = `<div class="dot"></div><div class="pin" style="--d:${(i * 0.7) % 4}s">
      <button class="card" type="button"><span class="bk">${read.has(h.story) ? "✓" : "글"}</span>
      <span>${esc(s.title)}${s.excerpt ? `<small>${esc(s.excerpt)}</small>` : ""}</span></button>
      <div class="stem"></div></div>`;
  } else {
    const backward = chapterIdx(DATA.scenes[h.to]?.chapter) < chapterIdx(DATA.scenes[current?.id ?? ""]?.chapter ?? "") || /돌아|처음/.test(h.label || "");
    n.innerHTML = `<button class="ring" type="button" aria-label="${esc(h.label)}">${backward ? BACK_ARROW : ARROW}</button><div class="label">${esc(h.label || DATA.scenes[h.to]?.title || h.to)}</div>`;
  }
  n.addEventListener("click", (e) => {
    e.stopPropagation();
    if (EDIT) { select(h); return; }
    if (h.kind === "story") openStory(h.story);
    else go(h.to, { origin: h });
  });
  return n;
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
    try { await img.decode(); iw = img.naturalWidth; ih = img.naturalHeight; stage.append(img); }
    catch { stage.innerHTML = artSVG(sc.art); console.warn("사진을 불러오지 못했어요:", src); }
  } else stage.innerHTML = artSVG(sc.art);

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
  const tex = await new THREE.TextureLoader().loadAsync(src);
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

async function buildLayer(id) {
  const sc = DATA.scenes[id];
  const layer = el("div", "scene");
  layer.dataset.scene = id;
  const src = previews[id] || sc.image;
  let api;
  if (src && sc.type === "pano") {
    try { api = await panoLayer(layer, sc, src); }
    catch (err) { console.warn("360° 사진을 불러오지 못했어요:", err); layer.innerHTML = ""; api = await flatLayer(layer, sc, null); }
  } else api = await flatLayer(layer, sc, src);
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
  if (old && origin && old.api.focus) await old.api.focus(origin.x, origin.y);
  const next = await buildLayer(to);
  current = next;
  vp.append(next.layer);
  next.api.layout();
  next.api.renderHotspots();
  if (!instant) next.layer.classList.add(back ? "enter-back" : "enter-fwd");

  if (old) {
    if (push && !back) trail.push(old.id);
    if (instant) { old.api.dispose(); old.layer.remove(); }
    else {
      if (origin) { const p = old.api.toScreen(origin.x, origin.y); old.layer.style.transformOrigin = `${p.x}px ${p.y}px`; }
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
    if (p) { dragHs.moved = true; dragHs.h.x = +p.x.toFixed(1); dragHs.h.y = +p.y.toFixed(1); current.api.place(dragHs.n, dragHs.h); }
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
  }
  pan = null;
};
vp.addEventListener("pointerup", endPointer);
vp.addEventListener("pointercancel", endPointer);
addEventListener("resize", () => current?.api.layout());

/* ------------------------------------------------------------------ */
/* 화면 정보 (상단, 깊이, 내레이션, 목차)                                  */
/* ------------------------------------------------------------------ */
let captionTimer = 0, hintCount = 0;
function updateUI() {
  const sc = DATA.scenes[current.id], ch = chapterOf(current.id);
  $("where-chapter").textContent = `${ch.no} · ${ch.title}`;
  $("where-title").textContent = sc.title;
  $("btn-back").disabled = !trail.length;
  document.title = `${sc.title} · ${DATA.book.title}`;

  const ci = chapterIdx(ch.id);
  const depth = $("depth");
  depth.innerHTML = "";
  DATA.chapters.forEach((c, i) => {
    const b = el("button", i === ci ? "on" : i < ci ? "past" : "", `<span class="pip"></span><span class="nm">${esc(c.no)} ${esc(c.title)}</span>`);
    b.title = `${c.no} ${c.title}`;
    b.onclick = () => { const first = scenesOf(c.id)[0]; if (first && first !== current.id) go(first, { back: i < ci }); };
    depth.append(b);
  });

  const cap = $("caption");
  cap.classList.remove("show");
  clearTimeout(captionTimer);
  if (sc.caption) {
    cap.textContent = sc.caption;
    setTimeout(() => cap.classList.add("show"), 450);
    captionTimer = setTimeout(() => cap.classList.remove("show"), 6500);
  }
  if (hintCount++ < 2 && !EDIT) { $("hint").classList.add("show"); setTimeout(hideHint, 5000); }
  renderTOC();
  if (EDIT) renderEditor();
}
const hideHint = () => $("hint").classList.remove("show");

function renderTOC() {
  const total = Object.keys(DATA.stories).length;
  const done = Object.keys(DATA.stories).filter((k) => read.has(k)).length;
  $("book-title").textContent = DATA.book.title;
  $("progress").textContent = `읽은 이야기 ${done} / ${total}`;
  const toc = $("toc");
  toc.innerHTML = "";
  for (const c of DATA.chapters) {
    const li = el("li", "", `<div class="ch-no">${esc(c.no)}</div><div class="ch-title">${esc(c.title)}</div><div class="ch-desc">${esc(c.desc || "")}</div>`);
    for (const sid of scenesOf(c.id)) {
      const sc = DATA.scenes[sid];
      const pb = el("button", "place" + (current?.id === sid ? " here" : ""), `📍 ${esc(sc.title)}`);
      pb.onclick = () => (current?.id === sid ? closeDrawer() : go(sid));
      li.append(pb);
      for (const h of sc.hotspots.filter((h) => h.kind === "story")) {
        const s = DATA.stories[h.story]; if (!s) continue;
        const b = el("button", "story", `<span class="ck">${read.has(h.story) ? "✓" : "·"}</span><span>${esc(s.title)}</span>`);
        b.onclick = async () => { if (current?.id !== sid) await go(sid); closeDrawer(); setTimeout(() => openStory(h.story), current?.id === sid ? 0 : 700); };
        li.append(b);
      }
    }
    toc.append(li);
  }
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
function renderBody(s) {
  const body = (s.body || "").trim();
  if (!body) {
    return (s.excerpt ? `<blockquote>${esc(s.excerpt)}</blockquote>` : "") +
      `<div class="pending">원고를 준비하고 있어요. 곧 이 자리에서 읽으실 수 있습니다.${EDIT ? "<br/><b>편집 안내:</b> data.js 의 stories 에서 body(본문) 또는 link(전자책 글 주소)를 채워 주세요." : ""}</div>`;
  }
  return body.split(/\n\s*\n/).map((p) => {
    p = p.trim();
    if (p.startsWith("## ")) return `<h3>${esc(p.slice(3))}</h3>`;
    if (p.startsWith("> ")) return `<blockquote>${esc(p.slice(2))}</blockquote>`;
    return `<p>${esc(p).replace(/\n/g, "<br/>")}</p>`;
  }).join("");
}

let openId = null;
function openStory(sid) {
  const s = DATA.stories[sid];
  if (!s) return;
  openId = sid;
  const scId = sceneOfStory(sid) || current.id;
  const ch = chapterOf(scId);
  $("r-kicker").textContent = ch.title === DATA.scenes[scId].title ? `${ch.no} ${ch.title}` : `${ch.no} ${ch.title} · ${DATA.scenes[scId].title}`;
  $("r-title").textContent = s.title;
  $("r-author").textContent = s.author ? `글 · ${s.author}` : "";
  $("r-body").innerHTML = renderBody(s);
  const link = s.link || DATA.book.ebook;
  $("r-link").hidden = !link;
  if (link) { $("r-link").href = link; $("r-link").textContent = s.link ? "전자책에서 읽기 ↗" : "예은북 전자책 보기 ↗"; }
  const list = DATA.scenes[scId].hotspots.filter((h) => h.kind === "story").map((h) => h.story);
  const nextId = list[list.indexOf(sid) + 1];
  $("r-next").hidden = !nextId;
  $("r-next").onclick = () => openStory(nextId);
  $("reader").classList.add("open");
  $("reader").setAttribute("aria-hidden", "false");
  $("reader").querySelector(".paper").scrollTop = 0;
  read.add(sid);
  localStorage.setItem(READ_KEY, JSON.stringify([...read]));
  if (!EDIT) history.replaceState(null, "", `${location.pathname}${location.search}#${current.id}/${sid}`);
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
  c.textContent = p ? `x: ${p.x.toFixed(1)}  y: ${p.y.toFixed(1)}` : "—";
}

function select(h, rerender = true) {
  selected = h;
  document.querySelectorAll(".hs").forEach((n) => n.classList.toggle("sel", n.dataset.hid === h?.id));
  if (rerender) renderEditor(); else renderEditor();
}

function addHotspot(kind, p) {
  const sc = DATA.scenes[current.id];
  const h = { id: "h-" + Date.now().toString(36), kind, x: +p.x.toFixed(1), y: +p.y.toFixed(1) };
  if (kind === "story") {
    const title = prompt("이야기 제목 (기존 이야기를 연결하려면 비워 두고 나중에 고르세요)", "");
    if (title) { const sid = "s" + Date.now().toString(36); DATA.stories[sid] = { title, author: "", excerpt: "", body: "", link: "" }; h.story = sid; }
    else h.story = Object.keys(DATA.stories)[0];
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
  ed.append(choice("목차(부)", sc.chapter, DATA.chapters.map((c) => [c.id, `${c.no} ${c.title}`]), (v) => { sc.chapter = v; saveEdits(); updateUI(); }));
  ed.append(field("사진 경로 (예: photos/exterior.jpg)", sc.image || "", (v) => { sc.image = v || null; saveEdits(); }));
  ed.append(choice("사진 종류", sc.type || "flat", [["flat", "일반 사진 / 가로 파노라마"], ["pano", "360° 사진 (2:1)"]], (v) => { sc.type = v; saveEdits(); reloadCurrent(); }));
  const r0 = el("div", "row");
  r0.append(button("사진 다시 불러오기", () => reloadCurrent(), "btn ghost"));
  r0.append(button("현재 시점을 시작 시점으로", () => { const p = current.api.fromScreen(innerWidth / 2, innerHeight / 2); if (p) { sc.start = { x: +p.x.toFixed(1), y: +p.y.toFixed(1) }; saveEdits(); } }, "btn ghost"));
  ed.append(r0);

  ed.append(el("hr"));
  ed.append(el("h3", "", "핫스팟"));
  const r1 = el("div", "row");
  r1.append(button("+ 이야기 핀", () => { placing = "story"; document.body.classList.add("placing"); }, "btn"));
  r1.append(button("+ 문(이동)", () => { placing = "door"; document.body.classList.add("placing"); }, "btn"));
  ed.append(r1);
  if (placing) ed.append(el("div", "muted", "👉 화면에서 놓을 위치를 클릭하세요"));
  const list = el("div", "list");
  for (const h of sc.hotspots) {
    const t = h.kind === "story" ? `📖 ${DATA.stories[h.story]?.title || h.story}` : `🚪 → ${h.label || h.to}`;
    const b = button(`${t}  (${h.x}, ${h.y})`, () => select(h), selected === h ? "sel" : "");
    list.append(b);
  }
  ed.append(list);

  if (selected && sc.hotspots.includes(selected)) {
    const h = selected;
    ed.append(el("hr"));
    if (h.kind === "story") {
      const st = DATA.stories[h.story];
      ed.append(choice("연결된 이야기", h.story, Object.entries(DATA.stories).map(([k, s]) => [k, `${k} · ${s.title}`]), (v) => { h.story = v; refresh(); renderEditor(); }));
      if (st) {
        ed.append(field("이야기 제목", st.title, (v) => { st.title = v; refresh(); }));
        ed.append(field("글쓴이", st.author, (v) => { st.author = v; saveEdits(); }));
        ed.append(field("한 줄 미리보기", st.excerpt, (v) => { st.excerpt = v; refresh(); }));
        ed.append(field("전자책 글 주소(link)", st.link, (v) => { st.link = v; saveEdits(); }));
      }
    } else {
      ed.append(choice("이동할 장소", h.to, Object.entries(DATA.scenes).map(([k, s]) => [k, `${k} · ${s.title}`]), (v) => { h.to = v; refresh(); }));
      ed.append(field("문 이름", h.label, (v) => { h.label = v; refresh(); }));
    }
    ed.append(field("x (%)", h.x, (v) => { h.x = v; refresh(); }, "number"));
    ed.append(field("y (%)", h.y, (v) => { h.y = v; refresh(); }, "number"));
    const r2 = el("div", "row");
    r2.append(button(h.kind === "story" ? "읽어 보기" : "이동해 보기", () => (h.kind === "story" ? openStory(h.story) : go(h.to, { origin: h })), "btn ghost"));
    r2.append(button("삭제", () => { if (confirm("이 핫스팟을 지울까요?")) { sc.hotspots.splice(sc.hotspots.indexOf(h), 1); selected = null; refresh(); renderEditor(); } }, "btn ghost"));
    ed.append(r2);
  }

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
go(first, { instant: true, push: false }).then(() => {
  if (hashScene && DATA.scenes[hashScene] || EDIT) {
    $("intro").classList.add("hide");
    if (hashStory && DATA.stories[hashStory]) openStory(hashStory);
  }
});
$("intro-go").onclick = () => $("intro").classList.add("hide");
