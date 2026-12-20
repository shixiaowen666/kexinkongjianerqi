<!--
  标题：      HotProducts.vue
  功能：      首页「热门产品」板块：6 张产品卡（标签 / 简介 / 价格 / 立即选购）
  说明：      调用 getZoneProducts 接口（专区产品展示，仅已推荐产品，旧版「推荐产品」数据源）；
              接口无数据或失败时展示 el-empty 空状态（不做兜底 mock）；计量单位走本地常量 LISTING_PRICING_UNIT 转中文；
              点击「立即选购」：未登录跳 4A 统一认证，已登录跳交易大厅产品详情
  当前版本：  1.6
  创建人：    沈鑫
  创建信息：  Created by 沈鑫 on 2026-12-03
  修改记录：
  修改人：    沈鑫
    -  2026-12-03：创建：首页深紫改版热门产品板块（接口 + mock 兜底）；正文文字整体 +2px（板块标题与卡片 h3/h4 小标题除外）；板块根元素挂 v-reveal 滚动淡入（进入视口 12% 触发）；“面议”类纯文字价格仅显示文字本身，不展示 ¥ 前缀与单位后缀；产品标题单行、详情双行超出省略；收紧卡片右侧留白并让图片区随卡片高度拉伸填满，消除图片下方留白；数据源由 getDataProductList 切换为 getZoneProducts（专区已推荐产品，即旧版首页「推荐产品」接口），价格取 pricingAmount、单位走 listing_pricing_unit 字典、产品 id 取 prodId
    -  2026-12-04：左侧图片区标签改为单行文本超出省略（容器 max-width 限制在图片区内，子项 nowrap + ellipsis）；接口无数据或失败时改为展示 el-empty 空状态，移除 data/products.ts 的 MOCK_PRODUCTS 兜底（该文件已删除），卡片图区底色改为组件内置调色板；价格展示规则收紧：金额与计量单位任一为空一律显示“面议”
    -  2026-12-07：「立即选购」点击增加登录校验，未登录提示“请先登录”并跳转站内登录页 /login，已登录行为不变；登录跳转改为 4A 统一认证（GET /auth/uam/entry 取址整页跳转，失败降级 /login），点击事件仍只绑定在「立即选购」按钮上、整卡不可点击
    -  2026-12-09：将 v-reveal 从板块根元素下沉至内容容器 .section-inner，避免板块背景随内容一起淡出而在模块之间露出页面底色
    -  2026-12-11：「立即选购」无产品 id 时跳转数据市场拆分后的数据产品页 /data-product（原 /trade-hall）
    -  2026-12-15：浅蓝背景/边框/文字色统一替换为门户浅紫（如 #e8f3ff 类）；计量单位由 listing_pricing_unit 字典改为本地常量 LISTING_PRICING_UNIT，移除对应 useDict 请求
-->
<template>
  <section id="products" class="hot-products">
    <!-- v-reveal 挂在内容容器而非板块根元素：保持板块背景常驻，避免淡入时模块之间露出页面底色 -->
    <div v-reveal class="section-inner">
      <PortalSectionTitle en="Hot Products" cn="热门产品" desc="精选行业数据产品 —— 从工业能源到金融服务，从信用风控到数字文博。" />
      <!-- 接口无数据 / 失败时展示空状态，不做兜底 mock；加载完成前不展示，避免闪空态 -->
      <el-empty v-if="loaded && !products.length" class="prod-empty" description="暂无推荐产品" :image-size="110" />
      <div v-else class="prod-grid">
        <div v-for="(p, i) in products" :key="p.name" class="prod-card">
          <div class="prod-img" :style="{ background: p.bg }">
            <div class="ptags">
              <span v-for="t in p.tags" :key="t">{{ t }}</span>
            </div>
            <span class="prod-symbol">{{ ['▦', '◫', '△', '⚡', '⇄', '☁'][i % 6] }}</span>
          </div>
          <div class="prod-body">
            <h4>{{ p.name }}</h4>
            <p class="pdesc">{{ p.desc }}</p>
            <div class="prod-foot">
              <div class="prod-price">
                <!-- 价格含数字时展示 ¥ 前缀与单位后缀；纯文字价格（如“面议”）仅显示文字本身 -->
                <template v-if="hasDigit(p.price)"
                  >¥{{ p.price }}<span class="u">{{ p.unit }}</span></template
                >
                <template v-else>{{ p.price }}</template>
              </div>
              <button class="prod-buy" type="button" @click="handleBuy(i)">立即选购</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import PortalSectionTitle from './PortalSectionTitle.vue';
