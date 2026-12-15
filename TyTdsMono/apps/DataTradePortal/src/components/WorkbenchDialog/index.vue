<!--
  标题：         WorkbenchDialog/index.vue
  功能：         门户顶部「工作台」入口弹窗，选择并跳转业务平台 / 连接器
  说明：
    1. UI：欢迎登录三卡（数据交易平台 / 运营管理 / 连接器），悬停连接器展开列表
    2. 连接器列表与跳转对齐数据交易平台：GET /connConnector/available + oauthOutbound(anheng_client_code，connector_code=identityId)
    3. 运营管理平台对齐数据交易平台：oauthOutbound(jingdong_client_code)，redirect_uri 为字典原址
  当前版本：     1.3
  创建信息：     Created by 郭旭东
  修改记录：
    - 2026-09-14：连接器改为 available 接口 + 出站 SSO，与数据交易平台一致；修复确认无反应 (修改人：郭旭东)
    - 2026-09-14：弹窗内 ElMessage 提高 z-index，避免提示被遮罩挡住 (修改人：郭旭东)
    - 2026-09-23：连接器 outbound 透传 connector_code=当前选中连接器 identityId (修改人：郭旭东)
    - 2026-09-24：运营管理平台改为 SSO 跳转（携带 code），与数据交易平台一致 (修改人：郭旭东)
    - 2026-12-01：未登录打开工作台不调连接器列表接口，避免误弹重新登录 (修改人：yaolei)
-->
<template>
  <Teleport to="body">
    <Transition name="workbench-dialog-fade">
      <div v-if="modelValue" class="workbench-dialog-mask" @click.self="handleClose">
        <div
          class="workbench-dialog"
          :class="{ 'workbench-dialog--connector-open': showConnectorPanel }"
          role="dialog"
          aria-modal="true"
          aria-label="工作台"
        >
          <div class="workbench-dialog__banner" :style="bannerStyle">
            <button type="button" class="workbench-dialog__close" aria-label="关闭" @click="handleClose">
              <span class="workbench-dialog__close-icon" />
            </button>
          </div>

          <div class="workbench-dialog__body">
            <h2 class="workbench-dialog__title">欢迎登录</h2>
            <div class="workbench-dialog__cards">
              <template v-for="item in workbenchPlatforms" :key="item.key">
                <div
                  v-if="item.key === 'connector'"
                  class="workbench-card-wrap"
                  @mouseenter="handleConnectorEnter"
                  @mouseleave="handleConnectorLeave"
                >
                  <button type="button" class="workbench-card" :class="{ 'is-active': showConnectorPanel }" @click.stop>
                    <span class="workbench-card__icon" v-html="item.iconRaw" />
                    <span class="workbench-card__name">{{ item.name }}</span>
                    <span class="workbench-card__arrow" v-html="goRightIconRaw" />
                  </button>
                </div>
                <button v-else type="button" class="workbench-card" @click="handlePlatformClick(item)">
                  <span class="workbench-card__icon" v-html="item.iconRaw" />
                  <span class="workbench-card__name">{{ item.name }}</span>
                  <span class="workbench-card__arrow" v-html="goRightIconRaw" />
                </button>
              </template>
            </div>

            <div v-show="showConnectorPanel" class="workbench-connector" @mouseenter="handleConnectorEnter" @mouseleave="handleConnectorLeave">
              <div class="workbench-connector__panel">
                <span class="workbench-connector__arrow" aria-hidden="true" />
                <label v-for="option in connectorOptions" :key="option.value" class="workbench-connector__option">
                  <input v-model="selectedConnector" type="radio" :value="option.value" />
                  <span class="workbench-connector__radio" />
                  <span class="workbench-connector__label">{{ option.label }}</span>
                </label>
              </div>
              <button type="button" class="workbench-connector__confirm" @click="handleConnectorConfirm">确认</button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import workPlattformBg from '@/assets/images/workPlattformBg.jpg';
