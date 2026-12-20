<!--
  标题：      CoreArchitecture.vue
  功能：      首页「核心架构」板块：PCB 主板隐喻（三线并行总线 + 芯片节点 + 存证过孔 + 流光动画）
  说明：      节点/走线数据来自 data/architecture.ts（坐标基于 1280×820 板面）；
              走线路由算法（45° Z 形折线 + 角平分偏移）移植自效果图；
              悬停芯片显示环节详情；板面按站点 postcss px→vw 约定（1920 基准）等比缩放，
              内联坐标用 vw() 同步换算，保证 CSS 几何 / SVG viewBox / 芯片三者同一坐标系；
              动效与 UI 均按效果图 index-v4.html 对齐：流光脉冲节奏、芯片入场、扫描线、LED 等
  当前版本：  1.2
  创建人：    沈鑫
  创建信息：  Created by 沈鑫 on 2026-12-03
  修改记录：
  修改人：    沈鑫
    -  2026-12-03：创建：首页深紫改版核心架构板块；性能优化——去掉流光 drop-shadow 滤镜、总线只留中线流光、滚出视口暂停动画；修复流光循环回退——keyframes 步长对齐 dasharray 周期；流光提速、板面水平居中；底板加宽至 1400（1280 内容坐标居中）、板内文字调大；动效与 UI 对齐效果图——流光改脉冲节奏（7s 周期 / 实测路径长度）、三线并行流光、芯片逐个入场、存证层扫描线与 LED 指示灯、芯片按类型渲染完整结构（QFP 引脚 / 角色角标 / CPU 插槽 / PCIe 金手指）、板边金手指与装饰丝印点阵；修复线与元件未相连——定位为站点 px→vw 只转换 CSS 几何、模板内联坐标仍为固定 px 造成坐标系错位，改用 vw() 统一换算内联坐标并移除自造 zoom/scale；正文文字整体 +2px（板块标题与卡片 h3/h4 小标题除外）；板块根元素挂 v-reveal 滚动淡入（进入视口 12% 触发）
    -  2026-12-09：将 v-reveal 从板块根元素下沉至内容容器 .section-inner，避免板块背景随内容一起淡出而在模块之间露出页面底色
