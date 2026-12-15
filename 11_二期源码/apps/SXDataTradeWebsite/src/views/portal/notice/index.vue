<!--
  标题：         index.vue
  功能：         系统公告
  说明：         [补充说明（如使用场景、注意事项等）]
  当前版本：     1.1
  创建信息：     Created by 李杰 on 2026-06-30
  修改记录：
  修改人：        李杰
    -  2026-06-30：[修改内容]
  - 2026-10-27：系统公告换成设计稿 banner，分类条和推荐卡片按标注尺寸排布
  - 2026-10-28：列表顶按距页面顶部 1491 换算边距，整页不超过背景高；一页 10 条，前 3 条为卡片、后 7 条为列表
  - 2026-10-28：公告 banner 标题 63/70、副标题 20/28，颜色 #F4F4F4，位置按距页面顶部标注
  - 2026-10-28：第二页列表改为 1275×136 图文行，条目之间留 32px，日期用紫底标
  - 2026-10-28：第二页白底仍为 1446×1748，日期角标与缩略图左右分开不重叠
  - 2026-10-28：分类按钮点击后保持渐变高亮
  修改人：        沈鑫
   -  2026-11-04：公告列表行右侧新增 48×48 箭头圆圈（默认 #FAFAFA 底 + #999 箭头，hover 时 #7225A6 底 + #FFF 箭头）；分页当前页样式改为 #7225A6 底 + #FFF 文字 + #177FFF 边框；推荐卡片仅在 hover 时于紫色背景上方叠加渐变遮罩图 notice-card-mask.png；查看详情行改为文字与箭头图标两端对齐，图标默认黑色 notice-card-detail-b.png、卡片 hover 时切换白色 notice-card-detail-w.png
  -->
<template>
  <div class="notice-page">
    <section class="notice-banner" aria-label="系统公告">
      <img class="notice-banner__img" :src="noticeBanner" alt="" />
      <div class="notice-banner__copy">
        <h1 class="notice-banner__title">系统公告</h1>
        <p class="notice-banner__desc">精准触达，让您随时掌握平台重要资讯</p>
      </div>
    </section>

    <div class="notice-tabs" role="tablist">
      <button
        v-for="item in menuList"
        :key="item.key"
        type="button"
        class="notice-tabs__item"
        :class="{ 'is-active': activeKey === item.key }"
        @click="handleMenuClick(item.key)"
      >
        {{ item.label }}
      </button>
    </div>

    <div v-if="pageNum === 1" class="notice-cards">
      <article v-for="item in featuredList" :key="item.id" class="notice-card" @click="setActiveNotice(item.id)">
        <p class="notice-card__date">{{ formatCardDate(item) }}</p>
        <h3 class="notice-card__title">{{ item.title }}</h3>
        <img class="notice-card__cover" :src="newsImage" alt="" />
        <p class="notice-card__desc">{{ item.content }}</p>
        <!-- 查看详情行：文字与箭头图标两端对齐（space-between） -->
        <span class="notice-card__more">
          <span class="notice-card__more-text">查看详情</span>
          <!-- 箭头图标：默认黑色，卡片 hover 时切换为白色，背景图方式便于 hover 换图 -->
          <i class="notice-card__more-icon" aria-hidden="true"></i>
        </span>
      </article>
    </div>

    <div class="notice-board" :class="{ 'is-rest': pageNum !== 1 }">
      <!-- 顶部搜索框 -->
      <div class="search-wrap">
        <el-input class="search-input-wrap" v-model="searchVal" placeholder="请输入内容" @keyup.enter="handleSearch">
          <template #suffix>
            <el-icon class="search-icon" :size="24" @click="handleSearch"><Search /></el-icon>
          </template>
        </el-input>
      </div>

      <!-- 公告列表 -->
      <div class="notice-list">
        <div
          v-for="item in pagedNoticeList"
          :key="item.id"
          class="notice-item"
          :class="{ active: activeNoticeId === item.id }"
          @click="setActiveNotice(item.id)"
        >
          <template v-if="pageNum !== 1">
            <div class="notice-badge">
              <span class="notice-badge__month">{{ formatBadgeMonth(item.month) }}</span>
              <span class="notice-badge__day">{{ item.day }}</span>
            </div>
            <img class="notice-cover__img" :src="newsImage" alt="" />
            <div class="notice-main">
              <h3 class="notice-title">{{ item.title }}</h3>
              <p class="notice-desc">{{ item.content }}</p>
            </div>
          </template>
          <template v-else>
            <!-- 左侧日期 -->
            <div class="notice-date">
              <div class="day">{{ item.day }}</div>
              <div class="month">{{ item.month }}</div>
            </div>
            <!-- 分割线 -->
            <div class="line"></div>
            <!-- 右侧内容 -->
            <div class="notice-main">
              <h3 class="notice-title">{{ item.title }}</h3>
              <div class="notice-time">{{ item.fullTime }}</div>
              <p class="notice-desc">{{ item.content }}</p>
            </div>
          </template>
          <!-- 右侧箭头圆圈（48×48）：默认 #FAFAFA 底 + #999 箭头，hover 时 #7225A6 底 + #FFF 箭头 -->
          <span class="notice-arrow">
            <el-icon :size="24"><ArrowRight /></el-icon>
          </span>
        </div>
      </div>
    </div>

    <div class="notice-pager">
      <el-pagination
        v-model:current-page="pageNum"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 30, 50]"
        :total="noticeTotal"
        layout="prev, pager, next, sizes, jumper"
        background
        @current-change="handlePageChange"
        @size-change="handlePageChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts" name="PortalNotice">
