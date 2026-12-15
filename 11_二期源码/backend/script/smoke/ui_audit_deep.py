#!/usr/bin/env python3
"""
标题：      ui_audit_deep.py
功能：      UI 深度审查采集（二级 / 三级视图 + 全部弹窗）：在 ui_audit.py 一级页面基础上，对每个页面自动枚举触发器
            （页头 / 工具栏按钮、表格行操作按钮（按文本去重）、Tab / 快捷 Tab、卡片、「更多」下拉项），逐个点击并识别打开的内容：
            el-dialog / el-drawer / el-message-box（弹窗类）、同页二级详情视图（@back 模式）、二级路由（URL 变化）。
            对每个打开的视图：整屏截图（弹窗高于视口时再加整页截图）+ 采集量化指标（字号分布、弹窗尺寸 / 是否超出视口 /
            body 是否内滚、表单 label 对齐等），再对视图内部的 Tab 与按钮点一层（三级弹窗），然后关闭 / 返回。
            二级路由加入队列作为新页面继续深挖。跳过会直接改数据的按钮（发布 / 下线 / 置顶 / 启用 / 保存 / 提交 / 确定等），
            删除类确认框只截图后点取消。输出 shots/ui-audit-deep/*.png + metrics_deep.json + 一行一视图的 log。
说明：      用法 `python3 ui_audit_deep.py [--base http://localhost:5177] [--only S-P07] [--vw 1440 --vh 900]`。
            只读意图，但部分"详情 / 编辑"弹窗打开即请求接口；不会点确认。供架构师人工逐图审查。
当前版本：   1.0
创建信息：   AI研发（架构师） 2026-12-14
修改记录：   -
"""
import argparse, json, os, re, sys, time, hashlib
from playwright.sync_api import sync_playwright, Error as PWError
sys.path.insert(0, os.path.dirname(__file__))
import e2e_golden_sample as g
import ui_audit as base

SHOTS = os.path.join(os.path.dirname(__file__), 'shots', 'ui-audit-deep')

# 直接改数据 / 无 UI / 导航到外部 的按钮文本：不点击
SKIP_TXT = re.compile(r'^(查询|搜索|重置|导出.*|下载|刷新.*|全部已读|发布|下线|上线|置顶|取消置顶|启用|停用|认领|释放|重试|取消|手动重算|应用筛选|'
                      r'生成分析|立即刷新|预览门户效果|访问门户.*|官网|进入.*|退出|登出|确定|保存.*|提交.*|上移|下移|前往|返回.*|上一页|下一页|'
                      r'确认.*|同意|通过|立即订购|生成|已读|标记已读|复制.*|打印|我的申请|仅看.*|只看.*|全部|Top ?\d+|近 ?\d+ ?天|今日|本周|本月|本季|本年|自定义|'
                      r'环比|同比|列表|看板|表格|卡片|换一批|收起|展开|更多筛选)$')
# 弹窗 / 详情内部不再点的按钮
SKIP_INNER = re.compile(r'^(取消|关闭|确定|确认.*|保存.*|提交.*|返回.*|删除|发布|下线|上传.*|选择文件|重新上传|移除|清空|重置|查询|搜索|下载|导出.*)$')
EXCLUDE_CLOSEST = ('.el-pagination,.el-select,.el-input,.el-date-editor,.el-upload,.el-checkbox,.el-switch,.el-color-picker,'
                   '.ql-toolbar,.el-table__header,.ts-filter,.el-radio-group,.el-input-number,.el-cascader,.space-portal__header,'
                   '.space-portal__footer,.sp-footer,.el-carousel,.el-breadcrumb,.navbar,.sidebar-container,.tags-view-container,'
                   '.el-dialog,.el-drawer,.el-message-box,.el-popper')

