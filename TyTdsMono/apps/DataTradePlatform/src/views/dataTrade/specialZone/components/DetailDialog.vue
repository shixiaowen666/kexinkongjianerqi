<!--
  标题: DetailDialog.vue
  功能: 专区详情弹窗
  说明: 展示专区完整信息，含基础信息/产品信息/声明信息/数据概览/字段列表/出参字段/登记记录/上架记录
  当前版本: 1.0
  开发信息: Created by 李春雷 2026-07-17
  接口对接人：  李春雷
-->

<template>
  <el-dialog v-model="visible" title="专区详情" width="720px" top="8vh" append-to-body destroy-on-close>
    <div v-if="detail" class="detail-content">
      <div class="detail-header">
        <div class="detail-thumb">
          <el-image v-if="detail.backgroundUrl" :src="detail.backgroundUrl" fit="cover" class="thumb-image" />
          <div v-else class="thumb-placeholder">暂无图片</div>
        </div>
        <div class="detail-main">
          <h3 class="detail-title">{{ detail.zoneTitle }}</h3>
          <dict-tag :options="special_zone_status" :value="detail.publishStatus" />
        </div>
      </div>

      <el-descriptions :column="2" border>
        <el-descriptions-item label="创建人">{{ detail.createByName }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ detail.createTime }}</el-descriptions-item>
        <el-descriptions-item label="发布时间">{{ detail.publishTime || '---' }}</el-descriptions-item>
        <el-descriptions-item label="排序">{{ detail.sortOrder ?? '---' }}</el-descriptions-item>
        <el-descriptions-item label="专区描述" :span="2">{{ detail.zoneDesc || '暂无描述' }}</el-descriptions-item>
      </el-descriptions>
    </div>
    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup>
import { getCurrentInstance, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 专区状态字典（0 待上架 / 1 已上架 / 2 已下架） */
const { special_zone_status } = toRefs<any>(proxy?.useDict('special_zone_status'));

const visible = ref(false); // 弹窗是否可见

const detail = ref<Record<string, any>>(); // 专区详情数据

// 打开弹窗
const open = (row: Record<string, any>) => {
  detail.value = { ...row };
  visible.value = true;
};

defineExpose({ open });
</script>

<style lang="scss" scoped>
.detail-content {
  padding: 4px 0;
}

.detail-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.detail-thumb {
  flex-shrink: 0;
  width: 120px;
  height: 72px;
  overflow: hidden;
  border-radius: 4px;
  background: #f5f7fa;
}

.thumb-image {
  width: 100%;
  height: 100%;
}

.thumb-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: #909399;
  font-size: 12px;
}

.detail-main {
  flex: 1;
  min-width: 0;
}

.detail-title {
  margin: 0 0 8px;
  color: #111827;
  font-size: 18px;
  font-weight: 600;
}

:deep(.el-descriptions__label) {
  width: 100px;
  color: #1f2937;
  font-weight: 600;
  background: #f8fafc;
}

:deep(.el-descriptions__content) {
  color: #334155;
}

</style>
