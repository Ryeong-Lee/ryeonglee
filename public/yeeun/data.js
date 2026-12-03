/* =====================================================================
   예은북 메타버스 — 내용 파일
   ---------------------------------------------------------------------
   이 파일만 고치면 목차·장소·이야기가 바뀝니다.

   ▸ chapters : 목차(부). 깊이 들어갈수록 번호가 커집니다.
   ▸ scenes   : 장소(화면). 사진이 생기면 image 에 경로를 넣으세요.
                 - type: "flat"  일반 사진 / 파노라마(가로로 긴 사진)
                 - type: "pano"  360° 사진(2:1 비율, 구형 파노라마)
                 - image 가 없으면 art 에 지정된 임시 일러스트가 나옵니다.
   ▸ hotspots : 화면 위에 띄우는 것. x, y 는 그림 기준 % 좌표(0~100).
                 - { kind: "story", story: "이야기id", x, y }
                 - { kind: "door",  to: "장소id", label: "문 이름", x, y }
                 위치는 주소 뒤에 ?edit 을 붙여 열면 끌어서 옮길 수 있어요.
   ▸ stories  : 에피소드 글. 지금 제목은 모두 '가제(샘플)'입니다.
                 전자책의 실제 제목·저자·본문으로 바꿔 주세요.
                 link 에 전자책 글 주소를 넣으면 "전자책에서 읽기" 버튼이 생깁니다.
   ===================================================================== */

