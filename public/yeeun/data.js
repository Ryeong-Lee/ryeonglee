/* =====================================================================
   예은북 메타버스 — 내용 파일
   ---------------------------------------------------------------------
   ▸ book.parts : 전자책 「특이하지만, 특이할 것 없는 교회」의 실제 목차
                  (부 → 묶음 → 글 번호). 전자책 사이트의 목차 그대로입니다.
   ▸ titles     : 글 번호 → 제목. 비어 있으면 "이야기 #번호"로 보입니다.
                  (전자책 사이트가 로그인해야 제목을 보여줘서 아직 비어 있어요)
   ▸ floors     : 층 (왼쪽 엘리베이터 버튼). hub = 그 층에 도착하면 보이는 장소
   ▸ scenes     : 장소. 사진이 생기면 image 에 경로를 넣으세요.
                  - type "flat"  일반 사진 / 가로 파노라마
                  - type "pano"  360° 사진 (2:1)
   ▸ hotspots   : 화면 위에 띄우는 것. x, y 는 그림 기준 % 좌표(0~100)
                  - { kind: "group", group: "3-1", x, y }  ← 목차 묶음 하나
                  - { kind: "door",  to: "장소id", label, x, y }
                  위치는 주소 뒤에 ?edit 을 붙여 열면 끌어서 옮길 수 있어요.
   ===================================================================== */

