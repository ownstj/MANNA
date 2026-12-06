const examples = new Map([
  ["두부김치","tofu-kimchi"], ["닭도리탕","braised-chicken"],
  ["닭볶음탕","braised-chicken"], ["감자전","potato-pancake"],
]);
const storageKey = "manna.menu.thumbnails";
let albums = {};
try { albums = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch {}

export function menuPhoto(key,index,name) {
  const cropped = albums[key]?.[index];
  if (typeof cropped === "string" && cropped.startsWith("data:image/jpeg;base64,")) return cropped;
  const example = examples.get(name.replace(/\s/g,""));
  return example ? "/menu/"+example+".webp" : "";
}

export function rememberMenuPhotos(key,photos) {
  if (!photos || !Object.keys(photos).length) return;
  albums[key] = {...albums[key],...photos};
  let serialized = JSON.stringify(albums);
  while (serialized.length > 600000 && Object.keys(albums).length>1) {
    delete albums[Object.keys(albums)[0]];
    serialized = JSON.stringify(albums);
  }
  try { localStorage.setItem(storageKey,serialized); } catch {}
}

// Keep only recent normalized pages in this tab for manual correction.
const previewKey = "manna.menu.previews";
let previews = {};
try { previews = JSON.parse(sessionStorage.getItem(previewKey)) || {}; } catch {}
export function rememberPreview(key,source) {
  if (!source?.startsWith("data:image/jpeg;base64,")) return;
  previews[key]=source;
  while (Object.keys(previews).length>3) delete previews[Object.keys(previews)[0]];
  try {sessionStorage.setItem(previewKey,JSON.stringify(previews));} catch {}
}
export const hasPreview = key => Boolean(previews[key]);

function thumbnail(img,box) {
  if (!Array.isArray(box) || box.length!==4 || !box.every(Number.isFinite)) return null;
  const [top,left,bottom,right]=box.map(n=>Math.min(1,Math.max(0,n/1000)));
  const w=(right-left)*img.naturalWidth, h=(bottom-top)*img.naturalHeight;
  if (Math.min(w,h)<5) return null;
  const scale=Math.min(1,240/Math.max(w,h));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
  canvas.getContext("2d").drawImage(img,left*img.naturalWidth,top*img.naturalHeight,w,h,0,0,canvas.width,canvas.height);
  return canvas.toDataURL("image/jpeg",0.78);
}

export async function cropMenuPhotos(file,items) {
  const matched=items.map((item,i)=>({box:item.photoBox,i})).filter(item=>item.box).slice(0,24);
  if (!matched.length) return {};
  const blob=typeof file!=="string";
  const src=blob ? URL.createObjectURL(file) : file;
  try {
    const img=new Image();img.src=src;await img.decode();
    return Object.fromEntries(matched.map(({box,i})=>[i,thumbnail(img,box)]).filter(([,v])=>v));
  } catch { return {}; }
  finally { if (blob) URL.revokeObjectURL(src); }
}

export function editCrop(key,index,box,onSave) {
  const dialog=document.createElement("dialog");
  dialog.className="crop-editor";
  dialog.setAttribute("aria-label","음식 사진 영역 수정");
  dialog.innerHTML='<h2>음식 사진 영역 수정</h2><p>메뉴판에서 사진의 두 모서리를 차례로 누르거나 아래 범위를 조절하세요.</p><div class="crop-page"><img alt="촬영한 메뉴판"><i></i></div><div class="crop-sliders"></div><p role="status"></p><button type="button" class="crop-cancel">취소</button> <button type="button" class="crop-save">사진 적용</button>';
  const img=dialog.querySelector("img"),mark=dialog.querySelector("i"),status=dialog.querySelector('[role="status"]');
  let bounds=Array.isArray(box)?[...box]:[200,200,800,800],corner=null;
  const sliders=["위","왼쪽","아래","오른쪽"].map((name,i)=>{
    const label=document.createElement("label");label.textContent=name;
    const input=document.createElement("input");input.type="range";input.min=0;input.max=1000;
    label.append(input);dialog.querySelector(".crop-sliders").append(label);
    input.oninput=()=>{corner=null;bounds[i]=Number(input.value);paint();};
    return input;
  });
  function paint() {
    bounds.forEach((n,i)=>sliders[i].value=n);
    mark.style.inset=[bounds[0],1000-bounds[3],1000-bounds[2],bounds[1]].map(n=>n/10+"%").join(" ");
    const valid=bounds[2]>bounds[0] && bounds[3]>bounds[1];
    dialog.querySelector(".crop-save").disabled=!valid || !img.naturalWidth || Boolean(corner);
    status.textContent=corner?"반대쪽 모서리를 선택하세요.":valid?"":"영역의 위·아래와 좌·우 범위를 확인해 주세요.";
  }
  img.onclick=e=>{
    const r=img.getBoundingClientRect(), x=Math.round((e.clientX-r.left)*1000/r.width),y=Math.round((e.clientY-r.top)*1000/r.height);
    if (!corner) corner=[y,x];
    else {bounds=[Math.min(y,corner[0]),Math.min(x,corner[1]),Math.max(y,corner[0]),Math.max(x,corner[1])];corner=null;}
    paint();
  };
  img.onload=paint;img.src=previews[key];paint();
  dialog.querySelector(".crop-cancel").onclick=()=>dialog.close();
  dialog.querySelector(".crop-save").onclick=()=>{
    const photo=thumbnail(img,bounds);
    if(!photo){status.textContent="조금 더 넓은 영역을 선택하세요.";return;}
    rememberMenuPhotos(key,{[index]:photo});dialog.close();onSave(bounds);
  };
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);dialog.showModal();
}