TRIGGER_JS = r"""
(args) => {
  const [rootSel, excl, inner] = args;
  const root = document.querySelector(rootSel); if (!root) return [];
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.pointerEvents !== 'none'; };
  const out = []; const seen = new Set();
  const push = (el, kind, txt) => {
    txt = (txt || '').replace(/\s+/g, ' ').trim().slice(0, 24);
    if (!txt) return;
    const key = kind + ':' + txt;
    if (seen.has(key)) return; seen.add(key);
    el.setAttribute('data-ua', key);
    out.push({ kind, txt, key });
  };
  // 1) Tabs / segmented / quick radio-buttons
  for (const el of root.querySelectorAll('.el-tabs__item:not(.is-active), .el-segmented__item:not(.is-selected), .el-radio-button:not(.is-active) .el-radio-button__inner')) {
    if (!vis(el)) continue; if (!inner && el.closest(excl)) continue;
    push(el, 'tab', el.textContent);
  }
  // 2) buttons / links
  for (const el of root.querySelectorAll('button, a.el-link, .el-link, .ts-ops a, td a, .ts-quick-card, .obj-card, .sol-card, .sp-obj-card, .sp-card, .sp-card-grid > *, .sp-news-card, .sp-sol-card, .sp-partner-card, .sp-policy-item, .sp-home [class*="card"]:not([class*="__"]), [class*="-card"] [class*="__link"]')) {
    if (!vis(el)) continue;
    if (!inner && el.closest(excl)) continue;
    if (el.closest('.el-tabs__nav, .el-radio-button, .el-segmented')) continue;
    if (el.matches('.el-dialog__headerbtn, .el-drawer__close-btn, .el-message-box__headerbtn, .el-tag__close, .el-select__caret')) continue;
    if (el.disabled || el.classList.contains('is-disabled') || el.getAttribute('aria-disabled') === 'true') continue;
    let txt = el.textContent;
    const isCard = /card/.test(el.className) && !el.matches('button, a');
    if (isCard) { const t = el.querySelector('h3,h4,.obj-card__title,.sol-card__title,.sp-obj-card__title,[class*="__title"],[class*="__name"],[class*="-title"],strong'); txt = 'card ' + (t ? t.textContent : txt).trim().slice(0, 16); }
    push(el, isCard ? 'card' : 'btn', txt);
  }
  // 3) dropdowns
  for (const el of root.querySelectorAll('.el-dropdown')) {
    if (!vis(el)) continue; if (!inner && el.closest(excl)) continue;
    push(el, 'dd', (el.textContent || '更多').trim().slice(0, 12) || '更多');
  }
  return out;
}
"""

OVERLAY_JS = r"""
() => {
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
  const pick = (sel, titleSel, bodySel) => [...document.querySelectorAll(sel)].filter(vis).map(d => {
    const r = d.getBoundingClientRect(); const b = d.querySelector(bodySel); const t = d.querySelector(titleSel);
    const br = b ? b.getBoundingClientRect() : null; const bcs = b ? getComputedStyle(b) : null;
    d.setAttribute('data-ua-ov', '1');
    return { title: t ? t.textContent.trim().slice(0, 30) : '', cls: d.className.toString().slice(0, 80),
      rect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
      overVp: r.bottom > innerHeight + 1 || r.top < -1, bodyScroll: b ? { sh: b.scrollHeight, ch: b.clientHeight, oy: bcs.overflowY, h: Math.round(br.height) } : null,
      hasFooter: !!d.querySelector('.el-dialog__footer, .el-drawer__footer, .el-message-box__btns') };
  });
  return { dialogs: pick('.el-dialog', '.el-dialog__title', '.el-dialog__body'), drawers: pick('.el-drawer', '.el-drawer__title', '.el-drawer__body'),
           boxes: pick('.el-message-box', '.el-message-box__title', '.el-message-box__content'),
           popovers: [...document.querySelectorAll('.el-popper.el-popover, .el-popper.el-dropdown__popper')].filter(vis).length };
}
"""

