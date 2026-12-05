const tracks = [
  {id:"spicy", title:"한국 매운맛 챌린지", intro:"고추장 양념부터 얼큰한 국물까지, 서로 다른 매운맛을 만나 보세요.", missions:[
    ["떡볶이","쫄깃한 떡을 먹고 단맛과 매운맛 중 어느 쪽이 먼저 느껴지는지 살펴보세요."],
    ["김치찌개","국물을 한 숟갈 맛보고 김치의 신맛과 매운맛을 구분해 보세요."],
    ["닭볶음탕","양념이 밴 감자와 닭고기를 각각 맛보세요."],
    ["비빔냉면","차가운 면에 비빔장을 조금씩 섞어 나에게 맞는 양을 찾아보세요."],
    ["아귀찜","부드러운 생선살과 아삭한 콩나물을 한입씩 비교해 보세요."],
  ]},
  {id:"heritage", title:"한국 전통음식 챌린지", intro:"비비고, 부치고, 끓이는 한식의 조리법을 한 접시씩 경험해 보세요.", missions:[
    ["비빔밥","나물을 먼저 맛본 다음 밥과 함께 비벼 맛의 차이를 느껴보세요."],
    ["감자전","바삭한 가장자리와 부드러운 가운데를 비교해 보세요."],
    ["불고기","얇은 고기에 밴 간장 양념의 단맛과 짠맛을 찾아보세요."],
    ["된장찌개","국물을 한 숟갈 맛보고 발효 콩의 구수한 향을 느껴보세요."],
    ["잡채","당면의 탄력과 함께 볶은 채소의 식감을 비교해 보세요."],
  ]},
];
const total = tracks.reduce((n,t) => n + t.missions.length, 0);
const href = id => "#challenge/" + id;
const art = name => '<img alt="" src="/challenge/' + name + '.webp">';
const back = '<a class="quest-back" href="#challenge">‹ 챌린지 홈</a>';
const tier = score => score >= 8 ? "골드" : score >= 4 ? "실버" : "브론즈";
const nextTier = score => score < 4 ? '실버까지 ' + (4-score) + '개' :
  score < 8 ? '골드까지 ' + (8-score) + '개' : score < total ? '전체 완주까지 ' + (total-score) + '개' : '모든 도전 완료';
const count = (track,done) => track.missions.filter(([name]) => done.includes(name)).length;

export function renderChallenges(screen, route, data, save, esc) {
  const done = data.done;
  const track = tracks.find(t => t.id === route);
  if (route === "ranking") return ranking(screen,data,save,esc);
  if (track) return detail(screen,track,data,save,esc);
  const score = done.length;
  screen.innerHTML = '<div class="quests"><section class="quest-hero"><div class="quest-heading"><h1>나의 챌린지 현황</h1><strong>' +
    score + ' / '+total+'</strong></div><p>먹어본 음식을 기록하고 나의 한식 지도를 채워보세요.</p><div class="quest-tracks">' +
    tracks.map(t => {
      const n = count(t,done);
      return '<a href="'+href(t.id)+'" class="quest-track"><div><strong>'+t.title+'</strong><span>'+n+'/5 ›</span></div>' +
        '<div class="quest-steps" aria-hidden="true">'+t.missions.map(([name],i) =>
          '<span class="'+(done.includes(name) ? 'finished' : '')+'"><b>'+(done.includes(name) ? '✓' : i+1)+'</b><small>'+name+'</small></span>').join("")+'</div></a>';
    }).join("")+'</div><div class="quest-tip"><p><b>도전 팁</b>먹어본 음식부터 기록하세요. 두 챌린지 모두 원하는 순서로 도전할 수 있어요.</p>'+art("mascot")+
    '</div></section><div class="quest-tiles"><div><small>나의 랭크</small>'+art("medal")+'<strong>'+tier(score)+'</strong><small>'+nextTier(score)+'</small></div>'+
    '<a href="'+href("ranking")+'"><small>공개 랭킹</small>'+art("people")+'<strong>랭킹 보기 ›</strong><small>내 기록 공유하기</small></a></div></div>';
}