import { getZoneProducts } from '@/api/portal/specialArea';
import { getToken } from '@/utils/auth';
import { getUamLoginEntry } from '@/api/login';
import { vReveal } from '../reveal';
import { LISTING_PRICING_UNIT } from '@/utils/dict';

/** 卡片视图模型 */
interface ProductCard {
  name: string;
  tags: string[];
  desc: string;
  price: string;
  unit: string;
  mtr: string;
  bg: string;
}

/* 卡片图区底色调色板（深紫系渐变轮换，保证多张卡片底色不重复） */
const PRODUCT_BGS = [
  'linear-gradient(135deg,#0c2d48,#164e63 60%,#3730a3)',
  'linear-gradient(135deg,#1e1b4b,#312e81 60%,#4c1d95)',
  'linear-gradient(135deg,#3b1d2e,#5b2333 55%,#7c2d4f)',
  'linear-gradient(135deg,#231a55,#3b23a0 55%,#5629cb)',
  'linear-gradient(135deg,#1a1045,#4a2aa8 55%,#7c32ae)',
  'linear-gradient(135deg,#160e3e,#3b23a0 55%,#6b3fd6)'
];

/** 计量单位字典码转中文（code → label，取不到时原样返回） */
const getPricingUnitLabel = (unit?: string) => {
  if (!unit) return '';
  return LISTING_PRICING_UNIT.find((item) => String(item.value) === String(unit))?.label || unit;
};

const router = useRouter();
const products = ref<ProductCard[]>([]);
/** 接口请求是否已完成（完成后仍无数据才展示空状态，避免加载中闪空态） */
const loaded = ref(false);

/** 价格是否含数字（可量化金额，如 “8.8万”“120”）；纯文字价格（如“面议”）不展示 ¥ 前缀与单位后缀 */
const hasDigit = (price: string) => /[0-9]/.test(price);
const productIds = ref<string[]>([]);

/** 接口返回字段 → 卡片视图模型；接口无数据 / 失败时展示空状态（不使用兜底 mock） */
const loadProducts = async () => {
  try {
    // 专区产品展示接口（仅返回已推荐 is_recommend = 1 的产品，即旧版首页「推荐产品」数据源）
    const res: any = await getZoneProducts();
    const rows = res?.rows ?? [];
    if (rows.length) {
      products.value = rows.slice(0, 6).map((item: any, i: number) => {
        // 价格展示规则：金额与计量单位都存在才显示 ¥+单位；任一为空一律按“面议”处理
        const amount = item.pricingAmount;
        const unit = getPricingUnitLabel(item.pricingUnit);
        const hasPrice = amount != null && amount !== '' && !!unit;
        return {
          name: item.productName || '数据产品',
          tags: [item.industryName || item.productTypeName || '数据产品', item.productTypeName || '数据产品'],
          desc: item.productDesc || '暂未提供产品说明',
          price: hasPrice ? String(amount) : '面议',
          unit,
          mtr: item.deliveryModeName || 'API 接口',
          bg: PRODUCT_BGS[i % PRODUCT_BGS.length]
        };
      });
      productIds.value = rows.slice(0, 6).map((item: any) => String(item.prodId ?? ''));
    }
  } catch (err) {
    console.warn('[home] 热门产品接口不可用，展示空状态', err);
  } finally {
    loaded.value = true;
  }
};

/**
 * 未登录跳 4A 统一认证（GET /auth/uam/entry 换地址整页跳转）；
 * 获取地址失败时降级站内登录页，避免用户点击后无响应
 */
const goUamLogin = async () => {
  try {
    const res: any = await getUamLoginEntry();
    const url = res?.data?.url || res?.url;
    if (url) {
      window.location.href = url;
      return;
    }
  } catch (e) {
    console.log('[4A] /auth/uam/entry?purpose=login 失败', e);
  }
  router.push('/login');
};

