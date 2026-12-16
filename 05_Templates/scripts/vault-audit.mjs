import fs from "node:fs";
import path from "node:path";
import {
  VALID_NOTE_TYPES,
  auditNavigation,
  pendingInbox,
  hasUtf8Bom,
  isValidIsoDate,
  parseFrontmatter,
  resolveMemoryRoot,
  toPosixRel,
  walkFiles,
} from "./lib/memory-common.mjs";

const SECRET_PATTERNS = [
  { name: "private-key-header", re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
  { name: "github-pat-classic", re: /\bghp_[A-Za-z0-9]{36}\b/ },
  { name: "github-oauth-token", re: /\bgho_[A-Za-z0-9]{36}\b/ },
  { name: "aws-access-key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "google-api-key", re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: "generic-sk-token", re: /\bsk-[A-Za-z0-9]{20,}\b/ },
];

function parseArgs(argv) {
  const opts = { root: "", files: [], json: false, inbox: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--root") {
      opts.root = argv[++i];
      if (!opts.root || opts.root.startsWith("--")) return { error: "Missing --root path" };
    } else if (arg === "--inbox") {
      opts.inbox = true;
    } else if (arg === "--files") {
      const raw = argv[++i] || "";
      opts.files = raw.split(",").map((s) => s.trim()).filter(Boolean);
      if (!opts.files.length || raw.startsWith("--")) return { error: "Missing --files paths" };
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg === "-h" || arg === "--help") {
      return { help: true };
    } else {
      return { error: `Unknown argument: ${arg}` };
    }
  }
  if (opts.files.length && opts.inbox) return { error: "--files and --inbox are separate modes" };
  return { opts };
}

function isArchivedKnowledge(rel) {
  return rel.startsWith("03_Knowledge/archived-modules/");
}

function checkSpecialFields(text, fmFields, rel) {
  const errors = [];
  if (fmFields.err) {
    const typ = fmFields.type || "";
    if (typ === "决策失败型" || /-\s*类型:\s*决策失败型/.test(text)) {
      for (const req of ["错判点", "正确判据", "盲区"]) {
        if (!new RegExp(`^-\\s*${req}\\s*:`, "m").test(text)) {
          errors.push(`${rel}: 决策失败型 ERR missing field "${req}"`);
        }
      }
    }
  }
  if (fmFields.suc) {
    for (const req of ["场景", "做法", "验证证据", "Revisit if"]) {
      if (!new RegExp(`^-\\s*${req}\\s*:`, "m").test(text)) {
        errors.push(`${rel}: SUC entry missing field "${req}"`);
      }
    }
  }
  return errors;
}

function checkNoteFrontmatter(text, rel) {
  const errors = [];
  const fm = parseFrontmatter(text);
  if (!fm.exists) return errors;
  if (!fm.valid) {
    errors.push(`${rel}: invalid frontmatter (${fm.error})`);
    return errors;
  }

  // Backed-up skills and PLAN documents use their own frontmatter.
  if (rel.startsWith("04_Projects/") && rel.includes("/scratch/") && rel.includes("/files/")) {
    if (rel.endsWith("/SKILL.md") && fm.fields.name && fm.fields.description) return errors;
    if (rel.endsWith("/PLAN.md") && fm.fields.type === "plan") return errors;
  }

  if (fm.fields.err || fm.fields.suc) {
    return checkSpecialFields(text, fm.fields, rel);
  }

  if (!fm.fields.repo) {
    errors.push(`${rel}: frontmatter missing "repo"`);
  }
  if (!fm.fields.date || !isValidIsoDate(fm.fields.date)) {
    errors.push(`${rel}: invalid frontmatter date "${fm.fields.date || ""}"`);
  }
  if (!fm.fields.type || !VALID_NOTE_TYPES.has(fm.fields.type)) {
    errors.push(`${rel}: invalid frontmatter type "${fm.fields.type || ""}"`);
  }
  return errors;
}

function scanSecrets(text, rel) {
  const hits = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const rule of SECRET_PATTERNS) {
      if (rule.re.test(line)) {
        hits.push(`${rel}:${i + 1} (${rule.name})`);
      }
    }
  }
  return hits;
}

