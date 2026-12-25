import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const VALID_NOTE_TYPES = new Set([
  "feat",
  "bug",
  "refactor",
  "config",
  "doc",
  "select",
  "verify",
  "chore",
]);

function isVault(dir) {
  return fs.statSync(dir, { throwIfNoEntry: false })?.isDirectory() &&
    fs.lstatSync(path.join(dir, "SCHEMA.md"), { throwIfNoEntry: false })?.isFile() &&
    fs.lstatSync(path.join(dir, "01_Daily"), { throwIfNoEntry: false })?.isDirectory();
}

export function resolveMemoryRoot(explicitRoot) {
  if (explicitRoot !== undefined) {
    const root = path.resolve(explicitRoot);
    return isVault(root) ? root : null;
  }
  const candidates = [];
  if (process.env.AI_MEMORY_DIR) {
    candidates.push(path.resolve(process.env.AI_MEMORY_DIR));
  }

  let dir = path.resolve(process.cwd());
  while (true) {
    candidates.push(dir);
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  candidates.push(path.resolve(scriptDir, "../../.."));

  const seen = new Set();
  for (const cand of candidates) {
    if (seen.has(cand)) continue;
    seen.add(cand);
    if (isVault(cand)) return cand;
  }
  return null;
}

export function hasUtf8Bom(buf) {
  return buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
}

export function isValidIsoDate(str) {
  if (typeof str !== "string") return false;
  const m = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === mo - 1 &&
    dt.getUTCDate() === d
  );
}

