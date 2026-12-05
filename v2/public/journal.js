const drafts = new Map();
const options = {
  dish:[["again","다시 먹고 싶어요","Would order again"],["first","처음 먹어봤어요","First time"],["share","추천하고 싶어요","Would recommend"]],
  story:[["learned","새로 알았어요","Learned something"],["try","먹어보고 싶어요","Want to try"],["remember","기억하고 싶어요","Worth remembering"]],
};
const kind = key => key.startsWith("dish") ? "dish" : "story";
function stored(data,key) {
  return {text:data.notes[key] || "", rating:0, tags:[], ...data.noteDetails?.[key]};
}
export function noteKeys(data) {
  return [...new Set([...Object.keys(data.notes),...Object.keys(data.noteDetails || {})])].filter(key=>{
    const n=stored(data,key);
    return n.text.trim() || n.rating || n.tags.length;
  }).sort((a,b)=>(data.noteDetails?.[b]?.updated || 0)-(data.noteDetails?.[a]?.updated || 0));
}
function dateLabel(timestamp,en) {
  return new Intl.DateTimeFormat(en?"en-US":"ko-KR",{year:"numeric",month:"short",day:"numeric"}).format(timestamp);
}
export function mountNote(root,{key,title,data,save,esc,en,onChange}) {
  const tr=(ko,eng)=>en?eng:ko;
  const type=kind(key), saved=stored(data,key);
  const draft=drafts.get(key) || {...saved,tags:[...saved.tags]};
  const exists=Boolean(saved.text.trim() || saved.rating || saved.tags.length);
  const isDish=type==="dish";
  root.innerHTML='<header class="note-heading"><h2>'+ (isDish?tr("내 시식 기록","My tasting notes"):tr("내 감상","My reading notes"))+'</h2>'+
    (saved.updated?'<small>'+dateLabel(saved.updated,en)+'</small>':'')+'</header>'+
    (isDish?'<fieldset><legend>'+tr("내 별점","My rating")+'</legend><div class="note-stars">'+
      [1,2,3,4,5].map(n=>'<button type="button" data-rating="'+n+'" aria-label="'+n+tr("점"," out of 5")+'">★</button>').join("")+'<output></output></div></fieldset>':'')+
    '<fieldset><legend>'+tr("한 줄 반응","Quick reactions")+'</legend><div class="note-tags">'+options[type].map(([value,ko,eng])=>
      '<button type="button" data-tag="'+value+'">'+tr(ko,eng)+'</button>').join("")+'</div></fieldset>'+
    '<label class="note-label">'+tr("메모","Note")+'<textarea maxlength="500" placeholder="'+
      (isDish?tr("첫입의 맛, 식감, 다음에 주문할 때 기억할 점","First bite, texture, or a tip for next time"):tr("기억에 남은 내용이나 궁금해진 점","What stood out or left you curious?"))+'">'+esc(draft.text)+'</textarea></label>'+
    '<div class="note-footer"><small class="note-count"></small><button class="solid" type="submit">'+tr("기록 저장","Save note")+'</button></div>'+
    '<div class="note-message" role="status"></div>'+(exists?'<button type="button" class="note-delete">'+tr("기록 삭제","Delete note")+'</button>':'');
  const message=root.querySelector(".note-message");
  function paint() {
    for (const b of root.querySelectorAll("[data-rating]")) {
      const n=Number(b.dataset.rating);
      b.classList.toggle("filled",n<=draft.rating);
      b.setAttribute("aria-pressed",String(n===draft.rating));
    }
    const output=root.querySelector("output");
    if(output) output.textContent=draft.rating?draft.rating+" / 5":"";
    for (const b of root.querySelectorAll("[data-tag]")) b.setAttribute("aria-pressed",String(draft.tags.includes(b.dataset.tag)));
    root.querySelector(".note-count").textContent=draft.text.length+" / 500";
    root.querySelector('[type="submit"]').disabled=!(draft.text.trim() || draft.rating || draft.tags.length);
  }
  function changed() { drafts.set(key,draft);message.textContent="";paint(); }
  root.querySelector("textarea").oninput=e=>{draft.text=e.target.value;changed();};
  root.querySelectorAll("[data-rating]").forEach(b=>b.onclick=()=>{
    const n=Number(b.dataset.rating);draft.rating=draft.rating===n?0:n;changed();
  });
  root.querySelectorAll("[data-tag]").forEach(b=>b.onclick=()=>{
    const value=b.dataset.tag;
    draft.tags=draft.tags.includes(value)?draft.tags.filter(v=>v!==value):[...draft.tags,value];changed();
  });
  function refresh(status) {
    drafts.delete(key);
    if(onChange) {onChange(status);return;}
    mountNote(root,{key,title,data,save,esc,en});
    root.querySelector(".note-message").textContent=status;
  }
  root.onsubmit=e=>{
    e.preventDefault();
    data.notes[key]=draft.text.trim();
    (data.noteDetails ||= {})[key]={title,rating:draft.rating,tags:draft.tags,updated:Date.now()};
    save();refresh(tr("저장했어요.","Saved."));
  };
  const remove=root.querySelector(".note-delete");
  if(remove) remove.onclick=()=>{
    if(!window.confirm(tr("이 기록을 삭제할까요?","Delete this note?"))) return;
    delete data.notes[key]; delete (data.noteDetails || {})[key];save();refresh(tr("삭제했어요.","Deleted."));
  };
  paint();
}

