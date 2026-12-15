# Desensitize 敏感信息脱敏

用于展示手机号 / 身份证号等敏感数据，支持列表场景固定脱敏、详情场景点击图标切换明文/脱敏。位于 monorepo 公共包 `@trustspace/components`，各应用可直接引用。

## 安装依赖

确保应用 `package.json` 中已声明：

```json
{
  "dependencies": {
    "@trustspace/components": "workspace:*",
    "element-plus": "^2.13.0",
    "@element-plus/icons-vue": "^2.3.0"
  }
}
```

`@element-plus/icons-vue` 是切换图标的来源；组件使用 `<el-icon><View /></el-icon>` 与 `<el-icon><Hide /></el-icon>`。本仓库所有子应用均已安装。

然后执行：

```bash
pnpm install
```

## 基础用法

```vue
<template>
  <!-- 列表行：固定脱敏，没有切换按钮 -->
  <el-table :data="rows">
    <el-table-column label="手机号" prop="phone">
      <template #default="{ row }">
        <Desensitize :value="row.phone" type="phone" />
      </template>
    </el-table-column>
    <el-table-column label="身份证号" prop="idCard">
      <template #default="{ row }">
        <Desensitize :value="row.idCard" type="idCard" />
      </template>
    </el-table-column>
  </el-table>

  <!-- 详情区：默认脱敏，点击图标查看明文 -->
  <el-descriptions :column="1">
    <el-descriptions-item label="手机号">
      <Desensitize :value="detail.phone" type="phone" scene="detail" />
    </el-descriptions-item>
    <el-descriptions-item label="身份证号">
      <Desensitize :value="detail.idCard" type="idCard" scene="detail" />
    </el-descriptions-item>
  </el-descriptions>
</template>

<script setup lang="ts">
import { Desensitize } from '@trustspace/components';
import type { DesensitizeProps } from '@trustspace/components';

const rows = [
  { phone: '17612341111', idCard: '152333199901019999' },
  { phone: '18800002222', idCard: '110101199002024321' }
];
</script>
```

## 脱敏规则

| `type` | 输入 | 输出 | 说明 |
| --- | --- | --- | --- |
| `phone` | 11 位手机号 | `176****1111` | 保留前 3 + 后 4 |
| `phone` | 其它长度 | `1********2` | 兜底：首 1 位 + * + 末 1 位 |
| `idCard` | 18 位身份证 | `152333********9999` | 保留前 6 + 后 4，中间 8 位 *（隐藏年月日） |
| `idCard` | 其它长度 | `1********2` | 兜底：首 1 位 + * + 末 1 位 |

> 兜底逻辑的目的是当字段长度异常（接口脏数据 / 老版 15 位身份证）时仍能展示，避免误暴露全部明文。如需严格校验，请在外层处理。

## Props

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `string \| null` | `''` | 原始字符串（手机号 / 身份证号） |
| `type` | `'phone' \| 'idCard'` | — | 数据类型，决定脱敏规则（必填） |
| `scene` | `'list' \| 'detail'` | `'detail'` | `list` 列表：始终脱敏，无按钮；`detail` 详情：默认脱敏，可点击图标切换 |
| `defaultVisible` | `boolean` | `false` | 仅 `detail` 场景生效：初始是否已展示明文 |
| `emptyText` | `string` | `'--'` | 空值占位文本 |
| `iconSize` | `number` | `16` | 切换图标尺寸（像素） |

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `change` | `visible: boolean` | 明文 / 脱敏切换后触发；仅 `scene=detail` 时触发 |

## 暴露的方法（通过 ref）

| 方法 | 说明 |
| --- | --- |
| `isVisible` | `ComputedRef<boolean>`，当前是否展示明文 |
| `toggle()` | 切换明文 / 脱敏显示（仅 `detail` 场景生效） |
| `show()` | 主动展开为明文（仅 `detail` 场景生效） |
| `hide()` | 主动收起为脱敏（仅 `detail` 场景生效） |

```vue
<Desensitize ref="phoneRef" :value="detail.phone" type="phone" scene="detail" />

<script setup lang="ts">
import { ref } from 'vue';
import { Desensitize } from '@trustspace/components';

const phoneRef = ref<InstanceType<typeof Desensitize>>();

// 鼠标移入自动展开
const onHover = () => phoneRef.value?.show();
</script>
```

## 设计要点

- 切换图标使用 `@element-plus/icons-vue` 的 `View` / `Hide`，搭配 `<el-icon>`；组件内已局部注册，无需在应用侧全局注册。
- 脱敏态文本设置 `user-select: none`，防止被鼠标拖选误复制。
- `inline-flex` + `vertical-align: baseline`，嵌入 `<el-table>` 单元格或 `<el-descriptions-item>` 不会破坏基线对齐。
- 颜色取自 `var(--el-color-primary)`，跟随应用主题切换。

## 直接路径引用（可选）

```ts
import Desensitize from '@trustspace/components/Desensitize';
import type { DesensitizeProps, DesensitizeScene, DesensitizeType } from '@trustspace/components';
```

## 目录结构

```text
Desensitize/
├── index.vue        # 组件主入口
├── types.ts         # 类型定义
└── README.md        # 用法说明
```