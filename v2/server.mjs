import { publishedStories, startDailyStories } from "./daily-stories.mjs";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile } from "node:fs/promises";
import { leaderboard } from "./scores.mjs";
import { parseMenu, catalog } from "./menu.mjs";

import { analyzeTaste, normalize, recognize, textConfig, visionConfig } from "./vision.mjs";

const run = promisify(execFile);
const maxBytes = 15 * 1024 * 1024;
const files = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/style.css", ["style.css", "text/css; charset=utf-8"]],
]);
files.set("/mobile.js", ["mobile.js", "text/javascript; charset=utf-8"]);
files.set("/challenge.js", ["challenge.js", "text/javascript; charset=utf-8"]);
for (const name of ["mascot", "medal", "people"]) {
  const asset = "challenge/" + name + ".webp";
  files.set("/" + asset, [asset, "image/webp"]);
}
for (const name of ["preferences", "menu-photos", "journal"]) {
  files.set("/"+name+".js",[name+".js","text/javascript; charset=utf-8"]);
}
for (const name of ["tofu-kimchi","braised-chicken","potato-pancake"]) {
  files.set("/menu/"+name+".webp",["menu/"+name+".webp","image/webp"]);
}
files.set("/taste.js", ["taste.js", "text/javascript; charset=utf-8"]);
const assets = new URL(
  "../../manna-web/public/assets/",
  new URL("./public/", import.meta.url),
);
for (const item of [
  "main/feed.png",
  ...Array.from(
    { length: 6 },
    (_, i) => "main/cardNews/IMG_" + i + (i ? ".jpg" : ".png"),
  ),
  ...["home", "scan", "challenge", "card", "profile"].map(
    (icon) => "icons/" + icon + ".svg",
  ),
]) {
  files.set("/assets/" + item, [
    new URL(item, assets),
    item.endsWith(".svg")
      ? "image/svg+xml"
      : item.endsWith(".png")
        ? "image/png"
        : "image/jpeg",
  ]);
}
let activeScans = 0;
let analyzingTaste = false;
const tasteCache = new Map();

function send(response, status, data) {
  if (response.headersSent) {
    response.end(JSON.stringify({status, result:data}) + "\n");
    return;
  }
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(data));
}

createServer(async (request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  if (request.method === "GET" && path === "/api/stories") {
    try { return send(response,200,await publishedStories()); }
    catch { return send(response,503,{error:"카드뉴스를 불러오지 못했어요."}); }
  }
  if (request.method === "GET" && files.has(path)) {
    const [file, type] = files.get(path);
    response.writeHead(200, {
      "Content-Type": type,
      "X-Content-Type-Options": "nosniff",
    });
    response.end(
      await readFile(
        file instanceof URL
          ? file
          : new URL("./public/" + file, import.meta.url),
      ),
    );
    return;
  }
  if (request.method === "GET" && path === "/api/foods") {
    return send(response, 200, {
      catalog,
      vision: Boolean(visionConfig()),
      textModel: textConfig()?.model ?? null,
      tasteModel: visionConfig()?.model ?? null,
      visionModel: visionConfig()?.model ?? null,
    });
  }
  if (request.method === "POST" && path === "/api/taste") {
    const name = new URL(request.url, "http://localhost").searchParams.get("name")?.trim();
    if (!name || name.length > 500) return send(response, 400, {error:"음식 이름을 확인해 주세요."});
    const lang = new URL(request.url,"http://localhost").searchParams.get("lang") || "ko";
    if (!["ko","en"].includes(lang)) return send(response,400,{error:"Unsupported language"});
    const cacheKey = lang + ":" + name;
    if (tasteCache.has(cacheKey)) return send(response, 200, tasteCache.get(cacheKey));
    const config = visionConfig();
    if (!config) return send(response, 503, {error:"AI 연결 후 상세 분석을 볼 수 있어요."});
    if (analyzingTaste) return send(response, 503, {error:"다른 리포트를 분석 중이에요. 잠시 후 다시 시도해 주세요."});
    analyzingTaste = true;
    try {
      const report = await analyzeTaste(config, name, lang);
      if (tasteCache.size >= 250) tasteCache.delete(tasteCache.keys().next().value);
      tasteCache.set(cacheKey, report);
      return send(response, 200, report);
    } catch (error) {
      return send(response, error.status || 502, {error:error.status ? error.message : "분석 응답을 읽지 못했어요. 다시 시도해 주세요."});
    } finally {
      analyzingTaste = false;
    }
  }
  if (path === "/api/ranking") return leaderboard(request, response, send);
  if (
    request.method !== "POST" ||
    !["/api/scan", "/api/food-photo"].includes(path)
  ) {
    return send(response, 404, { error: "Page not found." });
  }
  if (Number(request.headers["content-length"]) > maxBytes) {
    return send(response, 413, { error: "Choose a photo under 15 MB." });
  }
  if (activeScans >= 1) {
    return send(response, 503, {
      error: "The scanner is busy. Try again in a moment.",
    });
  }

  activeScans++;
  try {
    let size = 0;
    const chunks = [];
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      size += chunk.length;
      if (size > maxBytes) {
        response.setHeader("Connection", "close");
        return send(response, 413, { error: "Choose a photo under 15 MB." });
      }
      chunks.push(chunk);
    }
    const streaming = request.headers.accept === "application/x-ndjson";
    function progress(stage) {
      if (!streaming) return;
      if (!response.headersSent) response.writeHead(200, {
        "Content-Type":"application/x-ndjson", "Cache-Control":"no-store, no-transform",
        "X-Accel-Buffering":"no",
      });
      response.write(JSON.stringify({stage}) + "\n");
    }
    progress("convert");
    const image = await normalize(Buffer.concat(chunks));
    const config = visionConfig();
    progress(config ? "vision" : "ocr");
    async function finish(result) {
      if (path === "/api/scan" && result.items.length && request.headers["x-menu-preview"] === "1") {
        const child = run("convert",["jpeg:-","-thumbnail","1200x1200>","-strip","-quality","77","jpeg:-"],
          {encoding:"buffer",timeout:8000,maxBuffer:1024*1024});
        child.child.stdin.on("error",()=>{});
        child.child.stdin.end(image);
        try {
          const {stdout}=await child;
          result.preview="data:image/jpeg;base64,"+stdout.toString("base64");
        } catch { /* Recognition still succeeds if thumbnailing fails. */ }
      }
      return send(response,200,result);
    }
    if (config) return await finish(await recognize(config, image, path === "/api/scan"));
    if (path === "/api/food-photo") return send(response, 503, {error:"서버에 이미지 API 설정이 필요해요."});
    const child = run(
      "tesseract",
      [
        "stdin",
        "stdout",
        "-l",
        "kor+eng",
        "--psm",
        "11",
        "-c",
        "tessedit_create_tsv=1",
      ],
      {
        timeout: 25000,
        maxBuffer: 1024 * 1024,
      },
    );
    child.child.stdin.on("error", () => {});
    child.child.stdin.end(image);
    const { stdout } = await child;
    return await finish({...parseMenu(stdout), engine:"ocr"});
  } catch (error) {
    if (error.status) return send(response, error.status, {error:error.message});
    console.error("Menu scan failed", error.code ?? error.name);
    return send(response, 502, {
      error:
        "The scanner couldn’t read this photo. Check the scanner setup or try another photo.",
    });
  } finally {
    activeScans--;
  }
}).listen(
  Number(process.env.PORT ?? 3000),
  process.env.HOST ?? "127.0.0.1",
  () => {
    startDailyStories();
    console.log("MANNA v2 is ready.");
  },
);
