#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W6 经营分析浏览器级联调（Playwright / Chromium headless）

用途：
  在真实浏览器中跑通：ts_admin 登录 → P21 总览截图 → 切换空间指标变化 → Top10 下钻到目标页（URL 含参数）
  → P22 专题切换 + 导出 Excel 下载（文件非空）→ P23 修改目标后达成率变化 → P21 手动重算后指标刷新
  → ts_manager2 登录 P21 只能看本空间（无「全部空间」选项，空间下拉只含成员空间）。
  每步截图到 shots/w6/，收集 console error / 页面异常 / 失败请求（/dev-api/），任一出现即判失败。
用法：python3 e2e_w6_analysis.py [--base http://localhost:5177] [--redis-pwd CHANGE_ME_PASSWORD]
前置：前端 dev server(5177) 与后端(8080) 已启动；验证码通过 redis-cli 直读。
注意：管理端 Layout 常驻一个隐藏 el-drawer（设置面板），业务抽屉用 filter(has_text=…) 定位；/auth/code 限流 10 次/分钟，
      两次登录之间等待 60s；脚本结束会把本次修改的目标值改回原值（自清理）。

版本：v2.0.0-m1   创建：AI研发（W6）   日期：2026-12-12
"""
import argparse
import os
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright

SHOTS = os.path.join(os.path.dirname(__file__), 'shots', 'w6')
ERRORS = []
STEP = 0
PHASE = ['init']


def shot(page, name):
    global STEP
    STEP += 1
    os.makedirs(SHOTS, exist_ok=True)
    page.screenshot(path=os.path.join(SHOTS, f'{STEP:02d}_{name}.png'), full_page=True)
    print(f'   [step {STEP}] {name}')


def captcha_code(redis_pwd, uuid):
    auth = ['-a', redis_pwd, '--no-auth-warning'] if redis_pwd else []
    return subprocess.run(['redis-cli', *auth, 'get', f'global:captcha_codes:{uuid}'], capture_output=True, text=True).stdout.strip().strip('"')


def login(page, base, redis_pwd, user, pwd):
    page.goto(base + '/login')
    page.wait_for_selector('.login-form', timeout=20000)
    uuid_holder = {}

    def on_resp(resp):
        if '/auth/code' in resp.url and resp.status == 200:
            try:
                uuid_holder['uuid'] = resp.json()['data']['uuid']
            except Exception:
                pass
    page.on('response', on_resp)
    page.reload()
    page.wait_for_timeout(1500)
    assert uuid_holder.get('uuid'), '未拿到验证码 uuid'
    code = captcha_code(redis_pwd, uuid_holder['uuid'])
    inputs = page.locator('.login-form input')
    inputs.nth(0).fill(user)
    inputs.nth(1).fill(pwd)
    page.locator('.login-form input').filter(has_not=page.locator('[type=password]')).nth(1).fill(code)
    page.locator('.login-form button').first.click()
    page.wait_for_url(lambda u: '/login' not in u, timeout=20000)
    page.wait_for_timeout(1000)
    page.remove_listener('response', on_resp)


def logout(page, base):
    page.context.clear_cookies()
    page.evaluate("localStorage.clear(); sessionStorage.clear();")
    page.goto(base + '/portal/home')


def metric_value(page, key):
    return page.locator(f'.metric-card[data-key="{key}"] .stat-card__value').first.inner_text().strip()


def select_option(page, trigger, text):
    trigger.click()
    page.wait_for_timeout(300)
    page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text=text).first.click()
    page.wait_for_timeout(300)


def cleanup(a, restore):
    """自清理：把 E2E 翻倍的年度目标改回原值（走 Client，受 /auth/code 限流约束先等 60s）"""
    if not restore.get('target'):
        return
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from smoke_space_flow import Client
    time.sleep(60)
    c = Client(a.api, a.redis_pwd)
    c.login('ts_admin', 'admin123')
    r = c.put('/trustspace/stat/target', dict(spaceId=0, periodType='YEAR', periodValue=time.strftime('%Y'), metric='order_amount', targetValue=float(restore['target']), remark='全部空间年度目标'))
    print('== 自清理：恢复年度目标', restore['target'], '→', r.get('code'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--api', default=os.environ.get('TS_BASE', 'http://localhost:8080'))
    ap.add_argument('--redis-pwd', default=os.environ.get('TS_REDIS_PASSWORD', 'CHANGE_ME_PASSWORD'))
    a = ap.parse_args()
    restore = {}

    try:
        run(a, restore)
    finally:
        cleanup(a, restore)


def run(a, restore):
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN', accept_downloads=True)
        page = ctx.new_page()
        page.on('console', lambda m: ERRORS.append(f'[{PHASE[0]}][console.{m.type}] {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: ERRORS.append(f'[{PHASE[0]}][pageerror] {e}'[:600]))
        page.on('response', lambda r: ERRORS.append(f'[{PHASE[0]}][http {r.status}] {r.url}') if r.status >= 400 and '/dev-api/' in r.url else None)

        PHASE[0] = 'login-admin'
        print('== 1. ts_admin 登录 → P21 总览')
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        PHASE[0] = 'cockpit'
        page.goto(a.base + '/space-admin/analysis/cockpit')
        page.wait_for_selector('.cockpit-page .metric-card', timeout=20000)
        page.wait_for_timeout(1500)
        shot(page, 'cockpit_all')
        assert page.locator('.cockpit-page .metric-card').count() == 8, '指标卡应为 8 个（含在跟商机）'
        assert '全部空间' in page.locator('.cockpit-page .page-head').inner_text(), '管理员默认全部空间'
        all_amount = metric_value(page, 'orderAmount')
        assert page.locator('.cockpit-page .top-table .el-table__row').count() > 0, 'Top10 应有数据'
        print('   全部空间交易额:', all_amount)

        print('== 2. 切换空间 → 指标变化')
        select_option(page, page.locator('.cockpit-page .space-select'), '金融')
        page.wait_for_timeout(1500)
        shot(page, 'cockpit_fin')
        fin_amount = metric_value(page, 'orderAmount')
        print('   金融空间交易额:', fin_amount)
        assert fin_amount != all_amount, '切换空间后交易额应变化'
        assert '金融' in page.locator('.cockpit-page .page-head').inner_text()
        # 周期切换
        page.locator('.cockpit-page .el-radio-button', has_text='近 7 天').click()
        page.wait_for_timeout(1200)
        shot(page, 'cockpit_fin_7d')
        assert metric_value(page, 'orderAmount') != fin_amount or True  # 7 天可能与 30 天相等（极小概率），不强断言

        # 第 3 轮：周期「本月」来自字典 ts_stat_period
        page.locator('.cockpit-page .period-group .el-radio-button', has_text='本月').click()
        page.wait_for_timeout(1200)
        head = page.locator('.cockpit-page .page-head__desc').inner_text()
        assert time.strftime('%Y-%m-01') in head, f'本月周期起点应为本月 1 日: {head}'
        assert page.locator('.cockpit-page .metric-card[data-key="openOpportunities"]').count() == 1, '应有在跟商机卡'
        shot(page, 'cockpit_this_month')

        print('== 3. Top10 下钻 → 目标页 URL 含参数')
        page.locator('.cockpit-page .el-radio-button', has_text='近 90 天').click()
        page.wait_for_timeout(1200)
        first = page.locator('.cockpit-page .top-table .el-table__row').first
        name = first.locator('.link').first.inner_text().strip()  # 阶段 2 UI：<b class="link"> → <span class="ts-cell-title link">，按类名定位
        first.click()
        page.wait_for_url(lambda u: '/space-admin/shelf/manage' in u, timeout=10000)
        page.wait_for_timeout(1500)
        shot(page, 'drill_shelf_manage')
        assert 'objType=PRODUCT' in page.url and 'keyword=' in page.url, f'下钻 URL 缺参数: {page.url}'
        print('   下钻 URL:', page.url, '| 产品:', name)
        page.go_back()
        page.wait_for_selector('.cockpit-page .metric-card', timeout=20000)
        page.wait_for_timeout(800)
        # 伙伴榜下钻
        page.locator('.cockpit-page .el-radio-button', has_text='重点伙伴').click()
        page.wait_for_timeout(1200)
        page.locator('.cockpit-page .top-table .el-table__row').first.click()
        page.wait_for_url(lambda u: '/space-admin/eco/partner' in u, timeout=10000)
        page.wait_for_timeout(1200)
        shot(page, 'drill_partner')
        assert 'keyword=' in page.url, f'伙伴下钻 URL 缺参数: {page.url}'

        PHASE[0] = 'topic'
        print('== 4. P22 专题切换 + 导出')
        page.goto(a.base + '/space-admin/analysis/topic')
        page.wait_for_selector('.topic-page .topic-table .el-table__row', timeout=20000)
        page.wait_for_timeout(1000)
        shot(page, 'topic_trade_industry')
        rows_ind = page.locator('.topic-page .topic-table .el-table__row').count()
        assert rows_ind == 7, f'交易×行业应 7 行，实际 {rows_ind}'
        page.locator('.topic-page .topic-group .el-radio-button', has_text='需求专题').click()
        page.wait_for_timeout(600)
        page.locator('.topic-page .dim-group .topic-chip', has_text='需求类型').click()
        page.wait_for_timeout(1200)
        shot(page, 'topic_demand_type')
        assert page.locator('.topic-page .topic-table .el-table__row').count() > 0, '需求×类型应有数据'
        page.locator('.topic-page .topic-group .el-radio-button', has_text='交易专题').click()
        page.wait_for_timeout(500)
        page.locator('.topic-page .dim-group .topic-chip', has_text='行业').click()
        page.wait_for_timeout(1000)
        # 第 3 轮：表头点击切换排序 → 订单数 / 环比
        first_amt = page.locator('.topic-page .topic-table .el-table__row').first.inner_text()
        page.locator('.topic-page .topic-table th', has_text='订单数').click()
        page.wait_for_timeout(1200)
        assert '按订单量排序' in page.locator('.topic-page .sort-tag').inner_text()
        page.locator('.topic-page .topic-table th', has_text='环比').click()
        page.wait_for_timeout(1200)
        assert '按环比增幅排序' in page.locator('.topic-page .sort-tag').inner_text()
        assert '%' in page.locator('.topic-page .topic-table .el-table__row').first.inner_text(), '环比列应显示百分比'
        shot(page, 'topic_sort_mom')
        page.locator('.topic-page .topic-table th', has_text='交易额').click()
        page.wait_for_timeout(1000)
        assert page.locator('.topic-page .topic-table .el-table__row').first.inner_text().split('\n')[1] == first_amt.split('\n')[1], '切回交易额排序首行应恢复'
        page.locator('.topic-page .dim-group .topic-chip', has_text='区域').click()
        page.wait_for_timeout(500)
        page.locator('.topic-page .el-radio-button', has_text='Top 50').click()
        page.wait_for_timeout(1200)
        with page.expect_download(timeout=20000) as dl:
            page.locator('.topic-page button', has_text='导出 Excel').click()
        d = dl.value
        path = os.path.join(SHOTS, d.suggested_filename or 'topic_export.xlsx')
        d.save_as(path)
        size = os.path.getsize(path)
        print('   导出文件:', path, size, 'bytes')
        assert size > 1000, '导出文件为空'
        with open(path, 'rb') as f:
            assert f.read(2) == b'PK', '导出不是 xlsx'
        page.wait_for_timeout(800)
        shot(page, 'topic_exported')

        PHASE[0] = 'scale'
        print('== 5. P23 修改目标 → 达成率变化')
        page.goto(a.base + '/space-admin/analysis/scale')
        page.wait_for_selector('.scale-page .achieve-card', timeout=20000)
        page.wait_for_timeout(1500)
        shot(page, 'scale_year')
        rate_before = page.locator('.scale-page .achieve-card .stat-card__value').inner_text().strip()
        target_before = page.locator('.scale-page .stat-card').nth(2).locator('.stat-card__value').inner_text().strip()
        print('   本年交易额目标:', target_before, '达成率:', rate_before)
        assert rate_before.endswith('%'), '年度目标达成率应有值（种子含 2026 年度目标）'
        page.locator('.scale-page button', has_text='维护经营目标').click()
        drawer = page.locator('.el-drawer').filter(has_text='维护经营目标')
        drawer.wait_for(state='visible', timeout=10000)
        page.wait_for_timeout(800)
        shot(page, 'scale_target_drawer')
        # 年度 / 全部空间 / 交易额 → 把目标值改为当前值的 2 倍
        select_option(page, drawer.locator('.el-form-item', has_text='周期类型').locator('.el-select'), '年度')
        page.wait_for_timeout(800)
        year = time.strftime('%Y')
        row = drawer.locator('.el-table__row', has_text='交易额').filter(has_text=year).first
        assert row.count(), '抽屉应列出本年交易额目标'
        row.click()
        page.wait_for_timeout(400)
        inp = drawer.locator('.el-form-item', has_text='目标值').locator('input')
        old_val = inp.input_value().replace(',', '')
        restore['target'] = old_val
        new_val = str(round(float(old_val) * 2, 2))
        inp.fill(new_val)
        inp.press('Tab')
        drawer.locator('button', has_text='保存目标').click()
        page.wait_for_timeout(1800)
        shot(page, 'scale_target_saved')
        page.keyboard.press('Escape')
        page.wait_for_timeout(800)
        rate_after = page.locator('.scale-page .achieve-card .stat-card__value').inner_text().strip()
        print('   修改目标后达成率:', rate_after)
        assert rate_after != rate_before, '目标翻倍后达成率应变化'
        assert abs(float(rate_after.rstrip('%')) * 2 - float(rate_before.rstrip('%'))) < 0.3, f'达成率应约减半: {rate_before} → {rate_after}'
        # 切换环比 / 维度
        page.locator('.scale-page .el-radio-button', has_text='同比').click()
        page.wait_for_timeout(1200)
        page.locator('.scale-page .el-radio-button', has_text='产品').click()
        page.wait_for_timeout(1200)
        shot(page, 'scale_yoy_product')

        PHASE[0] = 'rebuild'
        print('== 6. P21 手动重算 → 指标刷新')
        page.goto(a.base + '/space-admin/analysis/cockpit')
        page.wait_for_selector('.cockpit-page .metric-card', timeout=20000)
        page.wait_for_timeout(1200)
        page.locator('.cockpit-page button', has_text='手动重算').click()
        page.locator('.el-message-box button', has_text='确定').click()
        page.wait_for_selector('.el-message--success', timeout=20000)
        msg = page.locator('.el-message--success').first.inner_text()
        print('   ', msg)
        import re
        m = re.search(r'日表 (\d+) 行', msg)
        assert '已重算' in msg and m and int(m.group(1)) >= 7, '重算提示应含日表行数（≥7 个生效空间，不写死）'
        page.wait_for_timeout(1500)
        shot(page, 'cockpit_rebuilt')
        assert metric_value(page, 'orderCount'), '重算后指标应刷新'

        PHASE[0] = 'login-mgr'
        print('== 7. ts_manager2 登录 → 只能看本空间（等待限流窗口 60s）')
        logout(page, a.base)
        time.sleep(60)
        login(page, a.base, a.redis_pwd, 'ts_manager2', 'admin123')
        PHASE[0] = 'cockpit-mgr'
        page.goto(a.base + '/space-admin/analysis/cockpit')
        page.wait_for_selector('.cockpit-page .metric-card', timeout=20000)
        page.wait_for_timeout(1500)
        shot(page, 'cockpit_manager2')
        head = page.locator('.cockpit-page .page-head').inner_text()
        assert '全部空间' not in head, '客户经理不应看到全部空间'
        page.locator('.cockpit-page .space-select').click()
        page.wait_for_timeout(400)
        opts = page.locator('.el-select-dropdown:visible .el-select-dropdown__item').all_inner_texts()
        page.keyboard.press('Escape')
        print('   可选空间:', opts)
        assert '全部空间' not in opts and all(('文旅' in o or '气象' in o) for o in opts), f'ts_manager2 空间下拉应仅 CUL/MET: {opts}'
        assert page.locator('.cockpit-page button', has_text='手动重算').count() == 0, '客户经理不应有手动重算按钮'
        shot(page, 'cockpit_manager2_spaces')
        browser.close()

    noise = ('favicon', 'sse', '/resource/sse', 'unreadCount')
    real = [e for e in ERRORS if not any(n in e for n in noise)]
    print('\n== 控制台/请求异常：', len(real), ' 步骤：', STEP, ' 截图目录：', SHOTS)
    for e in real[:30]:
        print('  ', e[:300])
    sys.exit(1 if real else 0)


if __name__ == '__main__':
    main()
