#!/usr/bin/env python3
"""Read-only self-check for the ask-me skill package.

Checks:
  1. UTF-8 without BOM across all text files.
  2. SKILL.md frontmatter validity, no unescaped backslash in double-quoted
     description, and short-description parity with agents/openai.yaml.
  3. Local Markdown relative links and #heading anchors (ignoring fenced code).
  4. Reachability of every file under references/ from SKILL.md (zero orphans).
  5. Optional --sync-check <dir> byte-for-byte SHA-256 parity with a copy.

Exit codes: 0 = pass, 1 = defects found, 2 = invalid arguments or paths.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import stat
import sys
from collections import deque
from pathlib import Path
from urllib.parse import unquote

try:
    import yaml  # type: ignore
except ImportError:  # pragma: no cover
    yaml = None

TEXT_SUFFIXES = {".md", ".yaml", ".yml", ".py", ".json", ".txt", ".ps1"}
LINK_RE = re.compile(r"(?<!!)\[[^\]]+\]\(([^)]+)\)")
HEADING_RE = re.compile(r"^#{1,6}\s+(.+?)\s*$", re.MULTILINE)
FENCE_RE = re.compile(r"^```.*?^```", re.MULTILINE | re.DOTALL)
INLINE_CODE_RE = re.compile(r"`[^`\n]+`")


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def strip_code(md_text: str) -> str:
    no_fence = FENCE_RE.sub("", md_text)
    return INLINE_CODE_RE.sub("", no_fence)


def normalize_anchor(raw: str) -> set[str]:
    """Return acceptable normalized forms for a Markdown heading/anchor."""
    text = unquote(raw).strip().lstrip("#").strip()
    text = re.sub(r"`([^`]*)`", r"\1", text)
    lower = text.lower()
    collapsed = re.sub(r"\s+", "-", lower)
    no_punct = re.sub(r"[^\w\u4e00-\u9fff\-]", "", collapsed)
    no_punct_compact = re.sub(r"-+", "-", no_punct).strip("-")
    return {lower, collapsed, no_punct, no_punct_compact}


def extract_heading_anchors(md_text: str) -> set[str]:
    anchors: set[str] = set()
    clean = FENCE_RE.sub("", md_text)
    for m in HEADING_RE.finditer(clean):
        heading = re.sub(r"\s+#+\s*$", "", m.group(1)).strip()
        anchors.update(normalize_anchor(heading))
    return anchors


def extract_frontmatter(skill_md: str) -> tuple[str | None, str | None]:
    lines = skill_md.splitlines()
    if not lines or lines[0].strip() != "---":
        return None, "missing opening frontmatter delimiter '---'"
    for idx in range(1, len(lines)):
        if lines[idx].strip() == "---":
            return "\n".join(lines[1:idx]), None
    return None, "missing closing frontmatter delimiter '---'"


def parse_yaml_minimal(raw: str) -> dict:
    if yaml is not None:
        data = yaml.safe_load(raw)
        if not isinstance(data, dict):
            raise ValueError("YAML root must be a mapping")
        return data
    # Fallback parser for simple 2-level mappings when PyYAML is absent.
    result: dict = {}
    section: str | None = None
    for line in raw.splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        indent = len(line) - len(line.lstrip(" "))
        key, sep, val = line.strip().partition(":")
        if not sep:
            continue
        val = val.strip()
        if (val.startswith('"') and val.endswith('"')) or (
            val.startswith("'") and val.endswith("'")
        ):
            val = val[1:-1]
        if indent == 0:
            if val == "":
                result[key] = {}
                section = key
            else:
                result[key] = val
                section = None
        elif section and isinstance(result.get(section), dict):
            result[section][key] = val
    return result


def collect_files(root: Path, errors: list[str]) -> tuple[list[Path], set[Path]]:
    files: list[Path] = []
    directories = {root}
    pending = [root]
    while pending:
        for path in pending.pop().iterdir():
            if path.name == "__pycache__":
                continue
            info = path.lstat()
            if stat.S_ISLNK(info.st_mode) or (
                os.name == "nt" and info.st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT
            ):
                errors.append(f"Linked package entry: {path.relative_to(root).as_posix()}")
            elif stat.S_ISDIR(info.st_mode):
                directories.add(path)
                pending.append(path)
            elif stat.S_ISREG(info.st_mode):
                files.append(path)
    return sorted(files), directories


def run_selfcheck(root: Path, sync_dir: Path | None) -> dict:
    errors: list[str] = []
    warnings: list[str] = []

    root = root.resolve()
    all_files, directories = collect_files(root, errors)
    package_paths = directories.union(all_files)
    texts: dict[Path, str] = {}
    bom_files: list[str] = []
    for f in all_files:
        if f.suffix.lower() not in TEXT_SUFFIXES and f.name != "LICENSE":
            continue
        raw_bytes = f.read_bytes()
        rel = f.relative_to(root).as_posix()
        if raw_bytes.startswith(b"\xef\xbb\xbf"):
            bom_files.append(rel)
            errors.append(f"UTF-8 BOM detected: {rel}")
        try:
            texts[f] = raw_bytes.decode("utf-8")
        except UnicodeDecodeError as exc:
            errors.append(f"Invalid UTF-8 in {rel}: {exc}")

    skill_file = root / "SKILL.md"
    openai_file = root / "agents" / "openai.yaml"
    desc_bytes = 0
    if skill_file not in all_files:
        errors.append("Missing SKILL.md")
    elif skill_file in texts:
        fm_raw, fm_err = extract_frontmatter(texts[skill_file])
        if fm_err or fm_raw is None:
            errors.append(f"SKILL.md frontmatter error: {fm_err}")
        else:
            for line in fm_raw.splitlines():
                stripped = line.strip()
                if stripped.startswith('description: "') and "\\" in stripped:
                    errors.append(
                        "Double-quoted description in SKILL.md contains backslash"
                    )
            try:
                fm = parse_yaml_minimal(fm_raw)
            except Exception as exc:
                errors.append(f"SKILL.md YAML parse error: {exc}")
                fm = {}
            name = fm.get("name")
            desc = fm.get("description")
            meta = fm.get("metadata") if isinstance(fm.get("metadata"), dict) else {}
            sd_skill = meta.get("short-description")
            if not name:
                errors.append("SKILL.md missing frontmatter 'name'")
            if not desc:
                errors.append("SKILL.md missing frontmatter 'description'")
            else:
                desc_bytes = len(str(desc).encode("utf-8"))
            if not sd_skill:
                errors.append("SKILL.md missing 'metadata.short-description'")

            if openai_file in texts:
                try:
                    oa = parse_yaml_minimal(texts[openai_file])
                    iface = (
                        oa.get("interface")
                        if isinstance(oa.get("interface"), dict)
                        else {}
                    )
                    sd_openai = iface.get("short_description")
                    if sd_skill and sd_openai != sd_skill:
                        errors.append(
                            "short-description mismatch between SKILL.md and agents/openai.yaml"
                        )
                except Exception as exc:
                    errors.append(f"agents/openai.yaml parse error: {exc}")
            elif openai_file not in all_files:
                warnings.append("agents/openai.yaml not present")

    # Local Markdown links, anchors, and reachability graph from SKILL.md.
    md_files = [f for f in all_files if f.suffix.lower() == ".md"]
    heading_cache: dict[Path, set[str]] = {}
    adjacency: dict[Path, set[Path]] = {f: set() for f in md_files}
    checked_links = 0

    for mf in md_files:
        if mf not in texts:
            continue
        text = strip_code(texts[mf])
        for match in LINK_RE.finditer(text):
            target = match.group(1).strip()
            if not target or re.match(r"^(https?://|mailto:|file://)", target):
                continue
            path_part, has_hash, anchor_part = target.partition("#")
            resolved = Path(os.path.normpath(mf.parent / unquote(path_part))) if path_part else mf
            checked_links += 1
            if resolved not in package_paths:
                reason = "Broken link" if resolved.is_relative_to(root) else "Link outside skill root"
                errors.append(f"{reason} in {mf.relative_to(root).as_posix()}: {target}")
                continue
            if resolved in directories:
                continue
            adjacency[mf].add(resolved)
            if has_hash and anchor_part and resolved in adjacency and resolved in texts:
                if resolved not in heading_cache:
                    heading_cache[resolved] = extract_heading_anchors(texts[resolved])
                wanted = normalize_anchor(anchor_part)
                if not (wanted & heading_cache[resolved]):
                    errors.append(
                        f"Broken anchor in {mf.relative_to(root).as_posix()}: {target}"
                    )

    reachable: set[Path] = set()
    if skill_file in adjacency:
        queue: deque[Path] = deque([skill_file])
        reachable.add(skill_file)
        while queue:
            cur = queue.popleft()
            for nxt in adjacency.get(cur, ()):
                if nxt not in reachable:
                    reachable.add(nxt)
                    queue.append(nxt)

    refs_dir = root / "references"
    orphans: list[str] = []
    for rf in all_files:
        if rf.is_relative_to(refs_dir) and rf not in reachable:
            rel = rf.relative_to(root).as_posix()
            orphans.append(rel)
            errors.append(f"Orphan reference not reachable from SKILL.md: {rel}")

    sync_summary = None
    if sync_dir is not None:
        other_files, _ = collect_files(sync_dir, errors)
        src_map = {f.relative_to(root).as_posix(): f for f in all_files}
        dst_map = {f.relative_to(sync_dir).as_posix(): f for f in other_files}
        missing_in_copy = sorted(set(src_map) - set(dst_map))
        extra_in_copy = sorted(set(dst_map) - set(src_map))
        diff_hashes: list[str] = []
        for rel in sorted(set(src_map) & set(dst_map)):
            if sha256_file(src_map[rel]) != sha256_file(dst_map[rel]):
                diff_hashes.append(rel)
        for rel in missing_in_copy:
            errors.append(f"Sync missing in copy: {rel}")
        for rel in extra_in_copy:
            errors.append(f"Sync extra file in copy: {rel}")
        for rel in diff_hashes:
            errors.append(f"Sync SHA-256 mismatch: {rel}")
        sync_summary = {
            "target": str(sync_dir),
            "shared_files": len(src_map),
            "copy_files": len(dst_map),
            "missing": missing_in_copy,
            "extra": extra_in_copy,
            "mismatched": diff_hashes,
        }

    return {
        "ok": len(errors) == 0,
        "root": str(root),
        "files": len(all_files),
        "markdown_files": len(md_files),
        "checked_links": checked_links,
        "description_bytes": desc_bytes,
        "bom_count": len(bom_files),
        "orphan_count": len(orphans),
        "sync": sync_summary,
        "warnings": warnings,
        "errors": errors,
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Validate ask-me skill package integrity."
    )
    parser.add_argument(
        "--root",
        type=Path,
        default=Path(__file__).resolve().parent.parent,
        help="Path to the skill root directory.",
    )
    parser.add_argument(
        "--sync-check",
        type=Path,
        default=None,
        help="Optional copy directory (e.g. AGY entity copy) to verify byte parity.",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Emit full report as JSON.",
    )
    args = parser.parse_args()

    if not args.root.is_dir():
        print(f"[SELFCHECK] root not found: {args.root}", file=sys.stderr)
        return 2
    if args.sync_check is not None and not args.sync_check.is_dir():
        print(f"[SELFCHECK] sync target not found: {args.sync_check}", file=sys.stderr)
        return 2

    report = run_selfcheck(args.root, args.sync_check)
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        status = "PASS" if report["ok"] else "FAIL"
        print(
            f"[SELFCHECK] {status} files={report['files']} md={report['markdown_files']} "
            f"links={report['checked_links']} descBytes={report['description_bytes']} "
            f"bom={report['bom_count']} orphans={report['orphan_count']} errors={len(report['errors'])}"
        )
        if report["sync"]:
            s = report["sync"]
            print(
                f"[SYNC] shared={s['shared_files']} copy={s['copy_files']} "
                f"missing={len(s['missing'])} extra={len(s['extra'])} diff={len(s['mismatched'])}"
            )
        for err in report["errors"]:
            print(f"  ERROR: {err}")
        for warn in report["warnings"]:
            print(f"  WARN: {warn}")
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
