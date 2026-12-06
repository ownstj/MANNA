import {cropMenuPhotos} from "./menu-photos.js";
const preview = document.querySelector("#preview");
const status = document.querySelector("#status");
const results = document.querySelector("#results");
const items = document.querySelector("#items");
const categories = document.querySelector("#categories");
const currency = new Intl.NumberFormat("en-KR", {
  style: "currency",
  currency: "KRW",
});
const inputs = [...document.querySelectorAll("input[type=file]")];
let previewUrl;
let foodMode = false;
let catalog = [];
let vision = false;
const searchInput = document.querySelector("#query");
const clearQuery = document.querySelector("#clear-query");
const allFoods = document.querySelector("#all-foods");
const matchCount = document.querySelector("#match-count");
let expanded = false;
let catalogReady = false;
const normalizeName = value => value.toLowerCase().normalize("NFC").replace(/\s+/g,"");
function findFoods() {
  const query = normalizeName(searchInput.value);
  const matches = document.querySelector("#matches");
  matches.replaceChildren();
  clearQuery.hidden = !searchInput.value;
  allFoods.hidden = true;
  if (!catalogReady) return;
  const foods = catalog.filter(d => [d.name,d.english].some(name => normalizeName(name || "").includes(query)));
  const visible = query || expanded ? foods : foods.slice(0,3);
  matchCount.textContent = query ? "검색 결과 " + foods.length + "개" : "등록된 음식 " + foods.length + "개";
  for (const dish of visible) {
    const button = element("button", "");
    const names = element("span","");
    names.append(element("strong",dish.name));
    if (dish.english) {
      const translation = element("small",dish.english);
      translation.lang = "en";
      names.append(translation);
    }
    const arrow = element("span","›");
    arrow.setAttribute("aria-hidden","true");
    button.append(names,arrow);
    button.onclick = () => window.dispatchEvent(new CustomEvent("manna-report",{detail:dish}));
    matches.append(button);
  }
  if (!foods.length) matches.append(element("p",query ? "일치하는 음식이 없어요. 이름의 일부로 다시 찾아보세요." : "등록된 음식이 없어요."));
  allFoods.hidden = Boolean(query) || foods.length <= 3;
  allFoods.setAttribute("aria-expanded",String(expanded));
  allFoods.textContent = expanded ? "목록 접기" : "전체 " + foods.length + "개 보기";
}
searchInput.oninput = () => { expanded = false; findFoods(); };
clearQuery.onclick = () => { searchInput.value = ""; searchInput.oninput(); searchInput.focus(); };
allFoods.onclick = () => { expanded = !expanded; findFoods(); };
async function switchMode(food) {
  foodMode = food;
  document
    .querySelector("#foodMode")
    .setAttribute("aria-pressed", String(food));
  document
    .querySelector("#menuMode")
    .setAttribute("aria-pressed", String(!food));
  document.querySelector("#lookup").hidden = !food;
  results.hidden = true;
  preview.hidden = true;
  document.querySelector("#hint").hidden = false;
  document.querySelector("#title").textContent = food
    ? "음식 사진 분석"
    : "메뉴판 스캔";
  document.querySelector("#hint").textContent = food
    ? "음식을 가까이에서 촬영해 주세요."
    : "메뉴 이름과 가격이 함께 보이도록 찍어 주세요.";
  status.textContent = "";
  document.querySelector(".intro").textContent = food
    ? "사진 인식 후보를 확인하거나 이름으로 음식을 찾아보세요."
    : "메뉴판을 찍으면 음식 이름과 가격, 영어 설명을 확인할 수 있어요.";
  document.querySelector(".controls").hidden = food;
  if (!food) return;
  try {
    const response = await fetch("/api/foods");
    if (!response.ok) throw Error();
    const info = await response.json();
    catalog = info.catalog;
    catalogReady = true;
    vision = info.vision;
    if (!foodMode) return;
    document.querySelector(".controls").hidden = !vision;
    status.textContent = vision
      ? "선택한 사진을 연결된 AI 서비스로 보내 분석합니다."
      : "이 서버에서는 음식 이름 검색을 사용할 수 있어요. 사진 인식은 모델 연결 후 열립니다.";
    findFoods();
  } catch {
    status.textContent = "음식 목록을 불러오지 못했어요.";
  }
}
document.querySelector("#foodMode").onclick = () => switchMode(true);
document.querySelector("#menuMode").onclick = () => switchMode(false);

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderMenu(menu, active = null) {
  const groups = [...new Set(menu.map((item) => item.category))];
  categories.replaceChildren();
  if (groups.length > 1) {
    for (const group of [null, ...groups]) {
      const button = element("button", group ?? "All");
      button.setAttribute("aria-pressed", String(active === group));
      button.addEventListener("click", () => {
        renderMenu(menu, group);
        categories.querySelector("[aria-pressed=true]")?.focus();
      });
      categories.append(button);
    }
  }
  items.replaceChildren();
  for (const dish of menu) {
    if (active && dish.category !== active) continue;
    const card = element("li", "");
    const name = element("h3", dish.english || dish.name);
    if (!dish.english) name.lang = "ko";
    card.append(name);
    if (dish.price !== null)
      card.append(element("strong", currency.format(dish.price), "price"));
    if (dish.english) {
      const korean = element("p", dish.name, "original");
      korean.lang = "ko";
      card.append(korean);
    }
    if (dish.description)
      card.append(element("p", dish.description, "description"));
    if (dish.heat) card.append(element("span", dish.heat, "tag"));
    const report = element("button", "음식 리포트");
    report.onclick = () =>
      window.dispatchEvent(new CustomEvent("manna-report", { detail: dish }));
    card.append(report);
    items.append(card);
  }
}

