<!--
  标题：         WorkbenchDialog/index.vue
  功能：         顶部栏「工作台」入口弹窗，供用户选择并跳转至各业务平台
  说明：
    1. UI / 交互与数据交易平台 WorkbenchDialog 保持一致
    2. 平台跳转地址见 @/config/workbenchPlatform；连接器列表取自 /basic-support/connConnector/available
    3. 连接器确认跳转：oauthOutbound（client_code=anheng_client_code，redirect_uri=loginUrl，connector_code=identityId）
    4. 门户 / 产权登记 / 数据交付确认跳转走 oauthOutbound SSO
  当前版本：     1.3
  创建信息：     Created by 郭旭东 2026-09-14（对齐数据交易平台）
  修改记录：
    - 2026-09-14：连接器跳转对齐数据交易平台出站 SSO (修改人：郭旭东)
    - 2026-09-23：连接器 outbound 透传 connector_code=当前选中连接器 identityId (修改人：郭旭东)
-->
<template>
  <!-- 挂载到 body，避免被布局 overflow / z-index 裁剪 -->
  <Teleport to="body">
    <Transition name="workbench-dialog-fade">
      <div v-if="modelValue" class="workbench-dialog-mask" @click.self="handleClose">
        <div
          class="workbench-dialog"
          :class="{ 'workbench-dialog--connector-open': showConnectorPanel }"
          :style="dialogStyle"
          role="dialog"
          aria-modal="true"
          aria-label="工作台"
        >
          <!-- 右上角关闭 -->
          <button type="button" class="workbench-dialog__close" aria-label="关闭" @click="handleClose">
            <span class="workbench-dialog__close-icon" />
          </button>

          <div class="workbench-dialog__body">
            <h2 class="workbench-dialog__title">欢迎访问</h2>

            <!-- 选择平台：五项横排卡片 -->
            <p class="workbench-dialog__section-title">选择平台</p>
            <div class="workbench-dialog__platforms">
              <button
                v-for="item in workbenchPlatforms"
                :key="item.key"
                type="button"
                class="workbench-platform"
                :class="{ 'is-active': selectedPlatform === item.key }"
                @click="handlePlatformSelect(item.key)"
              >
                <span class="workbench-platform__icon" v-html="item.iconRaw" />
                <span class="workbench-platform__name">{{ item.name }}</span>
              </button>
            </div>

            <!-- 仅选中「连接器」时渲染，避免占位导致高度无法自适应 -->
            <div v-if="showConnectorPanel" v-loading="connectorLoading" class="workbench-dialog__connector-block">
              <p class="workbench-dialog__section-title">选择连接器</p>
              <div v-if="connectorOptions.length" class="workbench-dialog__connectors">
                <button
                  v-for="option in connectorOptions"
                  :key="option.value"
                  type="button"
                  class="workbench-connector"
                  :class="{ 'is-active': selectedConnector === option.value }"
                  @click="handleConnectorSelect(option.value)"
                >
                  {{ option.label }}
                </button>
              </div>
              <p v-else-if="!connectorLoading" class="workbench-dialog__connector-empty">暂无可用连接器</p>
            </div>

            <button type="button" class="workbench-dialog__enter" @click="handleEnter">确认</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { type WorkbenchPlatformKey } from '@/config/workbenchPlatform';
import { listAvailableConnectors, normalizeAvailableConnectorList } from '@/api/connector/available';
import { oauthOutbound } from '@/api/oauth';
import { jumpToWorkbenchPlatformSso } from '@/utils/jumpToWorkbenchPlatformSso';
import workbenchDialogBg from '@/assets/images/workbenchDialogBg.png';
import workbenchPortalIcon from '@/assets/icons/svg/workbenchPortal.svg?raw';
import workbenchOperationIcon from '@/assets/icons/svg/workbenchOperation.svg?raw';
import workbenchConnectorIcon from '@/assets/icons/svg/workbenchConnector.svg?raw';
import workbenchRightsIcon from '@/assets/icons/svg/workbenchRights.svg?raw';
import workbenchPaymentIcon from '@/assets/icons/svg/workbenchPayment.svg?raw';

