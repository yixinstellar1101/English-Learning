// 从点点聊天抓取文件里提取火锅森逐字稿，合并进 transcripts.json，并为每个视频写一份干净的 txt。
// 用法: node extract.js raw/dd-dumpN.txt   （处理完会删除这个原始抓取文件）
const fs = require("fs");
const path = require("path");
const src = process.argv[2];
let raw = fs.readFileSync(src, "utf8");
try { raw = JSON.parse(raw); } catch {}
const out = path.join(__dirname, "transcripts.json");
const db = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : {};
const enCount = l => (l.match(/[A-Za-z]/g) || []).length;
const isLabel = l => /^[\[【（(]/.test(l.trim());

function clean(seg) {
  let L = seg.filter(l => l.trim() !== "复制");
  // 结尾：截到最后一行英文为止（后面是点点的点评、推荐问题或别的聊天）
  // 只看“纯英文行”，这样点点在结尾加的中文点评/词汇解释（里面夹着英文引用）会被切掉
  let last = -1; L.forEach((l, j) => { if (enCount(l) >= 15 && !/[一-鿿]/.test(l)) last = j; });
  if (last < 0) return "";
  L = L.slice(0, last + 1);
  // 开头：去掉第一句英文之前的点点套话，只保留【分段标签】
  const first = L.findIndex(l => enCount(l) >= 15 || isLabel(l));
  L = L.slice(0, first).filter(isLabel).concat(L.slice(first));
  L = L.filter(l => !/逐字稿/.test(l) || enCount(l) >= 15);
  return L.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

let found = 0, added = 0, updated = 0;
for (const snap of String(raw).replace(/​/g, "").split("=====SNAP=====")) {
  const lines = snap.split("\n");
  const starts = [];
  for (let i = 1; i < lines.length; i++) if (lines[i].trim() === "火锅森" && lines[i - 1].trim()) starts.push(i - 1);
  starts.forEach((s, k) => {
    let title = lines[s].trim();
    if (title.length > 40) title = title.split(" ")[0]; // 标题后面带了视频简介
    if (/^\d{1,2}:\d{2}$/.test(title) || !/提取|总结|逐字稿|字幕|原文/.test((lines[s + 2] || "").trim())) return;
    found++;
    let seg = lines.slice(s + 3, k + 1 < starts.length ? starts[k + 1] : lines.length);
    // 一条回答里含多个视频（“xxx - 完整英文逐字稿”小标题）：只保留与本标题对应的那一段
    const heads = seg.map((l, j) => /逐字稿/.test(l) && enCount(l) < 15 ? j : -1).filter(j => j >= 0);
    if (heads.length > 1) {
      const key = title.replace(/^.*[！!]/, "").replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, "").slice(0, 8);
      const h = heads.find(j => seg[j].includes(key)) ?? heads[heads.length - 1];
      const nxt = heads.find(j => j > h);
      seg = seg.slice(h, nxt ?? seg.length);
    }
    const body = clean(seg);
    if (body.length < 200) return;
    // 已有的逐字稿永不覆盖（之前“更长就替换”的规则把一篇换成了别的视频的内容）
    if (!db[title]) { db[title] = body; added++; }
    else if (process.env.RESTORE === title && body.includes(process.env.RESTORE_HINT || "\u0000")) { db[title] = body; updated++; }
  });
}
fs.writeFileSync(out, JSON.stringify(db, null, 2));
const tdir = path.join(__dirname, "transcripts");
fs.mkdirSync(tdir, { recursive: true });
for (const [t, b] of Object.entries(db)) {
  const f = t.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
  fs.writeFileSync(path.join(tdir, f + ".txt"), `${t}\n${"=".repeat(20)}\n\n${b}\n`);
}
if (/dd-dump/.test(path.basename(src))) fs.unlinkSync(src);
console.log(`找到 ${found} 段，新增 ${added}，更新 ${updated}，共 ${Object.keys(db).length} 个视频`);
