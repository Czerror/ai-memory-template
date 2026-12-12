# ai-memory-template

面向 AI 编码代理（Codex、Claude Code、Antigravity / Gemini、DSH 等）与 Obsidian 的分层记忆知识库模板仓库。仓库仅包含通用目录骨架、`26 份` 可复用模板、`5 个` 零依赖 Node.js 维护脚本与可选 Obsidian Bases 视图，不含任何本机历史日记、个人知识或项目数据。

---

## 一、推荐工具

| 工具 | 作用 | 安装与验证 |
|---|---|---|
| **`rg`（ripgrep）**（强烈推荐） | 知识库按纯文本 Markdown 与分层索引组织；代理检索历史日记、决策和主题知识，以及执行 [SCHEMA.md](SCHEMA.md) 日记 frontmatter 巡检均优先使用 `rg`。 | **npm 全局安装（推荐，跨平台无原生二进制依赖）**：`npm install -g ripgrep`<br>**系统包管理器备选**：Windows `winget install BurntSushi.ripgrep.MSVC` / macOS `brew install ripgrep` / Debian & Ubuntu `sudo apt install ripgrep`<br>验证：`rg --version` |
| **Node.js ≥ 18**（推荐） | 运行 `05_Templates/scripts/` 下全部 `5 个` 零依赖 ESM 巡检与沉淀辅助脚本。 | 验证：`node --version` |
| **Git**（推荐） | 一键浅克隆模板骨架与更新。无 Git 时可直接下载仓库 `.zip` 归档。 | 验证：`git --version` |
| **Obsidian**（可选） | 需要图形化浏览双向链接与 [ai-memory.base](ai-memory.base) 四视图时安装。 | 官网下载桌面端即可 |

---

## 二、部署方式

### 方式一：交给 AI 代理自动部署（推荐）

将仓库内的 [DEPLOY-PROMPT.md](DEPLOY-PROMPT.md)（或在线 raw 地址 `https://raw.githubusercontent.com/Czerror/ai-memory-template/main/DEPLOY-PROMPT.md`）提供给你的 AI 代理，并指定目标知识库目录（须位于业务代码仓库工作树之外）与全局指令写入偏好。

可直接发送的示例指令：

```text
请阅读 https://raw.githubusercontent.com/Czerror/ai-memory-template/main/DEPLOY-PROMPT.md，按其中步骤在 <你的目标路径，例如 D:/workspace/.ai-memory 或 ~/Documents/.ai-memory> 部署知识库，并将 ## 本地知识库 规则写入我的全局指令文件 <你的全局指令文件路径，或写“跳过”>。
```

### 方式二：手动克隆初始化

1. **拉取仓库到目标路径**（放在业务代码仓库之外）：

   ```bash
   git clone --depth 1 https://github.com/Czerror/ai-memory-template.git <你的库根路径>
   ```

2. **清理模板仓库专属文件**：移除 `<库根>` 下的 `.git/`、`README.md`、`DEPLOY-PROMPT.md` 与 `tools/`，保留 `SCHEMA.md`、`.gitignore`、`ai-memory.base`、`00_Inbox/`–`06_Assets/` 及 `05_Templates/`。（无 `ai-memory.base` 需求时可同时删除该文件及 `SCHEMA.md` 内对应链接。）
3. **初始化沉淀时间戳**：打开 `<库根>/SCHEMA.md`，将「下次沉淀时间」中的 `<部署日期 +7 天，YYYY-MM-DD>` 替换为实际部署日加 7 天的日期，保留「上次沉淀时间：待首次完成」。
4. **配置代理指令**：新建全局指令文件时，可按 [05_Templates/全局AGENTS.md](05_Templates/全局AGENTS.md) 替换 `<占位符>` 并按需裁剪后复制正文；已有全局指令时，仅按 [DEPLOY-PROMPT.md](DEPLOY-PROMPT.md) 第 5 节追加 `## 本地知识库`（或仅在目标项目指令中接入）。
5. **运行验收检查**（从 `<库根>` 执行）：

   ```bash
   node 05_Templates/scripts/vault-audit.mjs
   node 05_Templates/scripts/distill-scan.mjs
   node 05_Templates/scripts/metrics-report.mjs
   rg --crlf -n -g 'daily.md' '^---$' 01_Daily
   ```

   以上脚本均应返回退出码 `0`；`rg` 检查在尚未新建日记或无误贴 frontmatter 时返回退出码 `1`（若尚未安装 `rg`，建议先按上表安装）。

---

## 三、目录结构与权限边界

完整口径见 [SCHEMA.md](SCHEMA.md)。除 `01_Daily/` 外，其余一级分类目录均内置说明入口，供代理按“根规范 → 分类 README → 项目 index → 具体文件”逐层读取：

