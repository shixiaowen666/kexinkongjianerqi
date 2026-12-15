#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
W3 · R6 UI 改版自检截图：Playwright 1440×900 登录 ts_admin（或指定账号）→ 访问路由 → 可选打开弹窗 → 截图到 shots/w3-ui/<name>.png
用法：python3 shots_w3_ui.py <route> <name> [--user ts_admin] [--click "button:has-text('详情')"] [--wait .el-dialog] [--tab 交付物]
版本：v2.0.0-m1   创建：AI研发(W3)   日期：2026-12-13
"""
import argparse, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from e2e_w3_eco import login, set_space  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots', 'w3-ui')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('route'); ap.add_argument('name')
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--user', default='ts_admin')
    ap.add_argument('--click', action='append', default=[], help='依次点击的选择器（可多次）')
    ap.add_argument('--wait', default='')
    ap.add_argument('--tab', default='')
    ap.add_argument('--redis-pwd', default='CHANGE_ME_PASSWORD')
    a = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN').new_page()
        login(pg, a.base, a.redis_pwd, a.user, 'admin123')
        set_space(pg)
        pg.goto(a.base + a.route)
        pg.wait_for_selector('.ts-page, .list-page, .el-table', timeout=20000)
        pg.wait_for_timeout(1500)
        for sel in a.click:
            pg.locator(sel).first.click()
            pg.wait_for_timeout(900)
        if a.wait:
            pg.wait_for_selector(a.wait, timeout=10000)
            pg.wait_for_timeout(600)
        if a.tab:
            pg.locator('.el-dialog:visible .el-tabs__item, .el-drawer:visible .el-tabs__item', has_text=a.tab).first.click()
            pg.wait_for_timeout(600)
        out = os.path.join(OUT, a.name + '.png')
        pg.screenshot(path=out, full_page=False)
        print('saved', out)
        b.close()


if __name__ == '__main__':
    main()
