#!/usr/bin/env python3
"""
标题：      ui_audit.py
功能：      阶段 E UI 全页审查采集：ts_admin 登录后遍历管理端 36 个页面 + 门户 11 个页面，1440×900 视口截图 + 整页截图，
            并采集量化指标：字号分布（<12 / 12 / 13 / 14 / 15-19 / ≥20 的可见文本元素数、最小 / 最大字号、正文主字号众数）、
            页面可滚动性（document 与 .app-main 的 scrollHeight / clientHeight、是否存在 overflow:hidden 且内容被裁的容器）、
            横向溢出、主内容区左右留白、首屏卡片数。输出 shots/ui-audit/*.png 与 shots/ui-audit/metrics.json。
说明：      用法 `python3 ui_audit.py [--base http://localhost:5177]`；只读，不改数据。供架构师人工逐页审图 + 指标筛查。
当前版本：   1.0
创建信息：   AI研发（架构师） 2026-12-14
修改记录：   2026-12-14 架构师 R8 收尾：cut 检测排除 -webkit-line-clamp 设计性省略（E-P03 / S-P12 obj-card__desc 误报）
"""
import argparse, json, os, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(__file__))
import e2e_golden_sample as g

SHOTS = os.path.join(os.path.dirname(__file__), 'shots', 'ui-audit')  # main() 按 --out 覆盖

ADMIN = [
    ('space-admin/workbench', 'S-P01 工作台'),
    ('space-admin/space/overview', 'S-P02 子空间总览'),
    ('space-admin/space/apply', 'S-P03 空间创建申请'),
    ('space-admin/space/portal-config', 'S-P04 门户配置'),
    ('space-admin/space/space-news', 'S-P04b 子空间新闻'),
    ('space-admin/space/operation-center', 'S-P05 子空间运营中心'),
    ('space-admin/shelf/manage', 'S-P07 上架管理'),
    ('space-admin/reslib/resource', 'S-P08 数据资源目录'),
    ('space-admin/reslib/product', 'S-P10 数据产品目录'),
    ('space-admin/reslib/solution', 'S-P12 场景解决方案'),
    ('space-admin/eco/entry', 'S-P14 入驻与资质审核'),
    ('space-admin/eco/partner', 'S-P16 伙伴档案'),
    ('space-admin/eco/capability', 'S-P17 生态能力目录'),
    ('space-admin/eco/partner-manage', 'S-P18 伙伴管理'),
    ('space-admin/eco/message', 'S-P19 消息中心'),
    ('space-admin/eco/task', 'S-P20 任务协同'),
    ('space-admin/analysis/cockpit', 'S-P21 生态经营总览'),
    ('space-admin/analysis/topic', 'S-P22 深度专题分析'),
    ('space-admin/analysis/scale', 'S-P23 规模与增长'),
    ('space-admin/analysis/report', 'S-P24 报告中心'),
    ('eco-admin/workbench', 'E-P01 工作台'),
    ('eco-admin/task/my', 'E-P00 我的任务'),
    ('eco-admin/demand/library', 'E-P02 需求库'),
    ('eco-admin/demand/market', 'E-P03 需求超市'),
    ('eco-admin/demand/insight', 'E-P04 需求洞察'),
    ('eco-admin/demand/customer', 'E-P05 客户需求画像'),
    ('eco-admin/support/capability', 'E-P06 能力资源库'),
    ('eco-admin/support/knowledge', 'E-P07 知识体系支撑'),
    ('eco-admin/crm/clue', 'E-P10 线索管理'),
    ('eco-admin/crm/opportunity', 'E-P11 商机管理'),
    ('eco-admin/crm/performance', 'E-P12 业绩分析'),
    ('eco-admin/crm/dashboard', 'E-P13 多维分析看板'),
    ('eco-admin/crm/project', 'E-P14 项目管理'),
    ('eco-admin/crm/acceptance', 'E-P15 交付与结项'),
    ('eco-admin/crm/project-stat', 'E-P16 项目统计'),
]
PORTAL = [
    ('space/fin/home', 'W-首页'), ('space/fin/trade', 'W-交易大厅'), ('space/fin/trade/product/63001', 'W-产品详情'),
    ('space/fin/trade/resource/62001', 'W-资源详情'), ('space/fin/demand', 'W-需求大厅'), ('space/fin/demand/110001', 'W-需求详情'), ('space/fin/merchant', 'W-数商大厅'),
    ('space/fin/news', 'W-新闻中心'), ('space/fin/news/160001', 'W-新闻详情'), ('space/fin/about', 'W-空间介绍'), ('space/fin/join', 'W-入驻申请'),
]

