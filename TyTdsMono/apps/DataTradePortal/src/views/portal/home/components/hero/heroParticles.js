/**
 * 标题：         heroParticles.js
 * 功能：         首屏 GPU 粒子（three.js ShaderMaterial + 鼠标尾迹 + 深度呼吸）
 * 说明：         由 scripts/extract-mock-assets.mjs 从效果图 index-v4.html 原样抽取，属生成代码；
 *                勿手工修改着色器逻辑，需调整请改效果图源文件后重新运行脚本
 * 当前版本：     1.0
 * 创建人：       沈鑫
 * 创建信息：     Created by 沈鑫 on 2026-12-03
 * 修改记录：
 * 修改人：       沈鑫
 *   -  2026-12-03：创建：首页深紫改版粒子资源抽取
 */
/* ============================================================
   js/home.js —— 首页粒子（v2.9 · 2026-11-27）
   ------------------------------------------------------------
   这一版不再是"几张粒子贴图旋转"。整屏是一套 GPU 粒子：
     每颗粒子有自己的位置、随机角度、亮度、大小和 z 深度；
     每帧由 shader 单独算它的位移、尺寸与闪烁；
     鼠标经过时，光标处生成一圈渐隐尾迹（80×80 的 uTouch 贴图），
     粒子读到自己的 uv 处有尾迹，就沿自己的随机角度被推开、并推向镜头。

   实现照参考站（www.hzcsds.com 首屏粒子）的 shader 与交互逐条对齐：
     · 顶点着色器：uDepth 深度呼吸 + snoise 尺寸脉动 + uTouch 径向爆散
     · 尾迹：每帧把光标轨迹重绘到 80×80 画布，70 帧渐隐，快移才有力
     · 朝向：整片粒子随鼠标做 ±0.04 rad 的轻微俯仰（factor 25，lerp 0.08）
     · 深度：10.5 s 一轮 —— 1.5 s 炸开到 -500，停 5 s，2.5 s 收平，歇 1.5 s
   与参考站唯一的不同是"图"：
     v2.1 起默认取机构印章（山西数据交易中心标）的点云 —— 位掩码由
     tools/bake_logo_mask.py 从 logo.png 烘成 js/logo_mask.js（508×512 游程），
     运行时按 3×3 覆盖率给亮度，笔画中心实、边缘散。
     旧造型（菱形星带 / 星云 / 螺旋 / 轨道盘 / 云带）仍保留，
     用 ?shape=diamond|nebula|spiral|halo|ribbon 切换；?pal=blue 退回蓝白。
     v2.2：标志之外补一层铺满全屏的星尘（细尘 + 大颗粒 + 亮星三档），
     按可见视口撒点，印章圆面内不撒，动效覆盖到画面四角。
     现场可调：?ld= 标志高度、?ln= 笔画密度、?dx= 星尘密度、?dm= 大颗粒占比。
     v2.3：接手势（js/hand.js）。摄像头给三个量 —— 张开度、食指左右、手远近，
     分别驱动整群的径向收放（着色器 uSpread）、绕 Y 旋转、整体推近拉远。
     星尘撒点范围扩到视口的 1.5 倍（可落在纹理之外），手势放大/旋转时才不会露空边。

   与 story.js 的约定：window.HOME.show(true/false)，由 switchMode('home') 调。
   ============================================================ */