import { computed, ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import newsImage from '@/assets/images/news-placeholder.png';
import noticeBanner from '@/assets/images/notice-page-banner.png';
const router = useRouter();

// 菜单列表，顺序与设计稿一致
const menuList = reactive([
  { key: '1', label: '通知公告' },
  { key: '3', label: '政策公告' },
  { key: '4', label: '商机公示' },
  { key: '2', label: '维护公告' },
  { key: '5', label: '角色退出公示' },
  { key: '6', label: '合同公示' }
]);

// 当前激活的菜单
const activeKey = ref('1');
// 搜索关键词
const searchVal = ref('');
// 当前高亮公告ID
const activeNoticeId = ref<number | null>(null);

// 各菜单对应的模拟数据
const mockDataMap: Record<string, any[]> = {
  '1': [
    {
      id: 1,
      day: '02',
      month: '2026-04',
      fullTime: '2025-04-02 09:36:21',
      title: '【通知公告】聚焦气象、能源(电力)专区，山西数据交易中心举办2025年首期数据产品发布会',
      content:
        '3月6日，山西数据交易中心成功举办2025年首期数据产品发布会，聚焦气象、能源专区，重点展示山西数据交易中心与山西省气象局、国网山西省电力公司合作推出的最新数据产品...'
    },
    {
      id: 2,
      day: '15',
      month: '2026-03',
      fullTime: '2025-03-15 14:20:00',
      title: '【通知公告】关于2025年度数据交易平台升级的通知',
      content: '为进一步提升数据交易效率，平台将于2025年3月20日进行系统升级，届时将暂停服务3小时...'
    },
    {
      id: 13,
      day: '28',
      month: '2026-02',
      fullTime: '2025-02-28 10:00:00',
      title: '【通知公告】山西数据交易中心2025年春节后开市公告',
      content: '山西数据交易中心将于2025年2月28日（正月初九）正式开市，恢复数据交易及相关业务，节后首周将推出优惠活动...'
    },
    {
      id: 14,
      day: '10',
      month: '2026-02',
      fullTime: '2025-02-10 16:00:00',
      title: '【通知公告】关于开展数据产品质量专项核查的通知',
      content: '为保障平台数据产品质量，中心将于2025年2月10日至3月10日开展数据产品质量专项核查工作，请各数据供应商积极配合...'
    },
    {
      id: 15,
      day: '05',
      month: '2026-01',
      fullTime: '2025-01-05 09:00:00',
      title: '【通知公告】山西数据交易中心关于调整数据交易手续费率的公告',
      content: '为进一步降低市场参与主体的交易成本，促进数据要素流通，中心决定自2025年2月1日起调整数据交易手续费率...'
    },
    {
      id: 16,
      day: '20',
      month: '2025-12',
      fullTime: '2024-12-20 14:30:00',
      title: '【通知公告】2024年度数据交易年终总结暨2025年工作部署会议公告',
      content: '山西数据交易中心将于2024年12月25日召开年终总结暨2025年工作部署会议，会议将回顾全年工作并部署明年重点任务...'
    },
    {
      id: 17,
      day: '18',
      month: '2025-11',
      fullTime: '2024-11-18 11:00:00',
      title: '【通知公告】关于开通数据产品在线咨询通道的通知',
      content: '为方便供需双方沟通，平台于2024年11月18日开通数据产品在线咨询通道，用户可在产品详情页直接发起咨询...'
    },
    {
      id: 18,
      day: '06',
      month: '2025-11',
      fullTime: '2024-11-06 09:30:00',
      title: '【通知公告】山西数据交易中心会员服务升级公告',
      content: '中心对会员服务权益进行升级，新增数据产品优先展示、专属客服等服务，自2024年11月6日起执行...'
    },
    {
      id: 19,
      day: '22',
      month: '2025-10',
      fullTime: '2024-10-22 15:00:00',
      title: '【通知公告】关于开展数据供应商年度核验的通知',
      content: '请各数据供应商于2024年11月30日前完成年度资质核验，逾期未核验的将暂停新产品上架...'
    },
    {
      id: 20,
      day: '09',
      month: '2025-10',
      fullTime: '2024-10-09 10:20:00',
      title: '【通知公告】国庆节后交易时间调整公告',
      content: '2024年国庆节后平台于10月8日恢复正常交易，节后首周交易时间为每日9:00至17:30...'
    },
    {
      id: 21,
      day: '28',
      month: '2025-09',
      fullTime: '2024-09-28 09:00:00',
      title: '【通知公告】关于上线数据产品订阅提醒的通知',
      content: '平台新增数据产品订阅提醒，用户关注产品后可接收上新与价格变动通知...'
    },
    {
      id: 22,
      day: '16',
      month: '2025-09',
      fullTime: '2024-09-16 14:10:00',
      title: '【通知公告】山西数据交易中心中秋节休市安排',
      content: '2024年中秋节期间平台于9月15日至17日休市，9月18日恢复正常交易...'
    },
    {
      id: 23,
      day: '03',
      month: '2025-09',
      fullTime: '2024-09-03 11:20:00',
      title: '【通知公告】关于完善数据交易合同模板的公告',
      content: '中心更新数据交易合同模板，补充数据安全与交付验收条款，自2024年9月10日起使用...'
    },
    {
      id: 24,
      day: '21',
      month: '2025-08',
      fullTime: '2024-08-21 16:00:00',
      title: '【通知公告】数据供应商培训会报名通知',
      content: '中心将于2024年8月28日举办数据供应商培训会，讲解产品上架与合规要求...'
    },
    {
      id: 25,
      day: '08',
      month: '2025-08',
      fullTime: '2024-08-08 10:00:00',
      title: '【通知公告】关于开通电子发票服务的通知',
      content: '平台交易发票改为电子发票，用户可在订单完成后于个人中心下载...'
    },
    {
      id: 26,
      day: '25',
      month: '2025-07',
      fullTime: '2024-07-25 15:30:00',
      title: '【通知公告】暑期系统巡检安排公告',
      content: '2024年7月27日凌晨将进行系统巡检，预计影响访问30分钟...'
    },
    {
      id: 27,
      day: '12',
      month: '2025-07',
      fullTime: '2024-07-12 09:40:00',
      title: '【通知公告】关于数据产品分类目录调整的通知',
      content: '数据产品分类目录于2024年7月15日调整，原分类下的产品将自动归入新目录...'
    },
    {
      id: 28,
      day: '30',
      month: '2025-06',
      fullTime: '2024-06-30 17:00:00',
      title: '【通知公告】2024年上半年交易情况通报',
      content: '中心发布2024年上半年数据交易情况通报，介绍重点专区成交与新增会员情况...'
    },
    {
      id: 29,
      day: '18',
      month: '2025-06',
      fullTime: '2024-06-18 13:20:00',
      title: '【通知公告】关于加强账号安全验证的通知',
      content: '自2024年6月20日起，登录与签约环节增加短信验证，请各用户提前绑定手机号...'
    },
    {
      id: 30,
      day: '05',
      month: '2025-06',
      fullTime: '2024-06-05 08:50:00',
      title: '【通知公告】数据交易平台移动端适配说明',
      content: '平台主要浏览页面已适配移动端，公告、产品与订单可在手机浏览器查看...'
    }
  ],
  '2': [
    {
      id: 3,
      day: '10',
      month: '2026-03',
      fullTime: '2025-03-10 10:00:00',
      title: '【维护公告】系统例行维护通知（2025年3月）',
      content: '尊敬的各位用户，平台将于2025年3月15日凌晨2:00-6:00进行例行维护，届时将影响部分功能使用...'
    },
    {
      id: 4,
      day: '20',
      month: '2026-02',
      fullTime: '2025-02-20 16:30:00',
      title: '【维护公告】数据库紧急维护通知',
      content: '因数据库性能优化需要，平台将于2025年2月22日22:00-24:00进行紧急维护...'
    }
  ],
  '3': [
    {
      id: 5,
      day: '05',
      month: '2026-03',
      fullTime: '2025-03-05 08:00:00',
      title: '【政策公告】数据安全法实施细则正式发布',
      content: '国家互联网信息办公室发布《数据安全法实施细则》，对数据分类分级、数据交易等作出明确规定...'
    },
    {
      id: 6,
      day: '18',
      month: '2026-02',
      fullTime: '2025-02-18 11:20:00',
      title: '【政策公告】关于促进数据要素市场发展的指导意见',
      content: '国务院办公厅印发《关于促进数据要素市场发展的指导意见》，提出20条具体措施...'
    }
  ],
  '4': [
    {
      id: 7,
      day: '12',
      month: '2026-04',
      fullTime: '2025-04-12 09:00:00',
      title: '【商机公示】智慧城市数据采购项目招标公告',
      content: '某市智慧城市建设办公室现公开招标数据采购项目，预算金额500万元，欢迎符合条件的供应商参与...'
    },
    {
      id: 8,
      day: '25',
      month: '2026-03',
      fullTime: '2025-03-25 15:00:00',
      title: '【商机公示】金融数据服务合作商机公示',
      content: '某大型银行现寻求金融数据服务合作伙伴，要求具备相关数据资质和丰富的金融数据处理经验...'
    }
  ],
  '5': [
    {
      id: 9,
      day: '08',
      month: '2026-04',
      fullTime: '2025-04-08 14:00:00',
      title: '【角色退出公示】数据供应商A公司退出公示',
      content: 'A公司因业务调整，于2025年4月8日正式退出平台数据供应商角色，相关交易数据将进行妥善处理...'
    },
    {
      id: 10,
      day: '01',
      month: '2026-03',
      fullTime: '2025-03-01 10:00:00',
      title: '【角色退出公示】数据需求方B企业退出公示',
      content: 'B企业因战略转型需要，于2025年3月1日退出平台数据需求方角色，已完成所有在途交易...'
    }
  ],
  '6': [
    {
      id: 11,
      day: '22',
      month: '2026-04',
      fullTime: '2025-04-22 17:00:00',
      title: '【合同公示】气象数据服务合同正式签署',
      content: '山西数据交易中心与山西省气象局正式签署气象数据服务合同，合同期限为3年，交易金额200万元...'
    },
    {
      id: 12,
      day: '14',
      month: '2026-03',
      fullTime: '2025-03-14 09:30:00',
      title: '【合同公示】电力数据采购合同公示',
      content: '国网山西省电力公司与某数据服务商签署电力数据采购合同，合同金额150万元，服务期限2年...'
    }
  ]
};

/** 当前分类下、搜索过滤后的完整列表 */
const noticeList = ref(mockDataMap['1']);
/** 每页条数，与设计稿「10条/页」一致 */
const pageSize = ref(10);
const pageNum = ref(1);

/** 当前页的 10 条：前 3 条给上方卡片，后 7 条给列表 */
const currentPageList = computed(() => {
  const start = (pageNum.value - 1) * pageSize.value;
  return noticeList.value.slice(start, start + pageSize.value);
});

const featuredList = computed(() => currentPageList.value.slice(0, 3));

/** 第一页前 3 条做卡片，其余进列表；从第二页起不再出卡片，当页全部进列表 */
const pagedNoticeList = computed(() => {
  if (pageNum.value === 1) {
    return currentPageList.value.slice(3);
  }
  return currentPageList.value;
});

const noticeTotal = computed(() => noticeList.value.length);

/**
 * 卡片日期，展示为 2026.04.02
 * @param item 公告项
 */
const formatCardDate = (item: { month: string; day: string }) => {
  return `${item.month.replace('-', '.')}.${item.day}`;
};

/** 第二页日期角标，展示为 2026/08 */
const formatBadgeMonth = (month: string) => month.replace('-', '/');

// 切换菜单
const handleMenuClick = (key: string) => {
  activeKey.value = key;
  // 切换时重置搜索框
  searchVal.value = '';
  // 重置高亮和页码
  activeNoticeId.value = null;
  pageNum.value = 1;
  // 更新列表数据
  noticeList.value = mockDataMap[key] || [];
};

// 搜索公告（前端过滤）
const handleSearch = () => {
  pageNum.value = 1;
  if (!searchVal.value.trim()) {
    // 如果搜索为空，恢复当前分类的所有数据
    noticeList.value = mockDataMap[activeKey.value] || [];
    return;
  }

  const keyword = searchVal.value.trim().toLowerCase();
  const currentData = mockDataMap[activeKey.value] || [];
  noticeList.value = currentData.filter((item) => item.title.toLowerCase().includes(keyword) || item.content.toLowerCase().includes(keyword));
};

/** 翻页时清掉当前行高亮 */
const handlePageChange = () => {
  activeNoticeId.value = null;
};

// 选中当前公告
const setActiveNotice = (id: number) => {
  activeNoticeId.value = id;
  router.push('/portal/notice/detail?id=' + id);
};
</script>

<style lang="scss" scoped>
.notice-page {
  display: flex;
  flex-direction: column;
  height: 2655px;
  overflow: hidden;
  background: #f6f3ee url('@/assets/images/notice-page-bg.png') center top / 1920px 2655px no-repeat;
}

.notice-banner,
.notice-tabs,
.notice-cards,
.notice-board,
.notice-pager {
  flex-shrink: 0;
}

.notice-banner {
  display: grid;
  width: 100%;
  background: #2a1578;
}

.notice-banner__img,
.notice-banner__copy {
  grid-area: 1 / 1;
}

.notice-banner__img {
  display: block;
  width: 100%;
  height: auto;
}

.notice-banner__copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding-top: 293px;
  padding-left: 387px;
}