OV_METRIC_JS = r"""
(sel) => {
  const root = [...document.querySelectorAll(sel)].pop(); if (!root) return null;
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const hist = {}; let min = 99, max = 0, n = 0; const small = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let t; const seen = new Set();
  while ((t = walker.nextNode())) { const s = t.textContent.trim(); if (!s) continue; const el = t.parentElement; if (!el || seen.has(el) || !vis(el)) continue; seen.add(el);
    const fs = parseFloat(getComputedStyle(el).fontSize); const f = Math.round(fs); hist[f] = (hist[f] || 0) + 1; n++; if (fs < min) min = fs; if (fs > max) max = fs; if (fs < 12 && small.length < 6) small.push(s.slice(0, 16)); }
  const mode = Object.entries(hist).sort((a, b) => b[1] - a[1])[0];
  const labels = [...root.querySelectorAll('.el-form-item__label')].filter(vis);
  const lw = new Set(labels.map(l => Math.round(l.getBoundingClientRect().width)));
  const labelPos = labels.length ? (getComputedStyle(root.querySelector('.el-form') || root).getPropertyValue('--el-form-label-position') || (root.querySelector('.el-form--label-top') ? 'top' : 'side')) : null;
  const cut = [];
  for (const el of root.querySelectorAll('*')) { const cs = getComputedStyle(el); if (cs.overflowY === 'hidden' && el.scrollHeight > el.clientHeight + 8 && el.clientHeight > 30 && vis(el) && !el.closest('.el-table,.el-scrollbar,.el-select,.el-input,.el-tabs__nav-wrap,canvas')) { cut.push({ cls: (el.className || '').toString().slice(0, 60), sh: el.scrollHeight, ch: el.clientHeight }); if (cut.length >= 4) break; } }
  const r = root.getBoundingClientRect();
  return { textCount: n, hist, modeFs: mode ? +mode[0] : null, minFs: min, maxFs: max, small, labels: labels.length, labelWidths: [...lw].slice(0, 5), labelPos, cut,
    rect: { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(innerHeight - r.bottom) },
    tables: root.querySelectorAll('.el-table').length, tabs: root.querySelectorAll('.el-tabs__item').length, buttons: root.querySelectorAll('.el-button').length,
    descItems: root.querySelectorAll('.ts-desc__item, .el-descriptions__cell').length };
}
"""

MAIN_SIG_JS = r"""() => { const m = document.querySelector('.app-main') || document.querySelector('.space-portal__main') || document.body; return (location.pathname + '|' + m.innerText.replace(/\s+/g,' ').slice(0, 400)); }"""


def slug(s):
    return re.sub(r'[^\w\u4e00-\u9fa5-]+', '_', s).strip('_')[:40]


def norm_route(path):
    return re.sub(r'/\d+', '/:id', path.split('?')[0])


