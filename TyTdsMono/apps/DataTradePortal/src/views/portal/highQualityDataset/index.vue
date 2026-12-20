<!--
  标题：      highQualityDataset/index.vue
  功能：      门户「高质量数据集」静态页
  说明：      严格按蓝湖 1920 稿还原；顶栏/底栏复用门户壳；图资源见 assets/images/highQualityDataset
  当前版本：  1.1
  开发信息：  Created by 郭旭东 on 2026-09-10
  修改记录：
    - 2026-09-10：按蓝湖设计稿落地静态页（Banner / 一站式服务 / 数据集动态 / 数据集统计）
    - 2026-09-10：资源替换为蓝湖官方 slices/svg 导出切图
    - 2026-09-10：四大能力卡交互（悬停描边 / 禁用底色 / 跳转需求大厅与数商大厅）
    - 2026-09-10：一站式服务「流通交易」按环境 SSO 跳转数据交易平台
    - 2026-09-10：数据集动态接入接口结构 mock 数据
    - 2026-09-11：替换 Banner 与下方三模块背景图（heroBanner / sectionBg）
    - 2026-09-11：页面字体对齐平台阿里普惠体 3（--app-font-family）
    - 2026-09-11：Banner 主标题按蓝湖 1920 标注（48px / 行高 88px / 字重 700）
    - 2026-09-11：全页样式按蓝湖半稿×2 标注对齐（字号/行高/颜色/间距）
    - 2026-09-11：对照蓝湖 1920 图层再校准（Banner 1049 / 统计间距 21 / 角标 16 / 字段直出）
    - 2026-09-11：一站式服务标题 28px/700、步骤名 24px/400（按标注稿）
    - 2026-09-11：数据集动态卡片字体按标注（标题 24/#262626，来源 16/#999，描述 14/#404040，角标/日期 16）
    - 2026-09-11：统计卡数字紧跟标签，取消两端拉开
    - 2026-09-11：动态卡底部角标/日期贴齐内边距底边（footer margin-top: auto）
    - 2026-09-11：Banner 第二行标题左缘对齐能力卡（缩进 81px，卡片不动）
    - 2026-09-24：「产品检索」跳转改为交易大厅（修改人：郭旭东）
  修改人：       沈鑫
    -  2026-12-11：一站式服务「产品检索」跳转由交易大厅 /trade-hall 改为数据产品 /data-product
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）
-->
<template>
  <div class="hq-dataset-page">
    <!-- Banner + 四大能力 -->
    <section class="hq-hero" :style="{ backgroundImage: `url(${heroBanner})` }">
      <div class="hq-hero__inner">
        <!-- 主标题：蓝湖 48px / 行高 88px / 字重 700 / 品牌紫 #7c32ae -->
        <h1 class="hq-hero__title">
          <span>建立“逻辑汇聚”的数据集资源目录</span>
          <!-- 第二行左缘对齐能力卡 left:183（相对标题区 left:102，缩进 81） -->
          <span class="hq-hero__title-line2">强化数据要素赋能人工智能创新发展</span>
        </h1>

        <!-- 四大能力卡片 -->
        <div class="hq-feature-grid">
          <div
            v-for="item in featureList"
            :key="item.key"
            class="hq-feature-card"
            :class="{
              'hq-feature-card--link': item.path,
              'hq-feature-card--muted': item.muted
            }"
            @click="handleFeatureClick(item)"
          >
            <img class="hq-feature-card__icon" :src="item.icon" :alt="item.title" />
            <div class="hq-feature-card__body">
              <div class="hq-feature-card__title">{{ item.title }}</div>
              <div class="hq-feature-card__desc">{{ item.desc }}</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 一站式服务 / 数据集动态 / 数据集统计（共用 sectionBg） -->
    <div class="hq-main" :style="{ backgroundImage: `url(${sectionBg})` }">
      <!-- 一站式服务 -->
      <section class="hq-section hq-section--service">
        <div class="hq-section__title">
          <div class="hq-section__en">One‑Stop Service</div>
          <div class="hq-section__zh">一站式服务</div>
        </div>
        <div class="hq-service-flow">
          <template v-for="(item, index) in serviceList" :key="item.key">
            <div class="hq-service-item" :class="{ 'hq-service-item--link': item.clickable }" @click="handleServiceClick(item)">
              <div class="hq-service-item__card">
                <img class="hq-service-item__icon" :src="item.icon" :alt="item.title" />
                <div class="hq-service-item__title">{{ item.title }}</div>
              </div>
            </div>
            <img v-if="index < serviceList.length - 1" class="hq-service-arrow" :src="iconServiceArrow" alt="" />
          </template>
        </div>
      </section>

      <!-- 数据集动态 -->
      <section class="hq-section hq-section--dynamics">
        <div class="hq-section__title hq-section__title--with-more">
          <div class="hq-section__en">Advantage</div>
          <div class="hq-section__zh">数据集动态</div>
          <a class="hq-section__more" href="javascript:;">
            查看更多
            <span class="hq-section__more-arrow">&gt;</span>
          </a>
        </div>
        <div class="hq-dynamics-grid">
          <article v-for="item in dynamicsList" :key="item.proResourceId" class="hq-dynamics-card">
            <h3 class="hq-dynamics-card__title">{{ item.proResourceName }}</h3>
            <div class="hq-dynamics-card__source">
              <img class="hq-dynamics-card__source-icon" :src="iconSource" alt="" />
              <span>来源</span>
              <i class="hq-dynamics-card__source-divider" />
              <span>{{ item.companyName }}</span>
            </div>
            <p class="hq-dynamics-card__desc">{{ item.proResourceDesc }}</p>
            <div class="hq-dynamics-card__footer">
              <div class="hq-dynamics-card__badge" :style="{ backgroundImage: `url(${badgeBg})` }">
                <img :src="iconDownload" alt="" />
                <span>{{ item.views }}</span>
                <img :src="iconHeart" alt="" />
                <span>{{ item.score }}</span>
              </div>
              <div class="hq-dynamics-card__date">{{ (item.launchDate || '').slice(0, 10) }}发布</div>
            </div>
          </article>
        </div>
      </section>

      <!-- 数据集统计 -->
      <section class="hq-section hq-section--stats">
        <div class="hq-section__title">
          <div class="hq-section__en">Statistics</div>
          <div class="hq-section__zh">数据集统计</div>
        </div>
        <div class="hq-stats-row">
          <div v-for="item in statsList" :key="item.key" class="hq-stats-card">
            <img class="hq-stats-card__icon" :src="item.icon" :alt="item.label" />
            <div class="hq-stats-card__label">{{ item.label }}</div>
            <div class="hq-stats-card__value">{{ item.value }}</div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts" name="PortalHighQualityDataset">
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import heroBanner from '@/assets/images/highQualityDataset/heroBanner.jpg';
import sectionBg from '@/assets/images/highQualityDataset/sectionBg.jpg';
import badgeBg from '@/assets/images/highQualityDataset/badgeBg.png';
import iconSupplyPublish from '@/assets/images/highQualityDataset/iconSupplyPublish.svg';
import iconProductSearch from '@/assets/images/highQualityDataset/iconProductSearch.svg';
import iconVoucherApply from '@/assets/images/highQualityDataset/iconVoucherApply.svg';
import iconQualityEval from '@/assets/images/highQualityDataset/iconQualityEval.svg';
import iconConsultPlan from '@/assets/images/highQualityDataset/iconConsultPlan.svg';
import iconBuild from '@/assets/images/highQualityDataset/iconBuild.svg';
import iconTrade from '@/assets/images/highQualityDataset/iconTrade.svg';
import iconCapability from '@/assets/images/highQualityDataset/iconCapability.svg';
import iconScenario from '@/assets/images/highQualityDataset/iconScenario.svg';
import iconFinance from '@/assets/images/highQualityDataset/iconFinance.svg';
import iconServiceArrow from '@/assets/images/highQualityDataset/iconServiceArrow.svg';
import iconStatDataset from '@/assets/images/highQualityDataset/iconStatDataset.svg';
import iconStatDemand from '@/assets/images/highQualityDataset/iconStatDemand.svg';
import iconStatOrg from '@/assets/images/highQualityDataset/iconStatOrg.svg';
import iconSource from '@/assets/images/highQualityDataset/iconSource.svg';
import iconDownload from '@/assets/images/highQualityDataset/iconDownload.svg';
import iconHeart from '@/assets/images/highQualityDataset/iconHeart.svg';
import { jumpToDataTradePlatform } from '@/utils/jumpToDataTradePlatform';
import { DATASET_DYNAMICS_RAW_LIST } from './mockDynamics';