window.YEEUN = {
  book: {
    title: "특이하지만, 특이할 것 없는 교회",
    subtitle: "예은북 메타버스 · 노원구 상계동 예은교회",
    ebook: "https://yn-event-bookcontest.er9910.workers.dev/ebook",
    storyUrl: "https://yn-event-bookcontest.er9910.workers.dev/stories/{id}",

    parts: [
      { no: "1부", title: "낯선 문 앞에서", sub: "처음 온 사람들의 눈에 비친 예은", groups: [
        { key: "1-1", title: "첫인상", ids: [99, 110, 148, 204, 155, 231] },
        { key: "1-2", title: "다시 문을 열게 한 것", ids: [235, 234, 202, 165] },
        { key: "1-3", title: "가족이 되어 가는 길", ids: [134, 106, 178, 102] },
        { key: "1-4", title: "왜 이 먼 길을 오는가", ids: [98, 118] },
      ] },
      { no: "2부", title: "함께 옮겨 온 길", sub: "상계동에서 중화동으로, 다시 상계동으로", groups: [
        { key: "2-1", title: "상계동 상가 성전", ids: [230, 169] },
        { key: "2-2", title: "중화동 시대", ids: [93, 194, 89, 105, 78, 191] },
        { key: "2-3", title: "불가능해 보였던 새 성전", ids: [154, 171, 123, 137, 79, 127, 111] },
      ] },
      { no: "3부", title: "청소하고, 밥 먹고, 축하하고, 배웅하는 교회", sub: "예은의 일상", groups: [
        { key: "3-1", title: "먼지 하나 남기지 않는 마음", ids: [199, 195, 69, 203] },
        { key: "3-2", title: "따뜻한 밥상", ids: [233, 177, 247] },
        { key: "3-3", title: "기쁜 날, 좋은 날", ids: [14, 66, 200] },
        { key: "3-4", title: "가는 길을 축복하며", ids: [86, 133, 84, 205, 103, 180] },
        { key: "3-5", title: "예배는 생명이다", ids: [162, 198, 161, 172] },
      ] },
      { no: "4부", title: "함께 부르고, 함께 달린 시간", sub: "찬양·수련회·수양관·달리기", groups: [
        { key: "4-1", title: "찬양으로 하나 되어", ids: [227, 246, 101, 126, 122] },
        { key: "4-2", title: "수련회, 말씀을 몸으로 살아 보는 시간", ids: [179, 114, 117, 175, 253] },
        { key: "4-3", title: "당진 수양관, 땀과 감자", ids: [87, 248, 249, 120, 168] },
        { key: "4-4", title: "같이 달리고, 같이 놀고", ids: [104, 167, 116] },
      ] },
      { no: "5부", title: "아이들이 자라는 집", sub: "아동부에서 중고등부까지", groups: [
        { key: "5-1", title: "아동부, 별점과 달란트", ids: [139, 192, 193, 152, 85, 131] },
        { key: "5-2", title: "중고등부, 청소 후에 나눔", ids: [129, 174, 143, 160, 136, 245, 187] },
      ] },
      { no: "6부", title: "서로의 이유가 되는 사람들", sub: "고마운 사람들", groups: [
        { key: "6-1", title: "찾아와 주는 사람들", ids: [229, 108, 220, 201] },
        { key: "6-2", title: "곁을 지키는 동역자", ids: [223, 163, 135, 97, 157] },
        { key: "6-3", title: "배려받은 사람의 이야기", ids: [173, 228] },
        { key: "6-4", title: "자리를 지키는 사람들", ids: [182, 176] },
      ] },
      { no: "7부", title: "한 사람을 향한 걸음", sub: "전도와 가족 구원", groups: [
        { key: "7-1", title: "전도, 예은이 가장 열심히 하는 일", ids: [142, 71, 186, 100, 150] },
        { key: "7-2", title: "가장 가까운 사람, 가족", ids: [124, 144, 151, 185, 88, 96] },
      ] },
      { no: "8부", title: "함께 부르짖을 때", sub: "기도와 응답", groups: [
        { key: "8-1", title: "기도하는 교회", ids: [90, 92, 128] },
        { key: "8-2", title: "생명 앞에서", ids: [81, 130, 226, 251] },
        { key: "8-3", title: "함께 견딘 시간", ids: [158, 119, 250] },
      ] },
      { no: "9부", title: "흩어져도, 돌아와도 예은", sub: "일터·학교·군대, 그리고 돌아오는 길", groups: [
        { key: "9-1", title: "삶의 자리에서 예배를 선택하다", ids: [68, 156, 113, 224, 181, 197, 80] },
        { key: "9-2", title: "떠났다가 돌아온 사람들", ids: [115, 232, 188, 206, 236] },
        { key: "9-3", title: "보내는 교회, 보냄 받은 사람", ids: [225, 219] },
      ] },
      { no: "에필로그", title: "다시, 함께", sub: "33주년을 맞으며", groups: [
        { key: "E-1", title: "다시, 함께", ids: [183, 184, 252, 145] },
      ] },
    ],
  },

  /* 글 번호 → 제목 (채워 주세요). 본문을 이 사이트 안에서 보여주려면 bodies 에 넣으면 됩니다. */
  titles: {
    137: "<재고 있으니 연락주세요>",
  },
  bodies: {},

  start: "map",

  /* 위에서 아래 순서 (엘리베이터 버튼) */
  floors: [
    { id: "4F", name: "4층", desc: "옥상", hub: "rooftop" },
    { id: "3F", name: "3층", desc: "식당", hub: "dining" },
    { id: "2F", name: "2층", desc: "목양실·문서실·회의실", hub: "hall2" },
    { id: "1F", name: "1층", desc: "자판기·주차장", hub: "floor1" },
    { id: "L", name: "로비", desc: "로비·대예배실", hub: "lobby" },
    { id: "B1", name: "B1", desc: "소예배실·성가대실·다목적실", hub: "hallB1" },
  ],

  scenes: {
    /* ---------- 건물 밖 ---------- */
    map: {
      floor: "out", title: "노원구 상계동", type: "flat", art: "map", image: null,
      caption: "지도를 확대하면, 골목 안쪽에 작은 교회 하나가 있습니다.",
      hotspots: [
        { id: "h-map-door", kind: "door", to: "exterior", label: "예은교회 로드뷰로 들어가기", x: 61.3, y: 58 },
      ],
    },
    exterior: {
      floor: "out", title: "교회 앞", type: "flat", art: "exterior", image: null,
      caption: "처음 온 사람은 이 문 앞에서 잠깐 멈춥니다.",
      hotspots: [
        { id: "h-ext-1", kind: "group", group: "1-1", x: 24, y: 30 },
        { id: "h-ext-2", kind: "group", group: "1-2", x: 73, y: 50 },
        { id: "h-ext-door", kind: "door", to: "lobby", label: "문을 열고 들어가기", x: 50, y: 74 },
      ],
    },

    /* ---------- 로비층 ---------- */
    lobby: {
      floor: "L", title: "로비", type: "flat", art: "lobby", image: null,
      caption: "고개를 들면 4층까지 한눈에 뚫려 있습니다.",
      hotspots: [
        { id: "h-lob-1", kind: "group", group: "1-3", x: 30, y: 74 },
        { id: "h-lob-2", kind: "group", group: "1-4", x: 16, y: 40 },
        { id: "h-lob-3", kind: "group", group: "2-3", x: 34, y: 24 },
        { id: "h-lob-sanct", kind: "door", to: "sanctuary", label: "대예배실로", x: 50, y: 55 },
        { id: "h-lob-up", kind: "door", to: "floor1", label: "계단 위로 · 1층", x: 84, y: 42 },
        { id: "h-lob-down", kind: "door", to: "hallB1", label: "계단 아래로 · B1", x: 86, y: 72 },
        { id: "h-lob-roof", kind: "door", to: "rooftop", label: "올려다보기 · 4층", x: 70, y: 18 },
        { id: "h-lob-out", kind: "door", to: "exterior", label: "밖으로", x: 6, y: 88 },
      ],
    },
    sanctuary: {
      floor: "L", title: "대예배실", type: "flat", art: "sanctuary", image: null,
      caption: "장의자마다 누군가의 자리가 있습니다.",
      hotspots: [
        { id: "h-san-1", kind: "group", group: "3-5", x: 30, y: 69 },
        { id: "h-san-2", kind: "group", group: "6-4", x: 70, y: 84 },
        { id: "h-san-pulpit", kind: "door", to: "pulpit", label: "강단 앞으로", x: 50, y: 50 },
        { id: "h-san-back", kind: "door", to: "lobby", label: "로비로", x: 6, y: 88 },
      ],
    },
    pulpit: {
      floor: "L", title: "강단 앞", type: "flat", art: "pulpit", image: null,
      caption: "함께 부르짖던 자리.",
      hotspots: [
        { id: "h-pul-1", kind: "group", group: "8-1", x: 50, y: 56 },
        { id: "h-pul-2", kind: "group", group: "8-2", x: 24, y: 40 },
        { id: "h-pul-3", kind: "group", group: "8-3", x: 78, y: 36 },
        { id: "h-pul-back", kind: "door", to: "sanctuary", label: "장의자로 돌아가기", x: 6, y: 88 },
      ],
    },

    /* ---------- B1 ---------- */
    hallB1: {
      floor: "B1", title: "B1 복도", type: "flat", art: "hallB1", image: null,
      caption: "아이들 목소리와 찬양 연습 소리가 섞이는 층.",
      hotspots: [
        { id: "h-b1-chapel", kind: "door", to: "chapelB1", label: "소예배실", x: 8.8, y: 65.3 },
        { id: "h-b1-choir", kind: "door", to: "choir", label: "성가대실", x: 22.5, y: 59.6 },
        { id: "h-b1-multiA", kind: "door", to: "multi", label: "다목적실 A", x: 91.3, y: 65.3 },
        { id: "h-b1-multiB", kind: "door", to: "multi", label: "다목적실 B", x: 77.5, y: 59.6 },
        { id: "h-b1-wc", kind: "door", to: "restroom", label: "화장실", x: 50, y: 52 },
        { id: "h-b1-up", kind: "door", to: "lobby", label: "계단 위로 · 로비", x: 50, y: 80 },
      ],
    },
    chapelB1: {
      floor: "B1", title: "소예배실", type: "flat", art: "chapelB1", image: null,
      caption: "별점과 달란트, 그리고 청소 후의 나눔.",
      hotspots: [
        { id: "h-ch-1", kind: "group", group: "5-1", x: 20, y: 28 },
        { id: "h-ch-2", kind: "group", group: "5-2", x: 64, y: 66 },
        { id: "h-ch-back", kind: "door", to: "hallB1", label: "복도로", x: 6, y: 88 },
      ],
    },
    choir: {
      floor: "B1", title: "성가대실", type: "flat", art: "choir", image: null,
      caption: "가운을 입기 전, 한 번 더 맞춰 보는 화음.",
      hotspots: [
        { id: "h-cho-1", kind: "group", group: "4-1", x: 50, y: 44 },
        { id: "h-cho-back", kind: "door", to: "hallB1", label: "복도로", x: 6, y: 88 },
      ],
    },
    multi: {
      floor: "B1", title: "다목적실 A·B", type: "flat", art: "multi", image: null,
      caption: "수련회 짐과 감자 상자가 쌓였다 비워지는 방.",
      hotspots: [
        { id: "h-mu-1", kind: "group", group: "4-2", x: 50, y: 30 },
        { id: "h-mu-2", kind: "group", group: "4-3", x: 81, y: 62 },
        { id: "h-mu-3", kind: "group", group: "4-4", x: 28, y: 80 },
        { id: "h-mu-back", kind: "door", to: "hallB1", label: "복도로", x: 6, y: 88 },
      ],
    },
    restroom: {
      floor: "B1", title: "화장실", type: "flat", art: "restroom", image: null,
      caption: "누가 닦았는지 아무도 모르는 곳.",
      hotspots: [
        { id: "h-wc-1", kind: "group", group: "3-1", x: 30, y: 62 },
        { id: "h-wc-back", kind: "door", to: "hallB1", label: "복도로", x: 94, y: 88 },
      ],
    },

    /* ---------- 1층 ---------- */
    floor1: {
      floor: "1F", title: "1층 자판기 앞", type: "flat", art: "floor1", image: null,
      caption: "자판기 앞에서 시작된 대화가 많습니다.",
      hotspots: [
        { id: "h-f1-1", kind: "group", group: "6-1", x: 17, y: 30 },
        { id: "h-f1-2", kind: "group", group: "7-1", x: 50, y: 24 },
        { id: "h-f1-out", kind: "door", to: "parking", label: "주차장으로 나가기", x: 50, y: 52 },
        { id: "h-f1-up", kind: "door", to: "hall2", label: "계단 위로 · 2층", x: 86, y: 42 },
        { id: "h-f1-down", kind: "door", to: "lobby", label: "계단 아래로 · 로비", x: 86, y: 72 },
      ],
    },
    parking: {
      floor: "1F", title: "주차장", type: "flat", art: "parking", image: null,
      caption: "예배가 끝나면, 사람들은 여기서 다시 세상으로 흩어집니다.",
      hotspots: [
        { id: "h-pk-1", kind: "group", group: "9-1", x: 16, y: 80 },
        { id: "h-pk-2", kind: "group", group: "9-2", x: 76, y: 30 },
        { id: "h-pk-3", kind: "group", group: "9-3", x: 62, y: 62 },
        { id: "h-pk-back", kind: "door", to: "floor1", label: "다시 안으로", x: 28.1, y: 58 },
      ],
    },

    /* ---------- 2층 ---------- */
    hall2: {
      floor: "2F", title: "2층 복도", type: "flat", art: "hall2", image: null,
      caption: "기록과 기도와 회의가 있는 층.",
      hotspots: [
        { id: "h-2-office1", kind: "door", to: "office", label: "원로목사님 목양실", x: 8.8, y: 65.3 },
        { id: "h-2-office2", kind: "door", to: "office", label: "담임목사님 목양실", x: 22.5, y: 59.6 },
        { id: "h-2-archive", kind: "door", to: "archive", label: "문서실", x: 91.3, y: 65.3 },
        { id: "h-2-meeting", kind: "door", to: "meeting", label: "회의실", x: 77.5, y: 59.6 },
        { id: "h-2-wc", kind: "door", to: "restroom", label: "화장실", x: 50, y: 52 },
        { id: "h-2-up", kind: "door", to: "dining", label: "계단 위로 · 3층", x: 44, y: 80 },
        { id: "h-2-down", kind: "door", to: "floor1", label: "계단 아래로 · 1층", x: 56, y: 80 },
      ],
    },
    office: {
      floor: "2F", title: "목양실", type: "flat", art: "office", image: null,
      caption: "이 방의 소파에 앉았다 간 사람들의 이야기.",
      hotspots: [
        { id: "h-of-1", kind: "group", group: "6-3", x: 78, y: 54 },
        { id: "h-of-2", kind: "group", group: "7-2", x: 50, y: 56 },
        { id: "h-of-back", kind: "door", to: "hall2", label: "복도로", x: 6, y: 88 },
      ],
    },
    archive: {
      floor: "2F", title: "문서실", type: "flat", art: "archive", image: null,
      caption: "상계동 상가에서 중화동으로, 다시 상계동으로.",
      hotspots: [
        { id: "h-ar-1", kind: "group", group: "2-1", x: 14, y: 40 },
        { id: "h-ar-2", kind: "group", group: "2-2", x: 50, y: 66 },
        { id: "h-ar-back", kind: "door", to: "hall2", label: "복도로", x: 94, y: 88 },
      ],
    },
    meeting: {
      floor: "2F", title: "회의실", type: "flat", art: "meeting", image: null,
      caption: "늘 같은 자리를 지키는 동역자들.",
      hotspots: [
        { id: "h-me-1", kind: "group", group: "6-2", x: 50, y: 64 },
        { id: "h-me-back", kind: "door", to: "hall2", label: "복도로", x: 6, y: 88 },
      ],
    },

    /* ---------- 3층 ---------- */
    dining: {
      floor: "3F", title: "식당", type: "flat", art: "dining", image: null,
      caption: "\"밥 먹고 가요.\" 이 교회에서 가장 많이 들은 말.",
      hotspots: [
        { id: "h-di-1", kind: "group", group: "3-2", x: 45, y: 63 },
        { id: "h-di-2", kind: "group", group: "3-3", x: 74, y: 30 },
        { id: "h-di-3", kind: "group", group: "3-4", x: 20, y: 34 },
        { id: "h-di-up", kind: "door", to: "rooftop", label: "계단 위로 · 옥상", x: 92, y: 60 },
        { id: "h-di-down", kind: "door", to: "hall2", label: "계단 아래로 · 2층", x: 8, y: 86 },
      ],
    },

    /* ---------- 4층 ---------- */
    rooftop: {
      floor: "4F", title: "옥상", type: "flat", art: "rooftop", image: null,
      caption: "4층에서 내려다보면 로비까지 한눈에 보입니다.",
      hotspots: [
        { id: "h-rf-1", kind: "group", group: "E-1", x: 72, y: 34 },
        { id: "h-rf-lobby", kind: "door", to: "lobby", label: "로비 내려다보기", x: 50, y: 86 },
        { id: "h-rf-down", kind: "door", to: "dining", label: "계단 아래로 · 3층", x: 10, y: 70 },
      ],
    },
  },
};
