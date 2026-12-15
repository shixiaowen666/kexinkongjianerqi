<!--
  标题：         index.vue
  功能：         关于我们
  说明：         顶部使用设计稿 banner，简介和公司简介按标注尺寸排布
  当前版本：     1.1
  创建信息：     Created by 李杰 on 2026-06-30
  修改记录：
  修改人：        李杰
    -  2026-06-30：[修改内容]
  - 2026-10-28：换上关于我们 banner，简介区、数据指标和公司简介按设计稿尺寸排布
  - 2026-10-28：公司简介两段文案按标注改字号和颜色，底部三个标识换成设计稿图标
  - 2026-10-28：公司简介右侧放上设计稿插画，宽 591、高 289、距左 961
  - 2026-10-28：关于我们标题 63/70、副标题 20/28，颜色 #F4F4F4，位置按距页面顶部标注
  - 2026-10-28：成果与首单案例用设计稿底图和卡片头图，字号、位置按标注
  - 2026-10-28：联系我们用设计稿地图，标题和地址按标注尺寸排布
  - 2026-10-28：简介标签背景和描边改为 #F8FBF8
  修改人：        沈鑫
  -  2026-11-04：公司简介标签标题 `.about-tag__title` 字体颜色改为 #262626；联系我们区块底部叠加 about-contact-mask.png 遮罩图（宽 100%、高 404px）；简介区 about-intro 增加 about-intro-bg.png 背景图
  -->
<template>
  <div class="about-page">
    <section class="about-banner" aria-label="关于我们">
      <img class="about-banner__img" :src="aboutBanner" alt="" />
      <div class="about-banner__copy">
        <h1 class="about-banner__title">关于我们</h1>
        <p class="about-banner__desc">勇做先锋，开路创新，深耕数字资产，共铸数据价值新篇章</p>
      </div>
    </section>

    <section class="about-intro">
      <p class="about-intro__badge">省级数据交易场所·山西数据集团全资子公司</p>
      <h2 class="about-intro__title">山西数据交易中心</h2>
      <p class="about-intro__desc">
        激活数据潜能·赋能产业升级·服务高质量发展<br />全省唯一省级持牌数据交易机构·全国唯一获得中央预算内投资的数据交易机构
      </p>
      <ul class="about-stats">
        <li v-for="item in statList" :key="item.label" class="about-stat">
          <p class="about-stat__value">
            <span class="about-stat__num">{{ item.value }}</span>
            <span class="about-stat__unit">{{ item.unit }}</span>
          </p>
          <p class="about-stat__label">{{ item.label }}</p>
        </li>
      </ul>
    </section>

    <section class="about-profile">
      <img class="about-profile__visual" :src="profileVisual" alt="" />
      <p class="about-profile__en">COMPANY PROFILE</p>
      <h2 class="about-profile__title">公司简介</h2>
      <p class="about-profile__text">
        山西数据交易中心成立于<span class="about-profile__em">2024年12月12日</span
        >，注册资本2亿元，是山西省国资委全资子公司，由省政府批准设立的省级数据交易场所。
      </p>
      <p class="about-profile__text about-profile__text--next">
        中心定位为山西省数据要素流通的关键基础设施，是山西省数据集团打造数字金融的重要抓手，承担激活数据潜能、赋能产业升级、服务全省高质量发展的战略使命。用“制度设计+技术工具”重构数据生产关系，探索数据赋能行业发展和产业转型的路径。
      </p>
      <ul class="about-profile__tags">
        <li v-for="item in tagList" :key="item.title" class="about-tag">
          <img class="about-tag__icon" :src="item.icon" alt="" />
          <div>
            <p class="about-tag__title">{{ item.title }}</p>
            <p class="about-tag__desc">{{ item.desc }}</p>
          </div>
        </li>
      </ul>
    </section>

    <section class="about-achieve" aria-label="成果与首单案例">
      <p class="about-achieve__en">ACHIEVEMENTS</p>
      <h2 class="about-achieve__title">成果与首单案例</h2>
      <ul class="about-achieve__cards">
        <li v-for="card in achievementList" :key="card.title" class="achieve-card">
          <img class="achieve-card__head" :src="cardHead" alt="" />
          <p class="achieve-card__title">{{ card.title }}</p>
          <p class="achieve-card__sub">{{ card.subtitle }}</p>
          <ul class="achieve-card__list">
            <li v-for="item in card.items" :key="item">{{ item }}</li>
          </ul>
        </li>
      </ul>
    </section>

    <section class="about-contact" aria-label="联系我们">
      <p class="about-contact__en">CONTACT</p>
      <h2 class="about-contact__title">联系我们</h2>
      <ul class="about-contact__list">
        <li v-for="item in contactList" :key="item.text" class="about-contact__item">
          <img class="about-contact__icon" :src="item.icon" alt="" />
          <span>{{ item.text }}</span>
        </li>
      </ul>
      <!-- 底部遮罩层：纯装饰，盖在联系我们区块底部，不响应鼠标事件 -->
      <img class="about-contact__mask" :src="contactMask" alt="" />
    </section>
  </div>
</template>

