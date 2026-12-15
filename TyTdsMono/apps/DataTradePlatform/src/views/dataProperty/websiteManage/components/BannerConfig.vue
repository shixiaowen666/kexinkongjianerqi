<!--
  标题：      Banner图配置
  功能：      首页/特色专区/新闻中心/公示大厅四类 Banner 的维护（新增、编辑、置顶、删除、启停、拖拽排序）
  说明：      bannerType：1-首页 2-特色专区 3-新闻中心 4-公示大厅；初始化加载当前场景一次，切页签按类型重新拉取
  当前版本：  1.2
  创建信息：  Created by CodeBuddy on 2026-09-20
  修改记录：  CodeBuddy - 2026-09-20：按新视觉稿调整场景按钮组、标题区与卡片交互（hover 操作浮层）
              CodeBuddy - 2026-09-21：对接 /dataTradeWebsite/banners 真实字段（bannerId/bannerType/bannerName/sortNum/status）
              yaolei - 2026-10-23：各场景 Banner 建议尺寸按页签区分
-->
<template>
  <div class="banner-config">
    <div class="banner-config__scene-tabs">
      <button
        v-for="item in sceneTabs"
        :key="item.value"
        type="button"
        class="scene-tab"
        :class="{ 'is-active': activeType === item.value }"
        @click="handleTabClick(item.value)"
      >
        {{ item.label }}
      </button>
    </div>

    <div class="banner-config__head">
      <h3 class="banner-config__title">{{ activeLabel }}</h3>
      <el-button type="primary" icon="Plus" @click="handleAdd">新增banner</el-button>
    </div>
    <p class="banner-config__tip">图片建议尺寸{{ activeSize }}像素，支持 JPG/PNG，单张不超过5MB；拖动卡片可调整展示顺序</p>

    <div v-if="bannerList.length" v-loading="isLoading" class="banner-config__grid">
      <div
        v-for="(item, index) in bannerList"
        :key="item.bannerId"
        class="banner-card"
        draggable="true"
        @dragstart="handleDragStart(index)"
        @dragover.prevent
        @drop="handleDrop(index)"
      >
        <div class="banner-card__cover">
          <img v-if="item.ossIdFileUrl" :src="item.ossIdFileUrl" :alt="item.bannerName" />
          <div v-else class="banner-card__placeholder">
            <span class="banner-card__placeholder-title">{{ item.bannerName }}</span>
            <span class="banner-card__placeholder-sub">把握数据要素时代机遇，共筑可信数据流通生态</span>
          </div>
          <div class="banner-card__actions">
            <el-button size="small" link @click.stop="handleEdit(item)">编辑</el-button>
            <el-button size="small" link @click.stop="handleTop(item)">置顶</el-button>
            <el-button size="small" link @click.stop="handleDelete(item)">删除</el-button>
          </div>
        </div>
        <div class="banner-card__body">
          <div class="banner-card__name-row">
            <span class="banner-card__name" :title="item.bannerName">{{ item.bannerName }}</span>
            <span class="banner-card__sort">排序{{ item.sortNum }}</span>
          </div>
          <div class="banner-card__meta">
            <span>更新于 {{ item.updateTime }}</span>
            <span class="banner-card__switch">
              <el-switch :model-value="item.status === 1" size="small" @change="handleToggle(item)" />
              <span class="banner-card__state">{{ item.status === 1 ? '已启用' : '已停用' }}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
    <el-empty v-else-if="isLoaded" description="暂无banner，点击右上角「新增banner」添加" :image-size="88" />

    <BannerFormDialog ref="formDialogRef" @success="handleFormSuccess" />
  </div>
</template>

