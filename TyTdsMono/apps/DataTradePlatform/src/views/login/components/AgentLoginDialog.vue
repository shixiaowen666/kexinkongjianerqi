<!--
  标题：         AgentLoginDialog.vue
  功能：         经办人登录身份选择弹窗
  说明：         参照门户 WorkbenchDialog 结构；企业列表取自 loginUserAgentList
  当前版本：     1.1
  创建信息：     Created by Cursor 2026-08-12
  修改记录：
    - 2026-08-12：改为 WorkbenchDialog 同款结构，企业列表用 loginUserAgentList
    - 2026-08-12：下方面板/确认改为移入选项后展示（同工作台连接器）
    - 2026-08-12：补齐弹窗 height 过渡（门户 WorkbenchDialog 同款）
-->
<template>
  <Teleport to="body">
    <Transition name="agent-login-fade">
      <div v-if="modelValue" class="agent-login-mask" @click.self="handleClose">
        <div
          class="agent-login"
          :class="{ 'agent-login--panel-open': showAgentPanel }"
          role="dialog"
          aria-modal="true"
          aria-label="欢迎登录"
        >
          <div class="agent-login__banner" :style="bannerStyle">
            <button type="button" class="agent-login__close" aria-label="关闭" @click="handleClose">
              <svg-icon icon-class="close" class="agent-login__close-icon" />
            </button>
          </div>

          <div class="agent-login__body">
            <h2 class="agent-login__title">欢迎登录</h2>

            <div class="agent-login__cards">
              <button type="button" class="agent-login-card" @click="handleConfirm('personal')">
                <span class="agent-login-card__icon" v-html="gerenIconRaw" />
                <span class="agent-login-card__name">个人登录</span>
                <span class="agent-login-card__arrow" v-html="goRightIconRaw" />
              </button>

              <div
                class="agent-login-card-wrap"
                @mouseenter="handleAgentEnter"
                @mouseleave="handleAgentLeave"
              >
                <button
                  type="button"
                  class="agent-login-card"
                  :class="{ 'is-active': showAgentPanel }"
                  @click.stop
                >
                  <span class="agent-login-card__icon" v-html="jingbanrenIconRaw" />
                  <span class="agent-login-card__name">经办人登录</span>
                  <span class="agent-login-card__arrow" v-html="goRightIconRaw" />
                </button>
              </div>
            </div>

            <div
              v-show="showAgentPanel"
              class="agent-login-panel"
              @mouseenter="handleAgentEnter"
              @mouseleave="handleAgentLeave"
            >
              <div class="agent-login-panel__box">
                <span class="agent-login-panel__arrow" aria-hidden="true" />
                <label
                  v-for="item in companyOptions"
                  :key="String(item.value)"
                  class="agent-login-panel__option"
                >
                  <input v-model="selectedAgentId" type="radio" :value="item.value" />
                  <span class="agent-login-panel__radio" />
                  <span class="agent-login-panel__label">{{ item.label }}</span>
                </label>
                <p v-if="!companyOptions.length" class="agent-login-panel__empty">暂无可选企业</p>
              </div>
              <button
                type="button"
                class="agent-login-panel__confirm"
                :disabled="confirming"
                @click="handleConfirm('agent')"
              >
                {{ confirming ? '登录中...' : '确认' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue';
import type { LoginUserAgentItem } from '@/api/types';
import bannerImg from '@/assets/images/Mask_group.png';
import gerenIconRaw from '@/assets/icons/svg/geren.svg?raw';
import jingbanrenIconRaw from '@/assets/icons/svg/jingbanren.svg?raw';
import goRightIconRaw from '@/assets/icons/svg/goRightIcon.svg?raw';

defineOptions({ name: 'AgentLoginDialog' });

const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
    /** 登录接口 loginUserAgentList */
    companies?: LoginUserAgentItem[];
    confirming?: boolean;
  }>(),
  {
    modelValue: false,
    companies: () => [],
    confirming: false
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (
    e: 'confirm',
    payload: { loginType: 'personal' | 'agent'; agentId?: string | number; company?: LoginUserAgentItem }
  ): void;
  (e: 'close'): void;
}>();

const showAgentPanel = ref(false);
const selectedAgentId = ref<string | number>('');
let leaveTimer: ReturnType<typeof setTimeout> | null = null;

const bannerStyle = {
  backgroundImage: `url(${bannerImg})`,
  backgroundPosition: 'center',
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat'
};

const companyOptions = computed(() =>
  (props.companies || [])
    .map((item) => {
      const value = item.agentId;
      const label = item.companyName || '';
      return { value, label, raw: item };
    })
    .filter((item) => item.label && item.value !== undefined && item.value !== null && item.value !== '')
);

const clearLeaveTimer = () => {
  if (!leaveTimer) return;
  clearTimeout(leaveTimer);
  leaveTimer = null;
};

/** 仅经办人登录：移入展开企业列表与确认（同门户连接器） */
const handleAgentEnter = () => {
  clearLeaveTimer();
  showAgentPanel.value = true;
  // 移入时默认选中第一家企业
  if (selectedAgentId.value === '' || selectedAgentId.value === undefined) {
    selectedAgentId.value = companyOptions.value[0]?.value ?? '';
  }
};

const handleAgentLeave = () => {
  clearLeaveTimer();
  leaveTimer = setTimeout(() => {
    showAgentPanel.value = false;
  }, 120);
};

const handleClose = () => {
  if (props.confirming) return;
  clearLeaveTimer();
  showAgentPanel.value = false;
  emit('update:modelValue', false);
  emit('close');
};

const handleConfirm = (type: 'personal' | 'agent') => {
  if (props.confirming) return;
  if (type === 'agent') {
    if (selectedAgentId.value === '' || selectedAgentId.value === undefined) {
      ElMessage.warning('请选择企业');
      return;
    }
    const company = companyOptions.value.find((item) => item.value === selectedAgentId.value)?.raw;
    emit('confirm', {
      loginType: 'agent',
      agentId: selectedAgentId.value,
      company
    });
    return;
  }
  emit('confirm', { loginType: 'personal' });
};

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.modelValue) {
    handleClose();
  }
};