defineOptions({ name: 'WorkbenchDialog' });

/** 连接器出站 SSO 固定客户端编码（sys_oauth_client.client_code） */
const CONNECTOR_OUTBOUND_CLIENT_CODE = 'anheng_client_code';
/** EP Message 实际忽略 options.zIndex，需靠 customClass 抬层（弹窗遮罩为 3000） */
const MESSAGE_CLASS = 'workbench-dialog-message';

/**
 * 弹窗打开时展示 Message（抬高层级，避免被遮罩挡住）
 * 说明：Element Plus Message 会忽略 options.zIndex，需靠 customClass 覆盖层叠
 */
const showMessage = (type: 'warning' | 'error' | 'success', message: string) => {
  ElMessage({
    type,
    message,
    customClass: MESSAGE_CLASS
  });
};

/**
 * 平台卡片配置
 * @property key 平台标识，与 workbenchPlatform 配置一一对应
 * @property name 卡片展示文案
 * @property iconRaw SVG 原始字符串（?raw 导入，经 v-html 渲染）
 */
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
  /** 弹窗显隐，支持 v-model */
  modelValue: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
}>();

/** 可选平台列表（顺序与蓝湖稿一致） */
const workbenchPlatforms: WorkbenchPlatform[] = [
  { key: 'portal', name: '数据交易门户', iconRaw: workbenchPortalIcon },
  { key: 'operation', name: '运营管理平台', iconRaw: workbenchOperationIcon },
  { key: 'connector', name: '连接器', iconRaw: workbenchConnectorIcon },
  { key: 'rights-register', name: '产权登记平台', iconRaw: workbenchRightsIcon },
  { key: 'payment', name: '数据交付平台', iconRaw: workbenchPaymentIcon }
];

/** 当前点击选中的平台；空字符串表示尚未选择 */
const selectedPlatform = ref<WorkbenchPlatformKey | ''>('');
/** 是否展示「选择连接器」区块（仅 selectedPlatform === 'connector'） */
const showConnectorPanel = ref(false);
/** 当前选中的连接器 value */
const selectedConnector = ref('');
/** 连接器选项（接口拉取） */
const connectorOptions = ref<ConnectorOption[]>([]);
/** 连接器列表加载中 */
const connectorLoading = ref(false);
/** 连接器出站 SSO 跳转中，防止重复点击 */
const connectorJumping = ref(false);
/** 防止重复请求 */
let connectorFetchSeq = 0;

/** 弹窗背景：蓝湖下载的 workbenchDialogBg.png，cover 铺满 */
const dialogStyle = {
  backgroundImage: `url(${workbenchDialogBg})`,
  backgroundPosition: 'center',
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat'
};

/**
 * 关闭弹窗
 */
const handleClose = () => {
  emit('update:modelValue', false);
};

/**
 * 拉取可用连接器列表，并默认选中第一项
 */
const fetchAvailableConnectors = async () => {
  const seq = ++connectorFetchSeq;
  connectorLoading.value = true;
  try {
    const res = await listAvailableConnectors();
    if (seq !== connectorFetchSeq) {
      return;
    }
    // request 拦截器通常已解包为业务体；兼容 data / rows
    const rows = normalizeAvailableConnectorList((res as any)?.data ?? res);
    connectorOptions.value = rows.map((item) => ({
      label: item.connectorName || String(item.connectorId ?? ''),
      value: String(item.connectorId),
      loginUrl: item.loginUrl,
      identityId: item.identityId != null && String(item.identityId).trim() !== '' ? String(item.identityId) : undefined
    }));
    selectedConnector.value = connectorOptions.value[0]?.value ?? '';
  } catch {
    if (seq !== connectorFetchSeq) {
      return;
    }
    connectorOptions.value = [];
    selectedConnector.value = '';
  } finally {
    if (seq === connectorFetchSeq) {
      connectorLoading.value = false;
    }
  }
};

/**
 * 连接器出站 SSO：用 loginUrl 换取带 code 的 redirect_url 后新窗口打开
 * @param loginUrl 可用连接器接口返回的登录回调地址
 */
