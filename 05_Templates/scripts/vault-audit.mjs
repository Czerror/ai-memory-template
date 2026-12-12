import fs from "node:fs";
import path from "node:path";
import {
  VALID_NOTE_TYPES,
  extractLinks,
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
  const opts = { root: "", files: [], json: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--root") {
      opts.root = argv[++i] || "";
    } else if (arg === "--files") {
      const raw = argv[++i] || "";
      opts.files = raw.split(",").map((s) => s.trim()).filter(Boolean);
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

function checkNavLinks(root) {
  const brokenLinks = [];
  const navDocs = [
    path.join(root, "SCHEMA.md"),
    ...["00_Inbox", "02_Reading", "03_Knowledge", "04_Projects", "05_Templates", "06_Assets"].map((d) =>
      path.join(root, d, "README.md")
    ),
  ];

  for (const area of ["03_Knowledge", "04_Projects"]) {
    const areaDir = path.join(root, area);
    if (!fs.existsSync(areaDir)) continue;
    for (const ent of fs.readdirSync(areaDir, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      const idx = path.join(areaDir, ent.name, "index.md");
      if (fs.existsSync(idx)) navDocs.push(idx);
    }
  }

  for (const docPath of navDocs) {
    if (!fs.existsSync(docPath)) continue;
    const text = fs.readFileSync(docPath, "utf8");
    const relDoc = toPosixRel(root, docPath);
    for (const link of extractLinks(text)) {
      if (link.kind !== "md") continue;
      const targetAbs = path.resolve(path.dirname(docPath), link.target);
      if (!fs.existsSync(targetAbs)) {
        brokenLinks.push(`${relDoc}:${link.line} -> ${link.target}`);
      }
    }
  }
  return brokenLinks;
}

function findOrphanKnowledgePages(root) {
  const orphans = [];
  const kDir = path.join(root, "03_Knowledge");
  if (!fs.existsSync(kDir)) return orphans;

  for (const ent of fs.readdirSync(kDir, { withFileTypes: true })) {
    if (!ent.isDirectory() || ent.name === "archived-modules") continue;
    const projDir = path.join(kDir, ent.name);
    const idxPath = path.join(projDir, "index.md");
    if (!fs.existsSync(idxPath)) continue;

    const idxText = fs.readFileSync(idxPath, "utf8");
    const linked = new Set();
    for (const link of extractLinks(idxText)) {
      if (link.kind === "md") {
        linked.add(path.resolve(projDir, link.target));
      } else if (link.kind === "wiki") {
        linked.add(path.resolve(root, `${link.target}.md`));
        linked.add(path.resolve(projDir, `${link.target}.md`));
      }
    }

    for (const f of walkFiles(projDir, { ext: ".md", followSymlinks: false })) {
      if (path.basename(f) === "index.md") continue;
      if (!linked.has(path.resolve(f))) {
        orphans.push(toPosixRel(root, f));
      }
    }
  }
  return orphans;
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
    console.log("Usage: node vault-audit.mjs [--root PATH] [--files p1,p2] [--json]");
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
  let brokenLinks = [];
  let orphanWarnings = [];

  if (opts.files.length > 0) {
    for (const raw of opts.files) {
      const abs = path.isAbsolute(raw) ? raw : path.resolve(root, raw);
      if (!fs.existsSync(abs)) {
        noteFrontmatterErrors.push(`${raw}: file not found`);
        continue;
      }
      const buf = fs.readFileSync(abs);
      const rel = toPosixRel(root, abs);
      if (hasUtf8Bom(buf)) bomErrors.push(rel);
      const text = buf.toString("utf8");
      noteFrontmatterErrors.push(...checkNoteFrontmatter(text, rel));
      secretHits.push(...scanSecrets(text, rel));
    }
  } else {
    const checkAreas = [
      path.join(root, "SCHEMA.md"),
      ...walkFiles(path.join(root, "01_Daily"), { ext: ".md", followSymlinks: false }),
      ...walkFiles(path.join(root, "03_Knowledge"), { ext: ".md", followSymlinks: false }),
      ...walkFiles(path.join(root, "04_Projects"), { ext: ".md", followSymlinks: false }),
      ...walkFiles(path.join(root, "05_Templates"), { ext: ".md", followSymlinks: false }),
    ];

    for (const fp of checkAreas) {
      if (!fs.existsSync(fp)) continue;
      const rel = toPosixRel(root, fp);
      const buf = fs.readFileSync(fp);
      if (hasUtf8Bom(buf)) bomErrors.push(rel);

      const text = buf.toString("utf8");
      if (rel.startsWith("01_Daily/") && path.basename(fp) === "daily.md") {
        const lines = text.split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
          if (lines[i] === "---") {
            dailyFrontmatterErrors.push(`${rel}:${i + 1}`);
          }
        }
      }

      if ((rel.startsWith("03_Knowledge/") || rel.startsWith("04_Projects/")) && !isArchivedKnowledge(rel)) {
        noteFrontmatterErrors.push(...checkNoteFrontmatter(text, rel));
      }

      if (!isArchivedKnowledge(rel)) {
        secretHits.push(...scanSecrets(text, rel));
      }
    }

    brokenLinks = checkNavLinks(root);
    orphanWarnings = findOrphanKnowledgePages(root);
  }

  const totalErrors =
    bomErrors.length +
    dailyFrontmatterErrors.length +
    noteFrontmatterErrors.length +
    brokenLinks.length +
    secretHits.length;

  const report = {
    ok: totalErrors === 0,
    root,
    errors: {
      bom: bomErrors,
      dailyFrontmatter: dailyFrontmatterErrors,
      noteFrontmatter: noteFrontmatterErrors,
      brokenLinks,
      secrets: secretHits,
    },
    warnings: {
      orphanKnowledgePages: orphanWarnings,
    },
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      `[VAULT-AUDIT] ok=${report.ok} bom=${bomErrors.length} dailyFm=${dailyFrontmatterErrors.length} noteFm=${noteFrontmatterErrors.length} brokenLinks=${brokenLinks.length} secrets=${secretHits.length} orphanWarnings=${orphanWarnings.length}`
    );
    for (const [group, list] of Object.entries(report.errors)) {
      for (const item of list) {
        console.log(`  [FAIL:${group}] ${item}`);
      }
    }
    for (const item of orphanWarnings) {
      console.log(`  [WARN:orphan] ${item}`);
    }
  }

  return totalErrors === 0 ? 0 : 1;
}

process.exitCode = main();
