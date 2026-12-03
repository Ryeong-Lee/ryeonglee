/* 임시 일러스트 — 실제 사진이 들어오면 data.js 의 image 로 대체됩니다.
   모든 그림은 1600 × 900 좌표계입니다. (핫스팟 % 좌표와 같은 기준) */

const W = 1600, H = 900;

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
  return `<polygon points="${xa},${da} ${xb},${db} ${xb},${bb} ${xa},${ba}" fill="${fill}" stroke="#5d3f28" stroke-width="6"/>
    <circle cx="${side === "L" ? xb - 18 : xa + 18}" cy="${(bb + db) / 2 + 30}" r="7" fill="#e8c873"/>
    ${label ? `<rect x="${mx - 70}" y="${my - 62}" width="140" height="40" rx="8" fill="#fffaf0" stroke="#5d3f28" stroke-width="3"/><text x="${mx}" y="${my - 34}" text-anchor="middle" font-size="24" font-weight="700" fill="#5d3f28" font-family="Pretendard, sans-serif">${label}</text>` : ""}`;
}

function sign(x, y, text, w = 180, size = 26, fill = "#fffaf0", color = "#5d3f28") {
  return `<rect x="${x - w / 2}" y="${y - 26}" width="${w}" height="46" rx="10" fill="${fill}" stroke="${color}" stroke-width="3"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${color}" font-family="Pretendard, sans-serif">${text}</text>`;
}

function cross(x, y, s = 1, c = "#7a5233") {
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-9" y="-70" width="18" height="140" rx="3" fill="${c}"/><rect x="-46" y="-36" width="92" height="18" rx="3" fill="${c}"/></g>`;
}