<script setup lang="ts" name="PortalAbout">
import aboutBanner from '@/assets/images/about-banner.png';
import profileVisual from '@/assets/images/about-profile-visual.png';
import tagDataFactor from '@/assets/images/about-tag-data-factor.png';
import tagDataCenter from '@/assets/images/about-tag-data-center.png';
import tagPartner from '@/assets/images/about-tag-partner.png';
import cardHead from '@/assets/images/about-achievement-card-head.png';
import contactPin from '@/assets/images/about-contact-pin.svg';
import contactMail from '@/assets/images/about-contact-mail.svg';
import contactPhone from '@/assets/images/about-contact-phone.svg';
import contactMask from '@/assets/images/about-contact-mask.png';

/** 成果卡片：标题、副标题和条目 */
interface AchievementCard {
  title: string;
  subtitle: string;
  items: string[];
}

/** 简介区四项指标，字号和颜色按设计稿 */
const statList = [
  { value: '2', unit: '亿', label: '注册资本' },
  { value: '7', unit: '项', label: '架构专班' },
  { value: '6', unit: '项', label: '业务板块' },
  { value: '16', unit: '项', label: '首单/首创成果' }
];

/** 公司简介底部三个标识，图标为设计稿 60×60 */
const tagList = [
  { title: '国家“数据要素×”行动计划', desc: '重要实践者', icon: tagDataFactor },
  { title: '山西数字经济转型', desc: '关键平台', icon: tagDataCenter },
  { title: '全省数据交易', desc: '唯一省级持牌机构', icon: tagPartner }
];

/** 成果与首单案例三张卡片，文案按设计稿条目 */
const achievementList: AchievementCard[] = [
  {
    title: '国家级突破',
    subtitle: '5项全国首例/唯一',
    items: [
      '全国唯一获得中央预算内投资的数据交易机构',
      '全省唯一获批2025年数字经济中央预算内投资',
      '全国首例多源遥感卫星数据资产登记',
      '全国首例多源遥感卫星数据资源入表',
      '登记+入表+交易闭环'
    ]
  },
  {
    title: '全省首例',
    subtitle: '10项全省首单',
    items: [
      '全省首单数据资产服务信托',
      '全省首单轨道交通行业数据资产化',
      '全省首单能源电力行业数据资产入表',
      '全省首单卫星遥感数据资产登记',
      '全省首单电力行业数据产品跨境流通交易',
      '全省首单政务领域数据产品场内交易',
      '全省首单互联网数据交易服务',
      '全省首单有偿数据产品场内交易',
      '全省首单数据与金融服务场景流通',
      '全省首单“科研机构+文物景区”数字藏品'
    ]
  },
  {
    title: '行业首创',
    subtitle: '3项行业第一',
    items: ['全省首个数据要素领域工信人才协同培养机制', '研发山西省首个数据要素价值评估模型', '编写山西省首个《企业数据资源入表工作指引》']
  }
];

/** 联系方式，文案和图标按设计稿 */
const contactList = [
  { text: '地址：山西省太原市杏花岭区三桥街道山西国际贸易中心B座26层', icon: contactPin },
  { text: '邮箱：litng@sxdataex.com', icon: contactMail },
  { text: '电话：0351-8687094', icon: contactPhone }
];
</script>

<style lang="scss" scoped>
.about-page {
  width: 100%;
  background: #ffffff;
}

.about-banner {
  display: grid;
  width: 100%;
  background: #6b4bb5;
}

.about-banner__img,
.about-banner__copy {
  grid-area: 1 / 1;
}

.about-banner__img {
  display: block;
  width: 100%;
  height: auto;
}

.about-banner__copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding-top: 291px;
  padding-left: 368px;
}

.about-banner__title {
  margin: 0;
  color: #f4f4f4;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 63px;
  font-weight: 500;
  line-height: 70px;
}

.about-banner__desc {
  margin: 54px 0 0;
  color: #f4f4f4;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 20px;
  font-weight: 500;
  line-height: 28px;
}

.about-intro {
  box-sizing: border-box;
  height: 610px;
  padding: 127px 0 0 376px;
  // 简介区背景图：整块铺满，底部白色兜底
  background: #ffffff url('@/assets/images/about-intro-bg.png') center center / 100% 100% no-repeat;
}

.about-intro__badge {
  display: inline-flex;
  align-items: center;
  height: 47px;
  margin: 0;
  padding: 0 16px;
  border: 1px solid #f8fbf8;
  border-radius: 8px;
  background: #f8fbf8;
  color: #3b3b3b;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: 400;
  line-height: 47px;
}

.about-intro__title {
  margin: 24px 0 0;
  color: #3b3b3b;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 54px;
  font-weight: 700;
  line-height: 70px;
}

.about-intro__desc {
  width: 711px;
  height: 70px;
  margin: 25px 0 0;
  color: #3b3b3b;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 21px;
  font-weight: 700;
  line-height: 35px;
}

.about-stats {
  display: flex;
  justify-content: space-between;
  width: 1168px;
  margin: 54px 0 0;
  padding: 0;
  list-style: none;
}

