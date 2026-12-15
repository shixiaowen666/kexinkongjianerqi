#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
标题：      backend/script/smoke/ui_shot_w5.py
功能：      W5 UI 改版自检截图：以 ts_admin 登录，1440×900 逐路由截图到 shots/w5-ui/<路由>.png（供与墨刀设计稿并排对照）。
            可选 --dialog 同时打开首行详情弹窗再截一张 <路由>__detail.png。
说明：      只读操作，不改数据；复用 e2e_golden_sample.login。
用法：      python3 ui_shot_w5.py [--base http://localhost:5177] [--routes clue,opportunity,project,acceptance]
当前版本：   1.0
创建信息：   AI研发（W5） 2026-12-13（阶段 2 UI 改版 R6）
"""
import argparse
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from e2e_golden_sample import login  # noqa: E402

SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots', 'w5-ui')
ROUTES = {
    'clue': ('/eco-admin/crm/clue', 'b.link'),
    'opportunity': ('/eco-admin/crm/opportunity', '.el-table__row .ts-ops button'),
    'opportunity-board': ('/eco-admin/crm/opportunity?view=board', '.opp-card'),
    'project': ('/eco-admin/crm/project', '.el-table__row .ts-ops button'),
    'acceptance': ('/eco-admin/crm/acceptance', '.el-table__row .ts-ops button'),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--redis-pwd', default='CHANGE_ME_PASSWORD')
    ap.add_argument('--routes', default=','.join(ROUTES))
    ap.add_argument('--user', default='ts_admin')
    ap.add_argument('--dialog', action='store_true', help='同时打开首行详情截图')
    a = ap.parse_args()
    os.makedirs(SHOTS, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
        page = ctx.new_page()
        login(page, a.base, a.redis_pwd, a.user, 'admin123')
        for key in a.routes.split(','):
            key = key.strip()
            if key not in ROUTES:
                continue
            path, first_sel = ROUTES[key]
            page.goto(a.base + path)
            page.wait_for_selector('.ts-page, .list-page', timeout=20000)
            page.wait_for_timeout(1800)
            out = os.path.join(SHOTS, f'{key}.png')
            page.screenshot(path=out)
            print('  shot', out)
            if a.dialog and page.locator(first_sel).count():
                page.locator(first_sel).first.click()
                page.wait_for_timeout(1500)
                out2 = os.path.join(SHOTS, f'{key}__detail.png')
                page.screenshot(path=out2)
                print('  shot', out2)
                page.keyboard.press('Escape')
                page.wait_for_timeout(400)
        browser.close()


if __name__ == '__main__':
    main()
