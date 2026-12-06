import { mountNote, noteKeys, showJournal } from "./journal.js";
import {preferences} from "./preferences.js";
import {menuPhoto, rememberMenuPhotos, rememberPreview, hasPreview, editCrop} from "./menu-photos.js";
import { renderChallenges } from "./challenge.js";
import {referenceTaste, tasteChart, savedTaste} from "./taste.js";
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
const editions = new Map(stories.map(([topic,title,category,body],id) =>
  [id,{id,topic,title,category,image:image(id),cards:[{heading:topic,body}]}]));
const archiveEnglish = [
  ["Lemon iced tea with espresso","A bright twist on iced coffee","Peach iced tea with espresso is called ashotchu in Korea. With lemon iced tea, citrus meets the bitterness of coffee."],
  ["Salmon cubes","A bite-sized way to try salmon","Salmon is cut into small cubes for this dish. Ask whether it is served raw and which sauce comes with it."],
  ["Matcha pastry","A matcha twist on Daejeon’s fried soboro","Daejeon is known for fried soboro bread with a crunchy crust and soft center. Matcha brings a gently bitter note."],
  ["Yukhoe and spicy noodles","Beef and wide noodles in one bowl","Wide noodles and seasoned raw beef are served with sauce. Yukhoe is the Korean name for seasoned raw beef."],
  ["Hot pot","Choose your broth and dipping sauce","Choose a broth and cook the vegetables and meat in it. Ask for a divided pot if you want both mild and spicy broth."],
  ["Braised monkfish","Crunchy bean sprouts and spicy fish","Monkfish and bean sprouts are tossed in chili seasoning to share. Ask whether the heat level can be adjusted."]
];
for (const [id,[topic,title,body]] of archiveEnglish.entries()) {
  const story=editions.get(id);
  story.topicEn=topic; story.titleEn=title;
  Object.assign(story.cards[0],{headingEn:topic,bodyEn:body});
}
const storyText = (ko,en) => data.reportLanguage==="en" ? en : ko;
const categoryEn = {"전체":"All","음식":"Food","카페":"Cafés","저장됨":"Saved"};
function storyLabel(category) { return storyText(category,categoryEn[category]); }
function localizedStory(a) {
  if (!a || data.reportLanguage!=="en" || !a.titleEn) return a;
  return {...a,title:a.titleEn,topic:a.topicEn,cards:a.cards.map(c=>({...c,heading:c.headingEn,body:c.bodyEn}))};
}
function languageField() {
  return '<label class="taste-language">'+storyText("카드뉴스 언어","Reading language")+
    '<select id="edition-language"><option value="ko">한국어</option><option value="en">English</option></select></label>';
}
function bindStoryLanguage() {
  const select=screen.querySelector("#edition-language");
  select.value=data.reportLanguage==="en" ? "en" : "ko";
  select.onchange=()=>{
    const draft=screen.querySelector("#memo textarea")?.value;
    data.reportLanguage=select.value; save(); draw();
    if (draft!==undefined) screen.querySelector("#memo textarea").value=draft;
    screen.querySelector("#edition-language").focus({preventScroll:true});
  };
}
function credit(photo) {
  const label=photo.author ? photo.author+" · "+photo.license : photo.license;
  return '<figcaption>'+storyText("이해를 돕는 자료 사진","Illustrative photo")+' · <a href="'+esc(photo.source)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>'+
    (photo.licenseUrl ? ' · <a href="'+esc(photo.licenseUrl)+'" target="_blank" rel="noopener noreferrer">'+storyText("이용 조건","License")+'</a>' : '')+'</figcaption>';
}
let dailyIds = [];
let feedLoading = false;
let feedChecked = 0;
let feedFailed = false;
function editionIds() {
  return [...dailyIds,...stories.keys()];
}
async function refreshStories() {
  if (feedLoading || Date.now()-feedChecked<60000) return;
  feedLoading = true;
  try {
    const res = await fetch("/api/stories");
    if (!res.ok) throw Error();
    const rows = await res.json();
    dailyIds = rows.map(row=>row.id);
    for (const row of rows) editions.set(row.id,row);
    feedFailed = false;
  } catch { feedFailed = true; }
  finally { feedLoading = false; feedChecked = Date.now(); }
  const [page] = location.hash.slice(1).split("/");
  if (["home","stories","profile"].includes(page) || (!page && data.profile.ready) ||
      (page==="article" && !screen.querySelector("#memo"))) draw();
}
function cover(article) {
  if (article.cards[0]?.photo) return '<img class="edition-cover" alt="" loading="lazy" src="'+esc(article.cards[0].photo.url)+'">';
  return article.image ? '<img class="edition-cover" src="'+article.image+'" alt="">' :
    '<div class="edition-type '+(article.category==="카페" ? 'cafe' : '')+'" aria-hidden="true"><b>'+esc(article.topic)+'</b></div>';
}
function storiesGrid(ids) {
  const rows = ids.map(id=>localizedStory(editions.get(id))).filter(Boolean);
  return '<div class="edition-list">'+rows.map(a=>'<a href="#article/'+encodeURIComponent(a.id)+'">'+cover(a)+
    '<div><small>'+esc(storyLabel(a.category))+(a.image ? '' : ' · '+esc(a.id))+'</small><h3>'+esc(a.title)+'</h3></div></a>').join("")+'</div>';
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
  if (["home","stories","profile","article"].includes(page)) refreshStories();
  const index = Number(arg);
  const scan = data.scans.find(s => recordKey(s) === arg) || data.scans[index];
  const active =
    {
      journal: "profile",
      article: "stories",
      report: "scan",
      record: "home",
      order: "scan",
      ticket: "scan",
      history: "home",
      settings: "profile", personal: "profile", present: "scan",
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
      storiesGrid(editionIds().slice(0,2));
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
      location.hash = editing || arg ? "profile" : "home";
    }, esc, arg);
  } else if (page === "journal") {
    showJournal(screen,{data,save,esc,en:data.reportLanguage==="en",titleFor:key=>{
      if (key.startsWith("dish")) return key.slice(4);
      const id=key.slice(5);
      const article=localizedStory(editions.get(/^\d+$/.test(id)?Number(id):id));
      return article?.title || data.noteDetails?.[key]?.title || storyText("카드뉴스 ","Food news ")+id;
    }});
  } else if (page === "personal") {
    const p=data.profile;
    screen.innerHTML=link("profile","‹ 내 프로필")+'<h1>개인화 설정</h1><form class="personal-form"><label>프로필 이름<input name="displayName" maxlength="24" placeholder="불리고 싶은 이름" value="'+esc(p.displayName)+'"></label>'+
      '<label>리포트·카드뉴스 언어<select name="language"><option value="ko">한국어</option><option value="en">English</option></select></label>'+
      '<label>새 주문서의 기본 식사 방식<select name="service"><option value="">주문할 때 선택</option><option value="매장">매장에서 먹기</option><option value="포장">포장하기</option></select></label><button class="solid">변경 저장</button></form>';
    const form=screen.querySelector("form");
    form.elements.language.value=data.reportLanguage || "ko";
    form.elements.service.value=p.service || "";
    form.onsubmit=e=>{
      e.preventDefault();
      p.displayName=form.elements.displayName.value.trim();
      p.service=form.elements.service.value;
      data.reportLanguage=form.elements.language.value;
      save();location.hash="profile";
    };
  } else if (page === "profile") {
    const p=data.profile;
    const row=(key,label,value)=>'<a class="profile-setting" href="#settings/'+key+'"><strong>'+label+'</strong><span>'+esc(value || "선택 없음")+' ›</span></a>';
    screen.innerHTML =
      '<div class="profile-summary"><small>내 프로필</small><h1>'+esc(p.displayName || "나의 식탁")+'</h1><p>'+esc(p.country || "국가 미설정")+
      ' · '+(data.reportLanguage==="en"?"English":"한국어")+' · '+esc(p.service || "식사 방식 미설정")+'</p>'+link("personal","개인화 설정")+'</div>'+
      '<h2>내 식습관</h2>'+row("diet","채식 유형",p.diet)+row("faith","식사 기준",(p.faith||[]).join(", "))+row("allergy","알레르기 · 국가",(p.allergy||[]).join(", "))+
      '<h2>내 활동</h2>'+
      link("journal",storyText("나의 기록장","My journal")+" ("+noteKeys(data).length+")") +
      link("history", "스캔 기록 (" + data.scans.length + ")") +
      "<h2>저장한 카드뉴스</h2>" +
      (data.liked.length
        ? storiesGrid(data.liked)
        : "<p>카드뉴스의 저장 버튼을 눌러 모아보세요.</p>");
  } else if (page === "stories") {
    const filters = ["전체", "음식", "카페", "저장됨"];
    const ids = editionIds().filter(id => filter==="전체" || editions.get(id).category===filter ||
      (filter==="저장됨" && data.liked.includes(id)));
    screen.innerHTML = '<div class="edition-heading"><h1>'+storyText('카드뉴스','Food news')+'</h1><p>'+storyText('오늘의 음식 이슈를 사진 다섯 장으로 읽어요.','Today’s food issue in five photos.')+'</p></div>'+languageField()+'<div class="filters edition-filters">'+
      filters.map(v=>'<button data-filter="'+v+'" aria-pressed="'+(filter===v)+'">'+storyLabel(v)+'</button>').join("")+'</div>'+
      (ids.length ? storiesGrid(ids) : '<p>'+storyText('표시할 카드뉴스가 없어요.','No stories to show.')+'</p>')+
      (feedFailed ? '<button id="retry-feed">새 카드뉴스 다시 불러오기</button>' : '');
    screen.querySelectorAll(".edition-filters button").forEach(b=>b.onclick=()=>{ filter=b.dataset.filter; draw(); });
    bindStoryLanguage();
    const retry = screen.querySelector("#retry-feed");
    if (retry) retry.onclick=()=>{ feedChecked=0;refreshStories(); };
  } else if (page === "article") {
    const id = /^\d+$/.test(arg) ? Number(arg) : arg;
    const article = localizedStory(editions.get(id));
    if (!article) {
      screen.innerHTML = link("stories","‹ 카드뉴스")+'<p role="status">'+
        (!feedChecked || feedLoading ? "카드뉴스를 불러오는 중…" : feedFailed ? "카드뉴스를 불러오지 못했어요." : "이 카드뉴스를 찾을 수 없어요.")+'</p>';
      return;
    }
    const liked = data.liked.includes(id);
    screen.innerHTML = link("stories",storyText("‹ 카드뉴스","‹ Food news"))+languageField()+
      '<article class="edition-reader"><small>'+esc(storyLabel(article.category))+(article.image ? '' : ' · '+esc(article.id)+' · '+storyText('AI 작성','AI-written'))+'</small><h1>'+esc(article.title)+'</h1>'+
      (article.cards[0]?.photo ? '' : cover(article))+article.cards.map(card=>'<section>'+
        (card.photo ? '<figure class="issue-photo"><img src="'+esc(card.photo.url)+'" alt="'+esc(card.heading)+'" loading="lazy">'+credit(card.photo)+'</figure>' : '')+'<h2>'+esc(card.heading)+'</h2><p>'+esc(card.body)+'</p></section>').join("")+
      (article.source ? '<p class="issue-source"><a target="_blank" rel="noopener noreferrer" href="'+esc(article.source.url)+'">'+storyText('기사 원문 · 연합뉴스','Read the source · Yonhap')+' ↗</a><br><small>'+esc(article.source.title)+'</small></p>' : '')+
      '</article><div class="edition-actions"><button id="like" aria-pressed="'+liked+'">'+(liked ? storyText('저장 취소','Unsave') : storyText('카드 저장','Save story'))+'</button><button id="share">'+storyText("공유","Share")+'</button></div>'+
      '<p id="share-link"></p><form class="note-card" id="memo"></form>';
    bindStoryLanguage();
    const like = screen.querySelector("#like");
    like.onclick = () => {
      const already = data.liked.includes(id);
      data.liked = already ? data.liked.filter(i=>i!==id) : [id,...data.liked];
      save();
      like.setAttribute("aria-pressed",String(!already));
      like.textContent = already ? storyText("카드 저장","Save story") : storyText("저장 취소","Unsave");
    };
    screen.querySelector("#share").onclick = async () => {
      try { await navigator.share({title:article.title,url:location.href}); }
      catch (error) { if (error.name!=="AbortError") screen.querySelector("#share-link").textContent=location.href; }
    };
    mountNote(screen.querySelector("#memo"),{key:"story"+id,title:article.title,data,save,esc,en:data.reportLanguage==="en"});
  } else if (page === "challenge") {
    renderChallenges(screen, arg, data, save, esc);
  } else if (page === "history") {
    screen.innerHTML = "<h1>스캔 기록</h1>" + scanList(30);
  } else if ((page === "order" || page === "ticket" || page === "present") && scan) {
    drawOrder(scan, page !== "order", null, page === "present");
  } else if (page === "record" && scan) {
    drawOrder(scan, false);
  } else if (page === "report" && currentDish) {
    const d = currentDish;
    const en = data.reportLanguage === "en";
    const lang = en ? "en" : "ko";
    const t = (ko,eng) => en ? eng : ko;
    const reference = referenceTaste(d.name,lang);
    const legacy = savedTaste(d.taste);
    const generated = d.reports?.[lang];
    const report = generated || reference || (!en ? legacy : null);
    const scores = report?.scores || reference?.scores || d.reportScores || legacy?.scores;
    const ingredients = en ? report?.ingredients : d.ingredients || report?.ingredients;
    const tags = (ingredients || "").split(/[,，]/).filter(Boolean).map(s =>
      '<span class="taste-tag">' + esc(s.trim()) + '</span>').join("");
    const section = (title, content) => '<section><h3>' + title + '</h3>' + content + '</section>';
    const guide = report?.guide;
    const intro = report?.intro || (en ? d.english : d.name);
    const chart = tasteChart(scores,lang);
    const units = t("0은 거의 느껴지지 않는 맛, 10은 매우 강한 맛이에요.","0 means barely perceptible; 10 means very intense.");
    screen.innerHTML = '<div lang="'+lang+'"><h1>' + esc(en ? d.english || d.name : d.name) + '</h1><p>' +
      esc(en ? d.name : d.english) + (Number.isSafeInteger(d.price) ? " · " + d.price.toLocaleString(lang) + " KRW" : "") +
      '</p><label class="taste-language">'+t("리포트 언어","Report language")+
      '<select><option value="ko">한국어</option><option value="en">English</option></select></label>'+
      '<article class="taste-report"><h2>'+t("맛 분석 리포트","Taste report")+'</h2>'+chart+
      (chart ? '<small>'+t("일반적인 조리법 기준","Typical preparation")+' · '+units+'</small>' : '')+
      (!generated ? '<button id="load-taste">'+t("AI로 상세 맛 분석하기","Get detailed tasting notes")+'</button><p role="status" id="taste-status"></p>' : '')+
      section(t("음식 소개","About this dish"),esc(report?.intro || (en && d.description && !/[가-힣]/.test(d.description) ? d.description : !en && /[가-힣]/.test(d.description) ? d.description : intro)))+
      (guide ? section(t("첫입부터 끝맛까지","From first bite to finish"),esc(guide)) : '')+
      (report ? section(t("식감 특성","Texture"),esc(report.texture || t("정보가 부족해요.","No texture notes available.")))+
        section(t("비슷한 외국 음식","A familiar comparison"),esc(report.similar || t("정보가 부족해요.","No comparison available.")))+
        section(t("맛이 비슷한 한국 음식","Another Korean dish to try"),esc(report.local || t("정보가 부족해요.","No comparison available."))) : '')+
      section(t("들어가는 재료 (예상)","Typical ingredients"), tags || t("확인된 재료 정보가 없어요.","Ingredient details are unavailable."))+
      section(t("내 식습관과 비교","Your dietary preferences"),preferenceText(en)+ingredientReview({ingredients:d.ingredients || report?.ingredientsKo || (!en && report?.ingredients) || ""},en)+
        '<p>'+t("재료와 조리법은 식당마다 달라요. 알레르기나 식단 제한이 있으면 주문 전 직원에게 확인해 주세요.","Recipes vary. If you have allergies or dietary restrictions, confirm the ingredients with the restaurant before ordering.")+'</p>')+
      '</article><form class="note-card" id="memo"></form>'+link("scan",t("다시 스캔","Scan again"))+'</div>';
    const redraw = () => {
      const draft = screen.querySelector("#memo textarea").value;
      draw();
      screen.querySelector("#memo textarea").value = draft;
    };
    const selector = screen.querySelector(".taste-language select");
    selector.value = lang;
    selector.onchange = () => {
      data.reportLanguage = selector.value;
      save();
      redraw();
      screen.querySelector(".taste-language select").focus({preventScroll:true});
    };
    const load = screen.querySelector("#load-taste");
    if (load) load.onclick = async () => {
      const feedback = screen.querySelector("#taste-status");
      load.disabled = true;
      feedback.textContent = t("일반적인 조리법을 기준으로 분석하고 있어요…","Preparing tasting notes…");
      try {
        const res = await fetch("/api/taste?" + new URLSearchParams({name:d.name,lang}), {method:"POST"});
        const result = await res.json();
        if (!res.ok) throw Error(t(result.error,"Analysis is unavailable. Please try again later."));
        if (!result.guide && !result.texture && !result.scores) throw Error(t("이 음식의 맛을 추정하기 어려워요.","There is too little information about this dish."));
        (d.reports ||= {})[lang] = result;
        d.reportScores ||= legacy?.scores || result.scores;
        if (currentDish !== d) return;
        sessionStorage.setItem("manna.report", JSON.stringify(d));
        if (load.isConnected) redraw();
      } catch (error) {
        feedback.textContent = error.message;
        load.disabled = false;
      }
    };
    mountNote(screen.querySelector("#memo"),{key:"dish"+d.name,title:d.name,data,save,esc,en});
  } else {
    location.replace("#home");
  }
}
const won = value => value.toLocaleString("ko-KR") + "원";

