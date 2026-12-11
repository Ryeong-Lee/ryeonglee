/* 임시 일러스트 — 실제 사진이 들어오면 data.js 의 image 로 대체됩니다.
   모든 그림은 1600 × 900 좌표계입니다. (핫스팟 % 좌표와 같은 기준) */

const W = 1600, H = 900;
export const DOOR_LOG = [];

const DEFS = `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bcd6ea"/><stop offset="1" stop-color="#f4e9d8"/></linearGradient>
  <linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#36486b"/><stop offset=".6" stop-color="#c98a6b"/><stop offset="1" stop-color="#f3c58f"/></linearGradient>
  <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a87a52"/><stop offset="1" stop-color="#83593a"/></linearGradient>
  <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9f3f6" stop-opacity=".9"/><stop offset="1" stop-color="#a9c4cc" stop-opacity=".8"/></linearGradient>
  <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6d8" stop-opacity=".95"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
  <radialGradient id="vign" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2b1d12" stop-opacity=".35"/></radialGradient>
  <pattern id="tile" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#e9eef0"/><path d="M40 0H0V40" fill="none" stroke="#cfd8dc" stroke-width="2"/></pattern>
  <pattern id="brick" width="60" height="30" patternUnits="userSpaceOnUse"><rect width="60" height="30" fill="#b9775a"/><path d="M0 0H60M0 15H60M30 0V15M0 15V30M60 15V30" stroke="#a5644a" stroke-width="2"/></pattern>
  <pattern id="planks" width="120" height="24" patternUnits="userSpaceOnUse"><rect width="120" height="24" fill="#c49a6c"/><path d="M0 23H120M70 0V24" stroke="#b08558" stroke-width="2"/></pattern>
`;

const wrap = (inner, bg = "#f3ece0") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>${DEFS}</defs><rect width="${W}" height="${H}" fill="${bg}"/>${inner}<rect width="${W}" height="${H}" fill="url(#vign)"/></svg>`;

/* 한 점 투시 방 — 뒷벽 사각형 (x1,y1)-(x2,y2) */
function room({ x1 = 520, y1 = 230, x2 = 1080, y2 = 600, wall = "#efe4d2", side = "#e2d3bb", floor = "url(#planks)", ceil = "#f7f1e6" } = {}) {
  return `
    <polygon points="0,0 ${W},0 ${x2},${y1} ${x1},${y1}" fill="${ceil}"/>
    <polygon points="0,0 ${x1},${y1} ${x1},${y2} 0,${H}" fill="${side}"/>
    <polygon points="${W},0 ${x2},${y1} ${x2},${y2} ${W},${H}" fill="${side}" opacity=".92"/>
    <polygon points="0,${H} ${W},${H} ${x2},${y2} ${x1},${y2}" fill="${floor}"/>
    <rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" fill="${wall}"/>
    <path d="M0 0L${x1} ${y1}M${W} 0L${x2} ${y1}M0 ${H}L${x1} ${y2}M${W} ${H}L${x2} ${y2}" stroke="#000" stroke-opacity=".08" stroke-width="3"/>`;
}

/* 옆벽 위의 문 (투시) — side: 'L' | 'R', xa~xb 구간, 높이 비율 */
function sideDoor(side, xa, xb, r, fill = "url(#wood)", label = "", room = { x1: 520, y1: 230, x2: 1080, y2: 600 }) {
  const edge = (x) => {
    if (side === "L") { const t = x / room.x1; return [room.y1 * t, H - (H - room.y2) * t]; }
    const t = (W - x) / (W - room.x2); return [room.y1 * t, H - (H - room.y2) * t];
  };
  const [ta, ba] = edge(xa), [tb, bb] = edge(xb);
  const da = ba - (ba - ta) * r, db = bb - (bb - tb) * r;
  const mx = (xa + xb) / 2, my = (da + db) / 2;
  DOOR_LOG.push({ label, x: +(mx / 16).toFixed(1), y: +(((da + db + ba + bb) / 4) / 9).toFixed(1) });
  return `<polygon points="${xa},${da} ${xb},${db} ${xb},${bb} ${xa},${ba}" fill="${fill}" stroke="#5d3f28" stroke-width="6"/>
    <circle cx="${side === "L" ? xb - 18 : xa + 18}" cy="${(bb + db) / 2 + 30}" r="7" fill="#e8c873"/>
    ${label ? `<rect x="${mx - Math.max(70, label.length * 12 + 14)}" y="${my - 62}" width="${Math.max(140, label.length * 24 + 28)}" height="40" rx="8" fill="#fffaf0" stroke="#5d3f28" stroke-width="3"/><text x="${mx}" y="${my - 34}" text-anchor="middle" font-size="24" font-weight="700" fill="#5d3f28" font-family="NanumSquareRound, Pretendard, sans-serif">${label}</text>` : ""}`;
}

function sign(x, y, text, w = 180, size = 26, fill = "#fffaf0", color = "#5d3f28") {
  return `<rect x="${x - w / 2}" y="${y - 26}" width="${w}" height="46" rx="10" fill="${fill}" stroke="${color}" stroke-width="3"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${color}" font-family="NanumSquareRound, Pretendard, sans-serif">${text}</text>`;
}

function cross(x, y, s = 1, c = "#7a5233") {
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-9" y="-70" width="18" height="140" rx="3" fill="${c}"/><rect x="-46" y="-36" width="92" height="18" rx="3" fill="${c}"/></g>`;
}

