<!--
  标题：      home.vue
  功能：      数据产权登记门户首页
  说明：      门户模式首页 Banner 与快捷入口
-->
<template>
  <div class="portal-home">
    <section class="portal-banner" v-loading="bannerLoading">
      <el-carousel v-if="bannerList.length" class="portal-banner__carousel" height="517px" :interval="5000" arrow="always">
        <el-carousel-item v-for="item in bannerList" :key="item.bannerId">
          <img
            :src="item.logoUrl"
            class="portal-banner__image"
            :class="{ 'portal-banner__image--clickable': item.jumpLink }"
            :alt="item.bannertTitle"
            @click="handleBannerClick(item)"
          />
        </el-carousel-item>
      </el-carousel>
    </section>

    <section class="portal-services">
      <h2 class="portal-services__title">核心服务入口</h2>
      <div class="portal-services__list">
        <div
          v-for="item in serviceCards"
          :key="item.title"
          class="portal-services__card"
          @click="goPage(item.path)"
        >
          <div class="portal-services__card-body">
            <div class="portal-services__card-content">
              <h3 class="portal-services__card-title">{{ item.title }}</h3>
              <div class="portal-services__tags">
                <span v-for="tag in item.tags" :key="tag" class="portal-services__tag">{{ tag }}</span>
              </div>
              <p class="portal-services__card-desc">{{ item.desc }}</p>
            </div>
            <img :src="item.icon" class="portal-services__icon" alt="" />
          </div>
          <button type="button" class="portal-services__btn" @click.stop="goPage(item.path)">
            {{ item.btnText }}
          </button>
        </div>
      </div>
    </section>

    <section class="portal-news">
      <div class="portal-news__inner">
        <div class="portal-news__header">
          <h2 class="portal-news__title">最新公示动态</h2>
          <router-link class="portal-news__more" to="/portal/publicHall">查看全部</router-link>
        </div>

        <ul v-loading="newsLoading" class="portal-news__list">
          <li
            v-for="item in newsList"
            :key="item.id"
            class="portal-news__item"
            @click="goPage('/portal/publicHall')"
          >
            <div class="portal-news__item-main">
              <h3 class="portal-news__item-title">{{ item.title }}</h3>
              <div class="portal-news__item-footer">
                <p class="portal-news__item-meta">登记单位：{{ item.dataHolder }}</p>
                <p class="portal-news__item-meta">公示期：{{ item.periodStart }} 至 {{ item.periodEnd }}</p>
              </div>
            </div>
            <span class="portal-news__badge">剩余时间：{{ item.remainDays }}天</span>
          </li>
          <el-empty v-if="!newsLoading && !newsList.length" description="暂无公示动态" />
        </ul>
      </div>
    </section>

    <section class="portal-partners">
      <div class="portal-partners__inner">
        <h2 class="portal-partners__title">合作伙伴</h2>
        <div v-if="partnerList.length" class="portal-partners__row" :class="{ 'portal-partners__row--static': !partnerScrollEnabled }">
          <div
            class="portal-partners__track"
            :class="{ 'portal-partners__track--scroll': partnerScrollEnabled }"
            :style="partnerScrollEnabled ? { animationDuration: '30s' } : undefined"
          >
            <div
              v-for="groupIndex in partnerScrollEnabled ? 2 : 1"
              :key="groupIndex"
              class="portal-partners__group"
              :aria-hidden="partnerScrollEnabled && groupIndex === 2"
            >
              <div
                v-for="partner in partnerList"
                :key="`${groupIndex}-${partner.parterId}`"
                class="portal-partners__item"
                :class="{ 'portal-partners__item--clickable': !!partner.jumpLink }"
                @click="handlePartnerClick(partner)"
              >
                <img :src="partner.logoUrl" class="portal-partners__logo" :alt="partner.parterTitle" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup name="PortalHome">
