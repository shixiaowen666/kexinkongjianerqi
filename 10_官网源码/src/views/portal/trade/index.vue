<!--
  标题：         index.vue
  功能：         交易中心下拉面板
  说明：         展示数据交易首页入口
  当前版本：     1.2
  创建信息：     Created by 李杰 on 2026-06-30
  修改记录：
  修改人：        李杰
    -  2026-06-30：[修改内容]
  修改人：        yaolei
    -  2026-11-30：进入交易中心跳转支持按 hostname 精确匹配（hostMap 优先），new.sxdataex.com 跳 http://tds.sxdataex.com:8088/
 -->
<template>
  <Teleport to="body">
    <div class="trade-dropdown" :class="{ 'is-open': visible }" @mouseenter="emit('mouseenter')" @mouseleave="emit('mouseleave')">
      <div class="trade-dropdown__inner">
        <ul class="data-exchange">
          <li class="data-exchange-item" @click="toPage(tradeHomeUrl)">
            <div class="title">数据交易首页</div>
            <img src="@/assets/images/trade/Mask_group@2x.png" class="data-exchange-icon" alt="数据交易首页" />
          </li>
        </ul>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts" name="PortalTrade">
// 交易中心跳转地址（优先级从高到低）：
//   1) hostname 命中 hostMap：直接使用该 hostname 对应的完整地址
//   2) 本地 host（localhost/127.0.0.1）：使用 fallbackUrl 兜底完整地址
//   3) 其他环境：沿用当前官网 host，端口按 portMap 换成交易中心端口
// 运行时配置见 public/config.js，部署后可直接改文件，无需重新打包

defineProps<{
  visible: boolean;
}>();

const emit = defineEmits<{
  mouseenter: [];
  mouseleave: [];
}>();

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

const toPage = (path: string) => {
  window.open(path, '_blank');
};
</script>

<style lang="scss" scoped>
.trade-dropdown {
  position: fixed;
  top: 78px;
  left: 0;
  right: 0;
  z-index: 999;
  height: 0;
  overflow: hidden;
  pointer-events: none;
  background-color: #fff;
  opacity: 0;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  transition:
    height 0.3s ease,
    opacity 0.25s ease;

  &.is-open {
    height: 251px;
    opacity: 0.96;
    pointer-events: auto;
  }
}

.trade-dropdown__inner {
  width: 100%;
  max-width: 1920px;
  margin: 0 auto;
  padding: 52px 80px 0 56px;
  box-sizing: border-box;
}

.title {
  font-family:
    Alibaba PuHuiTi 3,
    Alibaba PuHuiTi 30;
  font-weight: normal;
  font-size: 20px;
  color: #000000;
  line-height: 28px;
  text-align: left;
  font-style: normal;
  text-transform: none;
  margin-bottom: 24px;
}

.data-exchange {
  margin: 0;
  padding: 0;
}

.data-exchange-item {
  list-style: none;
  cursor: pointer;
  width: fit-content;
}

.data-exchange-icon {
  width: 195px;
  height: 113px;
  display: block;
}
</style>
