# Loading 加载组件使用说明

## 📦 组件简介

Loading 是一个通用的加载状态组件，支持全屏加载和局部加载两种模式，提供统一的加载状态管理。

## 📂 文件结构

```
src/components/Loading/
├── index.vue          # Loading 组件主文件
├── types.ts           # TypeScript 类型定义
└── README.md          # 使用说明文档
```

## 🚀 快速开始

### 方式一：使用 useLoading Composable（推荐）

这是最简单、最推荐的使用方式，适合大多数场景。

```vue
<template>
  <div v-loading="loading" class="page-container">
    <!-- 页面内容 -->
    <button @click="handleLoadData">加载数据</button>
  </div>
</template>

<script setup lang="ts">
import { useLoading } from '@/composables/useLoading';

// 创建 loading 状态
const { loading, withLoading } = useLoading();

// 使用 withLoading 包裹异步操作
const handleLoadData = async () => {
  await withLoading(async () => {
    // 执行异步操作
    const data = await fetchData();
    console.log(data);
  });
};
</script>
```

### 方式二：直接使用 Loading 组件

适合需要更细粒度控制的场景。

```vue
<template>
  <div class="page-container">
    <Loading :loading="loading" text="数据加载中..." />

    <!-- 页面内容 -->
    <div>内容区域</div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import Loading from '@/components/Loading/index.vue';

const loading = ref(false);

const loadData = async () => {
  loading.value = true;
  try {
    await fetchData();
  } finally {
    loading.value = false;
  }
};
</script>
```

## 🔧 API 文档

### useLoading Composable

#### 基本用法

```typescript
import { useLoading } from '@/composables/useLoading';

const { loading, startLoading, stopLoading, withLoading } = useLoading(initialValue?: boolean);
```

#### 参数

| 参数           | 类型      | 默认值  | 说明             |
| -------------- | --------- | ------- | ---------------- |
| `initialValue` | `boolean` | `false` | loading 的初始值 |

#### 返回值

| 属性/方法      | 类型                                      | 说明                                  |
| -------------- | ----------------------------------------- | ------------------------------------- |
| `loading`      | `Ref<boolean>`                            | 响应式的 loading 状态                 |
| `startLoading` | `() => void`                              | 开始加载（设置 loading 为 true）      |
| `stopLoading`  | `() => void`                              | 停止加载（设置 loading 为 false）     |
| `withLoading`  | `<T>(fn: () => Promise<T>) => Promise<T>` | 自动管理 loading 状态的异步函数包裹器 |

### Loading 组件

#### Props

| 参数         | 类型      | 默认值                 | 说明                            |
| ------------ | --------- | ---------------------- | ------------------------------- |
| `loading`    | `boolean` | `false`                | 是否显示加载状态                |
| `text`       | `string`  | `'加载中...'`          | 加载提示文本                    |
| `fullscreen` | `boolean` | `false`                | 是否全屏显示                    |
| `background` | `string`  | `'rgba(0, 0, 0, 0.5)'` | 遮罩层背景色                    |
| `spinner`    | `string`  | `'el-icon-loading'`    | 加载图标（Element Plus 图标名） |

## 💡 使用场景

### 1. 页面初始化加载

```vue
<template>
  <div v-loading="loading" class="page-container">
    <div v-if="!loading">
      <!-- 数据展示 -->
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLoading } from '@/composables/useLoading';
import { onMounted } from 'vue';

const { loading, withLoading } = useLoading();

onMounted(async () => {
  await withLoading(async () => {
    // 加载初始数据
    await fetchInitialData();
  });
});
</script>
```

### 2. 按钮点击加载

```vue
<template>
  <el-button :loading="loading" @click="handleSubmit"> 提交 </el-button>
</template>

<script setup lang="ts">
import { useLoading } from '@/composables/useLoading';

const { loading, withLoading } = useLoading();

const handleSubmit = async () => {
  await withLoading(async () => {
    await submitForm();
    ElMessage.success('提交成功');
  });
};
</script>
```

### 3. 表格数据加载

