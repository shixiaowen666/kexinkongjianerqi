<!--
  标题：      subtableDetail.vue
  功能：      数据资源公示异议详情（查看）
  说明：      展示单条异议详情：被异议数据资源/申请人信息/异议说明/审定结果
  当前版本：   1.2
  开发信息：   Created by 黄斌斌 2026-06-10
  修改记录：
  修改人：        郭旭东
  修改时间：      2026-07-20
  修改内容：      联调 GET /resource-publicity/objection/{objectionId} 与公示详情，字段对齐后端
    -  2026-09-15：空值展示由“-”改为“无”
  修改人：        沈鑫
  修改时间：      2026-11-24
  修改内容：      处理状态改用字典 data_resource_publicity_objection_status 渲染（dict-tag），移除本地圆点配色
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="$router.back()" />

      <div class="detail-card">
        <!-- 被异议的数据资源 -->
        <div class="card-title">被异议的数据资源</div>
        <div class="info-card">
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">资源名称：</span>
              <span class="info-value">{{ publicity.resourceName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源标识码：</span>
              <span class="info-value">{{ publicity.resourceNo || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源持有人：</span>
              <span class="info-value">{{ publicity.resourceOwner || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">状态：</span>
              <span class="info-value">
                <dict-tag :options="data_resource_publicity_status" :value="publicity.status" />
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">发布时间：</span>
              <span class="info-value">{{ publicity.publishAt || '无' }}</span>
            </div>
          </div>
        </div>

        <!-- 异议申请人信息 -->
        <div class="card-title">异议申请人信息</div>
        <div class="info-card">
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">申请人：</span>
              <span class="info-value">{{ objection.objectorName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">联系电话：</span>
              <span class="info-value">{{ objection.contactPhone || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间：</span>
              <span class="info-value">{{ objection.submitTime || '无' }}</span>
            </div>
          </div>
        </div>

        <!-- 异议说明 -->
        <div class="card-title">异议说明与证据材料</div>
        <div class="info-card">
          <div class="info-grid">
            <div class="info-item2">
              <span class="info-label">异议内容：</span>
              <span class="info-value">{{ objection.objectionContent || '无' }}</span>
            </div>
            <div class="info-item2">
              <span class="info-label">处理状态：</span>
              <span class="info-value">
                <dict-tag :options="data_resource_publicity_objection_status" :value="objection.handleStatus" />
              </span>
            </div>
          </div>
        </div>

        <!-- 审定结果（已审定有效/无效时展示） -->
        <template v-if="String(objection.handleStatus) === '1' || String(objection.handleStatus) === '2'">
          <div class="card-title" :class="String(objection.handleStatus) === '1' ? 'valid' : 'invalid'">
            审定结果：{{ formatObjectionStatusText(data_resource_publicity_objection_status, objection.handleStatus) }}
          </div>
          <div class="info-card">
            <div class="info-grid">
              <div class="info-item2">
                <span class="info-label">处理说明：</span>
                <span class="info-value">{{ objection.handleOpinion || '无' }}</span>
              </div>
              <div class="info-item2">
                <span class="info-label">处理时间：</span>
                <span class="info-value">{{ objection.handleTime || '无' }}</span>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="DisputeSubtableDetail">
import { reactive, ref, onMounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRoute } from 'vue-router';
import { BackBar } from '@trustspace/components';
import { getResourcePublicity, getResourcePublicityObjection } from '@/api/dataResource/dispute';
import type { ResourcePublicityObjectionVO, ResourcePublicityVO } from '@/api/dataResource/dispute/types';
import { formatObjectionStatusText } from '@/api/dataResource/dispute/types';

const route = useRoute();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_publicity_status, data_resource_publicity_objection_status } = toRefs<any>(
  proxy?.useDict('data_resource_publicity_status', 'data_resource_publicity_objection_status')
);

const loading = ref(false);
const objection = reactive<ResourcePublicityObjectionVO>({});
const publicity = reactive<ResourcePublicityVO>({});

// ========== 详情加载 ==========
/** 加载异议详情（含关联公示信息） */
const loadDetail = async () => {
  const objectionId = route.params.id as string;
  if (!objectionId) return;

  loading.value = true;
  try {
    const res = await getResourcePublicityObjection(objectionId);
    Object.keys(objection).forEach((key) => delete (objection as Record<string, any>)[key]);
    Object.assign(objection, res.data || {});

    if (objection.publicityId != null && objection.publicityId !== '') {
      const pubRes = await getResourcePublicity(String(objection.publicityId));
      Object.keys(publicity).forEach((key) => delete (publicity as Record<string, any>)[key]);
      Object.assign(publicity, pubRes.data || {});
    }
  } catch (err) {
    console.error('异议详情加载失败：', err);
  } finally {
    loading.value = false;
  }
};

// ========== 生命周期 ==========
onMounted(() => {
  loadDetail();
});
</script>

<style lang="scss" scoped>
.card-title.valid {
  color: #67c23a !important;

  &::before {
    background: #67c23a;
  }
}

.card-title.invalid {
  color: #f56c6c !important;

  &::before {
    background: #f56c6c;
  }
}

.info-item2 {
  grid-column: 1 / -1;
  display: flex;
  align-items: flex-start;
  min-width: 0;
}

.status-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-right: 8px;
  vertical-align: middle;
  border-radius: 50%;
}
.status-dot-0 {
  background: #409eff;
}
.status-dot-1 {
  background: #67c23a;
}
.status-dot-2 {
  background: #f56c6c;
}
.status-dot-3 {
  background: #909399;
}
.status-text-0 {
  color: #409eff;
}
.status-text-1 {
  color: #67c23a;
}
.status-text-2 {
  color: #f56c6c;
}
.status-text-3 {
  color: #909399;
}
</style>
