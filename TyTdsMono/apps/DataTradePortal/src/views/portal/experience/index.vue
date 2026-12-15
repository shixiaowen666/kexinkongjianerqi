<!--
  标题：      index.vue
  功能：      体验中心主页面
  说明：      展示可免费体验的数据产品列表，支持按产品类型筛选
  当前版本：   1.1
  开发信息：   Created by 黄斌斌 2026-08-10
  修改记录：
    2026-08-10  参照交易大厅 Banner，按设计稿实现筛选与产品卡片布局
    2026-08-11  按新设计调整筛选栏与卡片样式布局
-->
<template>
  <div class="experience-center">
    <!-- 顶部 Banner-->
    <section class="experience-center-hero">
      <div class="experience-center-hero__title">体验中心</div>
      <div class="experience-center-hero__subtitle">免费体验各类数据产品，提交反馈帮助我们持续改进</div>
    </section>

    <div class="experience-center__body">
      <div class="experience-center__inner">
        <div class="experience-tabs">
          <button
            v-for="tab in typeTabs"
            :key="tab.value"
            type="button"
            :class="['experience-tabs__item', { 'experience-tabs__item--active': activeType === tab.value }]"
            @click="handleTypeChange(tab.value)"
          >
            {{ tab.label }}
          </button>
        </div>

        <div class="experience-grid">
          <article v-for="item in filteredList" :key="item.id" class="experience-card">
            <span v-if="item.applied" class="experience-card__stamp">
              <span class="experience-card__stamp-text">已申请</span>
            </span>

            <div class="experience-card__title-row">
              <div class="experience-card__title" :title="item.title">{{ item.title }}</div>
              <span class="experience-card__tag">{{ item.typeLabel }}</span>
            </div>

            <p class="experience-card__source">
              <img class="experience-card__source-icon" src="@/assets/images/source.png" alt="来源" />
              <span>来源 | {{ item.provider }}</span>
            </p>

            <p class="experience-card__desc" :title="item.description">{{ item.description }}</p>

            <div class="experience-card__footer">
              <div class="experience-card__meta">
                <span class="experience-card__score">评分：{{ item.scoreText }}分</span>
                <span class="experience-card__users" :style="{ backgroundImage: `url(${RectangleIcon})` }">
                  {{ formatCount(item.experienceCount) }}人体验
                </span>
              </div>
              <button
                type="button"
                :class="['experience-card__action', item.applied ? 'experience-card__action--primary' : 'experience-card__action--link']"
                @click="handleExperience(item)"
              >
                {{ item.applied ? '立即体验' : '申请体验' }}
              </button>
            </div>
          </article>
        </div>

        <el-empty v-if="!filteredList.length" description="暂无可体验产品" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" name="PortalExperience">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { OfficeBuilding } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import RectangleIcon from '@/assets/images/rectangle.png';

const router = useRouter();

/** 产品类型 */
type ExperienceType = 'all' | 'api' | 'dataset' | 'service' | 'report' | 'other';

interface ExperienceItem {
  id: number;
  type: Exclude<ExperienceType, 'all'>;
  typeLabel: string;
  title: string;
  provider: string;
  description: string;
  experienceCount: number;
  /** 评分文案，如 4.8 */
  scoreText: string;
  /** 是否已申请 */
  applied: boolean;
}

const typeTabs: Array<{ label: string; value: ExperienceType }> = [
  { label: '全部', value: 'all' },
  { label: '数据接口', value: 'api' },
  { label: '数据集', value: 'dataset' },
  { label: '数据服务', value: 'service' },
  { label: '数据报告', value: 'report' },
  { label: '其他', value: 'other' }
];

const activeType = ref<ExperienceType>('all');

