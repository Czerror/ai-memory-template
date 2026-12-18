"""Offline skill catalog accounting. Estimator adapted from Peter Steinberger's skill-cleaner (MIT)."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import sys


def measure(line):
    size = len((line + "\n").encode("utf-8"))
    return size, (size + 3) // 4


def entry(name, line, description):
    if not re.fullmatch(r"[\w.:-]+", name):
        raise ValueError("技能名格式异常")
    size, tokens = measure(line)
    return dict(name=name, bytes=size, estimated_tokens=tokens,
                description_bytes=len(description.encode("utf-8")))


def visible(raw):
    messages = json.loads(raw)
    if not isinstance(messages, list):
        raise ValueError("需要 Codex debug prompt-input 的 JSON 数组")
    blocks = []
    for msg in messages:
        if not isinstance(msg, dict) or msg.get("role") != "developer":
            continue
        for part in msg.get("content") or []:
            if not isinstance(part, dict) or part.get("type") != "input_text":
                continue
            text = part.get("text", "")
            if isinstance(text, str):
                match = re.fullmatch(r"<skills_instructions>\s*## Skills\s+(.*?)</skills_instructions>", text.strip(), re.S)
                if match:
                    blocks.append(match[1])
    if len(blocks) != 1:
        raise ValueError("无法唯一定位技能目录，未回退到磁盘扫描")
    if blocks[0].count("### Available skills") != 1:
        raise ValueError("缺少唯一的技能列表标题")
    aliases, rows = [], []
    section = ""
    for line in blocks[0].splitlines():
        if line.startswith("#"):
            section = line.strip()
        if not line.startswith("- "):
            continue
        if section == "### Skill roots":
            if not re.fullmatch(r"- \x60r\d+\x60 = \x60[^\x60]+\x60", line):
                raise ValueError("无法识别目录别名")
            aliases.append(line)
        elif section == "### Available skills":
            match = re.fullmatch(r"- ([\w.:-]+):(?: (.*))? \(file: .+\)", line)
            if not match:
                raise ValueError("无法识别技能行")
            rows.append(entry(match[1], line, match[2] or ""))
    if not rows:
        raise ValueError("未找到可见技能行")
    return aliases, rows, {}


def catalog(roots, allow_roots=()):
    import yaml

    scan_roots = list(dict.fromkeys(r.resolve(strict=True) for r in roots))
    extra_roots = [r.resolve(strict=True) for r in allow_roots]
    for r in (*scan_roots, *extra_roots):
        if not r.is_dir():
            raise ValueError("技能根目录无效")
    allowed_parents = set(scan_roots) | set(extra_roots)
    seen, aliases, rows = set(), [], []
    excluded = Counter()
    for root in scan_roots:
        alias = f"r{len(aliases)}"
        aliases.append(f"- \x60{alias}\x60 = \x60{root.as_posix()}\x60")
        for path in sorted(root.iterdir()):
            if path.name.startswith("."):
                continue
            try:
                folder = path.resolve(strict=True)
                if folder.parent not in allowed_parents:
                    excluded["outside_roots"] += 1
                    continue
                if not folder.is_dir():
                    continue
                md, ui = folder / "SKILL.md", folder / "agents" / "openai.yaml"
                if any(p.is_symlink() or p.is_junction() for p in (md, ui.parent, ui)):
                    excluded["redirected_metadata"] += 1
                    continue
                if not md.is_file():
                    continue
                if folder in seen:
                    excluded["same_source"] += 1
                    continue
                seen.add(folder)
                with md.open(encoding="utf-8-sig") as stream:
                    if stream.readline(256).strip() != "---":
                        raise ValueError()
                    lines = []
                    remaining = 65536
                    while remaining:
                        line = stream.readline(remaining)
                        if not line:
                            raise ValueError()
                        if line.rstrip() == "---":
                            break
                        lines.append(line)
                        remaining -= len(line)
                    else:
                        raise ValueError()
                meta = yaml.safe_load("".join(lines))
                view = (yaml.safe_load(ui.read_text(encoding="utf-8-sig")) or {}) if ui.is_file() else {}
                name, desc = meta["name"], meta["description"]
                if not isinstance(name, str) or not isinstance(desc, str) or not desc.strip():
                    raise ValueError()
                if meta.get("disable-model-invocation") is True or (view.get("policy") or {}).get("allow_implicit_invocation") is False:
                    excluded["manual"] += 1
                    continue
                desc = " ".join(desc.split())
                line = f"- {name}: {desc} (file: {alias}/{path.name}/SKILL.md)"
                rows.append(entry(name, line, desc))
            except (OSError, RuntimeError, yaml.YAMLError, AttributeError, KeyError, TypeError, ValueError):
                excluded["unreadable_or_invalid"] += 1
    return aliases, rows, dict(excluded)


def run():
    parser = argparse.ArgumentParser(description="只读估算技能目录行开销，输出 JSON")
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--root", action="append", type=Path, help="静态清单，显式指定一级技能目录，可重复")
    source.add_argument("--stdin", action="store_true", help="从标准输入读取 Codex prompt-input JSON")
    parser.add_argument("--allow-root", action="append", default=[], type=Path, help="允许一级技能链接指向的共享源根目录，仅授权解析不直接遍历，可重复")
    parser.add_argument("--budget", type=int, help="手动指定目录预算，单位为估算 token")
    parser.add_argument("--top", type=int, default=10)
    args = parser.parse_args()
    if args.top < 0 or (args.budget is not None and args.budget < 0):
        parser.error("预算与条数不能为负数")
    if args.stdin and args.allow_root:
        parser.error("--allow-root 仅用于 --root 静态清单模式")
    aliases, rows, excluded = visible(sys.stdin.buffer.read().decode("utf-8-sig")) if args.stdin else catalog(args.root, args.allow_root)
    alias_cost = sum(measure(line)[1] for line in aliases)
    total = alias_cost + sum(row["estimated_tokens"] for row in rows)
    names = Counter(row["name"] for row in rows)
    result = dict(mode="visible" if args.stdin else "static_full_descriptions",
                  entries=len(rows), root_aliases=len(aliases), alias_estimated_tokens=alias_cost,
                  entries_with_description=sum(r["description_bytes"] > 0 for r in rows),
                  bytes=sum(measure(line)[0] for line in aliases) + sum(row["bytes"] for row in rows),
                  estimated_tokens=total, excluded=excluded,
                  duplicate_names=sorted(k for k,v in names.items() if v > 1),
                  top=sorted(rows, key=lambda r: (-r["estimated_tokens"], r["name"]))[:args.top])
    if args.budget is not None:
        result.update(budget=args.budget, remaining=args.budget-total)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    try:
        run()
    except (OSError, ValueError, ImportError) as exc:
        detail = str(exc) if type(exc) is ValueError else type(exc).__name__
        sys.exit(f"目录审计失败：{detail}")
