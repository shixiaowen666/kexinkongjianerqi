<!--
  标题：         noticeDetail.vue
  功能：         系统公告详情
  说明：         首页新闻动态、党建、系统公告详情共用；页脚写系统公告，底部无 PortalFooter
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-06-30
  修改记录：
  修改人：        李杰
    -  2026-06-30：[修改内容]
  - 2026-10-29：按设计稿改白底详情，面包屑、灰栏、正文字号对齐标注；无 banner
 -->
<template>
  <div class="notice-detail-page">
    <article class="notice-detail">
      <nav class="notice-detail__crumb" aria-label="面包屑">
        <span class="notice-detail__crumb-label">当前位置：</span>
        <router-link class="notice-detail__crumb-link" to="/portal/home">首页</router-link>
        <span class="notice-detail__crumb-split">></span>
        <router-link class="notice-detail__crumb-link" to="/portal/notice">系统公告</router-link>
        <span class="notice-detail__crumb-split">></span>
        <span class="notice-detail__crumb-current">正文</span>
      </nav>
      <div class="notice-detail__line"></div>

      <div v-if="detailLoading" class="notice-detail__loading">加载中...</div>
      <template v-else>
        <h1 class="notice-detail__title">{{ detailInfo.title }}</h1>
        <div class="notice-detail__meta">
          <div class="notice-detail__meta-row">
            <span>发布日期：{{ detailInfo.publishDate }}</span>
            <span>来源：{{ detailInfo.source }}</span>
            <span>编辑：{{ detailInfo.editor }}</span>
          </div>
          <div class="notice-detail__meta-row">
            <span>文字：{{ detailInfo.writer }}</span>
            <span>摄影：{{ detailInfo.photographer }}</span>
          </div>
        </div>
        <div class="notice-detail__body" v-html="detailInfo.contentHtml"></div>
      </template>
    </article>
  </div>
</template>

<script setup lang="ts" name="PortalNoticeDetail">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

/** 详情展示字段 */
interface NoticeDetailInfo {
  title: string;
  publishDate: string;
  source: string;
  editor: string;
  writer: string;
  photographer: string;
  contentHtml: string;
}

const route = useRoute();
const detailLoading = ref(false);

/** 正文段落，按设计稿示意内容 */
const BODY_PARAGRAPHS = [
  '数据资源作为重要生产要素，蕴藏了巨大的价值，被认为是21世纪的“黄金”“石油”。如何推动数据有序流通交易？建立高效规范数据交易平台是重要环节。近日，经省政府同意，山西数据交易中心揭牌成立，标志着我省在数据要素市场化配置改革道路上迈出重要一步。',
  '据统计，2023年我省数字经济规模为6418亿元，同比增长12.8%，增速位居全国前列，海量数据和丰富场景优势潜力亟待释放。山西数据交易中心作为全省唯一持牌数据交易机构，如何运营？如何进行数据交易？如何确保交易安全？如何不断繁荣数商生态？记者日前就此进行了采访。',
  '登记数据产品8个；上架数据产品146个，覆盖能源、金融、算力、气象、人工智能、交通、地理时空7个专区，涉及30多个行业场景；累计发展数据服务商103家……1月6日，在山西数据交易中心多媒体展厅，大屏实时显示着平台产品上架与需求发布、数据产品流通交易、会员认证等情况。',
  '“平台集主体认证、产品登记、合规审查、交易撮合、交易结算、交易仲裁、交易评价等各项服务于一体，广大数商可在线进行注册认证、数据产品登记、数据产品上架、需求发布等业务。”山西数据交易中心业务负责人栾强介绍，平台整合了多方资源，企业可以根据实际需求在此进行资源匹配。'
];

const BODY_SECTIONS = [
  {
    heading: '线上平台打通交易流程',
    paragraphs: [
      '山西数据交易中心正式挂牌后，将按照“1234”思路持续完善建设，一个目标是打造山西区域特色明显、优势产业显著领先的国内一流差异化平台，两个核心功能是聚焦数据价值的发现、释放和数据使用价值的应用、开发，循着数据产品化、数据资产化和数据资本化三个节点，构建数据资产运营、数据交易、数字信用金融服务、数据产业创新孵化四大平台。',
      '“企业间直接进行数据交易，可能存在潜在的风险，而由政府主导的数据交易中心为数据需求方和数据供应方搭建了数据交易的平台，提供了供需对接机制，让企业进行数据交易更放心。”山西风行测控股份有限公司负责人说。'
    ]
  },
  {
    heading: '多重保障 确保交易无忧',
    paragraphs: [
      '数据流通安全稳定是数据交易中心发展的生命线。山西数据交易中心将建立数据流通交易规则体系视为稳定运行的根本，现已制定数据交易管理办法、安全合规规范等机制，为数据交易保驾护航。',
      '围绕数据交易流通全周期、全环节，中心构建了数据、资金、交易立体化防护体系，确保核心网络和系统的安全稳定运行。'
    ]
  }
];

