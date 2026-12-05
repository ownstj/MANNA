import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile } from "node:fs/promises";
import { leaderboard } from "./scores.mjs";
import { parseMenu, catalog } from "./menu.mjs";

import { normalize, recognize, visionConfig } from "./vision.mjs";

const run = promisify(execFile);
const maxBytes = 15 * 1024 * 1024;
const files = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/style.css", ["style.css", "text/css; charset=utf-8"]],
]);
files.set("/mobile.js", ["mobile.js", "text/javascript; charset=utf-8"]);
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

function send(response, status, data) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(data));
}

createServer(async (request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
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
      visionModel: visionConfig()?.model ?? null,
    });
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
    const image = await normalize(Buffer.concat(chunks));
    const config = visionConfig();
    if (config) return send(response, 200, await recognize(config, image, path === "/api/scan"));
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
    return send(response, 200, {...parseMenu(stdout), engine:"ocr"});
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
    console.log("MANNA v2 is ready.");
  },
);