import changeWork1Icon from '@/assets/icons/svg/changeWork1.svg?raw';
import changeWork2Icon from '@/assets/icons/svg/changeWork2.svg?raw';
import changeWork3Icon from '@/assets/icons/svg/changeWork3.svg?raw';
import goRightIconRaw from '@/assets/icons/svg/goRightIcon.svg?raw';
import { type WorkbenchPlatformKey } from '@/config/workbenchPlatform';
import { listAvailableConnectors, normalizeAvailableConnectorList } from '@/api/connector/available';
import { oauthOutbound } from '@/api/oauth';
import { getToken } from '@/utils/auth';
import { needsAccountVerification, syncSubjectIdentityStatus } from '@/utils/subjectIdentity';
import { jumpToPlatformAuth } from '@/utils/jumpToPlatformAuth';
import { jumpToDataTradePlatform } from '@/utils/jumpToDataTradePlatform';
import { jumpToWorkbenchPlatformSso } from '@/utils/jumpToPlatformSso';
import { useSubjectIdentityStore } from '@/store/modules/subjectIdentity';
import { ElMessage } from 'element-plus';

/** 连接器出站 SSO 固定客户端编码（与数据交易平台一致） */
const CONNECTOR_OUTBOUND_CLIENT_CODE = 'anheng_client_code';
/** EP Message 实际忽略 options.zIndex，需靠 customClass 抬层（弹窗遮罩为 3000） */
const MESSAGE_CLASS = 'workbench-dialog-message';

/**
 * 弹窗打开时展示 Message（抬高层级，避免被遮罩挡住）
 */
const showMessage = (type: 'warning' | 'error' | 'success', message: string) => {
  ElMessage({
    type,
    message,
    customClass: MESSAGE_CLASS
  });
};

interface WorkbenchPlatform {
  key: WorkbenchPlatformKey;
  name: string;
  iconRaw: string;
}

/**
 * 连接器选项
 * @property label 展示名称
 * @property value 选项唯一值
 * @property loginUrl 可用连接器接口返回的登录地址，作为 outbound 的 redirect_uri
 */
interface ConnectorOption {
  label: string;
  value: string;
  loginUrl?: string;
  /** 连接器身份标识，作为 outbound 的 connector_code 透传 */
  identityId?: string;
}

const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

const workbenchPlatforms: WorkbenchPlatform[] = [
  { key: 'data-trade', name: '数据交易平台', iconRaw: changeWork1Icon },
  { key: 'operation', name: '运营管理平台', iconRaw: changeWork2Icon },
  { key: 'connector', name: '连接器', iconRaw: changeWork3Icon }
];

const showConnectorPanel = ref(false);
const selectedConnector = ref('');
const connectorOptions = ref<ConnectorOption[]>([]);
/** 连接器出站 SSO 跳转中，防止重复点击 */
const connectorJumping = ref(false);
let connectorLeaveTimer: ReturnType<typeof setTimeout> | null = null;

const bannerStyle = {
  backgroundImage: `url(${workPlattformBg})`,
  backgroundPosition: 'center',
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat'
};

const handleClose = () => {
  showConnectorPanel.value = false;
  emit('update:modelValue', false);
};

const handlePlatformClick = async (item: WorkbenchPlatform) => {
  if (item.key === 'data-trade') {
    if (!getToken()) {
      handleClose();
      showMessage('warning', '请先登录');
      return;
    }
    if (!useSubjectIdentityStore().statusLoaded) {
      await syncSubjectIdentityStatus();
    }
    if (needsAccountVerification()) {
      handleClose();
      await jumpToPlatformAuth();
      return;
    }
    handleClose();
    await jumpToDataTradePlatform();
    return;
  }

  // 运营管理：对齐数据交易平台，oauthOutbound 换带 code 的 redirect_url
  if (item.key === 'operation') {
    if (!getToken()) {
      handleClose();
      showMessage('warning', '请先登录');
      return;
    }
    handleClose();
    await jumpToWorkbenchPlatformSso('operation');
    return;
  }

  showMessage('warning', '未配置该平台跳转地址');
};

const clearConnectorLeaveTimer = () => {
  if (connectorLeaveTimer) {
    clearTimeout(connectorLeaveTimer);
    connectorLeaveTimer = null;
  }
};

const handleConnectorEnter = () => {
  clearConnectorLeaveTimer();
  showConnectorPanel.value = true;
};

const handleConnectorLeave = () => {
  clearConnectorLeaveTimer();
  connectorLeaveTimer = setTimeout(() => {
    showConnectorPanel.value = false;
  }, 120);
};