function main() {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed.help) {
    console.log("Usage: node vault-audit.mjs [--root PATH] [--files p1,p2 | --inbox] [--json]");
    return 0;
  }
  if (parsed.error) {
    console.error(`[VAULT-AUDIT] ${parsed.error}`);
    return 2;
  }

  const { opts } = parsed;
  const root = resolveMemoryRoot(opts.root);
  if (!root) {
    console.error("[VAULT-AUDIT] Unable to resolve .ai-memory root");
    return 2;
  }

  const bomErrors = [];
  const dailyFrontmatterErrors = [];
  const noteFrontmatterErrors = [];
  const secretHits = [];
  const targeted = opts.files.length > 0;
  const inbox = targeted ? [] : pendingInbox(root);
  const nav = targeted ? null : auditNavigation(root);
  const { brokenLinks = [], unindexed = [], duplicates = [], orphans = [], assetPaths = [] } = nav ?? {};

  if (!opts.inbox) {
    const files = targeted ? opts.files.map(file => path.resolve(root, file)) : [
      path.join(root, "SCHEMA.md"),
      ...["01_Daily", "03_Knowledge", "04_Projects", "05_Templates"].flatMap(area =>
        walkFiles(path.join(root, area), { ext: ".md" })),
    ];
    for (const file of files) {
      const rel = toPosixRel(root, file);
      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
        noteFrontmatterErrors.push(`${rel}: file not found`);
        continue;
      }
      const buf = fs.readFileSync(file);
      if (hasUtf8Bom(buf)) bomErrors.push(rel);
      const text = buf.toString("utf8");
      if (rel.startsWith("01_Daily/") && path.basename(file) === "daily.md") {
        text.split(/\r?\n/).forEach((line, i) => {
          if (line === "---") dailyFrontmatterErrors.push(`${rel}:${i + 1}`);
        });
      }
      if (!targeted && isArchivedKnowledge(rel)) continue;
      if (rel.startsWith("03_Knowledge/") || rel.startsWith("04_Projects/")) {
        noteFrontmatterErrors.push(...checkNoteFrontmatter(text, rel));
      }
      secretHits.push(...scanSecrets(text, rel));
    }
  }

  const totalErrors =
    bomErrors.length +
    dailyFrontmatterErrors.length +
    noteFrontmatterErrors.length +
    brokenLinks.length +
    unindexed.length +
    secretHits.length;

  const report = {
    ok: totalErrors === 0,
    root,
    inbox: targeted ? undefined : inbox,
    coverage: nav?.stats,
    errors: {
      unindexed,
      bom: bomErrors,
      dailyFrontmatter: dailyFrontmatterErrors,
      noteFrontmatter: noteFrontmatterErrors,
      brokenLinks,
      secrets: secretHits,
    },
    warnings: {
      orphanKnowledgePages: orphans,
      duplicateEntries: duplicates,
      assetPaths,
    },
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      `[VAULT-AUDIT] ok=${report.ok} bom=${bomErrors.length} dailyFm=${dailyFrontmatterErrors.length} noteFm=${noteFrontmatterErrors.length} brokenLinks=${brokenLinks.length} secrets=${secretHits.length} inbox=${inbox.length} unindexed=${unindexed.length} duplicates=${duplicates.length} orphanWarnings=${orphans.length}`
    );
    for (const item of inbox) console.log(`  [INBOX:${item.kind}] ${item.path}`);
    for (const [group, list] of Object.entries(report.errors)) {
      for (const item of list) {
        console.log(`  [FAIL:${group}] ${item}`);
      }
    }
    for (const [group, list] of Object.entries(report.warnings)) {
      for (const item of list) console.log(`  [WARN:${group}] ${item}`);
    }
  }

  return totalErrors === 0 ? 0 : 1;
}

process.exitCode = main();
