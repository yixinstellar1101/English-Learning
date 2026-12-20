// Merge data/*.json into data.js (window.PANEL_DATA) so index.html works from file://
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "data");
const out = { phrases: [], idioms: [], dialogues: [] };
const seenP = new Set(), seenI = new Set(), seenD = new Set();
for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".json")).sort()) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  for (const p of d.phrases || []) { const k = p.en.trim().toLowerCase(); if (!seenP.has(k)) { seenP.add(k); out.phrases.push(p); } }
  for (const i of d.idioms || []) { const k = i.en.trim().toLowerCase(); if (!seenI.has(k)) { seenI.add(k); out.idioms.push(i); } }
  for (const g of d.dialogues || []) { let id = g.id; while (seenD.has(id)) id += "-x"; seenD.add(id); out.dialogues.push({ ...g, id }); }
}
const tp = path.join(__dirname, "topics.json");
if (fs.existsSync(tp)) {
  const known = new Set(out.phrases.map(p => p.en));
  out.topics = JSON.parse(fs.readFileSync(tp, "utf8")).map(t => ({ ...t,
    situations: t.situations.map(s => ({ ...s, phrases: s.phrases.filter(e => known.has(e)) })).filter(s => s.phrases.length) }))
    .filter(t => t.situations.length);
}
const lp = path.join(__dirname, "links.json");
if (fs.existsSync(lp)) out.links = JSON.parse(fs.readFileSync(lp, "utf8"));
fs.writeFileSync(path.join(__dirname, "data.js"), "window.PANEL_DATA = " + JSON.stringify(out) + ";\n");
console.log(`phrases ${out.phrases.length}, idioms ${out.idioms.length}, dialogues ${out.dialogues.length}`);