.notice-banner__title {
  margin: 0;
  color: #f4f4f4;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 63px;
  font-weight: 500;
  line-height: 70px;
}

.notice-banner__desc {
  margin: 54px 0 0;
  color: #f4f4f4;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 20px;
  font-weight: 500;
  line-height: 28px;
}

.notice-tabs {
  display: flex;
  justify-content: space-between;
  width: 1446px;
  height: 81px;
  margin: -40px auto 0;
}

.notice-tabs__item {
  width: 218px;
  height: 81px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: #ffffff;
  box-shadow: 0 4px 13px rgba(0, 0, 0, 0.1);
  color: #262626;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 18px;
  font-weight: 400;
  line-height: 81px;
  text-align: center;
  cursor: pointer;

  &:hover,
  &.is-active {
    background: linear-gradient(90deg, #7225a6 0%, #262eff 100%);
    box-shadow: none;
    color: #ffffff;
    font-weight: 500;
  }
}

.notice-cards {
  display: flex;
  gap: 36px;
  width: 1446px;
  margin: 71px auto 0;
}

.notice-card {
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 458px;
  height: 598px;
  padding: 24px 32px 0;
  background: #ffffff;
  box-shadow: 0 4px 13px rgba(0, 0, 0, 0.08);
  cursor: pointer;

  // 卡片内容整体抬到遮罩层之上，保证 hover 时文字仍清晰可读
  > * {
    position: relative;
    z-index: 1;
  }

  // hover 渐变遮罩：仅在 hover 时渲染，盖在紫色背景上方、内容下方
  &:hover::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 0;
    background: url('@/assets/images/notice-card-mask.png') center center / 100% 100% no-repeat;
    pointer-events: none;
  }

  &:hover {
    background: #7225a6;

    .notice-card__date,
    .notice-card__title,
    .notice-card__desc,
    .notice-card__more {
      color: #ffffff;
    }

    // 卡片 hover：箭头图标切换为白色版 notice-card-detail-w
    .notice-card__more-icon {
      background-image: url('@/assets/images/notice-card-detail-w.png');
    }
  }
}