interface FeatureItem {
  key: string;
  title: string;
  desc: string;
  icon: string;
  path?: string;
  muted?: boolean;
}

interface ServiceItem {
  key: string;
  title: string;
  icon: string;
  clickable?: boolean;
}

const router = useRouter();

const featureList: FeatureItem[] = [
  {
    key: 'supply',
    title: '供需发布',
    desc: '发布数据集信息，促进产业生态繁荣',
    icon: iconSupplyPublish,
    path: '/demand-hall'
  },
  {
    key: 'search',
    title: '产品检索',
    desc: '数据产品的检索，精准定位产品信息',
    icon: iconProductSearch,
    path: '/data-product'
  },
  {
    key: 'voucher',
    title: '凭证申领',
    desc: '申领数据集标识凭证，验证数据集真实可信',
    icon: iconVoucherApply,
    muted: true
  },
  {
    key: 'quality',
    title: '质量评测',
    desc: '通过权威机构检测，客观评估数据集价值',
    icon: iconQualityEval,
    muted: true
  }
];

/** 可跳转能力卡点击跳转对应大厅 */
const handleFeatureClick = (item: FeatureItem) => {
  if (!item.path) return;
  router.push(item.path);
};

const serviceList: ServiceItem[] = [
  { key: 'consult', title: '咨询规划', icon: iconConsultPlan },
  { key: 'build', title: '建设打造', icon: iconBuild },
  { key: 'trade', title: '流通交易', icon: iconTrade, clickable: true },
  { key: 'capability', title: '能力测评', icon: iconCapability },
  { key: 'scenario', title: '场景应用', icon: iconScenario },
  { key: 'finance', title: '融资变现', icon: iconFinance }
];

