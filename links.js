// 生成 links.json：视频标题 → 原视频链接（B站合集优先，其次小红书笔记）
// 数据来源：raw/bili-videos.json（B站两个合集）、raw/xhs-notes.json（小红书笔记）
const fs = require("fs"), path = require("path");
const rd = f => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, f), "utf8")); } catch { return []; } };
const norm = s => String(s).replace(/[^\p{Script=Han}A-Za-z0-9]/gu, "").toLowerCase();
const cands = [...rd("raw/bili-videos.json"), ...rd("raw/xhs-notes.json")].map(v => ({ n: norm(v.t), href: v.href }));
const bg = s => { const a = new Set(); for (let i = 0; i < s.length - 1; i++) a.add(s.slice(i, i + 2)); return a; };
const sim = (a, b) => { const A = bg(a), B = bg(b); let n = 0; A.forEach(x => B.has(x) && n++); return 2 * n / (A.size + B.size || 1); };
const titles = new Set();
for (const f of fs.readdirSync(path.join(__dirname, "data")).filter(f => f.endsWith(".json")))
  for (const k of ["phrases", "idioms", "dialogues"]) for (const x of JSON.parse(fs.readFileSync(path.join(__dirname, "data", f), "utf8"))[k] || []) if (x.source) titles.add(x.source);
const old = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "links.json"), "utf8")); } catch { return {}; } })();
const links = {}; const miss = [];
for (const t of titles) {
  if (t === "常用补充") continue;
  const n = norm(t);
  const hit = cands.find(c => c.n === n) || cands.find(c => n.length > 6 && (c.n.includes(n) || n.includes(c.n)))
    || cands.map(c => [sim(n, c.n), c]).filter(([x]) => x >= 0.75).sort((a, b) => b[0] - a[0]).map(([, c]) => c)[0];
  if (hit) links[t] = hit.href; else if (old[t]) links[t] = old[t]; else { miss.push(t); links[t] = "https://www.xiaohongshu.com/search_result?keyword=" + encodeURIComponent(t.replace(/[^\p{Script=Han}A-Za-z0-9 :]/gu, "")); }
}
fs.writeFileSync(path.join(__dirname, "links.json"), JSON.stringify(links, null, 1));
console.log(`匹配到 ${Object.keys(links).length} 个，其中 ${miss.length} 个没找到原链接、改为小红书搜索`); miss.forEach(t => console.log("  -", t));