(function () {
  'use strict';
  const el = (id) => document.getElementById(id);
  const hm = el('hm');
  const cv = el('hmCanvas');
  if (!hm || !cv) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ==== 与参考站一致的量 ==== */
  const U_RANDOM = 1.4; /* 平面内抖动，避免整片死平 */
  const U_SIZE = 0.54; /* 粒子基准尺寸（面片 = psize 世界单位，直接决定屏幕上几 px） */
  const DEPTH_MAX = -180; /* 深度呼吸幅度：参考站 -500，我们的星带更疏，太大就散成噪声 */
  const CYCLE = 10.5; /* 一轮 10.5 s */
  const TAIL_AGE = 70; /* 尾迹寿命（帧） */
  const TAIL_KEEP = 24; /* 传给着色器的尾迹点数（越大尾迹越长） */
  const TAIL_R = 0.11; /* 尾迹半径（uv 比例，≈ 屏宽的 11%） */
  const TOWER_TAIL_R = 0.075; /* 双塔的推开半径：略小于程序化粒子，楼体边缘不糊 */
  const ROT_FACTOR = 25; /* 整片随鼠标偏转：±1/25 rad */
  const ROT_SPEED = 0.08; /* 偏转跟随速度 */

  let renderer = null,
    scene = null,
    camera = null,
    mesh = null,
    mat = null;
  const trailUInit = [];
  let trailU = trailUInit; /* uniform: vec3[TAIL_KEEP] */
  let TW = 1280,
    TH = 760,
    cover = 1;
  let W = 0,
    H = 0,
    dpr = 1;
  let raf = 0,
    running = false,
    visible = false,
    leaving = false;
  let time = 0;
  const clock = new THREE.Clock();
  const cur = { x: 0, y: 0 },
    tgt = { x: 0, y: 0 };
  const tail = [];
  let lastUV = null,
    lastPush = 0;
  const ndc = { x: 0, y: 0 };

  /* ============================================================
     ① 粒子源：把造型变成一串点
     坐标是"纹理像素"（左上原点），写进 offset 时转成 y 朝上。
     造型只在这里切换（?shape=diamond|nebula|spiral|halo），
     着色器、交互、呼吸节奏都与造型无关。
     ============================================================ */
  /* 默认造型 = logo：机构标志（红色印章）的点云版，v1.86 起启用。
     其余造型仍保留，需要时用 ?shape=diamond|nebula|spiral|halo|ribbon 单独打开。
     双塔点云那一版用 ?shape=tower。 */
  const SHAPE = (new URLSearchParams(location.search).get('shape') || 'logo').toLowerCase();
  const USE_TOWER = SHAPE === 'tower';

  /* 色板：默认紫，?pal=blue 退回原来的蓝白。
     三段对应"暗部 / 亮部 / 星芒"，push() 按亮度在暗→亮之间线性取色。 */
  /* 造型级调参：标志造型是"细笔画"，需要三件事同时收 ——
       depth：深度呼吸从 ±180 收到 ±8%，否则远处粒子透视缩小后向心漂移，
              细笔画会被径向抹开，读成一片云雾（菱形星带是同心环，抹开也看不出来）；
       size ：颗粒小一号，笔画边缘不糊；
       rand ：平面抖动收到 0.6，笔画不散。 */
  const TUNE = SHAPE === 'logo' ? { depth: 0.08, size: 0.4, rand: 0.55 } : { depth: 1.0, size: 1.0, rand: 1.0 };

  /* 四散调参：默认往外飘 26 纹理像素（标志高的 5% 上下），
     ?sc=48 现场加大、?sr=0.12 加快，都只影响观感不影响识别。 */
  const _sp = new URLSearchParams(location.search);
  const SCATTER = _sp.has('sc') ? Math.max(0, parseFloat(_sp.get('sc')) || 0) : 20;
  const SCATTER_RATE = _sp.has('sr') ? Math.max(0.005, parseFloat(_sp.get('sr')) || 0.05) : 0.055;

  /* 聚散节拍：与参考站一致（散 → 聚 → 停 → 炸散 → 漂）。
     时长可用 ?cyc=14 放慢、?cyc=8 加快，调完告诉我写回默认。 */
  const MORPH_CYCLE = (() => {
    const v = parseFloat(new URLSearchParams(location.search).get('cyc'));
    return v >= 5 && v <= 30 ? v : 11;
  })();
  function morphAt(t) {
    const ph = ((t % MORPH_CYCLE) + MORPH_CYCLE) % MORPH_CYCLE;
    const k = MORPH_CYCLE / 11;
    const a0 = 1.6 * k,
      a1 = 3.2 * k,
      a2 = 6.4 * k,
      a3 = 8.2 * k;
    if (ph < a0) return 0;
    if (ph < a1) {
      const u = (ph - a0) / (a1 - a0);
      return u * u * (3 - 2 * u);
    }
    if (ph < a2) return 1;
    if (ph < a3) {
      const u = 1 - (ph - a2) / (a3 - a2);
      return u * u * (3 - 2 * u);
    }
    return 0;
  }

  const PAL_NAME = (new URLSearchParams(location.search).get('pal') || 'violet').toLowerCase();
  const PAL =
    PAL_NAME === 'blue'
      ? { dark: [0.24, 0.4, 0.8], lit: [0.58, 0.78, 0.98], star: [0.84, 0.9, 1.0] }
      : { dark: [0.3, 0.16, 0.64], lit: [0.76, 0.58, 1.0], star: [0.94, 0.88, 1.0] };

  const sat = (x) => Math.min(1, Math.max(0, x));
  const smooth01 = (x) => {
    const t = sat(x);
    return t * t * (3 - 2 * t);
  };

  /* 值噪声 + fbm，给星云造型做密度场 */
  function h2(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function vnoise(x, y) {
    const xi = Math.floor(x),
      yi = Math.floor(y);
    const xf = x - xi,
      yf = y - yi;
    const u = xf * xf * (3 - 2 * xf),
      v = yf * yf * (3 - 2 * yf);
    const a = h2(xi, yi),
      b = h2(xi + 1, yi);
    const c = h2(xi, yi + 1),
      d = h2(xi + 1, yi + 1);
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  }
  function fbm(x, y) {
    let s = 0,
      amp = 0.5,
      f = 1;
    for (let i = 0; i < 5; i++) {
      s += amp * vnoise(x * f, y * f);
      f *= 2.07;
      amp *= 0.5;
    }
    return s;
  }

  function buildField() {
    const aspect = W / H;
    TH = 760;
    TW = Math.max(760, Math.min(2200, Math.round(TH * aspect)));
    const cx = TW / 2,
      cy = TH / 2;
    const R = Math.max(TW, TH) * 0.62;
    const K = (TW * TH) / (1352 * 760); /* 面积系数，保证不同比例下密度一致 */

    const off = [],
      ang = [],
      pix = [],
      col = [],
      gry = [];
    const knd = [],
      hom = [],
      dly = [];
    let n = 0;
    /* 散态的家：铺满视口的一团，带各自的深度与错峰相位。
       标志粒子聚起来之前就漂在这团里，星尘则永远待在自己的位置。 */
    const HOME_RX = TW * 0.78,
      HOME_RY = TH * 0.78;

    function push(x, y, bright, grey, free, kind) {
      /* free=true：允许落在纹理之外（只有星尘用）。
         星尘要铺到视口外 1.5 倍，粒子上移/缩放时才不会露出空边。 */
      if (!free && (x < -30 || x > TW + 30 || y < -30 || y > TH + 30)) return;
      off.push(x, TH - y, 0); /* 纹素 y 朝上 */
      ang.push(Math.random() * Math.PI);
      pix.push(n);
      /* 蓝白：暗处偏深蓝、亮处接近冷白；蓝分量压满，红绿只在中低段走 */
      const t = 0.22 + 0.7 * bright;
      if (Math.random() < 0.02) {
        col.push(PAL.star[0], PAL.star[1], PAL.star[2]); /* 少量近白亮点，做星芒 */
      } else {
        const k0 = PAL.lit[0] - PAL.dark[0],
          k1 = PAL.lit[1] - PAL.dark[1],
          k2 = PAL.lit[2] - PAL.dark[2];
        col.push(PAL.dark[0] + k0 * t, PAL.dark[1] + k1 * t, PAL.dark[2] + k2 * t);
      }
      gry.push(grey * 0.88);
      if (kind) {
        /* 星尘：home 给个占位，着色器里 mm 恒为 1，用不上 */
        knd.push(1);
        hom.push(0, 0, 0);
        dly.push(0);
      } else {
        const a2 = Math.random() * Math.PI * 2;
        const r2 = Math.sqrt(Math.random());
        knd.push(0);
        hom.push(Math.cos(a2) * r2 * HOME_RX, Math.sin(a2) * r2 * HOME_RY, -(30 + Math.random() * 330));
        dly.push(Math.random());
      }
      n++;
    }

    /* ---- 造型 1：三层菱形等值线（原版） ---- */
    function shapeDiamond() {
      /* 三层环带：远层多而暗、近层少而亮 */
      const layers = [
        { n: 26000, L: 5.8, b: 0.5, g: 0.44 },
        { n: 30000, L: 5.3, b: 0.76, g: 0.68 },
        { n: 20000, L: 4.9, b: 1.0, g: 0.95 }
      ];
      layers.forEach((cfg) => {
        const per = Math.round((cfg.n * K) / cfg.L);
        for (let li = 0; li < cfg.L; li++) {
          const dBase = (li + 0.42) / cfg.L;
          const count = Math.round(per * (0.5 + dBase * 1.25));
          const bandW = 0.06 + dBase * 0.18;
          for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            /* 斜向加权：菱形四角之间带最粗，读作放射；正上正下是尖，不加密 */
            const aw = 0.6 + 0.4 * Math.pow(Math.abs(Math.sin(2 * a)), 0.9);
            if (Math.random() > aw) continue;
            const rb = dBase / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
            const rr = rb * (1 + (Math.random() - 0.5) * bandW);
            const fade = 1 - dBase * 0.22;
            push(
              cx + Math.cos(a) * rr * R,
              cy + Math.sin(a) * rr * R,
              cfg.b * (0.55 + 0.45 * Math.random()) * fade,
              cfg.g * (0.7 + 0.3 * Math.random())
            );
          }
        }
      });

      /* 四条对角放射带：压过菱形框，画面才读作"向心汇聚" */
      const rays = Math.round(12000 * K);
      for (let i = 0; i < rays; i++) {
        const q = Math.floor(Math.random() * 4);
        const a = Math.PI / 4 + (q * Math.PI) / 2 + (Math.random() - 0.5) * 0.26;
        const d = 0.1 + Math.pow(Math.random(), 0.85) * 0.92;
        const rb = d / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
        const rr = rb * (1 + (Math.random() - 0.5) * 0.05);
        push(cx + Math.cos(a) * rr * R, cy + Math.sin(a) * rr * R, 0.34 + 0.5 * Math.random(), 0.36 + 0.34 * Math.random());
      }

      /* 层间散点：中心留白给标题 */
      const dust = Math.round(8000 * K);
      for (let i = 0; i < dust; i++) {
        const u = Math.random() * 2 - 1;
        const v = Math.random() * 2 - 1;
        const d = Math.abs(u) + Math.abs(v);
        if (d > 1) continue;
        if (d < 0.08 && Math.random() > 0.04) continue;
        push(cx + u * R, cy + v * R, 0.22 + 0.42 * Math.random(), 0.3 + 0.3 * Math.random());
      }
    }

    /* ---- 造型 2：星云（密度场，最接近参考站的"云"感） ---- */
    function shapeNebula() {
      /* 三种尺度的云絮叠加：大团铺底、中团给形、细丝提亮。
         中心留白给标题，外缘自然散掉，没有任何"边框"。 */
      const conf = [
        { n: 24000, sc: 1.7, th: 0.545, b: 0.4, g: 0.36, dr: 0.0 },
        { n: 28000, sc: 2.7, th: 0.565, b: 0.74, g: 0.68, dr: 1.7 },
        { n: 20000, sc: 4.6, th: 0.58, b: 1.0, g: 0.93, dr: 4.1 }
      ];
      conf.forEach((cfg) => {
        /* 固定投样数 + 密度接受，避免 while 反复重算 fbm。
           x 方向压扁 0.62、y 方向拉伸 1.45 → 云絮沿水平流动，不至于读成圆斑。 */
        const tries = Math.round(cfg.n * K * 6);
        for (let i = 0; i < tries; i++) {
          const u = Math.random() * 2 - 1;
          const v = Math.random() * 2 - 1;
          const rr = Math.hypot(u, v);
          if (rr > 1.02) continue;
          /* 中心留白 + 外缘渐隐，两侧都不要硬边 */
          const hole = smooth01((rr - 0.09) / 0.26);
          const edge = 1 - smooth01((rr - 0.58) / 0.42);
          const p = smooth01((fbm(u * cfg.sc * 0.62 + 11.3 + cfg.dr, v * cfg.sc * 1.45 + 5.7) - 0.5) / 0.18);
          /* 稠密处也有稀薄底噪：用"保留概率 + 亮度"两条曲线分档，
             而不是一刀切阈值 —— 阈值切出来的边缘一定是硬斑块。 */
          if (Math.random() > (0.4 + 0.6 * p) * hole * edge) continue;
          const br = 0.12 + 0.88 * p;
          push(cx + u * R, cy + v * R, cfg.b * br * (0.55 + 0.45 * Math.random()), cfg.g * (0.42 + 0.58 * br) * (0.7 + 0.3 * Math.random()));
        }
      });
      /* 亮星：少量白点压在云里，避免整片灰蓝没重点 */
      const stars = Math.round(2600 * K);
      for (let i = 0; i < stars; i++) {
        if (Math.random() > 0.45) continue;
        const a = Math.random() * Math.PI * 2;
        const rr = 0.16 + Math.pow(Math.random(), 0.7) * 0.78;
        push(cx + Math.cos(a) * rr * R, cy + Math.sin(a) * rr * R, 0.95, 1.0);
      }
    }

    /* ---- 造型 3：螺旋涡旋（向心汇聚，叙事最直接） ---- */
    function shapeSpiral() {
      const arms = 3;
      const total = Math.round(105000 * K);
      for (let i = 0; i < total; i++) {
        const arm = i % arms;
        const t = Math.pow(Math.random(), 0.55); /* 0 内 → 1 外 */
        const rr = 0.16 + t * 0.8;
        const base = arm * ((Math.PI * 2) / arms) + Math.log(rr / 0.16) * 2.2;
        /* 横向偏移走近似高斯：点往臂中心聚，边缘自然变薄，读成"带"而不是"线" */
        const sd = 0.09 + 0.42 * rr;
        const off = (Math.random() + Math.random() + Math.random() - 1.5) * sd;
        const core = Math.max(0, 1 - Math.abs(off) / (sd * 1.5));
        /* 沿臂断裂：云团感，不要等宽弧线 */
        const clump = 0.38 + 0.62 * fbm(t * 6.5 + arm * 3.7, off * 4.0 + 2.0 + arm);
        if (Math.random() > clump) continue;
        const lum = (0.26 + 0.74 * core) * (1 - 0.45 * t);
        push(
          cx + Math.cos(base + off) * rr * R,
          cy + Math.sin(base + off) * rr * R * 0.94,
          lum * (0.62 + 0.38 * Math.random()),
          lum * (0.72 + 0.28 * Math.random())
        );
      }
      /* 臂间薄雾，避免读成三根线 */
      const dust = Math.round(20000 * K);
      for (let i = 0; i < dust; i++) {
        const a = Math.random() * Math.PI * 2;
        const rr = 0.18 + Math.pow(Math.random(), 0.8) * 0.74;
        push(cx + Math.cos(a) * rr * R, cy + Math.sin(a) * rr * R * 0.94, 0.2 + 0.32 * Math.random(), 0.26 + 0.26 * Math.random());
      }
    }

    /* ---- 造型 4：倾斜轨道盘（数据在轨运行，圆形语言） ---- */
    function shapeHalo() {
      const rings = [
        { r: 0.34, sd: 0.03, b: 0.54, g: 0.5, n: 24000 },
        { r: 0.56, sd: 0.024, b: 0.92, g: 0.86, n: 30000 },
        { r: 0.76, sd: 0.04, b: 0.38, g: 0.32, n: 22000 }
      ];
      rings.forEach((rg) => {
        const cnt = Math.round(rg.n * K);
        for (let i = 0; i < cnt; i++) {
          const a = Math.random() * Math.PI * 2;
          /* 径向近似高斯：环带中间厚、两侧薄 */
          const dr = (Math.random() + Math.random() + Math.random() - 1.5) * rg.sd;
          const core = Math.max(0, 1 - Math.abs(dr) / (rg.sd * 1.5));
          /* 环上亮度分段，读出"在运转"的明暗节奏 */
          const seg = 0.35 + 0.65 * Math.pow(Math.abs(Math.sin(a * 2 + rg.r * 7)), 0.7);
          const rr = rg.r + dr;
          push(
            cx + Math.cos(a) * rr * R,
            cy + Math.sin(a) * rr * R * 0.66,
            rg.b * seg * (0.3 + 0.7 * core),
            rg.g * seg * (0.45 + 0.55 * core) * (0.7 + 0.3 * Math.random())
          );
        }
      });
      /* 盘面薄雾只铺外圈，环内保持干净 */
      const dust = Math.round(16000 * K);
      for (let i = 0; i < dust; i++) {
        const a = Math.random() * Math.PI * 2;
        const rr = 0.32 + Math.pow(Math.random(), 0.75) * 0.58;
        push(cx + Math.cos(a) * rr * R, cy + Math.sin(a) * rr * R * 0.66, 0.14 + 0.22 * Math.random(), 0.2 + 0.2 * Math.random());
      }
    }

    /* ---- 造型 5：菱形云带（保留现有骨架，把框线改成流动的光带） ---- */
    function shapeRibbon() {
      const layers = [
        { d: 0.32, b: 0.5, g: 0.46, n: 26000 },
        { d: 0.58, b: 0.86, g: 0.8, n: 32000 },
        { d: 0.82, b: 0.42, g: 0.38, n: 20000 }
      ];
      layers.forEach((cfg) => {
        const cnt = Math.round(cfg.n * K);
        for (let i = 0; i < cnt; i++) {
          const a = Math.random() * Math.PI * 2;
          /* 沿角度的低频噪声：把笔直的菱形边推成起伏的曲线 */
          const wob = (fbm(Math.cos(a) * 2.4 + 9.1, Math.sin(a) * 2.4 + 3.3) - 0.5) * 0.17;
          const d = cfg.d * (1 + wob);
          /* 带内横向偏移（近似高斯），带子中间厚两侧薄 */
          const sd = 0.03 + 0.055 * cfg.d;
          const dr = (Math.random() + Math.random() + Math.random() - 1.5) * sd;
          const core = Math.max(0, 1 - Math.abs(dr) / (sd * 1.5));
          /* 沿带断裂，避免读成一根等宽线 */
          const clump = 0.34 + 0.66 * fbm(a * 2.0 + cfg.d * 5.0, dr * 7.0 + 1.5);
          if (Math.random() > clump) continue;
          const rb = d / Math.max(0.22, Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
          push(
            cx + Math.cos(a) * rb * (1 + dr) * R,
            cy + Math.sin(a) * rb * (1 + dr) * R,
            cfg.b * (0.32 + 0.68 * core) * (0.7 + 0.3 * Math.random()),
            cfg.g * (0.4 + 0.6 * core) * (0.7 + 0.3 * Math.random())
          );
        }
      });
      /* 四角放射雾：菱形四尖方向补一点，收住"向心"的读法 */
      const dust = Math.round(14000 * K);
      for (let i = 0; i < dust; i++) {
        const q = Math.floor(Math.random() * 4);
        const a = Math.PI / 4 + (q * Math.PI) / 2 + (Math.random() - 0.5) * 0.42;
        const d = 0.12 + Math.pow(Math.random(), 0.8) * 0.86;
        const rb = d / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
        push(cx + Math.cos(a) * rb * R, cy + Math.sin(a) * rb * R, 0.22 + 0.36 * Math.random(), 0.26 + 0.26 * Math.random());
      }
    }

    /* ---- 造型 0：机构标志（红漆印章的点云版，v1.86 起为默认） ----
       点从 assets 侧烘焙好的位掩码来（tools/bake_logo_mask.py → js/logo_mask.js，
       508×512，逐行游程 + base64）。每个墨迹格按 3×3 覆盖率给亮度：
       格心给满、边缘给六成，边缘于是自然散开，不会读成"贴了一张黑白图"。
       尺寸/密度可用 ?ld=0.74&ln=0.70 现场调，调定后写回 LOGO 默认值。 */
    const _q = new URLSearchParams(location.search);
    const LOGO = {
      d: parseFloat(_q.get('ld')) || 0.62 /* 标志高度 = TH × d */,
      dens: parseFloat(_q.get('ln')) || 1.34 /* 每格粒子数（按覆盖率加权） */,
      jit: 0.55 /* 格内抖动（格宽的比例） */,
      dust: parseFloat(_q.get('dx')) || 0.078 /* 星尘密度：点 / 纹理像素 */,
      mote: parseFloat(_q.get('dm')) || 0.3 /* 星尘里"大颗粒"的占比 */
    };
    let MASK_CACHE = null;

    function logoMask() {
      if (MASK_CACHE) return MASK_CACHE;
      const M = window.LOGO_MASK;
      if (!M) return null;
      const raw = atob(M.data);
      const n = raw.length >> 1;
      const mask = new Uint8Array(M.w * M.h);
      let p = 0,
        on = 0;
      for (let i = 0; i < n; i++) {
        const L = raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8);
        if (on && L) mask.fill(1, p, p + L);
        p += L;
        on ^= 1;
      }
      /* 3×3 覆盖率 */
      const cov = new Float32Array(mask.length);
      for (let y = 0; y < M.h; y++) {
        for (let x = 0; x < M.w; x++) {
          const i = y * M.w + x;
          if (!mask[i]) continue;
          let s = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const yy = y + dy,
                xx = x + dx;
              if (yy >= 0 && yy < M.h && xx >= 0 && xx < M.w && mask[yy * M.w + xx]) s++;
            }
          }
          cov[i] = s / 9;
        }
      }
      MASK_CACHE = { w: M.w, h: M.h, mask: mask, cov: cov };
      return MASK_CACHE;
    }

    function shapeLogo() {
      const L = logoMask();
      if (!L) {
        shapeDiamond();
        return;
      } /* 掩码没加载就退回菱形 */
      /* 先按视口的实际取景宽度收一次尺寸：
         竖屏时纹理是按高度铺满的，纹理宽比视口宽 2 倍以上，
         只按 TH×d 给尺寸，印章左右会被裁掉（375 宽时直径 484 > 375）。
         这里用 rebuild() 里同一套 cover 公式，把"世界宽"折算回纹理像素。 */
      const _fh = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      const _fw = _fh * camera.aspect;
      const _cov = 1.05 * Math.max(_fw / TW, _fh / TH);
      const _dMax = Math.min(_fh * 0.8, _fw * 0.8) / _cov;
      const D = Math.min(TH * LOGO.d, _dMax);
      const sc = D / L.h;
      const w = L.w * sc,
        h = L.h * sc;
      const ox = cx - w / 2,
        oy = cy - h / 2;
      /* ---- 印章之外的星尘：一直铺到画面四角 ----
         v1.87：原来只在印章外缘留一圈 1.00~1.34 R 的薄雾，
         画面除标志之外是纯黑底，粒子的动效也就只在中景那一块。
         现在按**可见视口**（而不是整张纹理）撒点，铺满全屏：
           · 竖屏时纹理宽是视口的两倍，按纹理撒会让屏幕上的密度翻倍；
             按可见区撒，任何比例下屏幕上的星野密度都是同一档。
           · rr < 1（印章圆面之内）一粒不撒 —— 圆内是标志的负形
             （四处开口 + 内方框），填上就成了一枚实心圆。
           · 印章边缘 1.0 R 最密（原来那圈"托边"保留，标志不会像贴上去的），
             向外按高斯衰减并入远场。
           · 远场留三成底密度，再用低频噪声做疏密，读作星野而不是噪点毯。 */
      const visW = Math.min(TW, _fw / _cov);
      const visH = Math.min(TH, _fh / _cov);
      /* 撒点范围取可见区的 1.5 倍（可以超出纹理边界，push 用 free）：
         手势把整群放大 / 转一点，露出来的是"本来就在那儿的星尘"，
         而不是空黑边。密度仍按可见面积算，所以画面内的疏密不变。 */
      const MG = 1.5;
      const rectW = visW * MG,
        rectH = visH * MG;
      const vx0 = cx - rectW / 2,
        vy0 = cy - rectH / 2;
      const hw = Math.max(1, w / 2),
        hh = Math.max(1, h / 2);
      /* 密度 0.062 点/纹理像素 ≈ 屏幕 1 点 / 16 px²：比印章笔画稀一个量级，
         读到的是"整屏有粒子在动"而不是"整屏有噪点"。 */
      const dustN = Math.round(LOGO.dust * visW * visH);
      let made = 0,
        guard = 0;
      while (made < dustN && guard < dustN * 24) {
        guard++;
        const px = vx0 + Math.random() * rectW;
        const py = vy0 + Math.random() * rectH;
        const rr = Math.hypot((px - cx) / hw, (py - cy) / hh);
        if (rr < 1.0) continue;
        const near = Math.exp(-Math.pow((rr - 1.0) / 0.3, 2)); /* 托边：1.0 R 处最密 */
        const clump = 0.55 + 0.75 * fbm(px * 0.0032 + 3.1, py * 0.0042 + 7.7);
        const farDim = 1 - 0.2 * smooth01((rr - 1.7) / 1.7); /* 四角只轻压，保持铺满 */
        if (Math.random() > Math.min(1, near + 0.3 * clump * farDim)) continue;
        const k = Math.min(1, near);
        /* 星尘分三档，缺一档都会读成"一层均匀噪点"：
             · 亮星 1.2%：少量白色针尖，给深度参照；
             · 大颗粒 30%：grey 0.6~0.96，屏幕上 2~5 px —— 尺寸一大，
               深度呼吸（z 走 ±14）带来的径向漂移才看得出来，
               这一档是"整屏在动"的观感来源，亮度压到最低；
             · 细尘 剩下的：1~2 px 的底噪，负责把画面铺匀。 */
        const r1 = Math.random(),
          r2 = Math.random();
        const isStar = r2 < 0.012;
        const isMote = !isStar && r2 < 0.012 + LOGO.mote;
        let b, g;
        if (isStar) {
          b = 0.62 + 0.3 * r1;
          g = 0.86 + 0.14 * r1;
        } else if (isMote) {
          b = (0.05 + 0.09 * r1) * (0.6 + 0.55 * k);
          g = (0.74 + 0.32 * r1) * (0.9 + 0.24 * k);
        } else {
          b = (0.1 + 0.17 * r1) * (0.62 + 0.62 * k);
          g = (0.26 + 0.2 * r1) * (0.8 + 0.42 * k);
        }
        push(px, py, b, g, true, 1);
        made++;
      }

      for (let y = 0; y < L.h; y++) {
        const row = y * L.w;
        for (let x = 0; x < L.w; x++) {
          const i = row + x;
          if (!L.mask[i]) continue;
          const c = L.cov[i];
          /* 边缘格稀、内部格密：笔画中心是实的，边缘只剩零散颗粒 */
          const cnt = LOGO.dens * (0.5 + 0.7 * c);
          const k = Math.floor(cnt) + (Math.random() < cnt % 1 ? 1 : 0);
          for (let j = 0; j < k; j++) {
            push(
              ox + (x + Math.random()) * sc,
              oy + (y + Math.random()) * sc,
              0.34 + 0.66 * c * (0.82 + 0.18 * Math.random()),
              0.42 + 0.58 * c * (0.82 + 0.18 * Math.random())
            );
          }
        }
      }
    }

    const shapes = { logo: shapeLogo, diamond: shapeDiamond, nebula: shapeNebula, spiral: shapeSpiral, halo: shapeHalo, ribbon: shapeRibbon };
    (shapes[SHAPE] || shapeDiamond)();

    const g = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(1, 1);
    g.setIndex(base.index);
    g.setAttribute('position', base.attributes.position);
    g.setAttribute('uv', base.attributes.uv);
    g.setAttribute('offset', new THREE.InstancedBufferAttribute(new Float32Array(off), 3));
    g.setAttribute('angle', new THREE.InstancedBufferAttribute(new Float32Array(ang), 1));
    g.setAttribute('pindex', new THREE.InstancedBufferAttribute(new Float32Array(pix), 1));
    g.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(col), 3));
    g.setAttribute('aGrey', new THREE.InstancedBufferAttribute(new Float32Array(gry), 1));
    g.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(knd), 1));
    g.setAttribute('aHome', new THREE.InstancedBufferAttribute(new Float32Array(hom), 3));
    g.setAttribute('aDelay', new THREE.InstancedBufferAttribute(new Float32Array(dly), 1));
    g.instanceCount = n;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    return g;
  }

  /* ============================================================
     ② 着色器：与参考站同构
     ============================================================ */
  const VERT = `
    precision highp float;

    attribute vec3 offset;
    attribute float angle;
    attribute float pindex;
    attribute vec3 aColor;
    attribute float aGrey;
    attribute float aKind;       /* 0 = 标志粒子（参与聚散），1 = 星尘（一直漂） */
    attribute vec3 aHome;        /* 散态位置 */
    attribute float aDelay;      /* 聚散错峰，0..1 */

    uniform float uTime;
    uniform float uRandom;
    uniform float uDepth;
    uniform float uSize;
    uniform float uSpread;       /* 手势：整群径向收放，1.0 = 原样 */
    uniform float uScatter;      /* 四散：每颗向外飘的最大距离（纹理像素） */
    uniform float uScatterRate;  /* 四散：相位推进速度，越大散得越急 */
    uniform float uMorph;        /* 0 = 散在空间里漂，1 = 聚成标志 */
    uniform float uBurst;        /* 聚散过渡中段向外一顶的力度 */
    uniform vec2 uTextureSize;
    uniform vec3 uTrail[24];
    uniform float uTrailN;

    varying vec2 vUv;
    varying vec3 vColor;
    varying float vFade;         /* 飘出去时变淡，回落时复原 */
    varying float vShrink;       /* 飘出去时略缩，回来还原尺寸 */
    varying float vSoft;         /* 1 = 焦外光斑，片元里换成软边 */

    vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec2 mod289(vec2 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec3 permute(vec3 x){ return mod289(((x * 34.0) + 1.0) * x); }

    float snoise(vec2 v){
      const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                         -0.577350269189626, 0.024390243902439);
      vec2 i  = floor(v + dot(v, C.yy));
      vec2 x0 = v - i + dot(i, C.xx);
      vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod289(i);
      vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
      vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
      m = m * m; m = m * m;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
      vec3 gg;
      gg.x = a0.x * x0.x + h.x * x0.y;
      gg.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, gg);
    }

    float random(float n){ return fract(sin(n) * 43758.5453123); }

    void main(){
      vUv = uv;
      vColor = aColor;
      /* 散态少数大颗粒提亮一点，近处焦外才不是一团灰 */
      if (aKind < 0.5 && random(pindex * 41.7) > 0.88) vColor *= 1.35;

      vec2 puv = offset.xy / uTextureSize;
      float grey = aGrey;

      /* 平面内微抖动 */
      vec3 displaced = offset;
      displaced.xy += vec2(random(pindex) - 0.5, random(offset.x + pindex) - 0.5) * uRandom;

      /* 深度：呼吸 + 每颗自己的 z 抖动 */
      float rndz = random(pindex) + snoise(vec2(pindex * 0.1, uTime * 0.1));
      displaced.z += rndz * (random(pindex) * 2.0 * uDepth);

      /* 居中到原点 */
      displaced.xy -= uTextureSize * 0.5;

      /* 聚散：每颗按 aDelay 错峰推进，整片像是被吸进去 / 被吹散，
         而不是整块缩放。星尘恒为"已就位"，不参与。 */
      float mm = clamp((uMorph - aDelay * 0.42) / 0.58, 0.0, 1.0);
      mm = mm * mm * (3.0 - 2.0 * mm);
      if (aKind > 0.5) mm = 1.0;

      /* 散态：各自漂在空间里，带缓慢漂移和深度（近的更大更虚，读作景深） */
      vec3 home = aHome;
      home.xy += vec2(sin(uTime * 0.17 + aDelay * 12.0),
                      cos(uTime * 0.13 + aDelay * 7.0)) * 26.0;
      home.z += sin(uTime * 0.11 + aDelay * 9.0) * 60.0;
      if (aKind > 0.5) home = displaced;      /* 星尘用自己的位置 */

      vec3 pos = mix(home, displaced, mm);

      /* 过渡中段向外顶一下，形成加速度，不然只是线性插值、没有"炸" */
      float kick = 4.0 * mm * (1.0 - mm);
      vec2 odir = normalize(pos.xy + vec2(random(pindex * 3.7) - 0.5,
                                          random(pindex * 5.1) - 0.5) * 40.0);
      pos.xy += odir * kick * uBurst;

      displaced = pos;

      /* 手势开合：以画面中心为原点整群缩放。只对聚好的形态生效，
         散态时手势改去推拉整团（见 uSpread 的 mix），否则星野会一起缩。 */
      displaced.xy *= mix(1.0, uSpread, mm);

      /* 四散：每颗按自己的相位周期往外飘，飘到最远时最淡，再落回原位。
         整群同时缩放像"呼吸"，而每颗错相位才读成"一团粒子在散"。
         相位、方向、幅度都各带随机，避免整齐成环。 */
      float sph = fract(uTime * uScatterRate + random(pindex * 2.17));
      float puff = sin(sph * 3.14159265);
      puff *= puff;
      float sang = random(pindex * 5.31 + 0.7) * 6.2831853;
      float samt = uScatter * (0.30 + 0.70 * random(pindex * 9.13)) * puff * mm;
      /* 少量"远行者"：约 6% 的粒子飘到四倍远、途中淡到看不见，
         其余只在近处涌动 —— 全群小幅抖动读不出"散"这个动作。 */
      float isFar = step(random(pindex * 13.7), 0.06);
      float farT = isFar * (0.65 + 0.35 * random(pindex * 17.3));
      samt += uScatter * 4.2 * farT * puff * mm;
      displaced.xy += vec2(cos(sang), sin(sang)) * samt;
      /* 约 1.8% 的"焦外光斑"：又大又淡，散态里那几团虚影就是它们 */
      float bl = step(0.996, random(pindex * 53.1));
      float arnd = random(pindex * 29.3);
      /* 散态只留三分之一露头：密度降下来、颗粒才读得清，
         其余在聚拢过程中逐渐现身，顺带成了"粒子从暗处浮出"的层次。 */
      float vis = step(random(pindex * 7.9), mix(0.34, 1.0, mm));
      vFade = mix(0.34 + 0.60 * (1.0 - 0.45 * arnd),
                  (1.0 - 0.80 * puff) * (1.0 - 0.70 * farT * puff), mm) * vis;
      vFade *= mix(1.0 - 0.72 * bl, 1.0, mm);
      vShrink = mix(1.0, (1.0 - 0.35 * puff) * (1.0 - 0.30 * farT * puff), mm);

      /* 鼠标尾迹：离尾迹点越近，沿自身随机角度被推得越开，并推向镜头。
         用 uniform 数组在着色器里算距离场，比读一张 80×80 的 uv 贴图更稳，
         也不用每帧往纹理里画圆。 */
      float t = 0.0;
      for (int i = 0; i < 24; i++) {
        if (float(i) >= uTrailN) break;
        vec3 tp = uTrail[i];
        float d = length(puv - tp.xy);
        t = max(t, smoothstep(${TAIL_R.toFixed(2)}, 0.0, d) * tp.z);
      }
      displaced.z += t * -60.0 * rndz;
      displaced.x += cos(angle) * t * 60.0 * rndz;
      displaced.y += sin(angle) * t * 60.0 * rndz;

      /* 尺寸：随 uTime 脉动，亮度越高颗粒越大 */
      float psize = (snoise(vec2(uTime, pindex) * 0.5) + 2.0);
      psize *= max(grey, 0.2);
      /* 散态把颗粒大小与亮度都拉开三档：近处的虚、远处的小，
         才有焦外光斑的层次，不然整屏是一层同尺寸噪点。 */
      float fr = random(pindex * 23.7);
      psize *= uSize * vShrink
             * mix((0.55 + 3.60 * pow(fr, 2.6)) * (1.0 + 9.0 * bl), 1.20, mm);
      vSoft = bl;

      /* 面片贴在视空间，尺寸不随整片缩放变化 */
      vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
      mvPosition.xyz += position * psize;
      gl_Position = projectionMatrix * mvPosition;
    }
  `;

  const FRAG = `
    precision highp float;
    varying vec2 vUv;
    varying vec3 vColor;
    varying float vFade;
    varying float vSoft;
    uniform float uAlpha;
    void main(){
      float dist = 0.5 - distance(vUv, vec2(0.5));
      /* 普通颗粒：小圆点，边略硬；焦外光斑：整片渐变，边上留一圈更亮的环，
         读作虚焦而不是贴了一枚圆片。 */
      float hard = smoothstep(0.04, 0.26, dist);
      float soft = smoothstep(0.0, 0.50, dist);
      soft = pow(soft, 1.6) * 0.85 + smoothstep(0.28, 0.10, abs(dist - 0.26)) * 0.22;
      float t = mix(hard, soft, vSoft);
      if (t < 0.02) discard;
      gl_FragColor = vec4(vColor, t * uAlpha * vFade);
    }
  `;

  for (let i = 0; i < TAIL_KEEP; i++) trailUInit.push(new THREE.Vector3(0, 0, 0));

  /* ============================================================
     ②.5 国贸双塔点云（默认造型）
     ------------------------------------------------------------
     数据来自 08_三维展示模型 的 GLB：按三角形面积加权预采样 26 万点，
     每点 8 字节 —— 位置 Uint16×3（按包围盒归一化）+ 亮度 Uint8 +
     消散延迟 Uint8（255 = 残影，永不出发）。
     这样首页不必解析 3 MB 模型，也不依赖 GLTFLoader。
     ============================================================ */
  const TOWER = {
    url: 'assets/guomao_pts.bin',
    cycle: 12.8 /* 凝聚 2.6 → 停留 4.4 → 消散 4.2 → 余辉 1.6 */,
    dist: 318,
    size: 6.0,
    alpha: 0.4,
    /* A 塔 / B 塔 / 裙楼 的平面轴心，用来把"离轴向外"当法线 */
    axis: [
      [46.7, -3.3],
      [-46.7, -3.3],
      [0, -26.0]
    ],
    ready: false,
    started: false
  };
  let tower = null; /* { mesh, mat, spin } */
  let towerT = 0;

  const VERT_TOWER = `
    precision highp float;
    attribute float aLum;
    attribute float aDelay;

    uniform float uTime;
    uniform float uScatter;
    uniform float uSize;
    uniform float uDpr;
    uniform vec2 uAxis[3];
    uniform vec3 uTrail[24];
    uniform float uTrailN;

    varying vec3 vCol;
    varying float vA;

    void main(){
      /* 到最近轴心的水平方向当法线 */
      vec2 rad = vec2(0.0, 1.0);
      float best = 1.0e9;
      for (int i = 0; i < 3; i++) {
        vec2 dv = position.xz - uAxis[i];
        float l = dot(dv, dv);
        if (l < best) { best = l; rad = dv; }
      }
      float rl = length(rad);
      vec3 nrm = rl > 0.5 ? vec3(rad.x / rl, 0.0, rad.y / rl) : vec3(0.0, 1.0, 0.0);

      /* 错峰：delay 随高度递增，解体自下而上推 */
      float d = clamp((uScatter - aDelay * 0.86) / 0.18, 0.0, 1.0);
      float e = d * d * (3.0 - 2.0 * d);

      vec3 drift = nrm * (34.0 + 76.0 * fract(aDelay * 7.31))     /* 沿立面外扩 */
                 + vec3(0.0, 1.0, 0.0) * (58.0 + 118.0 * fract(aDelay * 3.17))
                 + vec3(sin(aLum * 26.0 + uTime * 0.45), 0.0,
                        cos(aLum * 19.0 + uTime * 0.38)) * 20.0;

      vec3 p = position + drift * e;

      /* 静止时的呼吸 */
      float idle = 1.0 - e;
      p += vec3(sin(uTime * 0.9 + aLum * 21.0),
                cos(uTime * 1.13 + aDelay * 17.0),
                sin(uTime * 0.77 + aLum * 13.0)) * 0.30 * idle;

      /* 鼠标尾迹：与程序化粒子同一套屏幕 uv 与 sin 包络。
         先把未推开的位置投影到屏幕，判定鼠标扫过哪一颗；
         再沿立面法线外扩 + 微微上抬 + 朝镜头推离，读作被拨开的星尘。 */
      vec4 mv0 = modelViewMatrix * vec4(p, 1.0);
      vec4 cl0 = projectionMatrix * mv0;
      vec2 suv = cl0.xy / max(1.0e-4, abs(cl0.w)) * 0.5 + 0.5;
      float tp = 0.0;
      for (int i = 0; i < 24; i++) {
        if (float(i) >= uTrailN) break;
        vec3 tv = uTrail[i];
        tp = max(tp, smoothstep(${TOWER_TAIL_R.toFixed(2)}, 0.0, length(suv - tv.xy)) * tv.z);
      }
      /* 位置哈希：同一点的幅度/切向始终一致，不随帧跳动；按位置连续分布，
         不按材质分档 —— 否则玻璃与铝框的位移差会露出台阶状边界。 */
      float rnd = fract(sin(dot(position.xz, vec2(12.9898, 78.233))
                            + position.y * 0.371) * 43758.5453);
      if (tp > 0.001) {
        vec3 toCam = normalize(cameraPosition - (modelMatrix * vec4(p, 1.0)).xyz);
        /* 方向 = 立面法线外扩 + 微上抬 + 朝镜头 + 一点切向随机。
           少了切向，两侧会整片沿法线平移，读成"鼓包"而不是"散开"。 */
        vec3 tang = normalize(cross(nrm, vec3(0.0, 1.0, 0.0)) + vec3(0.0013, 0.0, 0.0));
        float ra = fract(rnd * 7.31 + aDelay * 13.7) - 0.5;
        vec3 dir = normalize(nrm * 0.45 + vec3(0.0, 0.28, 0.0) + toCam * 0.38 + tang * ra * 1.30);
        p += dir * (6.0 + 14.0 * rnd) * tp * (1.0 - 0.45 * e);
      }

      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;

      float tw = 0.55 + 0.45 * sin(uTime * (0.7 + rnd * 1.4) + rnd * 12.56);
      float size = uSize * (0.62 + 0.62 * rnd) * (0.72 + 0.38 * tw);
      size *= 1.0 + 0.95 * tp;   /* 推开后粒径涨、亮度不涨：散开是一片雾，不是一圈亮壳 */
      gl_PointSize = size * uDpr * (150.0 / max(1.0, -mv.z));

      /* 材质亮度 → 冷色阶：白铝亮、玻璃暗，立面竖缝与窗带就分得开 */
      vCol = vec3(0.07 + 0.52 * aLum, 0.20 + 0.62 * aLum, 0.66 + 0.32 * aLum);
      vA = (1.0 - smoothstep(0.42, 0.96, d)) * (0.55 + 0.45 * tw) * (1.0 + 0.12 * tp);
    }
  `;

  const FRAG_TOWER = `
    precision highp float;
    varying vec3 vCol;
    varying float vA;
    uniform float uAlpha;
    void main(){
      vec2 q = gl_PointCoord - 0.5;
      float r = length(q);
      if (r > 0.5) discard;
      float a = smoothstep(0.5, 0.02, r);
      a *= a;                        /* 中间实、边缘软：叠加后才有体积 */
      gl_FragColor = vec4(vCol, a * vA * uAlpha);
    }
  `;

  /* ------------------------------------------------------------
     ②.6 地面粒子：给楼铺一层会流动的数据地坪
     ------------------------------------------------------------
     楼体单独站在黑底上会"浮空"——没有地平参照，看不出它压在哪里。
     低机位（俯角十几度）下只铺散点会被压成一条线，所以地面必须有
     "经纬结构"，透视才能读成一块平面：
       ① 地坪散点：半径走指数分布 → 屏幕上密度均匀，越远越淡
       ② 放射线：52 条径向线，向灭点汇聚，是最强的"平面"线索
       ③ 同心刻度环：14 道，压出横向弧线，与放射线交叉成网格
       ④ 外扩波：同相位的一圈点一起向外推，读作"地表在传数据"
       ⑤ 楼脚接地：沿裙楼底面轮廓外扩 26 m 的亮边，交代楼压在地面上
     五层共用一次 draw call。楼体占地内不铺点：加法混合 + 关深度测试，
     铺了会从楼里透出来。
     ============================================================ */
  const AMB = {
    n: 150000,
    size: 3.4,
    color: new THREE.Color(0x4aa0e0),
    alpha: 0.34,
    R0: 8 /* 地坪内半径：必须贴到原点，否则楼底正中是空洞 */,
    R1: 1650 /* 外半径：铺到地平线，别看出一圈盘沿 */,
    RAILS: 64 /* 放射线条数 */,
    RINGS: [96, 150, 220] /* 只留三道极淡的环做刻度，多了会连成盘沿 */
  };
  /* 裙楼底面轮廓（世界坐标） */
  const FOOT = { hx: 62, hz: 52, cz: -26 };
  let amb = null;

  const VERT_AMB = `
    precision highp float;
    attribute float aKind;      /* 0 散点 / 1 波 / 2 接地 / 3 放射线 / 4 刻度环 */
    attribute float aSeed;
    attribute float aAngle;
    attribute float aRadius;
    attribute float aY;
    attribute float aSize;
    attribute float aSpin;
    attribute float aLum;

    uniform float uTime;
    uniform float uSize;
    uniform float uDpr;

    varying float vA;

    void main(){
      float ang = aAngle + uTime * aSpin;
      float r = aRadius;
      float y = aY;
      float a = 1.0;

      if (aKind < 0.5) {
        /* 散点：极缓起伏 + 各自明灭，一层安静的数据面 */
        y += sin(r * 0.030 - uTime * 0.50) * 1.4
           + sin(ang * 2.0 + r * 0.016) * 0.9;
        a = 0.82 + 0.18 * sin(uTime * 0.62 + aSeed * 6.283);
      } else if (aKind < 1.5) {
        /* 外扩波：同 seed 的一圈点同相位，从楼脚向外推，两端淡出 */
        float t = fract(aSeed + uTime * 0.048);
        r = 30.0 + t * 600.0;
        y = 1.0 + aLum * 2.6;
        ang = aAngle + uTime * 0.012;
        a = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.62, 1.0, t));
        a *= 0.60 + 0.90 * t;                  /* 外扩补亮，环才不散 */
        /* 按角度切成三段：整圈连续会读成"盘子边缘"，断开才像扫描波 */
        a *= 0.30 + 0.70 * pow(abs(sin(ang * 1.5 + uTime * 0.25 + aSeed * 6.283)), 0.8);
      } else if (aKind < 2.5) {
        /* 楼脚接地：贴着楼脚微微呼吸 */
        y += 0.5 + aLum * 2.0;
        a = 0.72 + 0.28 * sin(uTime * 1.05 + aSeed * 12.0);
      } else if (aKind < 3.5) {
        /* 放射线：沿线有一道明暗波向外跑，读作"数据沿网格外传" */
        y += 0.6;
        a = 0.78 + 0.22 * sin(r * 0.021 - uTime * 0.85 + aSeed * 0.6);
      } else {
        /* 刻度环：极慢自转，整圈亮度轻微起伏 */
        y += 0.5;
        a = 0.86 + 0.14 * sin(ang * 2.0 - uTime * 0.45 + aSeed);
      }

      /* 地面不压扁、不倾斜：必须和楼脚处在同一个 y=0 平面上 */
      vec3 p = vec3(cos(ang) * r, y, sin(ang) * r);

      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      /* 相机背后 / 贴脸的点直接裁掉，否则投影翻折会在画面里留下乱点 */
      if (mv.z > -10.0) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        vA = 0.0;
        return;
      }
      gl_Position = projectionMatrix * mv;
      float k = clamp(420.0 / max(1.0, -mv.z), 0.85, 1.70);
      gl_PointSize = max(1.0, uSize * aSize * uDpr * k);

      vA = a * aLum;
    }
  `;

  const FRAG_AMB = `
    precision highp float;
    varying float vA;
    uniform vec3 uColor;
    uniform float uAlpha;
    void main(){
      vec2 q = gl_PointCoord - 0.5;
      float r = length(q);
      if (r > 0.5) discard;
      /* 实心 + 柔边：渐变到 0 的圆平均透光只有三成，铺地面会灰得看不见 */
      float a = smoothstep(0.5, 0.34, r);
      gl_FragColor = vec4(uColor, a * vA * uAlpha);
    }
  `;

  function buildAmbient() {
    const N = AMB.n;
    const kind = new Float32Array(N);
    const seed = new Float32Array(N);
    const ang = new Float32Array(N);
    const rad = new Float32Array(N);
    const yy = new Float32Array(N);
    const sz = new Float32Array(N);
    const spin = new Float32Array(N);
    const lum = new Float32Array(N);
    const P = new Float32Array(N * 3);

    const { hx, hz, cz } = FOOT;
    const R0 = AMB.R0,
      R1 = AMB.R1;
    /* 楼体占地：只清楼体正下方（内缩 12 m），外侧 20 m 平滑渐入。
       早前按"外放 6 m"硬剔除，楼脚外侧会被切出一块方形黑洞。 */
    const footK = (x, z) => {
      const d = Math.min(hx - Math.abs(x), hz - Math.abs(z - cz)); /* >0 在楼底 */
      return 0.82 + 0.18 * smooth01(-d / 26); /* 楼底留 82%，别在楼脚挖出黑洞 */
    };
    /* 远场先渐暗、留 15% 底光，最后 80 m 内快速收掉：
       既不出硬边，也让地平线处留一条淡光带，地面才读成"铺到天边"。 */
    const fallOf = (r) => ((1 - smooth01((r - 200) / 700)) * 0.75 + 0.25) * (1 - smooth01((r - 1300) / 250));

    let i = 0;

    /* ① 散点：r 走指数分布 → 屏幕上密度均匀（近处世界间距小、远处大）。
       亮度乘一层低频噪声，地面才有"数据区块"的疏密，而不是一张均匀灰毯。 */
    const netEnd = Math.round(N * 0.45);
    for (; i < netEnd; i++) {
      const u = Math.pow(Math.random(), 0.84);
      const r = R0 * Math.pow(R1 / R0, u);
      const a0 = Math.random() * Math.PI * 2;
      const x = Math.cos(a0) * r,
        z = Math.sin(a0) * r;

      kind[i] = 0;
      seed[i] = Math.random();
      ang[i] = a0;
      rad[i] = r;
      yy[i] = 0;
      sz[i] = 0.55 + Math.random() * 0.85;
      spin[i] = 0;
      const clump = 0.3 + 0.7 * fbm(x * 0.0075 + 3.1, z * 0.0075 - 1.7);
      lum[i] = (0.26 + 0.4 * clump) * (0.22 + 0.78 * fallOf(r)) * footK(x, z);
    }

    /* ② 放射线：每条线沿半径按指数分布取点，角度只给 ±0.003 抖动，
       点仍落在一条直线上，透视才读得出"向灭点汇聚"。 */
    const railEnd = Math.round(N * 0.66);
    const perRail = Math.round((railEnd - i) / AMB.RAILS);
    for (let k = 0; k < AMB.RAILS; k++) {
      const a0 = (k / AMB.RAILS) * Math.PI * 2 + 0.013;
      for (let j = 0; j < perRail && i < railEnd; j++, i++) {
        const u = Math.pow(Math.random(), 0.95);
        const r = R0 * Math.pow(R1 / R0, u);
        const aa = a0 + (Math.random() - 0.5) * 0.006;
        const x = Math.cos(aa) * r,
          z = Math.sin(aa) * r;

        kind[i] = 3;
        seed[i] = Math.random();
        ang[i] = aa;
        rad[i] = r;
        yy[i] = 0;
        sz[i] = 0.55 + Math.random() * 0.7;
        spin[i] = 0;
        lum[i] = 0.34 * (0.3 + 0.7 * fallOf(r)) * (0.8 + 0.2 * Math.random()) * footK(x, z);
      }
    }

    /* ③ 刻度环：每环点数正比于周长，屏幕上疏密一致 */
    const ringEnd = Math.round(N * 0.7);
    const ringPer = ringEnd - i;
    let ringLeft = ringPer;
    AMB.RINGS.forEach((rr, ri) => {
      const left = AMB.RINGS.length - ri;
      const cnt = Math.round(ringLeft / left);
      for (let j = 0; j < cnt && i < ringEnd; j++, i++) {
        ringLeft--;
        const a0 = Math.random() * Math.PI * 2;
        const rj = rr + (Math.random() - 0.5) * 1.4;
        const x = Math.cos(a0) * rj,
          z = Math.sin(a0) * rj;

        kind[i] = 4;
        seed[i] = Math.random();
        ang[i] = a0;
        rad[i] = rj;
        yy[i] = 0;
        sz[i] = 0.42 + Math.random() * 0.5;
        spin[i] = 0.0025;
        lum[i] = 0.09 * (0.3 + 0.7 * fallOf(rr)) * footK(x, z);
      }
    });
    /* 配额没吃完的补成刻度环，别留空点 */
    for (; i < ringEnd; i++) {
      const rr = AMB.RINGS[AMB.RINGS.length - 1];
      const a0 = Math.random() * Math.PI * 2;
      kind[i] = 4;
      seed[i] = Math.random();
      ang[i] = a0;
      rad[i] = rr * (0.6 + Math.random() * 0.4);
      yy[i] = 0;
      sz[i] = 0.5;
      spin[i] = 0.0025;
      lum[i] = 0.12;
    }

    /* ④ 外扩波：7 道，相位错开 */
    const waveEnd = Math.round(N * 0.85);
    for (; i < waveEnd; i++) {
      kind[i] = 1;
      seed[i] = Math.floor(Math.random() * 5) / 5 + Math.random() * 0.002;
      ang[i] = Math.random() * Math.PI * 2;
      rad[i] = 0;
      yy[i] = 1.0;
      sz[i] = 0.65 + Math.random() * 0.95;
      spin[i] = 0;
      lum[i] = 0.2 + Math.random() * 0.2;
    }

    /* ⑤ 楼脚接地：沿裙楼底面四条边向外 0~26 m，越外越淡。
       这一层是"落地"的关键——楼和地面之间有了明确的压接。 */
    for (; i < N; i++) {
      const side = Math.floor(Math.random() * 4);
      const e = Math.random() * 2 - 1;
      const d = 0.4 + Math.pow(Math.random(), 1.75) * 11;
      let x, z;
      if (side === 0) {
        x = e * hx;
        z = cz - hz - d;
      } /* 后 */ else if (side === 1) {
        x = e * hx;
        z = cz + hz + d;
      } /* 前 */ else if (side === 2) {
        x = -hx - d;
        z = cz + e * hz;
      } /* 左 */ else {
        x = hx + d;
        z = cz + e * hz;
      } /* 右 */

      kind[i] = 2;
      seed[i] = Math.random();
      ang[i] = Math.atan2(z, x); /* 与 cos/sin 反推回 (x, z)，必须成对 */
      rad[i] = Math.hypot(x, z);
      yy[i] = 0;
      sz[i] = 0.6 + Math.random() * 0.8;
      spin[i] = 0;
      lum[i] = (0.26 - 0.16 * (d / 11)) * (0.55 + 0.45 * Math.random());
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); /* 位置全在着色器算 */
    g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.setAttribute('aAngle', new THREE.BufferAttribute(ang, 1));
    g.setAttribute('aRadius', new THREE.BufferAttribute(rad, 1));
    g.setAttribute('aY', new THREE.BufferAttribute(yy, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    g.setAttribute('aSpin', new THREE.BufferAttribute(spin, 1));
    g.setAttribute('aLum', new THREE.BufferAttribute(lum, 1));

    const m = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: AMB.size },
        uDpr: { value: dpr },
        uAlpha: { value: 0 },
        uColor: { value: AMB.color }
      },
      vertexShader: VERT_AMB,
      fragmentShader: FRAG_AMB,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    return { mesh: p, mat: m };
  }

  function buildTower(buf) {
    const hdr = new Float32Array(buf, 0, 6);
    const n = new Uint32Array(buf, 24, 1)[0];
    const u16 = new Uint16Array(buf, 28, n * 3);
    const lum = new Uint8Array(buf, 28 + n * 6, n);
    const dly = new Uint8Array(buf, 28 + n * 7, n);

    const minX = hdr[0],
      minY = hdr[1],
      minZ = hdr[2];
    const sx = hdr[3],
      sy = hdr[4],
      sz = hdr[5];
    const cx = minX + sx / 2,
      cz = minZ + sz / 2;

    const P = new Float32Array(n * 3);
    const L = new Float32Array(n);
    const D = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      P[i * 3] = minX + (u16[i * 3] / 65535) * sx - cx;
      P[i * 3 + 1] = (u16[i * 3 + 1] / 65535) * sy; /* 楼底落在 y=0 */
      P[i * 3 + 2] = minZ + (u16[i * 3 + 2] / 65535) * sz - cz;
      L[i] = lum[i] / 255;
      D[i] = dly[i] === 255 ? 1.45 : (dly[i] / 254) * 0.98; /* 255 → 残影 */
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('aLum', new THREE.BufferAttribute(L, 1));
    g.setAttribute('aDelay', new THREE.BufferAttribute(D, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, sy * 0.5, 0), sy);

    const m = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScatter: { value: 1 },
        uSize: { value: TOWER.size },
        uDpr: { value: dpr },
        uAlpha: { value: 0 },
        uAxis: { value: TOWER.axis.map((a) => new THREE.Vector2(a[0], a[1])) },
        uTrail: { value: trailU },
        uTrailN: { value: 0 }
      },
      vertexShader: VERT_TOWER,
      fragmentShader: FRAG_TOWER,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    return { mesh: p, mat: m, spin: 0 };
  }

  function loadTower() {
    fetch(TOWER.url, { cache: 'force-cache' })
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.arrayBuffer();
      })
      .then((buf) => {
        tower = buildTower(buf);
        scene.add(tower.mesh);
        amb = buildAmbient();
        scene.add(amb.mesh);
        /* 减动效模式下不跑主循环，这里补上静止态的亮度，否则首页是全黑 */
        if (reduce) {
          tower.mat.uniforms.uScatter.value = 0;
          tower.mat.uniforms.uAlpha.value = TOWER.alpha;
          amb.mat.uniforms.uAlpha.value = AMB.alpha;
        }
        if (mesh) {
          mesh.visible = false;
        }
        TOWER.ready = true;
        applyCam();
        renderer.render(scene, camera);
      })
      .catch((err) => {
        console.warn('[home] 双塔点云未载入，退回程序化造型：', err && err.message);
      });
  }

  /* 相机取景：点云模式用竖构图，程序化造型维持原来的满铺做法 */
  function applyCam() {
    if (!camera) return;
    if (TOWER.ready) {
      camera.fov = 40;
      /* 竖屏：水平视场只有约 19°，按"要装下 195 世界单位宽"反算距离，
         否则双塔必然贴边被裁。横屏仍用基准距离。 */
      const a = Math.max(0.35, camera.aspect);
      const narrow = a < 1;
      const halfH = Math.tan((camera.fov * Math.PI) / 360);
      const d = narrow ? Math.max(TOWER.dist, (195 * 0.5) / (halfH * a)) : TOWER.dist;
      /* 3/4 视角：双塔露出两个立面，形体才立得住；纯正面会读成两片薄板。
         竖屏收窄横向偏移，避免斜投影把塔身推出画面。 */
      camera.position.set((narrow ? 0.3 : 0.55) * d, narrow ? 196 : 150, (narrow ? 0.95 : 0.83) * d);
      camera.lookAt(0, 84, 0);
    } else {
      camera.fov = 50;
      camera.position.set(0, 0, 180);
      camera.rotation.set(0, 0, 0);
    }
    camera.updateProjectionMatrix();
  }

  /* 消散时间轴：凝聚 → 停留 → 自下而上化灰 → 余辉 */
  const towerEase = (t) => t * t * (3 - 2 * t);
  function towerState(t) {
    const p = t % TOWER.cycle;
    /* 凝聚段留 0.30 的底光：回到首页的第一帧不至于是全黑 */
    if (p < 2.6) return { scatter: 1 - towerEase(p / 2.6), alpha: Math.min(1, 0.3 + (p / 2.6) * 1.4) };
    if (p < 7.0) return { scatter: 0, alpha: 1 };
    if (p < 11.2) {
      const k = (p - 7.0) / 4.2;
      return { scatter: towerEase(k), alpha: 1 - 0.55 * k };
    }
    return { scatter: 1, alpha: 0.45 * (1 - (p - 11.2) / 1.6) };
  }

  /* ============================================================
     ③ 初始化
     ============================================================ */
  function initGL() {
    renderer = new THREE.WebGLRenderer({
      canvas: cv,
      alpha: true,
      antialias: false,
      stencil: false,
      powerPreference: 'high-performance'
    });
    /* v5：画布改为全透明，透出 CSS 深紫渐变底（原 0x070415 不透明黑） */
    renderer.setClearColor(0x000000, 0);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(50, 1, 0.1, 10000);
    camera.position.z = 180;

    mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uRandom: { value: U_RANDOM * TUNE.rand },
        uDepth: { value: 0 },
        uSize: { value: U_SIZE * TUNE.size },
        uSpread: { value: 1 },
        uScatter: { value: SCATTER },
        uScatterRate: { value: SCATTER_RATE },
        uMorph: { value: 0 },
        uBurst: { value: 46 },
        uTextureSize: { value: new THREE.Vector2(TW, TH) },
        uTrail: { value: trailU },
        uTrailN: { value: 0 },
        uAlpha: { value: 0.92 }
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false
    });
  }

  function rebuild() {
    if (!renderer) return;
    /* 双塔模式不铺程序化粒子面：只等点云载入，避免菱形星带透在楼后 */
    if (USE_TOWER) {
      if (TOWER.ready) applyCam();
      return;
    }
    if (mesh) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh = null;
    }
    const geo = buildField();
    mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    mat.uniforms.uTextureSize.value.set(TW, TH);

    /* 覆盖式缩放：视锥尺寸 / 纹理尺寸，再留 5% 余量。
       这一步是"两侧不留空"的关键 —— 按视口比例算，而不是写死放大倍数。 */
    const fh = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    const fw = fh * camera.aspect;
    cover = 1.05 * Math.max(fw / TW, fh / TH);
    mesh.scale.set(cover, cover, 1);
  }

  function resize() {
    if (!renderer) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth || window.innerWidth;
    H = cv.clientHeight || window.innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    if (tower) tower.mat.uniforms.uDpr.value = dpr;
    if (amb) amb.mat.uniforms.uDpr.value = dpr;
    rebuild();
    renderer.render(scene, camera);
  }

  /* ============================================================
     ④ 尾迹：照参考站 drawTail 逐行搬
     ============================================================ */
  function pushTail(u, v) {
    const now = performance.now();
    if (now - lastPush < 16) return;
    lastPush = now;
    let force = 0;
    if (lastUV) {
      const dx = lastUV.u - u,
        dy = lastUV.v - v;
      force = Math.min(10000 * (dx * dx + dy * dy), 1);
    }
    tail.push({ x: u, y: v, age: 0, force: force });
    lastUV = { u: u, v: v };
    if (tail.length > 160) tail.shift();
  }

  function updateTrail() {
    if (!trailU) return;
    /* 年龄推进、到期剔除 */
    for (let i = tail.length - 1; i >= 0; i--) {
      if (++tail[i].age > TAIL_AGE) tail.splice(i, 1);
    }
    /* 取最近 TAIL_KEEP 个点，按参考站的 sin 包络算强度：
       前 30% 寿命淡入、后 70% 淡出，再乘上移动速度（force） */
    const start = Math.max(0, tail.length - TAIL_KEEP);
    let n = 0;
    for (let i = start; i < tail.length; i++) {
      const p = tail[i];
      const a = p.age / TAIL_AGE;
      const k = a < 0.3 ? Math.sin((a / 0.3) * (Math.PI / 2)) : Math.sin(((1 - a) / 0.7) * (Math.PI / 2));
      trailU[n].set(p.x, p.y, k * p.force);
      n++;
    }
    mat.uniforms.uTrailN.value = n;
    if (tower) tower.mat.uniforms.uTrailN.value = n;
    for (let i = n; i < TAIL_KEEP; i++) trailU[i].set(0, 0, 0);
  }

  /* ============================================================
     ⑤ 深度呼吸：10.5 s 一轮（与参考站 timeline 同节奏）
     ============================================================ */
  const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const easeInOut = (t) => (t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2);

  function depthAt(sec) {
    const p = sec % CYCLE;
    if (p < 1.5) return DEPTH_MAX * easeOutExpo(p / 1.5); /* 炸开 */
    if (p < 6.5) return DEPTH_MAX; /* 停 5 s */
    if (p < 9.0) return DEPTH_MAX * (1 - easeInOut((p - 6.5) / 2.5)); /* 收平 */
    return 0; /* 歇 1.5 s */
  }

  /* ============================================================
     ⑤.5 手势：摄像头 → 粒子群（js/hand.js）
     ------------------------------------------------------------
       palm  档（五指张开 / 握拳）：open 0→1 控制整群径向收放
       point 档（只伸食指）      ：rot 左右 → 绕 Y 旋转
                                  dolly 远/近 → 整体推近 / 拉远
     hand.js 已经按检测频率（24 Hz）做过一次 EMA，这里再按渲染帧率
     做一次更慢的弹簧：24 Hz 的台阶落在 60 Hz 的画面上是看得见的。
     ============================================================ */
  const ges = { spread: 1, yaw: 0, zoom: 1, burst: 0, on: false };
  const ease = (dt, tau) => 1 - Math.exp(-dt / tau);
  let morphCur = 1; /* 聚散进度，手势接管时缓到 1 */
  /* 点击接管聚散（v3.1）：
       以前点击只是把 time 归零、重放一次自动节拍，点一下看不出"我想要什么"。
       现在第一次点击把粒子散开、第二次点击收回标志，之后每次点击来回切。
       点过之后局部让位给点击，但闲置 IDLE_RESUME 秒后交回自动节拍 ——
       展示现场没人操作时画面不能死。 */
  let manual = false; /* 是否已由点击接管 */
  let manualTarget = 1; /* 手动态的目标：1 聚成标志 / 0 散开 */
  const MANUAL_TAU = 0.26; /* 手动态的收敛时常数（秒），约 1 s 落定 */
  const IDLE_RESUME = 3.0; /* 点完没人理，闲着 3 s 就把节拍交回自动 */
  let idleSince = 0; /* 最后一次点击的时刻（用 time 记，秒） */
  let autoShift = 3.2 * (MORPH_CYCLE / 11); /* 自动节拍的相位偏移，交回时可重排 */

  /* 交回自动节拍：把相位对齐到当前画面再接管，
     否则自动循环会从任意相位插进来，看着像"自己突然跳一下"。 */
  function handBack() {
    const k = MORPH_CYCLE / 11;
    /* 聚着 → 从"停"段起步（先停一会儿再散）；散着 → 从 0 相位起步（先漂再聚） */
    autoShift = (morphCur > 0.5 ? 3.2 * k : 0) - time;
    manual = false;
  }

  function stepGesture(dt) {
    const H = window.HAND;
    const live = !!(H && H.live && H.live());
    ges.on = live;
    let tS = 1,
      tY = 0,
      tZ = 1,
      tB = 0;
    if (live) {
      const st = H.state;
      if (st.mode === 'point') {
        tY = st.rot * 0.26; /* ±15°，再大标志就转过侧边了 */
        tZ = 1 + st.dolly * 0.13; /* 0.87 ~ 1.13，静止时正好 1 */
      } else {
        /* 张开 = 炸开：整群略放大 + 每颗向外飞（uScatter 见下）；
           握拳 = 收紧：不再缩身（保持 1.0，用户要求最小态就是这个大小），
           只把粒子雾收薄一层，笔画变清亮 —— "紧"来自雾的收拢，不是缩小。 */
        /* 平方曲线：半张时几乎不放大，只有接近全张开才撑开 —— 避免"稍微一张手图形就变大" */
        tS = 1.0 + 0.34 * st.open * st.open; /* 1.00（握拳）~ 1.34（张开） */
        tB = st.open; /* 0..1，直接驱动四散幅度 */
      }
    }
    ges.spread += (tS - ges.spread) * ease(dt, 0.11);
    ges.yaw += (tY - ges.yaw) * ease(dt, 0.14);
    ges.zoom += (tZ - ges.zoom) * ease(dt, 0.13);
    ges.burst += (tB - ges.burst) * ease(dt, 0.15);
  }

  /* ============================================================
     ⑥ 主循环
     ============================================================ */
  function frame() {
    if (!running) return;
    raf = requestAnimationFrame(frame);

    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;

    cur.x += (tgt.x - cur.x) * ROT_SPEED;
    cur.y += (tgt.y - cur.y) * ROT_SPEED;

    if (TOWER.ready && tower) {
      /* 双塔：极慢自转 + 鼠标横向牵引，星尘自下而上解体后重聚 */
      towerT += dt;
      const st = towerState(towerT);
      tower.mat.uniforms.uTime.value = towerT;
      tower.mat.uniforms.uScatter.value = st.scatter;
      tower.mat.uniforms.uAlpha.value = TOWER.alpha * st.alpha;
      tower.spin += dt * 0.05;
      tower.mesh.rotation.y = tower.spin + cur.y;
      if (amb) {
        amb.mat.uniforms.uTime.value = towerT;
        /* 楼体化灰时氛围层只压暗到 0.45，不完全跟着消失 —— 场地仍在 */
        amb.mat.uniforms.uAlpha.value = AMB.alpha * (0.45 + 0.55 * st.alpha);
      }
      updateTrail();
    } else if (mat) {
      stepGesture(dt);
      mat.uniforms.uSpread.value = ges.spread;
      /* 四散的"呼吸"：整片在 1.40~1.80 倍幅度间慢慢起伏（约 13 秒一轮），
         于是既有一颗粒一颗粒错峰飘散的细动，又有整团忽散忽聚的大动。
         整体抬高到 28~36px：聚到最紧时笔画也要留一层雾，不能收到发锐 ——
         这是用户以截图认定的"最小聚拢"，比它更紧都不行。 */
      mat.uniforms.uScatter.value = ges.on
        ? /* 手势接管时：握拳 ≈ 32px（与默认聚拢态同一个观感，不再更紧），
           张开 ≈ 440px（飞出标志之外，读作炸开而不是"撑大发虚"）。 */
          SCATTER * (1.6 + 20.4 * Math.pow(ges.burst, 1.8))
        : SCATTER * (1.6 - 0.2 * Math.cos(time * 0.48));
      /* 主循环（11 s，对齐参考站的"聚—停—散—漂"节奏）：
           0.0 ~ 1.6   漂：粒子散在空间里
           1.6 ~ 3.2   聚：被吸成标志
           3.2 ~ 6.4   停：标志在位，只有微粒涌动
           6.4 ~ 8.2   散：向外炸开、淡出
           8.2 ~ 11.0  漂：余下的时间继续漂，等下个循环 */
      /* 手势接管时把标志固定在聚好的一态：用户要控的是这个图形，
         不能一边控一边看着它炸散。二者用弹簧接上，不会硬跳。 */
      {
        const gesOn = ges.on;
        /* 点击后闲置满 3 s：交回自动节拍（相位对齐，见 handBack） */
        if (manual && !gesOn && time - idleSince > IDLE_RESUME) handBack();
        const autoTgt = morphAt(time + autoShift);
        /* 手动态：直接跟点击给的目标；而且收敛得慢一点（tau 0.26 s），
           让"散开 / 聚合"读成一次动作，而不是啪一下换了一张图。 */
        const tgt = gesOn ? 1 : manual ? manualTarget : autoTgt;
        morphCur += (tgt - morphCur) * ease(dt, gesOn ? 0.22 : manual ? MANUAL_TAU : 0.06);
        mat.uniforms.uMorph.value = morphCur;
      }
      if (mesh) {
        mesh.rotation.x = cur.x;
        mesh.rotation.y = cur.y + ges.yaw;
        mesh.scale.set(cover * ges.zoom, cover * ges.zoom, 1);
      }
      mat.uniforms.uTime.value += dt;
      mat.uniforms.uDepth.value = depthAt(time) * TUNE.depth;
      updateTrail();
    }

    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    if (reduce) {
      renderer.render(scene, camera);
      return;
    }
    running = true;
    clock.getDelta();
    frame();
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  /* ============================================================
     ⑦ 交互
     ============================================================ */
  window.addEventListener(
    'mousemove',
    (e) => {
      if (!visible) return;
      ndc.x = (e.clientX / W) * 2 - 1;
      ndc.y = -((e.clientY / H) * 2 - 1);
      tgt.y = ndc.x / ROT_FACTOR;
      tgt.x = -ndc.y / ROT_FACTOR;
      pushTail(e.clientX / W, 1 - e.clientY / H);
    },
    { passive: true }
  );

  window.addEventListener(
    'touchmove',
    (e) => {
      if (!visible) return;
      const t = e.touches[0];
      if (!t) return;
      ndc.x = (t.clientX / W) * 2 - 1;
      ndc.y = -((t.clientY / H) * 2 - 1);
      tgt.y = ndc.x / ROT_FACTOR;
      tgt.x = -ndc.y / ROT_FACTOR;
      pushTail(t.clientX / W, 1 - t.clientY / H);
    },
    { passive: true }
  );

  let rsTimer = 0;
  window.addEventListener(
    'resize',
    () => {
      if (!visible) return;
      clearTimeout(rsTimer);
      rsTimer = setTimeout(resize, 180);
    },
    { passive: true }
  );

  /* ---- 手势开关：摄像头只在用户点开时启动，离开首页自动关 ---- */
  const gestBtn = el('hmGest');
  const gestMsg = el('hmGestMsg');
  const gestTip = el('hmGestTip');
  const camBox = el('hmCam');
  let gestTimer = 0,
    tipTimer = 0;

  function syncGest() {
    const H = window.HAND;
    const on = !!(H && H.state && H.state.active);
    const busy = !!(H && H.state && H.state.status === 'loading');
    if (gestBtn) {
      gestBtn.classList.toggle('is-on', on);
      gestBtn.classList.toggle('is-busy', busy);
      gestBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      const lab = el('hmGestLabel');
      const st = (H && H.state && H.state.status) || 'idle';
      const bad = st === 'denied' || st === 'error' || st === 'insecure' || st === 'unsupported';
      if (lab) lab.textContent = on ? '手势控制 · 开' : busy ? '正在启动…' : bad ? '重试手势控制' : '手势控制';
    }
    if (camBox) camBox.classList.toggle('is-on', on);
    /* 说明只在刚打开时露一下，认出手之后就收 */
    if (gestTip && (!on || (H && H.state.present))) gestTip.classList.remove('is-on');
    if (gestMsg) {
      const m = (H && H.state && H.state.msg) || '';
      gestMsg.textContent = m;
      gestMsg.classList.toggle('is-on', !!m);
    }
  }

  if (gestBtn) {
    gestBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const H = window.HAND;
      if (!H) return;
      if (gestBtn.classList.contains('is-busy')) return;
      gestBtn.classList.add('is-busy');
      const wasOn = H.state.active;
      const ok = await H.toggle();
      /* v2.10：首页开的手势要能带进内页——把意图同步给 js/gest.js，
         否则离场时这里会关摄像头，内页又得重新点一次。 */
      if (window.GEST) {
        if (ok && !wasOn) window.GEST.adopt();
        else if (!ok && wasOn) window.GEST.release();
      }
      syncGest();
      if (ok && !wasOn) {
        if (gestMsg) gestMsg.classList.remove('is-on');
        if (gestTip) gestTip.classList.add('is-on');
        clearTimeout(tipTimer);
        tipTimer = setTimeout(() => gestTip && gestTip.classList.remove('is-on'), 9000);
      } else if (gestTip) {
        gestTip.classList.remove('is-on');
      }
    });
  }

  /* 进入：整屏淡出推近，再切到全流程介绍 */
  /* 单页版没有下一站，点击改成"聚散开关"：
       第一下散开 → 第二下收回标志 → 之后每下切换一次。
       判定用当前画面（morphCur），而不是上一次点击的意图，
       这样在自动节拍中途点下去也不会出现"点两下都没反应"。 */
  function into() {
    if (leaving) return;
    leaving = true;
    setTimeout(function () {
      leaving = false;
    }, 320);

    manualTarget = morphCur > 0.5 ? 0 : 1;
    manual = true;
    idleSince = time; /* 重置闲置计时：再闲 3 s 才交回自动 */
    tail.length = 0;
    lastUV = null;
    if (mat) {
      /* 散开时向外顶得狠一些（读作"炸"），收回时收着点，避免聚的过程也被推出去 */
      mat.uniforms.uBurst.value = manualTarget ? 30 : 62;
      /* 相位错开一点，否则整片会像一块板子一起平移 */
      mat.uniforms.uTime.value += 0.37;
    }
  }
  hm.addEventListener('click', into);
  /* 预览窗只做显示，点它不该进站 */
  if (camBox) camBox.addEventListener('click', (e) => e.stopPropagation());

  /* ============================================================
     ⑧ 对外
     ============================================================ */
  let shown = null,
    built = false;
  function show(on) {
    if (on === shown) return;
    shown = on;
    visible = on;
    if (on) {
      if (!built) {
        try {
          initGL();
          built = true;
        } catch (err) {
          console.warn('[home] WebGL 不可用，退回静态底。', err);
          return;
        }
      }
      resize();
      time = 0; /* 每次回首页都重放一次深度炸开 */
      towerT = 0; /* 双塔每次回首页也重放一次凝聚 */
      if (USE_TOWER && !TOWER.started) {
        TOWER.started = true;
        loadTower();
      }
      tail.length = 0;
      lastUV = null;
      tgt.x = tgt.y = cur.x = cur.y = 0;
      start();
      syncGest();
      if (!gestTimer) gestTimer = setInterval(syncGest, 400);
    } else {
      stop();
      if (gestTimer) {
        clearInterval(gestTimer);
        gestTimer = 0;
      }
      /* 离开首页就把摄像头关掉：不需要一直占着。
         v2.09：手势改成全局能力（内页也用），用户开着的时候不关，
         由 js/gest.js 接着用同一路摄像头。 */
      if (window.HAND && window.HAND.state.active && !(window.GEST && window.GEST.wants())) {
        window.HAND.stop();
        syncGest();
      }
    }
  }
  window.HOME = {
    show,
    /* 调试用：冻结动画后手动出一帧，便于单独验证鼠标交互（不影响正常流程） */
    _dbg: {
      stop,
      step: () => {
        if (mat) {
          updateTrail();
          renderer.render(scene, camera);
        }
      },
      uniforms: () => (mat ? mat.uniforms : null),
      mat: () => mat,
      tower: () => tower,
      amb: () => amb,
      tail: () => tail,
      ges: () => ges
    }
  };
})();

export {};
