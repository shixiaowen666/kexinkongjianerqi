<!--
  标题：      index.vue
  功能：      体验中心 - 数据集详情页
  说明：      展示数据集信息、字段说明、数据预览与体验反馈
  当前版本：   1.0
  开发信息：   Created by 黄斌斌 2026-08-10
  修改记录：
    2026-08-10  按设计稿实现数据集体验详情页
-->
<template>
  <div class="data-set">
    <div class="data-set__inner">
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
            <span class="hero-card__tag">数据集</span>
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

      <!-- 数据集信息 + 数据预览 -->
      <section class="main-grid">
        <article class="panel-card">
          <h2 class="panel-card__title">数据集信息</h2>

          <div class="info-list">
            <div class="info-item">
              <span class="info-item__label">数据名称</span>
              <span class="info-item__value">{{ detail.dataName }}</span>
            </div>
            <div class="info-item">
              <span class="info-item__label">数据格式</span>
              <span class="info-item__value">{{ detail.format }}</span>
            </div>
            <div class="info-item">
              <span class="info-item__label">数据量</span>
              <span class="info-item__value">{{ detail.rowCount.toLocaleString('en-US') }} 行</span>
            </div>
          </div>

          <h3 class="panel-card__subtitle">字段说明</h3>
          <div class="field-list">
            <div v-for="field in detail.fields" :key="field.name" class="field-item">
              <div class="field-item__left">
                <span class="field-item__name">{{ field.name }}</span>
                <span class="field-item__type">{{ field.type }}</span>
              </div>
              <span class="field-item__desc">{{ field.desc }}</span>
            </div>
          </div>

          <button type="button" class="download-btn" @click="handleDownloadSample">下载样本数据</button>
        </article>

        <article class="panel-card preview-card">
          <h2 class="panel-card__title">数据预览</h2>

          <el-table :data="pagedRows" class="preview-table" empty-text="暂无数据">
            <el-table-column prop="city" label="城市" min-width="90" show-overflow-tooltip />
            <el-table-column prop="temperature" label="温度 (°C)" min-width="100" />
            <el-table-column prop="humidity" label="湿度" min-width="80" />
            <el-table-column prop="wind" label="风力" min-width="110" show-overflow-tooltip />
            <el-table-column prop="weather" label="天气" min-width="90">
              <template #default="{ row }">
                <span :class="['weather-tag', `weather-tag--${getWeatherType(row.weather)}`]">{{ row.weather }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="aqi" label="AQI" min-width="70" />
            <el-table-column prop="updateTime" label="更新时间" min-width="150" show-overflow-tooltip />
          </el-table>

          <div class="preview-pagination">
            <span class="preview-pagination__text">{{ paginationText }}</span>
            <el-pagination
              v-model:current-page="pageNum"
              v-model:page-size="pageSize"
              class="preview-pagination__pager"
              layout="prev, pager, next"
              :total="detail.rowCount"
              :pager-count="5"
            />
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

<script setup lang="ts" name="PortalExperienceDataSet">
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, ChatDotRound, Clock, InfoFilled } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

interface FieldItem {
  name: string;
  type: string;
  desc: string;
}

interface PreviewRow {
  city: string;
  temperature: number;
  humidity: string;
  wind: string;
  weather: string;
  aqi: number;
  updateTime: string;
}

interface DatasetDetail {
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
  dataName: string;
  format: string;
  rowCount: number;
  fields: FieldItem[];
}

const route = useRoute();
const router = useRouter();

const detail = reactive<DatasetDetail>({
  id: Number(route.params.id) || 2,
  title: '城市气象数据集',
  provider: 'XXXX云气象科技',
  providerShort: '云气象科技',
  experienceName: '城市气象数据集体验',
  description: '覆盖全国 300+ 城市，小时级更新，含温度、湿度、风力、天气状况等核心气象指标',
  quota: '10次/日',
  totalCount: 10284,
  userCount: 87,
  feedbackCount: 2,
  rating: 4.6,
  dataName: '城市气象数据集',
  format: 'CSV',
  rowCount: 10284,
  fields: [
    { name: 'city', type: 'string', desc: '城市名称' },
    { name: 'temperature', type: 'float', desc: '温度 (℃)' },
    { name: 'humidity', type: 'string', desc: '湿度百分比' },
    { name: 'wind', type: 'string', desc: '风力描述' },
    { name: 'weather', type: 'string', desc: '天气状况' },
    { name: 'aqi', type: 'int', desc: '空气质量指数' },
    { name: 'update_time', type: 'datetime', desc: '数据更新时间' }
  ]
});