/** 一站式服务：流通交易 → 按环境 SSO 跳转数据交易平台 */
const handleServiceClick = async (item: ServiceItem) => {
  if (item.key !== 'trade') return;
  const result = await jumpToDataTradePlatform();
  if (result === 'need-login') {
    ElMessage.warning('请先登录');
    router.push('/login');
  }
};

/** 首屏 9 条，字段与接口保持一致、不做重命名映射 */
const dynamicsList = DATASET_DYNAMICS_RAW_LIST.slice(0, 9);

const statsList = [
  { key: 'dataset', label: '数据集总数', value: '1,696', icon: iconStatDataset },
  { key: 'demand', label: '需求总数', value: '15', icon: iconStatDemand },
  { key: 'org', label: '机构总数', value: '723', icon: iconStatOrg }
];
</script>

<style lang="scss" scoped>
/* 蓝湖稿面 960（0.5x），实现按 ×2 换算为 1920px 标注 */
.hq-dataset-page {
  width: 100%;
  margin: 0;
  padding: 0;
  background: #ffffff;
  font-family: var(--app-font-family);
}

.hq-hero {
  width: 100%;
  /* 蓝湖 Group 1321314847：1920×1049 */
  height: 1049px;
  box-sizing: border-box;
  background-repeat: no-repeat;
  background-position: center top;
  background-size: cover;
}