-->
<template>
  <section id="flow" ref="sectionRef" class="core-architecture">
    <!-- v-reveal 挂在内容容器而非板块根元素：保持板块背景常驻，避免淡入时模块之间露出页面底色 -->
    <div v-reveal class="section-inner">
      <PortalSectionTitle
        en="Core Architecture"
        cn="核心架构"
        desc="从数据提供方到数据需求方的全链路可信流通 —— 五大可信技术环环相扣，贯穿每一个流通环节。"
      />

      <div class="board-wrap">
        <div class="pcb-board">
          <!-- 内层固定 1280×820 设计坐标（与节点/走线数据一致），外层加宽居中形成对称留白；离屏时暂停动画 -->
          <div class="board-inner" :class="{ 'is-offscreen': !boardVisible }">
            <svg ref="svgRef" class="traces" viewBox="0 0 1280 820">
              <!-- 静态走线：三线并行总线 + 存证过孔 -->
              <path v-for="(t, i) in tracks" :key="`t${i}`" class="track" :class="{ via: t.via }" :d="t.d" />
              <!-- 流光：三线并行总线 + 过孔（脉冲节奏，亮段长度在挂载后按路径实测设置） -->
              <path v-for="(f, i) in flows" :key="`f${i}`" class="flow" :class="{ via: f.via }" :d="f.d" :style="{ animationDelay: `${f.delay}s` }" />
              <!-- 焊盘：三线端点外圈 + 芯点 -->
              <circle v-for="(p, i) in pads" :key="`p${i}`" class="pad" :cx="p[0]" :cy="p[1]" r="2.8" />
              <circle v-for="(p, i) in pads" :key="`pc${i}`" class="pad-core" :cx="p[0]" :cy="p[1]" r="1.1" />
              <!-- 存证过孔落点：铜环 + 孔 -->
              <circle v-for="(vr, i) in viaRings" :key="`vr${i}`" class="via-ring" :cx="vr.x" :cy="vr.y" r="5.5" />
              <circle v-for="(vr, i) in viaRings" :key="`vh${i}`" class="via-hole" :cx="vr.x" :cy="vr.y" r="2.2" />
              <!-- 装饰：暗色短丝印线（与效果图同位置） -->
              <path v-for="(d, i) in DECO_LINES" :key="`d${i}`" class="deco-line" :d="d" />
              <!-- 装饰：两角点阵（3 行 × 8 列） -->
              <circle v-for="(p, i) in DOT_CORNERS" :key="`dot${i}`" class="dot" :cx="p[0]" :cy="p[1]" r="1.1" />
            </svg>

            <!-- 装饰：板面丝印与安装孔 -->
            <div v-for="pos in holes" :key="`h${pos}`" class="mhole" :class="pos"></div>
            <div class="silk silk-1">山西可信数据空间 · 数据流通主板</div>
            <div class="silk silk-2">四层板 · 沉金工艺</div>
            <div class="silk silk-3">主流通总线</div>
            <div class="silk silk-4">智能体链路总线</div>
            <div class="zone"><div class="ztag">可信技术加工区</div></div>

            <!-- LED 指示灯：紫 / 金 / 紫罗兰三色呼吸 -->
            <div v-for="(l, i) in LEDS" :key="`l${i}`" class="led" :class="l.c" :style="{ left: vw(l.x), top: vw(l.y) }"></div>

            <!-- 区块链存证层（底层铜箔平面）：扫描线 + 词条跑马灯 -->
            <div class="bchain">
              <div class="scan"></div>
              <div class="plate-title">
                <svg
                  class="chain-ic"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#A8791F"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <rect x="2" y="2" width="20" height="20" rx="4" />
                  <path d="M8.5 10.5 6.5 12l2 1.5" />
                  <path d="M15.5 10.5l2 1.5-2 1.5" />
                  <path d="M13.5 8.5l-3 7" />
                </svg>
                <div class="tx">
                  <div class="t1">区块链存证底座</div>
                  <div class="t2">存证底板 · 全程上链</div>
                </div>
              </div>
              <div class="specs"><b>全程上链</b><br />不可篡改 · 可追溯 · 可审计 · <b>20万 TPS</b></div>
              <div class="chain-row">
                <div class="chain-strip">
                  <div v-for="(t, i) in chainTerms" :key="i" class="blk">{{ t }}</div>
                </div>
              </div>
            </div>

            <!-- 需求方侧：板边金手指 -->
            <div class="edge-fingers"></div>

            <!-- 芯片节点：按类型渲染结构（QFP 引脚 / 角色角标 / CPU 插槽 / PCIe 卡 / 迷你分支），入场动画逐个错峰 -->
            <div
              v-for="(nd, ni) in nodes"
              :key="nd.id"
              class="chip"
              :class="nd.type"
              :style="{
                left: vw(nd.x),
                top: vw(nd.y),
                width: vw(nd.w),
                height: vw(nd.h),
                animationDelay: `${0.35 + ni * 0.12}s`
              }"
              @mouseenter="showTip(nd)"
              @mouseleave="tip.visible = false"
            >
              <div class="body">
                <!-- 普通功能芯片：四边引脚条 + 编号角标 -->
                <template v-if="nd.type === 'ic'">
                  <div class="pins t"></div>
                  <div class="pins b"></div>
                  <div class="pins l"></div>
                  <div class="pins r"></div>
                  <span class="u-tag">{{ nd.id }}</span>
                </template>
                <!-- 角色节点（提供方 / 需求方）：四角边框角标 -->
                <template v-else-if="nd.type === 'role'">
                  <span class="corner c1"></span>
                  <span class="corner c2"></span>
                  <span class="corner c3"></span>
                  <span class="corner c4"></span>
                </template>
                <!-- CPU 插槽（数据市场）：插座点阵 + 第一脚标记 + 电源呼吸灯 -->
                <div v-if="nd.type === 'cpu'" class="socket-dots"></div>
                <div v-if="nd.type === 'cpu'" class="pin1"></div>
                <!-- 内容区：cpu 类型时兼作中央 die -->
                <div class="inner" :class="{ die: nd.type === 'cpu' }">
                  <span class="ic">◈</span>
                  <div class="nm">{{ nd.name }}</div>
                </div>
                <div v-if="nd.type === 'cpu'" class="pwr"></div>
                <!-- PCIe 卡式（连接器可信交付）：金手指 + 插槽条 -->
                <template v-if="nd.type === 'slot'">
                  <div class="gf"></div>
                  <div class="socket-bar"></div>
                </template>
              </div>
              <div v-if="nd.label" class="lbl">{{ nd.label }}</div>
            </div>

            <div class="tip" :class="{ on: tip.visible }" :style="{ left: vw(tip.x), top: vw(tip.y) }">
              <div class="tt">
                <b>{{ tip.name }}</b>
              </div>
              <p>{{ tip.desc }}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="flow-legend">
        <div class="li">
          <span class="sw main"><b></b></span>数据主流通总线 · 三线并行（产品链路 + 智能体链路）
        </div>
        <div class="li">
          <span class="sw via"><b></b></span>存证过孔（每个流通环节实时上链）
        </div>
        <div class="note">
          提示：悬停各芯片节点可查看环节详情 ——
          隐私计算、数据沙箱汇入产品开发，产出高质量数据集进入数据市场；智能体开发直达数据超市；赋强公证、能碳管理全程上链存证
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import PortalSectionTitle from './PortalSectionTitle.vue';
import { NODES, LANES, VIAS, CHAIN_TERMS, type ChipNode } from '../data/architecture';
import { vReveal } from '../reveal';

