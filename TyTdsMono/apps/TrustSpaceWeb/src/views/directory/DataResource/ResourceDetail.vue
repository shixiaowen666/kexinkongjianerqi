<!--
  标题：      ResourceDetail.vue
  功能：      数据资源目录详情页面
  说明：      复用连接器详情页布局样式，展示数据资源基础信息、持有方信息、信息项和登记记录
  当前版本：   1.1
  修改记录：
    2026-08-03：添加登记记录、上架记录
    2026-09-21：详情分区标题收进白卡片并加浅灰底
  修改人：       沈鑫
    -  2026-11-23：新增 fromLogEvidence 入参，日志存证入口隐藏登记记录卡片
-->
<template>
  <div :class="embedded ? '' : 'detail-page-layout'">
    <div :class="{ 'detail-page-body': !embedded }">
      <BackBar v-if="!embedded" @click="$router.back()" />

      <div :class="{ 'detail-card': !embedded }">
        <div class="section-title">基础信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">资源名称：</span>
              <span class="info-value">{{ displayText(detail.resourceName) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据资源标识码：</span>
              <span class="info-value">{{ displayText(detail.resourceNo) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">行业分类：</span>
              <span class="info-value">{{ displayText(detail.industry) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">是否涉及个人信息：</span>
              <span class="info-value">{{ formatYesNo(detail.personalInformation) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源格式：</span>
              <span class="info-value">{{ displayText(detail.resourceFormat) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">数据来源：</span>
              <span class="info-value">{{ displayText(getDictLabel(detail.dataSource, data_resource_data_source)) }}</span>
            </div>
            <div class="info-item full-row">
              <span class="info-label">资源摘要：</span>
              <span class="info-value">{{ displayText(detail.resourceAbstract) }}</span>
            </div>
          </div>
        </div>

        <div class="section-title">资源持有方信息</div>
        <div class="detail-section">
          <div class="info-panel">
            <div class="info-item">
              <span class="info-label">资源持有方：</span>
              <span class="info-value">{{ displayText(detail.resourceOwner) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">资源持有方标识码：</span>
              <span class="info-value">{{ displayText(detail.identityId) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">联系人：</span>
              <span class="info-value">{{ displayText(detail.contacter) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">联系方式：</span>
              <span class="info-value">{{ displayText(detail.contactInformation) }}</span>
            </div>
          </div>
        </div>

        <div class="section-title">信息项</div>
        <div class="detail-section">
          <el-table :data="fieldList" class="field-table" size="small">
            <el-table-column prop="name" label="字段名称" min-width="220" :formatter="emptyFormatter" />
            <el-table-column prop="type" label="字段类型" min-width="220" :formatter="emptyFormatter" />
          </el-table>
        </div>

        <template v-if="!fromLogEvidence">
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
        </template>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="ResourceDetail">
import { BackBar } from '@trustspace/components';
import { computed, reactive } from 'vue';
import { getDataResourceDetail } from '@/api/directory/DataResource';
import { getDictLabel } from '@/utils/dict';
import { displayText, emptyFormatter, formatYesNo } from '@/utils/formatter';

const props = withDefaults(
  defineProps<{
    /** 外部嵌入时使用关联业务主键查询详情。 */
    resourceId?: string;
    /** 嵌入生命周期详情时隐藏自身返回栏。 */
    embedded?: boolean;
    /** 日志存证详情页嵌入时：隐藏登记记录卡片。 */
    fromLogEvidence?: boolean;
  }>(),
  { resourceId: '', embedded: false, fromLogEvidence: false }
);

const route = useRoute();
const detail = reactive<Record<string, any>>({});
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
// 数据来源
const { data_resource_data_source } = toRefs<any>(proxy?.useDict('data_resource_data_source'));

/** 解析信息项 JSON 字符串：[{"name":"时段","type":"string"}, ...] */
const fieldList = computed(() => {
  if (!detail.itemListStr) return [];
  try {
    const list = JSON.parse(detail.itemListStr);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
});

// 获取详情
const getDetail = async () => {
  const resourceId = props.resourceId || (route.params.id as string);
  if (!resourceId) return;
  const res = await getDataResourceDetail(resourceId);
  Object.assign(detail, res.data);
};

// 初始化
onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.info-item.full-row {
  grid-column: 1 / -1;
  align-items: flex-start;
}

.field-table {
  width: 100%;
}
</style>
