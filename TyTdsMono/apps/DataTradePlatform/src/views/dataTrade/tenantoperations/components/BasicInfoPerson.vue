<!--
  标题：      BasicInfoPerson.vue
  功能：      租户详情-个人基本信息
  说明：      展示个人主体、个人证件及个人业务身份认证信息
  当前版本：   1.1
  开发信息：   Created by anran 2026-08-04
  修改记录：
  修改人：        anran
  修改时间：      2026-08-04
  修改内容：      从基本信息总组件中拆分个人模板
  修改人：        沈鑫
  修改时间：      2026-10-13
  修改内容：      证件号码、手机号改用 @trustspace/components 的 Desensitize 组件脱敏
  修改人：        沈鑫
  修改时间：      2026-11-09
  修改内容：      证件有效期改用公共组件 TimeRangeText 统一展示（带时分秒 hover 显示完整时间）；删除本地 formatDateRange
-->
<template>
  <div class="basic-info-tab">
    <div class="info-panel info-panel--grid">
      <div class="info-item">
        <span class="info-label">姓名：</span><span class="info-value">{{ formatValue(detail.personApply?.realName) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">证件类型：</span><span class="info-value">{{ getCertTypeLabel(detail.personApply?.certType) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">证件号码：</span
        ><span class="info-value"><Desensitize :value="detail.personApply?.certNo" type="idCard" scene="detail" empty-text="无" /></span>
      </div>
      <div class="info-item">
        <span class="info-label">手机号：</span
        ><span class="info-value"><Desensitize :value="detail.personApply?.phonenumber" type="phone" scene="detail" empty-text="无" /></span>
      </div>
      <div class="info-item">
        <span class="info-label">电子邮箱：</span><span class="info-value">{{ formatValue(detail.personApply?.email) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">联系地址：</span><span class="info-value">{{ formatValue(detail.personApply?.contactAddress) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">主体身份标识：</span><span class="info-value">{{ formatValue(detail.identityId) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">可信身份凭证：</span>
        <el-link v-if="detail.personApply?.userId" type="primary" underline="never" @click="handleDownloadTrusted(detail.personApply.userId)"
          >证书下载</el-link
        >
        <span v-else class="info-value">无</span>
      </div>
    </div>

    <div class="section-title">身份证件信息</div>
    <div class="info-panel info-panel--grid">
      <div class="info-item">
        <span class="info-label">证件类型：</span><span class="info-value">{{ getCertTypeLabel(detail.personApply?.certType) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">证件照片：</span>
        <span v-if="certPhotoFiles.length" class="info-value link-text file-list">
          <el-link
            v-for="file in certPhotoFiles"
            :key="`cert-photo-${file.ossId}`"
            type="primary"
            underline="never"
            @click="handlePreview(file.fileUrl, file.fileName, file.ossId)"
          >
            {{ formatValue(file.fileName) }}
          </el-link>
        </span>
        <span v-else class="info-value">无</span>
      </div>
      <div class="info-item">
        <span class="info-label">证件有效期：</span>
        <!-- 证件有效期范围走公共组件 TimeRangeText：带时分秒时 hover 显示完整时间 -->
        <span class="info-value">
          <TimeRangeText :start="detail.personApply?.certValidStart ?? ''" :end="detail.personApply?.certValidEnd ?? ''" placeholder="无" />
        </span>
      </div>
      <div class="info-item">
        <span class="info-label">证件上传时间：</span><span class="info-value">{{ formatValue(detail.personApply?.submitTime) }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">认证方式：</span
        ><span class="info-value">{{ formatValue(authMethodLabelMap[detail.personApply?.authMethod || ''] || detail.personApply?.authMethod) }}</span>
      </div>
    </div>

    <div class="section-title">业务身份认证</div>
    <div class="info-panel info-panel--grid">
      <div class="info-item"><span class="info-label">业务身份：</span><span class="info-value">使用方</span></div>
      <div class="info-item">
        <span class="info-label">认证材料：</span>
        <span v-if="authMaterialFiles.length" class="info-value link-text file-list">
          <el-link
            v-for="file in authMaterialFiles"
            :key="`auth-material-${file.ossId}`"
            type="primary"
            underline="never"
            @click="handlePreview(file.fileUrl, file.fileName, file.ossId)"
          >
            {{ formatValue(file.fileName) }}
          </el-link>
        </span>
        <span v-else class="info-value">无</span>
      </div>
    </div>

    <FileViewer v-model="previewVisible" :file-url="previewFileUrl" :file-name="previewFileName" :oss-id="previewOssId" :show-download="true" />
  </div>
</template>

<script lang="ts" setup name="BasicInfoPerson">
import { computed, getCurrentInstance, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { downloadTenantTrusted, type TenantOperationDetailVo, type TenantOperationFileItem } from '@/api/dataTrade/tenantOperations';
import FileViewer from '@/components/FileViewer/index.vue';
import { selectDictLabel, blobValidate } from '@/utils/ruoyi';
import { ElMessage } from 'element-plus';
import { saveAs } from 'file-saver';
import { Desensitize, TimeRangeText } from '@trustspace/components';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { trade_certtype } = toRefs<any>(proxy?.useDict('trade_certtype'));

/** 基本信息统一处理接口空值。 */
const formatValue = (value: unknown) => {
  return value === undefined || value === null || value === '' ? '无' : value;
};

/** 证件有效期在起止日期均未返回时显示“无”。 */
// 证件有效期改由 TimeRangeText 直接渲染（certValidStart / certValidEnd），不再本地拼接

/** 个人证件类型按 trade_certtype 字典转义 */
const getCertTypeLabel = (certType?: string) => {
  if (!certType) return '无';
  if (!trade_certtype?.value || !Array.isArray(trade_certtype.value)) return certType;
  return selectDictLabel(trade_certtype.value, certType) || certType;
};

const authMethodLabelMap: Record<string, string> = {
  '0': '中华人民共和国公安部、中华人民共和国人力资源和社会保障部等国家权威部门的实名和匿名服务',
  '1': '国家政务服务平台实名服务',
  '2': '微信、支付宝、通信运营商等第三方服务入口',
  '3': '身份证或社保卡实名核验'
};

const props = defineProps<{
  detail: TenantOperationDetailVo;
}>();

const certPhotoFiles = computed<TenantOperationFileItem[]>(() => [
  ...(props.detail.personApply?.certFrontUrlList || []),
  ...(props.detail.personApply?.certBackUrlList || [])
]);

const authMaterialFiles = computed<TenantOperationFileItem[]>(() => [
  ...(props.detail.personApply?.tradeCommitmentUrlList || []),
  ...(props.detail.personApply?.securityCommitmentUrlList || [])
]);

const previewVisible = ref(false);
const previewFileUrl = ref('');
const previewFileName = ref('');
const previewOssId = ref<string | number>('');

/** 打开文件预览弹窗，并透传下载所需 OSS ID */
const handlePreview = (fileUrl?: string, fileName?: string, ossId?: string | number) => {
  previewFileUrl.value = fileUrl || '';
  previewFileName.value = fileName || '文件预览';
  previewOssId.value = ossId ?? '';
  previewVisible.value = true;
};

/** 下载个人可信身份凭证，参数只使用后端 userId */
const handleDownloadTrusted = async (userId?: number) => {
  if (!userId) {
    ElMessage.warning('缺少用户信息，无法下载证书');
    return;
  }

  try {
    const res = await downloadTenantTrusted(userId);
    if (!blobValidate(res)) {
      const rsp = JSON.parse(await res.text());
      ElMessage.error(rsp?.msg || '下载失败');
      return;
    }
    saveAs(new Blob([res], { type: 'application/octet-stream' }), '可信身份凭证.zip');
  } catch {
    ElMessage.error('下载可信身份凭证失败');
  }
};
</script>

<style lang="scss" scoped>
/* 公共样式给 .info-value 写了 flex:1，内容会被撑到格子另一侧；这里压回去，标签和内容紧挨 */
.basic-info-tab {
  :deep(.info-panel .info-item) {
    align-items: flex-start !important;
    justify-content: flex-start;
  }

  :deep(.info-panel .info-item .info-value) {
    flex: 0 1 auto !important;
    width: auto;
    max-width: 100%;
    justify-content: flex-start;
  }
}

.link-text {
  color: #177fff;
}

.file-list {
  display: flex !important;
  flex: 1 1 auto !important;
  flex-direction: column !important;
  align-items: flex-start !important;
  min-width: 0;
  max-width: 100% !important;
  gap: 8px;

  :deep(.el-link),
  :deep(.el-link__inner) {
    display: inline-flex;
    align-items: flex-start;
    justify-content: flex-start;
    max-width: 100%;
    height: auto;
    margin: 0;
    padding: 0;
    line-height: 24px;
    white-space: normal;
    word-break: break-all;
  }
}
</style>
