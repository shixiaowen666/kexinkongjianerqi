<template>
  <section class="featured-areas">
    <div class="featured-areas__inner">
      <SectionTitle title="特色区域" subtitle="特色赋能空间，共建共享生态群" />
      <div class="featured-areas__carousel">
        <img :src="arrowLeftIcon" alt="上一组" @click="prev" />

        <div class="featured-areas__track">
          <div v-for="item in visibleItems" :key="item.zoneId" class="area-card" @click="handleAreaClick(item)">
            <div class="area-card__cover">
              <img :src="item.backgroundUrl" :alt="item.zoneTitle" />
            </div>
            <div class="area-card__avatar">
              <div class="circle_area">MORE</div>
            </div>
            <div class="area-card__body">
              <div class="area-card__title">{{ item.zoneTitle }}</div>
              <div class="area-card__desc">{{ item.zoneDesc }}</div>
            </div>
          </div>
        </div>

        <img :src="arrowRightIcon" alt="下一组" @click="next" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import arrowLeftIcon from '@/assets/images/home/arrow-left.svg';
import arrowRightIcon from '@/assets/images/home/arrow-right.svg';
import SectionTitle from './SectionTitle.vue';
import { getSpecialZoneList } from '@/api/portal/specialArea';
import type { RemoteSpecialZoneVo } from '@/api/portal/specialArea/types';

const router = useRouter();

const areaList = ref<RemoteSpecialZoneVo[]>([]);
const currentIndex = ref(0);

/** 拉取已发布的特色专区列表 */
const fetchAreaList = async () => {
  try {
    const res = await getSpecialZoneList({
      publishStatus: '1',
      pageNum: 1,
      pageSize: 100,
      orderByColumn: 'sortOrder',
      isAsc: 'asc'
    });
    areaList.value = res.rows ?? [];
  } catch (e) {
    console.error('获取特色专区列表失败', e);
    areaList.value = [];
  }
};

onMounted(() => {
  fetchAreaList();
});

const visibleItems = computed(() => {
  const len = areaList.value.length;
  if (len === 0) return [];
  // 不足 3 个时直接全部展示，否则取 3 个轮播
  const count = Math.min(3, len);
  const indices = Array.from({ length: count }, (_, offset) => (currentIndex.value + offset) % len);
  return indices.map((i) => areaList.value[i]);
});

const prev = () => {
  const len = areaList.value.length;
  if (len === 0) return;
  currentIndex.value = (currentIndex.value - 1 + len) % len;
};

const next = () => {
  const len = areaList.value.length;
  if (len === 0) return;
  currentIndex.value = (currentIndex.value + 1) % len;
};

const handleAreaClick = (item: RemoteSpecialZoneVo) => {
  router.push({ name: 'SpecialAreaDetail', query: { zoneId: item.zoneId } });
};
</script>

<style lang="scss" scoped>
.featured-areas {
  box-sizing: border-box;
  padding: 64px 24px;
  background: #edf4ff;

  :deep(.section-title) {
    margin-bottom: 0;
  }
}

.featured-areas__inner {
  width: 100%;
  max-width: 1510px;
  margin: 0 auto;
}

.featured-areas__carousel {
  display: flex;
  align-items: center;
  gap: 37px;
  margin-top: 55px;
  img {
    width: 50px;
    cursor: pointer;
  }
}

.featured-areas__track {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  justify-content: center;
  gap: 20px;
  min-width: 0;
}

.area-card {
  position: relative;
  width: 100%;
  background: #ffffff;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
  cursor: pointer;
}

.area-card__cover {
  width: 100%;
  aspect-ratio: 432 / 422;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.area-card__avatar {
  position: relative;
  z-index: 1;
  width: 70px;
  height: 70px;
  margin: -35px 0 -35px 36px;
  border-radius: 50%;
  overflow: hidden;
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  .circle_area {
    width: 66px;
    height: 66px;
    background: #2a5dd3;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-weight: bold;
  }
}

.area-card__body {
  box-sizing: border-box;
  padding: 46px 20px 24px;
}

.area-card__title {
  margin: 0 0 12px;
  font-weight: 400;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 34px;
  color: #262626;
  line-height: 48px;
  text-align: left;
  font-style: normal;
  text-transform: none;

}

.area-card__desc {
  margin: 0;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 18px;
  color: #404040;
  line-height: 28px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  font-weight: 400;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

@media (max-width: 992px) {
  .featured-areas__track {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .featured-areas__carousel {
    gap: 20px;
  }

  .area-card__avatar {
    margin-left: 24px;
  }

  .area-card__body {
    height: auto;
    min-height: 180px;
    padding: 46px 18px 22px;
  }

  .area-card__title {
    font-size: 28px;
  }

  .area-card__desc {
    font-size: 16px;
  }
}

@media (max-width: 800px) {
  .featured-areas__track {
    grid-template-columns: 1fr;
  }

  .carousel-btn {
    display: none;
  }
}

@media (max-width: 576px) {
  .area-card__avatar {
    margin-left: 20px;
  }

  .area-card__title {
    font-size: 24px;
  }

  .area-card__desc {
    font-size: 15px;
  }
}
</style>
