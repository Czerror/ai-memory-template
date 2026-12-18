# ai-memory-template

面向 AI 编码代理（Codex、Claude Code、Antigravity / Gemini、DSH 等）与 Obsidian 的分层记忆知识库模板。包含空白目录、**26 份模板**、5 个零依赖 Node.js 维护脚本和可选的 Obsidian Bases 视图。另附[三项可选技能](#配套技能)，可单独复制到代理宿主。

---

## 一、推荐工具

| 工具 | 作用 | 安装与验证 |
|---|---|---|
| **`rg`（ripgrep）**（强烈推荐） | 知识库按纯文本 Markdown 与分层索引组织；代理检索历史日记、决策和主题知识，以及执行 [SCHEMA.md](SCHEMA.md) 日记 frontmatter 巡检均优先使用 `rg`。 | **npm 全局安装（推荐）**：`npm install -g ripgrep`<br>**系统包管理器备选**：Windows `winget install BurntSushi.ripgrep.MSVC` / macOS `brew install ripgrep` / Debian & Ubuntu `sudo apt install ripgrep`<br>验证：`rg --version` |
| **Node.js ≥ 18**（推荐） | 运行 `05_Templates/scripts/` 下全部 `5 个` 零依赖 ESM 巡检与沉淀辅助脚本。 | 验证：`node --version` |
| **Git**（推荐） | 一键浅克隆模板骨架与更新。无 Git 时可直接下载仓库 `.zip` 归档。 | 验证：`git --version` |
| **Obsidian**（可选） | 需要图形化浏览双向链接与 [ai-memory.base](ai-memory.base) 四视图时安装。 | 官网下载桌面端即可 |

---

## 二、部署方式

### 方式一：交给 AI 代理自动部署（推荐）

将仓库内的 [DEPLOY-PROMPT.md](DEPLOY-PROMPT.md)（或在线 raw 地址 `https://raw.githubusercontent.com/Czerror/ai-memory-template/main/DEPLOY-PROMPT.md`）提供给你的 AI 代理，并指定目标知识库目录（须位于业务代码仓库工作树之外）与全局指令写入偏好。

可直接发送的示例指令：

```text
请阅读 https://raw.githubusercontent.com/Czerror/ai-memory-template/main/DEPLOY-PROMPT.md，按其中步骤在 <知识库目标路径> 部署知识库，并将 ## 本地知识库 规则写入我的全局指令文件 <全局指令文件路径，或写“跳过”>。
```

### 方式二：手动克隆初始化

1. **在空的临时目录获取模板**，将知识库建在业务代码仓库之外。

   ```bash
   git clone --depth 1 https://github.com/Czerror/ai-memory-template.git <临时模板目录>
   ```

2. **复制知识库文件**到空的目标目录。复制 `SCHEMA.md`、`.gitignore`、`00_Inbox/` 至 `05_Templates/` 和可选的 `ai-memory.base`。新建 `06_Assets/`，将[附件索引](06_Assets/README.md)中「模板仓库配套资源」之前的内容保存为 `06_Assets/README.md`。技能和同步工具留在模板仓库。未使用 Bases 时同步移除 `SCHEMA.md` 中的视图链接。
3. **初始化沉淀时间戳**：打开 `<库根>/SCHEMA.md`，将「下次沉淀时间」中的 `<部署日期 +7 天，YYYY-MM-DD>` 替换为实际部署日加 7 天的日期，保留「上次沉淀时间：待首次完成」。
4. **配置代理指令**：新建全局指令文件时，可按 [05_Templates/全局AGENTS.md](05_Templates/全局AGENTS.md) 替换 `<占位符>` 并按需裁剪后复制正文；已有全局指令时，仅按 [DEPLOY-PROMPT.md](DEPLOY-PROMPT.md) 第 5 节追加 `## 本地知识库`（或仅在目标项目指令中接入）。
5. **运行验收检查**（从 `<库根>` 执行）：

   ```bash
   node 05_Templates/scripts/vault-audit.mjs
   node 05_Templates/scripts/distill-scan.mjs
   node 05_Templates/scripts/metrics-report.mjs
   ```

   三个脚本均应退出 `0`。若需单独检查日记或未安装 Node.js，按[日记巡检步骤](SCHEMA.md)运行 `rg`。

---

## 三、目录结构与权限边界

完整口径见 [SCHEMA.md](SCHEMA.md)。除 `01_Daily/` 外，其余一级分类目录均内置说明入口，供代理按“根规范 → 分类 README → 项目 index → 具体文件”逐层读取：

| 目录 / 文件 | 用途 | 权限边界 |
|---|---|---|
| [SCHEMA.md](SCHEMA.md) | 目录权限、frontmatter、巡检与沉淀周期规范 | 定期沉淀后仅原地更新两个时间字段 |
| [ai-memory.base](ai-memory.base) | Obsidian Bases 四视图（按项目/按天日记、按主题归档计划、ADR） | 可选使用 |
| [00_Inbox/](00_Inbox/README.md) | 用户投放入口，模型在自检、整理和沉淀时归类并更新索引 | 可读写 |
| `01_Daily/<项目>/<YYYYMMDD>/daily.md` | 逐日项目流水（UTF-8 无 BOM，无 frontmatter，目录内不建 `README.md`） | 30 天内仅追加。超过 30 天，完成提炼并经用户确认后可清理。永不提交到代码仓 |
| [02_Reading/](02_Reading/README.md) | 收录用户投放或指定的外部资料 | 原文只读，维护索引 |
| [03_Knowledge/](03_Knowledge/README.md) | 按项目或通用主题提炼的长期知识与 `index.md` | 可读写 |
| [04_Projects/](04_Projects/README.md) | 项目主页、活文档、仓库 ADR 只读入口与作业区 | 主页与 `scratch/` 可读写；`adr/` 只读 |
| [05_Templates/](05_Templates/README.md) | `26 份` 可复用模板与 `5 个` 维护脚本 | 日常只读，复制实例或执行脚本 |
| [06_Assets/](06_Assets/README.md) | 按项目和用途归档附件，多份修订才在内部副本名标版本或日期 | 可读写 |

---

把文件或资料夹放入 `00_Inbox/` 后，让模型自检或整理知识库即可。模型根据内容选择位置，处理可归类的材料并复查；单独运行巡检脚本只读取状态。

## 四、内置模板与维护脚本

### 模板体系（26 份）

总入口与各模板用法见 [05_Templates/README.md](05_Templates/README.md)：

- **基础与知识库骨架（6 份）**　[全局AGENTS.md](05_Templates/全局AGENTS.md)、[项目AGENTS.md](05_Templates/项目AGENTS.md)、`记忆条目.md`、`单条笔记.md`、`项目知识索引.md`、`ADR.md`。
- **交接与计划（5 份）**　默认[四段短交接](05_Templates/四字段交接.md)，按用户要求选用五字段或九字段。仅在用户明确指定 PLAN 时，按[填写与归档](05_Templates/plan-format.md)维护[七项计划](05_Templates/PLAN.md)。
- **模型提示词（3 份）**　[前端设计](05_Templates/前端设计提示词.md)、[编程任务](05_Templates/编程任务提示词.md)、[持续模式任务](05_Templates/持续模式任务提示词.md)。
- **仓库代理配套模板（4 份）**　`issue-tracker.md`、`triage-labels.md`、`domain.md`、`verification.md`。按需选用，项目已有流程时可复用现有入口。
- **沉淀与清理规范（1 份）**　[知识库沉淀与清理规则](05_Templates/知识库沉淀与清理规则.md)规定 7 天沉淀周期、脱敏与超期日记的两阶段清理。
- **记忆与复盘（7 份）**　`会话总结.md`、`决策记录.md`、`项目约定.md`、`已知问题.md`、`术语条目.md`、`成功经验-SUC.md`、`错误复盘-ERR.md`。

### 配套技能

| 技能 | 用途 |
|---|---|
| [ask-me](06_Assets/skills/ask-me/SKILL.md) | 事实调查与专题研究，开发、审查与交付代码，编写技术文档，翻译和审校各类文本，优化与评测代理指令和技能。 |
| [subagent-delegation](06_Assets/skills/subagent-delegation/SKILL.md) | 按任务选择模型与思考档位，管理 Codex、DSH 和 Antigravity 的子代理分工、写区与验收。 |
| [shell-commands](06_Assets/skills/shell-commands/SKILL.md) | 运行 Shell 命令、跟踪后台作业，验证 PowerShell 交互脚本。适用于 Windows、Git Bash 和 DSH UCRT64。 |

从 `dev-workflow` 升级时，请将技能目录和已有指令中的调用名一并更新为 `ask-me`。[写作、翻译与精简](06_Assets/skills/ask-me/references/dsh-writing/README.md)可离线查阅。核对原文或完整示例时，按需访问页末的来源链接。

按需将 `06_Assets/skills/` 下的完整技能目录复制到宿主的技能根目录，保留 `SKILL.md`、`agents/`、`references/` 和随附脚本及许可。全局指令和项目指令可按需引用已安装的技能。其他专项技能按各自入口另行配置。知识库部署和下方同步命令均不安装或更新技能。

在仓库根目录运行 `python -B -X utf8 06_Assets/skills/ask-me/scripts/selfcheck.py` 可检查 `ask-me` 的元数据、编码和本地引用。[技能目录审计](06_Assets/skills/ask-me/references/skill-catalog-budget.md)的静态清单模式另需 Python 3.12+ 和 PyYAML。

运行 [PowerShell 菜单验证脚本](06_Assets/skills/shell-commands/references/test-harness.md)需要 PowerShell 7。核对目标脚本的输入和输出编码后，按需指定 `-InputCodePage` 和 `-OutputCodePage`。

### 维护脚本（5 个，零外部依赖）

知识库维护脚本基于 Node.js ESM，共享工具模块位于 `05_Templates/scripts/lib/memory-common.mjs`：

| 脚本 | 写盘权限 | 核心职责 | 常用命令 |
|---|---|---|---|
| `vault-audit.mjs` | 只读 | 列出收集箱、漏登项、重复入口及断链。省略 `--inbox` 还会检查全库笔记、编码与凭据模式。 | `node 05_Templates/scripts/vault-audit.mjs --inbox --json` |
| `distill-scan.mjs` | 只读 | 检查沉淀周期到期状态、扫描超 N 天日迹（含非 `daily.md` 与空项目）、反向链接预警及逐条删除命令预览 | `node 05_Templates/scripts/distill-scan.mjs [--days 30] [--emit-delete-commands]` |
| `update-distill-stamp.mjs` | 受控写（需 `--apply`） | 默认 dry-run；加 `--apply` 后仅原地覆盖 `SCHEMA.md` 两个沉淀时间字段并校验行数不变 | `node 05_Templates/scripts/update-distill-stamp.mjs [--date YYYY-MM-DD] [--apply]` |
| `metrics-report.mjs` | 只读 | 汇总收集箱、资料登记、知识与模板索引、日记到期和项目链接 | `node 05_Templates/scripts/metrics-report.mjs` |

---

## 五、维护者单向同步工具

从仓库根目录运行 [06_Assets/tools/sync-from-vault.mjs](06_Assets/tools/sync-from-vault.mjs)，将本地知识库的通用内容同步回模板仓库。脚本默认只预览，以所在仓库根目录为目标，可用 `--target` 指定其他目录。

同步范围仅含 `05_Templates/*.md`、`05_Templates/scripts/**/*.mjs` 与 `ai-memory.base`。脚本会转换交接指南中的私有引用，检测到未处理的私有链接、本机路径或凭据模式时停止写入。

```bash
# 预览差异与脱敏结果（默认 dry-run）
node 06_Assets/tools/sync-from-vault.mjs --source <你的本地知识库绝对路径>

# 校验全部通过后写盘
node 06_Assets/tools/sync-from-vault.mjs --source <你的本地知识库绝对路径> --apply
```

---

### 更新独立部署稿

需要同时更新已有独立部署稿时，在同步命令中加 `--prompt <库内相对路径>`。路径指向源库 `03_Knowledge/` 下的独立部署 Markdown。先预览，确认模板差异及 `prompt` 的文件数和状态，再加 `--apply`。完成后复跑预览，确认模板及独立稿均为 `unchanged`。

工具沿用原稿第 7 节的文件标题和顺序，用本次脱敏结果及模板仓库的库规范和分类索引更新正文。增减文件时同步调整原稿中的文件标题与代码块。文件缺失、重复、路径错误或脱敏检查失败时停止写入。省略 `--prompt` 时保持单向同步。

## 六、隐私与隔离约定

- 知识库目录始终建在业务代码仓库工作树之外，不把 `01_Daily/`、`00_Inbox/`、`02_Reading/`、`03_Knowledge/` 或私有 `04_Projects/` 推送到公共模板仓库。
- 本仓库 `.gitignore` 已默认忽略 `/01_Daily/*`（仅保留 `.gitkeep` 以确保克隆后目录完整）、`/.obsidian/` 与 `/.dsh/`。
- 任何知识库文件与模板均禁止写入明文 token、密钥、密码、私钥或未授权个人隐私。