async function scanResult(response, onStage) {
  if (!response.headers.get("content-type")?.includes("application/x-ndjson")) {
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const {value, done} = await reader.read();
      buffer += decoder.decode(value, {stream: !done});
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        const event = JSON.parse(line);
        if (event.result) {
          if (event.status !== 200) throw new Error(event.result.error);
          return event.result;
        }
        onStage(event.stage);
      }
      if (done) throw new Error("연결이 끊겼어요. 다시 스캔해 주세요.");
    }
  } finally {
    reader.releaseLock();
  }
}

for (const input of inputs) {
  input.addEventListener("change", async () => {
    const [photo] = input.files;
    input.value = "";
    if (!photo) return;
    results.hidden = true;
    if (photo.size > 15 * 1024 * 1024) {
      status.textContent = "15 MB 이하의 이미지를 선택해 주세요.";
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(photo);
    preview.onerror = () => {
      preview.hidden = true;
      const hint = document.querySelector("#hint");
      hint.hidden = false;
      hint.textContent = "선택한 파일: " + photo.name;
    };
    preview.src = previewUrl;
    preview.hidden = false;
    document.querySelector("#hint").hidden = true;
    document
      .querySelectorAll("#foodMode,#menuMode")
      .forEach((b) => (b.disabled = true));
    inputs.forEach((control) => {
      control.disabled = true;
    });
    const panel = document.querySelector("#scan-progress");
    const clock = document.querySelector("#scan-clock");
    const bar = panel.querySelector("progress");
    const start = performance.now();
    const seconds = () => Math.floor((performance.now() - start) / 1000);
    const historyKey = "manna.timings." + (foodMode ? "food" : "menu");
    let samples = [];
    try {
      samples = JSON.parse(localStorage.getItem(historyKey) || "[]").filter(Number.isFinite).slice(-5);
    } catch {}
    const sorted = [...samples].sort((a,b) => a-b);
    const estimate = sorted[Math.floor(sorted.length / 2)];
    const tick = () => {
      clock.textContent = seconds() + "초 경과" +
        (samples.length >= 3 ? " · 최근 보통 " + estimate + "초" : "");
    };
    panel.hidden = false;
    bar.value = 0;
    status.textContent = "1/3 · 파일을 서버로 보내는 중";
    tick();
    const timer = setInterval(tick, 500);
    try {
      const response = await fetch(foodMode ? "/api/food-photo" : "/api/scan", {
        method: "POST",
        headers: {Accept:"application/x-ndjson","X-Menu-Preview":foodMode ? "0" : "1"},
        body: photo,
      });
      const result = await scanResult(response, stage => {
        const convert = stage === "convert";
        bar.value = convert ? 1 : 2;
        status.textContent = convert ? "2/3 · 이미지를 변환하는 중" :
          stage === "vision" ? "3/3 · AI가 이미지를 분석하는 중" : "3/3 · 메뉴 글자를 읽는 중";
      });
      bar.value = 3;
      try {
        localStorage.setItem(historyKey, JSON.stringify([...samples, Math.max(1, seconds())].slice(-5)));
      } catch {}
      document.querySelector("#transcript").textContent = result.text;
      document.querySelector("#raw").hidden = !result.text;
      document.querySelector("#start-order").hidden = true;
      renderMenu(result.items);
      if (result.items.length) {
        const photos = foodMode ? {} : await cropMenuPhotos(result.preview || photo,result.items);
        window.dispatchEvent(
          new CustomEvent("manna-scan", {detail:{items:result.items, text:result.text, seconds:seconds(), photos, preview:result.preview, foodMode}}),
        );
      }
      results.hidden = !result.text && result.items.length === 0;
      status.textContent = result.items.length
        ? `${result.engine === "vision" ? "이미지 API" : "문자 인식"}로 ${result.items.length}개 항목을 찾았어요. 이름과 가격을 확인해 주세요.`
        : "No menu items found. Try a closer, brighter photo.";
    } catch (error) {
      status.textContent = error.message || "Try scanning again.";
    } finally {
      clearInterval(timer);
      panel.hidden = true;
      status.textContent += " · " + seconds() + "초 소요";
      document
        .querySelectorAll("#foodMode,#menuMode")
        .forEach((b) => (b.disabled = false));
      inputs.forEach((control) => {
        control.disabled = false;
      });
    }
  });
}
