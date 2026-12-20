<!--
  标题：      index.vue
  功能：      体验中心 - 数据报告详情页
  说明：      展示报告参数、返回示例、在线生成预览与体验反馈
  当前版本：   1.0
  开发信息：   Created by 黄斌斌 2026-08-10
  修改记录：
    2026-08-10  按设计稿实现数据报告体验详情页
  修改人：       沈鑫
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）
-->
<template>
  <div class="data-report">
    <div class="data-report__inner">
      <div class="page-nav">
        <button type="button" class="page-nav__back" @click="handleBack">
          <el-icon><ArrowLeft /></el-icon>
          <span>返回体验中心</span>
        </button>
        <div class="page-nav__breadcrumb">
          <span class="page-nav__link" @click="handleBack">体验中心</span>
          <span class="page-nav__sep">/</span>
          <span class="page-nav__current">{{ detail.title }}</span>
        </div>
      </div>

      <!-- 头部信息 -->
      <section class="hero-card">
        <div class="hero-card__main">
          <div class="hero-card__title-row">
            <h1 class="hero-card__title">{{ detail.title }}</h1>
            <span class="hero-card__tag">数据报告</span>
          </div>
          <p class="hero-card__provider">{{ detail.provider }}</p>
          <p class="hero-card__desc">{{ detail.description }}</p>
        </div>
        <div class="hero-card__quota">
          <el-icon class="hero-card__quota-clock"><Clock /></el-icon>
          <span>体验额度 {{ detail.quota }}</span>
          <el-tooltip content="每日免费体验额度，超出后需次日重置" placement="top">
            <el-icon class="hero-card__quota-icon"><InfoFilled /></el-icon>
          </el-tooltip>
        </div>
      </section>

      <!-- 统计 -->
      <section class="stat-row">
        <article v-for="item in statList" :key="item.label" class="stat-card">
          <div class="stat-card__value">{{ item.value }}</div>
          <div class="stat-card__label">{{ item.label }}</div>
        </article>
      </section>

      <!-- 报告信息 + 预览 -->
      <section class="main-grid">
        <article class="panel-card">
          <h2 class="panel-card__title">数据报告信息</h2>

          <h3 class="panel-card__subtitle">请求参数</h3>
          <div class="param-list">
            <div v-for="param in detail.requestParams" :key="param.name" class="param-item">
              <div class="param-item__name">{{ param.name }}</div>
              <div class="param-item__meta">
                <span class="param-item__type">{{ param.type }}</span>
                <span class="param-item__desc">
                  {{ param.desc }}
                  <em v-if="param.required" class="param-item__required">*必填</em>
                </span>
              </div>
            </div>
          </div>

          <h3 class="panel-card__subtitle">返回示例</h3>
          <pre class="code-block"><code>{{ detail.responseExample }}</code></pre>
        </article>

        <article class="panel-card preview-card">
          <div class="preview-card__head">
            <h2 class="panel-card__title">报告预览</h2>
            <span class="preview-card__tip">
              <i class="preview-card__dot" />
              选择筛选条件，实时生成报告
            </span>
          </div>

          <div class="preview-form">
            <div class="preview-form__item">
              <label class="preview-form__label">
                行业
                <em class="preview-form__required">*</em>
              </label>
              <el-select v-model="form.industry" placeholder="请选择行业">
                <el-option label="零售" value="零售" />
                <el-option label="餐饮" value="餐饮" />
                <el-option label="电商" value="电商" />
              </el-select>
            </div>
            <div class="preview-form__item">
              <label class="preview-form__label">地区</label>
              <el-select v-model="form.region" placeholder="请选择地区">
                <el-option label="全国" value="全国" />
                <el-option label="华东" value="华东" />
                <el-option label="华南" value="华南" />
                <el-option label="华北" value="华北" />
                <el-option label="西南" value="西南" />
              </el-select>
            </div>
            <div class="preview-form__item">
              <label class="preview-form__label">季度</label>
              <el-select v-model="form.quarter" placeholder="请选择季度">
                <el-option label="2026 Q1" value="2026 Q1" />
                <el-option label="2026 Q2" value="2026 Q2" />
                <el-option label="2026 Q3" value="2026 Q3" />
                <el-option label="2026 Q4" value="2026 Q4" />
              </el-select>
            </div>
            <div class="preview-form__item">
              <label class="preview-form__label">报告格式</label>
              <el-select v-model="form.format" placeholder="请选择格式">
                <el-option label="在线预览 (HTML)" value="html" />
                <el-option label="PDF" value="pdf" />
                <el-option label="JSON" value="json" />
              </el-select>
            </div>
          </div>

          <div class="preview-actions">
            <button type="button" class="btn btn--purple" :disabled="generating" @click="handleGenerate">
              <el-icon><MagicStick /></el-icon>
              <span>{{ generating ? '生成中...' : '生成报告' }}</span>
            </button>
            <button type="button" class="btn btn--green" @click="handleDownload">
              <el-icon><Download /></el-icon>
              <span>下载报告</span>
            </button>
            <button type="button" class="btn btn--ghost" @click="handleResetForm">
              <el-icon><RefreshRight /></el-icon>
              <span>重置</span>
            </button>
          </div>

          <div v-loading="generating" class="report-view">
            <div class="report-view__header">
              <h3 class="report-view__title">{{ reportPreview.title }}</h3>
              <p class="report-view__subtitle">{{ reportPreview.subtitle }}</p>
            </div>

            <h4 class="report-view__section">核心数据总览</h4>
            <div class="metric-grid">
              <div v-for="metric in reportPreview.metrics" :key="metric.label" class="metric-card">
                <div class="metric-card__label">{{ metric.label }}</div>
                <div class="metric-card__value">{{ metric.value }}</div>
                <div class="metric-card__trend" :class="{ 'is-up': metric.up }">
                  {{ metric.trend }}
                </div>
              </div>
            </div>

            <h4 class="report-view__section">品类增长趋势</h4>
            <div class="bar-chart">
              <div v-for="bar in reportPreview.bars" :key="bar.label" class="bar-chart__item">
                <div class="bar-chart__track">
                  <div class="bar-chart__fill" :style="{ height: `${bar.percent}%`, background: bar.color }" />
                </div>
                <div class="bar-chart__label">{{ bar.label }}</div>
              </div>
            </div>

            <h4 class="report-view__section">区域表现分析</h4>
            <ul class="region-list">
              <li v-for="region in reportPreview.regions" :key="region.name" class="region-list__item">
                <span class="region-list__name">{{ region.name }}</span>
                <span class="region-list__desc">{{ region.desc }}</span>
                <span class="region-list__growth">{{ region.growth }}</span>
              </li>
            </ul>

            <h4 class="report-view__section">核心洞察</h4>
            <p class="report-view__insight">{{ reportPreview.insight }}</p>
          </div>
        </article>
      </section>

      <!-- 体验反馈 -->
      <section class="feedback-card">
        <div class="feedback-card__head">
          <div class="feedback-card__title">
            <el-icon class="feedback-card__title-icon"><ChatDotRound /></el-icon>
            <span>体验反馈</span>
          </div>
          <span class="feedback-card__hint">您的反馈将帮助数据商持续改进产品</span>
        </div>

        <div class="feedback-box">
          <div class="feedback-box__product">
            <span>
              体验产品
              <strong>{{ detail.experienceName }}</strong>
            </span>
            <span class="feedback-box__provider">{{ detail.providerShort }}</span>
          </div>

          <div class="feedback-box__rate-row">
            <div class="feedback-box__rate">
              <span class="feedback-box__label">评分及意见</span>
              <el-rate v-model="feedback.score" allow-half />
              <span class="feedback-box__score">{{ feedback.score.toFixed(1) }} 分</span>
            </div>
            <el-input
              v-model="feedback.content"
              class="feedback-box__textarea"
              type="textarea"
              :rows="3"
              maxlength="500"
              show-word-limit
              placeholder="请描述你的体验感受与改进建议"
            />
          </div>

          <div class="feedback-box__actions">
            <button type="button" class="btn btn--primary" @click="handleSubmitFeedback">
              <svg-icon icon-class="send" />
              <span>提交反馈</span>
            </button>
            <span class="feedback-box__tip">
              <el-icon><InfoFilled /></el-icon>
              反馈将传递给数据商，推动产品优化升级
            </span>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts" name="PortalExperienceDataReport">
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, ChatDotRound, Clock, Download, InfoFilled, MagicStick, RefreshRight } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

