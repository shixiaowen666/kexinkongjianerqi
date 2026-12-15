<!--
  标题：      index.vue
  功能：      存证详情
  说明：      展示关联对象信息、存证记录及存证详情入口
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-03
  修改记录：
  修改人：        anran
  修改时间：      2026-08-03
  修改内容：      完成关联对象信息与存证记录展示
  修改人：        anran
  修改时间：      2026-08-19
  修改内容：      抽取存证详情弹窗组件并完善页面维护备注
  修改人：        anran
  修改时间：      2026-09-16
  修改内容：      存证记录改用业务操作日志存证，详情弹窗传递存证日志主键 evLogId
  修改人：        anran
  修改时间：      2026-09-16
  修改内容：      存证记录为空及记录内空字段统一展示「无」
  修改人：        yaolei
  修改时间：      2026-09-21
  修改内容：      详情分区标题收进白卡片并加浅灰底
  修改人：        沈鑫
  修改时间：      2026-11-23
  修改内容：      嵌入 ResourceDetail / ProductDetail 时传 fromLogEvidence，隐藏登记记录/上架记录卡片
  修改时间：      2026-11-27
  修改内容：      嵌入 ConnectorAuthDetail / UserAuthDetail 时传 fromLogEvidence，隐藏审核记录卡片
  -->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="goBack" />

      <div class="detail-card">
        <ResourceDetail v-if="isDataResource" :resource-id="businessId" embedded from-log-evidence />
        <ProductDetail v-else-if="isDataProduct" :product-id="businessId" embedded from-log-evidence />
        <ConnectorAuthDetail v-else-if="isConnector" :apply-id="businessId" embedded from-log-evidence />
        <UserAuthDetail v-else-if="isUser" :apply-id="businessId" embedded from-log-evidence />

        <div class="section-title">存证记录</div>
        <div class="record-panel">
          <div v-if="evidenceRecords.length === 0" class="record-empty">无</div>
          <div v-else class="timeline-panel">
            <div
              v-for="(record, index) in evidenceRecords"
              :key="record.chainHash || record.evLogId || index"
              class="timeline-item"
              :class="{ active: index === 0 }"
            >
              <div class="timeline-axis">
                <span class="timeline-dot"></span>
                <span v-if="index < evidenceRecords.length - 1" class="timeline-line"></span>
              </div>
              <div class="timeline-content">
                <div class="record-card">
                  <div class="record-card-title">{{ getDictLabel(record.evCertType, evCertTypeDict) || '无' }}</div>
                  <div class="record-card-content">
                    <span>{{ record.chainTime || '无' }}</span>
                    <span>审核人：{{ record.operator || '无' }}</span>
                    <span :class="['record-status', `record-status-${record.evCertStatus}`]">
                      {{ getDictLabel(record.evCertStatus, evCertStatusDict) || '无' }}
                    </span>
                    <span class="certificate-link">链上哈希值：{{ record.chainHash || '无' }}</span>
                    <div class="record-actions">
                      <el-button
                        v-if="record.evCertStatus === '3'"
                        type="primary"
                        link
                        :loading="rechainLoadingId === record.evLogId"
                        @click="restartChain(record)"
                      >
                        重新发起上链
                      </el-button>
                      <el-button type="primary" link @click="openEvidenceDetail(record)">详情</el-button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <EvidenceRecordDetailDialog v-model="detailDialogVisible" :ev-log-id="selectedEvLogId" />
  </div>
</template>

<script lang="ts" setup name="EvidenceLifecycleDetail">
import { BackBar } from '@trustspace/components';
import { computed, getCurrentInstance, onMounted, ref, toRefs, type ComponentInternalInstance } from 'vue';
import { ElMessage } from 'element-plus';
import { useRoute, useRouter } from 'vue-router';
import ResourceDetail from '@/views/directory/DataResource/ResourceDetail.vue';
import ProductDetail from '@/views/directory/product/components/ProductDetail.vue';
import ConnectorAuthDetail from '@/views/connector/auth/components/connectorAuthDetail.vue';
import UserAuthDetail from '@/views/identity/UserAuthDetail/index.vue';
import { rechainEvDepositBizLog } from '@/api/evidence/search';
import { listEvDepositBizLog } from '@/api/evidence/logmanagement';
import type { EvDepositBizLogVo } from '@/api/evidence/logmanagement';
import { getDictLabel } from '@/utils/dict';
import EvidenceRecordDetailDialog from '../components/EvidenceRecordDetailDialog.vue';

