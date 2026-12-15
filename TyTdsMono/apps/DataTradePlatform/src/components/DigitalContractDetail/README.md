# 数字合约详情组件 (DigitalContractDetail)

## 功能说明

展示数字合约的完整信息,包括:

1. **合约基本信息**: 合约模板、合约标识、合约名称、有效期、合约简介
2. **参与方与标的物**: 买方、买方连接器、卖方、卖方连接器、关联数据产品
3. **行为类策略**: 允许策略、禁止策略、义务策略
4. **约束类策略**: 允许策略约束、义务策略约束

## 属性说明

| 属性名      | 类型    | 必填 | 默认值 | 说明           |
| ----------- | ------- | ---- | ------ | -------------- |
| contractNo  | string  | 是   | -      | 合约标识       |
| showBackBar | boolean | 否   | true   | 是否显示返回栏 |

## 事件说明

| 事件名       | 参数                        | 说明               |
| ------------ | --------------------------- | ------------------ |
| back         | -                           | 点击返回按钮时触发 |
| load-success | data: TraderOrderContractVo | 数据加载成功时触发 |
| load-error   | error: any                  | 数据加载失败时触发 |

## 插槽说明

| 插槽名  | 说明               |
| ------- | ------------------ |
| actions | 自定义操作按钮区域 |

## 使用示例

### 基本使用（独立页面）

```vue
<template>
  <div>
    <DigitalContractDetail :contractNo="contractNo" @back="handleBack" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import DigitalContractDetail from '@/components/DigitalContractDetail/index.vue';

const router = useRouter();
const route = useRoute();
const contractNo = ref(route.params.contractNo as string);

const handleBack = () => {
  router.back();
};
</script>
```

### 嵌入弹框（不显示返回栏）

```vue
<template>
  <el-dialog v-model="visible" title="数字合约详情" width="80%">
    <DigitalContractDetail :contractNo="contractNo" :show-back-bar="false" @load-success="handleLoadSuccess" />
  </el-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import DigitalContractDetail from '@/components/DigitalContractDetail/index.vue';
import type { TraderOrderContractVo } from '@/api/digitalContract/types';

const visible = ref(false);
const contractNo = ref('');

const handleLoadSuccess = (data: TraderOrderContractVo) => {
  console.log('合约数据加载成功:', data);
};
</script>
```

### 自定义操作按钮

```vue
<template>
  <DigitalContractDetail :contractNo="contractNo" @back="handleBack">
    <template #actions>
      <div class="custom-actions">
        <el-button type="primary" @click="handleApprove">通过</el-button>
        <el-button type="danger" @click="handleReject">驳回</el-button>
      </div>
    </template>
  </DigitalContractDetail>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import DigitalContractDetail from '@/components/DigitalContractDetail/index.vue';

const contractNo = ref('CTR-20260729-094122');

const handleBack = () => {
  // 返回逻辑
};

const handleApprove = () => {
  // 审核通过逻辑
};

const handleReject = () => {
  // 驳回逻辑
};
</script>

<style scoped>
.custom-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  padding: 20px;
  background: #fff;
  border-radius: 8px;
}
</style>
```

## 数据结构说明

### 行为类型映射

| 英文标识        | 中文名称     |
| --------------- | ------------ |
| download        | 下载         |
| process_raw     | 原始数据加工 |
| compute         | 计算         |
| process         | 加工         |
| joint_develop   | 联合开发     |
| result_download | 结果下载     |
| access          | 访问         |
| secondary_auth  | 二次认证     |

### 约束类型映射

| 英文标识           | 中文名称   |
| ------------------ | ---------- |
| time_range         | 时间范围   |
| use_count          | 使用次数   |
| delivery_connector | 交付连接器 |
| use_connector      | 使用连接器 |
| runtime_env        | 运行环境   |
| delivery_method    | 交付方式   |

### 操作符映射

| 英文标识 | 中文名称 |
| -------- | -------- |
| eq       | 等于     |
| ne       | 不等于   |
| gt       | 大于     |
| lt       | 小于     |
| ge       | 大于等于 |
| le       | 小于等于 |
| between  | 区间     |

## 注意事项

1. **合约标识必填**: 组件必须传入有效的 `contractNo` 才能正常加载数据
2. **数据解析**: 组件会自动解析 API 返回的 `contractJson` 字段
3. **错误处理**: 数据加载失败时会自动显示错误提示
4. **响应式设计**: 组件支持不同屏幕尺寸的自适应布局
5. **样式隔离**: 组件使用 scoped 样式,不会影响其他组件

## 版本历史

- **v1.0** (2026-07-31)
  - 初始版本
  - 支持合约基本信息展示
  - 支持参与方与标的物展示
  - 支持行为类策略展示
  - 支持约束类策略展示