/**
 * 「立即选购」按钮点击：未登录跳 4A 统一认证；已登录跳交易大厅产品详情
 */
const handleBuy = async (i: number) => {
  // 未登录拦截：无 token 视为未登录
  if (!getToken()) {
    ElMessage.warning('请先登录');
    await goUamLogin();
    return;
  }
  const id = productIds.value[i];
  router.push(id ? `/trade-hall/detail/${id}` : '/data-product');
};

onMounted(loadProducts);
</script>

<style lang="scss" scoped>
.hot-products {
  padding: 96px 6vw 120px;
  // background: linear-gradient(180deg, rgba(247, 244, 254, 0) 0%, rgba(23, 13, 63, 0.02) 45%, rgba(38, 26, 84, 0.05) 75%, #e9e4f1 100%);
  background: linear-gradient(180deg, #eae2f6 0%, #eae2f6 42%, #eae2f6 100%);
}
.section-inner {
  max-width: 1440px;
  margin: 0 auto;
}
.prod-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}
.prod-card {
  display: flex;
  border-radius: 16px;
  overflow: hidden;
  background: #fff;
  border: 1px solid rgba(124, 50, 174, 0.16);
  box-shadow: 0 4px 18px rgba(45, 30, 140, 0.06);
  transition: all 0.4s ease;

  &:hover {
    transform: translateY(-8px);
    border-color: rgba(124, 50, 174, 0.45);
    box-shadow: 0 16px 38px rgba(124, 50, 174, 0.14);
  }
}
.prod-img {
  position: relative;
  flex: none;
  width: 178px;
  /* min-height 保底 178，其余情况随卡片高度拉伸，保证图片区始终填满、下方不留白 */
  min-height: 178px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-right: 1px solid rgba(124, 50, 174, 0.1);
}
.prod-symbol {
  font-size: 66px;
  color: rgba(255, 255, 255, 0.85);
  text-shadow: 0 6px 22px rgba(0, 10, 60, 0.6);
}
.ptags {
  position: absolute;
  left: 10px;
  top: 10px;
  z-index: 3;
  /* 限制标签容器不超出图片区左右各 10px，配合子项省略号 */
  max-width: calc(100% - 20px);
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: flex-start;
}
.ptags span {
  box-sizing: border-box;
  max-width: 100%;
  padding: 2px 9px;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(4, 10, 46, 0.78);
  color: #f4edfe;
  font-size: 11.5px;
  letter-spacing: 1px;
  /* 标签单行超出省略 */
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.prod-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  /* 收紧上下留白，让卡片高度贴住左侧 178px 图片区 */
  padding: 14px 20px 12px;
}
.prod-body h4 {
  margin-bottom: 8px;
  font-size: 16.5px;
  letter-spacing: 1px;
  color: #1a1230;
  /* 标题单行超出省略 */
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.pdesc {
  flex: 1;
  font-size: 13.5px;
  line-height: 1.7;
  color: #4a4166;
  /* 详情双行超出省略 */
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.prod-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid rgba(124, 50, 174, 0.12);
}
.prod-price {
  font-size: 20px;
  font-weight: 800;
  color: #7c32ae;
}
.prod-price .u {
  margin-left: 2px;
  font-size: 12px;
  font-weight: 400;
  color: #6b6288;
}
.prod-buy {
  padding: 6px 14px;
  border: none;
  border-radius: 16px;
  background: linear-gradient(90deg, #7c32ae, #5629cb);
  box-shadow: 0 3px 12px rgba(124, 50, 174, 0.2);
  color: #fff;
  font-size: 13.5px;
  letter-spacing: 1px;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.3s;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 18px rgba(124, 50, 174, 0.28);
  }
}

/* 空状态：接住上下留白，避免板块内容塌陷成一条 */
.prod-empty {
  padding: 36px 0 24px;
}

@media (max-width: 980px) {
  .prod-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 679px) {
  .prod-grid {
    grid-template-columns: 1fr;
  }
}
</style>