const allPreviewRows: PreviewRow[] = [
  { city: '北京市', temperature: 26, humidity: '45%', wind: '东南风 2级', weather: '晴', aqi: 58, updateTime: '2026-08-08 10:00' },
  { city: '上海市', temperature: 31, humidity: '68%', wind: '东风 3级', weather: '多云', aqi: 72, updateTime: '2026-08-08 10:00' },
  { city: '广州市', temperature: 33, humidity: '75%', wind: '南风 2级', weather: '阴', aqi: 65, updateTime: '2026-08-08 10:00' },
  { city: '深圳市', temperature: 32, humidity: '72%', wind: '东南风 3级', weather: '小雨', aqi: 48, updateTime: '2026-08-08 10:00' },
  { city: '杭州市', temperature: 29, humidity: '60%', wind: '东北风 2级', weather: '晴', aqi: 55, updateTime: '2026-08-08 10:00' },
  { city: '成都市', temperature: 28, humidity: '70%', wind: '北风 1级', weather: '多云', aqi: 82, updateTime: '2026-08-08 10:00' },
  { city: '武汉市', temperature: 30, humidity: '66%', wind: '南风 2级', weather: '阴', aqi: 76, updateTime: '2026-08-08 10:00' },
  { city: '西安市', temperature: 27, humidity: '42%', wind: '西北风 3级', weather: '晴', aqi: 61, updateTime: '2026-08-08 10:00' },
  { city: '南京市', temperature: 29, humidity: '58%', wind: '东风 2级', weather: '多云', aqi: 67, updateTime: '2026-08-08 10:00' },
  { city: '重庆市', temperature: 31, humidity: '71%', wind: '西南风 2级', weather: '小雨', aqi: 90, updateTime: '2026-08-08 10:00' }
];

const pageNum = ref(1);
const pageSize = ref(10);

const pagedRows = computed(() => {
  // 演示数据仅一页样本，翻页时循环展示
  return allPreviewRows;
});

const paginationText = computed(() => {
  const start = (pageNum.value - 1) * pageSize.value + 1;
  const end = Math.min(pageNum.value * pageSize.value, detail.rowCount);
  return `显示 ${start}-${end} 条，共 ${detail.rowCount.toLocaleString('en-US')} 条`;
});

const statList = computed(() => [
  { value: detail.totalCount.toLocaleString('en-US'), label: '总体验次数' },
  { value: detail.userCount.toLocaleString('en-US'), label: '体验用户' },
  { value: String(detail.feedbackCount), label: '反馈数' },
  { value: detail.rating.toFixed(1), label: '用户评分' }
]);

const feedback = reactive({
  score: 4,
  content: '接口响应速度快，数据准确度高，如果能增加更多城市的精细化预报就更好了。'
});

/** 天气标签样式类型 */
const getWeatherType = (weather: string) => {
  const map: Record<string, string> = {
    晴: 'sunny',
    多云: 'cloudy',
    阴: 'overcast',
    小雨: 'rain'
  };
  return map[weather] || 'default';
};

const handleBack = () => {
  router.push({ name: 'PortalExperience' });
};

/** 下载样本数据（演示） */
const handleDownloadSample = () => {
  const header = 'city,temperature,humidity,wind,weather,aqi,update_time\n';
  const body = allPreviewRows
    .map((row) => `${row.city},${row.temperature},${row.humidity},${row.wind},${row.weather},${row.aqi},${row.updateTime}`)
    .join('\n');
  const blob = new Blob([`\uFEFF${header}${body}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${detail.dataName}-样本.csv`;
  link.click();
  URL.revokeObjectURL(url);
  ElMessage.success('样本数据已开始下载');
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
