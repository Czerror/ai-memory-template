---
err: ERR-XXX
year_month: YYYY/MM
type: 事实型
category: 工具行为
keywords: |-
  触发词1/触发词2/至少一个代码字面词
summary: |-
  一句话说清「什么场景 + 什么原因 + 什么后果」
hit_count: 0
last_hit_at: null
low_quality_hit_count: 0
---

# ERR-XXX: 一句话标题

- 类型: 事实型（取值 事实型 | 决策失败型，与 frontmatter `type` 一致）
- 根因分类: 工具行为（与 frontmatter `category` 一致）
- 触发信号: 当要做 ___ 时
- 排查路径: ___（定位步骤，可附 `路径:行号` 证据，行号须真实存在）
- 根因: ___
- 错判点: ___（决策失败型必填：当时误信了哪个信号、忽略了哪个反例）
- 正确判据: ___（决策失败型必填：可证伪的判定标准）
- 盲区: ___（决策失败型必填：为什么之前没想到——认知缺口）
- 错误做法: ___（累计犯 N 次）
- 正确做法: ___
- 防范措施: ___
- 规避方案: ___
- 关联知识库: ___
- 来源: ___（任务名/日期，可选）
- Recurrence-Count: 1（累计独立事件数，同一事件的重试与复核只计一次。第 4 次起按沉淀规则提炼专项）
- Tasks: 1（跨不同任务数）
- First-Seen: YYYY-MM-DD
- Last-Seen: YYYY-MM-DD（仍成立 / 已修订：___）
- quality: 可用（可用 | 待补 | 不可用）
- utility: 现行（现行 | 待复核 | 已失效）
- Pattern-Key: ___（可选，稳定去重键，如 cms.routing.table_loaded）

<!--
复盘已纠正的错误及下次判断的依据。
-->