/** 体验产品列表（静态演示数据，后续对接接口） */
const productList = ref<ExperienceItem[]>([
  {
    id: 1,
    type: 'api',
    typeLabel: '数据接口',
    title: '天气查询API体验',
    provider: '云气象科技',
    description: '实时天气数据查询接口，支持全国3000+城市天气预报与实况查询',
    experienceCount: 1234,
    scoreText: '4.8',
    applied: true
  },
  {
    id: 2,
    type: 'dataset',
    typeLabel: '数据集',
    title: '企业工商信息数据集',
    provider: '企查查数据',
    description:
      '全国企业工商注册信息，包含企业基本信息、股东信息、变更记录等全国企业工商注册信息，包含企业基本信息、股东信息、变更记录等全国企业工商注册信息，包含企业基本信息、股东信息、变更记录等全国企业工商注册信息，包含企业基本信息、股东信息、变更记录等全国企业工商注册信息，包含企业基本信息、股东信息、变更记录等全国企业工商注册信息，包含企业基本信息、股东信息、变更记录等全国企业工商注册信息，包含企业基本信息、股东信息、变更记录等全国企业工商注册信息，包含企业基本信息、股东信息、变更记录等全国企业工商注册信息，包含企业基本信息、股东信息、变更记录等全国企业工商注册信息，包含企业基本信息、股东信息、变更记录等全国企业工商注册信息，包含企业基本信息、股东信息、变更记录等全国企业工商注册信息，包含企业基本信息、股东信息、变更记录等',
    experienceCount: 856,
    scoreText: '4.9',
    applied: false
  },
  {
    id: 3,
    type: 'service',
    typeLabel: '数据服务',
    title: '智能地址解析服务',
    provider: '地图数据科技',
    description: '智能地址标准化与地理编码服务，支持地址纠错、补全、坐标转换',
    experienceCount: 2341,
    scoreText: '4.7',
    applied: false
  },
  {
    id: 4,
    type: 'report',
    typeLabel: '数据报告',
    title: '行业趋势分析报告',
    provider: '数据分析研究院',
    description: '月度行业数据分析报告，涵盖市场规模、竞争格局、发展趋势',
    experienceCount: 567,
    scoreText: '4.6',
    applied: false
  },
  {
    id: 5,
    type: 'api',
    typeLabel: '数据接口',
    title: '身份证核验API',
    provider: '可信身份科技',
    description: '二要素/三要素身份核验接口，毫秒级响应，支持高并发调用场景',
    experienceCount: 1890,
    scoreText: '4.9',
    applied: false
  },
  {
    id: 6,
    type: 'dataset',
    typeLabel: '数据集',
    title: '全国行政区划数据',
    provider: '空间信息中心',
    description: '省市区乡镇四级行政区划编码与边界数据，持续同步官方更新',
    experienceCount: 742,
    scoreText: '4.5',
    applied: false
  },
  {
    id: 7,
    type: 'service',
    typeLabel: '数据服务',
    title: '文本智能分类服务',
    provider: '语知智能',
    description: '基于大模型的文本分类与标签抽取服务，适配多行业语料场景',
    experienceCount: 1120,
    scoreText: '4.8',
    applied: false
  },
  {
    id: 8,
    type: 'report',
    typeLabel: '数据报告',
    title: '消费行为洞察报告',
    provider: '消费洞察实验室',
    description: '基于脱敏交易样本的消费偏好分析报告，支持行业与区域维度',
    experienceCount: 398,
    scoreText: '4.3',
    applied: false
  },
  {
    id: 9,
    type: 'other',
    typeLabel: '其他',
    title: '开放样例数据包',
    provider: '数据流通中心',
    description: '面向教学与演示的脱敏样例数据包，支持快速导入与联调验证',
    experienceCount: 220,
    scoreText: '4.2',
    applied: false
  }
]);

const filteredList = computed(() => {
  if (activeType.value === 'all') return productList.value;
  return productList.value.filter((item) => item.type === activeType.value);
});

const formatCount = (count: number) => count.toLocaleString('en-US');

const handleTypeChange = (type: ExperienceType) => {
  activeType.value = type;
};

const handleExperience = (item: ExperienceItem) => {
  if (!item.applied) {
    ElMessage.info('请先申请体验');
    return;
  }
  if (item.type === 'api') {
    router.push({ name: 'PortalExperienceDataInterface', params: { id: String(item.id) } });
    return;
  }
  if (item.type === 'dataset') {
    router.push({ name: 'PortalExperienceDataSet', params: { id: String(item.id) } });
    return;
  }
  if (item.type === 'report') {
    router.push({ name: 'PortalExperienceDataReport', params: { id: String(item.id) } });
    return;
  }
  ElMessage.info(`即将体验：${item.title}`);
};
</script>

<style src="./index.scss" scoped></style>
