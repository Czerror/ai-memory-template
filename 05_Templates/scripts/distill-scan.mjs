import fs from "node:fs";
import path from "node:path";
import {
  extractLinks,
  parseDailyArgs,
  readSchedule,
  resolveMemoryRoot,
  scanDaily,
  toPosixRel,
  walkFiles,
} from "./lib/memory-common.mjs";

function printHelp() {
  console.log(
    "Usage: node distill-scan.mjs [--root PATH] [--days 30] [--today YYYY-MM-DD] [--emit-delete-commands] [--json]"
  );
}

function findBacklinksToExpired(root, expiredDirs) {
  const expiredSet = new Set(expiredDirs.map((d) => d.relDir));
  const backlinks = [];

  for (const area of ["03_Knowledge", "04_Projects"]) {
    const areaDir = path.join(root, area);
    const mdFiles = walkFiles(areaDir, { ext: ".md" });
    for (const fp of mdFiles) {
      const text = fs.readFileSync(fp, "utf8");
      const links = extractLinks(text);
      for (const link of links) {
        let resolvedRel = "";
        if (link.kind === "md") {
          const absTarget = path.resolve(path.dirname(fp), link.target);
          resolvedRel = toPosixRel(root, absTarget);
        } else if (link.kind === "wiki") {
          resolvedRel = link.target.replace(/^\/+/, "");
        }
        const m = resolvedRel.match(/^(01_Daily\/[^/]+\/\d{8})(?:\/|$)/);
        if (m && expiredSet.has(m[1])) {
          backlinks.push({
            source: toPosixRel(root, fp),
            line: link.line,
            kind: link.kind,
            target: link.target,
            matchedDir: m[1],
          });
        }
      }
    }
  }
  return backlinks;
}

function main() {
  const parsed = parseDailyArgs(process.argv.slice(2), true);
  if (parsed.help) {
    printHelp();
    return 0;
  }
  if (parsed.error) {
    console.error(`[DISTILL-SCAN] ${parsed.error}`);
    return 2;
  }

  const { opts } = parsed;
  const root = resolveMemoryRoot(opts.root);
  if (!root) {
    console.error("[DISTILL-SCAN] Unable to resolve .ai-memory root (use --root or AI_MEMORY_DIR)");
    return 2;
  }

  const schedule = readSchedule(root, opts.today);
  const daily = scanDaily(root, opts);
  const { totalProjects, expiredFiles, expiredBytes, totalFiles, totalBytes } = daily.totals;
  const backlinks = daily.expiredDirs.length ? findBacklinksToExpired(root, daily.expiredDirs) : [];
  const retainedFiles = totalFiles - expiredFiles;
  const retainedBytes = totalBytes - expiredBytes;

  const result = {
    root,
    today: opts.today,
    thresholdDays: opts.days,
    schedule,
    summary: {
      totalDailyProjects: totalProjects,
      expiredDateDirs: daily.expiredDirs.length,
      expiredFiles,
      expiredBytes,
      retainedDateDirs: daily.retainedDateDirs,
      retainedFiles,
      retainedBytes,
      emptyProjectsAfterCleanup: daily.emptyProjectsAfterCleanup.length,
      nonDailyExpiredFiles: daily.nonDailyExpiredFiles.length,
      backlinksToExpired: backlinks.length,
    },
    byProjectExpired: daily.byProjectExpired,
    nonDailyExpiredFiles: daily.nonDailyExpiredFiles,
    emptyProjectsAfterCleanup: daily.emptyProjectsAfterCleanup,
    backlinks,
    expiredDirs: daily.expiredDirs,
  };

  if (opts["emit-delete-commands"]) {
    const blocked = daily.blockedDirs;
    for (const link of backlinks) blocked.add(link.matchedDir);
    const heldProjects = new Set([...blocked].map(dir => path.posix.dirname(dir)));
    const quote = file => "'" + file.replaceAll("'", "''") + "'";
    result.skippedDeleteDirs = daily.expiredDirs.filter(d => blocked.has(d.relDir)).map(d => d.relDir);
    result.deleteCommands = [
      ...daily.expiredDirs.filter(d => !blocked.has(d.relDir))
        .map(d => "Remove-Item -LiteralPath " + quote(d.absDir) + " -Recurse"),
      ...daily.emptyProjectsAfterCleanup.filter(dir => !heldProjects.has(dir))
        .map(dir => "Remove-Item -LiteralPath " + quote(path.join(root, dir))),
    ];
  }

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
    return 0;
  }

  console.log(`[DISTILL-SCAN] root=${root} today=${opts.today} threshold=>${opts.days}d`);
  console.log(
    `[SCHEDULE] period=${schedule.periodDays ?? "unknown"}d last="${schedule.lastDistill ?? "missing"}" next="${schedule.nextDistill ?? "missing"}" due=${schedule.due}`
  );
  console.log(
    `[EXPIRED] dirs=${result.summary.expiredDateDirs} files=${expiredFiles} bytes=${expiredBytes} emptyProjectsAfterCleanup=${result.summary.emptyProjectsAfterCleanup}`
  );
  console.log(
    `[RETAINED] dirs=${result.summary.retainedDateDirs} files=${retainedFiles} bytes=${retainedBytes}`
  );
  if (daily.nonDailyExpiredFiles.length > 0) {
    console.log(`[NON-DAILY] ${daily.nonDailyExpiredFiles.join(", ")}`);
  }
  if (backlinks.length > 0) {
    console.log(`[BACKLINKS] ${backlinks.length} link(s) point to expired logs:`);
    for (const b of backlinks) {
      console.log(`  - ${b.source}:${b.line} -> ${b.target} (${b.matchedDir})`);
    }
  }
  if (result.deleteCommands) {
    for (const dir of result.skippedDeleteDirs) console.log("[REVIEW] " + dir);
    console.log("[DELETE-PREVIEW]");
    for (const cmd of result.deleteCommands) {
      console.log(cmd);
    }
  }
  return 0;
}

process.exitCode = main();