class Deep:
    def __init__(self, page, ctx, a):
        self.page, self.ctx, self.a = page, ctx, a
        self.out = []
        self.seen_routes = set()
        self.queue = []
        self.count = 0
        ctx.on('page', self._on_new_page)

    def _on_new_page(self, p):
        try:
            p.wait_for_load_state(timeout=5000)
            url = p.url
            self.log(f'    [newtab] {url}')
            self.out.append({'kind': 'newtab', 'url': url})
            p.close()
        except Exception:
            try: p.close()
            except Exception: pass

    def log(self, s):
        print(s, flush=True)

    def shot(self, name, full=False):
        self.count += 1
        fn = f'{self.count:03d}_{slug(name)}.png'
        try:
            self.page.screenshot(path=os.path.join(SHOTS, fn), full_page=full)
        except Exception as e:
            self.log(f'    shot fail {e}')
        return fn

    def overlays(self):
        try:
            return self.page.evaluate(OVERLAY_JS)
        except Exception:
            return {'dialogs': [], 'drawers': [], 'boxes': [], 'popovers': 0}

    def top_overlay(self, ov):
        if ov['boxes']: return 'box', ov['boxes'][-1], '.el-message-box'
        if ov['drawers'] and ov['dialogs']:
            # 最后出现的在上面：按 DOM 顺序无法判断，取 z-index 近似——简单取 dialog 优先（dialog 多为 drawer 内二级）
            return 'dialog', ov['dialogs'][-1], '.el-dialog'
        if ov['dialogs']: return 'dialog', ov['dialogs'][-1], '.el-dialog'
        if ov['drawers']: return 'drawer', ov['drawers'][-1], '.el-drawer'
        return None, None, None

    def n_ov(self, ov=None):
        ov = ov or self.overlays()
        return len(ov['dialogs']) + len(ov['drawers']) + len(ov['boxes'])

    def close_top(self):
        """关闭最上层弹窗；返回是否成功"""
        for attempt in range(4):
            ov = self.overlays(); kind, info, sel = self.top_overlay(ov)
            if not kind: return True
            before = self.n_ov(ov)
            try:
                if kind == 'box':
                    btns = self.page.locator('.el-message-box:visible .el-message-box__btns .el-button')
                    cancel = self.page.locator('.el-message-box:visible .el-message-box__btns .el-button:not(.el-button--primary)')
                    if cancel.count(): cancel.last.click(timeout=2000)
                    elif self.page.locator('.el-message-box:visible .el-message-box__headerbtn').count(): self.page.locator('.el-message-box:visible .el-message-box__headerbtn').last.click(timeout=2000)
                    else: self.page.keyboard.press('Escape')
                else:
                    if attempt == 0:
                        self.page.keyboard.press('Escape')
                    else:
                        hb = self.page.locator(f'{sel}:visible .el-dialog__headerbtn, {sel}:visible .el-drawer__close-btn')
                        if hb.count(): hb.last.click(timeout=2000, force=True)
                        else:
                            cb = self.page.locator(f'{sel}:visible .el-button:has-text("取消"), {sel}:visible .el-button:has-text("关闭"), {sel}:visible .el-button:has-text("返回")')
                            if cb.count(): cb.last.click(timeout=2000, force=True)
                            else: self.page.keyboard.press('Escape')
            except Exception:
                pass
            self.page.wait_for_timeout(500)
            now = self.n_ov()
            if now == 0: return True
            if now < before: return True  # 关掉了一层
        return self.n_ov() == 0

    def close_all(self):
        for _ in range(5):
            if self.n_ov() == 0: return True
            self.close_top()
        return self.n_ov() == 0

    def capture_overlay(self, ctx_name, trig, depth):
        """截图 + 指标；返回 record"""
        ov = self.overlays(); kind, info, sel = self.top_overlay(ov)
        if not kind: return None
        self.page.wait_for_timeout(600)
        title = info.get('title') or ''
        name = f'{ctx_name}__{trig}__{kind}_{title}'
        fn = self.shot(name)
        rec = {'ctx': ctx_name, 'trigger': trig, 'kind': kind, 'title': title, 'depth': depth, 'shot': fn, 'info': info}
        try:
            rec['metric'] = self.page.evaluate(OV_METRIC_JS, sel)
        except Exception as e:
            rec['metric'] = {'error': str(e)[:100]}
        m = rec.get('metric') or {}
        bs = info.get('bodyScroll') or {}
        flag = []
        if info.get('overVp'): flag.append('OVER_VIEWPORT')
        if bs and bs.get('sh', 0) > bs.get('ch', 0) + 8 and bs.get('oy') == 'hidden': flag.append('BODY_CUT')
        if m.get('cut'): flag.append('INNER_CUT')
        if m.get('minFs', 99) < 11: flag.append('TINY_FONT')
        rec['flags'] = flag
        self.log(f"    [{kind}] {trig} → 「{title}」 {info['rect']['w']}x{info['rect']['h']} mode={m.get('modeFs')} min={m.get('minFs')} labels={m.get('labels')}/{m.get('labelWidths')} body={bs.get('sh')}/{bs.get('ch')} {','.join(flag)}")
        self.out.append(rec)
        # 弹窗高于视口 → 整页截图
        if info.get('overVp'):
            rec['shot_full'] = self.shot(name + '_FULL', full=True)
        return rec

    def click_trigger(self, key, inner_root=None):
        loc = self.page.locator(f'[data-ua="{key}"]')
        if not loc.count(): return False
        el = loc.first
        try:
            if key.startswith('dd:'):
                el.hover(timeout=2500); self.page.wait_for_timeout(600)
                return 'dd'
            el.scroll_into_view_if_needed(timeout=2500)
            el.click(timeout=3000)
        except Exception:
            try: el.click(timeout=2500, force=True)
            except Exception as e:
                self.log(f'    click fail {key}: {str(e)[:60]}'); return False
        return True

    def triggers(self, root_sel, inner=False):
        try:
            return self.page.evaluate(TRIGGER_JS, [root_sel, EXCLUDE_CLOSEST, inner])
        except Exception as e:
            self.log(f'    trig enum fail {str(e)[:80]}'); return []

    # ---------- 深挖弹窗内部（三级） ----------
    def explore_inside(self, ctx_name, sel, depth):
        if depth >= 3: return
        trigs = [t for t in self.triggers(sel + '[data-ua-ov]', inner=True) if not SKIP_INNER.match(t['txt'])]
        trigs = trigs[:self.a.max_inner]
        n0 = self.n_ov()
        for t in trigs:
            if self.n_ov() != n0:
                self.close_top()
            ok = self.click_trigger(t['key'])
            if not ok: continue
            self.page.wait_for_timeout(900)
            if ok == 'dd':
                items = self.page.locator('.el-dropdown-menu:visible .el-dropdown-menu__item')
                names = [items.nth(i).inner_text().strip() for i in range(min(items.count(), 6))]
                self.page.keyboard.press('Escape'); self.page.wait_for_timeout(200)
                for nm in names:
                    if SKIP_INNER.match(nm) or SKIP_TXT.match(nm): continue
                    try:
                        self.click_trigger(t['key']); self.page.locator('.el-dropdown-menu:visible .el-dropdown-menu__item', has_text=nm).first.click(timeout=2000)
                    except Exception: continue
                    self.page.wait_for_timeout(900)
                    if self.n_ov() > n0:
                        self.capture_overlay(ctx_name, f'{t["txt"]}>{nm}', depth + 1); self.close_top()
                continue
            if self.n_ov() > n0:
                self.capture_overlay(ctx_name, t['txt'], depth + 1)
                self.close_top()
            elif t['kind'] == 'tab':
                fn = self.shot(f'{ctx_name}__tab_{t["txt"]}')
                m = None
                try: m = self.page.evaluate(OV_METRIC_JS, sel)
                except Exception: pass
                self.out.append({'ctx': ctx_name, 'trigger': 'tab:' + t['txt'], 'kind': 'ovtab', 'depth': depth + 1, 'shot': fn, 'metric': m})
                self.log(f"    [tab@{depth}] {t['txt']} → {fn}")

    # ---------- 同页二级视图 / 二级路由 ----------
    def explore_view(self, ctx_name, depth):
        """当前主区就是一个新视图（详情页）：截图 + 指标 + 点其 tab / 按钮一层"""
        self.page.wait_for_timeout(700)
        fn = self.shot(f'{ctx_name}__view'); fnf = self.shot(f'{ctx_name}__view_FULL', full=True)
        try: m = self.page.evaluate(base.METRIC_JS)
        except Exception as e: m = {'error': str(e)[:80]}
        ms = m.get('mainScroll', {}) or {}
        rec = {'ctx': ctx_name, 'kind': 'view', 'depth': depth, 'shot': fn, 'shot_full': fnf, 'url': self.page.url, 'metric': m}
        flag = []
        if ms.get('sh', 0) > ms.get('ch', 0) + 4 and ms.get('oy') == 'hidden': flag.append('MAIN_CUT')
        if m.get('cutContainers'): flag.append('INNER_CUT')
        rec['flags'] = flag
        self.out.append(rec)
        self.log(f"  [view@{depth}] {ctx_name} mode={m.get('modeFs')} min={m.get('minFs')} main {ms.get('sh')}/{ms.get('ch')} {ms.get('oy')} cut={len(m.get('cutContainers', []))} {','.join(flag)}")
        if depth >= 3: return
        root = '.app-main' if '/space-admin' in self.page.url or '/eco-admin' in self.page.url else '.space-portal'
        trigs = [t for t in self.triggers(root) if not SKIP_TXT.match(t['txt']) and not SKIP_INNER.match(t['txt'])][:self.a.max_inner]
        url0 = self.page.url
        for t in trigs:
            ok = self.click_trigger(t['key'])
            if not ok: continue
            self.page.wait_for_timeout(900)
            if ok == 'dd':
                self.page.keyboard.press('Escape'); continue
            if self.n_ov():
                self.capture_overlay(ctx_name, t['txt'], depth + 1)
                self.explore_inside(ctx_name + '__' + t['txt'], self.top_overlay(self.overlays())[2], depth + 1)
                self.close_all()
            elif self.page.url != url0:
                nr = norm_route(self.page.url.split('//', 1)[1].split('/', 1)[1])
                if nr not in self.seen_routes:
                    self.seen_routes.add(nr); self.queue.append((self.page.url.split('//', 1)[1].split('/', 1)[1], f'{ctx_name}>{t["txt"]}'))
                self.log(f'    [route@{depth}] {t["txt"]} → {self.page.url}')
                self.page.go_back(); self.page.wait_for_timeout(900)
                if self.page.url != url0: self.page.goto(url0); self.page.wait_for_timeout(1200)
            elif t['kind'] == 'tab':
                fn = self.shot(f'{ctx_name}__tab_{t["txt"]}')
                self.out.append({'ctx': ctx_name, 'trigger': 'tab:' + t['txt'], 'kind': 'viewtab', 'depth': depth + 1, 'shot': fn})
                self.log(f"    [tab@{depth}] {t['txt']} → {fn}")

    # ---------- 一级页面 ----------
    def crawl_page(self, path, name, depth=1):
        url = f'{self.a.base}/{path}'
        self.log(f'\n=== {name} ({path}) depth={depth}')
        try:
            self.page.goto(url, wait_until='networkidle', timeout=40000)
        except Exception:
            self.page.goto(url); self.page.wait_for_timeout(3000)
        self.page.wait_for_timeout(1500)
        self.close_all()
        is_admin = path.startswith(('space-admin', 'eco-admin'))
        root = '.app-main' if is_admin else '.space-portal'
        sig0 = self.page.evaluate(MAIN_SIG_JS)
        done_keys = set()
        steps = 0
        while steps < self.a.max_triggers:
            # 每次点击前重新枚举（DOM 重渲染会丢 data-ua 标记）；非 Tab 优先，Tab 最后（切 Tab 后新出现的按钮下一轮会被枚举到）
            trigs = [t for t in self.triggers(root) if not SKIP_TXT.match(t['txt']) and t['key'] not in done_keys]
            if not trigs: break
            trigs.sort(key=lambda t: 1 if t['kind'] == 'tab' else 0)
            t = trigs[0]
            done_keys.add(t['key']); steps += 1
            if norm_route(self.page.url) != norm_route(url):
                self.page.goto(url); self.page.wait_for_timeout(1200)
            self.close_all()
            ok = self.click_trigger(t['key'])
            if not ok:
                continue
            self.page.wait_for_timeout(1000)
            if ok == 'dd':
                items = self.page.locator('.el-dropdown-menu:visible .el-dropdown-menu__item')
                names = [items.nth(i).inner_text().strip() for i in range(min(items.count(), 8))]
                self.log(f'    [dd] {t["txt"]} items={names}')
                self.page.keyboard.press('Escape'); self.page.wait_for_timeout(300)
                for nm in names:
                    if SKIP_TXT.match(nm): continue
                    try:
                        self.close_all()
                        if norm_route(self.page.url) != norm_route(url): self.page.goto(url); self.page.wait_for_timeout(1200)
                        self.triggers(root)  # 重新打标
                        self.page.locator(f'[data-ua="{t["key"]}"]').first.hover(timeout=2500); self.page.wait_for_timeout(500)
                        self.page.locator('.el-dropdown-menu:visible .el-dropdown-menu__item', has_text=nm).first.click(timeout=2500)
                    except Exception as e:
                        self.log(f'    dd item fail {nm}'); continue
                    self.page.wait_for_timeout(1000)
                    self.after_click(name, f'{t["txt"]}>{nm}', url, sig0, depth)
                continue
            self.after_click(name, t['txt'], url, sig0, depth, is_tab=(t['kind'] == 'tab'))
        self.close_all()

    def after_click(self, name, txt, url, sig0, depth, is_tab=False):
        if self.n_ov():
            rec = self.capture_overlay(name, txt, depth + 1)
            kind, info, sel = self.top_overlay(self.overlays())
            if kind in ('dialog', 'drawer'):
                self.explore_inside(f'{name}__{txt}', sel, depth + 1)
            self.close_all()
            if self.n_ov():
                self.log('    overlay stuck → reload'); self.page.goto(url); self.page.wait_for_timeout(1200)
            return
        cur = self.page.url
        if norm_route(cur) != norm_route(url):
            rel = cur.split('//', 1)[1].split('/', 1)[1]
            nr = norm_route(rel)
            self.log(f'    [route] {txt} → {rel}')
            if nr not in self.seen_routes:
                self.seen_routes.add(nr)
                self.explore_view(f'{name}__{txt}', depth + 1)
            self.page.goto(url); self.page.wait_for_timeout(1200)
            return
        sig = self.page.evaluate(MAIN_SIG_JS)
        if is_tab:
            fn = self.shot(f'{name}__tab_{txt}')
            try: m = self.page.evaluate(base.METRIC_JS)
            except Exception: m = {}
            ms = m.get('mainScroll', {}) or {}
            self.out.append({'ctx': name, 'trigger': 'tab:' + txt, 'kind': 'pagetab', 'depth': depth + 1, 'shot': fn, 'metric': m})
            self.log(f"    [tab] {txt} → {fn} main {ms.get('sh')}/{ms.get('ch')} {ms.get('oy')}")
            return
        if sig != sig0 and sig[:60] != sig0[:60]:
            # 同页二级视图
            self.explore_view(f'{name}__{txt}', depth + 1)
            # 返回
            back = self.page.locator('.app-main button:has-text("返回"), .app-main .el-page-header__back, .space-portal button:has-text("返回")')
            try:
                if back.count(): back.first.click(timeout=2000); self.page.wait_for_timeout(800)
            except Exception: pass
            if self.page.evaluate(MAIN_SIG_JS)[:60] != sig0[:60]:
                self.page.goto(url); self.page.wait_for_timeout(1200)
        else:
            self.log(f'    [noop] {txt}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--redis-pwd', default='CHANGE_ME_PASSWORD')
    ap.add_argument('--only', default='')
    ap.add_argument('--vw', type=int, default=1440)
    ap.add_argument('--vh', type=int, default=900)
    ap.add_argument('--out', default='ui-audit-deep')
    ap.add_argument('--max-triggers', type=int, default=40)
    ap.add_argument('--max-inner', type=int, default=12)
    ap.add_argument('--portal-only', action='store_true')
    ap.add_argument('--admin-only', action='store_true')
    a = ap.parse_args()
    global SHOTS
    SHOTS = os.path.join(os.path.dirname(__file__), 'shots', a.out)
    os.makedirs(SHOTS, exist_ok=True)
    pages = []
    if not a.portal_only: pages += base.ADMIN
    if not a.admin_only: pages += base.PORTAL
    with sync_playwright() as p:
        br = p.chromium.launch()
        ctx = br.new_context(viewport={'width': a.vw, 'height': a.vh}, locale='zh-CN', device_scale_factor=1)
        page = ctx.new_page()
        page.on('dialog', lambda d: d.dismiss())
        g.login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        page.evaluate("localStorage.setItem('ts-current-space-id', '1001')")
        d = Deep(page, ctx, a)
        for path, name in pages:
            if a.only and a.only not in name and a.only not in path: continue
            d.seen_routes.add(norm_route(path))
            try:
                d.crawl_page(path, name)
            except PWError as e:
                d.log(f'  !! page error {str(e)[:120]}')
                try: page = ctx.new_page(); d.page = page; page.on('dialog', lambda x: x.dismiss())
                except Exception: pass
            except Exception as e:
                d.log(f'  !! error {str(e)[:120]}')
        # 二级路由队列
        while d.queue:
            path, name = d.queue.pop(0)
            try: d.crawl_page(path, name, depth=2)
            except Exception as e: d.log(f'  !! error {str(e)[:120]}')
        br.close()
    with open(os.path.join(SHOTS, 'metrics_deep.json'), 'w', encoding='utf-8') as f:
        json.dump(d.out, f, ensure_ascii=False, indent=1)
    kinds = {}
    for r in d.out: kinds[r['kind']] = kinds.get(r['kind'], 0) + 1
    print('\nDONE', len(d.out), 'views', kinds, '→', SHOTS, flush=True)


if __name__ == '__main__':
    main()