import entrance1 from '@/assets/images/entrance1.png';
import entrance2 from '@/assets/images/entrance2.png';
import entrance3 from '@/assets/images/entrance3.png';
import menhuBanner from '@/assets/images/menhu-banner.png';
import {
  listBanner,
  type BannerListResult,
  type DataPropertyBannerVo
} from '@/api/dataProperty/banner';
import {
  listPartner,
  type DataPropertyPartnerVo,
  type PartnerListResult
} from '@/api/dataProperty/partner';
import {
  listPublicHall,
  mapPublicHallItem,
  type PublicHallItem,
  type PublicHallListResult
} from '@/api/dataProperty/publicHall';
import { resolveOssEchoFile } from '@/api/dataProperty/oss';
import { toSafeId } from '@/utils/json';

import { DATA_PROPERTY_REGISTRATION_PATH } from '@/views/portal/constants';

const router = useRouter();

interface PortalBanner {
  bannerId: string;
  bannertTitle: string;
  logoUrl: string;
  jumpLink: string;
  sort: number;
}

const createFallbackBanner = (): PortalBanner => ({
  bannerId: 'default',
  bannertTitle: '',
  logoUrl: menhuBanner,
  jumpLink: '',
  sort: 0
});

const normalizeBanner = (item: DataPropertyBannerVo): PortalBanner => {
  const echo = resolveOssEchoFile(item);
  return {
    bannerId: toSafeId(item.bannerId),
    bannertTitle: item.bannertTitle ?? '',
    logoUrl: echo.url,
    jumpLink: item.jumpLink ?? '',
    sort: Number(item.sort ?? 0)
  };
};

const bannerList = ref<PortalBanner[]>([]);
const bannerLoading = ref(false);

const getBannerList = async () => {
  bannerLoading.value = true;
  try {
    const res = (await listBanner({
      pageNum: 1,
      pageSize: 100,
      status: '1'
    })) as BannerListResult;
    const list = (res.rows ?? []).map(normalizeBanner).sort((a, b) => a.sort - b.sort);
    bannerList.value = list.length > 0 ? list : [createFallbackBanner()];
  } catch {
    bannerList.value = [createFallbackBanner()];
  } finally {
    bannerLoading.value = false;
  }
};

const handleBannerClick = (item: PortalBanner) => {
  if (!item.jumpLink) return;

  if (/^https?:\/\//i.test(item.jumpLink)) {
    window.open(item.jumpLink, '_blank');
    return;
  }

  router.push(item.jumpLink);
};

const serviceCards = [
  {
    title: '公示大厅',
    tags: ['登记查询', '证书验证'],
    desc: '查看正在公示中的产权登记，提出异议，保障公众知情权',
    btnText: '进入公示大厅',
    path: '/portal/publicHall',
    icon: entrance1
  },
  {
    title: '产权登记',
    tags: ['进度查看', '证书查看'],
    desc: '发起各类产权登记申请，查看申请进度和已颁证书',
    btnText: '发起产权登记',
    path: DATA_PROPERTY_REGISTRATION_PATH,
    icon: entrance2
  },
  {
    title: '证书核验',
    tags: ['查看证书'],
    desc: '输入证书编号验证产权证书真伪，查看证书详情',
    btnText: '证书核验',
    path: '/portal/certificateVerify',
    icon: entrance3
  }
];

const newsList = ref<PublicHallItem[]>([]);
const newsLoading = ref(false);

/** 首页最新公示动态（取公示大厅列表前几条） */
const getNewsList = async () => {
  newsLoading.value = true;
  try {
    const res = (await listPublicHall({
      pageNum: 1,
      pageSize: 5
    })) as unknown as PublicHallListResult;
    newsList.value = (res.rows ?? []).map(mapPublicHallItem);
  } catch (err) {
    console.error('首页公示动态请求失败：', err);
    newsList.value = [];
  } finally {
    newsLoading.value = false;
  }
};

interface PortalPartner {
  parterId: string;
  parterTitle: string;
  logoUrl: string;
  jumpLink: string;
  sort: number;
}

const normalizePartner = (item: DataPropertyPartnerVo): PortalPartner => {
  const echo = resolveOssEchoFile(item);
  return {
    parterId: toSafeId(item.parterId),
    parterTitle: item.parterTitle ?? '',
    logoUrl: echo.url,
    jumpLink: item.jumpLink ?? '',
    sort: Number(item.sort ?? 0)
  };
};