function detail(screen, track, data, save, esc) {
  const n = count(track,data.done);
  const stamp = data.challengeDates || {};
  screen.innerHTML = '<div class="quests">'+back+'<section class="quest-hero"><h1>'+track.title+'</h1><p>'+track.intro+
    '</p><label class="quest-count">'+(n === 5 ? "챌린지 완주" : "완료한 도전")+' <b>'+n+' / 5</b><progress value="'+n+'" max="5"></progress></label></section>'+
    '<ul class="quest-missions">'+track.missions.map(([name,tip],i) => {
      const checked = data.done.includes(name);
      const date = stamp[name] ? new Date(stamp[name]) : null;
      const dateText = date && Number.isFinite(date.getTime()) ? date.toLocaleDateString("ko-KR") : "";
      return '<li class="'+(checked ? 'is-done' : '')+'"><span class="quest-number" aria-hidden="true">'+(checked ? '✓' : i+1)+'</span><div><h2>'+name+
        '</h2><p>'+tip+'</p><button type="button" data-mission="'+i+'" aria-label="'+name+' 먹어봤어요" aria-pressed="'+checked+
        '">'+(checked ? '✓ 완료 · 취소하기' : '먹어봤어요')+'</button>'+(checked && dateText ? '<small>'+esc(dateText)+' 기록</small>' : '')+'</div></li>';
    }).join("")+'</ul><p class="quest-feedback" role="status"></p></div>';
  screen.querySelectorAll("[data-mission]").forEach(button => {
    button.onclick = () => {
      const i = Number(button.dataset.mission);
      const [name] = track.missions[i];
      const had = data.done.includes(name);
      data.challengeDates ||= {};
      if (had) {
        data.done = data.done.filter(v => v !== name);
        delete data.challengeDates[name];
      } else {
        data.done.push(name);
        data.challengeDates[name] = new Date().toISOString();
      }
      save();
      detail(screen,track,data,save,esc);
      screen.querySelector('[data-mission="'+i+'"]').focus({preventScroll:true});
      screen.querySelector(".quest-feedback").textContent = had ? name+" 기록을 취소했어요." :
        count(track,data.done) === 5 ? track.title+"를 완주했어요!" : name+" 도전을 기록했어요.";
    };
  });
}

function ranking(screen,data,save,esc) {
  screen.innerHTML = '<div class="quests">'+back+'<h1>챌린지 랭킹</h1><section class="quest-share"><h2>내 기록 공유</h2><p>'+
    tier(data.done.length)+' · 먹어본 음식 '+data.done.length+' / '+total+'</p><form><label>공개할 별명<input name="nickname" maxlength="24" required value="'+
    esc(data.nickname)+'"></label><button class="quest-primary">랭킹에 공유하기</button></form><p role="status"></p></section>'+
    '<div class="quest-heading"><h2>공개 순위</h2><button type="button" id="refresh-rank">새로고침</button></div><ol class="quest-board" aria-live="polite"></ol></div>';
  const board = screen.querySelector("ol");
  const form = screen.querySelector("form");
  const message = screen.querySelector('[role="status"]');
  const refresh = screen.querySelector("#refresh-rank");
  const submit = form.querySelector("button");
  const nickname = form.elements.nickname;
  function show(rows) {
    let rank = 0;
    board.innerHTML = rows.map((row,i) => {
      if (!i || rows[i-1].score !== row.score) rank = i+1;
      return '<li><b>'+rank+'위</b><span>'+esc(row.name)+'</span><strong>'+row.score+' / '+total+'</strong></li>';
    }).join("") || '<li>아직 공유된 기록이 없어요.</li>';
  }
  let busy = false;
  function controls() {
    refresh.disabled = busy;
    submit.disabled = busy || !nickname.value.trim();
  }
  async function request(share) {
    busy = true;
    controls();
    message.textContent = share ? "기록을 공유하고 있어요…" : "순위를 불러오는 중…";
    try {
      let options;
      if (share) {
        data.nickname = nickname.value.trim();
        data.token ||= Array.from(crypto.getRandomValues(new Uint8Array(24)), n => n.toString(16).padStart(2,"0")).join("");
        save();
        options = {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:data.token,name:data.nickname,score:data.done.length})};
      }
      const res = await fetch("/api/ranking",options);
      if (!res.ok) throw Error();
      show(await res.json());
      message.textContent = share ? "별명과 현재 기록을 랭킹에 공유했어요." : "";
    } catch {
      message.textContent = share ? "기록 공유에 실패했어요. 다시 시도해 주세요." : "순위를 불러오지 못했어요. 새로고침해 주세요.";
    } finally {
      busy = false;
      controls();
    }
  }
  nickname.oninput = controls;
  refresh.onclick = () => request(false);
  form.onsubmit = e => { e.preventDefault(); if (!submit.disabled) request(true); };
  request(false);
}