/**
 * 连接器出站 SSO：用 loginUrl 换取带 code 的 redirect_url 后新窗口打开（对齐数据交易平台）
 * @param loginUrl 可用连接器接口返回的登录回调地址
 */
const jumpConnectorViaOutbound = async (loginUrl: string, connectorCode: string) => {
  if (connectorJumping.value) {
    return;
  }
  connectorJumping.value = true;
  try {
    const res = await oauthOutbound({
      client_code: CONNECTOR_OUTBOUND_CLIENT_CODE,
      redirect_uri: loginUrl,
      connector_code: connectorCode
    });
    const redirectUrl = res?.data?.redirect_url;
    if (!redirectUrl) {
      showMessage('error', '获取跳转地址失败');
      return;
    }
    handleClose();
    window.open(redirectUrl, '_blank');
  } catch {
    showMessage('error', '跳转失败，请重试');
  } finally {
    connectorJumping.value = false;
  }
};

/**
 * 确认跳转选中的连接器
 */
const handleConnectorConfirm = async () => {
  if (connectorJumping.value) {
    return;
  }
  if (!connectorOptions.value.length) {
    showMessage('warning', '暂无可用连接器');
    return;
  }
  if (!selectedConnector.value) {
    showMessage('warning', '请选择连接器');
    return;
  }

  const option = connectorOptions.value.find((item) => item.value === selectedConnector.value);
  if (!option?.loginUrl) {
    showMessage('warning', '该连接器暂无跳转地址');
    return;
  }
  if (!option.identityId) {
    showMessage('warning', '该连接器缺少身份标识，无法跳转');
    return;
  }
  await jumpConnectorViaOutbound(option.loginUrl, option.identityId);
};

/**
 * 拉取可用连接器列表（与数据交易平台同一接口）
 */
const fetchConnectors = async () => {
  try {
    const res = await listAvailableConnectors();
    const rows = normalizeAvailableConnectorList((res as any)?.data ?? res);
    connectorOptions.value = rows.map((item) => ({
      label: item.connectorName || String(item.connectorId ?? ''),
      value: String(item.connectorId),
      loginUrl: item.loginUrl,
      identityId: item.identityId != null && String(item.identityId).trim() !== '' ? String(item.identityId) : undefined
    }));
  } catch {
    connectorOptions.value = [];
  }

  selectedConnector.value = connectorOptions.value[0]?.value ?? '';
};

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.modelValue) {
    handleClose();
  }
};

watch(
  () => props.modelValue,
  (visible) => {
    document.body.style.overflow = visible ? 'hidden' : '';
    if (visible) {
      showConnectorPanel.value = false;
      if (getToken()) {
        fetchConnectors();
      } else {
        connectorOptions.value = [];
        selectedConnector.value = '';
      }
    } else {
      clearConnectorLeaveTimer();
      showConnectorPanel.value = false;
    }
  }
);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  clearConnectorLeaveTimer();
  document.body.style.overflow = '';
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<style lang="scss" scoped>
.workbench-dialog-mask {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(0, 0, 0, 0.45);
}

.workbench-dialog {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 680px;
  height: 425px;
  max-width: 100%;
  overflow: hidden;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.16);
  transition: height 0.2s ease;

  &--connector-open {
    height: 500px;
  }
}

.workbench-dialog__banner {
  position: relative;
  flex-shrink: 0;
  height: 200px;
}

.workbench-dialog__close {
  position: absolute;
  top: 16px;
  right: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: #ffffff;
  }
}

.workbench-dialog__close-icon {
  position: relative;
  width: 10px;
  height: 10px;

  &::before,
  &::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 10px;
    height: 1.5px;
    background: #666666;
    border-radius: 1px;
  }

  &::before {
    transform: translate(-50%, -50%) rotate(45deg);
  }

  &::after {
    transform: translate(-50%, -50%) rotate(-45deg);
  }
}

.workbench-dialog__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 30px 33px 28px;
}

.workbench-dialog__title {
  margin: 0 0 44px;
  font-weight: 600;
  font-size: 28px;
  color: #000000;
  line-height: 1.4;
  text-align: center;
}

.workbench-dialog--connector-open .workbench-dialog__title {
  margin-bottom: 24px;
}

