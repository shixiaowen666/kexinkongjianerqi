<!--
  标题：      ToolResources.vue
  功能：      首页「工具资源」板块：5 类工具 Tab + 能力/业务/流程展开式详情面板
  说明：      数据来自 data/tools.ts，默认展开「区块链」；切换时重放 swap 过渡动画
  当前版本：  1.3
  创建人：    沈鑫
  创建信息：  Created by 沈鑫 on 2026-12-03
  修改记录：
  修改人：    沈鑫
    -  2026-12-03：创建：首页深紫改版工具资源板块；正文文字整体 +2px（板块标题与卡片 h3/h4 小标题除外）；板块根元素挂 v-reveal 滚动淡入（进入视口 12% 触发）
    -  2026-12-07：样式对齐原型页（index-v5.1）浅色主题：Tab 卡片改为居中布局 + 46px 图标盒（新增 icon 字段替代序号），选中态改淡紫渐变底/白底图标；详情面板去掉外层白卡，工具能力/支撑业务改蓝、紫渐变双列卡内嵌白色圆角列表（虚线分隔 + 对勾图标）；业务流程改白色胶囊 + 「」双箭头；板块背景改浅紫雾光渐变；工具能力/支撑业务两列白色列表改 flex 拉伸等高（配 300px 最小高度基线），数据条数不同时白色背景高度保持一致
    -  2026-12-09：将 v-reveal 从板块根元素下沉至内容容器 .section-inner，避免板块背景随内容一起淡出而在模块之间露出页面底色
    -  2026-12-15：硬编码蓝色统一替换为门户品牌紫（按钮/链接/边框/阴影/图表等）
