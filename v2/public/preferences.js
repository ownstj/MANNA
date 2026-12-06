const diets = [
  ["선택 없음","특정 채식 유형을 따르지 않아요."],["비건","동물성 식품을 먹지 않아요."],
  ["프루테리언","과일·견과·씨앗 위주로 먹어요."],["락토","유제품을 먹는 채식이에요."],
  ["오보","달걀을 먹는 채식이에요."],["락토 오보","달걀과 유제품을 먹어요."],
  ["페스코","생선과 해산물도 먹어요."],["폴로","가금류도 먹어요."],
  ["플렉시테리언","채식 위주로 먹고 가끔 육류도 먹어요."],
];
const steps = [
  {key:"diet", title:"채식의 정도를 선택하세요", subtitle:"What’s your vegetarian type?", choices:diets},
  {key:"faith", title:"식사할 때 지키는 기준이 있나요?", subtitle:"Dietary and religious preferences", choices:["할랄","소고기 제외","돼지고기 제외","동물성 식품 제외"].map(v=>[v])},
  {key:"allergy", title:"어떤 알레르기가 있나요?", subtitle:"Food allergies", choices:["우유","계란","콩","게","새우","조개류","땅콩","아몬드","밀","메밀","호두","참깨","생선"].map(v=>[v])},
];
export function preferences(screen, profile, onSave, escape, section) {
  const single = steps.findIndex(s=>s.key===section);
  const draft = {...profile, diet:profile.diet || "선택 없음", faith:[...(profile.faith || [])], allergy:[...(profile.allergy || [])]};
  function drawStep(i) {
    const step = steps[i];
    const multi = step.key !== "diet";
    const choices = multi ? [["선택 없음"], ...step.choices] : step.choices;
    screen.innerHTML = '<form class="prefs-flow"><div class="pref-top"><button type="button" id="pref-back">‹ 이전</button><span>식습관 설정 · '+(single>=0 ? '수정' : (i+1)+' / 3')+'</span></div>'+
      '<progress max="3" value="'+(i+1)+'" aria-label="식습관 설정 단계"></progress><h1 tabindex="-1">'+step.title+'</h1><p lang="en">'+step.subtitle+
      '</p><fieldset><legend>'+(multi ? "해당하는 항목을 모두 선택하세요" : "한 가지를 선택하세요")+'</legend>'+
      choices.map(([value,hint]) => '<label class="pref-option"><input type="'+(multi ? "checkbox" : "radio")+'" name="option" value="'+value+'"><span><b>'+value+
        '</b>'+(hint ? '<small>'+hint+'</small>' : '')+'</span><i aria-hidden="true">✓</i></label>').join("")+
      '</fieldset>'+(i===2 ? '<label class="country-label">국가·지역 (선택)<input name="country" maxlength="60" value="'+escape(draft.country)+'"></label>' : '')+
      '<div class="pref-bottom"><button class="solid">'+(single>=0 || i===2 ? "설정 저장" : "다음으로")+'</button></div></form>';
    const form = screen.querySelector("form");
    const inputs = [...form.querySelectorAll('[name="option"]')];
    const sync = () => inputs.forEach(el => {
      el.checked = multi ? el.value==="선택 없음" ? !draft[step.key].length : draft[step.key].includes(el.value) : draft.diet===el.value;
    });
    sync();
    form.onchange = e => {
      const el = e.target;
      if (el.name!=="option") return;
      if (!multi) draft.diet = el.value;
      else if (el.value==="선택 없음") draft[step.key] = [];
      else draft[step.key] = inputs.filter(x=>x.checked && x.value!=="선택 없음").map(x=>x.value);
      sync();
    };
    function move(next) {
      if (form.elements.country) draft.country = form.elements.country.value.trim();
      if (single>=0 && next<i) {location.hash="profile";return;}
      if (single>=0 || next===3) return onSave({...draft,ready:true});
      if (next<0) { location.hash = profile.ready ? "profile" : "welcome"; return; }
      drawStep(next);
      window.scrollTo(0,0);
      screen.querySelector("h1").focus({preventScroll:true});
    }
    form.querySelector("#pref-back").onclick=()=>move(i-1);
    form.onsubmit=e=>{e.preventDefault();move(i+1);};
  }
  drawStep(single>=0 ? single : 0);
}