const nodes = NODES;
const holes = ['tl', 'tr', 'bl', 'br'];
const chainTerms = [...CHAIN_TERMS, ...CHAIN_TERMS]; // 双份实现无缝循环

/** LED 指示灯：与效果图同位置（紫 / 金 / 紫罗兰） */
const LEDS = [
  { x: 86, y: 612, c: '' },
  { x: 612, y: 600, c: 'gold' },
  { x: 1218, y: 612, c: 'violet' }
];
/** 装饰短丝印线（效果图同款 4 条） */
const DECO_LINES = ['M680,80h50', 'M1040,120v60', 'M620,635h60', 'M90,560h50'];
/** 两角点阵装饰：左上 / 右上各 3 行 × 8 列 */
const DOT_CORNERS: number[][] = [];
[70, 1090].forEach((ox) => {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) DOT_CORNERS.push([ox + c * 12, 58 + r * 12]);
});

/** 两点 → Z 形 45° 路由点列（正交出边 → 45° 斜段 → 正交入边） */
function routeSeg(p: number[], q: number[]): number[][] {
  const [x1, y1] = p,
    [x2, y2] = q;
  const dx = x2 - x1,
    dy = y2 - y1;
  if (Math.abs(dy) < 2 || Math.abs(dx) < 2) return [p, q];
  if (Math.abs(dx) >= Math.abs(dy)) {
    const sx = Math.sign(dx) || 1;
    const a = x1 + (sx * (Math.abs(dx) - Math.abs(dy))) / 2;
    const b = a + sx * Math.abs(dy);
    return [
      [x1, y1],
      [a, y1],
      [b, y2],
      [x2, y2]
    ];
  }
  const sy = Math.sign(dy) || 1;
  const a = y1 + (sy * (Math.abs(dy) - Math.abs(dx))) / 2;
  const b = a + sy * Math.abs(dx);
  return [
    [x1, y1],
    [x1, a],
    [x2, b],
    [x2, y2]
  ];
}

/** 折线点列 → SVG path d */
function polyD(pts: number[][]): string {
  return 'M' + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L');
}

/** 并行总线偏移：按角平分顶点偏移，保证三线严格平行 */
function offsetPath(pts: number[][], off: number): number[][] {
  if (!off) return pts;
  const normals: number[][] = [];
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0],
      dy = pts[i][1] - pts[i - 1][1];
    const len = Math.hypot(dx, dy) || 1;
    normals.push([-dy / len, dx / len]);
  }
  const out: number[][] = [[pts[0][0] + normals[0][0] * off, pts[0][1] + normals[0][1] * off]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = normals[i - 1],
      b = normals[i];
    const den = 1 + (a[0] * b[0] + a[1] * b[1]);
    if (den < 0.05) {
      out.push([pts[i][0], pts[i][1]]);
    } else {
      const f = off / den;
      out.push([pts[i][0] + (a[0] + b[0]) * f, pts[i][1] + (a[1] + b[1]) * f]);
    }
  }
  const last = pts.length - 1;
  out.push([pts[last][0] + normals[last - 1][0] * off, pts[last][1] + normals[last - 1][1] * off]);
  return out;
}

interface Trace {
  d: string;
  delay: number;
  via: boolean;
}
/** 静态走线：主链路三线并行 + 存证过孔单线（不做动画，仅绘制一次） */
const tracks = computed<Trace[]>(() => {
  const list: Trace[] = [];
  LANES.forEach((l) => {
    const base = l.pts.length === 2 ? routeSeg(l.pts[0], l.pts[1]) : l.pts;
    [-12, 0, 12].forEach((off) => list.push({ d: polyD(offsetPath(base, off)), delay: l.delay, via: false }));
  });
  VIAS.forEach((v) => {
    const base = v.pts.length === 2 ? routeSeg(v.pts[0], v.pts[1]) : v.pts;
    list.push({ d: polyD(base), delay: v.delay, via: true });
  });
  return list;
});

