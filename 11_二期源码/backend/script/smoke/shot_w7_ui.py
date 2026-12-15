# -*- coding: utf-8 -*-
"""
标题：      shot_w7_ui.py
功能：      W7 UI 改版（R5）对照截图：以 ts_admin 登录后，按 1440×900 视口逐页截图到 shots/w7-ui/<路由>.png，
            供与墨刀设计稿（_materials/ui/modao/{space,eco}/*.png）并排自检；不做断言、不写库。
用法：      python3 shot_w7_ui.py [--base http://localhost:5177] [--redis-pwd CHANGE_ME_PASSWORD] [--only report,insight,...]
前置：      前端 dev server(5177) 与后端(8080) 已启动；验证码经 redis-cli 直读（复用 e2e_w7_report.login）。
当前版本：   1.0
创建信息：   AI研发(W7) 2026-12-13
"""
import argparse
import os

from playwright.sync_api import sync_playwright

import e2e_w7_report as e2e

SHOTS = os.path.join(os.path.dirname(__file__), 'shots', 'w7-ui')

# 路由 → (截图文件名, 等待的选择器, 打开弹窗的附加动作名)
PAGES = {
    'report': ('/space-admin/analysis/report', 'space-admin_analysis_report', '.report-page .el-table__row'),
    'insight': ('/eco-admin/demand/insight', 'eco-admin_demand_insight', '.insight-page canvas'),
    'customer': ('/eco-admin/demand/customer', 'eco-admin_demand_customer', '.customer-page .el-table__row'),
    'performance': ('/eco-admin/crm/performance', 'eco-admin_crm_performance', '.perf-page .perf-table .el-table__row'),
    'projectStat': ('/eco-admin/crm/project-stat', 'eco-admin_crm_project-stat', '.pstat-page .stat-card'),
}


def save(page, name):
    os.makedirs(SHOTS, exist_ok=True)
    path = os.path.join(SHOTS, f'{name}.png')
    page.screenshot(path=path, full_page=False)
    print('  ->', os.path.relpath(path, os.path.dirname(__file__)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--redis-pwd', default='CHANGE_ME_PASSWORD')
    ap.add_argument('--only', default='')
    a = ap.parse_args()
    only = [s for s in a.only.split(',') if s] or list(PAGES)
    e2e.SHOTS = SHOTS  # login() 内 shot() 落到同目录（登录图可忽略）

    with sync_playwright() as p:
        br = p.chromium.launch()
        ctx = br.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
        page = ctx.new_page()
        e2e.login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        for key in only:
            route, name, wait = PAGES[key]
            print('==', key, route)
            page.goto(a.base + route)
            try:
                page.wait_for_selector(wait, timeout=20000)
            except Exception as ex:  # noqa: BLE001
                print('  (wait skipped)', str(ex)[:80])
            page.wait_for_timeout(1500)
            save(page, name)
            # 弹窗附图
            if key == 'report':
                row = page.locator('.report-page .el-table__row').filter(has_text='成功').first
                if row.count():
                    row.locator('button', has_text='预览').click()
                    page.wait_for_selector('.el-dialog:visible .preview-toc', timeout=10000)
                    page.wait_for_timeout(1500)
                    save(page, name + '__preview')
                    page.keyboard.press('Escape')
            elif key == 'insight':
                btn = page.locator('.insight-page .hot-list__name')
                if btn.count():
                    btn.first.click()
                    page.wait_for_selector('.el-dialog:visible', timeout=10000)
                    page.wait_for_timeout(1200)
                    save(page, name + '__domain')
                    page.keyboard.press('Escape')
                    page.wait_for_timeout(500)
                btn = page.locator('.insight-page button', has_text='查看全文')
                if btn.count():
                    btn.first.click()
                    page.wait_for_selector('.el-dialog:visible', timeout=10000)
                    page.wait_for_timeout(800)
                    save(page, name + '__hot')
                    page.keyboard.press('Escape')
            elif key == 'customer':
                page.locator('.customer-page .el-table__row').first.locator('b.link').click()
                page.wait_for_selector('.el-dialog:visible .mini-stat', timeout=10000)
                page.wait_for_timeout(1500)
                save(page, name + '__detail')
                page.keyboard.press('Escape')
            elif key == 'performance':
                for tab in ('团队业绩', '渠道分析'):
                    t = page.locator('.perf-page .el-tabs__item', has_text=tab)
                    if t.count():
                        t.click()
                        page.wait_for_timeout(1500)
                        save(page, name + '__' + ('team' if tab == '团队业绩' else 'channel'))
        br.close()


if __name__ == '__main__':
    main()
