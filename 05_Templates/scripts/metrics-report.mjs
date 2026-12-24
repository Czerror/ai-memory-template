import fs from "node:fs";
import path from "node:path";
import {
  auditNavigation,
  DAILY_RETENTION_DAYS,
  parseDailyArgs,
  pendingInbox,
  readSchedule,
  resolveMemoryRoot,
  scanDaily,
  walkFiles,
} from "./lib/memory-common.mjs";

function formatRatio(num, den) {
  if (den <= 0) return `样本不足 (分子=${num} 分母=0)`;
  return `${num}/${den} (${((num * 100) / den).toFixed(1)}%)`;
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

function main() {
  const parsed = parseDailyArgs(process.argv.slice(2), false);
  if (parsed.help) {
    console.log(`Usage: node metrics-report.mjs [--root PATH] [--days ${DAILY_RETENTION_DAYS}] [--today YYYY-MM-DD] [--json]`);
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

  const schedule = readSchedule(root, opts.today);
  const { totals: daily } = scanDaily(root, opts);
  const nav = auditNavigation(root);
  const knowledge = nav.knowledge;
  const projects = collectProjectsMetrics(root);
  const { total: templateMdCount, indexed: indexedMdCount } = nav.stats["05_Templates"];
  const scriptCount = walkFiles(path.join(root, "05_Templates", "scripts"), { ext: ".mjs" }).length;
  const templates = { templateMdCount, indexedMdCount, scriptCount };
  const inboxFiles = pendingInbox(root).length;

  const report = {
    root,
    today: opts.today,
    thresholdDays: opts.days,
    schedule,
    daily,
    knowledge,
    projects,
    templates,
    inboxItems: inboxFiles,
    reading: nav.stats["02_Reading"],
    assets: nav.stats["06_Assets"],
    unindexed: nav.unindexed.length,
    duplicateEntries: nav.duplicates.length,
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
    return 0;
  }

  console.log(`[METRICS] root=${root} today=${opts.today}`);
  console.log(
    `[SCHEDULE] period=${schedule.periodDays ?? "unknown"}d last="${schedule.lastDistill ?? "missing"}" next="${schedule.nextDistill ?? "missing"}" due=${schedule.due}`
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
  for (const area of ["02_Reading", "06_Assets"]) {
    const { total, indexed } = nav.stats[area];
    console.log(`[${area}] entries=${total} indexed=${indexed}`);
  }
  console.log(`[INDEX] unindexed=${nav.unindexed.length} duplicates=${nav.duplicates.length}`);
  return 0;
}

process.exitCode = main();