<script lang="ts" setup name="BannerConfig">
import { computed, onActivated, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import BannerFormDialog from './BannerFormDialog.vue';
import type { BannerTypeValue, BannerVO } from '@/api/dataProperty/websiteManage/types';
import { changeWebsiteBannerStatus, delWebsiteBanner, listWebsiteBanners, addWebsiteBanner } from '@/api/dataProperty/websiteManage';

const sceneTabs: Array<{ label: string; value: BannerTypeValue; size: string }> = [
  { label: '首页banner', value: 1, size: '1920x1036' },
  { label: '特色专区banner', value: 2, size: '1920x560' },
  { label: '新闻中心banner', value: 3, size: '1920x560' },
  { label: '公示大厅banner', value: 4, size: '1920x560' },
  { label: '小程序banner', value: 5, size: '702x254' }
];

const activeType = ref<BannerTypeValue>(1);
const activeTab = computed(() => sceneTabs.find((item) => item.value === activeType.value));
const activeLabel = computed(() => activeTab.value?.label || '');
const activeSize = computed(() => activeTab.value?.size || '');
const formDialogRef = ref<InstanceType<typeof BannerFormDialog>>();

/** 当前场景的 Banner 列表（切页签时按 bannerType 重新拉取） */
const bannerList = ref<BannerVO[]>([]);
const isLoading = ref(false);
/** 是否完成过一次请求，用于区分「未请求」与「空数据」 */
const isLoaded = ref(false);

/** 从 listWebsiteBanners 结果中安全提取列表，兼容数组 / {rows} 两种返回形式 */
const extractBannerList = (res: unknown): BannerVO[] => {
  if (Array.isArray(res)) return res as BannerVO[];
  if (res && typeof res === 'object' && Array.isArray((res as { data?: unknown[] }).data)) {
    return (res as { data: BannerVO[] }).data;
  }
  return [];
};

/** 加载指定 bannerType 的 Banner 列表 */
const loadBanners = async (type: BannerTypeValue) => {
  isLoading.value = true;
  try {
    const res = await listWebsiteBanners({ bannerType: type });
    bannerList.value = extractBannerList(res);
  } catch (error) {
    console.error('[BannerConfig] 加载 Banner 列表失败:', error);
    ElMessage.error('Banner 列表加载失败');
    bannerList.value = [];
  } finally {
    isLoading.value = false;
    isLoaded.value = true;
  }
};

/** 点击页签：切换场景并按对应 bannerType 重新拉取 */
const handleTabClick = (type: BannerTypeValue) => {
  if (activeType.value === type) return;
  activeType.value = type;
  loadBanners(type);
};

onMounted(() => {
  loadBanners(activeType.value);
});

/** keep-alive 场景下被激活时重新拉取当前场景，保持数据最新 */
onActivated(() => {
  loadBanners(activeType.value);
});

const dragIndex = ref(-1);

const handleDragStart = (index: number) => {
  dragIndex.value = index;
};

/** 按当前列表顺序重排 sortNum 并逐条持久化 */
const persistSort = async () => {
  const list = bannerList.value;
  list.forEach((item, i) => {
    item.sortNum = i + 1;
  });
  try {
    await Promise.all(
      list.map((item) =>
        addWebsiteBanner({
          bannerId: item.bannerId,
          bannerType: item.bannerType,
          bannerName: item.bannerName,
          sortNum: item.sortNum,
          status: item.status,
          ossId: item.ossId
        })
      )
    );
    ElMessage.success('排序已保存');
  } catch (error) {
    console.error('[BannerConfig] 保存排序失败:', error);
    ElMessage.error('排序保存失败，已恢复');
    await loadBanners(activeType.value);
  }
};

/** 拖拽放置后交换位置并持久化排序 */
const handleDrop = async (index: number) => {
  const from = dragIndex.value;
  dragIndex.value = -1;
  if (from < 0 || from === index) return;
  const list = bannerList.value;
  const [moved] = list.splice(from, 1);
  list.splice(index, 0, moved);
  await persistSort();
};

const handleAdd = () => {
  formDialogRef.value?.open(activeType.value);
};

/** 编辑当前 Banner：传入 row（含 bannerId）即进入编辑态 */
const handleEdit = (row: BannerVO) => {
  formDialogRef.value?.open(activeType.value, row);
};

/** 置顶：将该项移动到列表首位并持久化排序 */
const handleTop = (row: BannerVO) => {
  const list = bannerList.value;
  const index = list.findIndex((item) => item.bannerId === row.bannerId);
  if (index <= 0) return;
  const [moved] = list.splice(index, 1);
  list.unshift(moved);
  persistSort();
};

/** 删除：二次确认后调用删除接口并刷新列表 */
const handleDelete = async (row: BannerVO) => {
  try {
    await ElMessageBox.confirm(`确定删除 Banner「${row.bannerName}」吗？`, '提示', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    });
  } catch {
    return;
  }
  try {
    await delWebsiteBanner(row.bannerId);
    ElMessage.success('删除成功');
    loadBanners(activeType.value);
  } catch (error) {
    console.error('[BannerConfig] 删除 Banner 失败:', error);
    ElMessage.error('删除失败');
  }
};

