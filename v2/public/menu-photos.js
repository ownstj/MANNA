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
  albums[key] = photos;
  let serialized = JSON.stringify(albums);
  while (serialized.length > 600000 && Object.keys(albums).length>1) {
    delete albums[Object.keys(albums)[0]];
    serialized = JSON.stringify(albums);
  }
  try { localStorage.setItem(storageKey,serialized); } catch {}
}

export async function cropMenuPhotos(file,items) {
  const matched = items.map((item,i)=>({box:item.photoBox,i})).filter(item=>item.box).slice(0,24);
  if (!matched.length) return {};
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width=144; canvas.height=144;
    const ctx = canvas.getContext("2d");
    const photos = {};
    for (const {box,i} of matched) {
      const [top,left,bottom,right] = box.map(n=>n/1000);
      const w=(right-left)*img.naturalWidth, h=(bottom-top)*img.naturalHeight;
      const side = Math.min(w,h);
      if (side<8) continue;
      ctx.drawImage(img,left*img.naturalWidth+(w-side)/2,top*img.naturalHeight+(h-side)/2,side,side,0,0,144,144);
      photos[i] = canvas.toDataURL("image/jpeg",0.68);
    }
    return photos;
  } catch { return {}; }
  finally { URL.revokeObjectURL(url); }
}