```vue
<template>
  <el-card>
    <el-table v-loading="loading" :data="tableData">
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="value" label="值" />
    </el-table>
  </el-card>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useLoading } from '@/composables/useLoading';

const { loading, withLoading } = useLoading();
const tableData = ref([]);

const loadTableData = async () => {
  await withLoading(async () => {
    const res = await fetchTableData();
    tableData.value = res.rows;
  });
};
</script>
```

### 4. 对话框内加载

```vue
<template>
  <el-dialog v-model="dialogVisible" title="订单详情">
    <Loading :loading="loading" text="加载订单详情..." />

    <div v-if="!loading">
      <!-- 订单详情内容 -->
    </div>

    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="submitLoading" @click="handleSubmit"> 确定 </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useLoading } from '@/composables/useLoading';
import Loading from '@/components/Loading/index.vue';

const dialogVisible = ref(false);
const { loading, withLoading } = useLoading();
const { loading: submitLoading, withLoading: withSubmitLoading } = useLoading();

// 对话框打开时加载数据
watch(dialogVisible, (visible) => {
  if (visible) {
    withLoading(async () => {
      await fetchOrderDetail();
    });
  }
});

const handleSubmit = async () => {
  await withSubmitLoading(async () => {
    await submitOrder();
    dialogVisible.value = false;
  });
};
</script>
```

### 5. 全屏加载

```vue
<template>
  <div>
    <Loading :loading="loading" text="正在处理，请稍候..." :fullscreen="true" />

    <el-button @click="handleHeavyTask">执行耗时任务</el-button>
  </div>
</template>

<script setup lang="ts">
import { useLoading } from '@/composables/useLoading';
import Loading from '@/components/Loading/index.vue';

const { loading, withLoading } = useLoading();

const handleHeavyTask = async () => {
  await withLoading(async () => {
    // 执行耗时任务
    await heavyTask();
  });
};
</script>
```

### 6. 多个并发请求

```vue
<template>
  <div v-loading="loading">
    <!-- 内容 -->
  </div>
</template>

<script setup lang="ts">
import { useLoading } from '@/composables/useLoading';

const { loading, withLoading } = useLoading();

const loadMultipleData = async () => {
  await withLoading(async () => {
    // 并发执行多个请求
    await Promise.all([fetchUserData(), fetchOrderData(), fetchStatistics()]);
  });
};
</script>
```

### 7. 手动控制加载状态

```vue
<template>
  <div v-loading="loading">
    <el-button @click="startManualLoad">开始</el-button>
    <el-button @click="stopManualLoad">停止</el-button>
  </div>
</template>

<script setup lang="ts">
import { useLoading } from '@/composables/useLoading';

const { loading, startLoading, stopLoading } = useLoading();

const startManualLoad = () => {
  startLoading();
  // 执行某些操作...
};

const stopManualLoad = () => {
  stopLoading();
};
</script>
```

## 🎨 样式自定义

### 自定义加载文本

```vue
<Loading :loading="true" text="正在上传文件，请稍候..." />
```

### 自定义背景色

```vue
<Loading :loading="true" background="rgba(255, 255, 255, 0.9)" />
```

### 自定义加载图标

```vue
<Loading :loading="true" spinner="el-icon-loading" />
```

## ⚠️ 注意事项

### 1. 避免嵌套使用

❌ **错误示例**（不要这样做）：

```vue
<div v-loading="loading1">
  <div v-loading="loading2">
    <!-- 内容 -->
  </div>
</div>
```

✅ **正确示例**：

```vue
<!-- 根据业务逻辑选择合适的 loading 层级 -->
<div v-loading="loading">
  <!-- 内容 -->
</div>
```

### 2. 异步操作错误处理

```vue
<script setup lang="ts">
import { useLoading } from '@/composables/useLoading';
import { ElMessage } from 'element-plus';

const { loading, withLoading } = useLoading();

const handleSubmit = async () => {
  try {
    await withLoading(async () => {
      await submitData();
    });
    ElMessage.success('提交成功');
  } catch (error) {
    ElMessage.error('提交失败');
    console.error(error);
  }
};
</script>
```

### 3. 避免在 withLoading 内部手动修改 loading

❌ **错误示例**：

```typescript
const { loading, withLoading } = useLoading();

await withLoading(async () => {
  loading.value = false; // ❌ 不要这样做
  await fetchData();
});
```

✅ **正确示例**：

