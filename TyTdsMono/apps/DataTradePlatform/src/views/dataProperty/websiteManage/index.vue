<!--
  标题：      网站信息管理
  功能：      统一管理门户 Banner 图、底部信息、协议文件与业务模板
  说明：      顶部提示条 + 文字型页签（banner图配置 / 信息配置 / 协议管理 / 模板管理）
  当前版本：  1.1
  创建信息：  Created by CodeBuddy on 2026-09-20
  修改记录：  CodeBuddy - 2026-09-20：按新视觉稿调整页头与页签样式
-->
<template>
  <div class="list-page website-manage">
    <div class="website-manage__notice">
      <el-icon class="website-manage__notice-icon"><InfoFilled /></el-icon>
      <span>统一管理门户Banner图、底部信息、协议文件与业务模板，配置保存后同步发布至对应门户页面</span>
    </div>

    <div class="website-manage__body">
      <el-tabs v-model="activeTab" class="website-manage__tabs">
        <el-tab-pane v-for="tab in tabList" :key="tab.key" :label="tab.label" :name="tab.key" />
      </el-tabs>

      <BannerConfig v-if="activeTab === 'banner'" />
      <InfoConfig v-else-if="activeTab === 'info'" />
      <AgreementManage v-else-if="activeTab === 'agreement'" />
      <TemplateManage v-else />
    </div>
  </div>
</template>

<script lang="ts" setup name="DataPropertyWebsiteManage">
import { ref } from 'vue';
import { InfoFilled } from '@element-plus/icons-vue';
import BannerConfig from './components/BannerConfig.vue';
import InfoConfig from './components/InfoConfig.vue';
import AgreementManage from './components/AgreementManage.vue';
import TemplateManage from './components/TemplateManage.vue';

type TabKey = 'banner' | 'info' | 'agreement' | 'template';

const tabList: Array<{ label: string; key: TabKey }> = [
  { label: 'banner图配置', key: 'banner' },
  { label: '信息配置', key: 'info' },
  { label: '协议管理', key: 'agreement' },
  { label: '模板管理', key: 'template' }
];

const activeTab = ref<TabKey>('banner');
</script>

<style lang="scss" scoped>
.website-manage {
  &__notice {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 16px 24px;
    margin-bottom: 12px;
    border-radius: 8px;
    background: #ffffff;
    color: #303133;
    font-size: 13px;
    line-height: 20px;
  }

  &__notice-icon {
    flex-shrink: 0;
    color: var(--el-color-primary);
    font-size: 16px;
  }

  &__body {
    padding: 0 16px 20px;
    background: #fff;
    border-radius: 8px;
    flex: 1;
  }

  &__tabs {
    :deep(.el-tabs__header) {
      margin-bottom: 0;
    }

    :deep(.el-tabs__nav-wrap::after) {
      height: 1px;
      background: #f0f2f5;
    }

    :deep(.el-tabs__item) {
      height: 44px;
      color: #909399;
      font-size: 16px;

      &.is-active {
        color: var(--el-color-primary);
        font-weight: 600;
      }
    }
  }
}
</style>