| 目录 / 文件 | 用途 | 权限边界 |
|---|---|---|
| [SCHEMA.md](SCHEMA.md) | 目录权限、frontmatter、巡检与沉淀周期规范 | 定期沉淀后仅原地更新两个时间字段 |
| [ai-memory.base](ai-memory.base) | Obsidian Bases 四视图（按项目/按天日记、按主题归档计划、ADR） | 可选使用 |
| [00_Inbox/](00_Inbox/README.md) | 临时材料与未定归属碎片堆放区 | 可读写 |
| `01_Daily/<项目>/<YYYYMMDD>/daily.md` | 逐日项目流水（UTF-8 无 BOM，无 frontmatter，目录内不建 `README.md`） | 30 天内仅追加；满 30 天提炼确认后可清理，永不提交到代码仓 |
| [02_Reading/](02_Reading/README.md) | 用户指定收录的外部原始资料 | 按用户指定收录，原文只读 |
| [03_Knowledge/](03_Knowledge/README.md) | 按项目或通用主题提炼的长期知识与 `index.md` | 可读写 |
| [04_Projects/](04_Projects/README.md) | 项目主页、活文档、仓库 ADR 只读入口与作业区 | 主页与 `scratch/` 可读写；`adr/` 只读 |
| [05_Templates/](05_Templates/README.md) | `26 份` 可复用模板与 `5 个` 维护脚本 | 日常只读，复制实例或执行脚本 |
| [06_Assets/](06_Assets/README.md) | 无法靠文档重建的二进制文件、原图、日志与快照 | 保留可验证副本 |

---

## 四、内置模板与维护脚本

### 模板体系（26 份）

总入口与各模板用法见 [05_Templates/README.md](05_Templates/README.md)：

- **基础与知识库骨架（7 份）**：[全局AGENTS.md](05_Templates/全局AGENTS.md)、[项目AGENTS.md](05_Templates/项目AGENTS.md)、`记忆条目.md`、`单条笔记.md`、`项目知识索引.md`、`PLAN.md`、`ADR.md`。
- **模型提示词（3 份）**：[前端设计提示词.md](05_Templates/前端设计提示词.md)、[编程任务提示词.md](05_Templates/编程任务提示词.md)、[持续模式任务提示词.md](05_Templates/持续模式任务提示词.md)。
- **仓库代理配套模板（5 份，落位于目标仓库 `docs/agents/`）**：`issue-tracker.md`（支持远程 GitHub Issues 与本地 `.scratch/` 双模式）、`triage-labels.md`、`domain.md`、`verification.md`、`plan-format.md`（十节长任务 PLAN 规范）。
- **沉淀与清理规范（1 份）**：[知识库沉淀与清理规则.md](05_Templates/知识库沉淀与清理规则.md)（7 天沉淀周期、四项筛选铁律、三层脱敏与超 30 天日迹两阶段清理）。
- **记忆与交接模板（10 份）**：`会话总结.md`、`决策记录.md`、`项目约定.md`、`已知问题.md`、`术语条目.md`、`成功经验-SUC.md`、`错误复盘-ERR.md`、`四字段交接.md`、`五字段交接.md`、`九字段交接.md`。

### 维护脚本（5 个，零外部依赖）

所有脚本基于 Node.js ESM，共享工具模块位于 `05_Templates/scripts/lib/memory-common.mjs`：

| 脚本 | 写盘权限 | 核心职责 | 常用命令 |
|---|---|---|---|
| `vault-audit.mjs` | 只读 | 检查 UTF-8 无 BOM、`daily.md` 无 `---`、frontmatter 合法性、ERR/SUC 必填字段、导航相对链接可达性与凭据模式 | `node 05_Templates/scripts/vault-audit.mjs` |
| `distill-scan.mjs` | 只读 | 检查沉淀周期到期状态、扫描超 N 天日迹（含非 `daily.md` 与空项目）、反向链接预警及逐条删除命令预览 | `node 05_Templates/scripts/distill-scan.mjs [--days 30] [--emit-delete-commands]` |
| `update-distill-stamp.mjs` | 受控写（需 `--apply`） | 默认 dry-run；加 `--apply` 后仅原地覆盖 `SCHEMA.md` 两个沉淀时间字段并校验行数不变 | `node 05_Templates/scripts/update-distill-stamp.mjs [--date YYYY-MM-DD] [--apply]` |
| `metrics-report.mjs` | 只读 | 聚合统计日记超期占比、知识索引覆盖率、目录链接健康度与模板完备率 | `node 05_Templates/scripts/metrics-report.mjs` |

---

## 五、维护者单向同步工具

若在本地已有一个在用知识库并升级了 `05_Templates/` 中的通用模板或维护脚本，可使用 [tools/sync-from-vault.mjs](tools/sync-from-vault.mjs) 单向同步回本仓库（默认 dry-run，不写盘；仅读取白名单 `05_Templates/*.md`、`05_Templates/scripts/**/*.mjs` 与 `ai-memory.base`，不读取任何日记或私有知识内容，且内建脱敏规则与写前零泄露门禁）：

```bash
# 预览差异与脱敏结果（默认 dry-run）
node tools/sync-from-vault.mjs --source <你的本地知识库绝对路径>

# 校验全部通过后写盘
node tools/sync-from-vault.mjs --source <你的本地知识库绝对路径> --apply
```

---

## 六、隐私与隔离约定

- 知识库目录始终建在业务代码仓库工作树之外，不把 `01_Daily/`、`00_Inbox/`、`02_Reading/`、`03_Knowledge/` 或私有 `04_Projects/` 推送到公共模板仓库。
- 本仓库 `.gitignore` 已默认忽略 `/01_Daily/*`（仅保留 `.gitkeep` 以确保克隆后目录完整）、`/.obsidian/` 与 `/.dsh/`。
- 任何知识库文件与模板均禁止写入明文 token、密钥、密码、私钥或未授权个人隐私。