/**
 * 连接器出站 SSO：用 loginUrl 换取带 code 的 redirect_url 后新窗口打开
 * @param loginUrl 可用连接器接口返回的登录回调地址
 * @param connectorCode 当前选中连接器 identityId，透传给 outbound 的 connector_code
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
 * 点击选中平台
 * - 选中「连接器」：展开连接器区并请求可用列表
 * - 选中其他平台：收起连接器区并清空连接器选中态
 * @param key 平台标识
 */
const handlePlatformSelect = (key: WorkbenchPlatformKey) => {
  selectedPlatform.value = key;
  if (key === 'connector') {
    showConnectorPanel.value = true;
    fetchAvailableConnectors();
    return;
  }
  showConnectorPanel.value = false;
  selectedConnector.value = '';
};

/**
 * 点击选中具体连接器
 * @param value 连接器选项 value
 */
const handleConnectorSelect = (value: string) => {
  selectedConnector.value = value;
};

/**
 * 点击「确认」后按选中平台跳转（新窗口打开）
 * - 未选平台：不处理
 * - 连接器：需已选具体连接器且有 loginUrl，再调 outbound 换 redirect_url 后跳转
 * - 门户 / 产权登记 / 数据交付：oauthOutbound → 目标 /oauthLoading
 * - 其他平台：直开字典地址
 */
const handleEnter = async () => {
  if (!selectedPlatform.value) {
    showMessage('warning', '请选择平台');
    return;
  }

  if (selectedPlatform.value === 'connector') {
    if (connectorLoading.value || connectorJumping.value) {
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
    return;
  }

  handleClose();
  await jumpToWorkbenchPlatformSso(selectedPlatform.value);
};

/**
 * Esc 关闭弹窗
 * @param event 键盘事件
 */
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.modelValue) {
    handleClose();
  }
};

/**
 * 显隐变化时：
 * - 打开：锁定 body 滚动，并重置平台/连接器选中态
 * - 关闭：恢复 body 滚动，收起连接器区
 */
watch(
  () => props.modelValue,
  (visible) => {
    document.body.style.overflow = visible ? 'hidden' : '';
    if (visible) {
      selectedPlatform.value = '';
      showConnectorPanel.value = false;
      selectedConnector.value = '';
      connectorOptions.value = [];
      connectorLoading.value = false;
      connectorJumping.value = false;
      connectorFetchSeq += 1;
    } else {
      showConnectorPanel.value = false;
    }
  }
);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  document.body.style.overflow = '';
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<style lang="scss" scoped>
/* ========== 遮罩层 ========== */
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

/* ========== 弹窗容器 ========== */
/* 默认 height:auto（无连接器区）；展开连接器时固定 467px 对齐蓝湖稿 */
.workbench-dialog {
  position: relative;
  box-sizing: border-box;
  width: 712px;
  height: auto;
  max-width: 100%;
  overflow: hidden;
  border-radius: 12px;
  background-color: #ffffff;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.16);

  /* 蓝湖「工作台-选择连接器」@2x：712×467 */
  &--connector-open {
    height: 467px;
  }
}

/* ========== 关闭按钮 ========== */
.workbench-dialog__close {
  position: absolute;
  top: 24px;
  right: 24px;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: #ffffff;
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: #f5f5f5;
  }
}

.workbench-dialog__close-icon {
  position: relative;
  width: 12px;
  height: 12px;

  &::before,
  &::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 12px;
    height: 1.5px;
    background: #999999;
    border-radius: 1px;
  }

  &::before {
    transform: translate(-50%, -50%) rotate(45deg);
  }

  &::after {
    transform: translate(-50%, -50%) rotate(-45deg);
  }
}

/* ========== 内容区 ========== */
.workbench-dialog__body {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: 36px 24px 32px;

  .workbench-dialog--connector-open & {
    height: 100%;
  }
}

.workbench-dialog__title {
  margin: 0 0 28px;
  font-weight: 600;
  font-size: 28px;
  color: #000000;
  line-height: 1.4;
  text-align: center;
}

