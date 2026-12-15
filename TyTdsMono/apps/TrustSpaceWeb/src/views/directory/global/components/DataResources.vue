<!--
  标题：      DataResources.vue
  功能：      全域数据资源详情页
  说明：      展示数据资源完整信息，含基础信息/资源持有方信息/信息项/登记记录
  当前版本：   1.1
  开发信息：   Created by 黄斌斌 2026-06-10
  修改记录：
    2026-06-09  基础页面绘制
    2026-08-10  接入全域资源详情接口 getDataResourceDetail
    2026-09-21  详情分区标题收进白卡片并加浅灰底
-->
<template>
  <div v-loading="loading" class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar @click="$router.back()" />

      <div class="detail-card">
        <!-- 基础信息 -->
        <div class="section-title">基础信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">资源名称：</span>
              <span class="info-value">{{ displayText(detail.resourceName) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据资源标识码：</span>
              <span class="info-value">{{ displayText(detail.resourceNo || detail.resourceCode) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源摘要：</span>
              <span class="info-value">{{ displayText(detail.resourceAbstract) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">行业分类：</span>
              <span class="info-value">{{ displayText(detail.industryName) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">是否涉及个人信息：</span>
              <span class="info-value">{{ personalInfoText }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源格式：</span>
              <span class="info-value">{{ displayText(detail.resourceFormat) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源来源：</span>
              <span class="info-value">{{ formatDictText(detail.dataSource || detail.source, data_resource_data_source) }}</span>
            </div>
          </div>
        </div>

        <!-- 资源持有方信息 -->
        <div class="section-title">资源持有方信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">资源持有方：</span>
              <span class="info-value">{{ displayText(detail.resourceOwner) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源持有方编码：</span>
              <span class="info-value">{{ displayText(detail.identityId) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">联系方式：</span>
              <span class="info-value">{{ displayText(detail.contactInformation) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">区域节点名称：</span>
              <span class="info-value">{{ displayText(detail.areaNodeName) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">业务节点名称：</span>
              <span class="info-value">{{ displayText(detail.bizNodeName) }}</span>
            </div>
          </div>
        </div>

        <!-- 信息项 -->
        <div class="section-title">信息项</div>
        <div class="detail-section">
          <div v-if="dataFormat" class="info-panel">
            <div class="info-item">
              <span class="info-label">数据格式：</span>
              <span class="info-value">{{ dataFormat }}</span>
            </div>
          </div>
          <el-table :data="pagedFields" size="small" border class="field-table">
            <el-table-column prop="fieldName" label="字段名称" min-width="200" :formatter="emptyFormatter" />
            <el-table-column prop="fieldType" label="字段类型" width="150" align="center" :formatter="emptyFormatter" />
          </el-table>
        </div>

        <!-- 登记记录 -->
        <div class="section-title">登记记录</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">初始登记时间：</span>
              <span class="info-value">{{ displayText(detail.registerTime) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">登记更新时间：</span>
              <span class="info-value">{{ displayText(detail.changeTime) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="DataResourceDetail">
import { BackBar } from '@trustspace/components';
import { computed, onMounted, reactive, ref, toRefs } from 'vue';
import { useRoute } from 'vue-router';
import { ArrowLeft } from '@element-plus/icons-vue';
import { getDataResourceDetail } from '@/api/directory/global';
import { displayText, formatDictText, emptyFormatter } from '@/utils/formatter';

const route = useRoute();
const loading = ref(false);
const detail = reactive<Record<string, any>>({});

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { data_resource_data_source } = toRefs<any>(proxy?.useDict('data_resource_data_source'));

interface FieldItem {
  fieldName: string;
  fieldType: string;
}

const allFields = ref<FieldItem[]>([]);
const page = reactive({ pageNum: 1, pageSize: 5 });
const pagedFields = computed(() => {
  const start = (page.pageNum - 1) * page.pageSize;
  return allFields.value.slice(start, start + page.pageSize);
});

const dataFormat = computed(() => detail.dataFormat || detail.resourceFormatType || '');

/** 是否涉及个人信息展示文案 */
const personalInfoText = computed(() => {
  const val = detail.personalInformation ?? detail.hasPersonalInfo;
  if (val === 0 || val === '0' || val === '否') return '否';
  if (val === 1 || val === '1' || val === '是') return '是';
  return displayText(val);
});

/** 解析信息项字段列表 */
const parseFieldList = (data: Record<string, any>): FieldItem[] => {
  const raw = data.itemListStr || data.itemList || data.fields;
  if (!raw) return [];
  try {
    const list = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(list)) return [];
    return list.map((item: Record<string, any>) => ({
      fieldName: item.fieldName || item.name || '',
      fieldType: item.fieldType || item.type || ''
    }));
  } catch {
    return [];
  }
};

/** 获取全域资源详情 */
const getDetail = async () => {
  const id = route.params.id as string;
  if (!id) return;
  loading.value = true;
  try {
    const res = await getDataResourceDetail(id);
    Object.assign(detail, res.data || {});
    allFields.value = parseFieldList(detail);
    page.pageNum = 1;
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.info-item2 {
  grid-column: 1 / -1;
  align-items: flex-start;
}

.field-table {
  width: 100%;
  margin-top: 12px;
}
</style>