const handleFormSuccess = () => {
  loadBanners(activeType.value);
};

/** 启停切换：乐观更新 + 请求失败回滚 */
const handleToggle = async (row: BannerVO) => {
  const prevStatus = row.status;
  const nextStatus: 0 | 1 = prevStatus === 1 ? 0 : 1;
  try {
    await changeWebsiteBannerStatus({ bannerId: row.bannerId, status: nextStatus });
    row.status = nextStatus;
    ElMessage.success(nextStatus === 1 ? `「${row.bannerName}」已启用` : `「${row.bannerName}」已停用`);
  } catch (error) {
    console.error('[BannerConfig] 切换启用状态失败:', error);
    ElMessage.error('状态切换失败');
    row.status = prevStatus;
  }
};
</script>

<style lang="scss" scoped>
.banner-config {
  padding-top: 16px;

  &__scene-tabs {
    display: inline-flex;
    align-items: center;
    padding: 6px;
    border-radius: 8px;
    background: #f1f3f7;
    margin-bottom: 20px;
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 4px;
  }

  &__title {
    margin: 0;
    color: #000000;
    font-size: 27px;
    font-weight: 800;
  }

  &__tip {
    margin: 0 0 16px;
    color: #999999;
    font-size: 14px;
    line-height: 24px;
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;

    @media (max-width: 1400px) {
      grid-template-columns: repeat(3, 1fr);
    }

    @media (max-width: 1100px) {
      grid-template-columns: repeat(2, 1fr);
    }

    @media (max-width: 768px) {
      grid-template-columns: 1fr;
    }
  }
}

.scene-tab {
  padding: 6px 12px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: #303133;
  font-size: 15px;
  line-height: 20px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    color: var(--el-color-primary);
  }

  &.is-active {
    background: var(--el-color-primary);
    color: #fff;
  }
}

.banner-card {
  overflow: hidden;
  border-radius: 6px;
  background: #fff;
  cursor: grab;

  &:active {
    cursor: grabbing;
  }

  &__cover {
    position: relative;
    aspect-ratio: 1920 / 1036;
    overflow: hidden;
    background: #f5f7fa;

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  /* 悬停图片时右下角显示操作按钮 */
  &__actions {
    position: absolute;
    right: 8px;
    bottom: 8px;
    z-index: 2;
    display: flex;
    gap: 8px;
    opacity: 0;
    visibility: hidden;
    transform: translateY(4px);
    transition: all 0.2s;

    :deep(.el-button.is-link) {
      margin-left: 0;
      color: #fff;
      font-size: 14px;
    }
  }

  &:hover &__actions {
    opacity: 1;
    visibility: visible;
    transform: translateY(0);
  }

  &__placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 100%;
    padding: 0 16px;
    background: linear-gradient(rgba(20, 60, 160, 0.55), rgba(20, 60, 160, 0.55)), linear-gradient(135deg, #3d7eff 0%, #1e4fd6 100%);
    color: #fff;
    text-align: center;
  }

  &__placeholder-title {
    font-size: 16px;
    font-weight: 600;
  }

  &__placeholder-sub {
    font-size: 11px;
    opacity: 0.75;
  }

  &__body {
    padding: 10px 12px 12px;
  }

  &__name-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  &__name {
    overflow: hidden;
    color: #262626;
    font-size: 16px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__sort {
    flex-shrink: 0;
    padding: 1px 8px;
    border-radius: 3px;
    background: #f1f1f1;
    color: #000000;
    font-size: 12px;
  }

  &__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 8px;
    color: #999999;
    font-size: 12px;
  }

  &__switch {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  &__state {
    color: var(--el-color-primary);

    .el-switch:not(.is-checked) + & {
      color: #000000;
    }
  }
}
</style>
