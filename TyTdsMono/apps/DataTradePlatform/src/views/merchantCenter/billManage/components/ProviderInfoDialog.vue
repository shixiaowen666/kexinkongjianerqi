<!--
  标题：         ProviderInfoDialog.vue
  功能：         账单管理 - 使用方信息弹框
  当前版本：     1.5
  开发信息：     Created by  姚磊 on 2026-07-28,29  接口联调
  修改记录：
  修改人：        yaolei
  修改时间：      2026-10-23
  修改内容：      使用方按 subjectCategory 区分，个人展示姓名证件联系方式，企业保持原字段
  修改人：        沈鑫
  修改时间：      2026-11-09
  修改内容：      注册资本展示追加单位「万元」
-->
<template>
  <el-dialog v-model="visible" title="使用方信息" width="720px" class="provider-info-dialog" destroy-on-close @closed="handleClosed">
    <div v-loading="loading" class="provider-info-panel">
      <template v-if="!loading && isPerson">
        <div class="info-row">
          <span class="info-label">姓名：</span>
          <span class="info-value">{{ formatDetailCell(info.realName) }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">证件类型：</span>
          <span class="info-value">{{ formatDetailCell(info.certType) }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">证件号码：</span>
          <span class="info-value">{{ formatDetailCell(info.certNo) }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">手机号：</span>
          <span class="info-value">{{ formatDetailCell(info.phonenumber) }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">电子邮箱：</span>
          <span class="info-value">{{ formatDetailCell(info.email) }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">联系地址：</span>
          <span class="info-value">{{ formatDetailCell(info.contactAddress) }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">主体身份标识：</span>
          <span class="info-value">{{ formatDetailCell(info.identityId) }}</span>
        </div>
      </template>
      <template v-else-if="!loading">
      <div class="info-row">
        <span class="info-label">企业名称：</span>
        <span class="info-value">{{ formatDetailCell(info.orgName) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">证件类型：</span>
        <span class="info-value">{{ formatDetailCell(info.certType) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">统一社会信用代码：</span>
        <span class="info-value">{{ formatDetailCell(info.creditCode) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">住所：</span>
        <span class="info-value">{{ formatDetailCell(info.registeredAddress) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">注册资本：</span>
        <span class="info-value">{{ formatDetailCell(registeredCapitalText) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">成立日期：</span>
        <span class="info-value">{{ formatDetailCell(info.establishDate) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">行业类型：</span>
        <span class="info-value">{{ formatDetailCell(industryText) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">营业期限：</span>
        <span class="info-value">{{ formatDetailCell(businessTermText) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">法人或其他组织类型：</span>
        <span class="info-value">{{ formatDetailCell(info.orgType) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">经营范围：</span>
        <span class="info-value">{{ formatDetailCell(info.businessScope) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">法定代表人：</span>
        <span class="info-value">{{ formatDetailCell(info.legalRepName) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">法定代表人手机号：</span>
        <span class="info-value">{{ formatDetailCell(info.legalRepPhone) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">法定代表人邮箱：</span>
        <span class="info-value">{{ formatDetailCell(info.legalRepEmail) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">法定代表人证件号：</span>
        <span class="info-value">{{ formatDetailCell(info.legalRepCertNo) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">主体身份标识：</span>
        <span class="info-value">{{ formatDetailCell(info.identityId) }}</span>
      </div>
      <div class="info-row">
        <span class="info-label">推荐人：</span>
        <span class="info-value">{{ formatDetailCell(info.referrerName) }}</span>
      </div>
      </template>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="visible = false">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus';
import { getBillBuyerInfo } from '@/api/dataManagement/billManage';
import type { BillBuyerInfoQuery, BillBuyerInfoVo } from '@/api/dataManagement/billManage/types';
import { getDictLabelByValue } from '@/utils/dict';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { trade_industry_cat } = toRefs<any>(proxy?.useDict('trade_industry_cat'));

const visible = ref(false);
const loading = ref(false);
const info = ref<BillBuyerInfoVo>({});

/** subjectCategory：0 个人，1 企业 */
const isPerson = computed(() => String(info.value.subjectCategory ?? '') === '0');

/** industryType -> trade_industry_cat */
const industryText = computed(() => {
  const value = info.value.industryType;
  if (value == null || value === '') return '';
  return getDictLabelByValue(trade_industry_cat.value || [], value, '');
});

/** 注册资本：有值时追加单位「万元」，空值交给 formatDetailCell 展示「无」 */
const registeredCapitalText = computed(() => {
  const value = info.value.registeredCapital;
  if (value == null || String(value).trim() === '') return '';
  return `${value} 万元`;
});

const businessTermText = computed(() => {
  const startVal = info.value.businessTermStart || '';
  if (info.value.businessTermLongTerm === '1') {
    return startVal ? `${startVal} - 长期` : '长期';
  }
  const endVal = info.value.businessTermEnd || '';
  if (startVal && endVal) return `${startVal} - ${endVal}`;
  return startVal || endVal || '';
});

/** 空值占位文本（详情字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 详情文本：null/undefined/空字符串统一展示「无」 */
const formatCell = (value?: string | number | null) => {
  if (value === undefined || value === null) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

/** 详情加载期间不展示「无」，避免接口请求时先看到空值占位 */
const formatDetailCell = (value?: string | number | null) => {
  if (loading.value) return '';
  return formatCell(value);
};

/** buyerId 与 sellerCompanyNo 二选一 */
const open = async (payload?: BillBuyerInfoQuery) => {
  const buyerId = payload?.buyerId;
  const sellerCompanyNo = payload?.sellerCompanyNo;
  const hasBuyerId = buyerId != null && buyerId !== '';
  const hasSellerNo = sellerCompanyNo != null && sellerCompanyNo !== '';
  if (!hasBuyerId && !hasSellerNo) {
    ElMessage.warning('缺少查询参数，无法查询信息');
    return;
  }
  const query: BillBuyerInfoQuery = hasBuyerId ? { buyerId } : { sellerCompanyNo };
  visible.value = true;
  loading.value = true;
  info.value = {};
  try {
    const res: any = await getBillBuyerInfo(query);
    info.value = res?.data ?? {};
  } catch {
    info.value = {};
  } finally {
    loading.value = false;
  }
};

const handleClosed = () => {
  info.value = {};
};

defineExpose({ open });
</script>

<style scoped lang="scss">
.provider-info-panel {
  padding: 20px 24px;
  background: #fafafa;
  border-radius: 8px;
  min-height: 120px;
}

.info-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 16px;
  line-height: 22px;

  &:last-child {
    margin-bottom: 0;
  }
}

.info-label {
  flex-shrink: 0;
  width: 160px;
  font-size: 14px;
  color: #404040;
}

.info-value {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  color: #303133;
  word-break: break-all;
}

.dialog-footer {
  display: flex;
  justify-content: center;
}
</style>

<style lang="scss">
.provider-info-dialog.el-dialog {
  border-radius: 8px;

  .el-dialog__header {
    margin-right: 0;
    padding: 16px 20px;
  }

  .el-dialog__title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
  }

  .el-dialog__body {
    padding: 8px 20px 4px;
  }

  .el-dialog__footer {
    padding: 16px 20px 20px;
  }
}
</style>