function drawOrder(scan, ticket, group = null, present = false) {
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
    if (!scan.ticketOptions) {
      scan.ticketOptions={service:data.profile.service || "",message:"",allergies:[]};
      save();
    }
    const opts=scan.ticketOptions;
    const lines=selected.map(row=>'<li><div><b>'+esc(row.name)+'</b><small>'+
      (row.price==null?"단가 확인 필요":won(row.price)+" × "+row.count)+'</small></div><div><strong>'+row.count+'개</strong><small>'+
      (row.price==null?"금액 미확정":won(row.price*row.count))+'</small></div></li>').join("");
    const orderBody='<ul class="ticket-lines">'+lines+'</ul>'+footer;
    if(!count){screen.innerHTML=link("order/"+key,"‹ 메뉴 담기")+"<h1>주문서</h1><p>담은 메뉴가 없어요.</p>";return;}
    if(present){
      screen.innerHTML=link("ticket/"+key,"‹ 주문서 편집")+'<article class="staff-ticket"><h1>이렇게 주문할게요</h1>'+
        (opts.service?'<h2>'+esc(opts.service)+'</h2>':'')+orderBody+
        (opts.message?'<h2>요청 사항</h2><p>'+esc(opts.message)+'</p>':'')+
        (opts.allergies.length?'<h2>알레르기 확인 부탁드려요</h2><p>'+opts.allergies.map(esc).join(", ")+'</p>':'')+'</article>';
      return;
    }
    const allergies=opts.allergies.length ? opts.allergies : data.profile.allergy || [];
    screen.innerHTML=link("order/"+key,"‹ 메뉴·수량 수정")+'<h1>주문서 확인</h1>'+orderBody+
      '<form class="personal-form ticket-form"><label>식사 방식<select name="service"><option value="">선택하지 않음</option><option>매장</option><option>포장</option></select></label>'+
      '<label>직원에게 전할 요청<textarea name="message" maxlength="220" placeholder="예: 소스는 따로 주세요.">'+esc(opts.message)+'</textarea></label>'+
      (allergies.length || opts.allergies.length ? '<label><input type="checkbox" name="allergies"> 주문서에 알레르기 표시 · '+esc(allergies.join(", "))+'</label>':'')+
      '<button class="solid">직원에게 크게 보여주기</button></form>';
    const form=screen.querySelector("form");
    form.elements.service.value=opts.service;
    if(form.elements.allergies) form.elements.allergies.checked=opts.allergies.length>0;
    form.oninput=()=>{
      opts.service=form.elements.service.value;
      opts.message=form.elements.message.value;
      opts.allergies=form.elements.allergies?.checked ? [...allergies] : [];
      save();
    };
    form.onsubmit=e=>{e.preventDefault();location.hash="present/"+key;};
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
        (hasPreview(key)?'<button class="crop-open" data-crop="'+id+'" aria-label="'+esc(row.name)+' 사진 영역 수정">영역 수정</button>':'')+'</div><div class="dish-info"><h2>'+esc(row.name)+'</h2><p>'+esc(row.dish.description || row.dish.english)+'</p><strong>'+
        (row.price==null ? "가격 확인 필요" : won(row.price))+'</strong><div class="dish-actions"><button data-dish="'+id+'">맛 리포트</button>'+
        '<div class="stepper"><button data-step="-1" data-index="'+id+'" aria-label="'+esc(row.name)+' 수량 줄이기" '+(!row.count?"disabled":"")+'>−</button><output>'+
        row.count+'</output><button data-step="1" data-index="'+id+'" aria-label="'+esc(row.name)+' 수량 늘리기" '+(row.count>=99?"disabled":"")+'>+</button></div></div></div>'+
        '<details><summary>이름·가격 수정</summary><form data-edit="'+id+'"><label>메뉴 이름<input name="name" maxlength="120" required value="'+esc(row.name)+
        '"></label><label>가격(원)<input name="price" type="number" min="0" max="99999999" step="1" value="'+(row.price??"")+'" placeholder="가격 미확인"></label><button>저장</button></form></details></article>';
    }).join("")+'</div>'+(scan.text ? '<details><summary>인식된 원문</summary><pre>'+esc(scan.text)+'</pre></details>' : '')+
    '<div class="order-dock">'+footer+(count ? link("ticket/"+key,"주문서 보기") : '<button disabled>메뉴를 담아주세요</button>')+'</div>';
  screen.querySelectorAll("[data-crop]").forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.crop);
    editCrop(key,i,scan.items[i].photoBox,box=>{
      scan.items[i].photoBox=box;save();drawOrder(scan,false,group);
    });
  });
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

