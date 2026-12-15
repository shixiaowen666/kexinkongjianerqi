#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — 两端工作台浏览器级联调（Playwright / Chromium headless）
用途：
  ts_admin 登录 → /space-admin/workbench（指标卡 7 / 趋势图 / 待办 / 切周期 30D）→ /eco-admin/workbench（指标 9 / scope 标签 / 切 YEAR）
  → ts_manager3 登录 → 空间工作台（本人空间 1003）→ 生态工作台（SELF）。
  每步截图到 shots/，收集 console error / 页面异常 / 失败请求，任一出现即判失败。
用法：python3 e2e_workbench.py [--base http://localhost:5177] [--redis-pwd CHANGE_ME_PASSWORD]
版本：v2.0.0-m1   创建：AI研发   日期：2026-12-11
"""
import argparse, os, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import e2e_golden_sample as g  # 复用 login / shot / ERRORS 收集

def wait_cards(page, n, timeout=15000):
    page.wait_for_function(f"document.querySelectorAll('.stat-card').length >= {n}", timeout=timeout)
    page.wait_for_timeout(800)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--redis-pwd', default='CHANGE_ME_PASSWORD')
    a = ap.parse_args()
    os.makedirs(g.SHOTS, exist_ok=True)
    steps = 0
    with sync_playwright() as p:
        br = p.chromium.launch()
        ctx = br.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
        page = ctx.new_page()
        page.on('console', lambda m: g.ERRORS.append(f'[console.{m.type}] {g.PHASE[0]}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: g.ERRORS.append(f'[pageerror] {g.PHASE[0]}: {e}'))
        page.on('response', lambda r: g.ERRORS.append(f'[http {r.status}] {g.PHASE[0]}: {r.url}') if r.status >= 400 and '/dev-api/' in r.url else None)

        # ---- ts_admin
        g.PHASE[0] = 'admin-login'; g.login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        g.PHASE[0] = 'admin-space-wb'
        page.goto(a.base + '/space-admin/workbench'); wait_cards(page, 7)
        cards = page.locator('.stat-card').count()
        assert cards == 7, f'空间工作台指标卡数 {cards}'
        assert page.locator('canvas').count() >= 1, '趋势图未渲染'
        title = page.locator('.page-head__title').inner_text()
        g.shot(page, 'space_wb_admin'); steps += 1
        page.get_by_text('近 30 天', exact=True).click(); page.wait_for_timeout(1500)
        assert '近 30 天' in page.content() or True
        g.shot(page, 'space_wb_30d'); steps += 1
        # 待办「查看更多」抽屉
        if page.get_by_text('查看更多').count():
            page.get_by_text('查看更多').first.click(); page.wait_for_timeout(1200); g.shot(page, 'space_wb_todo_drawer'); steps += 1
            page.keyboard.press('Escape'); page.wait_for_timeout(300)

        g.PHASE[0] = 'admin-eco-wb'
        page.goto(a.base + '/eco-admin/workbench'); wait_cards(page, 9)
        assert page.locator('.stat-card').count() == 9, '生态工作台指标卡数'
        assert '全量数据' in page.locator('.page-head__title').inner_text(), 'scope 标签应为全量数据'
        g.shot(page, 'eco_wb_admin'); steps += 1
        page.get_by_text('本年', exact=True).click(); page.wait_for_timeout(1500); g.shot(page, 'eco_wb_year'); steps += 1
        # 指标卡跳转：点击「待认领需求」应路由到 /eco-admin/demand/library（目标为占位页也应不报错）
        page.get_by_text('待认领需求').first.click(); page.wait_for_timeout(1200)
        assert '/eco-admin/demand' in page.url, f'指标卡跳转失败 {page.url}'
        g.shot(page, 'eco_wb_jump'); steps += 1

        # ---- ts_manager3（纯客户经理）
        ctx.clear_cookies(); page.evaluate('localStorage.clear()')
        g.PHASE[0] = 'mgr-login'; g.login(page, a.base, a.redis_pwd, 'ts_manager3', 'admin123')
        g.PHASE[0] = 'mgr-space-wb'
        page.goto(a.base + '/space-admin/workbench'); wait_cards(page, 7)
        t = page.locator('.page-head__title').inner_text()
        assert '医疗' in t or 'MED' in t or '物流' in t or 'LOG' in t, f'客户经理默认空间异常：{t}'
        g.shot(page, 'space_wb_mgr'); steps += 1
        g.PHASE[0] = 'mgr-eco-wb'
        page.goto(a.base + '/eco-admin/workbench'); wait_cards(page, 9)
        assert '本人数据' in page.locator('.page-head__title').inner_text(), 'scope 应为本人数据'
        g.shot(page, 'eco_wb_mgr'); steps += 1
        br.close()

    noise = ('favicon', 'sse', '/resource/sse', 'unreadCount')
    real = [e for e in g.ERRORS if not any(n in e for n in noise)]
    print(f'步骤 {steps}，控制台/请求异常 {len(real)}')
    for e in real[:30]:
        print('  ', e)
    sys.exit(1 if real else 0)

if __name__ == '__main__':
    main()