METRIC_JS = r"""
() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const textEls = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; const seen = new Set();
  while ((n = walker.nextNode())) {
    const t = n.textContent.trim(); if (!t) continue;
    const el = n.parentElement; if (!el || seen.has(el) || !vis(el)) continue;
    if (el.closest('script,style,.el-icon,svg,.el-select-dropdown,.el-popper')) continue;
    seen.add(el);
    const fs = parseFloat(getComputedStyle(el).fontSize);
    textEls.push({ fs, tag: el.tagName, cls: (el.className && el.className.baseVal === undefined ? el.className : '').toString().slice(0, 60), txt: t.slice(0, 30) });
  }
  const buckets = { lt12: 0, f12: 0, f13: 0, f14: 0, f15_19: 0, ge20: 0 };
  const hist = {};
  for (const e of textEls) {
    const f = Math.round(e.fs);
    hist[f] = (hist[f] || 0) + 1;
    if (f < 12) buckets.lt12++; else if (f === 12) buckets.f12++; else if (f === 13) buckets.f13++; else if (f === 14) buckets.f14++; else if (f < 20) buckets.f15_19++; else buckets.ge20++;
  }
  const mode = Object.entries(hist).sort((a, b) => b[1] - a[1])[0];
  const small = textEls.filter(e => e.fs < 12).slice(0, 8);
  const big = textEls.filter(e => e.fs >= 22).slice(0, 8);
  const main = document.querySelector('.app-main') || document.querySelector('.space-portal') || document.body;
  const de = document.scrollingElement;
  const cut = [];
  for (const el of document.querySelectorAll('.app-main *')) {
    const cs = getComputedStyle(el);
    // 收尾：-webkit-line-clamp 为设计性多行省略（obj-card__desc 等），不计入“被裁容器”
    const clamped = cs.webkitLineClamp && cs.webkitLineClamp !== 'none';
    if (!clamped && (cs.overflowY === 'hidden') && el.scrollHeight > el.clientHeight + 8 && el.clientHeight > 40 && vis(el) && !el.closest('.el-table, .el-scrollbar, .el-carousel, canvas, .el-tabs__nav-wrap, .el-select, .el-input')) {
      cut.push({ cls: (el.className || '').toString().slice(0, 80), sh: el.scrollHeight, ch: el.clientHeight });
      if (cut.length >= 6) break;
    }
  }
  const scrollers = [];
  for (const el of document.querySelectorAll('.app-main *')) {
    const cs = getComputedStyle(el);
    if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 8 && vis(el) && !el.closest('.el-table, .el-select, .el-scrollbar')) {
      scrollers.push({ cls: (el.className || '').toString().slice(0, 80), sh: el.scrollHeight, ch: el.clientHeight });
      if (scrollers.length >= 4) break;
    }
  }
  const content = document.querySelector('.ts-page, .list-page, .space-portal .sp-container, .space-portal');
  const cr = content ? content.getBoundingClientRect() : null;
  return {
    textCount: textEls.length, buckets, hist, modeFs: mode ? +mode[0] : null, minFs: Math.min(...textEls.map(e => e.fs)), maxFs: Math.max(...textEls.map(e => e.fs)),
    small, big,
    docScroll: { sh: de.scrollHeight, ch: de.clientHeight },
    mainScroll: { sh: main.scrollHeight, ch: main.clientHeight, oy: getComputedStyle(main).overflowY },
    hOverflow: de.scrollWidth > de.clientWidth + 2,
    cutContainers: cut, innerScrollers: scrollers,
    contentRect: cr ? { left: Math.round(cr.left), right: Math.round(window.innerWidth - cr.right), width: Math.round(cr.width), height: Math.round(cr.height) } : null,
    cards: document.querySelectorAll('.ts-card, .el-card, .stat-card, .obj-card, .sp-card').length,
    tables: document.querySelectorAll('.el-table').length,
    title: document.title
  };
}
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--redis-pwd', default='CHANGE_ME_PASSWORD')
    ap.add_argument('--only', default='')
    ap.add_argument('--vw', type=int, default=1440)
    ap.add_argument('--vh', type=int, default=900)
    ap.add_argument('--out', default='ui-audit')
    a = ap.parse_args()
    global SHOTS
    SHOTS = os.path.join(os.path.dirname(__file__), 'shots', a.out)
    os.makedirs(SHOTS, exist_ok=True)
    out = []
    with sync_playwright() as p:
        br = p.chromium.launch()
        ctx = br.new_context(viewport={'width': a.vw, 'height': a.vh}, locale='zh-CN', device_scale_factor=1)
        page = ctx.new_page()
        errs = []
        page.on('console', lambda m: errs.append(f'{m.type}: {m.text[:160]}') if m.type == 'error' else None)
        g.login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        page.evaluate("localStorage.setItem('ts-current-space-id', '1001')")
        for path, name in ADMIN + PORTAL:
            if a.only and a.only not in name and a.only not in path:
                continue
            errs.clear()
            t0 = time.time()
            try:
                page.goto(f'{a.base}/{path}', wait_until='networkidle', timeout=40000)
            except Exception as e:
                page.goto(f'{a.base}/{path}'); page.wait_for_timeout(4000)
            page.wait_for_timeout(1800)
            slug = name.split(' ')[0].replace('/', '_')
            page.screenshot(path=os.path.join(SHOTS, f'{slug}_view.png'))
            page.screenshot(path=os.path.join(SHOTS, f'{slug}_full.png'), full_page=True)
            try:
                m = page.evaluate(METRIC_JS)
            except Exception as e:
                m = {'error': str(e)[:200]}
            m.update({'path': path, 'name': name, 'ms': int((time.time() - t0) * 1000), 'consoleErrors': errs[:5]})
            out.append(m)
            b = m.get('buckets', {})
            print(f"{name:<22} mode={m.get('modeFs')} min={m.get('minFs')} max={m.get('maxFs')} <12:{b.get('lt12')} 12:{b.get('f12')} 13:{b.get('f13')} 14:{b.get('f14')} ≥20:{b.get('ge20')} | doc {m.get('docScroll',{}).get('sh')}/{m.get('docScroll',{}).get('ch')} main {m.get('mainScroll',{}).get('sh')}/{m.get('mainScroll',{}).get('ch')} {m.get('mainScroll',{}).get('oy')} | cut={len(m.get('cutContainers',[]))} hov={m.get('hOverflow')} | err={len(errs)}")
        br.close()
    with open(os.path.join(SHOTS, 'metrics.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('written', len(out), 'pages →', SHOTS)


if __name__ == '__main__':
    main()
