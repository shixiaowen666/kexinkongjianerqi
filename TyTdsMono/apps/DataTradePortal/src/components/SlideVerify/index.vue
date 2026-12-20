<!--
  标题：         SlideVerify.vue
  功能：         滑块验证码
  说明：
  当前版本：     1.0
  创建信息：     Created by 纪计伟 2026-06-29
  修改记录：
  修改人：        曹奇虎
    -  2026-06-30：优化滑块验证码代码调整
  修改人：       沈鑫
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）；浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）
 -->
<template>
  <el-dialog
    v-model="visible"
    width="360px"
    align-center
    append-to-body
    :show-close="false"
    :close-on-click-modal="false"
    class="puzzle-verify-dialog"
    @closed="handleClosed"
  >
    <div class="puzzle-verify">
      <div class="puzzle-verify-header">
        <div>
          <div class="puzzle-verify-title">安全验证</div>
          <div class="puzzle-verify-subtitle">拖动滑块完成验证</div>
        </div>
        <button type="button" class="puzzle-verify-close" aria-label="close" @click="visible = false">
          <el-icon><Close /></el-icon>
        </button>
      </div>

      <div ref="imageRef" class="puzzle-verify-image" :style="{ width: `${PUZZLE_WIDTH}px`, maxWidth: '100%', height: `${PUZZLE_HEIGHT}px` }">
        <button type="button" class="puzzle-verify-refresh" @click="refreshCaptcha">
          <el-icon><RefreshRight /></el-icon>
          <span>{{ refreshText }}</span>
        </button>
        <img v-if="captchaData" :src="captchaData.bgImage" class="puzzle-bg" :width="PUZZLE_WIDTH" :height="PUZZLE_HEIGHT" alt="captcha background" />
        <img
          v-if="captchaData"
          :src="captchaData.blockImage"
          class="puzzle-block"
          :class="{ fail: isFail, success: isSuccess }"
          :style="{
            width: `${blockDisplaySize}px`,
            height: `${blockDisplaySize}px`,
            transform: `translate(${blockOffsetX}px, ${blockOffsetY}px)`
          }"
          alt="captcha block"
        />
        <div v-if="loading" class="puzzle-loading">{{ loadingText }}</div>
      </div>

      <div
        ref="trackRef"
        class="puzzle-verify-track"
        :style="{ width: `${PUZZLE_WIDTH}px`, maxWidth: '100%' }"
        :class="{ success: isSuccess, fail: isFail }"
      >
        <span v-show="!isSuccess && !isDragging" class="puzzle-verify-tip">{{ tipText }}</span>
        <span v-show="isSuccess" class="puzzle-verify-tip success-text">{{ successText }}</span>
        <div class="puzzle-verify-progress" :style="{ width: `${progressWidth}px` }" />
        <div
          class="puzzle-verify-handle"
          :class="{ dragging: isDragging, success: isSuccess, fail: isFail }"
          :style="{ transform: `translateX(${offsetX}px)` }"
          @mousedown="onDragStart"
          @touchstart.prevent="onDragStart"
        >
          <el-icon v-if="isSuccess"><Check /></el-icon>
          <el-icon v-else><DArrowRight /></el-icon>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { Check, Close, DArrowRight, RefreshRight } from '@element-plus/icons-vue';
import { useI18n } from 'vue-i18n';
import {
  createPuzzleCaptcha,
  getBlockOffsetX,
  PUZZLE_HEIGHT,
  PUZZLE_WIDTH,
  verifyPuzzleOffset,
  type PuzzleCaptchaResult
} from '@/utils/puzzleCaptcha';

const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  success: [payload: { offsetX: number; targetX: number }];
}>();

const { t } = useI18n();

const refreshText = computed(() => t('slideVerify.refresh'));
const tipText = computed(() => t('slideVerify.tip'));
const successText = computed(() => t('slideVerify.success'));
const loadingText = computed(() => t('slideVerify.loading'));