interface RequestParam {
  name: string;
  type: string;
  desc: string;
  required?: boolean;
}

interface ReportDetail {
  id: number;
  title: string;
  provider: string;
  providerShort: string;
  experienceName: string;
  description: string;
  quota: string;
  totalCount: number;
  userCount: number;
  feedbackCount: number;
  rating: number;
  requestParams: RequestParam[];
  responseExample: string;
}

const route = useRoute();
const router = useRouter();

const detail = reactive<ReportDetail>({
  id: Number(route.params.id) || 4,
  title: '零售行业白皮书 2026 Q2',
  provider: 'XXXX云气象科技',
  providerShort: '云气象科技',
  experienceName: '零售行业白皮书体验',
  description: '基于 2,000+ 零售门店脱敏交易数据，覆盖销售规模、品类结构、区域表现与消费洞察',
  quota: '10次/日',
  totalCount: 3842,
  userCount: 856,
  feedbackCount: 2,
  rating: 4.6,
  requestParams: [
    { name: 'industry', type: 'string', desc: '行业', required: true },
    { name: 'region', type: 'string', desc: '地区' },
    { name: 'quarter', type: 'string', desc: '季度 Q1/Q2/Q3/Q4' },
    { name: 'format', type: 'string', desc: '返回格式 json / pdf' }
  ],
  responseExample: `{
  "code": 200,
  "message": "success",
  "data": {
    "report_id": "RP-2026Q2-RETAIL",
    "title": "零售行业白皮书 2026 Q2",
    "summary": "全国零售销售同比 +12.4%",
    "metrics": {
      "total_sales": 1284000000000,
      "yoy_growth": 0.124,
      "store_count": 12846
    },
    "insights": [
      "华东区域增长领先",
      "即时零售占比提升"
    ]
  }
}`
});