const partnerList = ref<PortalPartner[]>([]);
const partnerScrollEnabled = computed(() => partnerList.value.length >= 4);

const getPartnerList = async () => {
  try {
    const res = (await listPartner({
      pageNum: 1,
      pageSize: 99,
      status: '1'
    })) as unknown as PartnerListResult;
    partnerList.value = (res.rows ?? []).map(normalizePartner).sort((a, b) => a.sort - b.sort);
  } catch {
    partnerList.value = [];
  }
};

const handlePartnerClick = (partner: PortalPartner) => {
  if (!partner.jumpLink) return;

  if (/^https?:\/\//i.test(partner.jumpLink)) {
    window.open(partner.jumpLink, '_blank');
    return;
  }

  router.push(partner.jumpLink);
};

const goPage = (path: string) => {
  router.push(path);
};

onMounted(() => {
  getBannerList();
  getNewsList();
  getPartnerList();
});
</script>

<style lang="scss" scoped>
.portal-home {
  min-height: calc(100vh - 70px);
  background: #f5f7fb;
}

.portal-banner {
  width: 100%;
  height: 517px;
  overflow: hidden;

  :deep(.el-carousel__container) {
    height: 517px;
  }

  :deep(.el-carousel__arrow) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border: none;
    border-radius: 50%;
    background: rgba(243, 243, 244, 0.45);
    color: #999999;
    font-size: 28px;
    transition: background 0.2s ease;

    &:hover {
      background: rgba(243, 243, 244, 0.65);
    }
  }

  :deep(.el-carousel__arrow--left) {
    left: 135px;
  }

  :deep(.el-carousel__arrow--right) {
    right: 135px;
  }

  :deep(.el-carousel__indicators--horizontal) {
    bottom: 32px;
  }

  :deep(.el-carousel__indicator) {
    padding: 0 6px;

    .el-carousel__button {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: rgba(23, 127, 255, 0.25);
      opacity: 1;
    }

    &.is-active .el-carousel__button {
      width: 40px;
      height: 10px;
      border-radius: 5px;
      background: #177fff;
    }
  }
}

.portal-banner__carousel {
  width: 100%;
  height: 517px;
}

.portal-banner__image {
  display: block;
  width: 100%;
  height: 517px;
  object-fit: cover;
  object-position: center;
}

.portal-banner__image--clickable {
  cursor: pointer;
}

.portal-services {
  box-sizing: border-box;
  width: 100%;
  padding: 80px 0;
  background: #fff;
}

.portal-services__title {
  margin: 0 0 48px;
  color: #262626;
  font-size: 36px;
  font-weight: 400;
  line-height: 49px;
  text-align: center;
}

.portal-services__list {
  display: flex;
  flex-wrap: wrap;
  gap: 48px;
  justify-content: center;
  margin: 0 auto;
}

.portal-services__card {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 536px;
  height: 288px;
  padding: 32px 27px 24px 34px;
  background: linear-gradient(53deg, #fefefe 0%, #f0faff 100%);
  border-radius: 7px;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(20, 46, 92, 0.08);
  }
}

.portal-services__card-body {
  display: flex;
  flex: 1;
  justify-content: space-between;
  gap: 16px;
  min-height: 0;
}

.portal-services__card-content {
  flex: 1;
  min-width: 0;
}

.portal-services__card-title {
  color: #333333;
  font-size: 24px;
  font-weight: 400;
  line-height: 24px;
  text-align: left;
  margin-bottom: 20px;
}

.portal-services__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 20px;
}

.portal-services__tag {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  border: 1px solid rgba(255, 141, 26, 1);
  border-radius: 2px;
  color: rgba(255, 141, 26, 1);
  font-size: 12px;
  line-height: 1;
}

