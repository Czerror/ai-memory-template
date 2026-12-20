import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SECRET_PATTERNS = [
  { name: "private-key-header", re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
  { name: "github-pat-classic", re: /\bghp_[A-Za-z0-9]{36}\b/ },
  { name: "github-oauth-token", re: /\bgho_[A-Za-z0-9]{36}\b/ },
  { name: "aws-access-key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "google-api-key", re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: "generic-sk-token", re: /\bsk-[A-Za-z0-9]{20,}\b/ },
];

const LOCAL_PATH_PATTERNS = [
  { name: "windows-local-path", re: /[A-Za-z]:[\\/](?:Users|AI)[\\/]/i },
  { name: "unix-home-path", re: /(?:^|[\s(`"'])\/(?:Users|home)\/[^/\s`'")]+/ },
];

const PRIVATE_PATH = /^\/(?:01_Daily(?:\/|$)|(?:03_Knowledge|04_Projects)\/(?!README\.md$))/i;

const HANDOFF_RECOVERY_FALLBACK = [
  "### 接手时按需恢复",
  "",
  "- **任务状态**　先确认项目、阶段、当前任务和最近一次交接时间。",
  "- **续做依据**　继续原任务时，再读已完成的证据、未完成项与仍然有效的决策。",
  "- **原始资料**　需要核实决定或规范时查原文。交接与工作区不一致时，以当前文件和验证结果为准。",
].join("\n");

function parseArgs(argv) {
  const opts = { source: "", target: "", apply: false, json: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--source" || arg === "--target" || arg === "--prompt") {
      const value = argv[++i];
      if (opts[arg.slice(2)]) return { error: `Specify ${arg} only once` };
      if (!value?.trim() || value.startsWith("-")) return { error: `Missing ${arg} path` };
      opts[arg.slice(2)] = value;
    } else if (arg === "--apply") {
      opts.apply = true;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg === "-h" || arg === "--help") {
      return { help: true };
    } else {
      return { error: `Unknown argument: ${arg}` };
    }
  }
  if (!opts.source) {
    return { error: "Missing required --source <vault-root>" };
  }
  return { opts };
}

function stripBomAndNormalizeLf(buf) {
  const hasBom = buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
  const text = (hasBom ? buf.subarray(3) : buf).toString("utf8");
  return { text: text.replace(/\r\n/g, "\n"), strippedBom: hasBom };
}

function normalizeFrontmatterRepo(text) {
  const lines = text.split("\n");
  if (lines[0] !== "---") return { text, changed: false };
  const closeIdx = lines.indexOf("---", 1);
  if (closeIdx === -1) return { text, changed: false };

  let changed = false;
  for (let i = 1; i < closeIdx; i++) {
    const m = lines[i].match(/^repo:\s*(.+)$/);
    if (!m) continue;
    const val = m[1].trim();
    if (!/^<.+>$/.test(val) && val !== "ai-memory") {
      lines[i] = "repo: ai-memory";
      changed = true;
    }
  }
  return { text: lines.join("\n"), changed };
}

function sanitizeTemplateContent(rel, rawBuf) {
  const { text: baseText, strippedBom } = stripBomAndNormalizeLf(rawBuf);
  const rulesApplied = [];
  if (strippedBom) rulesApplied.push("strip-utf8-bom");

  let text = baseText;
  if (rel.startsWith("05_Templates/") && rel.endsWith(".md")) {
    const fm = normalizeFrontmatterRepo(text);
    if (fm.changed) {
      text = fm.text;
      rulesApplied.push("normalize-frontmatter-repo");
    }
  }

  if (rel === "05_Templates/README.md") {
    const index = text
      .replace(/^\| *\[[^\]\n]+\]\((?:\.\/)?全局AGENTS\.md\) *\|.*(?:\n|$)/gm, "")
      .replace("全局与项目指令按各自说明", "项目指令按说明");
    if (index !== text) {
      text = index;
      rulesApplied.push("exclude-global-agents");
    }
    const inlineRefRe = /，参考\[[^\]]+\]\(\.\.\/03_Knowledge\/(?!README\.md(?:#|\)))[^)]+\)/g;
    if (inlineRefRe.test(text)) {
      text = text.replace(inlineRefRe, "");
      rulesApplied.push("strip-private-ref-links");
    }
    const refRe = /^(?:(.*。)?接手时可参阅|跨会话恢复时，可参阅)\[[^\]\n]+\]\(\.\.\/03_Knowledge\/(?!README\.md(?:#|\)))[^)\n]+\)。?[ \t]*$/m;
    if (refRe.test(text)) {
      text = text.replace(refRe, (_, intro) =>
        intro ? `${intro}\n\n${HANDOFF_RECOVERY_FALLBACK}` : HANDOFF_RECOVERY_FALLBACK
      );
      rulesApplied.push("inline-handoff-recovery");
    }
  }

  if (rel === "05_Templates/知识库沉淀与清理规则.md") {
    const guideLinkRe = /衔接\[[^\]]+\]\(\.\.\/03_Knowledge\/[^)]+\)与\[模板索引\]\(README\.md\)/;
    if (guideLinkRe.test(text)) {
      text = text.replace(guideLinkRe, "衔接[模板索引](README.md)中的记忆与复盘模板");
      rulesApplied.push("generalize-distill-guide-link");
    }
    const subprojRe = /（例如并入 `03_Knowledge\/[^`]+\/`）/g;
    if (subprojRe.test(text)) {
      text = text.replace(subprojRe, "（例如并入主项目目录）");
      rulesApplied.push("generalize-subproject-example");
    }
  }

  return { text, rulesApplied };
}

function linksToPrivateFile(rel, line) {
  for (const link of line.matchAll(/\]\(\s*(?:<([^>]+)>|([^)]+))|\[\[([^\]|]+)[|\]]/g)) {
    const raw = (link[1] ?? link[2] ?? link[3]).split("#")[0].trim();
    if (!raw || /^(?:https?|mailto):/i.test(raw)) continue;
    let target;
    try {
      target = decodeURIComponent(raw).replaceAll("\\", "/");
    } catch {
      return true;
    }
    const resolved = path.posix.resolve("/", path.posix.dirname(rel), target);
    if (PRIVATE_PATH.test(resolved) || PRIVATE_PATH.test(path.posix.resolve("/", target))) return true;
  }
  return false;
}

function scanLeaks(rel, text) {
  const hits = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const rule of LOCAL_PATH_PATTERNS) {
      if (rule.re.test(line)) {
        hits.push(`${rel}:${i + 1} (${rule.name})`);
      }
    }
    if (linksToPrivateFile(rel, line)) {
      hits.push(`${rel}:${i + 1} (private-cross-dir-link)`);
    }
    for (const rule of SECRET_PATTERNS) {
      if (rule.re.test(line)) {
        hits.push(`${rel}:${i + 1} (${rule.name})`);
      }
    }
  }
  return hits;
}

function walkMjsFiles(dir, rootDir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  const stack = [dir];
  while (stack.length > 0) {
    const cur = stack.pop();
    const entries = fs.readdirSync(cur, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      if (ent.isSymbolicLink()) continue;
      const abs = path.join(cur, ent.name);
      if (ent.isDirectory()) {
        stack.push(abs);
      } else if (ent.isFile() && ent.name.endsWith(".mjs")) {
        out.push(path.relative(rootDir, abs).replace(/\\/g, "/"));
      }
    }
  }
  return out.sort();
}

function collectWhitelistFiles(rootDir) {
  const files = [];
  const tplDir = path.join(rootDir, "05_Templates");
  if (fs.existsSync(tplDir)) {
    const entries = fs.readdirSync(tplDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      if (ent.isSymbolicLink() || !ent.isFile() || !ent.name.endsWith(".md")) continue;
      if (ent.name === "全局AGENTS.md") continue;
      files.push(`05_Templates/${ent.name}`);
    }
  }
  files.push(...walkMjsFiles(path.join(tplDir, "scripts"), rootDir));
  if (fs.existsSync(path.join(rootDir, "ai-memory.base"))) {
    files.push("ai-memory.base");
  }
  return files.sort();
}

function renderDeployment(original, files) {
  const sections = [...original.matchAll(/^## §7 文件模板参考\r?$/gm)];
  if (sections.length !== 1) return null;
  const start = sections[0].index;
  const body = original.slice(start);
  const eol = body.includes("\r\n") ? "\r\n" : "\n";
  const lines = body.split("\n");
  const heading = /^(?:### 7\.[15] `<库根>\/|#### `)([^`]+)`\s*$/;
  for (let i = 1; i < lines.length; i++) {
    if (/^#{1,2}\s/.test(lines[i])) break;
    const name = lines[i].match(heading)?.[1];
    if (!name) {
      if (/^####\s|^### 7\.[15]\b|^\s*`{3,}/.test(lines[i])) return null;
      continue;
    }
    if (!files.has(name)) return null;
    const text = files.get(name);
    files.delete(name);
    while (i + 1 < lines.length && !lines[i + 1].trim()) i++;
    const open = lines[++i]?.match(/^(`{3,})(\w*)\s*$/);
    if (!open) return null;
    let close = i + 1;
    while (close < lines.length && lines[close].trimEnd() !== open[1]) {
      const inner = lines[close].match(/^ {0,3}`{3,}/)?.[0].trim();
      if (inner?.length >= open[1].length || heading.test(lines[close]) ||
          /^### 7\.\d\b/.test(lines[close]) || (!files.size && /^##\s/.test(lines[close]))) return null;
      close++;
    }
    if (close === lines.length) return null;
    const longest = Math.max(0, ...(text.match(/`{3,}/g) ?? []).map(ticks => ticks.length));
    const fence = "`".repeat(Math.max(open[1].length, longest + 1));
    const payload = text.replace(/\n?$/, "\n").replace(/\n/g, eol);
    const ending = lines[close].endsWith("\r") ? "\r" : "";
    lines.splice(i, close - i + 1, fence + open[2] + eol + payload + fence + ending);
  }
  if (files.size) return null;
  return original.slice(0, start) + lines.join("\n");
}


function preparePrompt(sourceRoot, targetRoot, relativePath, planned, leakHits) {
  const source = fs.realpathSync(sourceRoot);
  const file = path.resolve(source, relativePath);
  if (path.isAbsolute(relativePath) || !file.startsWith(path.join(source, "03_Knowledge") + path.sep) ||
      !file.endsWith(".md")) return { error: "--prompt must be relative to the source and under 03_Knowledge" };
  const info = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!info?.isFile() || info.nlink !== 1 || fs.realpathSync(file) !== file) {
    return { error: "--prompt requires an existing Markdown file under the source 03_Knowledge directory" };
  }

  const files = new Map(planned.map(item => [item.rel, item.text]));
  const catalog = ["SCHEMA.md", "00_Inbox/README.md", "02_Reading/README.md",
    "03_Knowledge/README.md", "04_Projects/README.md", "06_Assets/README.md"];
  const target = fs.realpathSync(targetRoot);
  for (const rel of catalog) {
    const full = path.join(target, rel);
    if (!fs.lstatSync(full, { throwIfNoEntry: false })?.isFile() || fs.realpathSync(full) !== full) {
      return { error: `Missing or linked deployment source: ${rel}` };
    }
    let { text } = stripBomAndNormalizeLf(fs.readFileSync(full));
    if (rel === "06_Assets/README.md") {
      const parts = text.split(/^## 模板仓库配套资源$/m);
      if (parts.length !== 2) return { error: "Missing or duplicate assets boundary" };
      text = parts[0].trimEnd() + "\n";
    }
    leakHits.push(...scanLeaks(rel, text));
    files.set(rel, text);
  }

  const original = fs.readFileSync(file, "utf8");
  const count = files.size;
  const text = renderDeployment(original, files);
  if (text === null) return { error: "Deployment files require unique headings and complete code fences in section 7" };
  return { file, text, files: count, status: text === original ? "unchanged" : "update" };
}

function main() {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed.help) {
    console.log(
      "Usage: node 06_Assets/tools/sync-from-vault.mjs --source <vault-root> [--target <repo-root>] [--prompt <vault-relative-path>] [--apply] [--json]"
    );
    return 0;
  }
  if (parsed.error) {
    console.error(`[SYNC-FROM-VAULT] ${parsed.error}`);
    return 2;
  }

  const { opts } = parsed;
  const sourceRoot = path.resolve(opts.source);
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const targetRoot = opts.target ? path.resolve(opts.target) : path.resolve(scriptDir, "../..");

  if (!fs.existsSync(path.join(sourceRoot, "SCHEMA.md")) || !fs.existsSync(path.join(sourceRoot, "05_Templates"))) {
    console.error(`[SYNC-FROM-VAULT] Invalid --source vault (expected SCHEMA.md and 05_Templates/): ${sourceRoot}`);
    return 2;
  }
  if (!fs.existsSync(targetRoot)) {
    console.error(`[SYNC-FROM-VAULT] Target directory does not exist: ${targetRoot}`);
    return 2;
  }
  if (fs.realpathSync.native(sourceRoot) === fs.realpathSync.native(targetRoot)) {
    console.error("[SYNC-FROM-VAULT] Source and target must be different directories");
    return 2;
  }

  const sourceList = collectWhitelistFiles(sourceRoot);
  const targetSet = new Set(collectWhitelistFiles(targetRoot));
  const sourceSet = new Set(sourceList);
  const extraInTarget = [...targetSet].filter((rel) => !sourceSet.has(rel)).sort();

  const planned = [];
  const leakHits = [];
  const sanitizedRuleCounts = {};

  for (const rel of sourceList) {
    const rawBuf = fs.readFileSync(path.join(sourceRoot, rel));
    const { text, rulesApplied } = sanitizeTemplateContent(rel, rawBuf);
    for (const r of rulesApplied) {
      sanitizedRuleCounts[r] = (sanitizedRuleCounts[r] || 0) + 1;
    }

    leakHits.push(...scanLeaks(rel, text));

    const targetAbs = path.join(targetRoot, rel);
    let status = "create";
    if (fs.existsSync(targetAbs)) {
      const existingBuf = fs.readFileSync(targetAbs);
      status = Buffer.compare(existingBuf, Buffer.from(text, "utf8")) === 0 ? "unchanged" : "update";
    }
    planned.push({ rel, status, rulesApplied, text });
  }

  const prompt = opts.prompt ? preparePrompt(sourceRoot, targetRoot, opts.prompt, planned, leakHits) : null;
  if (prompt?.error) {
    console.error(`[SYNC-FROM-VAULT] ${prompt.error}`);
    return 2;
  }

  if (leakHits.length > 0) {
    const failReport = {
      ok: false,
      applied: false,
      mode: opts.apply ? "apply" : "dry-run",
      sourceRoot,
      targetRoot,
      leakHits,
    };
    if (opts.json) {
      console.log(JSON.stringify(failReport, null, 2));
    } else {
      console.error(`[SYNC-FROM-VAULT] Blocked by zero-leak gate (${leakHits.length} hit(s)); no files written.`);
      for (const hit of leakHits) {
        console.error(`  [LEAK] ${hit}`);
      }
    }
    return 1;
  }

  if (opts.apply) {
    for (const item of planned) {
      if (item.status === "unchanged") continue;
      const targetAbs = path.join(targetRoot, item.rel);
      fs.mkdirSync(path.dirname(targetAbs), { recursive: true });
      fs.writeFileSync(targetAbs, item.text, { encoding: "utf8" });
    }
    if (prompt?.status === "update") fs.writeFileSync(prompt.file, prompt.text, "utf8");
  }

  const counts = { unchanged: 0, update: 0, create: 0 };
  for (const item of planned) counts[item.status]++;

  const report = {
    ok: true,
    applied: opts.apply,
    mode: opts.apply ? "apply" : "dry-run",
    sourceRoot,
    targetRoot,
    counts,
    prompt: prompt ? { status: prompt.status, files: prompt.files } : undefined,
    sanitizedRuleCounts,
    extraInTarget,
    leakHits: [],
    files: planned.map(({ rel, status, rulesApplied }) => ({ rel, status, rulesApplied })),
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      `[SYNC-FROM-VAULT] mode=${report.mode} total=${planned.length} create=${counts.create} update=${counts.update} unchanged=${counts.unchanged} extraInTarget=${extraInTarget.length} leaks=0`
    );
    if (prompt) console.log(`  [prompt] ${prompt.status} files=${prompt.files}`);
    for (const item of planned) {
      if (item.status !== "unchanged" || item.rulesApplied.length > 0) {
        const rulesTag = item.rulesApplied.length > 0 ? ` [${item.rulesApplied.join(", ")}]` : "";
        console.log(`  [${item.status}] ${item.rel}${rulesTag}`);
      }
    }
    for (const extra of extraInTarget) {
      console.log(`  [extra-in-target] ${extra}`);
    }
  }

  return 0;
}

process.exitCode = main();