const dietaryEnglish = {
  "비건":"Vegan","프루테리언":"Fruitarian","락토":"Lacto-vegetarian","오보":"Ovo-vegetarian","락토 오보":"Lacto-ovo vegetarian","폴로":"Pollotarian","페스코":"Pescatarian","플렉시테리언":"Flexitarian","선택 없음":"No preference","할랄":"Halal","소고기 제외":"No beef","돼지고기 제외":"No pork","동물성 식품 제외":"No animal products",
  "콩":"Soy","우유":"Milk","계란":"Egg","달걀":"Egg","게":"Crab","새우":"Shrimp","조개류":"Shellfish","조개":"Clams","굴":"Oysters","홍합":"Mussels","땅콩":"Peanuts","아몬드":"Almonds","밀":"Wheat","메밀":"Buckwheat","호두":"Walnuts","참깨":"Sesame","생선":"Fish","소고기":"Beef","돼지고기":"Pork","닭고기":"Chicken","멸치":"Anchovies","오징어":"Squid","치즈":"Cheese","버터":"Butter"
};
function ingredientReview(dish,en=false) {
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
    ? '<p class="ingredient-note">' + (en ? 'Ingredients to check · ' : '대표 재료 중 확인할 항목 · ') +
        found.map(v=>esc(en ? dietaryEnglish[v] || v : v)).join(", ") +
        "</p>"
    : "";
}
function preferenceText(en=false) {
  const p = data.profile;
  const display = v => en ? dietaryEnglish[v] || v : v;
  return (
    [
      p.country,
      display(p.diet),
      ...(p.faith || []).map(display),
      ...(p.allergy || []).map(v => display(v) + (en ? " allergy" : " 알레르기")),
    ]
      .filter(Boolean)
      .map(esc)
      .join(" · ") || (en ? "No preferences saved." : "등록한 식습관이 없어요.")
  );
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
  rememberPreview(recordKey(scan),e.detail.preview);
  rememberMenuPhotos(recordKey(scan),e.detail.photos);
  data.scans.unshift(scan);
  const orderLink = document.querySelector("#start-order");
  orderLink.href = "#order/" + recordKey(scan);
  orderLink.hidden = false;
  data.scans = data.scans.slice(0, 30);
  save();
  if (!e.detail.foodMode && location.hash === "#scan") location.hash = "record/" + recordKey(scan);
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && ["home","stories","profile","article"].includes(location.hash.slice(1).split("/")[0])) refreshStories();
});
window.addEventListener("hashchange", () => {
  draw();
  window.scrollTo(0, 0);
});
draw();
