import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile } from "node:fs/promises";
import { leaderboard } from "./scores.mjs";
import { parseMenu, catalog } from "./menu.mjs";

const run = promisify(execFile);
const maxBytes = 6 * 1024 * 1024;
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
      vision: Boolean(
        process.env.MANNA_VISION_URL && process.env.MANNA_VISION_MODEL,
      ),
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
    return send(response, 413, { error: "Choose a photo under 6 MB." });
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
        return send(response, 413, { error: "Choose a photo under 6 MB." });
      }
      chunks.push(chunk);
    }
    const image = Buffer.concat(chunks);
    const jpeg = image[0] === 255 && image[1] === 216 && image[2] === 255;
    const png = image
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    if (!jpeg && !png) {
      return send(response, 415, { error: "Choose a JPEG or PNG photo." });
    }

    if (path === "/api/food-photo") {
      const endpoint = process.env.MANNA_VISION_URL;
      const model = process.env.MANNA_VISION_MODEL;
      if (!endpoint || !model)
        return send(response, 503, {
          error: "사진 인식 모델 연결이 필요해요. 음식 이름으로 찾아보세요.",
        });
      const headers = { "Content-Type": "application/json" };
      if (process.env.MANNA_VISION_KEY)
        headers.Authorization = "Bearer " + process.env.MANNA_VISION_KEY;
      const upstream = await fetch(endpoint, {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          model,
          max_tokens: 180,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: "Identify the visible Korean dish. Return only JSON with string fields name (Korean), english and description (English). If uncertain or not food return {}. Do not infer allergens.",
                },
                {
                  type: "image_url",
                  image_url: {
                    url:
                      "data:" +
                      (png ? "image/png" : "image/jpeg") +
                      ";base64," +
                      image.toString("base64"),
                  },
                },
              ],
            },
          ],
        }),
      });
      if (!upstream.ok)
        return send(response, 502, {
          error: "사진 인식 서비스가 응답하지 않았어요.",
        });
      const message =
        (await upstream.json()).choices?.[0]?.message?.content || "";
      const item = JSON.parse(
        message.replace(/^`{3}(json)?|`{3}$/g, "").trim(),
      );
      const known = catalog.find((food) => food.name === item?.name);
      const items =
        typeof item?.name === "string" && item.name.trim()
          ? [
              known || {
                name: item.name,
                english: String(item.english || ""),
                description: String(item.description || ""),
                price: null,
                category: "사진 인식 후보",
              },
            ]
          : [];
      return send(response, 200, { items, text: "" });
    }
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
    return send(response, 200, parseMenu(stdout));
  } catch (error) {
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
