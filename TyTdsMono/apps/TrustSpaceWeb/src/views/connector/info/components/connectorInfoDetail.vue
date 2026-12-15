<!--
  标题：         连接器详细信息
  功能：         展示连接器、接入主体和供应商详情信息
  说明：         通过路由参数 id 查询详情，接口异常时使用模拟数据兜底
  当前版本：     1.0
  创建信息：     Created by 曹奇虎 on 2026-06-09
  修改记录：
  修改人：        曹奇虎
    - 2026-06-09：新增连接器详情页面布局与路由参数接入
    - 2026-09-21：详情分区标题收进白卡片并加浅灰底
-->
<template>
  <div class="detail-page-layout">
    <div class="detail-page-body">
      <BackBar title="详情" @click="goBack" />
      <div class="detail-card">
      <div class="section-title">基础信息</div>
      <div class="detail-section">
        <div class="info-panel">
          <div class="info-row">
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`连接器名称：${detail.connectorName || '无'}`"
              :visible="activeInfoTooltip === 'connectorName'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('connectorName', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">连接器名称：</span>
                <span class="info-value">{{ detail.connectorName || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`连接器类型：${getConnectorTypeText(detail.connectorType) || '无'}`"
              :visible="activeInfoTooltip === 'connectorType'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('connectorType', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">连接器类型：</span>
                <span class="info-value">{{ getConnectorTypeText(detail.connectorType) || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`唯一标识编码：${detail.identityId || '无'}`"
              :visible="activeInfoTooltip === 'identityId'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('identityId', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">唯一标识编码：</span>
                <span class="info-value">{{ detail.identityId || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`网络接入类型：${getConnectorJoinTypeText(detail.connectorJoinType) || '无'}`"
              :visible="activeInfoTooltip === 'connectorJoinType'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('connectorJoinType', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">网络接入类型：</span>
                <span class="info-value">{{ getConnectorJoinTypeText(detail.connectorJoinType) || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`运行状态：${getRunningStatusText(detail.runningStatus) || '无'}`"
              :visible="activeInfoTooltip === 'runningStatus'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('runningStatus', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">运行状态：</span>
                <span class="info-value">{{ getRunningStatusText(detail.runningStatus) || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip effect="dark" placement="top" :content="`接入时间：${detail.joinTime || '无'}`" :visible="activeInfoTooltip === 'joinTime'">
              <div class="info-item" @mouseenter="handleInfoMouseEnter('joinTime', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">接入时间：</span>
                <span class="info-value">{{ detail.joinTime || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`连接器地址：${detail.accessAddr || '无'}`"
              :visible="activeInfoTooltip === 'accessAddr'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('accessAddr', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">连接器地址：</span>
                <span class="info-value">{{ detail.accessAddr || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`产品版本号：${detail.connectorVersion || '无'}`"
              :visible="activeInfoTooltip === 'connectorVersion'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('connectorVersion', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">产品版本号：</span>
                <span class="info-value">{{ detail.connectorVersion || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`产品SN号：${detail.connectorSN || '无'}`"
              :visible="activeInfoTooltip === 'connectorSN'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('connectorSN', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">产品SN号：</span>
                <span class="info-value">{{ detail.connectorSN || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`物理设备唯一标识：${detail.connectorMac || '无'}`"
              :visible="activeInfoTooltip === 'connectorMac'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('connectorMac', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">物理设备唯一标识：</span>
                <span class="info-value">{{ detail.connectorMac || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`连接器标识码：${detail.identityId || '无'}`"
              :visible="activeInfoTooltip === 'identityCode'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('identityCode', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">连接器标识码：</span>
                <span class="info-value">{{ detail.identityId || '无' }}</span>
              </div>
            </el-tooltip>
            <div class="info-item">
              <span class="info-label">连接器身份凭证：</span>
              <span class="info-value">
                <el-button link type="primary" @click="downloadIdentityCertificate" :loading="downloading">点击下载</el-button>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="section-title">接入主体信息</div>
      <div class="detail-section">
        <div class="info-panel">
          <div class="info-row">
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`供应商名称：${detail.ownerIdentityName || '无'}`"
              :visible="activeInfoTooltip === 'ownerIdentityName'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('ownerIdentityName', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">供应商名称：</span>
                <span class="info-value">{{ detail.ownerIdentityName || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`统一社会信用代码：${detail.supplierCode || '无'}`"
              :visible="activeInfoTooltip === 'ownerSupplierCode'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('ownerSupplierCode', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">统一社会信用代码：</span>
                <span class="info-value">{{ detail.supplierCode || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`所属行业：${detail.industryTypeLabel || '无'}`"
              :visible="activeInfoTooltip === 'industryTypeLabel'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('industryTypeLabel', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">所属行业：</span>
                <span class="info-value">{{ detail.industryTypeLabel || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`联系人：${detail.contactPerson || '无'}`"
              :visible="activeInfoTooltip === 'contactPerson'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('contactPerson', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">联系人：</span>
                <span class="info-value">{{ detail.contactPerson || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`联系电话：${detail.contactPhone || '无'}`"
              :visible="activeInfoTooltip === 'contactPhone'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('contactPhone', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">联系电话：</span>
                <span class="info-value">{{ detail.contactPhone || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`电子邮箱：${detail.contactEmail || '无'}`"
              :visible="activeInfoTooltip === 'contactEmail'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('contactEmail', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">电子邮箱：</span>
                <span class="info-value">{{ detail.contactEmail || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`联系地址：${detail.contactAddress || '无'}`"
              :visible="activeInfoTooltip === 'contactAddress'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('contactAddress', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">联系地址：</span>
                <span class="info-value">{{ detail.contactAddress || '无' }}</span>
              </div>
            </el-tooltip>
          </div>
        </div>
      </div>

      <div class="section-title">供应商信息</div>
      <div class="detail-section">
        <div class="info-panel">
          <div class="info-row">
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`供应商名称：${detail.supplierName || '无'}`"
              :visible="activeInfoTooltip === 'supplierName'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('supplierName', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">供应商名称：</span>
                <span class="info-value">{{ detail.supplierName || '无' }}</span>
              </div>
            </el-tooltip>
            <el-tooltip
              effect="dark"
              placement="top"
              :content="`供应商代码：${detail.supplierCode || '无'}`"
              :visible="activeInfoTooltip === 'supplierCode'"
            >
              <div class="info-item" @mouseenter="handleInfoMouseEnter('supplierCode', $event)" @mouseleave="hideInfoTooltip">
                <span class="info-label">供应商代码：</span>
                <span class="info-value">{{ detail.supplierCode || '无' }}</span>
              </div>
            </el-tooltip>
          </div>
        </div>
      </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup name="ConnectorInfoDetail">
import { BackBar } from '@trustspace/components';
import { reactive, onMounted, getCurrentInstance, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import FileSaver from 'file-saver';
import { getConnectorNewInfo, downloadNewCertificate } from '@/api/connector/info';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { network_access_type, connector_type, connector_running_status } = toRefs<any>(
  proxy?.useDict('network_access_type', 'connector_type', 'connector_running_status')
);
const downloading = ref(false);
const detail = reactive<Record<string, any>>({});
// 当前激活的详情项 tooltip（仅文本溢出时显示）
const activeInfoTooltip = ref('');

const getDictLabel = (dictList: any[] = [], value?: number | string) => {
  return dictList.find((item) => item.value === String(value))?.label || value || '';
};

const getConnectorTypeText = (value?: number | string) => getDictLabel(connector_type.value, value);
const getConnectorJoinTypeText = (value?: number | string) => getDictLabel(network_access_type.value, value);
const getRunningStatusText = (value?: number) => getDictLabel(connector_running_status.value, value);

// 获取详情信息
const getDetail = async () => {
  const id = route.params.id as string;
  if (!id) return;

  const res = await getConnectorNewInfo(id);
  Object.assign(detail, res.data || {});
};

// 返回列表
const goBack = () => {
  router.back();
};

// 鼠标移入时检测文本是否溢出，溢出才激活对应 tooltip
const handleInfoMouseEnter = (key: string, event: MouseEvent) => {
  const target = event.currentTarget as HTMLElement;
  activeInfoTooltip.value = target.scrollWidth > target.clientWidth ? key : '';
};

const hideInfoTooltip = () => {
  activeInfoTooltip.value = '';
};

// 下载连接器身份凭证
const downloadIdentityCertificate = async () => {
  const connectorId = detail.connectorId || route.params.id;
  if (!connectorId) {
    ElMessage.warning('连接器信息不存在');
    return;
  }
  downloading.value = true;
  try {
    const res = await downloadNewCertificate(connectorId as string | number);
    // 下载走裸 axios + responseType:blob，绕过了统一拦截器的业务码校验；
    // 后端出错时会返回 JSON 错误体（HTTP 200 + code!==200），需先识别再提示，避免把错误内容存成文件
    const contentType = res.headers['content-type'] || '';
    if (contentType.includes('application/json')) {
      const text = await (res.data as Blob).text();
      const err = JSON.parse(text || '{}');
      ElMessage.error(err.msg || '证书下载失败');
      return;
    }
    const fileName = decodeURIComponent(res.headers['download-filename'] || '');
    FileSaver.saveAs(new Blob([res.data]), fileName);
  } finally {
    downloading.value = false;
  }
};

onMounted(() => {
  getDetail();
});
</script>

<style lang="scss" scoped>
.info-panel .info-item .info-value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