.portal-services__card-desc {
  font-family: Alibaba PuHuiTi 3.0, Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 14px;
  color: #404040;
  line-height: 19px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.portal-services__icon {
  flex-shrink: 0;
  width: 180px;
  height: 180px;
  object-fit: contain;
}

.portal-services__btn {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 475px;
  height: 50px;
  margin-top: auto;
  padding: 0;
  border: 2px solid #177fff;
  border-radius: 4px;
  background: transparent;
  color: #177fff;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  transition:
    color 0.2s ease,
    background 0.2s ease;

  &:hover {
    background: rgba(23, 127, 255, 0.06);
  }
}

.portal-news {
  box-sizing: border-box;
  width: 100%;
  height: 1019px;
  background: url('@/assets/images/image_12.png') center / cover no-repeat;
}

.portal-news__inner {
  box-sizing: border-box;
  width: 1034px;
  margin: 0 auto;
  padding: 80px 0 80px;
}

.portal-news__header {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 40px;
}

.portal-news__title {
  margin: 0;
  color: #262626;
  font-size: 36px;
  font-weight: 400;
  line-height: 49px;
  text-align: center;
}

.portal-news__more {
  position: absolute;
  right: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 103px;
  height: 44px;
  border-radius: 0;
  background: #ffffff;
  color: #177fff;
  font-size: 14px;
  line-height: 1;
  text-decoration: none;
  transition: opacity 0.2s ease;

  &:hover {
    opacity: 0.85;
  }
}

.portal-news__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.portal-news__item {
  box-sizing: border-box;
  position: relative;
  width: 1034px;
  height: 122px;
  padding: 24px 32px 20px 24px;
  border-radius: 12px;
  background: #ffffff;
  cursor: pointer;
  transition:
    box-shadow 0.2s ease,
    transform 0.2s ease;

  & + & {
    margin-top: 16px;
  }

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(20, 46, 92, 0.08);

    .portal-news__badge {
      background-image: url('@/assets/images/Vector.png');
      color: #ffffff;
    }
  }
}

.portal-news__item-main {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  min-width: 0;
}

.portal-news__badge {
  position: absolute;
  top: 0;
  right: 0;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 201px;
  height: 46px;
  padding: 0;
  background: url('@/assets/images/Vector_12.png') center / 100% 100% no-repeat;
  color: #177fff;
  font-size: 14px;
  line-height: 1;
  white-space: nowrap;
  transition:
    background-image 0.2s ease,
    color 0.2s ease;
}

.portal-news__item-title {
  margin: 0;
  padding-right: 200px;
  color: #262626;
  font-size: 20px;
  font-weight: 400;
  line-height: 34px;
}

.portal-news__item-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.portal-news__item-meta {
  margin: 0;
  color: #404040;
  font-size: 16px;
  font-weight: 400;
  line-height: 22px;
  white-space: nowrap;
}

.portal-partners {
  box-sizing: border-box;
  width: 100%;
  height: 426px;
  background: url('@/assets/images/Group.png') center bottom / cover no-repeat;
}

.portal-partners__inner {
  box-sizing: border-box;
  height: 100%;
  padding: 80px 110px 60px;
}

.portal-partners__title {
  margin: 0 0 48px;
  color: #262626;
  font-size: 36px;
  font-weight: 400;
  line-height: 49px;
  text-align: center;
}

.portal-partners__row {
  overflow: hidden;
  width: calc(292px * 4 + 24px * 3);
  max-width: 100%;
  margin: 0 auto;

  &--static {
    overflow: visible;
    display: flex;
    justify-content: center;
    width: auto;
  }
}

.portal-partners__track {
  display: flex;
  width: max-content;

  &--scroll {
    animation: partners-scroll linear infinite;
  }
}

.portal-partners__row--static .portal-partners__track {
  width: auto;
  justify-content: center;
}

.portal-partners__group {
  display: flex;
  flex-shrink: 0;
  gap: 24px;
  padding-right: 24px;
}

.portal-partners__row--static .portal-partners__group {
  padding-right: 0;
}

.portal-partners__row:hover .portal-partners__track--scroll {
  animation-play-state: paused;
}

@keyframes partners-scroll {
  from {
    transform: translateX(0);
  }

  to {
    transform: translateX(-50%);
  }
}

.portal-partners__item {
  box-sizing: border-box;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 292px;
  height: 180px;
  border-radius: 6px;
  background: #ffffff;

  &--clickable {
    cursor: pointer;
  }
}

.portal-partners__logo {
  display: block;
  max-width: 85%;
  max-height: 70%;
  width: auto;
  height: auto;
  object-fit: contain;
}


</style>
