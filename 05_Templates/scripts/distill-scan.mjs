import fs from "node:fs";
import path from "node:path";
import {
  daysBetweenCompactAndIso,
  extractLinks,
  isValidIsoDate,
  parseSchemaDistillState,
  resolveMemoryRoot,
  todayIsoLocal,
  toPosixRel,
  walkFiles,
} from "./lib/memory-common.mjs";

function parseArgs(argv) {
  const opts = {
    root: "",
    days: 30,
    today: todayIsoLocal(),
    emitDeleteCommands: false,
    json: false,
  };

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
    } else if (arg === "--emit-delete-commands") {
      opts.emitDeleteCommands = true;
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

function printHelp() {
  console.log(
    "Usage: node distill-scan.mjs [--root PATH] [--days 30] [--today YYYY-MM-DD] [--emit-delete-commands] [--json]"
  );
}

function scanDaily(root, opts) {
  const dailyRoot = path.join(root, "01_Daily");
  const projects = fs.readdirSync(dailyRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const expiredDirs = [];
  const retainedDirs = [];
  const emptyProjectsAfterCleanup = [];
  const nonDailyExpiredFiles = [];
  const byProjectExpired = {};

  for (const proj of projects) {
    const projDir = path.join(dailyRoot, proj);
    const children = fs.readdirSync(projDir, { withFileTypes: true });
    let projExpiredCount = 0;
    let projRetainedCount = 0;

    for (const ent of children) {
      if (!ent.isDirectory() || !/^\d{8}$/.test(ent.name)) continue;
      const age = daysBetweenCompactAndIso(ent.name, opts.today);
      if (age === null) continue;

      const dateDir = path.join(projDir, ent.name);
      const files = fs.readdirSync(dateDir, { withFileTypes: true }).filter((f) => f.isFile());
      let bytes = 0;
      const fileNames = [];
      for (const f of files) {
        const fp = path.join(dateDir, f.name);
        bytes += fs.statSync(fp).size;
        fileNames.push(f.name);
        if (age > opts.days && f.name !== "daily.md") {
          nonDailyExpiredFiles.push(toPosixRel(root, fp));
        }
      }

      const rec = {
        project: proj,
        date: ent.name,
        ageDays: age,
        relDir: `01_Daily/${proj}/${ent.name}`,
        absDir: dateDir,
        fileCount: files.length,
        bytes,
        files: fileNames,
      };

      if (age > opts.days) {
        expiredDirs.push(rec);
        projExpiredCount++;
        byProjectExpired[proj] = (byProjectExpired[proj] || 0) + 1;
      } else {
        retainedDirs.push(rec);
        projRetainedCount++;
      }
    }

    if (projExpiredCount > 0 && projRetainedCount === 0) {
      emptyProjectsAfterCleanup.push({
        project: proj,
        relDir: `01_Daily/${proj}`,
        absDir: projDir,
      });
    }
  }

  return {
    totalProjects: projects.length,
    expiredDirs,
    retainedDirs,
    emptyProjectsAfterCleanup,
    nonDailyExpiredFiles,
    byProjectExpired,
  };
}

function findBacklinksToExpired(root, expiredDirs) {
  const expiredSet = new Set(expiredDirs.map((d) => d.relDir));
  const backlinks = [];

  for (const area of ["03_Knowledge", "04_Projects"]) {
    const areaDir = path.join(root, area);
    const mdFiles = walkFiles(areaDir, { ext: ".md", followSymlinks: false });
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
  const parsed = parseArgs(process.argv.slice(2));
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

  const schemaText = fs.readFileSync(path.join(root, "SCHEMA.md"), "utf8");
  const stamp = parseSchemaDistillState(schemaText);
  const nextDateMatch = stamp.nextRaw ? stamp.nextRaw.match(/^(\d{4}-\d{2}-\d{2})/) : null;
  const nextDate = nextDateMatch ? nextDateMatch[1] : null;
  const due = nextDate ? nextDate <= opts.today : true;

  const daily = scanDaily(root, opts);
  const backlinks = findBacklinksToExpired(root, daily.expiredDirs);

  const expiredFilesCount = daily.expiredDirs.reduce((s, d) => s + d.fileCount, 0);
  const expiredBytes = daily.expiredDirs.reduce((s, d) => s + d.bytes, 0);
  const retainedFilesCount = daily.retainedDirs.reduce((s, d) => s + d.fileCount, 0);
  const retainedBytes = daily.retainedDirs.reduce((s, d) => s + d.bytes, 0);

  const result = {
    root,
    today: opts.today,
    thresholdDays: opts.days,
    schedule: {
      periodDays: stamp.periodDays,
      lastDistill: stamp.lastRaw,
      nextDistill: stamp.nextRaw,
      due,
    },
    summary: {
      totalDailyProjects: daily.totalProjects,
      expiredDateDirs: daily.expiredDirs.length,
      expiredFiles: expiredFilesCount,
      expiredBytes,
      retainedDateDirs: daily.retainedDirs.length,
      retainedFiles: retainedFilesCount,
      retainedBytes,
      emptyProjectsAfterCleanup: daily.emptyProjectsAfterCleanup.length,
      nonDailyExpiredFiles: daily.nonDailyExpiredFiles.length,
      backlinksToExpired: backlinks.length,
    },
    byProjectExpired: daily.byProjectExpired,
    nonDailyExpiredFiles: daily.nonDailyExpiredFiles,
    emptyProjectsAfterCleanup: daily.emptyProjectsAfterCleanup.map((p) => p.relDir),
    backlinks,
    expiredDirs: daily.expiredDirs.map((d) => ({
      relDir: d.relDir,
      absDir: d.absDir,
      ageDays: d.ageDays,
      fileCount: d.fileCount,
      bytes: d.bytes,
    })),
  };

  if (opts.emitDeleteCommands) {
    result.deleteCommands = [
      ...daily.expiredDirs.map((d) => `Remove-Item -LiteralPath '${d.absDir}' -Recurse`),
      ...daily.emptyProjectsAfterCleanup.map((p) => `Remove-Item -LiteralPath '${p.absDir}'`),
    ];
  }

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
    return 0;
  }

  console.log(`[DISTILL-SCAN] root=${root} today=${opts.today} threshold=>${opts.days}d`);
  console.log(
    `[SCHEDULE] period=${stamp.periodDays ?? "unknown"}d last="${stamp.lastRaw ?? "missing"}" next="${stamp.nextRaw ?? "missing"}" due=${due}`
  );
  console.log(
    `[EXPIRED] dirs=${result.summary.expiredDateDirs} files=${expiredFilesCount} bytes=${expiredBytes} emptyProjectsAfterCleanup=${result.summary.emptyProjectsAfterCleanup}`
  );
  console.log(
    `[RETAINED] dirs=${result.summary.retainedDateDirs} files=${retainedFilesCount} bytes=${retainedBytes}`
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
  if (opts.emitDeleteCommands && result.deleteCommands) {
    console.log("[DELETE-PREVIEW]");
    for (const cmd of result.deleteCommands) {
      console.log(cmd);
    }
  }
  return 0;
}

process.exitCode = main();
