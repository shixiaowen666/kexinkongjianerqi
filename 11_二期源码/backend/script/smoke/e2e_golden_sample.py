#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — 黄金样板浏览器级联调（Playwright / Chromium headless）

用途：
  在真实浏览器中跑通：登录(ts_manager1) → P03 发起申请 → 退出 → 登录(ts_admin) → P03 审核通过 → P02 查看生效空间。
  每步截图到 shots/，收集 console error / 页面异常 / 失败请求，任一出现即判失败。
用法：python3 e2e_golden_sample.py [--base http://localhost:5177] [--redis-pwd CHANGE_ME_PASSWORD]
前置：前端 dev server(5177) 与后端(8080) 已启动；验证码通过 redis-cli 直读。

版本：v2.0.0-m0   创建：AI研发   日期：2026-12-11
"""
import argparse, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright

SHOTS = os.path.join(os.path.dirname(__file__), 'shots')
ERRORS = []
STEP = 0
PHASE = ['init']


def shot(page, name):
    global STEP
    STEP += 1
    page.screenshot(path=os.path.join(SHOTS, f'{STEP:02d}_{name}.png'), full_page=True)


def captcha_code(redis_pwd, uuid):
    return subprocess.run(['redis-cli', '-a', redis_pwd, '--no-auth-warning', 'get', f'global:captcha_codes:{uuid}'],
                          capture_output=True, text=True).stdout.strip().strip('"')


def login(page, base, redis_pwd, user, pwd):
    page.goto(base + '/login')
    page.wait_for_selector('input[placeholder*="账号"], input[placeholder*="用户名"], .login-form', timeout=20000)
    uuid_holder = {}

    def on_resp(resp):
        if '/auth/code' in resp.url and resp.status == 200:
            try:
                uuid_holder['uuid'] = resp.json()['data']['uuid']
            except Exception:
                pass
    page.on('response', on_resp)
    # 验证码请求可能已在 wait 之前完成，刷新一次保证能抓到
    page.reload()
    # 阶段 C：固定 1.5s 改为最多 10s 轮询（后端繁忙时 /auth/code 可能晚于 1.5s 返回，曾导致第 2 次登录误报）
    for _ in range(40):
        if uuid_holder.get('uuid'):
            break
        page.wait_for_timeout(250)
    assert uuid_holder.get('uuid'), '未拿到验证码 uuid'
    code = captcha_code(redis_pwd, uuid_holder['uuid'])
    inputs = page.locator('.login-form input')
    inputs.nth(0).fill(user)
    inputs.nth(1).fill(pwd)
    page.locator('.login-form input').filter(has_not=page.locator('[type=password]')).nth(1).fill(code)
    shot(page, f'login_{user}')
    page.locator('.login-form button').first.click()
    page.wait_for_url(lambda u: '/login' not in u, timeout=20000)
    page.wait_for_timeout(1000)


def logout(page, base):
    page.context.clear_cookies()
    page.evaluate("localStorage.clear(); sessionStorage.clear();")
    page.goto(base + '/portal/home')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--redis-pwd', default='CHANGE_ME_PASSWORD')
    a = ap.parse_args()
    suffix = time.strftime('%H%M%S')
    code = 'E2E' + suffix[-4:]
    name = f'E2E测试空间{suffix}'

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
        page = ctx.new_page()
        page.on('console', lambda m: ERRORS.append(f'[{PHASE[0]}][console.{m.type}] {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: ERRORS.append(f'[{PHASE[0]}][pageerror] {e} | {getattr(e, "stack", "")}'[:600]))
        page.on('response', lambda r: ERRORS.append(f'[{PHASE[0]}][http {r.status}] {r.url}') if r.status >= 400 and '/dev-api/' in r.url else None)

        PHASE[0] = 'login-mgr'
        print('== 1. 客户经理登录并发起申请')
        login(page, a.base, a.redis_pwd, 'ts_manager1', 'admin123')
        PHASE[0] = 'apply-create'
        page.goto(a.base + '/space-admin/space/apply?action=create')
        page.wait_for_selector('.el-dialog', timeout=20000)
        page.wait_for_timeout(800)
        shot(page, 'apply_dialog')
        dlg = page.locator('.el-dialog').last
        # 行业类别
        dlg.locator('.el-form-item', has_text='行业类别').locator('.el-select').click()
        page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text='物流运输').first.click()
        dlg.locator('.el-form-item', has_text='子空间名称').locator('input').fill(name)
        dlg.locator('.el-form-item', has_text='空间标识').locator('input').fill(code)
        dlg.locator('.el-form-item', has_text='运营主体').locator('input').fill('E2E 运营主体')
        dlg.locator('.el-form-item', has_text='负责人手机').locator('input').fill('13800000000')
        # 空间负责人：默认已带当前用户选项，直接选
        dlg.locator('.el-form-item', has_text='空间负责人').locator('.el-select').click()
        page.wait_for_timeout(300)
        opt = page.locator('.el-select-dropdown:visible .el-select-dropdown__item').first
        if opt.count():
            opt.click()
        dlg.locator('.el-form-item', has_text='定位与说明').locator('textarea').fill('E2E 自动化联调创建，可删除。')
        shot(page, 'apply_filled')
        dlg.locator('button', has_text='提交申请').click()
        page.wait_for_timeout(1500)
        shot(page, 'apply_submitted')
        assert page.locator('.el-table', has_text=name).count() > 0, '列表中未出现新申请'
        print('   申请已提交:', name)

        PHASE[0] = 'login-admin'
        print('== 2. 管理员登录审核通过')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        PHASE[0] = 'audit'
        page.goto(a.base + '/space-admin/space/apply')
        page.wait_for_selector('.el-table', timeout=20000)
        page.wait_for_timeout(800)
        row = page.locator('.el-table__row', has_text=name).first
        assert row.count(), '管理员列表未看到申请'
        row.locator('button', has_text='审核').click()
        page.wait_for_selector('.el-dialog .el-steps', timeout=10000)
        page.wait_for_timeout(500)
        shot(page, 'audit_dialog')
        page.locator('.el-dialog').last.locator('textarea').fill('E2E 联调通过')
        page.locator('.el-dialog').last.locator('button', has_text='审核通过').click()
        page.wait_for_timeout(400)
        page.locator('.el-message-box button', has_text='确定').click()
        page.wait_for_timeout(1500)
        shot(page, 'audit_done')
        row = page.locator('.el-table__row', has_text=name).first
        assert '已通过' in row.inner_text(), '审核后状态不是已通过'
        print('   审核通过')

        PHASE[0] = 'overview'
        print('== 3. 子空间总览查看生效空间')
        page.goto(a.base + '/space-admin/space/overview')
        page.wait_for_selector('.el-table', timeout=20000)
        page.wait_for_timeout(1000)
        shot(page, 'overview')
        page.locator('.query-card input').first.fill(code)
        page.locator('.query-card button', has_text='查询').click()
        page.wait_for_timeout(1000)
        row = page.locator('.el-table__row', has_text=name).first
        assert row.count() and '已生效' in row.inner_text(), '总览未看到已生效空间'
        row.locator('b.link').click()
        page.wait_for_selector('.space-detail-dialog', timeout=10000)  # R6：详情抽屉已改为 ts-dialog
        page.wait_for_timeout(500)
        shot(page, 'overview_detail')
        print('   空间已生效并可查看详情')

        PHASE[0] = 'portal'
        print('== 4. 子空间门户可访问')
        page.goto(a.base + f'/space/{code.lower()}/home')
        page.wait_for_selector('.space-portal', timeout=20000)
        page.wait_for_timeout(800)
        shot(page, 'portal')
        print('   门户页渲染正常')
        browser.close()

    # 过滤已知噪音
    noise = ('favicon', 'sse', '/resource/sse', 'unreadCount')
    real = [e for e in ERRORS if not any(n in e for n in noise)]
    print('\n== 控制台/请求异常：', len(real))
    for e in real[:30]:
        print('  ', e[:300])
    if ERRORS and not real:
        print('  （仅已知噪音：', len(ERRORS), '条，已忽略）')
    sys.exit(1 if real else 0)


if __name__ == '__main__':
    main()
