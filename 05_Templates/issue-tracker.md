# Issue tracker

> 使用说明：按项目所选方式保留「方式一：远程 GitHub Issues」或「方式二：本地 Markdown（`.scratch/`）」其中一节，删去另一节及本说明（从本地迁至 GitHub 且需查阅旧工单时可保留方式二作只读参考）；采用方式一时将 `<owner>/<repo>` 替换为实际仓库。

## 方式一：远程 GitHub Issues

用[本仓库的 Issues](https://github.com/<owner>/<repo>/issues) 跟踪需求和规格。普通工单按[标签映射](triage-labels.md)各选一个分类和状态。可交由代理实施的规格和任务使用 `ready-for-agent`。

主线程按既定范围创建工单、维护依赖和关闭工单。只要求列出工单时在回复中给出清单。仅本地任务不写远端工单。PR 用于交付改动。

### 当技能要求“发布到 issue tracker”

每次会话首次创建工单前运行 `gh repo view "<owner>/<repo>" --json nameWithOwner --jq .nameWithOwner`，核对目标为 `<owner>/<repo>`。用 `gh issue create -R "<owner>/<repo>" --title "标题" --body-file "正文.md"` 创建工单，保存返回的 Issue URL 供规格和工单引用。

### 当技能要求“获取相关 ticket”

下列命令中的 `$ticket`、`$map`、`$blocker` 分别代表任务工单、地图和阻塞工单的 Issue 编号，执行时填入实际值。

- **读取**　用 `gh issue view -R "<owner>/<repo>" "$ticket" --json number,title,body,state,labels,comments` 读取工单和讨论。只有编号且类型不明时，先查 `gh api "repos/<owner>/<repo>/issues/$ticket" --jq 'has("pull_request")'`。返回 `true` 表示该编号是 PR。
- **查找**　用 `gh issue list -R "<owner>/<repo>" --state open --label ready-for-agent --json number,title,labels` 列出待代理实施的工单。按需替换状态、标签或用 `--limit` 调整条数。
- **分诊**　按[标签映射](triage-labels.md)选择分类和状态。已有分类的工单从待评估转为待代理实施时，用 `gh issue edit -R "<owner>/<repo>" "$ticket" --remove-label needs-triage --add-label ready-for-agent` 替换状态。
- **关闭**　先用 `gh issue comment -R "<owner>/<repo>" "$ticket" --body-file "结论.md"` 留下结论，再用 `gh issue close -R "<owner>/<repo>" "$ticket"` 关闭。已关闭的工单需要补充结论时，直接追加评论。

### 决策变更的角色回复

修改 Issue、Spec 或 Map 的已有决策时，只在对应的 GitHub Issue 下追加角色回复。再次变更时另发一条回复，保留原正文和历次评论。

角色名按项目约定选用（如架构师、评审者、工程师）。每条评论的首行只写实际发言的角色名，用 Markdown 加粗；空一行后，用自然语言写清原决定、新决定和变更原因。

```markdown
**架构师**

原定{原决定}，现改为{新决定}，因为{原因}。
```

使用 GitHub CLI 时运行 `gh issue comment -R "<owner>/<repo>" "$ticket" --body-file "评论.md"`，或通过宿主提供的工单更新工具写入评论字段。

### Wayfinding 操作

#### 建立地图、子工单和依赖

Map 和决策子工单仅用 `wayfinder:*` 标签。普通实施工单按分诊规则标注。

- **Map**　用 `gh issue create -R "<owner>/<repo>" --label wayfinder:map --title "地图标题" --body-file "地图.md"` 建图，正文按 Wayfinder 模板记录 `Destination`、`Notes`、`Decisions so far`、`Not yet specified` 和 `Out of scope`。
- **子工单**　用 `gh issue create -R "<owner>/<repo>" --parent "$map" --label wayfinder:task --title "子票标题" --body-file "子票.md"` 创建。按类型选用 `wayfinder:research`、`wayfinder:prototype`、`wayfinder:grilling` 或 `wayfinder:task`。关联已有工单用 `gh issue edit -R "<owner>/<repo>" "$map" --add-sub-issue "$ticket"`。
- **依赖**　若子工单必须等另一张工单完成，用 `gh issue edit -R "<owner>/<repo>" "$ticket" --add-blocked-by "$blocker"`。创建子工单时已知依赖，也可给创建命令加 `--blocked-by "$blocker"`。

若本机 `gh issue` 缺少上述关联选项，用 `gh api` 写入同一原生关系。URL 中使用 Issue 编号，请求体中的 `sub_issue_id` 和 `issue_id` 使用目标工单的数据库 ID。以下两组命令按需要分别执行。

```bash
# 把已有子工单挂到地图
ticket_id=$(gh api "repos/<owner>/<repo>/issues/$ticket" --jq .id) &&
  gh api --method POST "repos/<owner>/<repo>/issues/$map/sub_issues" -F sub_issue_id="$ticket_id"

# 记录子工单被哪张工单阻塞
blocker_id=$(gh api "repos/<owner>/<repo>/issues/$blocker" --jq .id) &&
  gh api --method POST "repos/<owner>/<repo>/issues/$ticket/dependencies/blocked_by" -F issue_id="$blocker_id"
```

#### 查找、认领和完成下一张工单

**Frontier** 是地图中第一张仍打开、无人认领且未关闭阻塞项为零的子工单。运行以下查询，全部页面读取成功后取输出的第一行。

```bash
gh api --paginate "repos/<owner>/<repo>/issues/$map/sub_issues" \
  --jq '.[] | select(.state == "open" and (.assignees | length) == 0)
    | select((.issue_dependencies_summary.blocked_by // error("缺少阻塞计数")) == 0)
    | "#\(.number) \(.title)"'
```

查询成功且无输出表示当前没有符合条件的原生子工单。单查一张工单的未关闭阻塞数用 `gh api "repos/<owner>/<repo>/issues/$ticket" --jq .issue_dependencies_summary.blocked_by`。`total_blocked_by` 包含已关闭的阻塞工单。请求失败或计数缺失时，先查明原因再认领。

仅当仓库不支持相应原生关系时，才用正文记录该关系。缺少子工单功能时，在地图正文按顺序列任务清单，子工单正文顶部写 `Part of #地图编号`。缺少依赖功能时，在子工单正文顶部写 `Blocked by: #编号, #编号`。有正文关系时，按地图顺序逐项核对工单的状态、负责人和每张阻塞工单的状态，再选第一张可开工的工单。

- **Claim**　用 `gh issue edit -R "<owner>/<repo>" "$ticket" --add-assignee @me` 认领选中的工单。
- **Resolve**　先在子工单评论中写下答案，涉及决策变更时使用[角色回复](#决策变更的角色回复)。关闭子工单后，到地图正文的 `Decisions so far` 追加一句摘要和这条评论的链接。

## 方式二：本地 Markdown（.scratch/）

本仓库的工单和规格文档存放在本地作业区 `.scratch/` 中（该目录被 `.gitignore` 忽略，不入库；按明确路径读取完整文件，默认检索可能跳过该目录）。

### 约定

- 规格文件为 `.scratch/<feature-slug>/spec.md`。
- 任务与子任务存放于 `.scratch/<feature-slug>/issues/<NN>-<slug>.md`，每张工单一个文件，编号在该目录内从 `01` 开始递增。
- 普通工单的分诊状态记录在文件顶部附近的 `Status:` 行，取值见[标签映射](triage-labels.md)；同处用 `Category:` 行记录 `bug` / `enhancement`（category 与 state 各恰好一个）；Wayfinding 子任务按下方约定记录认领和解决状态。
- 评论和讨论追加到文件底部的 `## Comments` 标题下。

### 状态行必须是机器可读的

解析工具与看板只认拉丁字段名 `Status`（两侧的 `**` 可作装饰，冒号全角半角均可），冒号后是状态词：

- 完成词 `resolved` / `completed` / `closed` / `done`，以及 `wontfix` → 工单显示为已关闭；
- 其余值或没有状态行 → 工单一直显示为打开；
- 地图子工单未认领时省略 `Status:`，认领后写 `claimed`，解决后写 `resolved`。

中文写法 `**状态**：已完成` 不被机器识别，会导致已完成的工单长期停留在打开状态。

### 工单文件模板

实施工单（`.scratch/<feature-slug>/issues/<NN>-<slug>.md`）：

```markdown
# NN · 标题

Status: ready-for-agent
Category: enhancement

## 验收
...
```

完成时把状态行改成 `Status: resolved`。

容器（`spec.md` / `map.md`）优先读取可见的 `Status:` 行（取值 `open` / `ready-for-agent` / `closed`）；若宿主工单看板另有隐藏状态注释约定，按宿主约定补充。优先使用宿主提供的工单状态更新工具，否则用内置编辑工具更新状态行并在完成后回读确认。

### 当技能要求“发布到 issue tracker”

按上述路径创建新文件，必要时创建目录。完成标准：规范路径下的文件已写入完整请求，普通工单文件还包含当前 `Status:` 和 `Category:`。

### 当技能要求“获取相关 ticket”

读取用户指定路径或编号对应的完整文件，包括 `## Comments`。完成标准：当前请求、状态和既有决策均已纳入后续工作。

### Wayfinding 操作

- Map：`.scratch/<effort>/map.md`
- 子任务：`.scratch/<effort>/issues/<NN>-<slug>.md`
- `Type:` 记录 `research`、`prototype`、`grilling` 或 `task`
- 未认领时省略 `Status:`，认领或解决时写入对应状态
- `Blocked by: NN, NN` 记录依赖
- Frontier：选择首个未解决、未阻塞且未认领的任务
- Claim：开始工作前将 `Status:` 设为 `claimed`
- Resolve：在 `## Answer` 下追加答案，将状态设为 `resolved`，再向 Map 的 `Decisions-so-far` 添加上下文链接

<!--
落位：目标仓库 docs/agents/issue-tracker.md。按项目所选模式保留一节并删除另一节及顶部使用说明。
-->
