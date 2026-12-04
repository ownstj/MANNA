const screen = document.querySelector("#screen");
const tabs = document.querySelector("#tabs");
const scanner = document.querySelector("#scanner");
const sections = [
  ["home", "홈", "home"],
  ["stories", "카드뉴스", "card"],
  ["scan", "스캔", "scan"],
  ["challenge", "챌린지", "challenge"],
  ["profile", "내 프로필", "profile"],
];
const stories = [
  [
    "레몬 아이스티에 샷 추가",
    "색다른 음료가 마시고 싶은 날에는?",
    "카페",
    "복숭아 아이스티에 에스프레소를 더한 음료를 아샷추라고 불러요. 레몬 아이스티에 샷을 더하면 산뜻한 향과 커피의 쌉쌀한 맛이 함께 납니다.",
  ],
  [
    "연어 깍두기",
    "알래스카 곰도 궁금해할 한 입",
    "음식",
    "깍둑썰기한 연어를 한입씩 즐기는 메뉴예요. 주문할 때 생연어인지, 어떤 소스를 곁들이는지 물어보세요.",
  ],
  [
    "말차튀소",
    "성심당의 말차 튀김소보로",
    "카페",
    "대전의 튀김소보로는 겉의 바삭한 식감이 특징이에요. 말차를 더한 버전은 차의 쌉쌀한 향까지 즐길 수 있어요.",
  ],
  [
    "육회와 칼빔면",
    "칼국수와 육회가 한 그릇에",
    "음식",
    "넓적한 면에 양념과 육회를 비벼 먹는 조합이에요. 육회는 익히지 않은 소고기를 뜻해요.",
  ],
  [
    "훠궈",
    "나만의 국물과 소스 고르기",
    "음식",
    "국물을 먼저 고르고 채소와 고기를 조금씩 익혀 먹어요. 매운맛이 부담스럽다면 맑은 국물과 매운 국물을 나눠 주문해 보세요.",
  ],
  [
    "아귀찜",
    "아삭한 콩나물과 매콤한 한 접시",
    "음식",
    "아귀와 콩나물을 매콤한 양념에 버무려 함께 나눠 먹는 요리예요. 주문 전 맵기 조절이 가능한지 물어보세요.",
  ],
];
const recommendations = [
  [
    "순두부찌개",
    "Soft tofu stew",
    "부드러운 순두부를 뜨거운 국물에 끓여요.",
    "순두부, 파, 육수",
    "매콤한 편",
  ],
  [
    "비빔밥",
    "Mixed rice bowl",
    "채소와 밥에 양념을 넣어 비벼 먹어요.",
    "밥, 나물, 고추장",
    "양념에 따라 다름",
  ],
  [
    "감자전",
    "Potato pancake",
    "갈아낸 감자를 노릇하게 부쳐 바삭한 가장자리를 즐기는 음식이에요.",
    "감자, 식용유",
    "순한 편",
  ],
];
const tracks = [
  [
    "한국 매운맛 챌린지",
    "떡볶이",
    "김치찌개",
    "닭볶음탕",
    "비빔냉면",
    "아귀찜",
  ],
  ["한국 전통음식 챌린지", "비빔밥", "감자전", "불고기", "된장찌개", "잡채"],
];
const diets = [
  "비건",
  "프루테리언",
  "락토",
  "오보",
  "락토 오보",
  "페스코",
  "폴로",
  "플렉시테리언",
];
const religions = ["할랄", "소고기 제외", "돼지고기 제외", "동물성 식품 제외"];
const allergens = [
  "우유",
  "계란",
  "콩",
  "게",
  "새우",
  "조개류",
  "땅콩",
  "아몬드",
];
let data = { profile: {}, scans: [], liked: [], notes: {}, done: [], rec: 0 };
try {
  Object.assign(
    data,
    JSON.parse(localStorage.getItem("manna.mobile.v2") || "{}"),
  );
} catch {}
function save() {
  localStorage.setItem("manna.mobile.v2", JSON.stringify(data));
}
function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function image(i) {
  return "/assets/main/cardNews/IMG_" + i + (i ? ".jpg" : ".png");
}
function link(to, label) {
  return '<a class="action" href="#' + to + '">' + esc(label) + "</a>";
}
function chips(values, name, selected = []) {
  return values
    .map(
      (v) =>
        '<label class="chip"><input type="checkbox" name="' +
        name +
        '" value="' +
        esc(v) +
        '" ' +
        (selected.includes(v) ? "checked" : "") +
        ">" +
        esc(v) +
        "</label>",
    )
    .join("");
}
function storiesGrid(ids) {
  return (
    '<div class="storygrid">' +
    ids
      .map(
        (i) =>
          '<a href="#article/' +
          i +
          '"><img src="' +
          image(i) +
          '" alt=""><small>' +
          stories[i][0] +
          "</small><b>" +
          stories[i][1] +
          "</b></a>",
      )
      .join("") +
    "</div>"
  );
}
function scanList(limit) {
  return (
    data.scans
      .slice(0, limit)
      .map(
        (s, i) =>
          '<a class="row" href="#record/' +
          i +
          '"><b>' +
          esc(s.items[0].name) +
          "</b><small>" +
          new Date(s.time).toLocaleDateString("ko") +
          " · 메뉴 " +
          s.items.length +
          "개 ›</small></a>",
      )
      .join("") || "<p>촬영한 메뉴판이 여기에 저장돼요.</p>"
  );
}
let currentDish;
let filter = "전체";
function recommendation(i) {
  const [name, english, description, ingredients, heat] = recommendations[i];
  return { name, english, description, ingredients, heat };
}
function draw() {
  const [page, arg] = (
    location.hash.slice(1) || (data.profile.ready ? "home" : "welcome")
  ).split("/");
  const index = Number(arg);
  const active =
    {
      article: "stories",
      report: "scan",
      record: "home",
      history: "home",
      settings: "profile",
      welcome: "home",
    }[page] || page;
  tabs.innerHTML = sections
    .map(
      ([id, label, icon]) =>
        '<a href="#' +
        id +
        '" ' +
        (active === id ? 'aria-current="page"' : "") +
        '><img src="/assets/icons/' +
        icon +
        '.svg" alt="">' +
        label +
        "</a>",
    )
    .join("");
  scanner.hidden = page !== "scan";
  screen.hidden = !scanner.hidden;
  if (page === "scan") return;
  if (page === "welcome") {
    screen.innerHTML =
      '<div class="welcome"><img src="/assets/main/feed.png" alt=""><h1>맛난 한국 음식을 만나다</h1><p>나의 식습관을 등록하고 한국 메뉴판을 읽어보세요.</p>' +
      link("settings", "내 식습관 설정") +
      link("home", "먼저 둘러보기") +
      "</div>";
  } else if (page === "home") {
    const dish = recommendation(data.rec);
    screen.innerHTML =
      '<h1>오늘은 어떤 음식을 드실래요?</h1><div class="hero"><img src="/assets/main/feed.png" alt=""><div><small>오늘의 추천</small><h2>' +
      dish.name +
      " 어때요?</h2><p>" +
      dish.english +
      '</p><button id="more">음식 설명</button> <button id="next">다른 음식 보기</button></div></div>' +
      link("scan", "메뉴판 촬영하기") +
      '<div class="heading"><h2>스캔 기록</h2>' +
      link("history", "모두 보기") +
      "</div>" +
      scanList(2) +
      '<div class="heading"><h2>카드뉴스</h2>' +
      link("stories", "전체 보기") +
      "</div>" +
      storiesGrid([0, 1]);
    screen.querySelector("#next").onclick = () => {
      data.rec = (data.rec + 1) % recommendations.length;
      save();
      draw();
    };
    screen.querySelector("#more").onclick = () => showDish(dish);
  } else if (page === "settings") {
    const p = data.profile;
    screen.innerHTML =
      '<h1>내 식습관 설정</h1><form id="prefs"><label>국가<input name="country" maxlength="60" value="' +
      esc(p.country) +
      '"></label><fieldset><legend>채식 유형</legend><select name="diet">' +
      ["선택 없음", ...diets]
        .map(
          (v) =>
            "<option " +
            (p.diet === v ? "selected" : "") +
            ">" +
            v +
            "</option>",
        )
        .join("") +
      "</select></fieldset><fieldset><legend>종교와 식사</legend>" +
      chips(religions, "faith", p.faith) +
      "</fieldset><fieldset><legend>알레르기</legend>" +
      chips(allergens, "allergy", p.allergy) +
      '</fieldset><button class="solid">설정 저장</button></form>';
    screen.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      data.profile = {
        ready: true,
        country: f.get("country"),
        diet: f.get("diet"),
        faith: f.getAll("faith"),
        allergy: f.getAll("allergy"),
      };
      save();
      location.hash = "home";
    };
  } else if (page === "profile") {
    screen.innerHTML =
      '<h1>내 프로필</h1><div class="panel"><h2>내 식습관</h2><p>' +
      preferenceText() +
      "</p>" +
      link("settings", "설정 수정") +
      "</div>" +
      link("history", "스캔 기록 (" + data.scans.length + ")") +
      "<h2>저장한 카드뉴스</h2>" +
      (data.liked.length
        ? storiesGrid(data.liked)
        : "<p>카드뉴스의 저장 버튼을 눌러 모아보세요.</p>");
  } else if (page === "stories") {
    const filters = ["전체", "음식", "카페", "저장됨"];
    screen.innerHTML =
      '<h1>카드뉴스</h1><div class="filters">' +
      filters
        .map(
          (v) =>
            '<button aria-pressed="' + (filter === v) + '">' + v + "</button>",
        )
        .join("") +
      "</div>" +
      storiesGrid(
        stories
          .map((_, i) => i)
          .filter(
            (i) =>
              filter === "전체" ||
              stories[i][2] === filter ||
              (filter === "저장됨" && data.liked.includes(i)),
          ),
      );
    screen.querySelectorAll(".filters button").forEach(
      (b) =>
        (b.onclick = () => {
          filter = b.textContent;
          draw();
        }),
    );
    if (!screen.querySelector(".storygrid a"))
      screen.querySelector(".storygrid").textContent =
        "저장한 카드뉴스가 없어요.";
  } else if (page === "article" && stories[index]) {
    const article = stories[index];
    screen.innerHTML =
      link("stories", "‹ 카드뉴스") +
      '<img class="cover" src="' +
      image(index) +
      '" alt=""><small>' +
      article[0] +
      "</small><h1>" +
      article[1] +
      "</h1><p>" +
      article[3] +
      '</p><button id="like">' +
      (data.liked.includes(index) ? "저장 취소" : "카드 저장") +
      '</button> <button id="share">공유</button><p id="share-link"></p><form id="memo"><label>내 감상<textarea maxlength="500">' +
      esc(data.notes["story" + index]) +
      "</textarea></label><button>감상 저장</button></form>";
    screen.querySelector("#like").onclick = () => {
      data.liked = data.liked.includes(index)
        ? data.liked.filter((i) => i !== index)
        : [index, ...data.liked];
      save();
      draw();
    };
    screen.querySelector("#share").onclick = async () => {
      try {
        await navigator.share({ title: article[1], url: location.href });
      } catch {
        screen.querySelector("#share-link").textContent = location.href;
      }
    };
    noteForm("story" + index);
  } else if (page === "challenge") {
    screen.innerHTML =
      '<h1>나의 챌린지 현황</h1><div class="panel"><strong>' +
      rank() +
      "</strong><p>먹어본 음식 " +
      data.done.length +
      ' / 10</p><progress max="10" value="' +
      data.done.length +
      '"></progress></div>' +
      tracks
        .map(
          ([title, ...foods]) =>
            "<fieldset><legend>" +
            title +
            "</legend>" +
            chips(foods, "tried", data.done) +
            "</fieldset>",
        )
        .join("") +
      '<h2>챌린지 랭킹</h2><form id="rank"><label>공개할 별명<input required maxlength="24" name="nickname" value="' +
      esc(data.nickname) +
      '"></label><button>내 기록 공유</button></form><ol id="board"></ol>';
    screen.querySelectorAll("[name=tried]").forEach(
      (el) =>
        (el.onchange = () => {
          data.done = [...screen.querySelectorAll("[name=tried]:checked")].map(
            (e) => e.value,
          );
          save();
          draw();
        }),
    );
    const board = screen.querySelector("#board");
    const display = (rows) => {
      board.replaceChildren();
      for (const row of rows) {
        const li = document.createElement("li");
        li.textContent = row.name + " · " + row.score + "/10";
        board.append(li);
      }
      if (!rows.length) board.textContent = "첫 기록을 공유해 보세요.";
    };
    fetch("/api/ranking")
      .then((r) => r.json())
      .then(display)
      .catch(() => (board.textContent = "랭킹을 불러오지 못했어요."));
    screen.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      data.nickname = new FormData(e.target).get("nickname").trim();
      data.token ||= Array.from(
        crypto.getRandomValues(new Uint8Array(24)),
        (n) => n.toString(16).padStart(2, "0"),
      ).join("");
      save();
      try {
        const r = await fetch("/api/ranking", {
          method: "POST",
          body: JSON.stringify({
            token: data.token,
            name: data.nickname,
            score: data.done.length,
          }),
        });
        if (!r.ok) throw Error();
        display(await r.json());
      } catch {
        board.textContent = "기록 공유에 실패했어요.";
      }
    };
  } else if (page === "history") {
    screen.innerHTML = "<h1>스캔 기록</h1>" + scanList(30);
  } else if (page === "record" && data.scans[index]) {
    screen.innerHTML =
      link("history", "‹ 스캔 기록") +
      "<h1>메뉴판 분석 결과</h1>" +
      data.scans[index].items
        .map(
          (d, i) =>
            '<button class="row" data-dish="' +
            i +
            '"><b>' +
            esc(d.name) +
            "</b><small>" +
            esc(d.english) +
            " " +
            (d.price == null ? "" : esc(d.price) + "원") +
            "</small></button>",
        )
        .join("");
    screen
      .querySelectorAll("[data-dish]")
      .forEach(
        (b) =>
          (b.onclick = () =>
            showDish(data.scans[index].items[Number(b.dataset.dish)])),
      );
  } else if (page === "report" && currentDish) {
    const d = currentDish;
    screen.innerHTML =
      "<h1>" +
      esc(d.name) +
      "</h1><p>" +
      esc(d.english) +
      '</p><div class="panel"><h2>맛 분석 리포트</h2><p>' +
      esc(d.description || "이 메뉴는 아직 음식 설명이 등록되지 않았어요.") +
      "</p><b>" +
      esc(d.heat) +
      "</b>" +
      (d.ingredients ? "<p>대표 재료 · " + esc(d.ingredients) + "</p>" : "") +
      "</div><h2>내 식습관과 비교</h2><p>" +
      preferenceText() +
      "</p>" +
      ingredientReview(d) +
      '<p>식당마다 재료와 조리법이 달라요. 주문 전 직원에게 확인해 주세요.</p><form id="memo"><label>내 시식 기록<textarea maxlength="500">' +
      esc(data.notes["dish" + d.name]) +
      "</textarea></label><button>기록 저장</button></form>" +
      link("scan", "다시 스캔");
    noteForm("dish" + d.name);
  } else {
    location.replace("#home");
  }
}
function rank() {
  return data.done.length >= 8
    ? "골드"
    : data.done.length >= 4
      ? "실버"
      : "브론즈";
}
function ingredientReview(dish) {
  const ingredients = dish.ingredients || "";
  const profile = data.profile;
  const exclusions = [...(profile.allergy || [])];
  if (
    profile.faith?.includes("돼지고기 제외") ||
    profile.faith?.includes("할랄")
  )
    exclusions.push("돼지고기");
  if (profile.faith?.includes("소고기 제외")) exclusions.push("소고기");
  if (
    profile.diet &&
    !["선택 없음", "플렉시테리언", "폴로"].includes(profile.diet)
  )
    exclusions.push("소고기", "돼지고기", "닭고기");
  const found = [
    ...new Set(exclusions.filter((term) => ingredients.includes(term))),
  ];
  return found.length
    ? '<p class="ingredient-note">대표 재료 중 확인할 항목 · ' +
        found.map(esc).join(", ") +
        "</p>"
    : "";
}
function preferenceText() {
  const p = data.profile;
  return (
    [
      p.country,
      p.diet,
      ...(p.faith || []),
      ...(p.allergy || []).map((v) => v + " 알레르기"),
    ]
      .filter(Boolean)
      .map(esc)
      .join(" · ") || "등록한 식습관이 없어요."
  );
}
function noteForm(key) {
  screen.querySelector("#memo").onsubmit = (e) => {
    e.preventDefault();
    data.notes[key] = e.target.querySelector("textarea").value;
    save();
    e.target.querySelector("button").textContent = "저장했어요";
  };
}
function showDish(dish) {
  currentDish = dish;
  sessionStorage.setItem("manna.report", JSON.stringify(dish));
  location.hash = "report";
}
try {
  currentDish = JSON.parse(sessionStorage.getItem("manna.report"));
} catch {}
window.addEventListener("manna-report", (e) => showDish(e.detail));
window.addEventListener("manna-scan", (e) => {
  data.scans.unshift({ time: Date.now(), items: e.detail.slice(0, 100) });
  data.scans = data.scans.slice(0, 30);
  save();
});
window.addEventListener("hashchange", () => {
  draw();
  window.scrollTo(0, 0);
});
draw();
