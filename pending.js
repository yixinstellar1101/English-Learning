// 列出还没做进面板的逐字稿，写到 pending.json（处理完删掉即可）
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "data"), done = new Set();
for (const f of fs.readdirSync(dir)) JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")).phrases.forEach(p => done.add(p.source));
const d = require("./transcripts.json"), p = {};
Object.keys(d).filter(k => !done.has(k)).forEach(k => p[k] = d[k]);
fs.writeFileSync(path.join(__dirname, "pending.json"), JSON.stringify(p, null, 2));
const n = fs.readdirSync(dir).filter(f => /^b\d+\.json$/.test(f)).map(f => +f.match(/\d+/)[0]);
console.log(`待处理 ${Object.keys(p).length} 个；下一个数据文件名: data/b${Math.max(0, ...n) + 1}.json`);
