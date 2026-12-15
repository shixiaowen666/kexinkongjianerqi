<!--
  标题：         home.vue
  功能：         山西数据交易平台门户首页
  说明：         门户模式首页 Banner 与快捷入口
  当前版本：     1.0
  创建信息：     Created by 李杰 on 2026-06-30
  修改记录：
  修改人：        李杰
    -  2026-06-30：[修改内容]
  - 2026-10-26：首页 Banner 换成新图，高度 1049，顶栏叠在图上
  - 2026-10-26：Banner 下方改为核心优势轮播，两侧用完整背景图裁切
  - 2026-10-27：新闻动态整块宽 1240，与核心优势中间卡片对齐
  - 2026-10-28：首页 banner 标题 68/68 字重 700，副标题 32/48，进入交易中心按钮按渐变标注
  - 2026-10-29：内容区背景换首页背景图，1920 宽高度 2893；底部增加合作伙伴
  修改人：        yaolei
    -  2026-11-30：进入交易中心跳转支持按 hostname 精确匹配（hostMap 优先），new.sxdataex.com 跳 http://tds.sxdataex.com:8088/
 -->
<template>
  <div class="portal-home">
    <!-- Banner 区域 -->
    <section class="portal-banner">
      <div class="portal-banner__item">
        <div class="portal-banner__content">
          <h2 class="portal-banner__title">{{ bannerData.title }}</h2>
          <p class="portal-banner__desc">{{ bannerData.desc }}</p>
          <button type="button" class="portal-banner__button" @click="goPage(bannerData.link)">{{ bannerData.btnText }}</button>
        </div>
        <!-- 右下角快捷按钮 -->
        <div class="portal-banner__shortcuts">
          <img :src="bannerCustomerImage" class="portal-banner__shortcut-item" alt="在线客服" />
          <img :src="bannerSuggestionImage" class="portal-banner__shortcut-item" alt="意见建议" />
          <img :src="bannerPhoneImage" class="portal-banner__shortcut-item" alt="电话咨询" />
        </div>
      </div>
    </section>

    <!-- 核心优势、新闻动态、合作伙伴共用背景 -->
    <div class="portal-content-wrapper">
      <core-advantages />

      <news-dynamics />

      <partner-associates />
    </div>
  </div>
</template>

<script lang="ts" setup name="PortalHome">
import bannerPhoneImage from '@/assets/images/banner-phone.png';
import bannerSuggestionImage from '@/assets/images/banner-suggestion.png';
import bannerCustomerImage from '@/assets/images/banner-customer.png';
import CoreAdvantages from './components/coreAdvantages.vue';
import NewsDynamics from './components/newsDynamics.vue';
import PartnerAssociates from './components/partnerAssociates.vue';

// 交易中心跳转地址（优先级从高到低）：
//   1) hostname 命中 hostMap：直接使用该 hostname 对应的完整地址
//   2) 本地 host（localhost/127.0.0.1）：使用 fallbackUrl 兜底完整地址
//   3) 其他环境：沿用当前官网 host，端口按 portMap 换成交易中心端口
// 运行时配置见 public/config.js，部署后可直接改文件，无需重新打包
const _tradeCfg = ((window as any).__APP_CONFIG__?.tradeCenter || {}) as {
  portMap?: Record<string, string>;
  defaultPort?: string;
  path?: string;
  localHosts?: string[];
  fallbackUrl?: string;
  hostMap?: Record<string, string>;
};
const _portMap: Record<string, string> = _tradeCfg.portMap || { '88': '86', '20088': '20086', '30088': '30086' };
const _defaultPort = _tradeCfg.defaultPort || '86';
const _path = _tradeCfg.path || '/home';
const _localHosts = _tradeCfg.localHosts || ['localhost', '127.0.0.1'];
const _fallbackUrl = _tradeCfg.fallbackUrl || 'http://8.153.15.72:86/home';
const _hostMap: Record<string, string> = _tradeCfg.hostMap || {};
const _hostname = window.location.hostname;
const _currentPort = window.location.port || (window.location.protocol === 'https:' ? '443' : '80');
const _targetPort = _portMap[_currentPort] || _defaultPort;
const tradeHomeUrl =
  _hostMap[_hostname] || (_localHosts.includes(_hostname) ? _fallbackUrl : `${window.location.protocol}//${_hostname}:${_targetPort}${_path}`);

const bannerData = {
  title: '释放数据价值 驱动数字经济',
  desc: '国家级数据要素流通基础设施，山西枢纽构建安全、高效、可信的数据交易生态',
  btnText: '进入交易中心',
  link: tradeHomeUrl
};

const goPage = (url: string) => {
  window.open(url, '_blank');
};
</script>

<style lang="scss" scoped>
.portal-home {
  min-height: calc(100vh - 70px);
  background: #f5f7fb;
  min-width: 1400px;
  overflow-x: auto;
}

// Banner 样式
.portal-banner {
  width: 100%;
  height: 1049px;
  overflow: hidden;
}

.portal-banner__item {
  position: relative;
  display: flex;
  align-items: flex-start;
  width: 100%;
  height: 100%;
  margin: 0 auto;
  background: url('@/assets/images/home-banner.png') center / cover no-repeat;
}

// 右下角快捷按钮
.portal-banner__shortcuts {
  position: fixed;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 0;
  z-index: 1000;
}

.portal-banner__shortcut-item {
  display: block;
  width: 120px;
  height: 120px;
  margin: 0;
  padding: 0;
  line-height: 0;
  vertical-align: bottom;
  object-fit: cover;
  cursor: pointer;

  & + & {
    margin-top: -35px;
  }
}

.portal-banner__content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin-top: 301px;
  margin-left: 365px;
  color: #ffffff;
}

.portal-banner__title {
  margin: 0;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 68px;
  font-weight: 700;
  line-height: 68px;
  color: #ffffff;
  letter-spacing: 0;
  white-space: nowrap;
}

.portal-banner__desc {
  width: 629px;
  height: 180px;
  margin: 66px 0 49px;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 32px;
  font-weight: 400;
  line-height: 48px;
  color: #ffffff;
}

.portal-banner__button {
  width: 280px;
  height: 68px;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 8px;
  background:
    linear-gradient(90deg, #2e2eff 0%, #7225a6 100%) padding-box,
    linear-gradient(90deg, #48a0ff 0%, #ca00ff 100%) border-box;
  box-shadow: inset 0 4px 4px rgba(0, 0, 0, 0.1);
  color: #ffffff;
  font-family: 'Alibaba PuHuiTi 3.0', 'Alibaba PuHuiTi 30', sans-serif;
  font-size: 24px;
  font-weight: 500;
  line-height: 64px;
  text-align: center;
  cursor: pointer;
}
// 核心优势、新闻、合作伙伴共用背景；原图 3840×5786，1920 宽对应高度 2893
.portal-content-wrapper {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  // height: 2893px;
  margin-top: 0;
  overflow: hidden;
  background: url('@/assets/images/portal-content-background.png') center top / 1920px 2893px no-repeat;
}
</style>