export function parseCompactDate(str) {
  if (typeof str !== "string") return null;
  const m = str.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}`;
  if (!isValidIsoDate(iso)) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function formatIsoDate(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayIsoLocal() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysIso(iso, days) {
  if (!isValidIsoDate(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return formatIsoDate(dt);
}

export function daysBetweenCompactAndIso(ymd8, refIso) {
  const compactMs = parseCompactDate(ymd8);
  if (compactMs === null || !isValidIsoDate(refIso)) return null;
  const [y, m, d] = refIso.split("-").map(Number);
  const refMs = Date.UTC(y, m - 1, d);
  return Math.floor((refMs - compactMs) / 86400000);
}

export function parseMemoryArgs(argv, defaults) {
  const opts = { json: false, ...defaults };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") return { help: true };
    if (arg === "--root") {
      if (opts.root !== undefined) return { error: "Specify --root only once" };
      const value = argv[++i];
      if (!value?.trim() || value.startsWith("-")) return { error: "Missing --root path" };
      opts.root = value;
      continue;
    }
    const key = arg.slice(2);
    if (!arg.startsWith("--") || !Object.hasOwn(opts, key)) {
      return { error: `Unknown argument: ${arg}` };
    }
    if (typeof opts[key] === "boolean") {
      opts[key] = true;
      continue;
    }
    const raw = argv[++i];
    if (key === "days" || key === "period") {
      const value = Number(raw);
      if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value < 1) {
        return { error: `Invalid ${arg} value` };
      }
      opts[key] = value;
    } else if (key === "files") {
      opts.files = (raw ?? "").split(",").map(file => file.trim()).filter(Boolean);
      if (!opts.files.length || raw.startsWith("-")) return { error: "Missing --files paths" };
    } else {
      if (!isValidIsoDate(raw)) return { error: `Invalid ${arg} ISO date` };
      opts[key] = raw;
    }
  }
  return { opts };
}

export const DAILY_RETENTION_DAYS = 7;

export function parseDailyArgs(argv, allowDeletePreview) {
  const defaults = { days: DAILY_RETENTION_DAYS, today: todayIsoLocal() };
  if (allowDeletePreview) defaults["emit-delete-commands"] = false;
  return parseMemoryArgs(argv, defaults);
}

export function readSchedule(root, today) {
  const state = parseSchemaDistillState(fs.readFileSync(path.join(root, "SCHEMA.md"), "utf8"));
  const nextDate = state.nextRaw?.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  return {
    periodDays: state.periodDays,
    lastDistill: state.lastRaw,
    nextDistill: state.nextRaw,
    due: !isValidIsoDate(nextDate) || nextDate <= today,
  };
}

export function scanDaily(root, { today, days }) {
  const dailyRoot = path.join(root, "01_Daily");
  const projects = fs.readdirSync(dailyRoot, { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  const totals = { totalProjects: projects.length, totalFiles: 0, totalBytes: 0, expiredFiles: 0, expiredBytes: 0 };
  const projectTotals = [];
  const expiredDirs = [];
  const byProjectExpired = Object.create(null);
  const emptyProjectsAfterCleanup = [];
  const nonDailyExpiredFiles = [];
  const blockedDirs = new Set();
  let retainedDateDirs = 0;

  for (const project of projects) {
    const projectDir = path.join(dailyRoot, project);
    const children = fs.readdirSync(projectDir, { withFileTypes: true });
    const stats = { project, files: 0, bytes: 0 };
    for (const entry of children) {
      if (!entry.isDirectory()) continue;
      const ageDays = daysBetweenCompactAndIso(entry.name, today);
      if (ageDays === null) continue;
      const expired = ageDays > days;
      const absDir = path.join(projectDir, entry.name);
      const relDir = toPosixRel(root, absDir);
      const files = walkFiles(absDir, { onNonFile: () => blockedDirs.add(relDir) });
      const diary = path.join(absDir, "daily.md");
      let bytes = 0;
      for (const file of files) {
        bytes += fs.statSync(file).size;
        if (expired && file !== diary) {
          nonDailyExpiredFiles.push(toPosixRel(root, file));
          blockedDirs.add(relDir);
        }
      }
      stats.files += files.length;
      stats.bytes += bytes;
      if (expired) {
        if (ageDays <= DAILY_RETENTION_DAYS) blockedDirs.add(relDir);
        expiredDirs.push({ relDir, absDir, ageDays, fileCount: files.length, bytes });
        byProjectExpired[project] = (byProjectExpired[project] ?? 0) + 1;
        totals.expiredFiles += files.length;
        totals.expiredBytes += bytes;
      } else {
        retainedDateDirs++;
      }
    }
    if (byProjectExpired[project] === children.length) {
      emptyProjectsAfterCleanup.push(toPosixRel(root, projectDir));
    }
    totals.totalFiles += stats.files;
    totals.totalBytes += stats.bytes;
    projectTotals.push(stats);
  }
  totals.topProjects = projectTotals.sort((a, b) => b.bytes - a.bytes).slice(0, 10);
  return { totals, expiredDirs, retainedDateDirs, byProjectExpired, emptyProjectsAfterCleanup, nonDailyExpiredFiles, blockedDirs };
}

export function parseFrontmatter(text) {
  const lines = text.split(/\r?\n/);
  if (lines[0] !== "---") {
    return { exists: false, valid: true, fields: {}, endLine: 0, error: null };
  }
  let endIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === "---") {
      endIdx = i;
      break;
    }
  }
  if (endIdx === -1) {
    return { exists: true, valid: false, fields: {}, endLine: 0, error: "missing closing ---" };
  }

  const fields = {};
  let currentBlockKey = null;
  for (let i = 1; i < endIdx; i++) {
    const line = lines[i];
    if (currentBlockKey !== null && (/^\s+/.test(line) || line.trim() === "")) {
      const prev = fields[currentBlockKey];
      fields[currentBlockKey] = prev ? `${prev}\n${line.trim()}` : line.trim();
      continue;
    }
    currentBlockKey = null;
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    let val = kv[2].trim();
    if (val === "|-" || val === "|" || val === ">-" || val === ">") {
      fields[key] = "";
      currentBlockKey = key;
      continue;
    }
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    fields[key] = val;
  }

  return { exists: true, valid: true, fields, endLine: endIdx + 1, error: null };
}

export function stripCodeRegions(text) {
  const lines = text.split(/\r?\n/);
  const out = [];
  let fenceLen = 0;

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,})(.*)$/);
    if (fenceMatch) {
      const ticks = fenceMatch[1].length;
      const info = fenceMatch[2].trim();
      if (fenceLen === 0) {
        fenceLen = ticks;
        out.push("");
        continue;
      }
      if (info === "" && ticks >= fenceLen) {
        fenceLen = 0;
        out.push("");
        continue;
      }
    }
    if (fenceLen > 0) {
      out.push("");
      continue;
    }
    out.push(line.replace(/`[^`\r\n]*`/g, (m) => " ".repeat(m.length)));
  }
  return out.join("\n");
}