-->
<template>
  <section id="tools" class="tool-resources">
    <!-- v-reveal 挂在内容容器而非板块根元素：保持板块背景常驻，避免淡入时模块之间露出页面底色 -->
    <div v-reveal class="section-inner">
      <PortalSectionTitle en="Tool Resources" cn="工具资源" desc="点击任一工具分类，查看功能能力及支撑业务场景。" />

      <div class="tool-tabs">
        <button v-for="key in order" :key="key" type="button" class="tool-tab" :class="{ on: active === key }" @click="selectTool(key)">
          <span class="tb-ico" v-html="tools[key].icon"></span>
          <b>{{ tools[key].name }}</b>
          <small>{{ tools[key].small }}</small>
        </button>
      </div>

      <div ref="detailRef" class="tool-detail">
        <div class="td-head">
          <h3>{{ detail.name }}</h3>
          <p>{{ detail.desc }}</p>
        </div>
        <div class="td-grid">
          <div class="td-col">
            <div class="td-title">工具能力（能干什么）</div>
            <div class="td-list">
              <div v-for="x in detail.ability" :key="x[0]" class="td-item">
                <i class="td-ic"></i>
                <div>
                  <b>{{ x[0] }}</b
                  ><em>{{ x[1] }}</em>
                </div>
              </div>
            </div>
          </div>
          <div class="td-col">
            <div class="td-title">支撑业务（用在什么事上）</div>
            <div class="td-list">
              <div v-for="x in detail.biz" :key="x[0]" class="td-item">
                <i class="td-ic"></i>
                <div>
                  <b>{{ x[0] }}</b
                  ><em>{{ x[1] }}</em>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="td-flow-wrap">
          <div class="td-title">一次典型业务怎么用</div>
          <div class="tool-flow">
            <div v-for="(x, i) in detail.flow" :key="x" class="tstep">
              <span class="tn">{{ i + 1 }}</span
              ><span>{{ x }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import PortalSectionTitle from './PortalSectionTitle.vue';
import { TOOLS, TOOL_ORDER } from '../data/tools';
import { vReveal } from '../reveal';

const tools = TOOLS;
const order = TOOL_ORDER;
const active = ref('chain'); // 默认展开「区块链」
const detailRef = ref<HTMLElement | null>(null);
const detail = computed(() => tools[active.value]);

/** 切换工具：重启 swap 动画（强制回流）实现内容淡入 */
const selectTool = async (key: string) => {
  active.value = key;
  await nextTick();
  const el = detailRef.value;
  if (!el) return;
  el.classList.remove('swap');
  void el.offsetWidth;
  el.classList.add('swap');
};
</script>

<style lang="scss" scoped>
/* 对齐原型（index-v5.1）浅色主题：
   主色 #6D3BD4 / 辅紫 #8B5CF6 / 墨色 #171029·#3F3757·#6F6689 / 描边 rgba(109,59,212,.14) */
.tool-resources {
  padding: 56px 6vw 96px;
  background: linear-gradient(180deg, #f7f4fe 0%, #f3effb 42%, #eae2f6 100%);
}

.section-inner {
  max-width: 1440px;
  margin: 0 auto;
}

.tool-hint {
  margin: -34px 0 26px;
  text-align: center;
  font-size: 14px;
  letter-spacing: 1px;
  color: #6b6288;
}

/* ---- 5 类工具 Tab 卡片：居中布局 + 图标盒 ---- */
.tool-tabs {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 16px;
  margin-bottom: 22px;
}

.tool-tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 9px;
  padding: 20px 14px 17px;
  border-radius: 18px;
  border: 1px solid rgba(109, 59, 212, 0.14);
  background: #fff;
  box-shadow: 0 2px 10px rgba(46, 24, 90, 0.05);
  text-align: center;
  font-family: inherit;
  cursor: pointer;
  transition:
    transform 0.3s ease,
    box-shadow 0.3s ease,
    border-color 0.3s ease,
    background 0.3s ease;

  .tb-ico {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    border-radius: 14px;
    background: #f4edfe;
    color: #6d3bd4;
    transition: background 0.3s;

    /* v-html 注入的 SVG 无 scoped 属性，需用 :deep 穿透 */
    :deep(svg) {
      width: 23px;
      height: 23px;
      display: block;
    }
  }

  b {
    font-size: 16.5px;
    font-weight: 600;
    letter-spacing: 0.4px;
    color: #171029;
    transition: color 0.3s;
  }

  small {
    font-size: 13px;
    letter-spacing: 0.2px;
    line-height: 1.5;
    color: #6f6689;
    transition: color 0.3s;
  }

  &:hover {
    transform: translateY(-4px);
    border-color: rgba(109, 59, 212, 0.3);
    box-shadow: 0 8px 22px rgba(124, 50, 174, 0.1);
  }

  /* 选中态：淡紫渐变底 + 白底图标盒，文字保持墨色 */
  &.on {
    background: linear-gradient(165deg, #f5efff 0%, #ede4fd 100%);
    border-color: rgba(109, 59, 212, 0.3);
    box-shadow: 0 12px 28px rgba(109, 59, 212, 0.16);

    .tb-ico {
      background: #fff;
      box-shadow: 0 4px 12px rgba(109, 59, 212, 0.14);
    }
  }
}

/* ---- 详情面板：去掉外层白卡，直接透出板块底色 ---- */
.tool-detail {
  &.swap {
    animation: toolSwap 0.34s ease;
  }
}

@keyframes toolSwap {
  from {
    opacity: 0.3;
    transform: translateY(5px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.td-head {
  padding-bottom: 20px;
  margin-bottom: 22px;
  border-bottom: 1px dashed rgba(109, 59, 212, 0.16);

  h3 {
    font-size: 22px;
    font-weight: 600;
    letter-spacing: 1px;
    color: #171029;
  }

  p {
    margin-top: 7px;
    font-size: 15px;
    line-height: 1.7;
    color: #6f6689;
  }
}

/* ---- 能力 / 业务：蓝、紫渐变双列卡，内嵌白色圆角列表 ---- */
.td-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.td-col {
  display: flex; /* 两列白色列表等高：td-col 由 grid 拉伸等高，内部再用 flex 填满剩余高度 */
  flex-direction: column;
  border-radius: 22px;
  overflow: hidden;
  background: linear-gradient(135deg, #7ed0f5 0%, #7c32ae 100%);
  box-shadow: 0 18px 40px rgba(70, 110, 220, 0.16);

  &:nth-child(2) {
    background: linear-gradient(135deg, #a98bf2 0%, #6d3bd4 100%);
    box-shadow: 0 18px 40px rgba(109, 59, 212, 0.18);
  }
}

.td-title {
  flex: none; /* 标题高度固定，剩余空间全部留给白色列表 */
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: 17px 16px;
  font-size: 14.5px;
  font-weight: 600;
  letter-spacing: 1.2px;
  color: #fff;
}

.td-list {
  flex: 1; /* 跟随 td-col 拉伸：能力/业务数据条数不同时两列白底仍等高 */
  min-height: 300px; /* 数据量少时保持统一基线高度，避免白底忽高忽低 */
  background: #fff;
  border-radius: 16px;
  margin: 0 10px 10px;
  padding: 8px 18px;
}

.td-item {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 13px 0;
  border-bottom: 1px dashed rgba(109, 59, 212, 0.1);

  &:last-child {
    border-bottom: 0;
  }

  b {
    display: block;
    font-size: 15px;
    font-weight: 600;
    color: #171029;
    margin-bottom: 2px;
  }

  em {
    display: block;
    font-style: normal;
    font-size: 14px;
    line-height: 1.65;
    color: #6f6689;
  }
}

/* 列表项图标：淡紫圆角盒 + 紫色对勾（mask 实现，随背景色着色） */
.td-ic {
  position: relative;
  flex: none;
  width: 20px;
  height: 20px;
  margin-top: 1px;
  border-radius: 6px;
  background: #f4edfe;
  border: 1px solid rgba(109, 59, 212, 0.16);

  &::after {
    content: '';
    position: absolute;
    left: 50%;
    top: 50%;
    width: 9px;
    height: 9px;
    transform: translate(-50%, -50%);
    background: #6d3bd4;
    -webkit-mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='black' d='M20 6L9 17l-5-5'/></svg>")
      center/contain no-repeat;
    mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill='black' d='M20 6L9 17l-5-5'/></svg>")
      center/contain no-repeat;
  }
}

/* ---- 流程条：白色胶囊 + 紫色双箭头 ---- */
.td-flow-wrap {
  margin-top: 28px;

  .td-title {
    justify-content: flex-start;
    padding: 0;
    margin-bottom: 16px;
    font-size: 15px;
    letter-spacing: 1px;
    color: #171029;
  }
}

.tool-flow {
  display: flex;
  align-items: stretch;
  flex-wrap: wrap;
  gap: 0;
}

.tstep {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 15px 16px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid rgba(109, 59, 212, 0.14);
  box-shadow: 0 2px 10px rgba(46, 24, 90, 0.05);
  text-align: center;
  font-size: 14.5px;
  line-height: 1.5;
  color: #3f3757;

  /* 原型最终稿隐藏序号圆点，仅保留文字 */
  .tn {
    display: none;
  }

  &:not(:last-child) {
    margin-right: 36px;
  }

  &:not(:last-child)::after {
    content: '\00BB';
    position: absolute;
    right: -25px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 19px;
    letter-spacing: -1px;
    color: #8b5cf6;
    font-weight: 700;
    line-height: 1;
  }
}

@media (max-width: 1080px) {
  .tool-tabs {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 679px) {
  .tool-tabs {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
  .td-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  /* 窄屏流程条改纵向排列，双箭头换成向下箭头 */
  .tool-flow {
    flex-direction: column;
    gap: 14px;
  }
  .tstep {
    &:not(:last-child) {
      margin-right: 0;
    }
    &:not(:last-child)::after {
      content: '\2193';
      right: auto;
      left: 50%;
      top: auto;
      bottom: -22px;
      transform: translateX(-50%);
      font-size: 16px;
    }
  }
}
</style>