.hq-main {
  width: 100%;
  background-repeat: no-repeat;
  background-position: center top;
  background-size: cover;
}

.hq-hero__inner {
  width: 1920px;
  max-width: 100%;
  height: 100%;
  margin: 0 auto;
  /* 标题 top 336-70(顶栏)=266；left 102 */
  padding: 266px 0 0 102px;
  box-sizing: border-box;
  position: relative;
}

.hq-hero__title {
  margin: 0;
  width: 840px;
  display: flex;
  flex-direction: column;
  font-weight: 700;
  font-size: 48px;
  line-height: 88px;
  color: #7c32ae;

  span {
    display: block;
  }

  /* 第二行与能力卡左缘对齐：卡 left 183 - 标题区 left 102 = 81 */
  &-line2 {
    padding-left: 81px;
    box-sizing: border-box;
  }
}

.hq-feature-grid {
  /* 卡片 left 91.5→183；top 305→610-70=540；间距 26/24 */
  position: absolute;
  left: 183px;
  top: 540px;
  display: grid;
  grid-template-columns: 450px 450px;
  gap: 26px 24px;
}

.hq-feature-card {
  display: flex;
  align-items: center;
  gap: 26px;
  box-sizing: border-box;
  width: 450px;
  height: 180px;
  padding: 0 26px;
  border-radius: 16px;
  background: rgba(221, 221, 221, 0.2);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.65);
  transition: border-color 0.2s ease;

  &--link {
    cursor: pointer;
    background: rgba(255, 255, 255, 0.55);

    &:hover {
      border-color: #7c32ae;
    }
  }

  &--muted {
    background: rgba(221, 221, 221, 0.2);
    cursor: default;

    .hq-feature-card__title {
      color: #777777;
    }
  }

  &__icon {
    width: 72px;
    height: 72px;
    flex-shrink: 0;
    object-fit: contain;
  }

  &__body {
    min-width: 0;
    flex: 1;
  }

  &__title {
    font-size: 28px;
    line-height: 42px;
    color: #222222;
    font-weight: 400;
  }

  &__desc {
    /* 标题底 348.5 → 描述顶 351.5，半稿差 3 → ×2 = 6 */
    margin-top: 6px;
    font-size: 16px;
    line-height: 42px;
    color: #999999;
    font-weight: 400;
  }
}

.hq-section {
  width: 100%;
  box-sizing: border-box;

  &--service {
    padding: 72px 0 64px;
    background: transparent;
  }

  &--dynamics {
    padding: 48px 0 64px;
    background: transparent;
  }

  &--stats {
    padding: 48px 0 100px;
    background: transparent;
  }
}