function person(x, y, s = 1, c = "#4b3a2e") {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle cx="0" cy="-150" r="24"/><path d="M-34 -118Q0 -132 34 -118L40 -20H-40Z"/><rect x="-30" y="-24" width="22" height="24"/><rect x="8" y="-24" width="22" height="24"/></g>`;
}


/* 복도: 양옆 문 + 뒷벽(화장실/계단) */
function corridor({ left = [], right = [], back = "wc", stairs = "", wall = "#efe6d6", atrium = false }) {
  const R = { x1: 640, y1: 270, x2: 960, y2: 560 };
  const L = [[70, 210], [300, 420]], Rr = [[1390, 1530], [1180, 1300]];
  return wrap(`
    ${room({ ...R, wall, side: "#e4d8c3", floor: "#bfb3a0" })}
    ${left.map((t, i) => sideDoor("L", L[i][0], L[i][1], 0.62, "url(#wood)", t, R)).join("")}
    ${right.map((t, i) => sideDoor("R", Rr[i][0], Rr[i][1], 0.62, "url(#wood)", t, R)).join("")}
    ${back === "wc" ? `<rect x="680" y="370" width="110" height="190" fill="#a9c0c7" stroke="#5c7680" stroke-width="5"/><rect x="810" y="370" width="110" height="190" fill="#e6b8b3" stroke="#8c5a55" stroke-width="5"/>
      <text x="735" y="460" text-anchor="middle" font-size="40" fill="#3e5872" font-family="NanumSquareRound, Pretendard, sans-serif">♂</text><text x="865" y="460" text-anchor="middle" font-size="40" fill="#8c3a35" font-family="NanumSquareRound, Pretendard, sans-serif">♀</text>` : ""}
    ${sign(800, 330, "화장실", 140, 22)}
    ${stairs ? sign(800, 620, stairs, 220, 22, "#2f241b", "#fffaf0") : ""}
    <path d="M760 560L560 900M840 560L1040 900" stroke="#a89a85" stroke-width="3" opacity=".5"/>
    ${atrium ? `<polygon points="250,760 700,700 700,900 250,900" fill="url(#glass)" opacity=".75"/><path d="M250 760L700 700" stroke="#8a7a68" stroke-width="10"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${250 + i * 112} ${760 - i * 15}V900" stroke="#8a7a68" stroke-width="4"/>`).join("")}` : ""}
  `);
}