export function showJournal(screen,{data,save,esc,en,titleFor},filter="all",editing=null,status="") {
  const tr=(ko,eng)=>en?eng:ko;
  const keys=noteKeys(data).filter(k=>filter==="all" || kind(k)===filter);
  const render=(f,e=null,msg="")=>showJournal(screen,{data,save,esc,en,titleFor},f,e,msg);
  screen.innerHTML='<a class="action" href="#profile">'+tr("‹ 내 프로필","‹ Profile")+'</a><h1>'+tr("나의 기록장","My journal")+'</h1>'+
    '<div class="note-tags">'+[["all","전체","All"],["dish","시식 기록","Tasting"],["story","카드뉴스 감상","Reading"]].map(([id,ko,eng])=>
      '<button data-filter="'+id+'" aria-pressed="'+(id===filter)+'">'+tr(ko,eng)+'</button>').join("")+'</div><div role="status">'+esc(status)+'</div>'+
    keys.map((key,i)=>{
      const n=stored(data,key);
      const labels=options[kind(key)].filter(([id])=>n.tags.includes(id)).map(o=>o[en?2:1]);
      return '<article class="journal-entry"><small>'+(kind(key)==="dish"?tr("시식 기록","Tasting"):tr("카드뉴스 감상","Reading"))+
        (n.updated?" · "+dateLabel(n.updated,en):"")+'</small><h2>'+esc(titleFor(key))+'</h2>'+
        (n.rating?'<b>★ '+n.rating+' / 5</b> ':'')+esc(labels.join(" · "))+(n.text?'<p>'+esc(n.text)+'</p>':'')+
        '<button data-edit="'+i+'">'+(editing===key?tr("닫기","Close"):tr("수정","Edit"))+'</button>'+
        (editing===key?'<form id="memo" class="note-card"></form>':'')+'</article>';
    }).join("")+(keys.length?'':'<p>'+tr("아직 기록이 없어요. 음식 리포트나 카드뉴스에서 첫 기록을 남겨보세요.","Add your first note in a taste report or a food story.")+'</p>');
  screen.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>render(b.dataset.filter));
  screen.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>render(filter,editing===keys[b.dataset.edit]?null:keys[b.dataset.edit]));
  const form=screen.querySelector("#memo");
  if(form) mountNote(form,{key:editing,title:titleFor(editing),data,save,esc,en,onChange:msg=>render(filter,null,msg)});
}
