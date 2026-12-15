# TimeRangeText 时间范围展示组件

全系统通用的时间范围只读展示组件，统一展示格式为 `YYYY-MM-DD ~ YYYY-MM-DD`；原始数据带时分秒时，鼠标移入弹出 tooltip 展示完整时间（分隔符与展示一致，用 ` ~ `）。

## 引入方式

```ts
import { TimeRangeText } from '@trustspace/components'
```

或子路径引入：

```ts
import TimeRangeText from '@trustspace/components/TimeRangeText'
```

## Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `start` | `string` | `''` | 开始时间，支持 `YYYY-MM-DD` 或带时分秒的完整时间；非日期文案（如"长期"）原样展示 |
| `end` | `string` | `''` | 结束时间，规则同 `start`；仅 end 有值时展示单侧日期（"有效期至"类场景） |
| `placeholder` | `string` | `'-'` | start 与 end 均为空时的占位文案 |

## 展示规则

| 输入 | 展示 | tooltip |
| --- | --- | --- |
| `start="2023-09-08 00:00:00" end="2024-09-10 23:59:59"` | `2023-09-08 ~ 2024-09-10` | `2023-09-08 00:00:00 ~ 2024-09-10 23:59:59` |
| `start="2023-09-08" end="2024-09-10"`（纯日期） | `2023-09-08 ~ 2024-09-10` | 不弹 |
| `start="2020-01-01" end="长期"` | `2020-01-01 ~ 长期` | 不弹（非日期文案原样） |
| 仅 `end="2026-05-31"` | `2026-05-31`（单侧展示） | 视原始值而定 |
| 双侧为空 | `-`（placeholder 可配） | 不弹 |

## 使用示例

```vue
<TimeRangeText :start="detail.validStartTime" :end="detail.validEndTime" />
<TimeRangeText :start="row.certValidStart" :end="row.certValidEnd" placeholder="无" />
<!-- "长期"场景：调用方将 end 传为文案即可 -->
<TimeRangeText :start="info.certValidStart" :end="info.certLongTerm === '1' ? '长期' : info.certValidEnd" />
```

## 注意事项

- 组件为**只读展示**组件，不适用于表单录入（el-date-picker）与提交逻辑。
- 表格列 format 场景无法渲染组件时，可继续使用 `parseTime` 等纯函数方案。
- 依赖 element-plus 的 `el-tooltip`（各 app 已有依赖，公共包以 peerDependencies 声明）。