.workbench-dialog__section-title {
  margin: 0 0 16px;
  font-size: 16px;
  font-weight: 500;
  color: #000000;
  line-height: 1.4;
}

/* ========== 平台卡片 ========== */
/* 无连接器时加大与确认按钮间距；有连接器时收紧以腾出列表空间 */
.workbench-dialog__platforms {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 32px;

  .workbench-dialog--connector-open & {
    margin-bottom: 16px;
  }
}

.workbench-platform {
  box-sizing: border-box;
  flex: 0 0 120px;
  width: 120px;
  height: 120px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 8px;
  border: 1px solid rgba(255, 255, 255, 1);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.85);
  cursor: pointer;
  transition:
    border-color 0.2s,
    background 0.2s;

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    line-height: 0;
    /* 连接器 SVG 自带蓝色，未选中时统一灰显 */
    filter: grayscale(1);
    transition: filter 0.2s;

    :deep(svg) {
      width: 30px;
      height: 30px;
      display: block;
    }
  }

  &__name {
    font-size: 14px;
    font-weight: 400;
    color: #404040;
    line-height: 20px;
    text-align: center;
    word-break: break-all;
    transition: color 0.2s;
  }

  /* 选中：浅蓝底 #E3F0FF + 主色边框/文字 #177FFF；图标恢复彩色并映射灰→蓝 */
  &.is-active {
    border-color: #177fff;
    background: #e3f0ff;

    .workbench-platform__icon {
      filter: none;

      :deep([fill='#808486']) {
        fill: #177fff;
      }

      :deep([fill='#DCDEE1']) {
        fill: #9cc8ff;
      }
    }

    .workbench-platform__name {
      color: #177fff;
    }
  }
}

/* ========== 连接器列表 ========== */
.workbench-dialog__connector-block {
  flex: 1;
  min-height: 86px;
  margin-bottom: 16px;
}

.workbench-dialog__connector-empty {
  margin: 0;
  padding: 12px 0;
  font-size: 14px;
  color: #999999;
  line-height: 20px;
  text-align: center;
}

.workbench-dialog__connectors {
  display: flex;
  flex-wrap: nowrap;
  gap: 6px;
}

.workbench-connector {
  box-sizing: border-box;
  flex: 1;
  min-width: 0;
  height: 48px;
  padding: 0 8px;
  border: 1px solid #ffffff;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.85);
  font-size: 14px;
  font-weight: 400;
  color: #404040;
  cursor: pointer;
  transition:
    border-color 0.2s,
    color 0.2s,
    background 0.2s;

  /* 选中：主色描边 + 浅蓝底 + 蓝字 */
  &.is-active {
    border-color: #177fff;
    color: #177fff;
    background: rgba(23, 127, 255, 0.06);
  }
}

/* ========== 确认按钮（蓝湖 160×48，水平居中） ========== */
.workbench-dialog__enter {
  display: block;
  flex-shrink: 0;
  width: 160px;
  height: 48px;
  margin: 0 auto;
  border: none;
  border-radius: 8px;
  background: #177fff;
  font-size: 16px;
  font-weight: 400;
  color: #ffffff;
  cursor: pointer;
  transition: opacity 0.2s;

  &:hover {
    opacity: 0.9;
  }
}

/* ========== 显隐动画 ========== */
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

/* ========== 窄屏适配 ========== */
@media (max-width: 768px) {
  .workbench-dialog {
    width: 100%;
    height: auto;

    &--connector-open {
      height: auto;
      min-height: 467px;
    }
  }

  .workbench-dialog__body {
    padding: 32px 16px 28px;
  }

  .workbench-dialog__platforms {
    flex-wrap: wrap;
    justify-content: center;
  }

  .workbench-platform {
    flex: 0 0 120px;
  }

  .workbench-dialog__connectors {
    flex-wrap: wrap;
  }

  .workbench-connector {
    flex: 0 0 calc(50% - 4px);
  }
}
</style>

<!-- EP Message 的 options.zIndex 在当前版本无效，靠全局 class 抬层 -->
<style lang="scss">
.el-message.workbench-dialog-message {
  z-index: 4000 !important;
}
</style>
