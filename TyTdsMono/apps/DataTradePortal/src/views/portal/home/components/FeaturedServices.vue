<!--
  标题：      FeaturedServices.vue
  功能：      首页「特色业务」板块：16 张整图沉浸卡 + 点击跳转 / 详情弹窗
  说明：      数据来自 data/services.ts；卡片 data-href 预留外链（为空时弹 el-dialog 展示详情）；
              点击优先级：route 站内跳转 → platform 字典取址直开（不判断登录） → href 外链 → 详情弹窗；
              背景为效果图同款「深紫→浅紫」渐变过渡带
  当前版本：  1.9
  创建人：    沈鑫
  创建信息：  Created by 沈鑫 on 2026-12-03
  修改记录：
  修改人：    沈鑫
    -  2026-12-03：创建：首页深紫改版特色服务板块；移除左上角紫色雾光装饰（深色过渡带上形成左侧色差）；正文文字整体 +2px（板块标题与卡片 h3/h4 小标题除外）；板块根元素挂 v-reveal 滚动淡入（进入视口 12% 触发）
    -  2026-12-04：修复详情弹窗位置随滚动偏上/偏下的问题：el-dialog 加 append-to-body（fixed 遮罩被板块常驻 transform 接管为包含块所致），并全局将 .reveal.on 的 transform 改为 none 根除该类问题
    -  2026-12-07：卡片标题限制单行展示，超长省略（h4 加 min-width:0/nowrap/ellipsis 并配 title 悬浮查看全称），标签加 flex-shrink:0 且头部取消换行，修复长标题把标签挤到下一行的问题；卡片点击新增 route 站内跳转分支（仅「高质量数据集发布」跳转 /high-quality-dataset，「高质量数据集测评」保持弹窗），优先级 route → platform → href → 详情弹窗；「数据交易」卡片走工作台同款 SSO 逻辑跳转数据交易平台（jumpToDataTradePlatform，未登录直接跳 4A 统一认证，失败降级站内登录页）；「资产登记」卡片按数据交易平台工作台跳转逻辑（字典取址直开，不走 oauthOutbound）跳转产权登记平台；补齐 3 张缺失封面（svc-14/15/16），板块文案与卡片数量由 13 校正为 16（对齐原型页）；板块标题「特色服务」更名为「特色业务」（英文副标同步改为 Featured Business，与顶栏「特色业务」菜单一致）；「数据交易」卡片跳转改为字典直开（与资产登记一致，不判断登录状态，去除工作台 SSO 与 4A 降级逻辑，移除 jumpToDataTradePlatform/goUamLogin）
    -  2026-12-09：将 v-reveal 从板块根元素下沉至内容容器 .section-inner，避免板块背景随内容一起淡出而在模块之间露出页面底色
-->
<template>
  <section id="eco" class="featured-services">
    <!-- v-reveal 挂在内容容器而非板块根元素：保持板块背景常驻，避免淡入时模块之间露出页面底色 -->
    <div v-reveal class="section-inner">
      <PortalSectionTitle en="Featured Business" cn="特色业务" desc="16 项服务，覆盖数据确权、流通交易、资产化与持续运营的完整链路。" white />

      <div class="svc-grid">
        <div
          v-for="(v, i) in services"
          :key="v.no"
          class="svc-card"
          :class="{ 'svc-long': v.name.length > 11 }"
          role="button"
          tabindex="0"
          :aria-label="`${v.name}：点击进入`"
          @click="handleClick(i)"
          @keydown.enter.prevent="handleClick(i)"
          @keydown.space.prevent="handleClick(i)"
        >
          <div class="svc-cover"><img :src="v.cover" :alt="v.name" loading="lazy" /></div>
          <span class="svc-idx">{{ v.no }}</span>
          <div class="svc-panel">
            <div class="svc-head">
              <!-- title 保留完整名称，卡片内单行省略，避免长标题把右侧标签挤到下一行 -->
              <h4 :title="v.name">{{ v.name }}</h4>
              <span class="svc-tag">{{ v.tag }}</span>
            </div>
            <p class="svc-desc">{{ v.summary }}</p>
            <div class="svc-chips">
              <span v-for="c in v.chips" :key="c">{{ c }}</span>
            </div>
            <div class="svc-act"><span>点击进入</span><b class="arr">→</b></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 详情弹窗：href 为空时展示（接入平台地址后可改为直接跳转）；
         append-to-body 必须保留——遮罩为 fixed 定位，若渲染在板块内部会被板块常驻 transform 接管为包含块，导致弹窗位置随滚动偏上/偏下 -->
    <el-dialog v-model="dialogVisible" :title="current?.name" width="560px" align-center append-to-body>
      <template v-if="current">
        <p class="sm-tag">{{ current.tag }}</p>
        <p v-for="(p, i) in current.details" :key="i" class="sm-para">{{ p }}</p>
        <div class="sm-chips">
          <span v-for="c in current.chips" :key="c">{{ c }}</span>
        </div>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import PortalSectionTitle from './PortalSectionTitle.vue';