function person(x, y, s = 1, c = "#4b3a2e") {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle cx="0" cy="-150" r="24"/><path d="M-34 -118Q0 -132 34 -118L40 -20H-40Z"/><rect x="-30" y="-24" width="22" height="24"/><rect x="8" y="-24" width="22" height="24"/></g>`;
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
      <text x="130" y="470" font-size="30" fill="#6c8aa0" font-family="Pretendard, sans-serif" transform="rotate(-80 130 470)">하천</text>
      <text x="420" y="320" font-size="34" font-weight="800" fill="#8b8577" font-family="Pretendard, sans-serif" letter-spacing="6">노원구 상계동</text>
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
      <text x="800" y="484" text-anchor="middle" font-size="38" font-weight="800" fill="#6b4630" font-family="Pretendard, sans-serif" letter-spacing="8">예은교회</text>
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

  /* ---------- 1부: 현관 ---------- */
  entrance() {
    return wrap(`
      ${room({ x1: 540, y1: 220, x2: 1060, y2: 620, wall: "#f0e6d4" })}
      <!-- 로비로 가는 유리문 -->
      <rect x="660" y="290" width="280" height="330" fill="#6b4630"/>
      <rect x="672" y="302" width="124" height="318" fill="url(#glass)"/><rect x="804" y="302" width="124" height="318" fill="url(#glass)"/>
      <ellipse cx="800" cy="420" rx="200" ry="160" fill="url(#glow)" opacity=".6"/>
      ${sign(800, 262, "환영합니다", 220)}
      <!-- 신발장 -->
      <polygon points="80,330 360,375 360,700 80,800" fill="#c49a6c" stroke="#8a6342" stroke-width="5"/>
      ${[0, 1, 2, 3].map((i) => `<path d="M80 ${410 + i * 95}L360 ${440 + i * 66}" stroke="#8a6342" stroke-width="5"/>`).join("")}
      ${[0, 1, 2].map((i) => `<ellipse cx="${150 + i * 70}" cy="${470 + i * -6}" rx="26" ry="12" fill="#3d3d40"/><ellipse cx="${170 + i * 70}" cy="${560 - i * 10}" rx="26" ry="12" fill="#7c5c48"/>`).join("")}
      <!-- 게시판 -->
      <polygon points="1200,300 1480,250 1480,520 1200,520" fill="#c8a57e" stroke="#7a5233" stroke-width="6"/>
      <rect x="1230" y="320" width="90" height="110" fill="#fffdf6" transform="skewY(-8)"/>
      <rect x="1340" y="300" width="110" height="80" fill="#f8e7b4" transform="skewY(-8)"/>
      <!-- 매트, 우산꽂이 -->
      <polygon points="620,700 980,700 1040,820 560,820" fill="#a7433b"/>
      <rect x="430" y="610" width="70" height="110" rx="10" fill="#6c7d8c"/><path d="M450 610L440 520M470 610L480 530" stroke="#3a3f46" stroke-width="8"/>
    `);
  },

  /* ---------- 2부: 로비 ---------- */
  lobby() {
    return wrap(`
      ${room({ wall: "#f3e7d3" })}
      <!-- 예배당 큰 문 -->
      <rect x="650" y="300" width="300" height="300" fill="#5d3f28"/>
      <rect x="664" y="314" width="132" height="286" fill="url(#wood)"/><rect x="804" y="314" width="132" height="286" fill="url(#wood)"/>
      <circle cx="785" cy="460" r="8" fill="#e8c873"/><circle cx="815" cy="460" r="8" fill="#e8c873"/>
      ${sign(800, 272, "예배당", 160)}
      ${sideDoor("L", 190, 330, 0.62, "url(#wood)", "식당")}
      ${sideDoor("R", 1270, 1410, 0.62, "#dfe7ea", "화장실")}
      <!-- 커피 테이블 -->
      <polygon points="470,640 900,640 960,720 410,720" fill="#8a6342"/>
      <rect x="430" y="720" width="20" height="120" fill="#6d4c32"/><rect x="920" y="720" width="20" height="120" fill="#6d4c32"/>
      <rect x="520" y="580" width="60" height="70" rx="8" fill="#3d3d40"/><rect x="530" y="560" width="40" height="22" fill="#55555a"/>
      ${[0, 1, 2, 3].map((i) => `<rect x="${620 + i * 46}" y="616" width="30" height="34" rx="4" fill="#fffaf0" stroke="#c9b89c" stroke-width="2"/>`).join("")}
      <rect x="820" y="612" width="90" height="34" fill="#fffdf6" stroke="#c9b89c" stroke-width="2"/>
      <!-- 소파 -->
      <path d="M1040 700h330v120h-330z" fill="#7d8f74"/><path d="M1030 640h350v80h-350z" fill="#8fa385"/>
      <!-- 주보함 -->
      <rect x="980" y="330" width="80" height="140" fill="#c49a6c"/><rect x="992" y="350" width="56" height="30" fill="#fffaf0"/><rect x="992" y="400" width="56" height="30" fill="#fffaf0"/>
    `);
  },

  /* ---------- 2부: 식당·주방 ---------- */
  kitchen() {
    return wrap(`
      ${room({ wall: "#f4ecdf", floor: "#d9cfbf" })}
      <!-- 주방 카운터 -->
      <rect x="520" y="430" width="560" height="170" fill="#dfe5e8"/><rect x="520" y="420" width="560" height="18" fill="#9aa5ab"/>
      <rect x="560" y="370" width="70" height="56" rx="16" fill="#f5f5f2" stroke="#b5b5b0" stroke-width="3"/>
      <rect x="680" y="340" width="110" height="84" rx="8" fill="#a9b0b5"/><rect x="670" y="334" width="130" height="14" rx="6" fill="#8d9599"/>
      ${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${880 + i * 32}" cy="${394}" rx="12" ry="30" fill="#fffaf0" stroke="#c9b89c" stroke-width="2"/>`).join("")}
      <!-- 당번표 -->
      <rect x="1100" y="190" width="270" height="200" fill="#fffdf6" stroke="#7a5233" stroke-width="5" transform="skewY(-6)"/>
      <text x="1235" y="250" text-anchor="middle" font-size="26" font-weight="700" fill="#7a5233" font-family="Pretendard, sans-serif" transform="skewY(-6)">설거지 당번</text>
      ${[0, 1, 2, 3].map((i) => `<rect x="1130" y="${275 + i * 26}" width="${150 + (i % 2) * 50}" height="10" fill="#e3d4bd" transform="skewY(-6)"/>`).join("")}
      <!-- 긴 식탁 -->
      <polygon points="560,640 1040,640 1260,880 340,880" fill="#b98e62" stroke="#8a6342" stroke-width="5"/>
      ${[0, 1, 2].map((i) => `<ellipse cx="${640 + i * 160}" cy="${700 + i * 0}" rx="34" ry="14" fill="#fffaf0"/><ellipse cx="${600 + i * 200}" cy="${790}" rx="42" ry="16" fill="#fffaf0"/>`).join("")}
      ${[0, 1, 2].map((i) => `<rect x="${380 - i * 60}" y="${660 + i * 70}" width="60" height="90" rx="6" fill="#7a5233"/><rect x="${1160 + i * 60}" y="${660 + i * 70}" width="60" height="90" rx="6" fill="#7a5233"/>`).join("")}
    `);
  },

  /* ---------- 2부: 화장실 ---------- */
  restroom() {
    return wrap(`
      ${room({ wall: "url(#tile)", side: "#dde5e8", floor: "#c9d2d6", ceil: "#f4f6f6" })}
      <!-- 세면대와 거울 -->
      <rect x="590" y="250" width="420" height="150" rx="8" fill="#e9f3f6" stroke="#9fb2b8" stroke-width="6"/>
      <path d="M620 270L700 380M760 270L820 350" stroke="#fff" stroke-width="10" opacity=".7"/>
      <rect x="570" y="430" width="460" height="40" rx="6" fill="#f8fafa" stroke="#aab8bd" stroke-width="3"/>
      <ellipse cx="700" cy="440" rx="60" ry="12" fill="#d8e2e5"/><ellipse cx="900" cy="440" rx="60" ry="12" fill="#d8e2e5"/>
      <rect x="696" y="410" width="8" height="24" fill="#9aa5ab"/><rect x="896" y="410" width="8" height="24" fill="#9aa5ab"/>
      ${sign(800, 520, "깨끗하게 사용해 주세요", 330, 22, "#ffffff", "#5c7680")}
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
      <!-- 기도실 문 -->
      ${sideDoor("R", 1330, 1420, 0.55, "url(#wood)", "기도실", { x1, y1, x2, y2 })}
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

  /* ---------- 4부: 기도실 ---------- */
  prayer() {
    return wrap(`
      ${room({ x1: 470, y1: 200, x2: 1130, y2: 600, wall: "#e8dcc6", side: "#d9c8aa", floor: "#a88b6a", ceil: "#efe6d6" })}
      <!-- 새벽 창 -->
      <rect x="980" y="250" width="280" height="200" fill="url(#dawn)" stroke="#6d4c32" stroke-width="10" transform="translate(-120 0)"/>
      <path d="M1000 250V450M860 350H1140" stroke="#6d4c32" stroke-width="8"/>
      <!-- 스탠드 -->
      <circle cx="560" cy="430" r="150" fill="url(#glow)"/>
      <path d="M520 400h80l-20 -60h-40z" fill="#f3d9a0"/><rect x="556" y="400" width="8" height="140" fill="#5d3f28"/><rect x="530" y="536" width="60" height="10" fill="#5d3f28"/>
      <!-- 방석 -->
      ${[0, 1, 2].map((i) => `<ellipse cx="${560 + i * 240}" cy="${740 + (i % 2) * 20}" rx="110" ry="34" fill="${["#9c3f39", "#7d8f74", "#c98a6b"][i]}"/>`).join("")}
      <!-- 기도 노트 -->
      <polygon points="520,640 640,630 660,690 530,700" fill="#fffaf0" stroke="#bfae8e" stroke-width="3"/>
      <!-- 밖으로 나가는 문 -->
      ${sideDoor("L", 150, 300, 0.6, "url(#wood)", "출구", { x1: 470, y1: 200, x2: 1130, y2: 600 })}
      <rect width="${W}" height="${H}" fill="#1d1a2a" opacity=".18"/>
    `);
  },

  /* ---------- 에필로그 ---------- */
  exit() {
    return wrap(`
      ${room({ x1: 480, y1: 170, x2: 1120, y2: 640, wall: "#6b4630", side: "#e0d1b8", ceil: "#f1e9dc" })}
      <!-- 열린 문 너머 밝은 바깥 -->
      <rect x="560" y="220" width="480" height="420" fill="url(#sky)"/>
      <rect x="560" y="520" width="480" height="120" fill="#d8d2c6"/>
      <ellipse cx="800" cy="420" rx="360" ry="300" fill="url(#glow)"/>
      ${person(700, 600, 0.55, "#8a7a6c")}${person(860, 610, 0.6, "#8a7a6c")}${person(940, 590, 0.45, "#9c8d80")}
      <!-- 열린 유리문 -->
      <polygon points="560,220 440,170 440,720 560,640" fill="url(#glass)" stroke="#6b4630" stroke-width="8"/>
      <polygon points="1040,220 1160,170 1160,720 1040,640" fill="url(#glass)" stroke="#6b4630" stroke-width="8"/>
      <polygon points="560,640 1040,640 1260,${H} 340,${H}" fill="#fff6d8" opacity=".45"/>
    `, "#f3ece0");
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