const router = useRouter();
const route = useRoute();
// 页面整体加载状态及当前业务关联的存证记录。
const loading = ref(false);
const evidenceRecords = ref<EvDepositBizLogVo[]>([]);
// 控制存证详情弹窗，并记录当前选中的存证日志主键。
const detailDialogVisible = ref(false);
const rechainLoadingId = ref<number>();
const selectedEvLogId = ref<number>();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { ev_cert_type: evCertTypeDict, ev_cert_status: evCertStatusDict } = toRefs<any>(proxy?.useDict('ev_cert_type', 'ev_cert_status'));
const businessId = computed(() => String(route.query.businessId ?? ''));
const evObjectType = computed(() => String(route.query.evObjectType ?? ''));
const isDataResource = computed(() => evObjectType.value === '1');
const isDataProduct = computed(() => evObjectType.value === '2');
const isConnector = computed(() => evObjectType.value === '3');
const isUser = computed(() => evObjectType.value === '4');

// 按关联业务主键加载业务操作日志存证记录，供时间线展示。
const loadEvidenceRecords = async () => {
  if (!businessId.value) return;
  loading.value = true;
  try {
    const res = await listEvDepositBizLog({ businessId: businessId.value, pageNum: 1, pageSize: 100 });
    evidenceRecords.value = res.rows ?? [];
  } catch (error) {
    console.error('存证记录加载失败：', error);
    evidenceRecords.value = [];
  } finally {
    loading.value = false;
  }
};

onMounted(loadEvidenceRecords);

// 打开详情弹窗；详情数据由弹窗组件按存证日志主键继续加载。
const openEvidenceDetail = (record: EvDepositBizLogVo) => {
  if (!record.evLogId) {
    ElMessage.error('存证日志主键不能为空');
    return;
  }
  selectedEvLogId.value = record.evLogId;
  detailDialogVisible.value = true;
};

// 重新发起失败记录的上链请求，成功后刷新时间线。
const restartChain = async (record: EvDepositBizLogVo) => {
  if (!record.evLogId) {
    ElMessage.error('存证日志主键不能为空');
    return;
  }
  rechainLoadingId.value = record.evLogId;
  try {
    const res = await rechainEvDepositBizLog(record.evLogId);
    if (res.data) {
      ElMessage.success('重新上链存证成功');
      await loadEvidenceRecords();
    } else {
      ElMessage.error('重新上链失败');
    }
  } catch (error) {
    console.error('重新上链存证失败：', error);
    ElMessage.error('重新上链失败');
  } finally {
    rechainLoadingId.value = undefined;
  }
};

// 优先返回历史页面，直接进入详情时回到生命周期列表。
const goBack = () => {
  if (window.history.length > 1) {
    router.back();
    return;
  }
  router.push('/evidence/lifecycle');
};
</script>

<style lang="scss" scoped>
.record-panel {
  padding: 24px 16px 32px;
  margin-bottom: 0;
  background: transparent;
  border-radius: 0;
}

.record-empty {
  padding: 24px 0 36px;
  color: #909399;
  font-size: 14px;
  text-align: center;
}

.timeline-panel {
  padding: 4px 0 0 8px;
}

.timeline-item {
  display: flex;
  min-height: 132px;

  &:last-child {
    min-height: auto;
  }
}

.timeline-axis {
  position: relative;
  width: 20px;
  flex-shrink: 0;
}

.timeline-dot {
  position: relative;
  z-index: 1;
  display: block;
  width: 12px;
  height: 12px;
  margin: 4px auto 0;
  background: #fff;
  border: 2px solid #606266;
  border-radius: 50%;
}

.timeline-line {
  position: absolute;
  top: 32px;
  left: 50%;
  width: 2px;
  height: calc(100% - 42px);
  background: #606266;
  transform: translateX(-50%);
}

.timeline-item.active {
  .timeline-dot {
    border-color: #177fff;
  }

  .timeline-line {
    background-color: #177fff;
  }
}

.timeline-content {
  flex: 1;
  min-width: 0;
  padding-bottom: 60px;
}

.timeline-item:last-child .timeline-content {
  padding-bottom: 0;
}

.record-card {
  width: 100%;
  min-height: 72px;
  padding: 12px 15px;
  background-color: #fff;
  border: 1px solid #dcdfe6;
  border-radius: 3px;
  box-sizing: border-box;
}

.record-card-title {
  margin-bottom: 16px;
  color: #333;
  font-size: 14px;
  line-height: 18px;
}

.record-card-content {
  display: grid;
  grid-template-columns: 132px 160px 120px minmax(0, 1fr) auto;
  gap: 18px;
  align-items: center;
  color: #909399;
  font-size: 12px;
  line-height: 18px;
}

.record-card-content > span {
  white-space: nowrap;
}

.certificate-link {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.record-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.record-status {
  width: fit-content;
  padding: 0 10px;
  color: #fff;
  line-height: 18px;
}

.record-status-0 {
  background: #888;
}

.record-status-1 {
  background: #e6a23c;
}

.record-status-2 {
  background: #67c23a;
}

.record-status-3 {
  background: #f56c6c;
}
</style>
