import { mkdir, readFile, readdir, writeFile, link, unlink } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";
import { randomUUID } from "node:crypto";
import { visionConfig } from "./vision.mjs";

const directory = join(process.env.MANNA_DATA_DIR || join(homedir(), ".local/share/manna"), "stories");
const topics = ["한식의 식감", "한국 카페에서 주문하는 말", "반찬과 밥의 조합", "시장 간식", "한국 차와 음료", "국물 요리", "제철 식재료"];
const isEdition = name => /^\d{4}-\d{2}-\d{2}\.json$/.test(name);

export async function publishedStories() {
  let files;
  try { files = await readdir(directory); }
  catch (error) { if (error.code === "ENOENT") return []; throw error; }
  const editions = [];
  for (const file of files.filter(isEdition).sort().reverse()) {
    editions.push(JSON.parse(await readFile(join(directory,file),"utf8")));
  }
  return editions;
}

function textField(value, max) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw Error("Invalid story text");
  return value.trim();
}

export async function publishDueStory(now = new Date()) {
  const korea = new Date(now.getTime() + 9 * 3600000);
  if (korea.getUTCHours() < 9) return;
  const date = korea.toISOString().slice(0,10);
  const path = join(directory,date+".json");
  try { await readFile(path); return; }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  const config = visionConfig();
  if (!config) return;
  const recent = (await publishedStories()).slice(0,14).map(s => s.title);
  const topic = topics[Math.floor(korea.getTime()/86400000) % topics.length];
  const response = await fetch(config.url,{
    method:"POST", redirect:"error", signal:AbortSignal.timeout(60000),
    headers:{"Content-Type":"application/json",...(config.key ? {Authorization:"Bearer "+config.key} : {})},
    body:JSON.stringify({model:config.model,max_tokens:2600,messages:[
      {role:"system",content:'한국 음식이 낯선 여행자를 위한 한국어 카드뉴스를 작성한다. 한 음식이나 음료를 주제로 실제 주문과 시식에 도움이 되는 서로 다른 카드 3장을 작성한다. 최근 제목과 주제를 반복하지 않는다. 가격, 유행 순위, 특정 가게 정보, 알레르기 안전 여부를 단정하지 않는다. JSON만 반환: {"topic":"음식 또는 음료 이름(24자 이하)","title":"제목(55자 이하)","category":"음식 또는 카페","cards":[{"heading":"소제목(35자 이하)","body":"자연스러운 해요체 2~3문장(220자 이하)"}]}'},
      {role:"user",content:JSON.stringify({date,topic,recent})}
    ]})
  });
  if (!response.ok) throw Error("Story service HTTP "+response.status);
  const message = (await response.json()).choices?.[0]?.message?.content;
  if (typeof message !== "string") throw Error("Missing story");
  const raw = JSON.parse(message.trim().replace(/^`{3}(?:json)?\s*|\s*`{3}$/gi,""));
  if (!["음식","카페"].includes(raw.category) || !Array.isArray(raw.cards) || raw.cards.length!==3) throw Error("Invalid story format");
  const story = {id:date, topic:textField(raw.topic,24),title:textField(raw.title,55),category:raw.category,
    cards:raw.cards.map(c => ({heading:textField(c.heading,35),body:textField(c.body,220)}))};
  if (recent.includes(story.title)) throw Error("Repeated story title");
  await mkdir(directory,{recursive:true});
  const temp = join(directory,randomUUID()+".tmp");
  await writeFile(temp,JSON.stringify(story),{flag:"wx",mode:0o600});
  try { await link(temp,path); }
  catch (error) { if (error.code !== "EEXIST") throw error; }
  finally { await unlink(temp); }
}

export function startDailyStories() {
  let running = false;
  let retryAfter = 0;
  async function tick() {
    if (running || Date.now()<retryAfter) return;
    running = true;
    try { await publishDueStory(); }
    catch (error) {
      retryAfter = Date.now()+3600000;
      console.error("Daily card news postponed:",error.name);
    } finally { running = false; }
  }
  tick();
  setInterval(tick,60000).unref();
}
