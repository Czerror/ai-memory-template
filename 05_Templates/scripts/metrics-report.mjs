import fs from "node:fs";
import path from "node:path";
import {
  daysBetweenCompactAndIso,
  extractLinks,
  isValidIsoDate,
  parseSchemaDistillState,
  resolveMemoryRoot,
  todayIsoLocal,
  walkFiles,
} from "./lib/memory-common.mjs";

function parseArgs(argv) {
  const opts = { root: "", days: 30, today: todayIsoLocal(), json: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--root") {
      opts.root = argv[++i] || "";
    } else if (arg === "--days") {
      const raw = argv[++i];
      if (!raw || !/^\d+$/.test(raw) || Number(raw) <= 0) {
        return { error: `Invalid --days value: ${raw}` };
      }
      opts.days = Number(raw);
    } else if (arg === "--today") {
      const raw = argv[++i];
      if (!isValidIsoDate(raw)) {
        return { error: `Invalid --today ISO date: ${raw}` };
      }
      opts.today = raw;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg === "-h" || arg === "--help") {
      return { help: true };
    } else {
      return { error: `Unknown argument: ${arg}` };
    }
  }
  return { opts };
}

function formatRatio(num, den) {
  if (den <= 0) return `样本不足 (分子=${num} 分母=0)`;
  return `${num}/${den} (${((num * 100) / den).toFixed(1)}%)`;
}

function collectDailyMetrics(root, opts) {
  const dailyRoot = path.join(root, "01_Daily");
  const projects = fs.readdirSync(dailyRoot, { withFileTypes: true }).filter((d) => d.isDirectory());

  let totalFiles = 0;
  let totalBytes = 0;
  let expiredFiles = 0;
  let expiredBytes = 0;
  const projectTotals = [];

  for (const proj of projects) {
    const pDir = path.join(dailyRoot, proj.name);
    let pFiles = 0;
    let pBytes = 0;
    for (const d of fs.readdirSync(pDir, { withFileTypes: true })) {
      if (!d.isDirectory() || !/^\d{8}$/.test(d.name)) continue;
      const age = daysBetweenCompactAndIso(d.name, opts.today);
      if (age === null) continue;
      const dDir = path.join(pDir, d.name);
      for (const f of fs.readdirSync(dDir, { withFileTypes: true })) {
        if (!f.isFile()) continue;
        const sz = fs.statSync(path.join(dDir, f.name)).size;
        totalFiles++;
        totalBytes += sz;
        pFiles++;
        pBytes += sz;
        if (age > opts.days) {
          expiredFiles++;
          expiredBytes += sz;
        }
      }
    }
    projectTotals.push({ project: proj.name, files: pFiles, bytes: pBytes });
  }

  projectTotals.sort((a, b) => b.bytes - a.bytes);
  return {
    totalProjects: projects.length,
    totalFiles,
    totalBytes,
    expiredFiles,
    expiredBytes,
    topProjects: projectTotals.slice(0, 10),
  };
}

function collectKnowledgeMetrics(root) {
  const kDir = path.join(root, "03_Knowledge");
  if (!fs.existsSync(kDir)) return { projectDirs: 0, notePages: 0, indexedPages: 0 };

  let projectDirs = 0;
  let notePages = 0;
  let indexedPages = 0;
  const indexedPaths = new Set();

  for (const ent of fs.readdirSync(kDir, { withFileTypes: true })) {
    if (!ent.isDirectory() || ent.name === "archived-modules") continue;
    const sub = path.join(kDir, ent.name);
    const idx = path.join(sub, "index.md");
    if (fs.existsSync(idx)) {
      projectDirs++;
      const idxText = fs.readFileSync(idx, "utf8");
      for (const l of extractLinks(idxText)) {
        if (l.kind === "md") indexedPaths.add(path.resolve(sub, l.target));
        else if (l.kind === "wiki") indexedPaths.add(path.resolve(sub, `${l.target}.md`));
      }
    }
    for (const f of walkFiles(sub, { ext: ".md", followSymlinks: false })) {
      if (path.basename(f) === "index.md") continue;
      notePages++;
      if (indexedPaths.has(path.resolve(f))) indexedPages++;
    }
  }
  return { projectDirs, notePages, indexedPages };
}

