import {preferences} from "./preferences.js";
import {menuPhoto, rememberMenuPhotos} from "./menu-photos.js";
import { renderChallenges } from "./challenge.js";
import {referenceTaste, tasteChart} from "./taste.js";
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
function recordKey(scan) {
  return "s" + scan.time;
}
function scanList(limit) {
  return (
    data.scans
      .slice(0, limit)
      .map(
        (s) =>
          '<a class="row" href="#record/' +
          recordKey(s) +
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
  const scan = data.scans.find(s => recordKey(s) === arg) || data.scans[index];
  const active =
    {
      article: "stories",
      report: "scan",
      record: "home",
      order: "scan",
      ticket: "scan",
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
      '<a class="home-scan" href="#scan" id="home-scan"><span class="scan-icon"><img src="/assets/icons/scan.svg" alt=""></span><span><strong>메뉴판 촬영하기</strong><small>사진 한 장으로 메뉴를 읽고 주문서를 만들어요</small></span><b aria-hidden="true">›</b></a>' +
      '<div class="heading"><h2>스캔 기록</h2>' +
      link("history", "모두 보기") +
      "</div>" +
      scanList(2) +
      '<div class="heading"><h2>카드뉴스</h2>' +
      link("stories", "전체 보기") +
      "</div>" +
      storiesGrid([0, 1]);
    screen.querySelector("#home-scan").onclick = () => document.querySelector("#menuMode").click();
    screen.querySelector("#next").onclick = () => {
      data.rec = (data.rec + 1) % recommendations.length;
      save();
      draw();
    };
    screen.querySelector("#more").onclick = () => showDish(dish);
  } else if (page === "settings") {
    preferences(screen, data.profile, profile => {
      const editing = data.profile.ready;
      data.profile = profile;
      save();
      location.hash = editing ? "profile" : "home";
    }, esc);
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
    renderChallenges(screen, arg, data, save, esc);
  } else if (page === "history") {
    screen.innerHTML = "<h1>스캔 기록</h1>" + scanList(30);
  } else if ((page === "order" || page === "ticket") && scan) {
    drawOrder(scan, page === "ticket");
  } else if (page === "record" && scan) {
    drawOrder(scan, false);
  } else if (page === "report" && currentDish) {
    const d = currentDish;
    const reference = referenceTaste(d.name);
    const report = reference || d.taste;
    const ingredients = d.ingredients || report?.ingredients || "";
    const tags = ingredients.split(/[,，]/).filter(Boolean).map(s =>
      '<span class="taste-tag">' + esc(s.trim()) + '</span>').join("");
    const section = (title, content) => '<section><h3>' + title + '</h3>' + content + '</section>';
    screen.innerHTML = '<h1>' + esc(d.name) + '</h1><p>' + esc(d.english) +
      (Number.isSafeInteger(d.price) ? " · " + won(d.price) : "") +
      '</p><article class="taste-report"><h2>맛 분석 리포트</h2>' +
      (report ? (tasteChart(report.scores) || '<p>맛 강도를 추정하기 어려워요.</p>') +
        '<small>' + (reference ? '대표 조리법 기준' : 'AI가 일반적인 조리법으로 추정') +
        ' · 100에 가까울수록 강해요.</small>' :
        '<button id="load-taste">AI로 상세 맛 분석하기</button><p role="status" id="taste-status"></p>') +
      section("음식 소개", esc(d.description || "등록된 설명이 없어요.")) +
      section("내 식습관과 비교", preferenceText() + ingredientReview({...d, ingredients}) +
        '<p>예상 재료만으로 알레르기나 식단 적합성을 판단하기 어려워요. 주문 전 직원에게 확인해 주세요.</p>') +
      section("들어가는 재료 (예상)", tags || "확인된 재료 정보가 없어요.") +
      (report ? section("식감 특성", esc(report.texture || "정보가 부족해요.")) +
        section("비슷한 외국 음식", esc(report.similar || "정보가 부족해요.")) +
        section("맛이 비슷한 한국 음식", esc(report.local || "정보가 부족해요.")) : "") +
      '</article><form id="memo"><label>내 시식 기록<textarea maxlength="500">' +
      esc(data.notes["dish" + d.name]) +
      "</textarea></label><button>기록 저장</button></form>" + link("scan", "다시 스캔");
    const load = screen.querySelector("#load-taste");
    if (load) load.onclick = async () => {
      const feedback = screen.querySelector("#taste-status");
      load.disabled = true;
      feedback.textContent = "일반적인 조리법을 기준으로 분석하고 있어요…";
      try {
        const res = await fetch("/api/taste?name=" + encodeURIComponent(d.name), {method:"POST"});
        const result = await res.json();
        if (!res.ok) throw new Error(result.error);
        d.taste = result;
        if (currentDish !== d) return;
        sessionStorage.setItem("manna.report", JSON.stringify(d));
        if (load.isConnected) {
          const draft = screen.querySelector("#memo textarea").value;
          draw();
          screen.querySelector("#memo textarea").value = draft;
        }
      } catch (error) {
        feedback.textContent = error.message || "분석을 다시 시도해 주세요.";
        load.disabled = false;
      }
    };
    noteForm("dish" + d.name);
  } else {
    location.replace("#home");
  }
}
const won = value => value.toLocaleString("ko-KR") + "원";

function drawOrder(scan, ticket, group = null) {
  const key = recordKey(scan);
  const quantities = scan.quantities ||= {};
  const corrections = scan.corrections ||= {};
  const rows = scan.items.map((dish, i) => ({
    name: corrections[i]?.name ?? dish.name,
    price: corrections[i] ? corrections[i].price : dish.price,
    dish,
    category: dish.category || "메뉴",
    count: quantities[i] || 0,
    index: i,
  }));
  const selected = rows.filter(row => row.count > 0);
  const count = selected.reduce((n, row) => n + row.count, 0);
  const total = selected.reduce((n, row) => n + (row.price ?? 0) * row.count, 0);
  const unknown = selected.filter(row => row.price == null).length;
  const amount = unknown ? "가격 확인 항목 " + unknown + "종 · 확인된 금액 " + won(total) : "예상 합계 " + won(total);
  const footer = '<div class="basket-total" aria-live="polite"><b>총 ' + count + '개</b><strong>' + amount + '</strong></div>';
  if (ticket) {
    screen.innerHTML = link("order/" + key, "‹ 수량 수정") +
      "<h1>이렇게 주문할게요</h1>" +
      (selected.length ? '<ul class="ticket">' + selected.map(row =>
        "<li><b>" + esc(row.name) + "</b><strong>" + row.count + "개</strong></li>"
      ).join("") + "</ul>" + footer + "<p>이 화면을 직원에게 보여주세요.</p>" : "<p>담은 메뉴가 없어요.</p>");
    return;
  }
  const groups = [...new Set(rows.map(row => row.category))];
  const buttons = [null,...groups].map((value,i) => '<button data-group="'+i+'" aria-pressed="'+(value===group)+'">'+esc(value || "전체")+'</button>').join("");
  screen.innerHTML = link("history", "‹ 스캔 기록") +
    '<section class="menu-heading"><h1>내가 찍은 메뉴판</h1><p>메뉴 '+rows.length+'개'+(scan.seconds != null ? ' · 인식 '+scan.seconds+'초' : '')+'</p></section>'+
    '<nav class="menu-groups" aria-label="메뉴 분류">'+buttons+'</nav><div class="menu-list">'+
    rows.filter(row => group===null || group===row.category).map(row => {
      const id = row.index;
      const src = menuPhoto(key,id,row.name);
      return '<article class="menu-entry"><div class="dish-photo">'+(src ? '<img src="'+esc(src)+'" alt="" loading="lazy">'+(src.startsWith('/menu/') ? '<small>대표 사진</small>' : '') : '<span>사진 준비 전</span>')+
        '</div><div class="dish-info"><h2>'+esc(row.name)+'</h2><p>'+esc(row.dish.description || row.dish.english)+'</p><strong>'+
        (row.price==null ? "가격 확인 필요" : won(row.price))+'</strong><div class="dish-actions"><button data-dish="'+id+'">맛 리포트</button>'+
        '<div class="stepper"><button data-step="-1" data-index="'+id+'" aria-label="'+esc(row.name)+' 수량 줄이기" '+(!row.count?"disabled":"")+'>−</button><output>'+
        row.count+'</output><button data-step="1" data-index="'+id+'" aria-label="'+esc(row.name)+' 수량 늘리기" '+(row.count>=99?"disabled":"")+'>+</button></div></div></div>'+
        '<details><summary>이름·가격 수정</summary><form data-edit="'+id+'"><label>메뉴 이름<input name="name" maxlength="120" required value="'+esc(row.name)+
        '"></label><label>가격(원)<input name="price" type="number" min="0" max="99999999" step="1" value="'+(row.price??"")+'" placeholder="가격 미확인"></label><button>저장</button></form></details></article>';
    }).join("")+'</div>'+(scan.text ? '<details><summary>인식된 원문</summary><pre>'+esc(scan.text)+'</pre></details>' : '')+
    '<div class="order-dock">'+footer+(count ? link("ticket/"+key,"주문서 보기") : '<button disabled>메뉴를 담아주세요</button>')+'</div>';
  screen.querySelectorAll("[data-group]").forEach(b => b.onclick = () => {
    drawOrder(scan,false,[null,...groups][Number(b.dataset.group)]);
    screen.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  });
  screen.querySelectorAll("[data-dish]").forEach(b => b.onclick = () => {
    const row = rows[Number(b.dataset.dish)];
    showDish({...row.dish, name:row.name, price:row.price});
  });
  screen.querySelectorAll("[data-step]").forEach(button => {
    button.onclick = () => {
      const i = Number(button.dataset.index);
      quantities[i] = Math.max(0, Math.min(99, (quantities[i] || 0) + Number(button.dataset.step)));
      save();
      drawOrder(scan, false, group);
      screen.querySelector('[data-index="' + i + '"][data-step="' + button.dataset.step + '"]:enabled')?.focus({preventScroll:true});
    };
  });
  screen.querySelectorAll("[data-edit]").forEach(form => {
    form.onsubmit = event => {
      event.preventDefault();
      const fields = new FormData(form);
      const name = fields.get("name").trim();
      if (!name) { form.elements.name.focus(); return; }
      corrections[form.dataset.edit] = {name, price:fields.get("price") === "" ? null : Number(fields.get("price"))};
      save();
      drawOrder(scan, false, group);
    };
  });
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
  if (profile.diet === "폴로") exclusions.push("소고기","돼지고기");
  if (profile.faith?.includes("동물성 식품 제외") ||
      ["비건","프루테리언","락토","오보","락토 오보"].includes(profile.diet))
    exclusions.push("소고기","돼지고기","닭고기","생선","멸치","새우","조개","오징어");
  if (profile.faith?.includes("동물성 식품 제외") || ["비건","프루테리언","오보"].includes(profile.diet)) exclusions.push("우유","치즈","버터");
  if (profile.faith?.includes("동물성 식품 제외") || ["비건","프루테리언","락토"].includes(profile.diet)) exclusions.push("계란","달걀");
  if (exclusions.includes("계란")) exclusions.push("달걀");
  if (exclusions.includes("조개류")) exclusions.push("조개","굴","홍합");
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
  const scan = {time: Math.max(Date.now(), (data.scans[0]?.time || 0) + 1), items: e.detail.items, seconds:e.detail.seconds, text:(e.detail.text || "").slice(0,12000)};
  rememberMenuPhotos(recordKey(scan),e.detail.photos);
  data.scans.unshift(scan);
  const orderLink = document.querySelector("#start-order");
  orderLink.href = "#order/" + recordKey(scan);
  orderLink.hidden = false;
  data.scans = data.scans.slice(0, 30);
  save();
  if (!e.detail.foodMode && location.hash === "#scan") location.hash = "record/" + recordKey(scan);
});
window.addEventListener("hashchange", () => {
  draw();
  window.scrollTo(0, 0);
});
draw();