import { SERVICES, type PortalService } from '../data/services';
import { vReveal } from '../reveal';
import { jumpToDataTradePlatform, redirectToDataTradePlatformUamLogin } from '@/utils/jumpToDataTradePlatform';
import { getWorkbenchPlatformUrl, type WorkbenchPlatformKey } from '@/config/workbenchPlatform';

const router = useRouter();
const services = SERVICES;
const activeIndex = ref(0);
const dialogVisible = ref(false);
const current = computed<PortalService | undefined>(() => services[activeIndex.value]);

/**
 * 外部平台跳转（按平台区分，对齐数据交易平台工作台逻辑）：
 * - data-trade（数据交易平台）：已登录门户 → SSO 新窗打开平台；未登录 → 新标签页打开平台由平台 4A 门禁登录（勿用门户 uam/entry）
 * - 其它平台（如 registration 产权登记平台）：字典取址后新窗口直开（对齐工作台 2026-11-06 起「不再 oauthOutbound」逻辑）
 */
const jumpToPlatform = async (key: WorkbenchPlatformKey) => {
  if (key === 'data-trade') {
    const result = await jumpToDataTradePlatform();
    if (result === 'need-login') {
      await redirectToDataTradePlatformUamLogin();
    }
    return;
  }
  const base = await getWorkbenchPlatformUrl(key);
  if (!base) {
    ElMessage.warning('该平台暂未配置跳转地址');
    return;
  }
  window.open(base, '_blank');
};

/**
 * 卡片点击，按优先级处理：
 * 1. route：站内路由跳转（如高质量数据集发布 → /high-quality-dataset）；
 * 2. platform：字典取址后新窗口直开外部平台（如数据交易 → 数据交易平台、资产登记 → 产权登记平台）；
 * 3. href：预留外链平台地址，新窗口打开；
 * 4. 均未配置：展示详情弹窗
 */
const handleClick = async (i: number) => {
  const svc = services[i];
  if (svc.route) {
    router.push(svc.route);
    return;
  }
  if (svc.platform) {
    await jumpToPlatform(svc.platform);
    return;
  }
  if (svc.href) {
    window.open(svc.href, '_blank', 'noopener');
    return;
  }
  activeIndex.value = i;
  dialogVisible.value = true;
};
</script>

<style lang="scss" scoped>
.featured-services {
  position: relative;
  padding: 150px 6vw 110px;
  background-color: #f7f4fe;
  background-image: linear-gradient(180deg, #170c48 0%, #221457 16%, #3b2a7c 30%, #6e5c9f 44%, #a296c6 58%, #cfc6e2 72%, #ebe6f5 86%, #f7f4fe 100%);
  background-repeat: no-repeat;
  background-position: top center;
  background-size: 100% 640px;
}

.section-inner {
  position: relative;
  z-index: 1;
  max-width: 1440px;
  margin: 0 auto;
}

.svc-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 22px;
}