.hq-section__title {
  position: relative;
  width: 1554px;
  max-width: calc(100% - 366px);
  margin: 0 auto 48px;
  text-align: center;

  &--with-more {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
}

.hq-section__en {
  font-size: 14px;
  line-height: 18px;
  color: #000000;
  font-weight: 400;
}

.hq-section__zh {
  margin-top: 2px;
  /* 标注：一站式服务等分区中文标题 28px / 700 */
  font-size: 28px;
  line-height: 32px;
  color: #262626;
  font-weight: 700;
}

.hq-section__more {
  position: absolute;
  right: 0;
  bottom: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  line-height: 25px;
  color: #999999;
  text-decoration: none;
  cursor: pointer;

  &:hover {
    color: #7c32ae;
  }
}

.hq-section__more-arrow {
  font-size: 14px;
}

.hq-service-flow {
  width: 1554px;
  max-width: calc(100% - 366px);
  margin: 0 auto;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.hq-service-item {
  width: 180px;
  display: flex;
  flex-direction: column;
  align-items: center;

  &--link {
    cursor: pointer;
  }

  &__card {
    width: 180px;
    height: 180px;
    border-radius: 16px;
    background: #ffffff;
    box-shadow: 0 8px 24px rgba(124, 50, 174, 0.08);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    padding: 0 8px;
  }

  &__icon {
    width: 64px;
    height: 64px;
    object-fit: contain;
  }

  &__title {
    margin-top: 16px;
    /* 标注：咨询规划等步骤名 24px / 400 */
    font-size: 24px;
    line-height: 36px;
    color: #222222;
    font-weight: 400;
    text-align: center;
    white-space: nowrap;
  }
}

.hq-service-arrow {
  width: 48px;
  height: 20px;
  margin-top: 80px;
  flex-shrink: 0;
  object-fit: contain;
}

.hq-dynamics-grid {
  width: 1554px;
  max-width: calc(100% - 366px);
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(3, 502px);
  gap: 24px;
  justify-content: space-between;
  align-items: start;
}

.hq-dynamics-card {
  box-sizing: border-box;
  width: 502px;
  height: 238px;
  padding: 24px;
  border-radius: 12px;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  position: relative;
  transition: transform 0.25s ease;
  transform-origin: center center;

  &:hover {
    z-index: 2;
    transform: scale(1.01);
  }

  &__title {
    margin: 0;
    /* 标注：24px / #262626 */
    font-size: 24px;
    line-height: 32px;
    color: #262626;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__source {
    margin-top: 11px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    /* 标注：16px / #999999 */
    font-size: 16px;
    line-height: 22px;
    color: #999999;
    font-weight: 400;
  }

  &__source-icon {
    width: 20px;
    height: 20px;
    object-fit: contain;
  }

  /* 蓝湖 Vector 32：来源与机构名之间竖线分隔 */
  &__source-divider {
    display: inline-block;
    width: 1px;
    height: 14px;
    background: #999999;
    flex-shrink: 0;
  }

  &__desc {
    margin: 13px 0 0;
    flex: 1;
    min-height: 0;
    max-height: 44px;
    /* 标注：14px / #404040 */
    font-size: 14px;
    line-height: 22px;
    color: #404040;
    font-weight: 400;
    overflow: hidden;
    text-overflow: ellipsis;
    word-break: break-word;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }

  &__footer {
    /* 贴齐卡片内边距底边 */
    margin-top: auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    /* 蓝湖 Rectangle 34624354：167×36 */
    width: 167px;
    height: 36px;
    margin-left: -24px;
    padding: 0 16px 0 14px;
    box-sizing: border-box;
    background-repeat: no-repeat;
    background-size: 100% 100%;
    /* 标注：16px / #ffffff */
    color: #ffffff;
    font-size: 16px;
    line-height: 18px;
    font-weight: 400;

    img {
      width: 16px;
      height: 16px;
      object-fit: contain;
    }

    span {
      min-width: 10px;
    }
  }

  &__date {
    /* 标注：16px / #404040 */
    font-size: 16px;
    line-height: 22px;
    color: #404040;
    font-weight: 400;
  }
}

.hq-stats-row {
  width: 1554px;
  max-width: calc(100% - 366px);
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(3, 504px);
  /* 半稿卡间距 10.5 → ×2 = 21 */
  gap: 21px;
  justify-content: space-between;
}

.hq-stats-card {
  box-sizing: border-box;
  width: 504px;
  height: 140px;
  padding: 0 40px;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 8px 24px rgba(124, 50, 174, 0.06);
  display: flex;
  align-items: center;

  &__icon {
    width: 72px;
    height: 72px;
    object-fit: contain;
    flex-shrink: 0;
  }

  &__label {
    margin-left: 16px;
    margin-right: 16px;
    flex: none;
    font-size: 16px;
    line-height: 42px;
    color: #999999;
    font-weight: 400;
  }

  &__value {
    font-size: 36px;
    line-height: 36px;
    font-weight: 700;
    color: #7c32ae;
  }
}
</style>
