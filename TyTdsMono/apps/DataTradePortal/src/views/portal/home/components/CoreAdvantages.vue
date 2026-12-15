<template>
  <section class="core-advantages">
    <div class="core-advantages__inner">
      <SectionTitle title="核心优势" subtitle="全方位的数据要素流通服务，助力企业数字化转型" subtitleColor="#999999" />
      <div class="core-advantages__list">
        <div v-for="item in advantageList" :key="item.key" class="advantage-card">
          <div class="advantage-card__icon-wrap">
            <div class="advantage-card__icon advantage-card__icon--default" v-html="item.iconDefault" />
            <div class="advantage-card__icon advantage-card__icon--hover" v-html="item.iconHover" />
          </div>
          <div class="advantage-card__title">{{ item.title }}</div>
          <div class="advantage-card__desc">{{ item.desc }}</div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import dataTradeIconRaw from '@/assets/icons/svg/dataTradeIcon.svg?raw';
import serviceIconRaw from '@/assets/icons/svg/ruleIcon.svg?raw';
import dataProductIconRaw from '@/assets/icons/svg/dataProductIcon.svg?raw';
import aiIconRaw from '@/assets/icons/svg/AiIcon.svg?raw';
import SectionTitle from './SectionTitle.vue';

/** 默认态：浅蓝底 + 蓝色图标 */
const toDefaultIcon = (svg: string) => svg;

/** 悬浮态：蓝底 + 白色图标 */
const toHoverIcon = (svg: string) => {
  return svg
    .replace(/#EDF4FF/gi, '__CIRCLE__')
    .replace(/#177FFF/gi, '#FFFFFF')
    .replace(/__CIRCLE__/g, '#177FFF');
};

const advantageList = [
  {
    key: 'trade',
    title: '数据交易',
    desc: '数据产品挂牌、供需智能匹配、实时撮合交易，提供安全便捷的线上交易服务',
    iconDefault: toDefaultIcon(dataTradeIconRaw),
    iconHover: toHoverIcon(dataTradeIconRaw)
  },
  {
    key: 'compliance',
    title: '合规服务',
    desc: 'DEXC+智能合规审查、数据确权登记、合规评估报告，保障数据流通合法合规',
    iconDefault: toDefaultIcon(serviceIconRaw),
    iconHover: toHoverIcon(serviceIconRaw)
  },
  {
    key: 'asset',
    title: '数据资产',
    desc: '数据资产评估、入表服务、数据信托管理，实现数据资产价值最大化',
    iconDefault: toDefaultIcon(dataProductIconRaw),
    iconHover: toHoverIcon(dataProductIconRaw)
  },
  {
    key: 'ai',
    title: 'AI赋能',
    desc: '高质量训练数据集、模型服务、算力调度，全方位支持AI研发与应用',
    iconDefault: toDefaultIcon(aiIconRaw),
    iconHover: toHoverIcon(aiIconRaw)
  }
];
</script>

<style lang="scss" scoped>
.core-advantages {
  height: 990px;
  box-sizing: border-box;
  padding: 56px 24px 64px;
  background: #ffffff;

  :deep(.section-title) {
    margin-bottom: 0;
  }
}

.core-advantages__inner {
  width: 100%;
  max-width: 1510px;
  margin: 0 auto;
}

.core-advantages__list {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  justify-content: center;
  gap: 47px;
  margin-top: 94px;
}

.advantage-card {
  width: 100%;
  box-sizing: border-box;
  padding: 40px 24px 32px;

  text-align: center;
  cursor: pointer;
  transition:
    box-shadow 0.25s ease,
    transform 0.25s ease,
    background 0.25s ease;

  &:hover {
    background: #ffffff;
    box-shadow: 0 8px 24px rgba(23, 127, 255, 0.12);
    transform: translateY(-4px);
    border-radius: 4px;
    .advantage-card__icon--default {
      opacity: 0;
    }

    .advantage-card__icon--hover {
      opacity: 1;
    }
  }
}

.advantage-card__icon-wrap {
  position: relative;
  width: 116px;
  height: 116px;
  margin: 0 auto;
}

.advantage-card__icon {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.25s ease;

  &--hover {
    opacity: 0;
  }

  :deep(svg) {
    width: 116px;
    height: 116px;
  }
}

.advantage-card__title {
  margin: 56px 0 33px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 34px;
  color: #262626;
  line-height: 36px;
}

.advantage-card__desc {
  text-align: center;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 24px;
  color: #999999;
  line-height: 44px;
}

@media (max-width: 1200px) {
  .core-advantages {
    height: auto;
  }

  .core-advantages__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 992px) {
  .core-advantages__list {
    gap: 24px;
  }

  .advantage-card {
    min-height: 480px;
  }
}

@media (max-width: 576px) {
  .advantage-card {
    min-height: auto;
  }
}
</style>
