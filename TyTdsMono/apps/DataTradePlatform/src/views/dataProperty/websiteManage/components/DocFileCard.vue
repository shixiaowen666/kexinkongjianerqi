<!--
  标题：      协议/模板文件卡片
  功能：      协议管理、模板管理页签共用的文件卡片（已上传/未上传两种形态）
  说明：      已上传：浅蓝卡 + 图标 + 启停开关 + 预览/替换/下载；未上传：白卡 + 上传按钮
  当前版本：  1.1
  创建信息：  Created by CodeBuddy on 2026-09-20
  修改记录：  CodeBuddy - 2026-09-20：按新视觉稿调整卡片配色与底部操作（图标 + 三等分分隔）
             yaolei - 2026-11-11：取消卡片左侧文件 icon
-->
<template>
  <div class="doc-file-card" :class="{ 'is-empty': !file.uploaded }">
    <div class="doc-file-card__head">
      <div class="doc-file-card__info">
        <div class="doc-file-card__name-row">
          <span class="doc-file-card__name">{{ file.name }}</span>
          <span class="doc-file-card__switch">
            <template v-if="file.uploaded">
              <el-switch :model-value="file.enabled" size="small" @change="(value) => emit('toggle', Boolean(value))" />
              <span class="doc-file-card__switch-text" :class="{ 'is-off': !file.enabled }">
                {{ file.enabled ? '已启用' : '未启用' }}
              </span>
            </template>
            <span v-else class="doc-file-card__switch-text is-off">未启用</span>
          </span>
        </div>
        <div class="doc-file-card__tags">
          <span v-for="tag in file.tags" :key="tag.label" class="doc-tag" :class="`doc-tag--${tag.type || 'primary'}`">
            {{ tag.label }}
          </span>
        </div>
      </div>
    </div>
    <el-tooltip :disabled="!descOverflow" :content="file.desc" placement="top" :show-after="300">
      <div ref="descRef" class="doc-file-card__desc">{{ file.desc }}</div>
    </el-tooltip>
    <div v-if="file.uploaded && file.updateName" class="doc-file-card__meta">更新人：{{ file.updateName }}</div>
    <div class="doc-file-card__footer">
      <template v-if="file.uploaded">
        <button type="button" class="doc-file-card__op" @click="emit('preview')">
          <el-icon><View /></el-icon>预览
        </button>
        <button type="button" class="doc-file-card__op" @click="emit('replace')">
          <el-icon><EditPen /></el-icon>替换
        </button>
      </template>
      <template v-else>
        <el-button type="primary" @click="emit('upload')">上传文件</el-button>
        <span class="doc-file-card__upload-tip">{{ file.uploadTip }}</span>
      </template>
    </div>
  </div>
</template>

<script lang="ts" setup name="DocFileCard">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { EditPen, View } from '@element-plus/icons-vue';
import type { DocFileVO } from '@/api/dataProperty/websiteManage/types';

const props = defineProps<{
  /** 文件信息 */
  file: DocFileVO;
}>();

const emit = defineEmits<{
  (e: 'toggle', enabled: boolean): void;
  (e: 'preview'): void;
  (e: 'replace'): void;
  (e: 'upload'): void;
}>();

/** 描述文案是否溢出（单行省略时才启用 tooltip） */
const descRef = ref<HTMLDivElement>();
const descOverflow = ref(false);

const checkDescOverflow = () => {
  const el = descRef.value;
  descOverflow.value = Boolean(el && el.scrollWidth > el.clientWidth);
};

let resizeObserver: ResizeObserver | undefined;
onMounted(() => {
  // desc 由 v-if 控制，需等 DOM 渲染后再测量
  void nextTick(checkDescOverflow);
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(checkDescOverflow);
    watch(
      descRef,
      (el) => {
        resizeObserver?.disconnect();
        if (el) resizeObserver.observe(el);
        checkDescOverflow();
      },
      { immediate: true }
    );
  }
});
onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = undefined;
});
// 内容变化时重新检测
watch(
  () => props.file.desc,
  () => void nextTick(checkDescOverflow)
);
</script>

<style lang="scss" scoped>
.doc-file-card {
  display: flex;
  flex-direction: column;
  padding: 16px;
  border: 1px solid #e3ecf6;
  border-radius: 6px;
  background: linear-gradient(180deg, #e9f0ff 0%, #feffff 100%);
  transition: box-shadow 0.2s;

  &:hover {
    box-shadow: 0 4px 12px rgb(31 77 214 / 10%);
  }

  &.is-empty {
    border: 1px solid #e3ecf6;
    background: #f6f8fc;
  }

  &__head {
    display: flex;
    align-items: flex-start;
    flex: 1;
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__name-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  &__name {
    overflow: hidden;
    color: #000000;
    font-size: 20px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__switch {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  &__switch-text {
    color: #000;
    font-size: 14px;

    &.is-off {
      color: #c0c4cc;
    }
  }

  &__tags {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 8px;
  }

  &__desc {
    overflow: hidden;
    margin-top: 8px;
    color: #404040;
    font-size: 14px;
    line-height: 24px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__meta {
    margin-top: 10px;
    color: #999999;
    font-size: 14px;
  }

  &__footer {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-top: 12px;
    margin-top: 14px;
    border-top: 1px solid #e6eeff;

    .is-empty & {
      border-top-color: #f0f2f5;
    }
  }

  &__op {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 0;
    border: none;
    background: transparent;
    color: #303133;
    font-size: 13px;
    cursor: pointer;

    .el-icon {
      font-size: 14px;
    }

    &:hover {
      color: var(--el-color-primary);
    }

    & + & {
      border-left: 1px solid #e6eeff;
    }
  }

  &__upload-tip {
    color: #999999;
    font-size: 12px;
  }
}

.doc-tag {
  padding: 0 8px;
  border-radius: 3px;
  font-size: 12px;
  line-height: 20px;
  white-space: nowrap;

  &--primary {
    background: #177fff;
    color: #fff;
  }

  &--warning {
    background: #fdf6ec;
    color: #e6a23c;
  }

  &--info {
    background: #f4f4f5;
    color: #909399;
  }
}
</style>
