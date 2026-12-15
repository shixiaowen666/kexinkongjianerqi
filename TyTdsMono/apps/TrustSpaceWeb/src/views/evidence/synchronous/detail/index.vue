<!--
  标题：      detail/index.vue
  功能：      存证同步与协同详情
  说明：      展示存证基础信息和业务流程同步节点
  当前版本：   1.0
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  修改时间：      2026-08-03
  修改内容：      按设计稿完成同步详情基础信息及业务流程展示
  修改人：        anran
  修改时间：      2026-09-16
  修改内容：      基本信息、业务流程为空时统一展示「无」
  修改人：        yaolei
  修改时间：      2026-09-21
  修改内容：      详情分区标题收进白卡片并加浅灰底
-->
<template>
  <div class="detail-page-layout" v-loading="loading">
    <div class="detail-page-body">
      <BackBar @click="goBack" />

      <div class="detail-card">
        <div class="section-title">基本信息</div>
        <section class="detail-section sync-basic-section">
          <div class="info-panel sync-basic-info-panel">
            <div class="info-row">
              <div class="info-item">
                <span class="info-label">业务主ID：</span>
                <span class="info-value">{{ formatEmptyText(detail.businessId) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">存证编号：</span>
                <span class="info-value">{{ formatEmptyText(detail.evidenceNo) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">关联对象：</span>
                <span class="info-value">{{ formatEmptyText(detail.relatedObject) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">对象类型：</span>
                <span class="info-value">{{ formatEmptyText(detail.objectType) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">存证类型：</span>
                <span class="info-value">{{ formatEmptyText(detail.evidenceType) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">上链时间：</span>
                <span class="info-value">{{ formatEmptyText(detail.uploadTime) }}</span>
              </div>
              <div class="info-item info-item-hash">
                <span class="info-label">存证地址哈希值：</span>
                <span class="info-value hash-value">{{ formatEmptyText(detail.addressHash) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">存证状态：</span>
                <span class="info-value">
                  <span :class="['status-tag', `status-${detail.status}`]">{{ detailStatusLabelMap[detail.status] || '无' }}</span>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section class="process-section">
          <div class="section-title">业务流程</div>
          <div class="record-panel">
            <div v-if="flowRecords.length" class="flow-phase-list">
              <template v-for="(record, index) in flowRecords" :key="record.title">
                <div class="flow-phase-item" :class="`flow-phase-item--${record.visualState}`">
                  <div class="flow-phase-icon">
                    <img :src="flowIconMap[record.visualState]" alt="存证节点" />
                  </div>
                  <div class="flow-phase-content">
                    <div class="flow-phase-info">
                      <div class="flow-phase-row">
                        <span class="flow-phase-title">{{ record.title }}</span>
                        <span class="flow-phase-label">链上哈希：</span>
                        <span class="flow-phase-value">{{ formatEmptyText(record.addressHash) }}</span>
                      </div>
                      <div class="flow-phase-row flow-phase-meta">{{ formatEmptyText(record.time) }}</div>
                      <div class="flow-phase-row">
                        <span :class="`flow-phase-status flow-phase-status--${record.visualState}`">{{ formatEmptyText(record.status) }}</span>
                      </div>
                      <div class="flow-phase-row flow-phase-transition">状态跃迁：{{ formatEmptyText(record.transition) }}</div>
                    </div>
                    <div class="flow-phase-actions">
                      <el-button v-if="record.canRestart" type="primary" @click="restartChain(record)">重新发起上链</el-button>
                      <el-button type="primary" plain @click="showDetailTip(record)">详情</el-button>
                    </div>
                  </div>
                </div>
                <div v-if="index < flowRecords.length - 1" class="flow-phase-arrow" aria-hidden="true">
                  <img :src="nextStepIcon" alt="" />
                </div>
              </template>
            </div>
            <div v-else class="empty-content">无</div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="EvidenceSynchronousDetail">
import { BackBar } from '@trustspace/components';
import { computed, ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { useRoute, useRouter } from 'vue-router';
import { synchronousRows, type SynchronousRecord } from '../mock';
import passIcon from '@/assets/icons/svg/pass.svg';
import processingIcon from '@/assets/icons/svg/processing.svg';
import rejectIcon from '@/assets/icons/svg/reject.svg';
import nextStepIcon from '@/assets/icons/svg/xiayibu.svg';

// 业务流程节点的详情展示结构，模板只消费统一字段。
type FlowVisualState = 'completed' | 'failed' | 'processing';

// 空值（含 mock 中的 '-' 占位）统一展示为「无」。
const formatEmptyText = (value?: string | number | null) => {
  if (value === null || value === undefined || value === '' || value === '-') {
    return '无';
  }
  return String(value);
};

const flowIconMap: Record<FlowVisualState, string> = {
  completed: passIcon,
  failed: rejectIcon,
  processing: processingIcon
};

interface FlowRecord {
  title: string;
  time: string;
  status: string;
  addressHash: string;
  transition: string;
  visualState: FlowVisualState;
  canRestart: boolean;
}

// 读取列表页传入的记录 id。
const route = useRoute();
// 负责返回同步列表页。
const router = useRouter();

// 详情加载状态（配合 v-loading）
const loading = ref(true);
onMounted(() => {
  loading.value = false;
});

// 根据路由参数定位详情记录；参数无效时回退到第一条 mock 数据。
const detail = computed<SynchronousRecord>(() => {
  const id = Number(route.query.id);
  return synchronousRows.find((item) => item.id === id) ?? synchronousRows[0];
});

// 详情页存证状态文案与生命周期详情保持一致。
const detailStatusLabelMap: Record<SynchronousRecord['status'], string> = {
  completed: '已上链存证',
  processing: '存证处理中',
  failed: '存证失败'
};

// 页面内 mock 的业务流程数据，后续接入接口时可整体替换。
const flowRecords = computed<FlowRecord[]>(() => [
  {
    title: '履约证明回传',
    time: '2026-09-03 16:20:32',
    status: '已存证上链',
    addressHash: '0x8a5c1f9e3d7b6a4c2e0f8d1b5a9c3e7f6d2b4a8c1e5f9d3b7a0c6e2f4d8b1a5',
    transition: '履约完成 → 已上链',
    visualState: 'completed',
    canRestart: false
  },
  {
    title: '需方验收确认',
    time: '2026-09-03 16:18:20',
    status: '已存证上链',
    addressHash: '0x7b4d9e1a6c3f8d2b5e0a7c1f9d4b6e2a8c3f5d1b7e9a4c6f0d2b8e5a1c7f3d9',
    transition: '待验收 → 验收通过',
    visualState: 'completed',
    canRestart: false
  },
  {
    title: '需方数据接收校验',
    time: '2026-09-03 16:15:48',
    status: '存证失败',
    addressHash: '-',
    transition: '接收校验中 → 校验失败',
    visualState: 'failed',
    canRestart: true
  },
  {
    title: '数据传输下发',
    time: '2026-09-03 16:12:05',
    status: '存证处理中',
    addressHash: '-',
    transition: '待传输 → 传输中',
    visualState: 'processing',
    canRestart: false
  },
  {
    title: '数据预处理',
    time: '2026-09-03 16:08:31',
    status: '已存证上链',
    addressHash: '0x4e8b1c6f9d3a7e2c5b0f4d8a1e6c9b3f7d2a5e8c1b4f6d9a3c7e0b5f2d8a4c1',
    transition: '预处理中 → 预处理完成',
    visualState: 'completed',
    canRestart: false
  },
  {
    title: '交付指令下发',
    time: '2026-09-03 16:05:16',
    status: '已存证上链',
    addressHash: '0x2d7a4e9c1b6f3d8a5e0c2f7b4d9a1e6c3f8b5d0a2e7c4f9b1d6a3e8c5f0b2d7',
    transition: '待下发 → 已下发',
    visualState: 'completed',
    canRestart: false
  },
  {
    title: '需方申请',
    time: '2026-09-03 16:02:44',
    status: '已存证上链',
    addressHash: '0x1c5f8a3d6e9b2c7f4a0d5e8c1b6f3a9d2e7c4b0f5a8d1e6c3f9b2a7d4e0c5f8',
    transition: '申请提交 → 审核通过',
    visualState: 'completed',
    canRestart: false
  }
]);

// mock 阶段仅提示，详情与重新上链均不发起接口请求或修改节点状态。
const showDetailTip = (record: FlowRecord) => ElMessage.info(`${record.title}详情暂未开放`);
const restartChain = (record: FlowRecord) => ElMessage.info(`${record.title}已发起重新上链提示`);

// 返回同步列表；直接访问详情时回退到同步列表路由。
const goBack = () => {
  if (window.history.length > 1) {
    router.back();
    return;
  }
  router.push('/evidence/synchronous');
};
</script>

<style lang="scss" scoped>
/* 基本信息：三列网格 3+3+2（哈希、状态各占一格，相邻无空列） */
.sync-basic-info-panel {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;

  .info-row {
    display: contents;
  }
}

.info-item-hash {
  align-items: flex-start;
}

.hash-value {
  flex: 1;
  min-width: 0;
  line-height: 22px;
  word-break: break-all;
  white-space: normal;
}

.status-tag {
  display: inline-flex;
  color: #333;
  font-size: 14px;
  line-height: 1;
}

.record-panel {
  min-height: 124px;
  padding: 24px 16px 32px;
  background: transparent;
  border-radius: 0;
  box-shadow: none;
}

.flow-phase-list {
  display: flex;
  flex-direction: column;
}
.flow-phase-item {
  display: flex;
  min-width: 0;
  gap: 16px;
}
.flow-phase-icon {
  display: flex;
  width: 34px;
  min-height: 134px;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: #edf4fd;
  border-radius: 4px;
}
.flow-phase-icon img {
  width: 24px;
  height: 24px;
}
.flow-phase-content {
  display: flex;
  min-width: 0;
  align-items: center;
  flex: 1;
  background: #edf4fd;
  border-radius: 8px;
}
.flow-phase-info {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  padding: 16px 20px;
}
.flow-phase-row {
  display: flex;
  min-width: 0;
  align-items: center;
  font-size: 14px;
  line-height: 20px;
}
.flow-phase-title {
  min-width: 110px;
  flex-shrink: 0;
  color: #000;
  font-size: 16px;
  font-weight: 500;
}
.flow-phase-label {
  margin-left: 16px;
  margin-right: 8px;
  flex-shrink: 0;
  color: #404040;
}
.flow-phase-value {
  overflow: hidden;
  min-width: 0;
  color: #177fff;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.flow-phase-meta {
  color: #999;
}
.flow-phase-transition {
  color: #666;
}
.flow-phase-status--completed {
  color: #177fff;
}
.flow-phase-status--failed {
  color: #f56c6c;
}
.flow-phase-status--processing {
  color: #31a663;
}
.flow-phase-actions {
  display: flex;
  align-self: center;
  flex-shrink: 0;
  gap: 12px;
  padding: 0 20px;
}
.flow-phase-actions :deep(.el-button) {
  min-width: 64px;
  height: 32px;
  padding: 8px 14px;
}
.flow-phase-arrow {
  display: flex;
  width: 34px;
  height: 40px;
  align-items: center;
  justify-content: center;
  align-self: flex-start;
}
.flow-phase-arrow img {
  width: 14px;
  height: 14px;
}
.flow-phase-item--failed .flow-phase-icon,
.flow-phase-item--failed .flow-phase-content {
  background: #ffd9da;
}
.flow-phase-item--processing .flow-phase-icon,
.flow-phase-item--processing .flow-phase-content {
  background: #e1f7eb;
}
.empty-content {
  padding: 32px 0;
  color: #999;
  font-size: 14px;
  text-align: center;
}

@media (max-width: 900px) {
  .sync-basic-info-panel {
    grid-template-columns: 1fr;
  }

  .flow-phase-row {
    flex-wrap: wrap;
    gap: 4px;
  }
  .flow-phase-item {
    gap: 10px;
  }
  .flow-phase-icon {
    width: 28px;
  }
  .flow-phase-arrow {
    width: 28px;
  }
  .flow-phase-title {
    width: 100%;
    min-width: auto;
  }
  .flow-phase-actions {
    margin-left: auto;
    padding: 0;
  }
  .flow-phase-meta {
    gap: 8px 16px;
  }
}
</style>