window.YEEUN = {
  book: {
    title: "특이하지만, 특이할 것 없는 교회",
    subtitle: "예은북 메타버스 · 노원구 상계동 예은교회",
    ebook: "https://yn-event-bookcontest.er9910.workers.dev/ebook",
  },

  start: "map",

  chapters: [
    { id: "prologue", no: "프롤로그", title: "상계동 어느 골목에서", desc: "지도 위의 작은 점 하나에서 이야기가 시작됩니다." },
    { id: "ch1", no: "1부", title: "문 앞에서", desc: "처음 온 사람의 눈으로 본 예은교회" },
    { id: "ch2", no: "2부", title: "문 안에서", desc: "들어와서 본 풍경 — 커피, 밥, 그리고 걸레" },
    { id: "ch3", no: "3부", title: "예배당에서", desc: "장의자와 강단 사이, 예배의 풍경" },
    { id: "ch4", no: "4부", title: "더 깊은 곳", desc: "아무도 보지 않는 자리의 기도" },
    { id: "epilogue", no: "에필로그", title: "다시 문 밖으로", desc: "교회는 결국 세상으로 보내지는 사람들" },
  ],

  scenes: {
    map: {
      chapter: "prologue", title: "노원구 상계동", type: "flat", art: "map", image: null,
      caption: "지도를 확대하면, 골목 안쪽에 작은 교회 하나가 있습니다.",
      hotspots: [
        { id: "h-map-door", kind: "door", to: "exterior", label: "예은교회 로드뷰로 들어가기", x: 61.3, y: 58 },
      ],
    },

    exterior: {
      chapter: "ch1", title: "교회 앞", type: "flat", art: "exterior", image: null,
      caption: "간판은 작고, 문은 생각보다 무겁습니다.",
      hotspots: [
        { id: "h-ext-1", kind: "story", story: "s101", x: 25, y: 30 },
        { id: "h-ext-2", kind: "story", story: "s102", x: 72, y: 52 },
        { id: "h-ext-3", kind: "story", story: "s103", x: 30, y: 66 },
        { id: "h-ext-door", kind: "door", to: "entrance", label: "문을 열고 들어가기", x: 50, y: 74 },
      ],
    },

    entrance: {
      chapter: "ch1", title: "현관", type: "flat", art: "entrance", image: null,
      caption: "신발을 어디 둬야 할지 몰라 잠깐 서 있었습니다.",
      hotspots: [
        { id: "h-ent-1", kind: "story", story: "s104", x: 17, y: 52 },
        { id: "h-ent-2", kind: "story", story: "s105", x: 80, y: 38 },
        { id: "h-ent-door", kind: "door", to: "lobby", label: "로비로", x: 50, y: 55 },
      ],
    },

    lobby: {
      chapter: "ch2", title: "로비", type: "flat", art: "lobby", image: null,
      caption: "누군가 먼저 커피를 내려 두었습니다.",
      hotspots: [
        { id: "h-lob-1", kind: "story", story: "s201", x: 40, y: 66 },
        { id: "h-lob-2", kind: "story", story: "s202", x: 62, y: 30 },
        { id: "h-lob-sanct", kind: "door", to: "sanctuary", label: "예배당으로", x: 50, y: 50 },
        { id: "h-lob-kitchen", kind: "door", to: "kitchen", label: "식당·주방", x: 16, y: 58 },
        { id: "h-lob-wc", kind: "door", to: "restroom", label: "화장실", x: 84, y: 58 },
      ],
    },

    kitchen: {
      chapter: "ch2", title: "식당·주방", type: "flat", art: "kitchen", image: null,
      caption: "\"밥 먹고 가요.\" 이 교회에서 가장 많이 들은 말.",
      hotspots: [
        { id: "h-kit-1", kind: "story", story: "s203", x: 45, y: 63 },
        { id: "h-kit-2", kind: "story", story: "s204", x: 74, y: 30 },
        { id: "h-kit-back", kind: "door", to: "lobby", label: "로비로 돌아가기", x: 8, y: 85 },
      ],
    },

    restroom: {
      chapter: "ch2", title: "화장실", type: "flat", art: "restroom", image: null,
      caption: "누가 닦았는지 아무도 모르는 곳.",
      hotspots: [
        { id: "h-wc-1", kind: "story", story: "s205", x: 22, y: 70 },
        { id: "h-wc-2", kind: "story", story: "s206", x: 50, y: 32 },
        { id: "h-wc-back", kind: "door", to: "lobby", label: "로비로 돌아가기", x: 92, y: 85 },
      ],
    },

    sanctuary: {
      chapter: "ch3", title: "예배당", type: "flat", art: "sanctuary", image: null,
      caption: "장의자마다 누군가의 자리가 있습니다.",
      hotspots: [
        { id: "h-san-1", kind: "story", story: "s301", x: 30, y: 69 },
        { id: "h-san-2", kind: "story", story: "s302", x: 72, y: 86 },
        { id: "h-san-3", kind: "story", story: "s303", x: 64, y: 66 },
        { id: "h-san-4", kind: "story", story: "s306", x: 28, y: 44 },
        { id: "h-san-pulpit", kind: "door", to: "pulpit", label: "강단 앞으로", x: 50, y: 50 },
        { id: "h-san-prayer", kind: "door", to: "prayer", label: "기도실", x: 86, y: 52 },
        { id: "h-san-back", kind: "door", to: "lobby", label: "로비로", x: 8, y: 88 },
      ],
    },

    pulpit: {
      chapter: "ch3", title: "강단 앞", type: "flat", art: "pulpit", image: null,
      caption: "말씀은 짧아지지 않았고, 사람들은 떠나지 않았습니다.",
      hotspots: [
        { id: "h-pul-1", kind: "story", story: "s304", x: 50, y: 56 },
        { id: "h-pul-2", kind: "story", story: "s305", x: 50, y: 14 },
        { id: "h-pul-back", kind: "door", to: "sanctuary", label: "장의자로 돌아가기", x: 8, y: 88 },
      ],
    },

    prayer: {
      chapter: "ch4", title: "기도실", type: "flat", art: "prayer", image: null,
      caption: "새벽 다섯 시, 불 켜진 창 하나.",
      hotspots: [
        { id: "h-pr-1", kind: "story", story: "s401", x: 68, y: 26 },
        { id: "h-pr-2", kind: "story", story: "s402", x: 36, y: 70 },
        { id: "h-pr-exit", kind: "door", to: "exit", label: "다시 문 밖으로", x: 14, y: 52 },
        { id: "h-pr-back", kind: "door", to: "sanctuary", label: "예배당으로", x: 92, y: 88 },
      ],
    },

    exit: {
      chapter: "epilogue", title: "다시 문 밖으로", type: "flat", art: "exit", image: null,
      caption: "들어올 때보다 문이 가벼웠습니다.",
      hotspots: [
        { id: "h-ex-1", kind: "story", story: "s501", x: 30, y: 40 },
        { id: "h-ex-2", kind: "story", story: "s502", x: 70, y: 40 },
        { id: "h-ex-map", kind: "door", to: "map", label: "처음으로", x: 50, y: 62 },
      ],
    },
  },

  /* ---------------------------------------------------------------
     에피소드 글 — ⚠ 모두 가제(샘플)입니다. 실제 원고로 교체하세요.
     body: 빈 줄로 문단을 나눕니다.
     --------------------------------------------------------------- */
  stories: {
    s101: { title: "간판이 작아서 세 번을 지나쳤다", author: "새가족", excerpt: "지도 앱은 분명 여기라고 했다.", body: "", link: "" },
    s102: { title: "문 앞에서 돌아설까 망설였던 오 분", author: "", excerpt: "손잡이를 잡았다 놓았다.", body: "", link: "" },
    s103: { title: "누가 먼저 이름을 물어봐 주었다", author: "", excerpt: "", body: "", link: "" },
    s104: { title: "신발을 어디 둬야 할지 몰라서", author: "", excerpt: "", body: "", link: "" },
    s105: { title: "새가족 카드 대신 받은 것", author: "", excerpt: "", body: "", link: "" },

    s201: { title: "로비의 커피는 늘 조금 식어 있다", author: "", excerpt: "", body: "", link: "" },
    s202: { title: "주보를 건네던 손", author: "", excerpt: "", body: "", link: "" },
    s203: { title: "밥 먹고 가요, 그 한마디", author: "", excerpt: "", body: "", link: "" },
    s204: { title: "설거지 당번표에 내 이름이 생긴 날", author: "", excerpt: "", body: "", link: "" },
    s205: { title: "아무도 보지 않는 곳을 닦는 사람", author: "", excerpt: "변기 뒤편까지 닦여 있었다.", body: "", link: "" },
    s206: { title: "화장실 청소가 가르쳐 준 예배", author: "", excerpt: "", body: "", link: "" },

    s301: { title: "늘 같은 자리에 앉던 권사님", author: "", excerpt: "왼쪽 세 번째 줄, 통로 쪽.", body: "", link: "" },
    s302: { title: "맨 뒷자리에서 시작된 신앙", author: "", excerpt: "", body: "", link: "" },
    s303: { title: "아이 울음소리가 들리는 예배", author: "", excerpt: "", body: "", link: "" },
    s304: { title: "설교가 짧아지지 않는 이유", author: "", excerpt: "", body: "", link: "" },
    s305: { title: "말씀 앞에 다시 서는 월요일", author: "", excerpt: "", body: "", link: "" },
    s306: { title: "반주자가 틀린 음을 칠 때", author: "", excerpt: "", body: "", link: "" },

    s401: { title: "새벽 다섯 시의 불 켜진 창", author: "", excerpt: "", body: "", link: "" },
    s402: { title: "이름을 불러 기도한다는 것", author: "", excerpt: "", body: "", link: "" },

    s501: { title: "다시 문을 나서며", author: "", excerpt: "", body: "", link: "" },
    s502: { title: "특이하지만, 특이할 것 없는", author: "", excerpt: "", body: "", link: "" },
  },
};