const HANDLE_SIZE = 44;
const BLOCK_VERTICAL_OFFSET = 4;

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const trackRef = ref<HTMLElement>();
const imageRef = ref<HTMLElement>();
const captchaData = ref<PuzzleCaptchaResult | null>(null);
const loading = ref(false);
const offsetX = ref(0);
const isDragging = ref(false);
const isSuccess = ref(false);
const isFail = ref(false);
const maxOffset = ref(0);
const displayWidth = ref(PUZZLE_WIDTH);

const scale = computed(() => displayWidth.value / PUZZLE_WIDTH);
const blockDisplaySize = computed(() => (captchaData.value?.pieceSize ?? 0) * scale.value);
const maxBlockOffset = computed(() => Math.max(displayWidth.value - blockDisplaySize.value, 0));

const progressWidth = computed(() => offsetX.value + HANDLE_SIZE - 3);

const blockOffsetX = computed(() => {
  if (!captchaData.value || maxOffset.value <= 0) {
    return 0;
  }
  return getBlockOffsetX(offsetX.value, maxOffset.value, maxBlockOffset.value);
});

const blockOffsetY = computed(() => {
  if (!captchaData.value) {
    return 0;
  }
  return (captchaData.value.targetY - captchaData.value.pieceSize / 2) * scale.value + BLOCK_VERTICAL_OFFSET;
});

let removeDragListeners: (() => void) | null = null;

const updateLayout = () => {
  displayWidth.value = imageRef.value?.clientWidth || PUZZLE_WIDTH;
  maxOffset.value = Math.max(displayWidth.value - HANDLE_SIZE, 0);
};

const resetSlider = () => {
  removeDragListeners?.();
  removeDragListeners = null;
  offsetX.value = 0;
  isDragging.value = false;
  isSuccess.value = false;
  isFail.value = false;
};

const refreshCaptcha = async () => {
  resetSlider();
  loading.value = true;
  try {
    captchaData.value = await createPuzzleCaptcha();
    await nextTick();
    updateLayout();
  } finally {
    loading.value = false;
  }
};

const handleClosed = () => {
  resetSlider();
  captchaData.value = null;
};

const onDragStart = (event: MouseEvent | TouchEvent) => {
  if (!captchaData.value || isSuccess.value || loading.value) {
    return;
  }

  isFail.value = false;
  updateLayout();
  isDragging.value = true;

  const startX = 'touches' in event ? event.touches[0].clientX : event.clientX;
  const startOffset = offsetX.value;

  const onMove = (moveEvent: MouseEvent | TouchEvent) => {
    const clientX = 'touches' in moveEvent ? moveEvent.touches[0].clientX : moveEvent.clientX;
    offsetX.value = Math.min(Math.max(startOffset + clientX - startX, 0), maxOffset.value);
  };

  const onEnd = () => {
    isDragging.value = false;
    removeDragListeners?.();
    removeDragListeners = null;

    const data = captchaData.value;
    if (!data) {
      return;
    }

    const currentBlockOffset = getBlockOffsetX(offsetX.value, maxOffset.value, maxBlockOffset.value);
    if (verifyPuzzleOffset(currentBlockOffset, data.targetX, data.pieceSize, displayWidth.value)) {
      isSuccess.value = true;
      window.setTimeout(() => {
        emit('success', { offsetX: currentBlockOffset, targetX: data.targetX });
        visible.value = false;
      }, 350);
      return;
    }

    isFail.value = true;
    window.setTimeout(() => {
      offsetX.value = 0;
      isFail.value = false;
    }, 450);
  };

  removeDragListeners = () => {
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onEnd);
    document.removeEventListener('touchmove', onMove);
    document.removeEventListener('touchend', onEnd);
  };

  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onEnd);
  document.addEventListener('touchmove', onMove, { passive: false });
  document.addEventListener('touchend', onEnd);
};

