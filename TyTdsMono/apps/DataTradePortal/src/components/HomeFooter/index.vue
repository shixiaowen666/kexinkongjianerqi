<!--
  标题：      HomeFooter/index.vue
  功能：      首页底部组件（品牌信息 + 导航列 + 版权栏）
  说明：      门户全站统一底部栏；联系电话 / 工作时间 / 邮箱 / 地址 / 二维码
              取自 websiteStore.loadContactInfo()（后端 /dataTradeWebsite/portal-info），
              接口未返回时回退组件内置默认值，保证不空白。
  当前版本：  1.2
  修改记录：
              CodeBuddy - 2026-09-21：底部联系方式与二维码改为读取门户底部信息接口
  修改人：       沈鑫
    -  2026-12-03：按深紫主题效果图改造页脚（深紫底、印章 Logo+中英文、7 个特色专区、版权栏）；保留门户底部信息接口与特色专区接口
    -  2026-12-11：页脚「交易大厅」链接改指向数据市场拆分后的 /data-product
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）
-->
<template>
  <footer class="home-footer">
    <div class="home-footer__main">
      <div class="home-footer__inner">
        <!-- 品牌介绍 -->
        <div class="home-footer__brand">
          <div class="home-footer__brand-row">
            <img class="home-footer__logo" :src="brandLogo" alt="山西数据交易中心" />
            <div class="home-footer__brand-text">
              <div class="zh">山西数据交易中心</div>
              <div class="en">Shanxi Data Exchange</div>
            </div>
          </div>
          <div class="home-footer__phone">
            <div class="home-footer__phone-line">
              <img class="home-footer__phone-icon" :src="phonePng" alt="" />
              <div class="home-footer__phone-number">{{ phoneNumber }}</div>
            </div>
            <div class="home-footer__phone-hours">{{ workTime }}</div>
          </div>
        </div>

        <!-- 导航列 -->
        <div v-for="column in navColumns" :key="column.key" class="home-footer__column">
          <div class="home-footer__title">{{ column.title }}</div>
          <ul class="home-footer__list">
            <li v-for="link in column.links" :key="link.key">
              <a class="home-footer__link" :href="link.href || 'javascript:;'" @click="handleLinkClick(link, $event)">
                {{ link.label }}
              </a>
            </li>
          </ul>
        </div>

        <!-- 联系方式 -->
        <div class="home-footer__column home-footer__contact">
          <div class="home-footer__title">联系方式</div>
          <ul class="home-footer__list">
            <li v-for="item in contactItems" :key="item.key" class="home-footer__contact-item">
              <img :src="item.icon" alt="" />
              {{ item.label }}
            </li>
          </ul>
          <div class="home-footer__qrcodes">
            <div v-for="qr in qrItems" :key="qr.key" class="home-footer__qrcode">
              <img :src="qr.icon" :alt="qr.label" />
              <div class="home-footer__qrcode-label">{{ qr.label }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 版权栏：效果图深紫主题下展示备案信息 -->
    <div class="home-footer__copyright">
      <div class="home-footer__copyright-inner">{{ copyright }}</div>
    </div>
  </footer>
</template>

<script setup lang="ts">
// 深紫主题品牌 Logo（与顶栏同源）
import brandLogo from '@/assets/images/home/brand-logo.png';
import phonePng from '@/assets/images/phone.png';
import addressPng from '@/assets/images/address.png';
import emilePng from '@/assets/images/emile.png';
import wechatQrPng from '@/assets/images/qrcode-wechat.png';
import miniProgramQrPng from '@/assets/images/qrcode-wechat.png';
import { storeToRefs } from 'pinia';
import { getSpecialZoneList } from '@/api/portal/specialArea';
import { useWebsiteStore } from '@/store/modules/website';

/** 联系方式兜底值（接口未返回时使用） */
const DEFAULT_PHONE = '0351-8687094';
const DEFAULT_WORK_TIME = '工作日 8:30-12:00 14:30-18:00';

/** 底部二维码兜底（公众号 / 小程序） */
const defaultQrCodeList = [
  { key: 'wechat', label: '扫一扫关注公众号', icon: wechatQrPng },
  { key: 'mini-program', label: '扫一扫进入小程序', icon: miniProgramQrPng }
];

export interface HomeFooterLink {
  key: string;
  label: string;
  href?: string;
  /** 字符串路径，或具名路由对象（与 router.push 一致） */
  route?: string | { name: string; query?: Record<string, string | number | undefined> };
}

export interface HomeFooterColumn {
  key: string;
  title: string;
  links: HomeFooterLink[];
}

export interface HomeFooterContact {
  key: string;
  label: string;
  /** 联系方式图标资源，可填静态 PNG / require */
  icon?: string;
}

const props = withDefaults(
  defineProps<{
    description?: string;
    navColumns?: HomeFooterColumn[];
    contactList?: HomeFooterContact[];
    copyright?: string;
  }>(),
  {
    description: '国家级数据要素流通基础设施，致力于构建安全、高效、可信的数据交易生态，推动数字经济高质量发展。',
    navColumns: () => [
      {
        key: 'about',
        title: '首页',
        links: [
          { key: 'trade-hall', label: '交易大厅', route: '/data-product' },
          { key: 'structure', label: '需求大厅', route: '/demand-hall' },
          { key: 'history', label: '数商大厅', route: '/merchant-hall' }
        ]
      },
      {
        key: 'service',
        title: '特色专区',
        links: [
          { key: 'geo', label: '地理时空专区', route: '/specialArea/index' },
          { key: 'finance', label: '金融专区', route: '/specialArea/index' },
          { key: 'energy', label: '工业能源专区', route: '/specialArea/index' },
          { key: 'culture', label: '文化旅游专区', route: '/specialArea/index' },
          { key: 'logistics', label: '运输物流专区', route: '/specialArea/index' },
          { key: 'weather', label: '气象专区', route: '/specialArea/index' },
          { key: 'health', label: '医疗健康专区', route: '/specialArea/index' }
        ]
      }
    ],
    contactList: () => [
      { key: 'email', label: '电子邮箱：linting@sxdataex.com', icon: emilePng },
      { key: 'address', label: '地址：山西省太原市杏花岭区三桥街道山西国际贸易中心 B 座 26 层', icon: addressPng }
    ],
    copyright: '©2026山西省数据交易中心版权所有|ICP备案号:晋ICP备2025062881号-1'
  }
);

const router = useRouter();

const websiteStore = useWebsiteStore();
const { contactInfo } = storeToRefs(websiteStore);

/** 联系电话：接口优先，缺省回退内置默认值 */
const phoneNumber = computed(() => contactInfo.value?.contactPhone || DEFAULT_PHONE);

/** 工作时间：接口优先，缺省回退内置默认值 */
const workTime = computed(() => contactInfo.value?.workTime || DEFAULT_WORK_TIME);

/** 联系方式（邮箱 / 地址）：接口有值用接口，否则用 props 默认 */
const contactItems = computed<HomeFooterContact[]>(() => {
  const info = contactInfo.value;
  if (!info) return props.contactList;

  const items: HomeFooterContact[] = [];
  if (info.contactEmail) {
    items.push({ key: 'email', label: `电子邮箱：${info.contactEmail}`, icon: emilePng });
  }
  if (info.contactAddress) {
    items.push({ key: 'address', label: `地址：${info.contactAddress}`, icon: addressPng });
  }
  return items.length ? items : props.contactList;
});

/** 底部二维码（公众号 / 小程序）：接口返回访问地址优先，否则用本地兜底图 */
const qrItems = computed(() => [
  {
    key: 'wechat',
    label: defaultQrCodeList[0].label,
    icon: contactInfo.value?.officialAccountOssIdFileUrl || wechatQrPng
  },
  {
    key: 'mini-program',
    label: defaultQrCodeList[1].label,
    icon: contactInfo.value?.miniProgramOssIdFileUrl || miniProgramQrPng
  }
]);

const specialZoneLinks = ref<HomeFooterLink[]>([]);

/** 特色专区导航列 */
const navColumns = computed(() =>
  props.navColumns.map((column) => {
    if (column.key !== 'service' || !specialZoneLinks.value.length) {
      return column;
    }
    return { ...column, links: specialZoneLinks.value };
  })
);

/** 处理链接点击 */
const handleLinkClick = (link: HomeFooterLink, event: MouseEvent) => {
  if (link.route) {
    event.preventDefault();
    router.push(link.route);
  }
};

/** 获取特色专区列表 */
const fetchSpecialZoneList = async () => {
  try {
    const res = await getSpecialZoneList({
      publishStatus: '1',
      pageNum: 1,
      pageSize: 100
    });
    specialZoneLinks.value = (res.rows ?? []).map((item) => ({
      key: String(item.zoneId),
      label: item.zoneTitle,
      route: { name: 'SpecialAreaDetail', query: { zoneId: item.zoneId } }
    }));
  } catch {
    specialZoneLinks.value = [];
  }
};

/** 初始化 */
onMounted(() => {
  fetchSpecialZoneList();
  // 门户底部信息（联系电话 / 工作时间 / 邮箱 / 地址 / 二维码）
  websiteStore.loadContactInfo();
});
</script>

<style lang="scss" scoped>
.home-footer {
  flex-shrink: 0;
  width: 100%;
  min-height: 522px;
}

.home-footer__main {
  min-height: 418px;
  box-sizing: border-box;
  padding: 88px 24px 16px;
}

.home-footer__inner {
  display: grid;
  grid-template-columns: 360px 150px 150px 150px 380px;
  column-gap: 90px;
  width: min(100%, 1550px);
  margin: 0 auto;
}

.home-footer__brand {
  min-width: 0;
}

.home-footer__logo {
  display: block;
  width: 210px;
  height: auto;
  object-fit: contain;
}

.home-footer__phone {
  margin-top: 28px;
  margin-left: 28px;
  padding: 12px 0;
  width: fit-content;
  min-width: 220px;
  border-radius: 6px;
  color: #fff;
}

.home-footer__phone-line {
  display: flex;
  align-items: center;
  gap: 10px;
}

.home-footer__phone-icon {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  object-fit: contain;
}

.home-footer__phone-number {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: 600;
  font-size: 22px;
  line-height: 1.2;
}

.home-footer__phone-hours {
  margin: 6px 0 0;
  padding-left: 32px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 16px;
  line-height: 1.2;
  opacity: 0.9;
  color: rgba(255, 255, 255, 0.8);
}

.home-footer__column {
  min-width: 0;
}

.home-footer__title {
  margin: 0 0 25px;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 19px;
  color: #170f49;
  line-height: 27px;
  text-align: left;
  font-weight: 500;
  text-transform: none;
}

.home-footer__list {
  margin: 0;
  padding: 0;
  list-style: none;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 16px;
  color: #c7c7c7;
  line-height: 28px;
  text-align: left;
  font-style: normal;
  text-transform: none;
}

.home-footer__list li + li {
  margin-top: 17px;
}

.home-footer__link {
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
  text-decoration: none;
  cursor: pointer;
  transition: color 0.2s;

  &:hover {
    color: #7c32ae;
  }
}

.home-footer__contact-item {
  display: flex;
  align-items: center;
  gap: 8px;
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
  white-space: nowrap;
}

.home-footer__contact-item img {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  object-fit: contain;
}

.home-footer__qrcodes {
  display: flex;
  gap: 40px;
  margin-top: 24px;
}

.home-footer__qrcode {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.home-footer__qrcode img {
  width: 88px;
  height: 88px;
  object-fit: contain;
}

.home-footer__qrcode-label {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-size: 12px;
  color: #808080;
  line-height: 1.2;
  white-space: nowrap;
}

.home-footer__copyright {
  height: 104px;
  box-sizing: border-box;
  border-top: 1px dashed #666666;
  padding: 39px 24px 0;
}

.home-footer__copyright-inner {
  width: min(100%, 1253px);
  margin: 0 auto;
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 14px;
  color: #262626;
  line-height: 18px;
  font-weight: 400;
  text-align: center;
  font-style: normal;
  text-transform: none;
}

@media (max-width: 1200px) {
  .home-footer {
    min-height: auto;
  }

  .home-footer__main {
    height: auto;
    padding: 56px 24px 48px;
  }

  .home-footer__inner {
    grid-template-columns: 1.6fr repeat(3, 1fr) 1.4fr;
    column-gap: 32px;
  }
}

@media (max-width: 900px) {
  .home-footer__inner {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: 36px;
  }

  .home-footer__brand,
  .home-footer__contact {
    grid-column: span 2;
  }

  .home-footer__phone {
    width: 100%;
    max-width: 420px;
  }

  .home-footer__copyright {
    height: auto;
    padding: 24px;
  }
}

@media (max-width: 560px) {
  .home-footer__main {
    padding: 40px 20px 36px;
  }

  .home-footer__inner {
    grid-template-columns: 1fr;
    row-gap: 28px;
  }

  .home-footer__brand,
  .home-footer__contact {
    grid-column: auto;
  }

  .home-footer__logo {
    width: 190px;
  }
}
</style>

<!-- 深紫主题覆盖层：对齐效果图 footer 深紫底 + 金色标题 + 白色弱文字 -->
<style lang="scss" scoped>
.home-footer {
  background: linear-gradient(180deg, #170d3f 0%, #170d3f 100%);
  color: var(--p-text-2);
}

.home-footer__main {
  border-bottom: none;
}

.home-footer__brand-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.home-footer__logo {
  width: 48px;
  height: 48px;
  filter: drop-shadow(0 0 8px rgba(124, 50, 174, 0.35));
}

.home-footer__brand-text {
  .zh {
    font-size: 20px;
    font-weight: 700;
    letter-spacing: 1px;
    color: #fff;
  }

  .en {
    margin-top: 4px;
    font-size: 10px;
    letter-spacing: 2.4px;
    color: var(--p-text-3);
    text-transform: uppercase;
  }
}

.home-footer__title {
  color: var(--p-gold-soft);
}

.home-footer__link,
.home-footer__contact-item {
  color: var(--p-text-2);
}

.home-footer__link:hover {
  color: var(--p-gold);
}

.home-footer__contact-item img {
  filter: brightness(0) invert(0.85); // 原深色图标在深紫底上反白显示
}

.home-footer__qrcode img {
  padding: 6px;
  border-radius: 8px;
  background: #fff;
}

.home-footer__qrcode-label {
  color: var(--p-text-3);
}

.home-footer__copyright {
  border-top: 1px solid rgba(196, 168, 255, 0.18);
}

.home-footer__copyright-inner {
  color: var(--p-text-3);
}

@media (max-width: 560px) {
  .home-footer__logo {
    width: 44px;
    height: 44px;
  }
}
</style>
