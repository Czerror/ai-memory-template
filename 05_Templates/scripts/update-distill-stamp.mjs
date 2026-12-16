import fs from "node:fs";
import path from "node:path";
import {
  addDaysIso,
  hasUtf8Bom,
  isValidIsoDate,
  parseMemoryArgs,
  parseSchemaDistillState,
  resolveMemoryRoot,
  todayIsoLocal,
} from "./lib/memory-common.mjs";

function main() {
  const parsed = parseMemoryArgs(process.argv.slice(2), { date: todayIsoLocal(), period: null, apply: false });
  if (parsed.help) {
    console.log("Usage: node update-distill-stamp.mjs [--root PATH] [--date YYYY-MM-DD] [--period 7] [--apply] [--json]");
    return 0;
  }
  if (parsed.error) {
    console.error(`[STAMP-UPDATE] ${parsed.error}`);
    return 2;
  }

  const { opts } = parsed;
  const root = resolveMemoryRoot(opts.root);
  if (!root) {
    console.error("[STAMP-UPDATE] Unable to resolve .ai-memory root");
    return 2;
  }

  const schemaPath = path.join(root, "SCHEMA.md");
  const buf = fs.readFileSync(schemaPath);
  if (hasUtf8Bom(buf)) {
    console.error("[STAMP-UPDATE] SCHEMA.md contains UTF-8 BOM");
    return 1;
  }

  const rawText = buf.toString("utf8");
  const eol = rawText.includes("\r\n") ? "\r\n" : "\n";
  const state = parseSchemaDistillState(rawText);

  if (state.lastHits.length !== 1 || state.nextHits.length !== 1) {
    console.error(
      `[STAMP-UPDATE] Expected exactly 1 hit for 上次沉淀时间 (${state.lastHits.length}) and 下次沉淀时间 (${state.nextHits.length})`
    );
    return 1;
  }

  const period = opts.period ?? state.periodDays;
  if (!period || period <= 0) {
    console.error("[STAMP-UPDATE] Unable to determine valid 沉淀周期 days");
    return 1;
  }

  const nextDate = addDaysIso(opts.date, period);
  if (!isValidIsoDate(nextDate)) {
    console.error("[STAMP-UPDATE] Next date is outside the supported range");
    return 2;
  }
  const lines = rawText.split(/\r?\n/);
  const lastIdx = state.lastHits[0] - 1;
  const nextIdx = state.nextHits[0] - 1;

  const beforeLast = lines[lastIdx];
  const beforeNext = lines[nextIdx];
  const afterLast = `- **上次沉淀时间**：${opts.date}`;
  const afterNext = `- **下次沉淀时间**：${nextDate}`;

  lines[lastIdx] = afterLast;
  lines[nextIdx] = afterNext;
  const updatedText = lines.join(eol);
  const beforeCount = rawText.split(/\r?\n/).length;
  const afterCount = updatedText.split(/\r?\n/).length;

  if (beforeCount !== afterCount) {
    console.error(`[STAMP-UPDATE] Line count invariant violated: ${beforeCount} -> ${afterCount}`);
    return 1;
  }

  if (opts.apply) {
    fs.writeFileSync(schemaPath, updatedText, { encoding: "utf8" });
  }

  const result = {
    applied: opts.apply,
    schemaPath,
    periodDays: period,
    lineCount: afterCount,
    changes: [
      { line: state.lastHits[0], before: beforeLast, after: afterLast },
      { line: state.nextHits[0], before: beforeNext, after: afterNext },
    ],
  };

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`[STAMP-UPDATE] mode=${opts.apply ? "apply" : "dry-run"} lines=${afterCount} period=${period}d`);
    for (const c of result.changes) {
      console.log(`  L${c.line}: "${c.before}" -> "${c.after}"`);
    }
  }
  return 0;
}

process.exitCode = main();
