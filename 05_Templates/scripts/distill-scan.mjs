import fs from "node:fs";
import path from "node:path";
import {
  extractLinks,
  linkPath,
  DAILY_RETENTION_DAYS,
  parseDailyArgs,
  readSchedule,
  resolveMemoryRoot,
  scanDaily,
  toPosixRel,
  walkFiles,
} from "./lib/memory-common.mjs";

function printHelp() {
  console.log(
    `Usage: node distill-scan.mjs [--root PATH] [--days ${DAILY_RETENTION_DAYS}] [--today YYYY-MM-DD] [--emit-delete-commands] [--json]`
  );
}

function findBacklinksToExpired(root, expiredDirs) {
  const key = rel => process.platform === "win32" ? rel.toLowerCase() : rel;
  const expired = new Map(expiredDirs.map(d => [key(d.relDir), d.relDir]));
  const backlinks = [];

  for (const area of ["01_Daily", "03_Knowledge", "04_Projects"]) {
    const areaDir = path.join(root, area);
    const mdFiles = walkFiles(areaDir, { ext: ".md" });
    for (const fp of mdFiles) {
      const source = toPosixRel(root, fp);
      const sourceDir = source.split("/").slice(0, 3).join("/");
      const text = fs.readFileSync(fp, "utf8");
      const links = extractLinks(text);
      for (const link of links) {
        const target = linkPath(root, path.dirname(fp), link);
        const rel = toPosixRel(root, target).split("/").slice(0, 3).join("/");
        const matchedDir = expired.get(key(rel));
        if (matchedDir && key(sourceDir) !== key(matchedDir)) {
          backlinks.push({
            source,
            line: link.line,
            kind: link.kind,
            target: link.target,
            matchedDir,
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

  const blocked = daily.blockedDirs;
  for (const link of backlinks) blocked.add(link.matchedDir);
  const heldProjects = new Set([...blocked].map(dir => path.posix.dirname(dir)));
  const emptyProjects = daily.emptyProjectsAfterCleanup.filter(dir => !heldProjects.has(dir));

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
      emptyProjectsAfterCleanup: emptyProjects.length,
      nonDailyExpiredFiles: daily.nonDailyExpiredFiles.length,
      backlinksToExpired: backlinks.length,
    },
    byProjectExpired: daily.byProjectExpired,
    nonDailyExpiredFiles: daily.nonDailyExpiredFiles,
    emptyProjectsAfterCleanup: emptyProjects,
    backlinks,
    expiredDirs: daily.expiredDirs,
  };

  if (opts["emit-delete-commands"]) {
    const quote = file => "'" + file.replaceAll("'", "''") + "'";
    result.skippedDeleteDirs = daily.expiredDirs.filter(d => blocked.has(d.relDir)).map(d => d.relDir);
    result.deleteCommands = [
      ...daily.expiredDirs.filter(d => !blocked.has(d.relDir))
        .map(d => "Remove-Item -LiteralPath " + quote(d.absDir) + " -Recurse"),
      ...emptyProjects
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
