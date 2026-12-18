# 技能清单开销估算

只在用户要求分析技能目录、描述或上下文开销时使用。保持现有启用状态，禁止自动改写、删除或同步。使用 [skill-budget.py](../scripts/skill-budget.py)，`$SkillDir` 指向本次加载的 `ask-me`。

## 磁盘清单

Python 3.12+ 和 PyYAML。只读明确指定的一级技能目录中的 YAML 元数据，排除手动调用项，按实际目录去重，重复路径用首个匹配的别名计量。指向其他根目录的一级目录链接默认计入 `outside_roots`。需要纳入时，用 `--allow-root "$TargetRoot"` 允许解析该目标根；脚本仍只扫描 `--root` 下的一级入口。下例的 `$SkillRoot` 为要审计的技能根目录。

```powershell
python -B -X utf8 "$SkillDir\scripts\skill-budget.py" --root "$SkillRoot" --top 10
```

`static_full_descriptions` 模拟完整描述和根目录别名的开销。核对 `excluded`、同名异源和描述字节数。静态清单不代表宿主已启用、加载或实际展示的技能，也不能推断最近使用频率。

## Codex 可见清单

需要核对实际渲染且允许本机 Codex 生成调试输入时，限定当前项目和宿主配置。使用本地管道直传，禁止把完整调试输入写入文件、回显或外发。若只允许读取已有材料，不启动额外宿主进程。

```powershell
codex debug prompt-input | python -B -X utf8 "$SkillDir\scripts\skill-budget.py" --stdin --top 10
```

`visible` 只计算开发者消息中唯一的技能列表与根目录别名行，保留插件命名空间、缩写路径和重复项。目录没有展示描述时，不能把磁盘描述加回去。未识别输入时说明原因，不据静态结果推断可见成本。

## 判读

两个入口都按每行含 LF 的 UTF-8 字节数除以 4 向上取整，再汇总。只计清单行，不计章节文字、正文、运行时工具输出或缓存。报告口径、条目数、可见描述数、别名成本、估算总量和主要贡献项。仅用户给定预算时传 `--budget N`，`remaining` 为负表示超出。模型实测用量需另行取得。

源自 [skill-cleaner 的预算估算](https://github.com/steipete/agent-scripts/tree/ee5f52261134b24267290a093c390674bc7c03ff/skills/skill-cleaner) · [MIT 许可](../scripts/LICENSE)
