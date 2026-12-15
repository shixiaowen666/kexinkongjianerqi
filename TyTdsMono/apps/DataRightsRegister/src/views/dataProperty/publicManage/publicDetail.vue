<!--
  标题：      publicDetail.vue
  功能：      公示管理详情
  说明：      展示数据产权信息、公示记录、异议记录
  当前版本：   1.1
  开发信息：   Created by 杨一良 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-06-12：参考数据产权审批详情页完成公示详情页面
    -  2026-07-21：公示管理接口联调（公示列表等）
    -  2026-07-23：公示详情 / 异议记录分页接口联调
    -  2026-09-14：「公示预计结束时间」标签禁止换行
    -  2026-09-20：详情标题收进白容器，标题条 #FAFAFA（对齐交易平台订单详情）
    -  2026-10-10：详情申请人名称改为登记单位 - yaolei
    -  2026-10-10：异议人改用 nickName，异议说明使用 objectionText
  修改人：        沈鑫
    -  2026-11-24：主状态与异议状态改用字典 dict-tag 渲染（property_status / objection_status），移除本地圆点色阶样式与状态文案函数-->
<template>
  <div v-loading="loading" class="detail-page-body">
    <!-- 返回头部：公共 BackBar（统一样式，文案保留原标题，点击逻辑沿用 goBack） -->
    <BackBar @click="goBack" />

    <div class="detail-card">
      <div class="section-title">数据产权信息</div>
      <div class="detail-section">
        <div class="info-panel">
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">数据名称：</span>
              <span class="info-value">{{ detail.dataName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">申请编号：</span>
              <span class="info-value">{{ detail.propertyNo || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">登记类型：</span>
              <span class="info-value">{{ detail.registrationTypeText || registrationTypeLabel(detail.registrationType) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">登记单位：</span>
              <span class="info-value">{{ detail.applicantName || '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">状态：</span>
              <dict-tag
                v-if="detail.propertyStatus != null && detail.propertyStatus !== ''"
                :options="property_status"
                :value="detail.propertyStatus"
              />
              <span v-else class="info-value">无</span>
            </div>
            <div class="info-item">
              <span class="info-label">异议数：</span>
              <span class="info-value">{{ detail.objectionNums ?? '无' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">待处理：</span>
              <span class="info-value">{{ detail.pendingNums ?? '无' }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="section-title">公示记录</div>
      <div class="detail-section">
        <div class="info-panel">
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">公示开始时间：</span>
              <span class="info-value">{{ detail.startTime || '无' }}</span>
            </div>
            <div class="info-item wide-item">
              <span class="info-label">公示预计结束时间：</span>
              <span class="info-value">{{ detail.endTime || '无' }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="section-title">异议记录</div>
      <div class="detail-section">
        <div class="info-panel table-panel">
          <div class="table-scroll-wrapper">
            <el-table v-loading="objectionLoading" :data="objectionTableList" border class="objection-table" row-key="objectionId">
              <el-table-column label="序号" width="55" align="center">
                <template #default="{ $index }">
                  {{ (objectionQuery.pageNum - 1) * objectionQuery.pageSize + $index + 1 }}
                </template>
              </el-table-column>
              <el-table-column label="异议人" min-width="160" show-overflow-tooltip>
                <template #default="{ row }">{{ row.nickName || row.objectionName || '无' }}</template>
              </el-table-column>
              <el-table-column label="手机号" width="130" show-overflow-tooltip>
                <template #default="{ row }">{{ row.objectionPhone || '无' }}</template>
              </el-table-column>
              <el-table-column label="提交时间" width="170" show-overflow-tooltip>
                <template #default="{ row }">{{ row.createTime || '无' }}</template>
              </el-table-column>
              <el-table-column prop="objectionText" label="异议说明" min-width="240" show-overflow-tooltip>
                <template #default="{ row }">
                  <div class="objection-desc-cell">{{ formatObjectionDesc(row) }}</div>
                </template>
              </el-table-column>
              <el-table-column prop="objectionStatus" label="状态" width="130" align="center" show-overflow-tooltip>
                <template #default="{ row }">
                  <dict-tag
                    v-if="row.objectionStatus != null && row.objectionStatus !== ''"
                    :options="objection_status"
                    :value="row.objectionStatus"
                  />
                  <span v-else>无</span>
                </template>
              </el-table-column>
              <el-table-column prop="handleText" label="处理说明" min-width="200" show-overflow-tooltip>
                <template #default="{ row }">
                  <div class="process-desc-cell">{{ row.handleText || '无' }}</div>
                </template>
              </el-table-column>
            </el-table>
          </div>

          <pagination
            v-show="objectionTotal > 0"
            v-model:page="objectionQuery.pageNum"
            v-model:limit="objectionQuery.pageSize"
            :total="objectionTotal"
            @pagination="loadObjectionData"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="DataPropertyPublicDetail">
import { getCurrentInstance, onMounted, reactive, ref, toRefs } from 'vue';
import { BackBar } from '@trustspace/components';
import {
  formatObjectionDesc,
  getPublicityDetail,
  listPublicityObjection,
  type PublicityDetailResult,
  type PublicityDetailVo,
  type PublicityObjectionListResult,
  type PublicityObjectionPageVo
} from '@/api/dataProperty/publicManage';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as any;
/** 字典：产权状态 / 登记类型 / 异议状态 */
const { property_status, registration_type, objection_status } = toRefs<any>(
  proxy?.useDict('property_status', 'registration_type', 'objection_status')
);

const loading = ref(false);
const detail = reactive<PublicityDetailVo>({});
const objectionQuery = reactive({
  pageNum: 1,
  pageSize: 10
});
const objectionTableList = ref<PublicityObjectionPageVo[]>([]);
const objectionTotal = ref(0);
const objectionLoading = ref(false);

/** 字典回显 */
const dictLabel = (dict: DictDataOption[], value?: string | number) => {
  if (value === undefined || value === null || value === '') return '无';
  const hit = (dict || []).find((item) => String(item.value) === String(value));
  return hit?.label ?? String(value);
};
const registrationTypeLabel = (value?: string | number) => dictLabel(registration_type.value, value);

/** 从路由参数读取产权 ID */
const getPropertyId = () => (route.params.id as string) || '';

/** 加载公示详情 */
const getDetail = async () => {
  const propertyId = getPropertyId();
  if (!propertyId) return;

  loading.value = true;
  try {
    const res = (await getPublicityDetail({ propertyId })) as unknown as PublicityDetailResult;
    if (res.data) {
      Object.assign(detail, res.data);
    }
  } catch (err) {
    console.error('公示详情请求失败：', err);
  } finally {
    loading.value = false;
  }
};

/** 加载异议记录分页 */
const loadObjectionData = async () => {
  const propertyId = getPropertyId();
  if (!propertyId) return;

  objectionLoading.value = true;
  try {
    const res = (await listPublicityObjection({
      propertyId,
      pageNum: objectionQuery.pageNum,
      pageSize: objectionQuery.pageSize
    })) as unknown as PublicityObjectionListResult;
    objectionTableList.value = res.rows ?? [];
    objectionTotal.value = res.total ?? 0;
  } catch (err) {
    console.error('异议记录请求失败：', err);
    objectionTableList.value = [];
    objectionTotal.value = 0;
  } finally {
    objectionLoading.value = false;
  }
};

/** 返回上一页 */
const goBack = () => {
  router.back();
};

onMounted(() => {
  getDetail();
  loadObjectionData();
});
</script>

<style lang="scss" scoped>
// 数据产权信息 / 公示记录已由 el-descriptions 改为 info-row 网格，复用全局 .detail-page-body 公共样式
.objection-desc-cell,
.process-desc-cell {
  line-height: 22px;
  white-space: normal;
  word-break: break-all;
}
</style>
