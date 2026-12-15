<!--
  标题：      index.vue
  功能：      公示大厅
  说明：      门户公示列表、详情与提异议；列表对接 dataPropertyPublicity/list
  当前版本：   1.2
  开发信息：   Created by 杨一良 2026-06-12
  修改记录：
  修改人：        杨一良
    -  2026-06-12：初版
    -  2026-07-24：去掉 mock，接入门户公示列表接口
    -  2026-10-21：卡片状态标签前展示登记类型 registrationTypeName
-->
<template>
  <div class="portal-hall">
    <section v-if="pageView === 'list'" class="portal-hall__hero">
      <div class="portal-hall__hero-inner">
        <div class="portal-hall__hero-content">
          <h1 class="portal-hall__hero-title">数据资产公示门户</h1>
          <p class="portal-hall__hero-desc">公开透明，接受公众监督。如有异议，请及时提交。</p>
          <el-button type="primary" class="portal-hall__hero-btn" @click="goMyDispute"> 我的异议 </el-button>
        </div>
      </div>
    </section>

    <PublicHallDetail v-if="pageView === 'detail' && currentItem" :data="currentItem" @back="closeDetail" />

    <ObjectionForm v-if="pageView === 'objection'" :target="currentObjectionItem" @cancel="closeObjectionForm" @submit="handleObjectionSubmit" />

    <div v-if="pageView === 'list'" v-loading="loading" class="portal-hall__body">
      <div class="portal-hall__search-wrap">
        <el-input
          v-model="keyword"
          class="portal-hall__search"
          placeholder="请输入数据产权名称或持有人"
          clearable
          @keyup.enter="handleSearch"
          @clear="handleClear"
        >
          <template #suffix>
            <el-icon class="portal-hall__search-icon" @click="handleSearch"><Search /></el-icon>
          </template>
        </el-input>
      </div>

      <div v-if="paginatedList.length" class="portal-hall__grid">
        <div v-for="item in paginatedList" :key="item.id" class="portal-hall__card" @click="handleView(item)">
          <span class="portal-hall__badge">剩余{{ item.remainDays }}天</span>
          <h3 class="portal-hall__card-title">{{ item.title }}</h3>
          <div class="portal-hall__tags">
            <span v-if="item.registrationTypeName" class="portal-hall__tag">{{ item.registrationTypeName }}</span>
            <span class="portal-hall__tag">{{ propertyStatusLabel(item.propertyStatus) }}</span>
            <!-- <span class="portal-hall__tag">{{ industryLabel(item.industryCode, item.industryText) }}</span> -->
          </div>
          <div class="portal-hall__meta-list">
            <!-- <p class="portal-hall__card-meta">数据来源：{{ dataSourceLabel(item.dataSource, item.dataSourceText) }}</p> -->
            <p class="portal-hall__card-meta">登记单位：{{ item.dataHolder }}</p>
          </div>
          <div class="portal-hall__card-footer">
            <p class="portal-hall__period">公示期：{{ item.periodStart }} 至 {{ item.periodEnd }}</p>
            <button type="button" class="portal-hall__card-btn" @click.stop="handleObjection(item)">提异议</button>
          </div>
        </div>
      </div>

      <el-empty v-else-if="!loading" description="暂无公示数据" />

      <Pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        :page-sizes="[9, 12, 18, 30]"
        :auto-scroll="false"
        layout="prev, pager, next, jumper, sizes"
        @pagination="loadList"
      />
    </div>
  </div>
</template>

<script lang="ts" setup name="PortalPublicHall">
import { getCurrentInstance, nextTick, onMounted, reactive, ref, toRefs, watch } from 'vue';
import { Search } from '@element-plus/icons-vue';
import ObjectionForm from './components/ObjectionForm.vue';
import PublicHallDetail from './components/PublicHallDetail.vue';
import { listPublicHall, mapPublicHallItem, type PublicHallItem, type PublicHallListResult } from '@/api/dataProperty/publicHall';

/** 公示大厅页面视图状态 */
type PublicHallPageView = 'list' | 'detail' | 'objection';

const router = useRouter();
const { proxy } = getCurrentInstance() as any;
/** 字典：产权状态 / 所属行业 / 数据来源（与后台公示管理对齐） */
const { property_status, trade_industry_cat, data_source } = toRefs<any>(proxy?.useDict('property_status', 'trade_industry_cat', 'data_source'));

const dictLabel = (dict: DictDataOption[], value?: string | number, fallback?: string) => {
  if (fallback) return fallback;
  if (value === undefined || value === null || value === '') return '无';
  const hit = (dict || []).find((item) => String(item.value) === String(value));
  return hit?.label ?? String(value);
};
const propertyStatusLabel = (value?: string | number) => dictLabel(property_status.value, value);
const industryLabel = (value?: string | number, text?: string) => dictLabel(trade_industry_cat.value, value, text);
const dataSourceLabel = (value?: string | number, text?: string) => dictLabel(data_source.value, value, text);

const keyword = ref('');
const searchKeyword = ref('');
const pageView = ref<PublicHallPageView>('list');
const currentItem = ref<PublicHallItem | null>(null);
const currentObjectionItem = ref<PublicHallItem | null>(null);
const loading = ref(false);

const queryParams = reactive({
  pageNum: 1,
  pageSize: 9
});

const total = ref(0);
const paginatedList = ref<PublicHallItem[]>([]);

