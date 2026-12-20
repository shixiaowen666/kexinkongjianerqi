<!--
  标题：         index.vue
  功能：         我的身份
  当前版本：     1.0
  创建信息：     Created by  黄斌斌 on 2026-06-12
  修改记录：     7-25 姚磊 更新页面样式 接口联调
                8-13 姚磊 连接器卡片编辑/注销按 hasPendingApply + isAgentLogin 控制展示
                9-4 姚磊 UI优化修改
                9-16 姚磊 连接器卡片支持点击查看详情
                9-16 姚磊 基本信息字段为空统一展示「无」
                9-18 姚磊 基础信息布局修改
                9-23 姚磊 已开通的交易平台身份卡片右上角展示启用/禁用
                10-12 姚磊 未开通且 status=2 时右上角展示申请中
                10-12 姚磊 申请中展示申请进度入口，跳转横向审批进度页
               10-13 沈鑫 基本信息中的「证件号码」「手机号」「法定代表人手机号」改用 Desensitize 组件脱敏
               12-10 基本信息「修改密码」按钮注释隐藏（对齐个人中心）
-->
<template>
  <div v-if="showContent" class="my-identity-page">
    <!-- 基本信息：个人 subjectCategory=0 -->
    <div v-if="subjectCategory === '0'" class="section-block">
      <div class="section-card">
        <div class="section-title">
          <span class="title-bar" />
          <span class="title-text">基本信息</span>
        </div>
        <div class="info-card info-card--company">
          <div class="info-header">
            <div class="person-info">
              <div class="person-avatar">
                <img class="person-avatar__img" :src="personAvatarUrl" :alt="personApply.realName || '个人头像'" />
              </div>
              <span class="person-name">{{ formatValue(personApply.realName) }}</span>
            </div>
            <div class="info-actions">
              <el-button type="primary" plain class="info-action-btn" @click="handleEdit">编辑</el-button>
              <!-- 2026-12-10 按要求暂隐藏
              <el-button type="primary" class="info-action-btn" @click="handleChangePassword">修改密码</el-button>
              -->
            </div>
          </div>
          <div class="info-grid info-grid--person">
            <div class="info-item">
              <span class="info-label">证件类型：</span>
              <span class="info-value">{{ getCertTypeLabel(personApply.certType) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">证件号码：</span>
              <span class="info-value"><Desensitize :value="personApply.certNo" type="idCard" scene="detail" empty-text="无" /></span>
            </div>
            <div class="info-item">
              <span class="info-label">手机号：</span>
              <span class="info-value"><Desensitize :value="personApply.phonenumber" type="phone" scene="detail" empty-text="无" /></span>
            </div>
            <div class="info-item">
              <span class="info-label">电子邮箱：</span>
              <span class="info-value">{{ formatValue(personApply.email) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">联系地址：</span>
              <span class="info-value">{{ formatValue(personApply.contactAddress) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">主体身份标识：</span>
              <span class="info-value">{{ formatValue(personApply.identityId) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">可信身份凭证：</span>
              <span class="info-value link-text" @click="handleViewCredential">证书下载</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 基本信息：企业 subjectCategory=1，取 companyApply -->
    <div v-else-if="subjectCategory === '1'" class="section-block">
      <div class="section-card">
        <div class="section-title">
          <span class="title-bar" />
          <span class="title-text">基本信息</span>
        </div>
        <div class="info-card info-card--company">
          <div class="info-header">
            <div class="company-info">
              <div v-if="companyApply.logoFileUrl" class="company-logo">
                <img class="company-logo__img" :src="companyApply.logoFileUrl" :alt="companyApply.orgName || '企业Logo'" />
              </div>
              <span class="company-name">{{ formatValue(companyApply.orgName) }}</span>
            </div>
            <div class="info-actions">
              <el-button type="primary" plain class="info-action-btn" @click="handleEdit">编辑</el-button>
              <!-- 2026-12-10 按要求暂隐藏
              <el-button type="primary" class="info-action-btn" @click="handleChangePassword">修改密码</el-button>
              -->
            </div>
          </div>
          <div class="info-grid info-grid--person">
            <div class="info-item">
              <span class="info-label">统一社会信用代码：</span>
              <span class="info-value">{{ formatValue(companyApply.creditCode) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">住所：</span>
              <span class="info-value">{{ formatValue(companyApply.registeredAddress) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">注册资本：</span>
              <span class="info-value">{{ formatRegisteredCapital(companyApply.registeredCapital) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">成立日期：</span>
              <span class="info-value">{{ formatChineseDate(companyApply.establishDate) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">行业类型：</span>
              <span class="info-value">{{ getIndustryTypeLabel(companyApply.industryTypeSmall || companyApply.industryType) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">法定代表人：</span>
              <span class="info-value">{{ formatValue(companyApply.legalRepName) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">法定代表人手机号：</span>
              <span class="info-value"><Desensitize :value="companyApply.legalRepPhone" type="phone" scene="detail" empty-text="无" /></span>
            </div>
            <div class="info-item">
              <span class="info-label">法定代表人邮箱：</span>
              <span class="info-value">{{ formatValue(companyApply.legalRepEmail) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">主体身份标识：</span>
              <span class="info-value">{{ formatValue(companyApply.identityId) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">可信身份凭证：</span>
              <span class="info-value link-text" @click="handleViewCredential">证书下载</span>
            </div>
            <div class="info-item info-item--full">
              <span class="info-label">经营范围：</span>
              <span class="info-value info-value--wrap">{{ formatValue(companyApply.businessScope) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 交易平台身份 -->
    <div class="section-block">
      <div class="section-card">
        <div class="section-title">
          <span class="title-bar" />
          <span class="title-text">交易平台身份</span>
        </div>
        <div class="identity-cards identity-cards--four">
          <div v-for="(item, index) in platformIdentities" :key="item.identityType || index" class="identity-card identity-card--platform">
            <img
              v-if="platformStatusBadge(item)"
              class="identity-status-badge"
              :class="{ 'is-process': isPlatformApplying(item) }"
              :src="platformStatusBadge(item)"
              alt=""
            />
            <div class="identity-content">
              <svg-icon icon-class="maifang" class="identity-icon" />
              <div class="identity-info">
                <div class="identity-title">{{ item.identityName }}</div>
                <el-tooltip :content="item.identityDesc" placement="top" :visible="activeDescTooltip === `platform-${index}`">
                  <div class="identity-desc" @mouseenter="onDescMouseEnter(`platform-${index}`, $event)" @mouseleave="onDescMouseLeave">
                    {{ item.identityDesc }}
                  </div>
                </el-tooltip>
              </div>
            </div>
            <div class="identity-bottom">
              <div v-if="item.openTime" class="identity-time">开通时间：{{ item.openTime }}</div>
              <div v-if="canShowPlatformOpenAction(item) || isPlatformApplying(item)" class="identity-actions">
                <el-button v-if="isPlatformApplying(item)" size="small" class="action-btn" @click="handlePlatformProgress(item)">
                  申请进度
                </el-button>
                <el-button v-else size="small" class="action-btn" @click="handlePlatformAction(item)">去开通</el-button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 连接器身份 -->
    <div class="section-block">
      <div class="section-card">
        <div class="section-title">
          <span class="title-bar" />
          <span class="title-text">连接器身份</span>
        </div>
        <div class="identity-cards identity-cards--four">
          <div
            v-for="(item, index) in connectors"
            :key="(item.connectorName || item.identityName || '') + '-' + index"
            class="identity-card identity-card--connector"
            :class="{ 'is-clickable': !!item.connectorId }"
            @click="handleConnectorDetail(item)"
          >
            <div class="identity-content">
              <svg-icon icon-class="lianjieqi" class="identity-icon" />
              <div class="identity-info">
                <div class="identity-title">{{ item.connectorName || item.identityName }}</div>
              </div>
            </div>
            <div class="identity-meta">
              <div v-if="item.identityId" class="identity-id">连接器标识:{{ item.identityId }}</div>
            </div>
            <div class="identity-bottom">
              <div v-if="item.applyTime || item.joinTime || item.openTime" class="identity-time">
                开通时间：{{ item.applyTime || item.joinTime || item.openTime }}
              </div>
              <div class="identity-actions">
                <template v-if="canShowConnectorManageActions(item)">
                  <el-button size="small" class="action-btn" @click.stop="handleConnectorEdit(item)">编辑</el-button>
                  <el-button size="small" class="action-btn cancel-btn" @click.stop="handleConnectorCancel(item)">注销</el-button>
                </template>
                <el-button size="small" class="action-btn" @click.stop="handleConnectorProgress(item)">申请记录</el-button>
              </div>
            </div>
          </div>

          <!-- 固定注册入口：始终在末尾 -->
          <div class="identity-card identity-card--connector">
            <div class="identity-content">
              <svg-icon icon-class="lianjieqi" class="identity-icon" />
              <div class="identity-info">
                <div class="identity-title">连接器</div>
                <div class="identity-desc">注册连接器，接入数据流通网络</div>
              </div>
            </div>
            <div class="identity-actions identity-actions--end">
              <el-button size="small" class="action-btn" @click="handleConnectorAction()">去注册</el-button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 2026-12-10 按要求暂隐藏
  <ChangePasswordDialog ref="changePasswordRef" />
  -->
  <ConnectorApplyDetailDialog ref="connectorDetailDialogRef" />
</template>

<script setup lang="ts" name="MyIdentity">
import { computed, getCurrentInstance, onMounted, ref, toRefs } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { saveAs } from 'file-saver';
import { blobValidate } from '@/utils/ruoyi';
import { getDictLabelByValue } from '@/utils/dict';
import { listIndustryCategory } from '@/api/industryCategory';
import { downloadTrustedIdentityCredential, getConnectorDetail, getCurrentUserIdentity, submitConnectorCancel } from '@/api/userCenter/myIdentity';
import type {
  CompanyApplyVO,
  ConnectorIdentityVO,
  ConnectorProgressDetailVO,
  PersonApplyVO,
  PlatformIdentityVO
} from '@/api/userCenter/myIdentity/types';
import { resolvePlatformIdentityType, saveConnectorResubmitDraft } from '@/api/userCenter/myIdentity/types';
import type { IndustryCategoryCodeCascaderOption } from '@/components/IndustryCategorySidebar/types';
import { extractIndustryCategoryRows, transformIndustryCategoryCodeCascaderOptions } from '@/components/IndustryCategorySidebar/utils';
import { useUserStore } from '@/store/modules/user';
import defaultAvatarSvg from '@/assets/icons/svg/mrtx.svg';
import enabledBadge from '@/assets/images/enabled.png';
import disabledBadge from '@/assets/images/disabled.png';
import processBadge from '@/assets/images/process.png';
// import ChangePasswordDialog from './components/ChangePasswordDialog.vue';
import ConnectorApplyDetailDialog from './components/ConnectorApplyDetailDialog.vue';
import { Desensitize } from '@trustspace/components';

const router = useRouter();
const userStore = useUserStore();
// const changePasswordRef = ref<InstanceType<typeof ChangePasswordDialog>>();
const connectorDetailDialogRef = ref<InstanceType<typeof ConnectorApplyDetailDialog>>();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
/** 证件类型字典 trade_certtype */
const { trade_certtype } = toRefs<any>(proxy?.useDict('trade_certtype'));

/** 空值占位文本（基本信息字段为空时统一展示「无」） */
const EMPTY_PLACEHOLDER = '无';

/** 基本信息展示：null/undefined/空字符串统一展示为「无」 */
const formatValue = (value: any): string => {
  if (value === null || value === undefined) return EMPTY_PLACEHOLDER;
  if (typeof value === 'string' && value.trim() === '') return EMPTY_PLACEHOLDER;
  return value;
};

/** 注册资本展示：参考企业注册认证页，有值时追加单位「万元」，空值展示占位 */
const formatRegisteredCapital = (value: any): string => {
  const text = formatValue(value);
  return text === EMPTY_PLACEHOLDER ? text : `${text} 万元`;
};

/** 成立日期格式化为中文日期，如：2024年5月20日 */
function formatChineseDate(time: any): string {
  if (!time) return EMPTY_PLACEHOLDER;
  let date: Date;
  if (time instanceof Date) {
    date = time;
  } else if (typeof time === 'number') {
    date = new Date(String(time).length === 10 ? time * 1000 : time);
  } else {
    date = new Date(String(time).replace(/-/g, '/').replace('T', ' '));
  }
  if (Number.isNaN(date.getTime())) return EMPTY_PLACEHOLDER;
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

/** certType → 字典 label（一对一） */
const getCertTypeLabel = (certType?: string) => getDictLabelByValue(trade_certtype.value || [], certType, EMPTY_PLACEHOLDER);

/** 行业分类树选项（value 为 code） */
const industryCategoryOptions = ref<IndustryCategoryCodeCascaderOption[]>([]);

/** 按行业分类 code 本地找 label（与主体认证详情一致） */
const getIndustryTypeLabel = (code?: string | null) => {
  if (!code) return EMPTY_PLACEHOLDER;
  const findLabel = (options: IndustryCategoryCodeCascaderOption[], targetCode: string): string | null => {
    for (const option of options) {
      if (String(option.value) === String(targetCode)) return option.label;
      if (option.children?.length) {
        const found = findLabel(option.children, targetCode);
        if (found) return found;
      }
    }
    return null;
  };
  return findLabel(industryCategoryOptions.value, code) || code;
};

const loadIndustryCategories = async () => {
  try {
    const res = await listIndustryCategory();
    industryCategoryOptions.value = transformIndustryCategoryCodeCascaderOptions(extractIndustryCategoryRows(res));
  } catch {
    industryCategoryOptions.value = [];
  }
};

/** 连接器卡片编辑/注销：未注销、未驳回、无进行中申请，且非经办人或具备 connector_type 权限 */
const canShowConnectorManageActions = (item: ConnectorIdentityVO) => {
  // status=2 已注销：不再展示编辑/注销入口
  if (String(item.status ?? '') === '2') return false;
  // overallApprovalStatus=back 申请已驳回：不再展示编辑/注销入口
  if (String(item.overallApprovalStatus ?? '').toLowerCase() === 'back') return false;
  if (item.hasPendingApply) return false;
  if (!userStore.isAgentLogin) return true;
  return String(userStore.loginUserAgentList[0]?.menuPerms || '')
    .split(',')
    .map((p) => p.trim())
    .includes('connector_type');
};

/** 连接器详情（审核通过展示），共用弹窗 openByConnectorId */
const handleConnectorDetail = (item: ConnectorIdentityVO) => {
  if (!item.connectorId) {
    ElMessage.warning('缺少连接器标识');
    return;
  }
  connectorDetailDialogRef.value?.openByConnectorId(item.connectorId);
};

/** 仅 code=200 时展示页面数据 */
const showContent = ref(false);
/** 主体类型：0个人 1企业 */
const subjectCategory = ref('');
/** 个人认证信息 */
const personApply = ref<PersonApplyVO>({});
/** 企业认证信息（subjectCategory=1 取 companyApply） */
const companyApply = ref<CompanyApplyVO>({});
/** 交易平台身份 */
const platformIdentities = ref<PlatformIdentityVO[]>([]);
/** 连接器身份 */
const connectors = ref<ConnectorIdentityVO[]>([]);
/** 个人头像地址：无自定义头像时使用默认 mrtx.svg */
const personAvatarUrl = computed(() => personApply.value?.avatarUrl || (defaultAvatarSvg as unknown as string));

/** 拉取主体身份信息 */
const loadIdentity = async () => {
  showContent.value = false;
  subjectCategory.value = '';
  personApply.value = {};
  companyApply.value = {};
  platformIdentities.value = [];
  connectors.value = [];
  try {
    const res = await getCurrentUserIdentity();
    const data = res.data;
    subjectCategory.value = data?.subjectCategory ?? '';
    personApply.value = data?.personApply ?? {};
    companyApply.value = data?.companyApply ?? {};
    platformIdentities.value = data?.platformIdentities ?? [];
    connectors.value = data?.connectors ?? [];
    showContent.value = true;
  } catch {
    /* 拦截器已提示 */
  }
};

onMounted(() => {
  loadIdentity();
  loadIndustryCategories();
});

const isCertified = (certified?: string) => certified === '1';

/** 未开通且申请中：status=2 */
const isPlatformApplying = (item: PlatformIdentityVO) => !isCertified(item.certified) && String(item.status ?? '') === '2';

/** 未开通且非申请中才展示「去开通」 */
const canShowPlatformOpenAction = (item: PlatformIdentityVO) => !isCertified(item.certified) && !isPlatformApplying(item);

/**
 * 右上角角标：
 * - 已开通：status 0 启用 / 1 禁用
 * - 未开通：status 2 申请中
 */
const platformStatusBadge = (item: PlatformIdentityVO) => {
  const status = String(item.status ?? '');
  if (isCertified(item.certified)) {
    if (status === '0') return enabledBadge;
    if (status === '1') return disabledBadge;
    return '';
  }
  if (status === '2') return processBadge;
  return '';
};

/** 交易平台身份去开通 */
const handlePlatformAction = (item: PlatformIdentityVO) => {
  const type = resolvePlatformIdentityType(item);
  if (type === 'provider') {
    router.push('/userMyIdentity/openProvider');
    return;
  }
  if (type === 'service') {
    router.push('/userMyIdentity/openService');
    return;
  }
  if (type === 'consumer') {
    router.push('/userMyIdentity/openConsumer');
    return;
  }
  ElMessage.info('该身份开通页面待完善');
};

/** 交易平台身份申请进度：跳转横向审批进度页，节点取 progress.nodes */
const handlePlatformProgress = (item: PlatformIdentityVO) => {
  const type = resolvePlatformIdentityType(item);
  if (!type) {
    ElMessage.warning('缺少身份类型，无法查看申请进度');
    return;
  }
  router.push({
    path: '/userMyIdentity/platformProgress',
    query: {
      identityType: type
    }
  });
};

/** 连接器身份去注册 */
const handleConnectorAction = (_item?: ConnectorIdentityVO) => {
  if (subjectCategory.value === '0') {
    router.push('/userMyIdentity/registerConnector');
    return;
  }
  if (subjectCategory.value === '1') {
    router.push('/userMyIdentity/companyRegisterConnector');
  }
};

/** 连接器申请记录 */
const handleConnectorProgress = (item: ConnectorIdentityVO) => {
  if (!item.connectorId) {
    ElMessage.warning('未找到连接器申请记录');
    return;
  }
  router.push({
    path: '/userMyIdentity/connectorProgress',
    query: { connectorId: String(item.connectorId) }
  });
};

/** 连接器编辑：拉详情回填注册页，提交走 submitUpdate */
const handleConnectorEdit = async (item: ConnectorIdentityVO) => {
  if (!item.connectorId) {
    ElMessage.warning('缺少连接器标识');
    return;
  }
  try {
    const res = await getConnectorDetail(item.connectorId);
    const detail = (res?.data ?? res) as ConnectorProgressDetailVO | undefined;
    if (!detail) {
      ElMessage.warning('未找到连接器信息');
      return;
    }
    saveConnectorResubmitDraft({ ...detail, connectorId: detail.connectorId ?? item.connectorId });
    const path = subjectCategory.value === '1' ? '/userMyIdentity/companyRegisterConnector' : '/userMyIdentity/registerConnector';
    router.push({ path, query: { mode: 'edit' } });
  } catch {
    // 错误已由全局拦截器处理
  }
};

/** 连接器注销 */
const handleConnectorCancel = async (item: ConnectorIdentityVO) => {
  if (!item.connectorId) {
    ElMessage.warning('缺少连接器标识');
    return;
  }
  try {
    await ElMessageBox.confirm('确认注销该连接器吗？注销后将提交审批。', '提示', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    });
  } catch {
    return;
  }
  try {
    await submitConnectorCancel(item.connectorId);
    ElMessage.success('注销申请已提交');
    loadIdentity();
  } catch {
    // 错误已由全局拦截器处理
  }
};

const handleEdit = () => {
  if (subjectCategory.value === '0') {
    router.push('/userMyIdentity/edit');
    return;
  }
  if (subjectCategory.value === '1') {
    router.push('/userMyIdentity/companyEdit');
  }
};

// const handleChangePassword = () => {
//   changePasswordRef.value?.open();
// };

const credentialDownloading = ref(false);

const handleViewCredential = async () => {
  if (credentialDownloading.value) return;
  credentialDownloading.value = true;
  try {
    const res = await downloadTrustedIdentityCredential();
    if (!blobValidate(res)) {
      const text = await (res as unknown as Blob).text();
      const rsp = JSON.parse(text);
      ElMessage.error(rsp?.msg || '下载失败');
      return;
    }
    saveAs(new Blob([res as unknown as Blob], { type: 'application/zip' }), '可信身份凭证.zip');
  } catch (err) {
    console.error(err);
    ElMessage.error('下载可信身份凭证失败');
  } finally {
    credentialDownloading.value = false;
  }
};

/** 仅文案溢出时展示 tooltip */
const activeDescTooltip = ref('');

const onDescMouseEnter = (key: string, event: MouseEvent) => {
  const el = event.currentTarget as HTMLElement;
  activeDescTooltip.value = el.scrollWidth > el.clientWidth ? key : '';
};

const onDescMouseLeave = () => {
  activeDescTooltip.value = '';
};
</script>

<style scoped lang="scss">
.my-identity-page {
  padding: 16px 20px;
  background-color: #f5f7fa;
  min-height: 100%;
}

.page-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 16px;
}

.section-block {
  margin-bottom: 0;

  /* 上下黏合：中间取消圆角，避免灰底从圆角缺口透出 */
  .section-card {
    border-radius: 0;
  }

  &:first-child .section-card {
    border-radius: 8px 8px 0 0;
  }

  &:last-child .section-card {
    border-radius: 0 0 8px 8px;
  }

  &:only-child .section-card {
    border-radius: 8px;
  }
}

.section-card {
  background-color: #fff;
  padding: 24px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 16px -16px;
  padding: 12px;
  background-color: #fbfafb;
  border-radius: 4px;

  .title-bar {
    display: inline-block;
    width: 3px;
    height: 16px;
    background-color: #177fff;
    border-radius: 2px;
  }

  .title-text {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
  }
}

.info-card {
  position: relative;

  &--with-actions {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  &--company {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
}

.info-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.company-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.person-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.person-avatar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76px;
  height: 76px;
  background-color: #f7f7f7;
  border-radius: 8px;
}

.person-name {
  font-size: 36px;
  font-weight: 600;
  color: #262626;
  line-height: 1.2;
}

.company-logo {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76px;
  height: 76px;
  background-color: #f7f7f7;
  border-radius: 8px;

  &__img {
    width: 66px;
    height: 66px;
    object-fit: contain;
  }
}

.company-name {
  font-size: 36px;
  font-weight: 600;
  color: #262626;
  line-height: 1.2;
}

.info-header .info-actions {
  justify-content: flex-end;
}

.info-actions {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  gap: 12px;

  /* 覆盖 .el-button+.el-button 的 margin-left，宽度与「修改密码」一致 */
  :deep(.info-action-btn.el-button) {
    margin-left: 0 !important;
    width: 108px;
  }
}

.qr-icon {
  position: absolute;
  top: 24px;
  right: 24px;
  cursor: pointer;
}

.qr-placeholder {
  display: inline-block;
  width: 40px;
  height: 40px;
  border: 1px dashed #c0c4cc;
  border-radius: 4px;
}

.info-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 24px 0;
  flex: 1;
  min-width: 0;

  &--person .info-item {
    flex: 0 0 33.333%;
  }

  .info-item--full {
    flex: 0 0 100%;
    min-width: 0;
    align-items: flex-start;
  }
}

.info-item {
  flex: 0 0 25%;
  min-width: 180px;
  display: flex;
  align-items: center;
  line-height: 22px;
}

.info-label {
  font-size: 14px;
  color: #404040;
  white-space: nowrap;
  flex-shrink: 0;
}

.info-value {
  font-size: 14px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &.info-value--wrap {
    overflow: visible;
    text-overflow: clip;
    white-space: normal;
    word-break: break-all;
  }

  &.link-text {
    color: #177fff;
    cursor: pointer;
  }
}

.info-footer {
  display: flex;
  align-items: center;
  margin-top: 24px;
  padding-top: 16px;
}

.info-link {
  font-size: 14px;
}

.identity-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.identity-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  flex: 0 0 360px;
  width: 360px;
  min-width: 360px;
  min-height: 128px;
  flex-shrink: 0;
  box-sizing: border-box;
  background-color: #fff;
  background-repeat: no-repeat;
  background-position: right center;
  background-size: cover;
  border: 1px solid #e3ecf6;
  border-radius: 8px;
  padding: 24px;

  &--platform {
    position: relative;
    overflow: hidden;
    background-image: url('@/assets/images/ident_plat.png');
  }

  &--connector {
    background-image: url('@/assets/images/ident_connect.png');
  }

  /** 可点击打开连接器详情 */
  &.is-clickable {
    cursor: pointer;
  }
}

.identity-status-badge {
  position: absolute;
  top: 0;
  right: 0;
  width: 72px;
  height: auto;
  pointer-events: none;

  // process.png 右侧有透明边距，略微右移贴齐卡片右上角
  &.is-process {
    right: -5px;
  }
}

.identity-content {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.identity-icon {
  font-size: 50px;
  flex-shrink: 0;
}

.identity-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.identity-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  line-height: 22px;
}

.identity-desc {
  width: 100%;
  font-size: 14px;
  color: #404040;
  line-height: 22px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: default;
}

.identity-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 12px;
  min-width: 0;
}

.identity-id {
  font-size: 14px;
  color: #404040;
  line-height: 22px;
  word-break: break-all;
}

.identity-bottom {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
  margin-top: 16px;
  min-height: 28px;
}

.identity-actions {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  width: 100%;
  box-sizing: border-box;
  margin-top: 16px;

  /* 覆盖全局相邻按钮 margin-left:16px，避免与 gap 叠加 */
  :deep(.el-button:not(.is-link):not(.is-text) + .el-button:not(.is-link):not(.is-text)) {
    margin-left: 0;
  }

  /* 默认灰边按钮 + 紧凑尺寸；取消全局 min-width，由 flex 均分铺满 */
  :deep(.action-btn.el-button:not(.is-link):not(.is-text):not(.is-circle):not(.is-round)) {
    min-width: 0;
    height: 28px;
    min-height: 28px;
    padding: 4px 8px;
    font-size: 12px;
  }

  &--end {
    justify-content: flex-end;

    .action-btn {
      flex: none;
    }
  }
}

.identity-bottom .identity-actions {
  margin-top: 0;
  justify-content: flex-end;
}

.identity-time {
  flex-shrink: 0;
  font-size: 12px;
  color: #909399;
  line-height: 20px;
  white-space: nowrap;
}

.action-btn {
  border-radius: 4px;
}

/* 连接器卡片「注销」：默认灰边，移入变红 */
:deep(.cancel-btn.el-button:hover) {
  color: var(--el-color-danger);
  border-color: var(--el-color-danger);
  background-color: #fff;
}
</style>