.svc-card {
  position: relative;
  height: 425px;
  border-radius: 18px;
  overflow: hidden;
  // background: #fff;
  border: 1px solid rgba(124, 50, 174, 0.12);
  box-shadow: 0 10px 30px rgba(60, 30, 120, 0.08);
  cursor: pointer;
  transition:
    transform 0.42s cubic-bezier(0.22, 0.8, 0.26, 1),
    box-shadow 0.42s ease,
    border-color 0.42s ease;

  &:hover {
    transform: translateY(-6px);
    border-color: rgba(124, 50, 174, 0.3);
    box-shadow: 0 24px 52px rgba(60, 30, 120, 0.18);

    .svc-cover img {
      transform: scale(1.06);
    }

    .svc-act {
      background: linear-gradient(90deg, #7c32ae, #5629cb);
      border-top-color: transparent;
      color: #fff;
    }

    .arr {
      transform: translateX(4px);
    }
  }

  &:focus-visible {
    outline: 2px solid rgba(109, 59, 212, 0.5);
    outline-offset: 3px;
  }
}

.svc-cover {
  position: absolute;
  inset: 0;
  background: #f4f0fc;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 40%;
    transition: transform 0.7s cubic-bezier(0.22, 0.8, 0.26, 1);
  }
}

.svc-idx {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 3;
  padding: 7px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.86);
  border: 1px solid rgba(124, 50, 174, 0.14);
  backdrop-filter: blur(6px);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 1px;
  color: #5a3ea8;
}

.svc-panel {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 2;
  padding: 18px 20px 0;
  border-radius: 18px 18px 0 0;
  background: #fff;
  box-shadow: 0 -10px 26px rgba(60, 30, 120, 0.1);
}

.svc-head {
  display: flex;
  align-items: flex-start;
  /* 禁止换行：标题超长时单行省略，标签始终与标题同一行 */
  flex-wrap: nowrap;
  gap: 8px 10px;
  margin-bottom: 8px;

  h4 {
    flex: 1 1 auto;
    min-width: 0; // 允许收缩，配合 overflow 生效
    margin: 0;
    font-size: 22px;
    font-weight: 800;
    letter-spacing: 0.5px;
    line-height: 1.22;
    color: #1a1230;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.svc-long h4 {
  font-size: 17.5px;
  letter-spacing: 0.2px;
  line-height: 1.3;
}

.svc-tag {
  flex-shrink: 0; // 标签不参与收缩，保持完整展示
  margin-left: auto;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid rgba(109, 59, 212, 0.16);
  background: #f4eefd;
  color: #6d3bd4;
  font-size: 13.5px;
  letter-spacing: 1.1px;
  white-space: nowrap;
}

.svc-desc {
  margin: 0;
  min-height: 45px;
  font-size: 14.8px;
  line-height: 1.75;
  color: #4a4166;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.svc-chips {
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 6px;
  height: 52px;
  margin-top: 10px;
  overflow: hidden;

  span {
    padding: 3px 9px;
    border-radius: 999px;
    border: 1px solid rgba(124, 50, 174, 0.12);
    background: #f5f0fd;
    color: #5b4a85;
    font-size: 12.5px;
  }
}

.svc-act {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 12px -20px 0;
  padding: 12px 20px;
  border-top: 1px solid rgba(124, 50, 174, 0.1);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 1.5px;
  color: #6d3bd4;
  transition:
    background 0.38s ease,
    color 0.38s ease;

  .arr {
    font-size: 16px;
    transition: transform 0.38s ease;
  }
}

.sm-tag {
  display: inline-block;
  margin-bottom: 12px;
  padding: 3px 12px;
  border-radius: 999px;
  background: #f4eefd;
  color: #6d3bd4;
  font-size: 14px;
}

.sm-para {
  margin-bottom: 12px;
  font-size: 16px;
  line-height: 1.9;
  color: #4a4166;
}

.sm-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  span {
    padding: 4px 12px;
    border-radius: 999px;
    background: #f5f0fd;
    color: #5b4a85;
    font-size: 14px;
  }
}

@media (max-width: 1279px) {
  .svc-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 979px) {
  .svc-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 679px) {
  .svc-grid {
    grid-template-columns: 1fr;
  }
  .svc-card {
    height: 390px;
  }
  .featured-services {
    padding: 110px 6vw 90px;
    background-size: 100% 520px;
  }
}
</style>