/** 流光：三线并行总线（与静态走线同偏移 [-12,0,12]、同 delay 同步脉冲）+ 过孔单线。不用 drop-shadow 滤镜（卡顿主因） */
const flows = computed<Trace[]>(() => {
  const list: Trace[] = [];
  LANES.forEach((l) => {
    const base = l.pts.length === 2 ? routeSeg(l.pts[0], l.pts[1]) : l.pts;
    [-12, 0, 12].forEach((off) => list.push({ d: polyD(offsetPath(base, off)), delay: l.delay, via: false }));
  });
  VIAS.forEach((v) => {
    const base = v.pts.length === 2 ? routeSeg(v.pts[0], v.pts[1]) : v.pts;
    list.push({ d: polyD(base), delay: v.delay, via: true });
  });
  return list;
});

/** 焊盘：各主链路三线端点 */
const pads = computed(() => {
  const list: number[][] = [];
  LANES.forEach((l) => {
    const base = l.pts.length === 2 ? routeSeg(l.pts[0], l.pts[1]) : l.pts;
    [-12, 0, 12].forEach((off) => {
      const routed = offsetPath(base, off);
      list.push(routed[0], routed[routed.length - 1]);
    });
  });
  return list;
});

/** 存证过孔落点：终点下移 4px 处放置铜环 + 孔（与效果图一致） */
const viaRings = computed(() =>
  VIAS.map((v) => {
    const base = v.pts.length === 2 ? routeSeg(v.pts[0], v.pts[1]) : v.pts;
    const [ex, ey] = base[base.length - 1];
    return { x: ex, y: ey + 4 };
  })
);

/** 悬停提示：位置按节点坐标计算，靠近板底时翻转到上方（x/y 仍为设计 px 坐标，交由 vw() 换算） */
const tip = reactive({ visible: false, name: '', desc: '', x: 0, y: 0 });
const showTip = (nd: ChipNode) => {
  tip.name = nd.name;
  tip.desc = nd.desc;
  tip.x = Math.max(20, Math.min(1280 - 284, nd.x + nd.w / 2 - 132));
  tip.y = nd.y + nd.h + 34 + 110 > 820 ? nd.y - 118 : nd.y + nd.h + 34;
  tip.visible = true;
};

/** 设计 px → vw：站点 postcss 按 1920 基准把 CSS 里的 px 转成 vw（1px = 1/19.2 vw），
 *  而模板内联样式不经过 postcss；芯片/LED/提示卡的坐标必须手动换算成 vw，
 *  才能与 CSS 几何、SVG viewBox（1280×820 映射到 66.6667vw）保持同一缩放比例，避免线与元件错位 */
const vw = (px: number) => `${(px / 19.2).toFixed(5)}vw`;

/** 流光脉冲初始化：按效果图节奏——亮段 55px（过孔 26px），dasharray 余量足够长，前 14% 周期跑完全程后停顿
 *  注：dasharray / --flo / --flx 使用 SVG 用户单位（设计 px），会随 viewBox 一起缩放，无需换算 vw */
const svgRef = ref<SVGSVGElement | null>(null);
const initFlowPulse = () => {
  const svg = svgRef.value;
  if (!svg) return;
  svg.querySelectorAll<SVGPathElement>('path.flow').forEach((f) => {
    const bright = f.classList.contains('via') ? 26 : 55;
    const len = Math.max(10, f.getTotalLength());
    f.style.setProperty('--flo', `${bright}px`);
    f.style.setProperty('--flx', `${len + bright}px`);
    f.style.strokeDasharray = `${bright}px ${len * 2 + bright * 2}px`;
  });
};

/** 板面可见性：滚出视口时暂停流光与链条滚动动画，避免无效重绘 */
const sectionRef = ref<HTMLElement | null>(null);
const boardVisible = ref(true);
let boardObserver: IntersectionObserver | null = null;
onMounted(() => {
  initFlowPulse();
  // threshold 0：任意像素进入/离开视口即切换，保证暂停及时、恢复无延迟
  boardObserver = new IntersectionObserver(
    ([entry]) => {
      boardVisible.value = entry.isIntersecting;
    },
    { threshold: 0 }
  );
  if (sectionRef.value) boardObserver.observe(sectionRef.value);
});
onBeforeUnmount(() => {
  boardObserver?.disconnect();
  boardObserver = null;
});
</script>