.notice-card__date {
  margin: 0 0 25px;
  color: #999999;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 14px;
  font-weight: 400;
  line-height: 22px;
}

.notice-card__title {
  display: -webkit-box;
  height: 60px;
  margin: 0 0 27px;
  overflow: hidden;
  color: #404040;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 18px;
  font-weight: 500;
  line-height: 30px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.notice-card__cover {
  display: block;
  width: 394px;
  height: 227px;
  margin-bottom: 38px;
  object-fit: cover;
}

.notice-card__desc {
  display: -webkit-box;
  height: 50px;
  margin: 0 0 47px;
  overflow: hidden;
  color: #404040;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 14px;
  font-weight: 400;
  line-height: 25px;
  text-overflow: ellipsis;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.notice-card__more {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #404040;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 14px;
  font-weight: 400;
  line-height: 25px;
}

// 查看详情右侧箭头图标：素材 122×44 为 @2x，按 61×22 展示；默认黑色 notice-card-detail-b
.notice-card__more-icon {
  flex-shrink: 0;
  width: 61px;
  height: 22px;
  background: url('@/assets/images/notice-card-detail-b.png') center center / 100% 100% no-repeat;
}

.notice-board {
  box-sizing: border-box;
  width: 1446px;
  height: 1068px;
  margin: 48px auto 0;
  padding: 20px 24px 0;
  overflow: hidden;
  background: #ffffff;

  &.is-rest {
    height: 1748px;
    margin-top: 40px;
    background: #ffffff;

    .search-wrap {
      margin-bottom: 28px;
    }

    .notice-list {
      display: flex;
      flex-direction: column;
      gap: 24px;
      width: 100%;
    }

    .notice-item {
      width: 100%;
      height: 136px;
      padding: 0;
      background: transparent;

      .notice-badge {
        align-self: flex-start;
      }

      &:hover,
      &.active {
        background: #fafafa;

        &::before {
          content: none;
        }
      }
    }
  }
}
// 搜索框区域
.search-wrap {
  display: flex;
  justify-content: flex-end;
  width: 100%;
  margin-bottom: 12px;

  .search-input-wrap {
    width: 399px;
    min-width: 399px;
    max-width: 399px;
    height: 52px;
    flex-shrink: 0;
  }

  :deep(.el-input__wrapper) {
    width: 399px !important;
    min-width: 399px;
    max-width: 399px;
    height: 52px !important;
    border-radius: 8px;
    box-shadow: 0 0 0 1px #999999;
  }

  :deep(.el-input__wrapper:hover),
  :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 0 0 1px #7225a6;
  }

  .search-icon {
    width: 24px !important;
    height: 24px !important;
    min-width: 24px;
    min-height: 24px;
    max-width: 24px;
    max-height: 24px;
    font-size: 24px !important;
    flex-shrink: 0;
    cursor: pointer;
  }

  :deep(.el-input__inner) {
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 18px;
    color: #999999;
    line-height: 32px;
    text-align: left;
    font-style: normal;
    text-transform: none;
  }
}

// 公告列表容器
.notice-list {
  margin-top: 0;
}
// 单条公告
.notice-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0;
  width: 1398px;
  height: 140px;
  padding: 12px 0 0 20px;
  margin: 0;
  background: #ffffff;
  cursor: pointer;
  box-sizing: border-box;

  &:hover,
  &.active {
    background: #fafafa;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      width: 138px;
      height: 100%;
      background: url('@/assets/images/notice-item-hover@2x.png') no-repeat center center;
      background-size: 138px 100%;
      z-index: 1;
      pointer-events: none;
    }

    .notice-date {
      .day,
      .month {
        position: relative;
        z-index: 2;
        color: #ffffff;
      }
    }

    .line {
      opacity: 0;
    }
  }

  // 悬停行：箭头圆圈紫底白箭头（设计稿中的"选中"即 hover 状态）
  &:hover .notice-arrow {
    background: #7225a6;
    color: #ffffff;
  }

  .notice-date {
    position: relative;
    width: 87px;
    flex-shrink: 0;
    margin-top: 0;
    z-index: 1;

    .day {
      width: 59px;
      height: 64px;
      font-family:
        Alibaba PuHuiTi 3,
        Alibaba PuHuiTi 30;
      font-weight: 900;
      font-size: 50px;
      color: #333333;
      line-height: 64px;
      text-align: left;
      font-style: normal;
      text-transform: none;
    }
    .month {
      min-width: 71px;
      height: 31px;
      font-family:
        Alibaba PuHuiTi 3,
        Alibaba PuHuiTi 30;
      font-weight: normal;
      font-size: 18px;
      color: #333333;
      line-height: 31px;
      text-align: left;
      font-style: normal;
      text-transform: none;
    }
  }
  .line {
    flex-shrink: 0;
    width: 25px;
    height: 0px;
    border: 1px solid #666666;
    border-radius: 0;
    margin-right: 8px;
    margin-top: -13px;
  }
  .notice-main {
    flex: 1;
    min-width: 0;
  }
  // 右侧箭头圆圈：默认浅灰底 + 灰色箭头
  .notice-arrow {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    margin: 0 40px 0 20px;
    border-radius: 50%;
    background: #fafafa;
    color: #999999;
    font-size: 24px;
    transition:
      background-color 0.2s ease,
      color 0.2s ease;
  }
  .notice-title {
    width: 100%;
    height: 28px;
    margin: 0px 0px 8px 0px;
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 24px;
    color: #333333;
    line-height: 28px;
    text-align: left;
    font-style: normal;
    text-transform: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .notice-time {
    min-width: 140px;
    height: 22px;
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 14px;
    color: #999999;
    line-height: 22px;
    text-align: left;
    font-style: normal;
    text-transform: none;
  }
  .notice-badge {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 77px;
    height: 73px;
    background: url('@/assets/images/notice-date-badge.png') center center / 100% 100% no-repeat;
    color: #ffffff;
    font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  }

  .notice-cover__img {
    display: block;
    flex-shrink: 0;
    width: 220px;
    height: 136px;
    margin-left: 23px;
    object-fit: cover;
  }

  .notice-badge__month {
    font-size: 12px;
    font-weight: 400;
    line-height: 16px;
  }

  .notice-badge__day {
    font-size: 32px;
    font-weight: 700;
    line-height: 36px;
  }

  .notice-cover__img + .notice-main {
    margin-left: 28px;
  }

  .notice-desc {
    width: 100%;
    height: 44px;
    font-family:
      Alibaba PuHuiTi 3,
      Alibaba PuHuiTi 30;
    font-weight: normal;
    font-size: 14px;
    color: #3d3d3d;
    line-height: 22px;
    text-align: left;
    font-style: normal;
    text-transform: none;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    word-break: break-all; // 防止长单词溢出
  }
}

.notice-pager {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: 1446px;
  height: 30px;
  margin: auto auto 25px;

  :deep(.el-pagination) {
    width: 591px;
    height: 30px;
    justify-content: flex-end;
  }

  :deep(.el-pagination.is-background .btn-prev),
  :deep(.el-pagination.is-background .btn-next),
  :deep(.el-pagination.is-background .el-pager li) {
    min-width: 30px;
    height: 30px;
    margin: 0 4px;
    border-radius: 4px;
    background: #faf9fe;
    color: #404040;
  }

  // 当前页码：紫底白字 + 蓝色边框（覆盖 Element Plus 默认高亮）
  :deep(.el-pagination.is-background .el-pager li.is-active) {
    background: #7225a6;
    color: #ffffff;
    border: 1px solid #177fff;
  }

  :deep(.el-pagination .el-select),
  :deep(.el-pagination .el-input) {
    height: 30px;
  }
}
</style>
