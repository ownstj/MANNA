import { readFile, rename, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";

const directory =
  process.env.MANNA_DATA_DIR || join(homedir(), ".local/share/manna");
const file = join(directory, "scores.json");
let pending = Promise.resolve();

async function load() {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

export async function leaderboard(req, res, send) {
  try {
    if (req.method === "POST") {
      const chunks = [];
      let bytes = 0;
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > 2048)
          return send(res, 413, { error: "요청이 너무 큽니다." });
        chunks.push(chunk);
      }
      let body;
      try {
        body = JSON.parse(Buffer.concat(chunks));
      } catch {
        return send(res, 400, {});
      }
      if (
        !body ||
        !/^[a-f0-9]{48}$/.test(body.token) ||
        typeof body.name !== "string" ||
        !body.name.trim() ||
        !Number.isInteger(body.score) ||
        body.score < 0 ||
        body.score > 10
      )
        return send(res, 400, {});
      const key = createHash("sha256").update(body.token).digest("hex");
      const update = pending.then(async () => {
        const scores = await load();
        scores[key] = {
          name: body.name.trim().slice(0, 24),
          score: body.score,
        };
        await mkdir(directory, { recursive: true });
        await writeFile(file + ".tmp", JSON.stringify(scores), { mode: 0o600 });
        await rename(file + ".tmp", file);
      });
      pending = update.catch(() => {});
      await update;
    } else if (req.method !== "GET") return send(res, 405, {});
    const scores = Object.values(await load()).sort(
      (a, b) => b.score - a.score,
    );
    send(res, 200, scores.slice(0, 100));
  } catch {
    send(res, 503, { error: "랭킹을 불러올 수 없어요." });
  }
}
