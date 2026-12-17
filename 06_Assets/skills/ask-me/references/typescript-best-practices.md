# TypeScript 最佳实践

编写、重构或审查 `.ts`/`.tsx` 复杂类型设计时使用。遵循[「类型与边界」](../SKILL.md#全局编码与测试规范)，让编译器拦截非法状态、原始类型混用和分支遗漏。外部数据在入口解析一次，内部信任已验证的类型。

| 规则 | 要点 |
|---|---|
| 判别联合（Discriminated unions） | 用字面量判别字段（如 `kind`）建模变体，避免靠布尔标志加可选字段组合出矛盾状态。 |
| 品牌类型（Branded types） | 为语义不同的原始类型加 `& { readonly __brand: "X" }` 防混用；在边界校验一次，品牌只能来自真实校验守卫（`input is AgentId`），不靠 `as` 伪造。 |
| 构造式建模（Constructive modeling） | 用 `[T, ...T[]]` 表示非空数组，用 `[T, T][]` 表示成对数据，展开后元素总数为偶数。用结构表达约束，减少重复的运行时检查。 |
| 最简全函数类型（Simplest total type） | 当 `T[]` 上所有操作都对空数组安全时保持 `T[]`；仅在宽松类型迫使调用处出现 `!`、`as` 或“不可能到达”异常时再收紧类型。 |
| `unknown` 优先于 `any` | 所有外部输入（JSON、RPC、IPC、文件、环境变量、数据库结果）一律视为 `unknown`，收窄后再用。 |
| Schema 优先于手写守卫 | 校验外部数据优先复用仓库既有 Schema 库并派生类型（如 `z.infer`），避免 Schema、接口与手写守卫三处漂移。 |
| 禁止无验证 `as` 断言 | 每个未验证的 `as` 都是潜在运行时崩溃；先查清无法推断的原因（缺判别字段、源类型过宽、缺边界解析），仅在校验后转换。 |
| 收窄优先级 | 判别联合 `switch`/`if` > `in` 运算符 > `typeof`/`instanceof` > 自定义类型守卫 > 校验后 `as`。 |
| 诚实类型守卫 | 类型守卫（`isX` / `hasX`）必须真正校验声明的形状；虚报的守卫比 `as` 更具误导性。 |
| 穷举检查（Exhaustiveness） | 在 `switch` 的 `default` 分支写入 `const _exhaustive: never = x;`，新增变体时由编译器报错。 |
| `satisfies` 优先于 `as` | 用 `satisfies` 校验配置或字面量对象结构，同时保留字面量精确类型不放宽。 |
| 边界单次解析 | 数据进入系统边界时解析为具名领域类型，`Record<string, unknown>` 止步于边界，内部不再重复校验。 |
| 派生既有 Schema 类型 | 优先从 `.proto`、OpenAPI、GraphQL 或既有定义用 `Pick`/`Omit`/`Parameters`/`ReturnType`/`Awaited`/`typeof` 派生，减少手工复写接口。 |
| 对象参数 | 多参数函数优先传具名对象以防传参错位；高频热路径（逐帧渲染、词法/语法解析器）可跳过以避免分配开销。 |
| 真实测试边界 | 可在本地运行的组件禁用 Mock，优先使用真实实现与资源泄漏检查；仅对无法本地运行的外部服务使用替身或契约测试。 |
| 结构化诊断 | 交付代码使用带定位标识的结构化日志，不留 `console.log`。 |

**时间范围**　`number` 允许负数。若业务要求时长为有限非负数，按[时间范围示例](typescript-patterns.md#constructive-modeling)在构造时校验一次，内部复用已验证的 `DurationMs`。

其他示例见 [TypeScript 代码模式](typescript-patterns.md)。

源自 [pstack `typescript-best-practices`](https://github.com/cursor/plugins/blob/aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb/pstack/skills/typescript-best-practices/SKILL.md) · MIT 许可