watch(
  () => [props.modelValue, companyOptions.value] as const,
  ([visible]) => {
    document.body.style.overflow = visible ? 'hidden' : '';
    if (!visible) {
      clearLeaveTimer();
      showAgentPanel.value = false;
      return;
    }
    showAgentPanel.value = false;
    // 默认选中第一家企业
    selectedAgentId.value = companyOptions.value[0]?.value ?? '';
  }
);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  clearLeaveTimer();
  document.body.style.overflow = '';
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<style lang="scss" scoped>
.agent-login-mask {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(0, 0, 0, 0.7);
}

.agent-login {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 560px;
  height: 350px;
  max-width: 100%;
  overflow: hidden;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.16);
  transition: height 0.2s ease;

  &--panel-open {
    height: 455px;
  }
}

.agent-login__banner {
  position: relative;
  flex-shrink: 0;
  height: 160px;
}

.agent-login__close {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  line-height: 1;

  &:hover {
    opacity: 0.88;
  }
}

.agent-login__close-icon {
  width: 24px;
  height: 24px;
}

.agent-login__body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 24px 32px 24px;
}

.agent-login__title {
  margin: 0 0 44px;
  font-weight: 600;
  font-size: 28px;
  color: #000000;
  line-height: 1.4;
  text-align: center;
  transition: margin-bottom 0.2s ease;
}

.agent-login--panel-open .agent-login__title {
  margin-bottom: 24px;
}

.agent-login__cards {
  display: flex;
  gap: 16px;
}

.agent-login-card-wrap {
  flex: 1;
  min-width: 0;
}

.agent-login__cards > .agent-login-card {
  flex: 1;
  min-width: 0;
}

.agent-login-card {
  box-sizing: border-box;
  width: 100%;
  display: flex;
  align-items: center;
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

  &.is-active {
    background: #177fff;
    border-color: #177fff;

    .agent-login-card__name {
      color: #ffffff;
    }

    /* 图标保持原色，不随选中变白 */
    .agent-login-card__arrow :deep(path) {
      stroke: #ffffff;
    }
  }
}

.agent-login-panel {
  margin-top: 16px;
  animation: agent-panel-in 0.2s ease;
}

@keyframes agent-panel-in {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.agent-login-panel__box {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  box-sizing: border-box;
  max-height: 120px;
  min-height: 52px;
  padding: 14px 20px;
  overflow-y: auto;
  border-radius: 8px;
  background: #f5f5f5;
}

.agent-login-panel__arrow {
  position: absolute;
  top: -7px;
  left: 75%;
  width: 14px;
  height: 14px;
  margin-left: -7px;
  background: #f5f5f5;
  transform: rotate(45deg);
}

.agent-login-panel__option {
  display: inline-flex;
  align-items: flex-start;
  gap: 8px;
  cursor: pointer;
  user-select: none;

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  input:checked + .agent-login-panel__radio {
    border-color: #177fff;
    background: #177fff;
    box-shadow: inset 0 0 0 3px #ffffff;
  }
}

.agent-login-panel__radio {
  box-sizing: border-box;
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  margin-top: 2px;
  border: 1.5px solid #177fff;
  border-radius: 50%;
  background: #ffffff;
  transition:
    background 0.15s,
    box-shadow 0.15s;
}

.agent-login-panel__label {
  font-size: 14px;
  color: #333333;
  line-height: 1.4;
  word-break: break-all;
}

.agent-login-panel__empty {
  margin: 0;
  font-size: 14px;
  color: #595959;
  line-height: 22px;
}

.agent-login-panel__confirm {
  display: block;
  width: 100%;
  height: 48px;
  margin-top: 16px;
  margin-bottom: 0;
  border: none;
  border-radius: 8px;
  background: #177fff;
  font-size: 16px;
  font-weight: 500;
  color: #ffffff;
  cursor: pointer;
  transition: opacity 0.2s;

  &:hover:not(:disabled) {
    opacity: 0.9;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.7;
  }
}

.agent-login-fade-enter-active,
.agent-login-fade-leave-active {
  transition: opacity 0.2s ease;

  .agent-login {
    transition: transform 0.2s ease;
  }
}

.agent-login-fade-enter-from,
.agent-login-fade-leave-to {
  opacity: 0;

  .agent-login {
    transform: translateY(-12px);
  }
}

@media (max-width: 768px) {
  .agent-login {
    width: 100%;
    height: auto;
    min-height: 350px;
  }

  .agent-login--panel-open {
    height: auto;
  }

  .agent-login__cards {
    flex-direction: column;
  }
}
</style>