/** 构建列表查询参数（关键词优先按数据名称模糊查；持有人字段后端为独立 AND 条件，不并行传） */
const buildListQuery = () => {
  const key = searchKeyword.value.trim();
  return {
    pageNum: queryParams.pageNum,
    pageSize: queryParams.pageSize,
    ...(key ? { dataName: key } : {})
  };
};

/** 加载门户公示列表 */
const loadList = async () => {
  loading.value = true;
  try {
    const res = (await listPublicHall(buildListQuery())) as unknown as PublicHallListResult;
    paginatedList.value = (res.rows ?? []).map(mapPublicHallItem);
    total.value = res.total ?? 0;
  } catch (err) {
    console.error('公示大厅列表请求失败：', err);
    paginatedList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

watch(pageView, () => {
  nextTick(() => {
    window.scrollTo({ top: 0, left: 0 });
  });
});

onMounted(() => {
  loadList();
});

const goMyDispute = () => {
  router.push('/portal/myDispute');
};

const handleSearch = () => {
  searchKeyword.value = keyword.value.trim();
  queryParams.pageNum = 1;
  loadList();
};

const handleClear = () => {
  keyword.value = '';
  searchKeyword.value = '';
  queryParams.pageNum = 1;
  loadList();
};

const handleView = (item: PublicHallItem) => {
  currentItem.value = item;
  pageView.value = 'detail';
};

const closeDetail = () => {
  pageView.value = 'list';
  currentItem.value = null;
};

const handleObjection = (item: PublicHallItem) => {
  currentObjectionItem.value = item;
  pageView.value = 'objection';
};

const closeObjectionForm = () => {
  pageView.value = currentItem.value ? 'detail' : 'list';
  currentObjectionItem.value = null;
};

const handleObjectionSubmit = () => {
  pageView.value = 'list';
  currentObjectionItem.value = null;
  currentItem.value = null;
  loadList();
};
</script>

<style lang="scss" scoped>
.portal-hall {
  width: 100%;
  background: #f5f8fd;
}

.portal-hall__hero {
  box-sizing: border-box;
  height: 520px;
  background: linear-gradient(135deg, #e8f4ff 0%, #f5f9ff 50%, #ffffff 100%);
}

.portal-hall__hero-inner {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 280px;
}

.portal-hall__hero-title {
  margin: 0 0 16px;
  color: #262626;
  font-size: 40px;
  font-weight: 500;
  line-height: 1.3;
}

.portal-hall__hero-desc {
  margin: 0 0 28px;
  color: #606266;
  font-size: 16px;
  line-height: 1.8;
}

.portal-hall__hero-btn {
  min-width: 120px;
  height: 44px;
  padding: 0 28px;
  font-size: 16px;
  border-radius: 4px;
}

.portal-hall__body {
  box-sizing: border-box;
  min-height: 320px;
  padding: 0 0 80px;
  background: #f5f8fd;
}

.portal-hall__search-wrap {
  width: 100%;
  margin-top: 35px;
  margin-bottom: 32px;
  display: flex;
  justify-content: center;
}

.portal-hall__search {
  width: 1555px;
  height: 50px;
  :deep(.el-input__wrapper) {
    height: 50px;
    padding: 0 20px;
    border: none;
    border-radius: 10px !important;
    background: #ffffff !important;
    box-shadow: none;
  }

  :deep(.el-input__inner) {
    height: 50px;
    font-size: 14px;
  }

  :deep(.el-input__suffix) {
    color: #909399;
  }
}

.portal-hall__search-icon {
  cursor: pointer;

  &:hover {
    color: #177fff;
  }
}

.portal-hall__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 502px));
  gap: 24px;
  justify-content: center;
  max-width: 1591px;
  margin: 0 auto;
}

.portal-hall__card {
  box-sizing: border-box;
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 502px;
  height: 288px;
  padding: 30px;
  border: 2px solid #ffffff;
  border-radius: 12px;
  background: linear-gradient(180deg, #f5f6f9 0%, #fefefe 100%);
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;

  &:hover {
    border-color: #177fff;
    box-shadow: 0 8px 24px rgba(20, 46, 92, 0.08);
  }
}

.portal-hall__badge {
  position: absolute;
  top: 0;
  right: 0;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  padding: 20px 8px;
  background: #177fff;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 16px;
  color: #ffffff;
  line-height: 22px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  border-radius: 0px 8px 0px 12px;
}

.portal-hall__card-title {
  margin: 0 0 16px;
  padding-right: 100px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 25px;
  color: #262626;
  line-height: 34px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.portal-hall__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 30px;
}

.portal-hall__tag {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  background: #f0f0f0;
  border-radius: 4px 4px 4px 4px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 16px;
  color: #262626;
  line-height: 22px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.portal-hall__meta-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
}

.portal-hall__card-meta {
  margin: 0;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 16px;
  color: #999999;
  line-height: 22px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.portal-hall__card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: auto;
}

.portal-hall__period {
  margin: 0;
  flex: 1;
  min-width: 0;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 16px;
  color: #404040;
  line-height: 22px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.portal-hall__card-btn {
  flex-shrink: 0;
  width: 124px;
  height: 44px;
  background: #177fff;
  border-radius: 8px 8px 8px 8px;
  padding: 0 16px;
  border: none;
  border-radius: 4px;
  color: #ffffff;
  font-size: 14px;
  line-height: 32px;
  cursor: pointer;
  transition: opacity 0.2s ease;

  &:hover {
    opacity: 0.9;
  }
}
</style>