/** 将段落拼成详情 HTML，小标题居中 */
const buildContentHtml = () => {
  const intro = BODY_PARAGRAPHS.map((text) => `<p>${text}</p>`).join('');
  const sections = BODY_SECTIONS.map((section) => {
    const paras = section.paragraphs.map((text) => `<p>${text}</p>`).join('');
    return `<h2>${section.heading}</h2>${paras}`;
  }).join('');
  return intro + sections;
};

const detailInfo = ref<NoticeDetailInfo>({
  title: '推动数据有序流通交易--看山西数据交易中心如何构建规范高效数据交易体系',
  publishDate: '2026-05-21',
  source: '太原',
  editor: '孙琦',
  writer: '凤佳琪',
  photographer: '郭建',
  contentHtml: buildContentHtml()
});

/** 路由上的详情 id，首页新闻 / 党建 / 公告列表共用 */
const detailId = computed(() => {
  const raw = route.query.id;
  return Array.isArray(raw) ? raw[0] : raw;
});

/** 按 id 拉取详情；暂无接口时沿用示意文案 */
const fetchDetail = async () => {
  detailLoading.value = true;
  try {
    if (detailId.value) {
      // 后续接入公告详情接口时在此替换
      detailInfo.value = {
        ...detailInfo.value,
        title: detailInfo.value.title
      };
    }
  } finally {
    detailLoading.value = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

onMounted(() => {
  fetchDetail();
});

watch(detailId, () => {
  fetchDetail();
});
</script>

<style lang="scss" scoped>
.notice-detail-page {
  box-sizing: border-box;
  min-height: calc(100vh - 78px);
  padding: 28px 0 80px;
  background: #f5f7fb;
}

.notice-detail {
  box-sizing: border-box;
  width: 1500px;
  min-height: 2896px;
  margin: 0 auto;
  padding: 35px 57px 80px;
  background: #ffffff;
}

.notice-detail__crumb {
  display: flex;
  align-items: center;
  height: 26px;
  color: #3d3d3d;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 18px;
  font-weight: 400;
  line-height: 25.2px;
}

.notice-detail__crumb-label,
.notice-detail__crumb-current {
  color: #3d3d3d;
}

.notice-detail__crumb-link {
  color: #3d3d3d;
  text-decoration: none;

  &:hover {
    color: #7225a6;
  }
}

.notice-detail__crumb-split {
  margin: 0 10px;
  color: #c0c4cc;
}

.notice-detail__line {
  width: 100%;
  height: 1px;
  margin: 16px 0 0;
  background: #d8d8d8;
}

.notice-detail__loading {
  padding: 80px 0;
  color: #999999;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  text-align: center;
}

.notice-detail__title {
  width: 1202px;
  margin: 58px auto 0;
  color: #3d3d3d;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 36px;
  font-weight: 500;
  line-height: 50.4px;
  text-align: center;
}

.notice-detail__meta {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 1386px;
  height: 90px;
  margin: 40px auto 0;
  background: #f7f7f7;
}

.notice-detail__meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 36px;
  height: 44px;
  color: #3d3d3d;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: 400;
  line-height: 44px;
}

.notice-detail__body {
  width: 1386px;
  margin: 36px auto 0;
  color: #3d3d3d;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 24px;
  font-weight: 400;
  line-height: 44px;

  :deep(p) {
    margin: 0 0 16px;
    text-indent: 2em;
  }

  :deep(p:last-child) {
    margin-bottom: 0;
  }

  :deep(h2) {
    margin: 36px 0 16px;
    color: #3d3d3d;
    font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
    font-size: 24px;
    font-weight: 700;
    line-height: 44px;
    text-align: center;
    text-indent: 0;
  }
}
</style>