function collectProjectsMetrics(root) {
  const pDir = path.join(root, "04_Projects");
  if (!fs.existsSync(pDir)) return { projectDirs: 0, symlinksTotal: 0, symlinksHealthy: 0 };

  let projectDirs = 0;
  let symlinksTotal = 0;
  let symlinksHealthy = 0;
  for (const ent of fs.readdirSync(pDir, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    projectDirs++;
    const sub = path.join(pDir, ent.name);
    for (const child of fs.readdirSync(sub, { withFileTypes: true })) {
      if (!child.isSymbolicLink()) continue;
      symlinksTotal++;
      if (fs.existsSync(path.join(sub, child.name))) symlinksHealthy++;
    }
  }
  return { projectDirs, symlinksTotal, symlinksHealthy };
}

function collectTemplatesMetrics(root) {
  const tDir = path.join(root, "05_Templates");
  if (!fs.existsSync(tDir)) return { templateMdCount: 0, indexedMdCount: 0, scriptCount: 0 };

  const readmePath = path.join(tDir, "README.md");
  const indexed = new Set();
  if (fs.existsSync(readmePath)) {
    for (const l of extractLinks(fs.readFileSync(readmePath, "utf8"))) {
      if (l.kind === "md") indexed.add(path.resolve(tDir, l.target));
    }
  }

  const topMds = fs.readdirSync(tDir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(".md") && e.name !== "README.md");
  let indexedMdCount = 0;
  for (const e of topMds) {
    if (indexed.has(path.resolve(tDir, e.name))) indexedMdCount++;
  }

  const scriptsDir = path.join(tDir, "scripts");
  const scriptCount = fs.existsSync(scriptsDir)
    ? walkFiles(scriptsDir, { ext: ".mjs", followSymlinks: false }).length
    : 0;

  return { templateMdCount: topMds.length, indexedMdCount, scriptCount };
}

function main() {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed.help) {
    console.log("Usage: node metrics-report.mjs [--root PATH] [--days 30] [--today YYYY-MM-DD] [--json]");
    return 0;
  }
  if (parsed.error) {
    console.error(`[METRICS] ${parsed.error}`);
    return 2;
  }

  const { opts } = parsed;
  const root = resolveMemoryRoot(opts.root);
  if (!root) {
    console.error("[METRICS] Unable to resolve .ai-memory root");
    return 2;
  }

  const schemaText = fs.readFileSync(path.join(root, "SCHEMA.md"), "utf8");
  const stamp = parseSchemaDistillState(schemaText);
  const nextDateMatch = stamp.nextRaw ? stamp.nextRaw.match(/^(\d{4}-\d{2}-\d{2})/) : null;
  const due = nextDateMatch ? nextDateMatch[1] <= opts.today : true;

  const daily = collectDailyMetrics(root, opts);
  const knowledge = collectKnowledgeMetrics(root);
  const projects = collectProjectsMetrics(root);
  const templates = collectTemplatesMetrics(root);
  const inboxDir = path.join(root, "00_Inbox");
  const inboxFiles = fs.existsSync(inboxDir)
    ? fs.readdirSync(inboxDir, { withFileTypes: true }).filter((e) => e.name !== "README.md").length
    : 0;

  const report = {
    root,
    today: opts.today,
    thresholdDays: opts.days,
    schedule: {
      periodDays: stamp.periodDays,
      lastDistill: stamp.lastRaw,
      nextDistill: stamp.nextRaw,
      due,
    },
    daily,
    knowledge,
    projects,
    templates,
    inboxItems: inboxFiles,
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
    return 0;
  }

  console.log(`[METRICS] root=${root} today=${opts.today}`);
  console.log(
    `[SCHEDULE] period=${stamp.periodDays ?? "unknown"}d last="${stamp.lastRaw ?? "missing"}" next="${stamp.nextRaw ?? "missing"}" due=${due}`
  );
  console.log(
    `[01_Daily] projects=${daily.totalProjects} files=${daily.totalFiles} bytes=${daily.totalBytes} expiredFiles(>${opts.days}d)=${formatRatio(daily.expiredFiles, daily.totalFiles)} expiredBytes=${formatRatio(daily.expiredBytes, daily.totalBytes)}`
  );
  console.log(
    `[03_Knowledge] projectDirs=${knowledge.projectDirs} notePages=${knowledge.notePages} indexed=${formatRatio(knowledge.indexedPages, knowledge.notePages)}`
  );
  console.log(
    `[04_Projects] projectDirs=${projects.projectDirs} dirLinksHealthy=${formatRatio(projects.symlinksHealthy, projects.symlinksTotal)}`
  );
  console.log(
    `[05_Templates] templates=${templates.templateMdCount} indexed=${formatRatio(templates.indexedMdCount, templates.templateMdCount)} scripts=${templates.scriptCount}`
  );
  console.log(`[00_Inbox] pendingItems=${inboxFiles}`);
  return 0;
}

process.exitCode = main();