const statList = computed(() => [
  { value: detail.totalCount.toLocaleString('en-US'), label: '总体验次数' },
  { value: detail.userCount.toLocaleString('en-US'), label: '体验用户' },
  { value: String(detail.feedbackCount), label: '反馈数' },
  { value: detail.rating.toFixed(1), label: '用户评分' }
]);

const createDefaultForm = () => ({
  industry: '零售',
  region: '全国',
  quarter: '2026 Q2',
  format: 'html'
});

const form = reactive(createDefaultForm());
const generating = ref(false);

const reportPreview = reactive({
  title: '零售行业白皮书',
  subtitle: '2026 年第二季度 · 全国数据 · 基于 2,000+ 门店',
  metrics: [
    { label: '销售规模', value: '¥1,284B', trend: '同比 +12.4%', up: true },
    { label: '门店数量', value: '12,846', trend: '同比 +8.1%', up: true },
    { label: '客单价', value: '¥1,486', trend: '同比 +3.6%', up: true }
  ],
  bars: [
    { label: '生鲜', percent: 86, color: '#722ed1' },
    { label: '美妆', percent: 72, color: '#00b42a' },
    { label: '数码', percent: 64, color: '#ff7d00' },
    { label: '服饰', percent: 58, color: '#7c32ae' },
    { label: '家居', percent: 46, color: '#c27a3a' }
  ],
  regions: [
    { name: '华东', desc: '销售贡献最高', growth: '+15.2%' },
    { name: '华南', desc: '增长稳健', growth: '+11.8%' },
    { name: '华北', desc: '客流回升', growth: '+9.4%' },
    { name: '西南', desc: '即时零售加速', growth: '+13.6%' }
  ],
  insight: '本季度零售消费持续修复，即时零售与会员运营成为主要增长引擎；生鲜与美妆品类表现突出，建议加大供应链协同与精细化营销投入。'
});

const feedback = reactive({
  score: 4,
  content: '报告结构清晰、指标完整，如果能增加更多城市与品类下钻分析就更好了。'
});

const handleBack = () => {
  router.push({ name: 'PortalExperience' });
};

const handleResetForm = () => {
  Object.assign(form, createDefaultForm());
};

/** 根据筛选条件刷新报告预览（演示） */
const handleGenerate = async () => {
  if (!form.industry) {
    ElMessage.warning('请选择行业');
    return;
  }
  generating.value = true;
  try {
    await new Promise((resolve) => setTimeout(resolve, 500));
    reportPreview.title = `${form.industry}行业白皮书`;
    reportPreview.subtitle = `${form.quarter} · ${form.region}数据 · 基于 2,000+ 门店`;
    ElMessage.success('报告已生成');
  } finally {
    generating.value = false;
  }
};

const handleDownload = () => {
  const content = `${reportPreview.title}\n${reportPreview.subtitle}\n\n${reportPreview.insight}`;
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${reportPreview.title}-${form.quarter}.txt`;
  link.click();
  URL.revokeObjectURL(url);
  ElMessage.success('报告已开始下载');
};

const handleSubmitFeedback = () => {
  if (!feedback.content.trim()) {
    ElMessage.warning('请填写反馈意见');
    return;
  }
  ElMessage.success('反馈提交成功，感谢你的建议');
};
</script>

<style src="./index.scss" scoped></style>