.about-stat__value {
  display: flex;
  align-items: baseline;
  height: 90px;
  margin: 0;
}

.about-stat__num {
  color: #7225a6;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 60px;
  font-weight: 700;
  line-height: 90px;
  text-align: center;
}

.about-stat__unit {
  margin-left: 3px;
  color: #262626;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 24px;
  font-weight: 700;
  line-height: 35px;
}

.about-stat__label {
  margin: -14px 0 0;
  color: #999999;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: 400;
  line-height: 35px;
}

.about-profile {
  position: relative;
  box-sizing: border-box;
  height: 560px;
  padding: 81px 0 0 374px;
  background: #f2f3f9;
}

.about-profile__visual {
  position: absolute;
  top: 99px;
  left: 961px;
  display: block;
  width: 591px;
  height: 289px;
}

.about-profile__en {
  margin: 0;
  color: #000000;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 14px;
  font-weight: 400;
  line-height: 18px;
}

.about-profile__title {
  margin: 4px 0 0;
  color: #262626;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 26px;
  font-weight: 700;
  line-height: 42px;
}

.about-profile__text {
  width: 550px;
  margin: 25px 0 0 -6px;
  color: #4d4d4d;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 18px;
  font-weight: 400;
  line-height: 26px;
}

.about-profile__text--next {
  margin-top: 26px;
  line-height: 28px;
}

.about-profile__em {
  font-weight: 700;
}

.about-profile__tags {
  display: flex;
  gap: 64px;
  margin: 59px 0 0 -6px;
  padding: 0;
  list-style: none;
}

.about-tag {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.about-tag__icon {
  display: block;
  flex-shrink: 0;
  width: 60px;
  height: 60px;
}

.about-tag__title,
.about-tag__desc {
  margin: 0;
  color: #000000;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
}

.about-tag__title {
  color: #262626;
  font-size: 16px;
  font-weight: 700;
  line-height: 24px;
}

.about-tag__desc {
  margin-top: 9px;
  font-size: 14px;
  font-weight: 400;
  line-height: 30px;
}

.about-achieve {
  box-sizing: border-box;
  height: 920px;
  padding: 69px 0 0 374px;
  background-color: #f7f5f2;
  background-image: url('@/assets/images/about-achievements-bg.png');
  background-repeat: no-repeat;
  background-position: center center;
  background-size: 100% 100%;
}

.about-achieve__en {
  margin: 0;
  color: #000000;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 14px;
  font-weight: 400;
  line-height: 18px;
}

.about-achieve__title {
  margin: 4px 0 0;
  color: #262626;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 26px;
  font-weight: 700;
  line-height: 42px;
}

.about-achieve__cards {
  display: flex;
  gap: 42px;
  margin: 42px 0 0 -6px;
  padding: 0;
  list-style: none;
}

.achieve-card {
  position: relative;
  width: 367px;
  height: 625px;
  background: #ffffff;
}

.achieve-card__head {
  display: block;
  width: 367px;
  height: 175px;
}

.achieve-card__title,
.achieve-card__sub {
  position: absolute;
  left: 32px;
  margin: 0;
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-weight: 400;
}

.achieve-card__title {
  top: 43px;
  font-size: 34px;
  line-height: 42px;
}

.achieve-card__sub {
  top: 91px;
  font-size: 23px;
  line-height: 42px;
}

.achieve-card__list {
  margin: 10px 0 0;
  padding: 0 32px 0 21px;
  list-style: none;
}

.achieve-card__list li {
  position: relative;
  padding-left: 25px;
  color: #4d4d4d;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: 400;
  line-height: 42px;
}

.achieve-card__list li::before {
  content: '';
  position: absolute;
  top: 17px;
  left: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #9d80d9;
}

.about-contact {
  position: relative;
  box-sizing: border-box;
  height: 750px;
  padding: 67px 0 0 374px;
  background-color: #eef3fb;
  background-image: url('@/assets/images/about-contact-map.png');
  background-repeat: no-repeat;
  background-position: center center;
  background-size: 100% 100%;
}

// 底部遮罩图：宽 100%、高 404px，贴底铺满，纯装饰不拦截鼠标
.about-contact__mask {
  position: absolute;
  left: 0;
  bottom: 0;
  display: block;
  width: 100%;
  height: 404px;
  object-fit: cover;
  pointer-events: none;
}

.about-contact__en {
  margin: 0;
  color: #000000;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 14px;
  font-weight: 400;
  line-height: 18px;
}

.about-contact__title {
  margin: 4px 0 0;
  color: #262626;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 26px;
  font-weight: 700;
  line-height: 42px;
}

.about-contact__list {
  margin: 136px 0 0;
  padding: 0;
  list-style: none;
}

.about-contact__item {
  display: flex;
  align-items: center;
  gap: 17px;
  margin-top: 52px;
  color: #4d4d4d;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 16px;
  font-weight: 400;
  line-height: 18px;
}

.about-contact__item:first-child {
  margin-top: 0;
}

.about-contact__icon {
  display: block;
  flex-shrink: 0;
  width: 16px;
  height: 16px;
}
</style>