watch(
  () => props.modelValue,
  (value) => {
    if (value) {
      refreshCaptcha();
    }
  }
);

onMounted(() => {
  window.addEventListener('resize', updateLayout);
});

onUnmounted(() => {
  removeDragListeners?.();
  window.removeEventListener('resize', updateLayout);
});
</script>

<style lang="scss" scoped>
.puzzle-verify {
  padding: 2px 2px 4px;
}

.puzzle-verify-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 14px;
}

.puzzle-verify-title {
  font-size: 16px;
  line-height: 22px;
  font-weight: 500;
  color: #1f2d3d;
}

.puzzle-verify-subtitle {
  margin-top: 4px;
  font-size: 12px;
  line-height: 18px;
  color: #8a96a8;
}

.puzzle-verify-refresh {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 9px;
  border: 1px solid rgba(124, 50, 174, 0.18);
  border-radius: 13px;
  background: rgba(255, 255, 255, 0.86);
  color: #7c32ae;
  font-size: 12px;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(124, 50, 174, 0.12);

  &:hover {
    background: #ffffff;
    border-color: rgba(124, 50, 174, 0.36);
  }
}

.puzzle-verify-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  background: #f5f7fb;
  color: #8a96a8;
  cursor: pointer;
  padding: 0;

  &:hover {
    color: #7c32ae;
    background: #f5f0fd;
  }
}

.puzzle-verify-image {
  position: relative;
  margin: 0 auto;
  border-radius: 8px;
  overflow: hidden;
  background: #f5f0fd;
  box-shadow: inset 0 0 0 1px rgba(124, 50, 174, 0.08);
}

.puzzle-bg {
  display: block;
  width: 100%;
  height: 100%;
  user-select: none;
  pointer-events: none;
}

.puzzle-block {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 2;
  user-select: none;
  pointer-events: none;
  filter: drop-shadow(0 4px 10px rgba(124, 50, 174, 0.24));
  will-change: transform;

  &.fail {
    animation: block-shake 0.35s ease;
  }
}

.puzzle-loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.78);
  color: #667085;
  font-size: 13px;
}

.puzzle-verify-track {
  position: relative;
  height: 44px;
  margin: 14px auto 0;
  border-radius: 22px;
  background: #f8f5fe;
  border: 1px solid #e9dcf4;
  overflow: hidden;
  user-select: none;

  &.success {
    border-color: #95de64;
    background: #f6ffed;
  }

  &.fail {
    animation: shake 0.35s ease;
  }
}

.puzzle-verify-tip {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #8a96a8;
  font-size: 13px;
  pointer-events: none;
  z-index: 1;

  &.success-text {
    color: #52c41a;
  }
}

.puzzle-verify-progress {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  background: linear-gradient(90deg, #e9dcf4 0%, #dcc7ec 100%);
  pointer-events: none;
}

.puzzle-verify-handle {
  position: absolute;
  top: 3px;
  left: 3px;
  z-index: 2;
  width: 38px;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  background: linear-gradient(135deg, #7c32ae 0%, #b084ce 100%);
  border-radius: 50%;
  box-shadow: 0 6px 14px rgba(124, 50, 174, 0.3);
  cursor: grab;

  &.dragging {
    cursor: grabbing;
  }

  &.success {
    background: #52c41a;
  }

  &.fail {
    background: #f56c6c;
  }
}

@keyframes shake {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-4px);
  }
  75% {
    transform: translateX(4px);
  }
}

@keyframes block-shake {
  0%,
  100% {
    margin-left: 0;
  }
  25% {
    margin-left: -4px;
  }
  75% {
    margin-left: 4px;
  }
}
</style>

<style lang="scss">
.puzzle-verify-dialog {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 18px 48px rgba(15, 35, 70, 0.18);

  .el-dialog__header {
    display: none;
  }

  .el-dialog__body {
    padding: 20px 24px 24px;
  }
}
</style>