const ART = {
  /* ---------- 프롤로그: 지도 ---------- */
  map() {
    const blocks = [];
    const rnd = (i) => (Math.sin(i * 91.7) * 10000) % 1;
    for (let gx = 0; gx < 9; gx++) for (let gy = 0; gy < 6; gy++) {
      const x = 260 + gx * 160, y = 40 + gy * 150;
      const r = Math.abs(rnd(gx * 7 + gy));
      const c = r < 0.15 ? "#cfe3c3" : r < 0.6 ? "#e7e1d3" : "#ddd6c6";
      blocks.push(`<rect x="${x + 14}" y="${y + 14}" width="132" height="122" rx="10" fill="${c}"/>`);
      if (r > 0.3 && r < 0.6) blocks.push(`<rect x="${x + 30}" y="${y + 30}" width="40" height="80" rx="4" fill="#d4ccb9"/><rect x="${x + 86}" y="${y + 30}" width="40" height="80" rx="4" fill="#d4ccb9"/>`);
    }
    return wrap(`
      <rect width="${W}" height="${H}" fill="#f1eee6"/>
      <path d="M0 0H240V900H0Z" fill="#cfe3c3"/>
      <path d="M90 -20C150 200 60 380 130 560S110 820 170 920" stroke="#a9cbe3" stroke-width="70" fill="none" stroke-linecap="round"/>
      ${blocks.join("")}
      <g stroke="#fff" stroke-width="22" fill="none">${[...Array(10)].map((_, i) => `<path d="M${260 + i * 160} 0V${H}"/>`).join("")}${[...Array(7)].map((_, i) => `<path d="M240 ${40 + i * 150}H${W}"/>`).join("")}</g>
      <path d="M240 340H${W}" stroke="#f7d88b" stroke-width="34"/>
      <path d="M900 0V${H}" stroke="#f7d88b" stroke-width="34"/>
      <text x="130" y="470" font-size="30" fill="#6c8aa0" font-family="NanumSquareRound, Pretendard, sans-serif" transform="rotate(-80 130 470)">하천</text>
      <text x="420" y="320" font-size="34" font-weight="800" fill="#8b8577" font-family="NanumSquareRound, Pretendard, sans-serif" letter-spacing="6">노원구 상계동</text>
      <g transform="translate(980 414)">
        <circle r="80" fill="url(#glow)"/>
        <ellipse cx="0" cy="8" rx="22" ry="8" fill="#000" opacity=".2"/>
        <path d="M0 0C-12 -22 -40 -40 -40 -74A40 40 0 1 1 40 -74C40 -40 12 -22 0 0Z" fill="#e2574c"/>
        <circle cy="-74" r="16" fill="#fff"/>
        ${cross(0, -74, 0.16, "#e2574c")}
      </g>
    `);
  },

  /* ---------- 1부: 교회 앞 ---------- */
  exterior() {
    const apts = [[40, 180, 220], [270, 120, 180], [1180, 140, 190], [1380, 200, 220]]
      .map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${520 - y}" fill="#d9dde3"/>${[...Array(Math.floor((520 - y) / 40))].map((_, i) => `<rect x="${x + 16}" y="${y + 16 + i * 40}" width="${w - 32}" height="14" fill="#c6ccd5"/>`).join("")}`).join("");
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#sky)"/>
      ${apts}
      <rect x="0" y="640" width="${W}" height="260" fill="#9a9a96"/>
      <rect x="0" y="600" width="${W}" height="60" fill="#d8d2c6"/>
      <path d="M0 780H${W}" stroke="#f0f0ec" stroke-width="8" stroke-dasharray="60 50"/>
      <!-- 교회 건물 -->
      <rect x="470" y="150" width="660" height="460" fill="url(#brick)"/>
      <rect x="470" y="140" width="660" height="22" fill="#8f5a43"/>
      ${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (r === 2 && (c === 1 || c === 2)) ? "" : `<rect x="${520 + c * 150}" y="${200 + r * 125}" width="100" height="80" fill="url(#glass)" stroke="#f3ece0" stroke-width="8"/>`).join("")).join("")}
      ${cross(800, 70, 0.9, "#f5f1e6")}
      <rect x="790" y="110" width="20" height="40" fill="#8f5a43"/>
      <!-- 간판 -->
      <rect x="610" y="440" width="380" height="64" rx="6" fill="#fffaf0" stroke="#6b4630" stroke-width="5"/>
      <text x="800" y="484" text-anchor="middle" font-size="38" font-weight="800" fill="#6b4630" font-family="NanumSquareRound, Pretendard, sans-serif" letter-spacing="8">예은교회</text>
      <!-- 출입문 -->
      <rect x="700" y="515" width="200" height="95" fill="#6b4630"/>
      <rect x="712" y="525" width="84" height="85" fill="url(#glass)"/><rect x="804" y="525" width="84" height="85" fill="url(#glass)"/>
      <rect x="786" y="555" width="6" height="28" rx="3" fill="#e8c873"/><rect x="808" y="555" width="6" height="28" rx="3" fill="#e8c873"/>
      <rect x="680" y="605" width="240" height="14" fill="#bfb7a8"/>
      <!-- 나무, 가로등 -->
      <rect x="292" y="470" width="18" height="150" fill="#6d5038"/>
      <circle cx="300" cy="430" r="90" fill="#8fb27a"/><circle cx="250" cy="470" r="60" fill="#7fa36b"/><circle cx="355" cy="465" r="62" fill="#9bbd86"/>
      <rect x="1290" y="330" width="12" height="290" fill="#55595e"/><path d="M1296 336Q1296 300 1250 300" stroke="#55595e" stroke-width="10" fill="none"/><ellipse cx="1245" cy="306" rx="26" ry="10" fill="#fff4c7"/>
      ${person(1040, 640, 0.75, "#5a4a3d")}
    `);
  },

  /* ---------- 로비층: 로비 (위로 뚫린 층고) ---------- */
  lobby() {
    const R = { x1: 560, y1: 300, x2: 1040, y2: 620 };
    return wrap(`
      ${room({ ...R, wall: "#f3e7d3", ceil: "#dfe8ee" })}
      <!-- 뚫린 천장: 2층 난간이 보임 -->
      <polygon points="180,0 1420,0 1040,${R.y1} 560,${R.y1}" fill="#cfdde6"/>
      ${[0].map((i) => { const t = 0.55, xl = 180 + (560 - 180) * t, xr = 1420 - (1420 - 1040) * t, y = 300 * t; return `<path d="M${xl} ${y}H${xr}" stroke="#8a7a68" stroke-width="${8 - i * 2}"/><path d="M${xl} ${y + 30 - i * 6}H${xr}" stroke="#b8aa96" stroke-width="3" stroke-dasharray="6 18"/>`; }).join("")}
      <ellipse cx="800" cy="40" rx="260" ry="70" fill="#fff" opacity=".7"/>
      <!-- 대예배실 문 -->
      <rect x="650" y="370" width="300" height="250" fill="#5d3f28"/>
      <rect x="664" y="384" width="132" height="236" fill="url(#wood)"/><rect x="804" y="384" width="132" height="236" fill="url(#wood)"/>
      <circle cx="785" cy="500" r="8" fill="#e8c873"/><circle cx="815" cy="500" r="8" fill="#e8c873"/>
      ${sign(800, 345, "대예배실", 180)}
      <!-- 헌금봉투대 -->
      <polygon points="150,420 360,445 360,700 150,740" fill="#c49a6c" stroke="#8a6342" stroke-width="5"/>
      ${[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => `<rect x="${170 + c * 62}" y="${465 + r * 58 + c * 6}" width="48" height="40" fill="#fffaf0" stroke="#bfae8e" stroke-width="2"/>`).join("")).join("")}
      ${sign(255, 400, "헌금봉투", 150, 22)}
      <!-- 계단 -->
      ${[...Array(7)].map((_, i) => `<polygon points="${1180 + i * 30},${640 - i * 50} ${1600},${600 - i * 60} ${1600},${640 - i * 60} ${1180 + i * 30},${680 - i * 50}" fill="${i % 2 ? "#d9cbb3" : "#e6dac6"}"/>`).join("")}
      ${sign(1420, 230, "↑ 1층  ↓ B1", 200, 22)}
      <text x="800" y="150" text-anchor="middle" font-size="26" font-weight="700" fill="#6b5a4a" font-family="NanumSquareRound, Pretendard, sans-serif">2층</text>
      <!-- 벤치 -->
      <rect x="430" y="690" width="420" height="40" rx="8" fill="url(#wood)"/><rect x="430" y="640" width="420" height="22" rx="8" fill="#8a6342"/>
      <rect x="450" y="730" width="18" height="80" fill="#6d4c32"/><rect x="812" y="730" width="18" height="80" fill="#6d4c32"/>
    `);
  },

  /* ---------- 공통 복도 ---------- */
  hallB1() { return corridor({ title: "B1", left: ["소예배실", "성가대실"], right: ["다목적실 A", "다목적실 B"], back: "wc", stairs: "↑ 로비" }); },
  hall2() { return corridor({ title: "2층", left: ["원로목사님 목양실", "담임목사님 목양실"], right: ["문서실", "회의실"], back: "wc", stairs: "↑ 3층  ↓ 1층", wall: "#f1ebe0", atrium: true }); },

  /* ---------- B1: 소예배실 ---------- */
  chapelB1() {
    const chairs = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const t = r / 3, w = 50 + 40 * t, y = 640 + r * 70, x = 800 + (c - 2.5) * (w + 30 + 30 * t);
      chairs.push(`<rect x="${x - w / 2}" y="${y - w}" width="${w}" height="${w * 0.6}" rx="6" fill="#4f6d8c"/><rect x="${x - w / 2}" y="${y - w * 0.45}" width="${w}" height="${w * 0.2}" fill="#3e5872"/>`);
    }
    return wrap(`
      ${room({ x1: 500, y1: 230, x2: 1100, y2: 580, wall: "#f5efe3", side: "#e8dfcf", floor: "#c7b9a3" })}
      ${cross(800, 340, 0.7, "#8a6342")}
      <rect x="740" y="460" width="120" height="110" fill="url(#wood)"/>
      <!-- 아이들 그림, 달란트판 -->
      ${[0, 1, 2, 3].map((i) => `<rect x="${90 + i * 90}" y="${230 + i * 22}" width="70" height="80" fill="${["#ffe6a8", "#cfe3c3", "#f6cfc8", "#cde0f0"][i]}" stroke="#fff" stroke-width="5" transform="skewY(8)"/>`).join("")}
      <polygon points="1200,260 1460,220 1460,440 1200,460" fill="#fffdf6" stroke="#7a5233" stroke-width="5"/>
      <text x="1330" y="300" text-anchor="middle" font-size="26" font-weight="800" fill="#b5533c" font-family="NanumSquareRound, Pretendard, sans-serif">달란트 ★</text>
      ${[0, 1, 2].map((i) => `<text x="1240" y="${350 + i * 34}" font-size="22" fill="#e8b84a" font-family="NanumSquareRound, Pretendard, sans-serif">${"★".repeat(5 - i)}</text>`).join("")}
      ${chairs.join("")}
    `);
  },

  /* ---------- B1: 성가대실 ---------- */
  choir() {
    return wrap(`
      ${room({ x1: 520, y1: 230, x2: 1080, y2: 590, wall: "#efe4d2", floor: "#b89a78" })}
      <!-- 가운 걸이 -->
      <rect x="560" y="290" width="480" height="8" fill="#6d4c32"/>
      ${[...Array(9)].map((_, i) => `<path d="M${590 + i * 52} 298l-20 200h44z" fill="${i % 2 ? "#7a2f2b" : "#8e3a35"}"/>`).join("")}
      <!-- 피아노 -->
      <rect x="120" y="470" width="300" height="190" fill="#2f2b29"/><rect x="120" y="470" width="300" height="20" fill="#f5f2ea"/>
      ${[...Array(14)].map((_, i) => `<rect x="${126 + i * 21}" y="470" width="10" height="12" fill="#2f2b29"/>`).join("")}
      <!-- 보면대 -->
      ${[0, 1, 2, 3].map((i) => `<path d="M${600 + i * 140} 600v180" stroke="#55595e" stroke-width="8"/><polygon points="${560 + i * 140},560 ${640 + i * 140},560 ${650 + i * 140},610 ${550 + i * 140},610" fill="#3a3f46"/><rect x="${570 + i * 140}" y="555" width="60" height="44" fill="#fffaf0"/>`).join("")}
      <!-- 악보장 -->
      <polygon points="1200,250 1480,210 1480,700 1200,660" fill="#c49a6c" stroke="#8a6342" stroke-width="5"/>
      ${[0, 1, 2, 3].map((r) => `<path d="M1200 ${330 + r * 90}L1480 ${300 + r * 95}" stroke="#8a6342" stroke-width="5"/>${[...Array(8)].map((_, c) => `<rect x="${1215 + c * 32}" y="${280 + r * 90 - c * 3}" width="22" height="46" fill="${["#e9d8b8", "#d8c49e", "#f2e6cc"][c % 3]}"/>`).join("")}`).join("")}
      ${[...Array(5)].map((_, i) => `<text x="${400 + i * 180}" y="${180 + (i % 2) * 30}" font-size="44" fill="#b5533c" opacity=".35" font-family="serif">♪</text>`).join("")}
    `);
  },

  /* ---------- B1: 다목적실 A·B ---------- */
  multi() {
    return wrap(`
      ${room({ x1: 440, y1: 230, x2: 1160, y2: 590, wall: "#f2ede4", side: "#e4ddd0", floor: "#b7c2b0" })}
      <!-- 현수막 -->
      <rect x="520" y="260" width="560" height="70" fill="#fffdf6" stroke="#b5533c" stroke-width="4"/>
      <text x="800" y="306" text-anchor="middle" font-size="32" font-weight="800" fill="#b5533c" font-family="NanumSquareRound, Pretendard, sans-serif">여름 수련회 · 당진 수양관</text>
      <!-- 사진 벽 -->
      ${[...Array(8)].map((_, i) => `<rect x="${520 + (i % 4) * 140}" y="${360 + Math.floor(i / 4) * 100}" width="110" height="80" fill="${["#cfe3c3", "#f6dcc0", "#cde0f0", "#f2d1cb"][i % 4]}" stroke="#fff" stroke-width="6"/>`).join("")}
      <!-- 접이식 테이블, 감자 상자, 공 -->
      ${[0, 1, 2].map((i) => `<rect x="${110 + i * 26}" y="${330 + i * 30}" width="30" height="380" rx="6" fill="#8a7a68"/>`).join("")}
      <rect x="1220" y="620" width="160" height="110" fill="#b08558"/><text x="1300" y="690" text-anchor="middle" font-size="26" font-weight="800" fill="#fffaf0" font-family="NanumSquareRound, Pretendard, sans-serif">감자</text>
      ${[0, 1, 2].map((i) => `<ellipse cx="${1240 + i * 50}" cy="615" rx="26" ry="18" fill="#c9a26b"/>`).join("")}
      <circle cx="1460" cy="760" r="52" fill="#e7854f"/><path d="M1410 760h100M1460 708v104" stroke="#b5533c" stroke-width="4"/>
      <!-- 운동화 -->
      <path d="M380 800q40-40 90-10l40 10v30h-130z" fill="#4f86a8"/><path d="M520 820q40-40 90-10l40 10v30h-130z" fill="#4f86a8"/>
    `);
  },

  /* ---------- 1층: 자판기 / 주차장 출구 ---------- */
  floor1() {
    return wrap(`
      ${room({ x1: 520, y1: 240, x2: 1080, y2: 600, wall: "#ece4d6" })}
      <!-- 주차장으로 나가는 유리문 -->
      <rect x="640" y="300" width="320" height="300" fill="#6b4630"/>
      <rect x="652" y="312" width="146" height="288" fill="url(#sky)"/><rect x="806" y="312" width="146" height="288" fill="url(#sky)"/>
      <rect x="652" y="520" width="300" height="80" fill="#9a9a96"/>
      <rect x="690" y="500" width="90" height="40" rx="12" fill="#5c7680"/><rect x="840" y="505" width="90" height="36" rx="12" fill="#b5533c"/>
      <ellipse cx="800" cy="440" rx="240" ry="190" fill="url(#glow)" opacity=".7"/>
      ${sign(800, 272, "주차장 →", 170)}
      <rect x="975" y="400" width="90" height="200" fill="#a9c0c7" stroke="#5c7680" stroke-width="5"/>
      <text x="1020" y="480" text-anchor="middle" font-size="40" fill="#3e5872" font-family="NanumSquareRound, Pretendard, sans-serif">♂</text>
      <!-- 자판기 두 대 -->
      ${[0, 1].map((i) => `<g transform="translate(${110 + i * 190} ${300 + i * 30})"><rect width="170" height="${430 - i * 40}" rx="10" fill="${i ? "#3e6e8c" : "#b5533c"}"/><rect x="16" y="20" width="138" height="${200 - i * 20}" fill="#e9f3f6"/>${[...Array(8)].map((_, k) => `<rect x="${26 + (k % 4) * 32}" y="${32 + Math.floor(k / 4) * 70}" width="22" height="50" rx="6" fill="${["#f2c14e", "#e2574c", "#7fb069", "#5b8fd1"][k % 4]}"/>`).join("")}<rect x="40" y="${300 - i * 30}" width="90" height="40" fill="#2f2b29"/></g>`).join("")}
      <!-- 계단 -->
      ${[...Array(7)].map((_, i) => `<polygon points="${1180 + i * 30},${640 - i * 50} ${1600},${600 - i * 60} ${1600},${640 - i * 60} ${1180 + i * 30},${680 - i * 50}" fill="${i % 2 ? "#d9cbb3" : "#e6dac6"}"/>`).join("")}
      ${sign(1420, 230, "↑ 2층  ↓ 로비", 220, 22)}
      <rect x="430" y="700" width="70" height="90" rx="8" fill="#7d8f74"/>
    `);
  },

  /* ---------- 1층 밖: 주차장 ---------- */
  parking() {
    const car = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-120" y="-60" width="240" height="70" rx="22" fill="${c}"/><path d="M-80 -60l30 -50h100l30 50z" fill="${c}"/><path d="M-66 -62l24 -38h84l24 38z" fill="#cfe2ea"/><circle cx="-70" cy="12" r="26" fill="#2f2b29"/><circle cx="70" cy="12" r="26" fill="#2f2b29"/></g>`;
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#sky)"/>
      <rect x="0" y="120" width="560" height="480" fill="url(#brick)"/><rect x="0" y="110" width="560" height="16" fill="#8f5a43"/>
      ${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${50 + c * 170}" y="${160 + r * 120}" width="110" height="70" fill="url(#glass)" stroke="#f3ece0" stroke-width="6"/>`).join("")).join("")}
      <rect x="380" y="470" width="140" height="130" fill="#6b4630"/><rect x="392" y="482" width="116" height="118" fill="url(#glass)"/>
      <rect x="1100" y="260" width="500" height="340" fill="#d9dde3"/>${[...Array(7)].map((_, i) => `<rect x="1120" y="${280 + i * 44}" width="460" height="14" fill="#c6ccd5"/>`).join("")}
      <polygon points="0,600 ${W},600 ${W},${H} 0,${H}" fill="#8f918d"/>
      ${[0, 1, 2, 3, 4].map((i) => `<path d="M${200 + i * 300} 600L${60 + i * 360} ${H}" stroke="#f0f0ec" stroke-width="8"/>`).join("")}
      ${car(520, 700, 1, "#e9e6df")}${car(860, 690, 0.95, "#3e5872")}${car(1240, 710, 1.05, "#9c3f39")}
      ${sign(450, 440, "예은교회", 160, 24)}
      ${person(760, 780, 0.7, "#5a4a3d")}${person(820, 790, 0.6, "#7a6a5d")}
    `);
  },

  /* ---------- 2층: 목양실 ---------- */
  office() {
    return wrap(`
      ${room({ x1: 520, y1: 230, x2: 1080, y2: 590, wall: "#efe6d6", floor: "#9c8466" })}
      <rect x="640" y="270" width="320" height="200" fill="url(#sky)" stroke="#6d4c32" stroke-width="10"/><path d="M800 270v200" stroke="#6d4c32" stroke-width="8"/>
      <!-- 책장 -->
      <polygon points="60,180 400,250 400,720 60,800" fill="#8a6342"/>
      ${[0, 1, 2, 3].map((r) => `<path d="M60 ${300 + r * 120}L400 ${340 + r * 92}" stroke="#5d3f28" stroke-width="6"/>${[...Array(10)].map((_, c) => `<rect x="${78 + c * 31}" y="${235 + r * 120 + c * 6 - (r ? 0 : 0)}" width="22" height="${58 - (c % 3) * 8}" fill="${["#7a2f2b", "#3e5872", "#c9a26b", "#4f6d4f"][c % 4]}"/>`).join("")}`).join("")}
      <!-- 책상 -->
      <polygon points="560,600 1040,600 1120,700 480,700" fill="url(#wood)" stroke="#5d3f28" stroke-width="4"/>
      <rect x="500" y="700" width="600" height="120" fill="#7a5233"/>
      <path d="M700 590Q750 570 800 586Q850 570 900 590L900 600Q850 582 800 598Q750 582 700 600Z" fill="#fffaf0"/>
      <!-- 소파 -->
      <path d="M1180 640h360v140h-360z" fill="#7d8f74"/><path d="M1170 580h380v80h-380z" fill="#8fa385"/>
      <rect x="1290" y="560" width="50" height="40" rx="8" fill="#fffaf0"/>
    `);
  },

  /* ---------- 2층: 문서실 ---------- */
  archive() {
    const shelf = (x, h) => `<rect x="${x}" y="${600 - h}" width="150" height="${h}" fill="#b0a38f"/>${[...Array(Math.floor(h / 70))].map((_, r) => `<rect x="${x}" y="${600 - h + r * 70 + 62}" width="150" height="8" fill="#8a7a68"/>${[...Array(6)].map((_, c) => `<rect x="${x + 8 + c * 23}" y="${600 - h + r * 70 + 10}" width="18" height="52" fill="${["#3e5872", "#9c3f39", "#e8d6a8", "#4f6d4f", "#c98a6b", "#55595e"][(c + r) % 6]}"/>`).join("")}`).join("")}`;
    return wrap(`
      ${room({ x1: 470, y1: 210, x2: 1130, y2: 600, wall: "#ece6db", side: "#ddd5c6", floor: "#b5ab9a" })}
      ${shelf(490, 380)}${shelf(660, 380)}${shelf(830, 380)}${shelf(1000 - 20 + 10, 380)}
      <!-- 서류함 -->
      <rect x="120" y="440" width="220" height="360" fill="#8d9599"/>${[0, 1, 2, 3].map((i) => `<rect x="134" y="${456 + i * 86}" width="192" height="72" fill="#a9b0b5"/><rect x="210" y="${486 + i * 86}" width="40" height="10" fill="#55595e"/>`).join("")}
      <!-- 앨범 -->
      <polygon points="600,700 1000,700 1080,820 520,820" fill="url(#wood)"/>
      <rect x="660" y="660" width="260" height="70" fill="#7a2f2b" transform="skewX(-12)"/><rect x="700" y="672" width="180" height="46" fill="#e8d6a8" transform="skewX(-12)"/>
      <text x="770" y="704" text-anchor="middle" font-size="18" font-weight="700" fill="#7a2f2b" font-family="NanumSquareRound, Pretendard, sans-serif" transform="skewX(-12)">예은 30년</text>
    `);
  },

  /* ---------- 2층: 회의실 ---------- */
  meeting() {
    return wrap(`
      ${room({ x1: 480, y1: 220, x2: 1120, y2: 580, wall: "#eef0ee", side: "#e0e4e1", floor: "#a9a59a" })}
      <rect x="600" y="270" width="400" height="220" fill="#fff" stroke="#9aa5ab" stroke-width="8"/>
      <path d="M640 320h220M640 360h300M640 400h180" stroke="#5b8fd1" stroke-width="6" stroke-linecap="round"/>
      <path d="M880 430l40 -40 30 20" stroke="#e2574c" stroke-width="6" fill="none"/>
      <polygon points="640,600 960,600 1180,880 420,880" fill="url(#wood)" stroke="#5d3f28" stroke-width="5"/>
      ${[0, 1, 2].map((i) => `<rect x="${420 - i * 80}" y="${620 + i * 80}" width="70" height="110" rx="10" fill="#3a3f46"/><rect x="${1110 + i * 80}" y="${620 + i * 80}" width="70" height="110" rx="10" fill="#3a3f46"/>`).join("")}
      ${[0, 1, 2].map((i) => `<rect x="${700 + i * 70}" y="${660 + i * 50}" width="60" height="40" fill="#fffaf0" transform="rotate(${i * 8 - 8} ${730 + i * 70} ${680 + i * 50})"/>`).join("")}
    `);
  },

  /* ---------- 4층: 옥상 ---------- */
  rooftop() {
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#dawn)"/>
      <circle cx="1180" cy="430" r="70" fill="#ffe3a3" opacity=".9"/>
      <path d="M0 470L200 360 360 420 560 300 760 420 900 380 1100 460 1300 360 1600 450V560H0Z" fill="#5d6b7a" opacity=".7"/>
      ${[...Array(12)].map((_, i) => `<rect x="${i * 140}" y="${470 - (i % 3) * 40}" width="100" height="${140 + (i % 3) * 40}" fill="#7d8593"/>`).join("")}
      <rect x="0" y="600" width="${W}" height="300" fill="#b7aa98"/>
      <path d="M0 600H${W}" stroke="#6d6258" stroke-width="10"/>
      ${[...Array(33)].map((_, i) => `<path d="M${i * 50} 540V600" stroke="#6d6258" stroke-width="6"/>`).join("")}<path d="M0 540H${W}" stroke="#6d6258" stroke-width="8"/>
      <rect x="620" y="700" width="360" height="90" rx="10" fill="#9c8f7d"/><rect x="640" y="660" width="320" height="50" rx="8" fill="#c9b28d"/>
      ${person(300, 720, 0.6, "#4b3a2e")}${person(360, 726, 0.55, "#5a4a3d")}${person(1380, 730, 0.6, "#4b3a2e")}
    `);
  },

  /* ---------- 3층: 식당 ---------- */
  dining() {
    return wrap(`
      ${room({ wall: "#f4ecdf", floor: "#d9cfbf" })}
      <!-- 주방 카운터 -->
      <rect x="520" y="430" width="560" height="170" fill="#dfe5e8"/><rect x="520" y="420" width="560" height="18" fill="#9aa5ab"/>
      <rect x="560" y="370" width="70" height="56" rx="16" fill="#f5f5f2" stroke="#b5b5b0" stroke-width="3"/>
      <rect x="680" y="340" width="110" height="84" rx="8" fill="#a9b0b5"/><rect x="670" y="334" width="130" height="14" rx="6" fill="#8d9599"/>
      ${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${880 + i * 32}" cy="${394}" rx="12" ry="30" fill="#fffaf0" stroke="#c9b89c" stroke-width="2"/>`).join("")}
      <!-- 당번표 -->
      <rect x="1100" y="190" width="270" height="200" fill="#fffdf6" stroke="#7a5233" stroke-width="5" transform="skewY(-6)"/>
      <text x="1235" y="250" text-anchor="middle" font-size="26" font-weight="700" fill="#7a5233" font-family="NanumSquareRound, Pretendard, sans-serif" transform="skewY(-6)">오늘의 식탁</text>
      ${[0, 1, 2, 3].map((i) => `<rect x="1130" y="${275 + i * 26}" width="${150 + (i % 2) * 50}" height="10" fill="#e3d4bd" transform="skewY(-6)"/>`).join("")}
      <!-- 긴 식탁 -->
      <polygon points="560,640 1040,640 1260,880 340,880" fill="#b98e62" stroke="#8a6342" stroke-width="5"/>
      ${[0, 1, 2].map((i) => `<ellipse cx="${640 + i * 160}" cy="${700 + i * 0}" rx="34" ry="14" fill="#fffaf0"/><ellipse cx="${600 + i * 200}" cy="${790}" rx="42" ry="16" fill="#fffaf0"/>`).join("")}
      ${[0, 1, 2].map((i) => `<rect x="${380 - i * 60}" y="${660 + i * 70}" width="60" height="90" rx="6" fill="#7a5233"/><rect x="${1160 + i * 60}" y="${660 + i * 70}" width="60" height="90" rx="6" fill="#7a5233"/>`).join("")}
    `);
  },

  /* ---------- 2부: 화장실 ---------- */
  restroomM() { return ART.restroom("#5c7680", "남자 화장실"); },
  restroomW() { return ART.restroom("#8c5a55", "여자 화장실"); },
  restroom(c = "#5c7680", label = "깨끗하게 사용해 주세요") {
    return wrap(`
      ${room({ wall: "url(#tile)", side: "#dde5e8", floor: "#c9d2d6", ceil: "#f4f6f6" })}
      <!-- 세면대와 거울 -->
      <rect x="590" y="250" width="420" height="150" rx="8" fill="#e9f3f6" stroke="#9fb2b8" stroke-width="6"/>
      <path d="M620 270L700 380M760 270L820 350" stroke="#fff" stroke-width="10" opacity=".7"/>
      <rect x="570" y="430" width="460" height="40" rx="6" fill="#f8fafa" stroke="#aab8bd" stroke-width="3"/>
      <ellipse cx="700" cy="440" rx="60" ry="12" fill="#d8e2e5"/><ellipse cx="900" cy="440" rx="60" ry="12" fill="#d8e2e5"/>
      <rect x="696" y="410" width="8" height="24" fill="#9aa5ab"/><rect x="896" y="410" width="8" height="24" fill="#9aa5ab"/>
      ${sign(800, 520, label, 330, 22, "#ffffff", c)}
      <!-- 칸막이 -->
      ${sideDoor("R", 1140, 1290, 0.75, "#a9c0c7", "")}
      ${sideDoor("R", 1340, 1500, 0.75, "#a9c0c7", "")}
      <!-- 대걸레와 양동이 -->
      <path d="M300 300L360 760" stroke="#b08558" stroke-width="12"/>
      <path d="M320 750q40 60 100 40q-30 -40 -60 -50z" fill="#e8e3d6"/>
      <path d="M250 640h150l-20 140h-110z" fill="#4f86a8"/><ellipse cx="325" cy="640" rx="75" ry="16" fill="#3e6e8c"/>
      <rect x="440" y="700" width="40" height="80" rx="8" fill="#ffd36b"/><rect x="450" y="680" width="20" height="24" fill="#e7b84a"/>
      <rect x="490" y="720" width="36" height="60" rx="8" fill="#8bd0c2"/>
    `);
  },

  /* ---------- 3부: 예배당 ---------- */
  sanctuary() {
    const x1 = 470, y1 = 180, x2 = 1130, y2 = 520;
    const pews = [];
    for (let i = 0; i < 7; i++) {
      const t = i / 6, y = 560 + t * t * 300 + t * 20;
      const spread = 0.12 + t * 0.88;
      const lw = 320 * spread + 60, gap = 40 + 80 * t, h = 22 + 34 * t;
      const lx = 800 - gap - lw, rx = 800 + gap;
      pews.push(`<rect x="${lx}" y="${y - h}" width="${lw}" height="${h}" rx="4" fill="url(#wood)" stroke="#5d3f28" stroke-width="3"/><rect x="${lx}" y="${y - h - 6 - 14 * t}" width="${lw}" height="${10 + 12 * t}" rx="3" fill="#6d4c32"/>`);
      pews.push(`<rect x="${rx}" y="${y - h}" width="${lw}" height="${h}" rx="4" fill="url(#wood)" stroke="#5d3f28" stroke-width="3"/><rect x="${rx}" y="${y - h - 6 - 14 * t}" width="${lw}" height="${10 + 12 * t}" rx="3" fill="#6d4c32"/>`);
    }
    return wrap(`
      ${room({ x1, y1, x2, y2, wall: "#efe2cb", side: "#e6d5b8", floor: "#b9906a", ceil: "#f6efe2" })}
      <polygon points="760,${y2} 840,${y2} 900,${H} 700,${H}" fill="#9c3f39" opacity=".85"/>
      <!-- 창문 빛 -->
      ${[0, 1, 2].map((i) => `<polygon points="${60 + i * 140},${120 + i * 40} ${140 + i * 130},${150 + i * 32} ${140 + i * 130},${430 - i * 8} ${60 + i * 140},${470 - i * 14}" fill="#fff8e0" opacity=".85"/>`).join("")}
      ${[0, 1, 2].map((i) => `<polygon points="${1540 - i * 140},${120 + i * 40} ${1460 - i * 130},${150 + i * 32} ${1460 - i * 130},${430 - i * 8} ${1540 - i * 140},${470 - i * 14}" fill="#fff8e0" opacity=".85"/>`).join("")}
      <!-- 강단 -->
      <polygon points="${x1},${y2 - 40} ${x2},${y2 - 40} ${x2 + 30},${y2} ${x1 - 30},${y2}" fill="#8a6342"/>
      ${cross(800, 300, 0.8, "#8a6342")}
      <rect x="760" y="400" width="80" height="80" fill="url(#wood)" stroke="#5d3f28" stroke-width="4"/>
      <!-- 피아노 -->
      <rect x="520" y="390" width="120" height="80" fill="#2f2b29"/><rect x="520" y="390" width="120" height="12" fill="#f5f2ea"/>
      ${pews.join("")}
    `);
  },

  /* ---------- 3부: 강단 앞 ---------- */
  pulpit() {
    return wrap(`
      <rect width="${W}" height="${H}" fill="#efe2cb"/>
      <rect x="0" y="600" width="${W}" height="300" fill="#8a6342"/>
      <rect x="0" y="590" width="${W}" height="20" fill="#6d4c32"/>
      <ellipse cx="800" cy="200" rx="260" ry="200" fill="url(#glow)"/>
      ${cross(800, 190, 1.6, "#8a6342")}
      <!-- 의자 -->
      <rect x="380" y="430" width="120" height="170" rx="10" fill="#7a2f2b"/><rect x="1100" y="430" width="120" height="170" rx="10" fill="#7a2f2b"/>
      <!-- 꽃 -->
      <rect x="1280" y="500" width="60" height="100" fill="#d6c8ad"/>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${1270 + i * 20}" cy="${480 - (i % 2) * 20}" r="22" fill="${["#f2c6c2", "#fff2d6", "#e9a4a0"][i % 3]}"/>`).join("")}
      <!-- 설교단 -->
      <polygon points="600,420 1000,420 960,860 640,860" fill="url(#wood)" stroke="#5d3f28" stroke-width="6"/>
      <polygon points="570,390 1030,390 1000,440 600,440" fill="#6d4c32"/>
      <!-- 펼친 성경 -->
      <path d="M660 400Q730 360 800 392Q870 360 940 400L940 418Q870 384 800 414Q730 384 660 418Z" fill="#fffaf0" stroke="#bfae8e" stroke-width="3"/>
      <path d="M800 392V414" stroke="#bfae8e" stroke-width="3"/>
    `);
  },

};

export function artSVG(key) {
  const fn = ART[key] || ART.lobby;
  return fn();
}

export function artDataURL(key) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(artSVG(key));
}

export const ART_SIZE = { w: W, h: H };