.workbench-dialog__cards {
  display: flex;
  gap: 16px;
}

.workbench-card-wrap {
  flex-shrink: 0;
}

.workbench-card {
  box-sizing: border-box;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  width: 194px;
  height: 48px;
  padding: 0 16px 0 13px;
  border: 1px solid #177fff;
  border-radius: 8px;
  background: #ffffff;
  cursor: pointer;
  transition:
    background 0.2s,
    border-color 0.2s;

  &__icon {
    flex-shrink: 0;
    width: 30px;
    height: 30px;
    margin-right: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 0;

    :deep(svg) {
      width: 30px;
      height: 30px;
      display: block;
    }

    :deep(path) {
      transition:
        fill 0.2s,
        stroke 0.2s;
    }
  }

  &__name {
    flex: 1;
    min-width: 0;
    font-weight: 400;
    font-size: 14px;
    color: #177fff;
    line-height: 1.4;
    text-align: center;
    white-space: nowrap;
    transition: color 0.2s;
  }

  &__arrow {
    flex-shrink: 0;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 0;

    :deep(svg) {
      width: 24px;
      height: 24px;
      display: block;
    }

    :deep(path) {
      transition: stroke 0.2s;
    }
  }

  &:hover,
  &.is-active {
    background: #177fff;
    border-color: #177fff;

    .workbench-card__name {
      color: #ffffff;
    }

    .workbench-card__icon :deep(path) {
      fill: none;
      stroke: #ffffff;
      stroke-width: 1.2;
    }

    .workbench-card__arrow :deep(path) {
      stroke: #ffffff;
    }
  }
}

.workbench-connector {
  margin-top: 16px;
}

.workbench-connector__panel {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-around;
  box-sizing: border-box;
  min-height: 52px;
  padding: 14px 20px;
  border-radius: 8px;
  background: #f5f5f5;
}

.workbench-connector__arrow {
  position: absolute;
  top: -7px;
  right: 90px;
  width: 14px;
  height: 14px;
  background: #f5f5f5;
  transform: rotate(45deg);
}

.workbench-connector__option {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  input:checked + .workbench-connector__radio {
    border-color: #177fff;
    background: #177fff;
    box-shadow: inset 0 0 0 3px #ffffff;
  }
}

.workbench-connector__radio {
  box-sizing: border-box;
  width: 16px;
  height: 16px;
  border: 1.5px solid #177fff;
  border-radius: 50%;
  background: #ffffff;
  transition:
    background 0.15s,
    box-shadow 0.15s;
}

.workbench-connector__label {
  font-size: 14px;
  color: #333333;
  line-height: 1.4;
}

.workbench-connector__confirm {
  display: block;
  width: 100%;
  height: 48px;
  margin-top: 16px;
  border: none;
  border-radius: 8px;
  background: #177fff;
  font-size: 16px;
  font-weight: 500;
  color: #ffffff;
  cursor: pointer;
  transition: opacity 0.2s;

  &:hover {
    opacity: 0.9;
  }
}

.workbench-dialog-fade-enter-active,
.workbench-dialog-fade-leave-active {
  transition: opacity 0.2s ease;

  .workbench-dialog {
    transition: transform 0.2s ease;
  }
}

.workbench-dialog-fade-enter-from,
.workbench-dialog-fade-leave-to {
  opacity: 0;

  .workbench-dialog {
    transform: translateY(-12px);
  }
}

@media (max-width: 768px) {
  .workbench-dialog {
    width: 100%;
    height: auto;
    min-height: 425px;
  }

  .workbench-dialog--connector-open {
    height: auto;
  }

  .workbench-dialog__body {
    padding: 24px 20px 28px;
  }

  .workbench-dialog__cards {
    flex-direction: column;
  }

  .workbench-card,
  .workbench-card-wrap {
    width: 100%;
  }

  .workbench-card {
    width: 100%;
  }

  .workbench-connector__panel {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .workbench-connector__arrow {
    right: 24px;
  }
}
</style>

<!-- EP Message 的 options.zIndex 在当前版本无效，靠全局 class 抬层 -->
<style lang="scss">
.el-message.workbench-dialog-message {
  z-index: 4000 !important;
}
</style>