export function extractLinks(text) {
  const cleaned = stripCodeRegions(text);
  const lines = cleaned.split("\n");
  const links = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const mdRe = /!?\[[^\]]*\]\(([^)]+)\)/g;
    for (const m of line.matchAll(mdRe)) {
      const rawInside = m[1].trim();
      const angleMatch = rawInside.match(/^<([^>]+)>/);
      const targetPart = angleMatch ? angleMatch[1].trim() : rawInside.split(/\s+(?=["\'])/)[0];
      const target = targetPart.split(/[?#]/)[0];
      if (!target || /^(?:https?|file|mailto|obsidian):/i.test(targetPart) || targetPart.startsWith("#")) {
        continue;
      }
      links.push({ kind: "md", raw: m[0], target: decodeSafeUri(target), line: i + 1 });
    }

    const wikiRe = /\[\[([^\]]+)\]\]/g;
    for (const m of line.matchAll(wikiRe)) {
      const inner = m[1].split("|")[0].split("#")[0].trim();
      if (!inner) continue;
      links.push({ kind: "wiki", raw: m[0], target: inner, line: i + 1 });
    }
  }
  return links;
}

function decodeSafeUri(str) {
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

export function parseSchemaDistillState(schemaText) {
  const lines = schemaText.split(/\r?\n/);
  const state = {
    periodRaw: null,
    periodDays: null,
    periodHits: [],
    lastRaw: null,
    lastHits: [],
    nextRaw: null,
    nextHits: [],
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const p = line.match(/^\s*-\s*\*\*沉淀周期\*\*：\s*(.+)$/);
    if (p) {
      state.periodHits.push(i + 1);
      state.periodRaw = p[1].trim();
      const num = state.periodRaw.match(/(\d+)/);
      state.periodDays = num ? Number(num[1]) : null;
    }
    const l = line.match(/^\s*-\s*\*\*上次沉淀时间\*\*：\s*(.+)$/);
    if (l) {
      state.lastHits.push(i + 1);
      state.lastRaw = l[1].trim();
    }
    const n = line.match(/^\s*-\s*\*\*下次沉淀时间\*\*：\s*(.+)$/);
    if (n) {
      state.nextHits.push(i + 1);
      state.nextRaw = n[1].trim();
    }
  }
  return state;
}

const SKIP_DIRS = new Set([".git", ".obsidian", "node_modules"]);

export function walkFiles(dir, opts = {}) {
  const extFilter = opts.ext || null;
  const out = [];

  if (!fs.existsSync(dir)) return out;

  const stack = [dir];
  while (stack.length > 0) {
    const cur = stack.pop();
    const entries = fs.readdirSync(cur, { withFileTypes: true });
    for (const ent of entries) {
      const full = path.join(cur, ent.name);
      if (!ent.isFile()) opts.onNonFile?.();
      if (ent.isSymbolicLink()) continue;
      if (ent.isDirectory()) {
        if (SKIP_DIRS.has(ent.name)) continue;
        stack.push(full);
        continue;
      }
      if (ent.isFile()) {
        if (extFilter && path.extname(ent.name).toLowerCase() !== extFilter) continue;
        out.push(full);
      }
    }
  }
  return out.sort();
}

export function toPosixRel(baseDir, targetPath) {
  return path.relative(baseDir, targetPath).replace(/\\/g, "/");
}

function directoryItems(dir) {
  if (!fs.existsSync(dir) || !fs.lstatSync(dir).isDirectory()) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter(e => ![".git", ".obsidian"].includes(e.name))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function pendingInbox(root) {
  return directoryItems(path.join(root, "00_Inbox"))
    .filter(e => !(e.isFile() && e.name === "README.md"))
    .map(e => ({
      path: `00_Inbox/${e.name}`,
      kind: e.isDirectory() ? "directory" : e.isFile() ? "file" : "link",
    }));
}

export function linkPath(root, dir, link) {
  if (link.kind === "md") return path.resolve(dir, link.target);
  const name = link.target.replace(/^\/+|\\$/g, "");
  const bases = /^\.{1,2}\//.test(name) ? [dir] : [root, dir];
  const candidates = bases.flatMap(base => {
    const file = path.resolve(base, name);
    if (file.toLowerCase().endsWith(".md")) return [file];
    return [file + ".md", file];
  });
  return candidates.find(file => fs.existsSync(file)) ?? candidates[0];
}

export function auditNavigation(root) {
  const brokenLinks = [], unindexed = [], duplicates = [], orphans = [], assetPaths = [];
  const stats = {};
  let notePages = 0, projectDirs = 0;

  function index(file) {
    const targets = new Set();
    if (!fs.existsSync(file) || !fs.lstatSync(file).isFile()) return targets;
    const dir = path.dirname(file);
    const seen = new Set();
    const text = fs.readFileSync(file, "utf8");
    const lines = text.split(/\r?\n/);
    let lastLine = 0;
    for (const link of extractLinks(text)) {
      const target = linkPath(root, dir, link);
      const here = `${toPosixRel(root, file)}:${link.line}`;
      const row = lines[link.line - 1].trim();
      const entry = /^([-*+] |\d+\. |\||!?\[)/.test(row);
      const firstLink = lastLine !== link.line;
      if (firstLink && lines.slice(lastLine, link.line - 1).some(s => /^#{1,6} /.test(s))) seen.clear();
      lastLine = link.line;
      if (!fs.existsSync(target)) {
        // Bare wiki names in prose can resolve elsewhere in an Obsidian vault.
        if (link.kind === "md" || entry || link.target.includes("/")) {
          brokenLinks.push(`${here} -> ${link.target}`);
        }
        continue;
      }
      targets.add(target);
      if (entry && firstLink && target.startsWith(dir + path.sep) && !link.raw.includes("#")) {
        if (row.startsWith(link.raw) && /^\p{L}/u.test(row.slice(link.raw.length))) continue;
        if (seen.has(target)) duplicates.push(`${here} -> ${link.target}`);
        seen.add(target);
      }
    }
    return targets;
  }

  function coverage(dir, entries, links, area) {
    const items = new Set([...links].map(file => path.relative(dir, file).split(path.sep)[0]));
    let indexed = 0;
    for (const entry of entries) {
      const member = path.join(dir, entry.name);
      let required;
      if (entry.isDirectory()) {
        if (area === "04_Projects" || area === "03_Knowledge") {
          required = path.join(member, "index.md");
        } else if (fs.existsSync(path.join(member, "README.md"))) {
          required = path.join(member, "README.md");
        }
      }
      if (required ? links.has(required) : items.has(entry.name)) indexed++;
      else unindexed.push(toPosixRel(root, required ?? member));
    }
    return { total: entries.length, indexed };
  }

  function readCollection(dir, area, parentLinks) {
    const readme = path.join(dir, "README.md");
    const hasIndex = fs.existsSync(readme);
    const refs = hasIndex ? index(readme) : parentLinks;
    const members = directoryItems(dir).filter(e => !e.isSymbolicLink() && e.name !== "README.md");
    if (area === "06_Assets") {
      for (const e of members) {
        if (e.isDirectory() && dated.test(e.name)) assetPaths.push(toPosixRel(root, path.join(dir, e.name)));
      }
      coverage(dir, members, refs, area);
    } else if (hasIndex && !refs.has(dir)) {
      coverage(dir, members.filter(e => e.isFile() && e.name.toLowerCase().endsWith(".md")), refs, area);
    }
    // Follow only linked descendant catalogs, never arbitrary source trees or back-links.
    const pending = [...refs];
    const seen = new Set([readme]);
    while (pending.length) {
      const file = pending.pop();
      if (!file.startsWith(dir + path.sep) || path.basename(file) !== "README.md" || seen.has(file)) continue;
      seen.add(file);
      if (path.resolve(fs.realpathSync(file)) !== file) continue;
      for (const next of index(file)) pending.push(next);
    }
  }

  const dated = /(?:^|[-_ ])(?:19|20)\d{2}[-_]?\d{2}[-_]?\d{2}(?:[-_ ]|$)/;
  index(path.join(root, "SCHEMA.md"));
  index(path.join(root, "00_Inbox", "README.md"));
  for (const area of ["02_Reading", "03_Knowledge", "04_Projects", "05_Templates", "06_Assets"]) {
    const dir = path.join(root, area);
    const readmePath = path.join(dir, "README.md");
    const links = index(readmePath);
    const entries = directoryItems(dir).filter(e => {
      if (e.isSymbolicLink() || e.name === "README.md") return false;
      if (area === "02_Reading" || area === "06_Assets") return true;
      return e.isDirectory() ? area !== "05_Templates" : e.name.toLowerCase().endsWith(".md");
    });
    if (entries.length && !fs.existsSync(readmePath)) unindexed.push(toPosixRel(root, readmePath));
    stats[area] = coverage(dir, entries, links, area);
    for (const entry of entries) {
      const sub = path.join(dir, entry.name);
      if (area === "06_Assets" && (!entry.isDirectory() || dated.test(entry.name))) {
        assetPaths.push(toPosixRel(root, sub));
      }
      if (!entry.isDirectory()) continue;
      if (area === "02_Reading" || area === "06_Assets") {
        readCollection(sub, area, links);
      } else if (area === "04_Projects") {
        index(path.join(sub, "index.md"));
      } else if (area === "03_Knowledge") {
        const refs = index(path.join(sub, "index.md"));
        projectDirs++;
        for (const f of walkFiles(sub, { ext: ".md" })) {
          if (path.basename(f) === "index.md") continue;
          notePages++;
          if (!refs.has(f)) orphans.push(toPosixRel(root, f));
        }
      }
    }
  }

  const knowledge = { projectDirs, notePages, indexedPages: notePages - orphans.length };
  return { stats, knowledge, brokenLinks, unindexed, duplicates, orphans, assetPaths };
}
