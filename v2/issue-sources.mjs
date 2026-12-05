// Only publisher-provided URLs are attached to an edition.
const feeds = ["economy","industry","local"];
const food = /식품|음식|먹거리|식량|외식|농산물|수산물|축산물|김치|한식|라면|커피|설탕|우유|쌀값|빵집|카페|제과|과일|식재료|채소|딸기|수확|급식|음료|맥주|제철/;
const plain = s => String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g," ").trim();
const tag = (s,key) => plain(s.match(new RegExp("<"+key+">([\\s\\S]*?)</"+key+">","i"))?.[1]);
export async function todaysNews(date) {
  const chunks = await Promise.allSettled(feeds.map(async feed => {
    const r = await fetch("https://www.yna.co.kr/rss/"+feed+".xml",{signal:AbortSignal.timeout(12000)});
    if (!r.ok) throw Error("News feed unavailable");
    return [...(await r.text()).matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m=>{
      const s=m[1],time=Date.parse(tag(s,"pubDate"));
      if (!Number.isFinite(time) || new Date(time+32400000).toISOString().slice(0,10)!==date) return null;
      const title=tag(s,"title"),url=tag(s,"link");
      if (!food.test(title) || !/^https:\/\/www\.yna\.co\.kr\/view\/[A-Za-z0-9]+$/.test(url)) return null;
      return {title,url,summary:tag(s,"description").slice(0,600),publisher:"연합뉴스",date};
    }).filter(Boolean);
  }));
  const byUrl = new Map();
  for (const result of chunks) if (result.status==="fulfilled") for (const item of result.value) byUrl.set(item.url,item);
  return [...byUrl.values()].slice(0,16);
}

export async function photoFor(query,used) {
  const params = new URLSearchParams({action:"query",format:"json",generator:"search",gsrnamespace:"6",
    gsrsearch:query+" filetype:bitmap",gsrlimit:"12",prop:"imageinfo",iiprop:"url|mime|extmetadata",iiurlwidth:"640",
    iiextmetadatafilter:"Artist|LicenseShortName|LicenseUrl"});
  const r=await fetch("https://commons.wikimedia.org/w/api.php?"+params,{headers:{"User-Agent":"MANNA/2.0 (https://github.com/ownstj/MANNA)"},signal:AbortSignal.timeout(16000)});
  if (!r.ok) throw Error("Photo search unavailable");
  const pages=Object.values((await r.json()).query?.pages || {}).sort((a,b)=>a.index-b.index);
  for (const page of pages) {
    const info=page.imageinfo?.[0],meta=info?.extmetadata;
    const license=plain(meta?.LicenseShortName?.value),author=plain(meta?.Artist?.value);
    if (!info || info.mime!=="image/jpeg" || !/^https:\/\/upload\.wikimedia\.org\//.test(info.thumburl || "") ||
        !/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(info.descriptionurl || "") ||
        !/^(public domain|cc0|cc by(?:-sa)? [\d.]+)$/i.test(license) || used.has(info.descriptionurl)) continue;
    if (/^cc by/i.test(license) && !author) continue;
    used.add(info.descriptionurl);
    return {url:info.thumburl,source:info.descriptionurl,license,licenseUrl:/^https?:\/\/creativecommons\.org\//.test(meta.LicenseUrl?.value || "") ? meta.LicenseUrl.value : "",author};
  }
  return null;
}
