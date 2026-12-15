#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W6 UI 改版自检截图（Playwright / Chromium 1440×900）

用途：ts_admin 登录后对 W6 归属页面逐页截图到 shots/w6-ui/<路由>.png，供与墨刀设计稿并排自检（docs/11 第七节）。
用法：python3 shot_w6_ui.py [--base http://localhost:5177] [--redis-pwd CHANGE_ME_PASSWORD] [--only cockpit,topic]
版本：v3.0   创建：AI研发（W6）   日期：2026-12-13
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from e2e_w6_analysis import login  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

PAGES = {
    'cockpit': ('/space-admin/analysis/cockpit', '.cockpit-page .stat-card__value'),
    'topic': ('/space-admin/analysis/topic', '.topic-page .el-table__row'),
    'scale': ('/space-admin/analysis/scale', '.scale-page .stat-card__value'),
    'dashboard': ('/eco-admin/crm/dashboard', '.board-page .el-table__row'),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--redis-pwd', default=os.environ.get('TS_REDIS_PASSWORD', 'CHANGE_ME_PASSWORD'))
    ap.add_argument('--only', default='')
    a = ap.parse_args()
    out = os.path.join(os.path.dirname(__file__), 'shots', 'w6-ui')
    os.makedirs(out, exist_ok=True)
    keys = [k for k in a.only.split(',') if k] or list(PAGES)
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
        page = ctx.new_page()
        page.on('console', lambda m: errors.append(f'[console.{m.type}] {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'[pageerror] {e}'))
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        for k in keys:
            route, sel = PAGES[k]
            page.goto(a.base + route)
            page.wait_for_selector(sel, timeout=20000)
            page.wait_for_timeout(1800)
            f = os.path.join(out, route.strip('/').replace('/', '_') + '.png')
            page.screenshot(path=f, full_page=True)
            print('shot', f)
        browser.close()
    noise = ('favicon', 'sse', 'unreadCount')
    real = [e for e in errors if not any(n in e for n in noise)]
    print('errors:', len(real))
    for e in real[:10]:
        print('  ', e[:200])
    sys.exit(1 if real else 0)


if __name__ == '__main__':
    main()
