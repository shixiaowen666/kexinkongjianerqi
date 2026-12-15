<!--
  标题：      index.vue
  功能：      体验中心 - 数据接口详情页
  说明：      展示接口信息、在线调试预览与体验反馈
  当前版本：   1.0
  开发信息：   Created by 黄斌斌 2026-08-10
  修改记录：
    2026-08-10  按设计稿实现数据接口体验详情页
-->
<template>
  <div class="data-interface">
    <div class="data-interface__inner">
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
            <span class="hero-card__tag">数据接口</span>
          </div>
          <p class="hero-card__provider">{{ detail.provider }}</p>
          <p class="hero-card__desc">{{ detail.description }}</p>
        </div>
        <div class="hero-card__quota">
          <el-icon class="hero-card__quota-clock"><Clock /></el-icon>
          <span>体验额度 {{ detail.quota }}</span>
          <el-tooltip content="每日免费体验调用额度，超出后需次日重置" placement="top">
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

      <!-- 接口信息 + 在线体验 -->
      <section class="main-grid">
        <article class="panel-card">
          <h2 class="panel-card__title">数据接口信息</h2>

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
          <pre class="code-block code-block--dark"><code>{{ detail.responseExample }}</code></pre>
        </article>

        <article class="panel-card preview-card">
          <h2 class="panel-card__title">在线体验预览</h2>

          <div class="preview-form">
            <div class="preview-form__item">
              <label class="preview-form__label">
                城市
                <em class="preview-form__required">*</em>
              </label>
              <el-input v-model="form.city" placeholder="请输入城市" clearable />
            </div>
            <div class="preview-form__item">
              <label class="preview-form__label">日期</label>
              <el-date-picker v-model="form.date" type="date" value-format="YYYY-MM-DD" placeholder="请选择日期" class="preview-form__datepicker" />
            </div>
            <div class="preview-form__item">
              <label class="preview-form__label">返回格式</label>
              <el-select v-model="form.format" placeholder="请选择返回格式">
                <el-option label="json" value="json" />
                <el-option label="xml" value="xml" />
              </el-select>
            </div>
            <div class="preview-form__item">
              <label class="preview-form__label">语言</label>
              <el-select v-model="form.lang" placeholder="请选择语言">
                <el-option label="zh (中文)" value="zh" />
                <el-option label="en (English)" value="en" />
              </el-select>
            </div>
          </div>

          <div class="preview-actions">
            <button type="button" class="btn btn--primary" :disabled="sending" @click="handleSendRequest">
              <svg-icon icon-class="send" />
              <span>{{ sending ? '请求中...' : '发送请求' }}</span>
            </button>
            <button type="button" class="btn btn--ghost" @click="handleResetForm">
              <el-icon><RefreshRight /></el-icon>
              <span>重置参数</span>
            </button>
          </div>

          <div class="result-panel">
            <div class="result-tabs">
              <button type="button" :class="['result-tabs__item', { 'result-tabs__item--active': resultTab === 'body' }]" @click="resultTab = 'body'">
                返回结果
              </button>
              <button
                type="button"
                :class="['result-tabs__item', { 'result-tabs__item--active': resultTab === 'headers' }]"
                @click="resultTab = 'headers'"
              >
                响应头
              </button>
            </div>

            <pre class="code-block code-block--light"><code>{{ resultTab === 'body' ? resultBody : resultHeaders }}</code></pre>

            <div class="result-meta">
              <span class="result-meta__item result-meta__item--ok">
                <el-icon><CircleCheckFilled /></el-icon>
                状态码 {{ responseMeta.status }}
              </span>
              <span class="result-meta__item">
                <el-icon><Clock /></el-icon>
                响应时间 {{ responseMeta.time }}
              </span>
              <span class="result-meta__item">
                <el-icon><Document /></el-icon>
                数据大小 {{ responseMeta.size }}
              </span>
              <span class="result-meta__item">
                <el-icon><Coin /></el-icon>
                格式 {{ responseMeta.format }}
              </span>
            </div>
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
          <span class="feedback-card__hint">您的反馈将帮助我们持续改进产品</span>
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

