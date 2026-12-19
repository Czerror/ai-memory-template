# TypeScript 最佳实践

编写、重构或审查 `.ts`、`.tsx` 文件中的复杂类型时使用。遵循[「类型与边界」](planning-and-implementation.md#编码规范)，让编译器拦截非法状态、原始类型混用和分支遗漏。外部数据在入口解析一次，内部信任已验证的类型。

| 规则 | 要点 |
|---|---|
| 判别联合（Discriminated unions） | 用字面量判别字段（如 `kind`）建模变体，避免靠布尔标志加可选字段组合出矛盾状态。 |
| 品牌类型（Branded types） | 用 `& { readonly __brand: "X" }` 区分语义不同的原始类型。在边界校验一次，只有通过实际验证的类型守卫（如 `input is AgentId`）才能赋予品牌，不用 `as` 伪造。 |
| 构造式建模（Constructive modeling） | 用 `[T, ...T[]]` 表示非空数组，用 `[T, T][]` 表示成对数据，展开后元素总数为偶数。用结构表达约束，减少重复的运行时检查。 |
| 覆盖所有合法输入的最简类型（Simplest total type） | 空数组合法时保留 `T[]`。取首项时，允许空数组就返回 `T \| undefined`；契约要求非空才用 `NonEmpty<T>`。不用 `!`、断言或声称不可能触发的异常掩盖空值。 |
| `unknown` 优先于 `any` | 所有外部输入（JSON、RPC、IPC、文件、环境变量、数据库结果）一律视为 `unknown`，收窄后再用。 |
| Schema 优先于手写守卫 | 复用项目已有的 Schema 和校验库，从 Schema 推导类型（如 `z.infer`）。校验失败属于预期分支时，用 `safeParse` 或同类接口。不为单个守卫引入新依赖。 |
| 已有领域类型 | 领域类型先确定时，用目标类型标注校验器（如 `z.ZodType<User>`），让编译器检查校验结果是否缺少必需字段。 |
| 类型断言 | 未验证的 `as` 断言可能隐藏运行时错误。先查明无法推断类型的原因，只在验证后使用断言。 |
| 收窄优先级 | 判别联合 `switch`/`if` > `in` 运算符 > `typeof`/`instanceof` > 自定义类型守卫 > 校验后 `as`。 |
| 类型守卫 | 用 `isX` 或 `hasX` 命名，实际验证类型谓词声明的条件。虚假的类型守卫比 `as` 更容易掩盖错误，因为名称会让调用方误以为已经验证。 |
| 穷举检查（Exhaustiveness） | 在 `switch` 的 `default` 分支写入 `const _exhaustive: never = x;`，新增变体时由编译器报错。 |
| `satisfies` 优先于 `as` | 用 `satisfies` 核对值是否符合目标类型，保留推断出的具体类型。 |
| 边界单次解析 | 数据进入系统边界时解析为具名领域类型，`Record<string, unknown>` 止步于边界，内部不再重复校验。 |
| 类型派生 | 声明新接口前，优先从 `.proto`、OpenAPI、GraphQL 等权威定义派生类型，或在现有类型上使用 `Pick`、`Omit`、`Parameters`、`ReturnType`、`Awaited`、`typeof`。 |
| 对象参数 | 多参数函数优先使用带具名字段的对象，避免传参顺序错误。逐帧渲染、词法分析、语法分析等热路径可用位置参数。 |
| 真实测试 | 遵守[测试硬约束](testing-and-diagnosis.md#测试硬约束)。优先使用框架原生测试工具，检查资源释放和泄漏。涉及界面改动时，运行构建产物，核对实际渲染和交互。 |
| 结构化诊断 | 优先使用结构化日志，提供足以根据标识符定位问题的上下文。交付代码中不保留 `console.log`。 |

**时间范围**　用起点和时长推算终点时，`durationMs: number` 仍允许 `-1`。若业务要求时长为有限非负数，在输入边界或构造时用 `Number.isFinite(durationMs) && durationMs >= 0` 校验一次。需要区分普通数字和时长时，校验通过后再用品牌类型 `DurationMs`。

## 来源

本页参考 [pstack 类型指南](https://github.com/cursor/plugins/blob/aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb/pstack/skills/typescript-best-practices/SKILL.md)和 [TypeScript 代码示例](https://github.com/cursor/plugins/blob/aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb/pstack/skills/typescript-best-practices/references/patterns.md#constructive-modeling)。[MIT 许可](LICENSE-pstack.txt)