<style lang="scss" scoped>
.core-architecture {
  padding: 96px 6vw 110px;
  background: linear-gradient(180deg, #f8f5fe 0%, #f3eefc 26%, #f7f4fe 62%, #f8f5fe 100%);
}

.section-inner {
  max-width: 1440px;
  margin: 0 auto;
}

.board-wrap {
  max-width: 1440px;
  margin: 0 auto;
  overflow: hidden;
}

.pcb-board {
  position: relative;
  /* 底板加宽到 1400：内容坐标系仍是 1280，由内层 board-inner 居中，两侧各留 60px 对称空白。
     站点 px→vw 约定会让板面与内部所有元素等比缩放，无需额外 zoom/scale */
  margin: 0 auto;
  width: 1400px;
  height: 820px;
  border-radius: 18px;
  background:
    radial-gradient(ellipse 60% 50% at 50% 30%, rgba(124, 50, 174, 0.05), transparent 65%),
    repeating-linear-gradient(0deg, rgba(124, 50, 174, 0.055) 0 1px, transparent 1px 22px),
    repeating-linear-gradient(90deg, rgba(124, 50, 174, 0.055) 0 1px, transparent 1px 22px),
    linear-gradient(160deg, #fff 0%, #fcfbff 55%, #f6f1fd 100%);
  border: 1px solid rgba(124, 50, 174, 0.24);
  box-shadow:
    0 0 0 5px rgba(124, 50, 174, 0.045),
    0 0 0 12px rgba(124, 50, 174, 0.02),
    0 30px 70px rgba(60, 30, 120, 0.12);
  overflow: hidden;
}

/* 内容坐标系容器：与节点/走线数据（1280×820）严格对齐，在外层加宽板内水平居中 */
.board-inner {
  position: relative;
  width: 1280px;
  height: 820px;
  margin: 0 auto;
}

.traces {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 2;
  pointer-events: none;
}
.track {
  fill: none;
  stroke: rgba(124, 50, 174, 0.34);
  stroke-width: 1.4;
  stroke-linecap: round;
}
.track.via {
  stroke: rgba(201, 162, 77, 0.45);
  stroke-dasharray: 4 5;
}
.flow {
  fill: none;
  stroke: #7c32ae;
  stroke-width: 2.4;
  stroke-linecap: round;
  /* 脉冲流光：不使用 drop-shadow（每帧重绘整板的卡顿主因）；
     亮段与周期余量在挂载后按路径实测长度设置（--flo 起点 / --flx 终点） */
  animation: flowRun 7s linear infinite;
}
.flow.via {
  stroke: #b0852f;
}
/* 节奏与效果图一致：前 14% 周期跑完全程，之后停顿等待下一轮 */
@keyframes flowRun {
  0% {
    stroke-dashoffset: var(--flo, 655px);
  }
  14% {
    stroke-dashoffset: calc(-1 * var(--flx, 655px));
  }
  100% {
    stroke-dashoffset: calc(-1 * var(--flx, 655px));
  }
}
.pad {
  fill: #fff;
  stroke: rgba(168, 121, 31, 0.6);
  stroke-width: 1.6;
}
.pad-core {
  fill: rgba(168, 121, 31, 0.85);
}
.via-ring {
  fill: none;
  stroke: rgba(168, 121, 31, 0.5);
  stroke-width: 2;
}
.via-hole {
  fill: #f2ecfb;
}
/* 装饰：短丝印线与点阵 */
.deco-line {
  stroke: rgba(201, 162, 77, 0.22);
  stroke-width: 1.2;
  stroke-dasharray: 3 7;
  fill: none;
}
.dot {
  fill: rgba(201, 162, 77, 0.3);
}

/* 滚出视口：暂停所有持续动画（流光 / 链条 / 扫描线 / LED / 芯片入场），回到视口自动恢复 */
.is-offscreen .flow,
.is-offscreen .chain-strip,
.is-offscreen .scan,
.is-offscreen .led,
.is-offscreen .pwr,
.is-offscreen .chip {
  animation-play-state: paused;
}

/* 系统开启减少动效：持续动画暂停，芯片直接显示（避免停在入场前透明态） */
@media (prefers-reduced-motion: reduce) {
  .flow,
  .chain-strip,
  .scan,
  .led,
  .pwr {
    animation-play-state: paused;
  }
  .chip {
    animation: none;
  }
}

.mhole {
  position: absolute;
  z-index: 3;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid rgba(168, 121, 31, 0.4);
  background: radial-gradient(circle, #fff 0 5px, transparent 5px);
  box-shadow: inset 0 0 6px rgba(60, 30, 120, 0.12);
}
.mhole.tl {
  left: 16px;
  top: 16px;
}
.mhole.tr {
  right: 16px;
  top: 16px;
}
.mhole.bl {
  left: 16px;
  bottom: 16px;
}
.mhole.br {
  right: 16px;
  bottom: 16px;
}
.silk {
  position: absolute;
  z-index: 3;
  font-size: 13px;
  color: rgba(74, 65, 102, 0.8);
  letter-spacing: 1px;
  pointer-events: none;
}
.silk-1 {
  left: 60px;
  top: 34px;
}
.silk-2 {
  right: 66px;
  top: 34px;
}
.silk-3 {
  left: 238px;
  top: 298px;
  font-size: 12px;
}
.silk-4 {
  left: 240px;
  top: 548px;
  font-size: 12px;
}
.zone {
  position: absolute;
  z-index: 3;
  left: 278px;
  top: 86px;
  width: 732px;
  height: 138px;
  border: 1.5px dashed rgba(124, 50, 174, 0.45);
  border-radius: 10px;
  pointer-events: none;
}
.ztag {
  position: absolute;
  top: -11px;
  left: 14px;
  padding: 2px 10px;
  background: #fff;
  border: 1px solid rgba(124, 50, 174, 0.3);
  border-radius: 4px;
  font-size: 13px;
  color: #5629cb;
  letter-spacing: 2px;
  box-shadow: 0 2px 6px rgba(60, 30, 120, 0.06);
}

/* LED 指示灯 */
.led {
  position: absolute;
  z-index: 6;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #7c32ae;
  box-shadow: 0 0 8px rgba(124, 50, 174, 0.6);
  animation: ledBlink 2.2s infinite;
  pointer-events: none;
}
.led.gold {
  background: #c9a24d;
  box-shadow: 0 0 8px rgba(201, 162, 77, 0.65);
  animation-delay: 0.9s;
}
.led.violet {
  background: #a78bfa;
  box-shadow: 0 0 8px rgba(167, 139, 250, 0.7);
  animation-delay: 0.5s;
}
@keyframes ledBlink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.25;
  }
}

/* 区块链存证层 */
.bchain {
  position: absolute;
  left: 56px;
  right: 56px;
  top: 648px;
  height: 150px;
  z-index: 3;
  border-radius: 10px;
  border: 1px solid rgba(124, 50, 174, 0.28);
  background:
    repeating-linear-gradient(0deg, rgba(124, 50, 174, 0.07) 0 1px, transparent 1px 24px),
    repeating-linear-gradient(90deg, rgba(124, 50, 174, 0.07) 0 1px, transparent 1px 24px),
    linear-gradient(180deg, rgba(124, 50, 174, 0.06), rgba(86, 41, 203, 0.035) 45%, rgba(201, 162, 77, 0.04));
  box-shadow:
    inset 0 0 30px rgba(124, 50, 174, 0.05),
    0 6px 18px rgba(60, 30, 120, 0.05);
  overflow: hidden;
}
/* 纵向扫描线：6s 一轮从上到下 */
.scan {
  position: absolute;
  left: 0;
  right: 0;
  height: 2px;
  top: 0;
  background: linear-gradient(90deg, transparent, rgba(124, 50, 174, 0.4), transparent);
  animation: scanDown 6s linear infinite;
}
@keyframes scanDown {
  from {
    top: 0;
  }
  to {
    top: 100%;
  }
}
.plate-title {
  position: absolute;
  left: 22px;
  top: 12px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.chain-ic {
  width: 26px;
  height: 26px;
  flex: none;
}
.t1 {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 3px;
  color: #5629cb;
}
.t2 {
  font-size: 13px;
  letter-spacing: 2px;
  color: rgba(74, 65, 102, 0.8);
  margin-top: 2px;
}
.specs {
  position: absolute;
  right: 22px;
  top: 16px;
  font-size: 13.5px;
  line-height: 1.9;
  letter-spacing: 1px;
  color: rgba(58, 50, 88, 0.95);
  text-align: right;
}
.specs b {
  color: #a8791f;
}
.chain-row {
  position: absolute;
  left: 0;
  top: 88px;
  width: 100%;
  height: 40px;
  overflow: hidden;
}
.chain-strip {
  position: absolute;
  top: 0;
  left: 0;
  height: 40px;
  white-space: nowrap;
  display: flex;
  align-items: center;
  animation: chainRun 26s linear infinite;
}
.blk {
  position: relative;
  height: 27px;
  padding: 0 13px;
  margin-right: 18px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1.5px solid rgba(124, 50, 174, 0.32);
  border-radius: 4px;
  background: linear-gradient(160deg, #ffffff, #f7f2fe);
  box-shadow:
    inset 0 0 10px rgba(124, 50, 174, 0.05),
    0 2px 6px rgba(60, 30, 120, 0.06);
  font-size: 13.5px;
  letter-spacing: 1.5px;
  color: #3b2e63;
  font-weight: 600;
  white-space: nowrap;
}
/* 词条间连接线 */
.blk::after {
  content: '';
  position: absolute;
  right: -18px;
  top: 50%;
  width: 18px;
  height: 1.5px;
  background: rgba(168, 121, 31, 0.45);
}
/* 每 4 个一个紫色强调变体 */
.blk:nth-child(4n) {
  border-color: rgba(124, 50, 174, 0.55);
  box-shadow: inset 0 0 12px rgba(124, 50, 174, 0.1);
}
@keyframes chainRun {
  to {
    transform: translateX(-50%);
  }
}

/* 需求方侧板边金手指 */
.edge-fingers {
  position: absolute;
  z-index: 4;
  left: 1224px;
  top: 327px;
  width: 46px;
  height: 84px;
  background: repeating-linear-gradient(0deg, #d9b65c 0 8px, #ffffff 8px 15px);
  box-shadow: 0 0 14px rgba(201, 162, 77, 0.2);
}

/* 芯片节点 */
.chip {
  position: absolute;
  z-index: 5;
  cursor: pointer;
  /* 入场：上浮缩放渐显，逐个错峰（延迟由模板按序号内联） */
  animation: chipIn 0.7s cubic-bezier(0.2, 0.8, 0.3, 1) both;
}
@keyframes chipIn {
  from {
    opacity: 0;
    transform: translateY(16px) scale(0.92);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
.chip .body {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 8px;
  border: 1px solid rgba(124, 50, 174, 0.32);
  background: linear-gradient(155deg, #fff 0%, #fcfaff 70%);
  box-shadow:
    0 8px 22px rgba(60, 30, 120, 0.1),
    inset 0 1px 0 #fff;
  transition:
    box-shadow 0.3s,
    border-color 0.3s,
    transform 0.3s;
}
.chip:hover .body {
  border-color: #7c32ae;
  box-shadow:
    0 0 0 1px rgba(124, 50, 174, 0.22),
    0 12px 26px rgba(124, 50, 174, 0.18);
  transform: translateY(-3px);
}
.chip .inner {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 10px;
  text-align: center;
}
.chip .u-tag {
  position: absolute;
  top: 7px;
  left: 9px;
  font-size: 12px;
  color: rgba(124, 50, 174, 0.72);
  letter-spacing: 1px;
}
.chip .ic {
  font-size: 28px;
  color: #a8791f;
  line-height: 1;
}
.chip.role .ic {
  font-size: 36px;
}
.chip .nm {
  font-size: 17px;
  font-weight: 600;
  color: #1a1230;
  letter-spacing: 0.5px;
  line-height: 1.4;
}
.chip.role .nm {
  font-size: 19px;
}
.chip.mini .nm {
  font-size: 15px;
}
/* 节点标签：芯片下方丝印（与效果图一致） */
.chip .lbl {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  top: calc(100% + 9px);
  white-space: nowrap;
  font-size: 12.5px;
  color: rgba(74, 65, 102, 0.78);
  letter-spacing: 1px;
}
/* QFP 四边引脚条 */
.pins {
  position: absolute;
  background: repeating-linear-gradient(90deg, #d9b65c 0 5px, transparent 5px 13px);
  opacity: 0.6;
}
.pins.t {
  left: 10px;
  right: 10px;
  top: -6px;
  height: 6px;
  border-radius: 2px 2px 0 0;
}
.pins.b {
  left: 10px;
  right: 10px;
  bottom: -6px;
  height: 6px;
  border-radius: 0 0 2px 2px;
}
.pins.l {
  top: 10px;
  bottom: 10px;
  left: -6px;
  width: 6px;
  background: repeating-linear-gradient(180deg, #d9b65c 0 5px, transparent 5px 13px);
}
.pins.r {
  top: 10px;
  bottom: 10px;
  right: -6px;
  width: 6px;
  background: repeating-linear-gradient(180deg, #d9b65c 0 5px, transparent 5px 13px);
}
/* 角色节点四角角标 */
.chip.role .body {
  border: 1.5px solid rgba(86, 41, 203, 0.42);
  background: linear-gradient(150deg, #fff 0%, #f5f0fd 75%);
}
.chip.role .corner {
  position: absolute;
  width: 10px;
  height: 10px;
  border: 1.5px solid rgba(124, 50, 174, 0.55);
  opacity: 0.7;
}
.chip.role .corner.c1 {
  top: -1px;
  left: -1px;
  border-right: 0;
  border-bottom: 0;
}
.chip.role .corner.c2 {
  top: -1px;
  right: -1px;
  border-left: 0;
  border-bottom: 0;
}
.chip.role .corner.c3 {
  bottom: -1px;
  left: -1px;
  border-right: 0;
  border-top: 0;
}
.chip.role .corner.c4 {
  bottom: -1px;
  right: -1px;
  border-left: 0;
  border-top: 0;
}
/* CPU 插槽（数据市场） */
.chip.cpu .body {
  border: 2px solid rgba(124, 50, 174, 0.35);
  border-radius: 10px;
  background: radial-gradient(circle at 50% 50%, transparent 0 130px, rgba(124, 50, 174, 0.05) 131px), linear-gradient(160deg, #ffffff, #f8f4fe);
  box-shadow:
    0 12px 30px rgba(60, 30, 120, 0.1),
    inset 0 0 24px rgba(124, 50, 174, 0.04);
}
.chip.cpu .socket-dots {
  position: absolute;
  inset: 8px;
  background-image: radial-gradient(circle, rgba(124, 50, 174, 0.3) 1.1px, transparent 1.3px);
  background-size: 11px 11px;
  border-radius: 6px;
}
.chip.cpu .die {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  height: 62%;
  width: 64%;
  background: linear-gradient(155deg, #fbf8ff, #f3edfc);
  border: 1px solid rgba(124, 50, 174, 0.35);
  border-radius: 7px;
  box-shadow:
    inset 0 0 18px rgba(124, 50, 174, 0.06),
    0 4px 14px rgba(60, 30, 120, 0.08);
}
.chip.cpu .nm {
  font-size: 20px;
}
.chip.cpu .pin1 {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 0;
  height: 0;
  border-left: 7px solid #7c32ae;
  border-bottom: 7px solid transparent;
  opacity: 0.8;
}
.chip.cpu .pwr {
  position: absolute;
  bottom: -7px;
  right: 12px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #7c32ae;
  box-shadow: 0 0 8px rgba(124, 50, 174, 0.7);
  animation: ledBlink 2.4s infinite;
}
/* PCIe 卡式（连接器可信交付）：金手指 + 插槽条 */
.chip.slot .body {
  border-bottom: none;
  border-radius: 8px 8px 0 0;
  display: flex;
  flex-direction: column;
}
.chip.slot .inner {
  flex: 1;
  height: auto;
}
.chip.slot .gf {
  position: relative;
  height: 16px;
  margin: 0 8px;
  background: repeating-linear-gradient(90deg, #d9b65c 0 8px, #ffffff 8px 16px);
  border-radius: 0 0 3px 3px;
  box-shadow: inset 0 -3px 6px rgba(60, 30, 120, 0.12);
}
.chip.slot .gf::after {
  content: '';
  position: absolute;
  left: 34%;
  top: 0;
  bottom: 0;
  width: 8px;
  background: #ffffff;
}
.chip.slot .socket-bar {
  position: relative;
  height: 15px;
  margin: 1px 2px 0;
  background: linear-gradient(180deg, #f4eefc, #ede6fa);
  border: 1px solid rgba(124, 50, 174, 0.3);
  border-radius: 3px;
}
.chip.slot .socket-bar::before,
.chip.slot .socket-bar::after {
  content: '';
  position: absolute;
  top: 3px;
  width: 5px;
  height: 8px;
  background: #d9b65c;
  border-radius: 1px;
}
.chip.slot .socket-bar::before {
  left: 4px;
}
.chip.slot .socket-bar::after {
  right: 4px;
}
/* 迷你分支节点（赋强公证 / 能碳管理）：横向排布 */
.chip.mini .body {
  display: flex;
  align-items: center;
}
.chip.mini .inner {
  flex-direction: row;
  gap: 8px;
}
.chip.mini .ic {
  font-size: 20px;
}

.tip {
  position: absolute;
  z-index: 20;
  width: 264px;
  padding: 13px 15px;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid rgba(124, 50, 174, 0.24);
  box-shadow: 0 18px 44px rgba(60, 30, 120, 0.18);
  opacity: 0;
  transform: translateY(8px);
  pointer-events: none;
  transition: all 0.25s ease;

  &.on {
    opacity: 1;
    transform: translateY(0);
  }
  .tt b {
    color: #5629cb;
    font-size: 16.5px;
    letter-spacing: 0.5px;
  }
  p {
    margin-top: 6px;
    font-size: 14.5px;
    line-height: 1.7;
    color: #4a4166;
  }
}

.flow-legend {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 40px;
  max-width: 1320px;
  margin: 20px auto 0;
  padding: 0 20px;
}
.li {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: #4a4166;
  letter-spacing: 1px;
}
.sw {
  position: relative;
  width: 44px;
  height: 0;
}
.sw.main {
  border-top: 2.6px solid #7c32ae;
  box-shadow: 0 0 8px rgba(124, 50, 174, 0.35);
}
.sw.via {
  border-top: 2px dashed rgba(168, 121, 31, 0.8);
}
.sw b {
  position: absolute;
  right: -2px;
  top: -4px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #7c32ae;
  box-shadow: 0 0 8px rgba(124, 50, 174, 0.5);
}
.sw.via b {
  background: #c9a24d;
  box-shadow: 0 0 8px rgba(201, 162, 77, 0.55);
}
.note {
  width: 100%;
  margin-top: 14px;
  text-align: center;
  font-size: 13px;
  color: #6b6288;
  letter-spacing: 1px;
}
</style>