<script setup lang="ts" name="PortalExperienceDataInterface">
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, ChatDotRound, CircleCheckFilled, Clock, Coin, Document, InfoFilled, RefreshRight } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

interface RequestParam {
  name: string;
  type: string;
  desc: string;
  required?: boolean;
}

interface InterfaceDetail {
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

const detail = reactive<InterfaceDetail>({
  id: Number(route.params.id) || 1,
  title: '天气查询API',
  provider: 'XXXX云气象科技',
  providerShort: '云气象科技',
  experienceName: '天气查询API体验',
  description: '实时查询全国各城市天气信息，包括温度、湿度、风力等指标。每日100次免费调用额度',
  quota: '100次/日',
  totalCount: 85620,
  userCount: 857,
  feedbackCount: 2,
  rating: 4.6,
  requestParams: [
    { name: 'city', type: 'string', desc: '城市名称', required: true },
    { name: 'date', type: 'string', desc: '日期 YYYY-MM-DD' },
    { name: 'format', type: 'string', desc: '返回格式 json / xml' },
    { name: 'lang', type: 'string', desc: '语言 zh / en' }
  ],
  responseExample: `{
  "code": 200,
  "message": "success",
  "data": {
    "city": "北京市",
    "temperature": 26,
    "humidity": "45%",
    "wind": "东南风 2级",
    "weather": "晴",
    "date": "2026-08-08"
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
  city: '北京市',
  date: '2026-08-08',
  format: 'json',
  lang: 'zh'
});

const form = reactive(createDefaultForm());
const sending = ref(false);
const resultTab = ref<'body' | 'headers'>('body');

const responseMeta = reactive({
  status: '200 OK',
  time: '42ms',
  size: '1.2KB',
  format: 'JSON'
});

const resultBody = ref(`{
  "code": 200,
  "message": "success",
  "data": {
    "city": "北京市",
    "temperature": 26,
    "humidity": "45%",
    "wind": "东南风 2级",
    "weather": "晴",
    "date": "2026-08-08"
  }
}`);

const resultHeaders = ref(`HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Length: 1228
X-Request-Id: exp-weather-demo-001
Date: Mon, 10 Aug 2026 05:56:00 GMT`);

const feedback = reactive({
  score: 4,
  content: '接口响应速度快，数据准确度高，如果能增加更多城市的精细化预报就更好了。'
});

const handleBack = () => {
  router.push({ name: 'PortalExperience' });
};

const handleResetForm = () => {
  Object.assign(form, createDefaultForm());
};

/** 模拟发送体验请求 */
const handleSendRequest = async () => {
  if (!form.city.trim()) {
    ElMessage.warning('请填写城市');
    return;
  }
  sending.value = true;
  const start = Date.now();
  try {
    await new Promise((resolve) => setTimeout(resolve, 420));
    const payload = {
      code: 200,
      message: 'success',
      data: {
        city: form.city,
        temperature: 26,
        humidity: '45%',
        wind: '东南风 2级',
        weather: '晴',
        date: form.date || '2026-08-08',
        format: form.format,
        lang: form.lang
      }
    };
    resultBody.value = JSON.stringify(payload, null, 2);
    resultHeaders.value = `HTTP/1.1 200 OK
Content-Type: application/${form.format}; charset=utf-8
Content-Length: ${new Blob([resultBody.value]).size}
X-Request-Id: exp-weather-${Date.now()}
Date: ${new Date().toUTCString()}`;
    responseMeta.status = '200 OK';
    responseMeta.time = `${Date.now() - start}ms`;
    responseMeta.size = `${(new Blob([resultBody.value]).size / 1024).toFixed(1)}KB`;
    responseMeta.format = form.format.toUpperCase();
    resultTab.value = 'body';
    ElMessage.success('请求成功');
  } finally {
    sending.value = false;
  }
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