```typescript
const { loading, withLoading } = useLoading();

await withLoading(async () => {
  await fetchData(); // ✅ withLoading 会自动管理 loading 状态
});
```

### 4. 多个 loading 状态管理

如果页面需要多个独立的 loading 状态，为每个状态创建单独的 useLoading 实例：

```vue
<script setup lang="ts">
import { useLoading } from '@/composables/useLoading';

// 为不同的操作创建独立的 loading 状态
const { loading: tableLoading, withLoading: withTableLoading } = useLoading();
const { loading: submitLoading, withLoading: withSubmitLoading } = useLoading();
const { loading: deleteLoading, withLoading: withDeleteLoading } = useLoading();

const loadTableData = () => withTableLoading(() => fetchTableData());
const handleSubmit = () => withSubmitLoading(() => submitData());
const handleDelete = () => withDeleteLoading(() => deleteData());
</script>

<template>
  <div>
    <el-table v-loading="tableLoading" :data="tableData" />

    <el-button :loading="submitLoading" @click="handleSubmit">提交</el-button>
    <el-button :loading="deleteLoading" @click="handleDelete">删除</el-button>
  </div>
</template>
```

## 📋 完整示例

### 订单详情页加载示例

```vue
<!--
  标题：      OrderDetail.vue
  功能：      订单详情页面
  说明：      展示订单详细信息，使用 Loading 组件管理加载状态
-->
<template>
  <div v-loading="loading" class="order-detail-page">
    <el-card v-if="!loading" shadow="never">
      <template #header>
        <div class="card-header">
          <span>订单详情</span>
          <el-button type="primary" :loading="submitLoading" @click="handleSubmit"> 确认订单 </el-button>
        </div>
      </template>

      <div class="detail-content">
        <div class="info-row">
          <span class="label">订单编号：</span>
          <span class="value">{{ orderDetail.orderNo }}</span>
        </div>
        <div class="info-row">
          <span class="label">订单金额：</span>
          <span class="value">¥{{ orderDetail.amount }}</span>
        </div>
        <!-- 更多详情字段 -->
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useLoading } from '@/composables/useLoading';
import { getOrderDetail, submitOrder } from '@/api/order';
import type { OrderDetail } from '@/api/order/types';
import { ElMessage } from 'element-plus';

const route = useRoute();
const orderId = route.params.id as string;

// 页面加载状态
const { loading, withLoading } = useLoading();
// 提交按钮加载状态
const { loading: submitLoading, withLoading: withSubmitLoading } = useLoading();

const orderDetail = ref<OrderDetail>({} as OrderDetail);

/**
 * 加载订单详情
 */
const loadOrderDetail = async () => {
  await withLoading(async () => {
    try {
      const res = await getOrderDetail(orderId);
      orderDetail.value = res.data;
    } catch (error) {
      ElMessage.error('加载订单详情失败');
      console.error('加载订单详情失败:', error);
    }
  });
};

/**
 * 提交订单
 */
const handleSubmit = async () => {
  await withSubmitLoading(async () => {
    try {
      await submitOrder(orderId);
      ElMessage.success('订单确认成功');
      // 刷新数据
      await loadOrderDetail();
    } catch (error) {
      ElMessage.error('订单确认失败');
      console.error('订单确认失败:', error);
    }
  });
};

// 页面加载时获取数据
onMounted(() => {
  loadOrderDetail();
});
</script>

<style lang="scss" scoped>
.order-detail-page {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.detail-content {
  .info-row {
    display: flex;
    margin-bottom: 16px;

    .label {
      width: 120px;
      color: #666;
    }

    .value {
      flex: 1;
      color: #333;
      font-weight: 500;
    }
  }
}
</style>
```

## 🔗 相关文件

- **组件文件**：`src/components/Loading/index.vue`
- **类型定义**：`src/components/Loading/types.ts`
- **Composable**：`src/composables/useLoading.ts`

## 📝 版本历史

- **v1.0.0** (2026-07-18) - 初始版本，支持基本的加载状态管理
- **v1.1.0** (2026-07-18) - 新增 useLoading composable，简化使用方式

## 🤝 贡献指南

如果您发现任何问题或有改进建议，请联系开发团队。

## 📄 许可证

MIT License
