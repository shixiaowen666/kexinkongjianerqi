#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W3 生态管理 浏览器级联调（Playwright / Chromium headless）

用途：
  在真实浏览器中跑通 W3 第 1 轮核心链路：
    1. ts_portal 登录 → 门户 /space/fin/join 在线填报（第 1 步表单校验 + 第 2 步进入；营业执照以种子 OSS 经接口提交）→「我的申请」审核中（R7 F-11：管理端代录入口已移除）
    2. ts_admin 登录 → P14 列表看到待审核 → 审核弹窗：预览资质（留痕）→ 选初始分级 CORE → 审核通过
    3. 列表状态变「已通过」→ 详情显示伙伴编号 HB-FIN-xxxxx
    4. 回到 ts_portal：门户「我的申请」进度已通过 + unreadCount ≥ 1（审核结果 AUDIT_RESULT 站内消息）
    5. 任务协同（第 3 轮）：ts_admin P20 创建并分派给 ACTIVE 伙伴「山西省融资担保集团」→ ts_provider /eco-admin/task/my 受理 →
       交付（沙箱无 MinIO，交付步骤用页面内 fetch 调 /task/deliver 带种子 ossId）→ ts_admin P20 验收通过（评分）→ 列表状态「已完成」
    6. 第 4 轮：P20「逾期扫描」→ P19 收件箱出现「任务已逾期」提醒并可打开 → P20 交付物「预览」抽屉（PDF iframe / 下载）
    7. 第 5 轮：受理人页签「查看伙伴门户主页」→ 新标签 URL 含 /space/fin/merchant 与 partnerId=
  每步截图到 shots/w3/，收集 console error / 页面异常 / 失败请求，任一出现即判失败。
用法：python3 e2e_w3_eco.py [--base http://localhost:5177] [--redis-pwd CHANGE_ME_PASSWORD]
前置：前端 dev server(5177) 与后端(8080) 已启动；验证码通过 redis-cli 直读。

版本：v2.0.0-m1   创建：AI研发(W3)   日期：2026-12-11
修改记录：2026-12-13 AI研发(W3) R7：F-11 第 1 步改门户入驻；第 4 步改申请人收消息；弹窗选择器按 R7 UI 同步（.eco-message-dialog / .eco-task-dialog / .eco-task-assign-dialog）
"""
import argparse, os, random, subprocess, sys, time
from playwright.sync_api import sync_playwright

SHOTS = os.path.join(os.path.dirname(__file__), 'shots', 'w3')
ERRORS = []
STEP = 0
PHASE = ['init']


def shot(page, name):
    global STEP
    STEP += 1
    os.makedirs(SHOTS, exist_ok=True)
    page.screenshot(path=os.path.join(SHOTS, f'{STEP:02d}_{name}.png'), full_page=True)


def captcha_code(redis_pwd, uuid):
    auth = ['-a', redis_pwd, '--no-auth-warning'] if redis_pwd else []
    return subprocess.run(['redis-cli', *auth, 'get', f'global:captcha_codes:{uuid}'], capture_output=True, text=True).stdout.strip().strip('"')


def login(page, base, redis_pwd, user, pwd):
    """登录：监听器先于 goto 注册（每次登录仅取 1 次验证码）；/auth/code 限流 10 次/分钟/IP，拿不到 uuid 时退避重试"""
    uuid_holder = {}

    def on_resp(resp):
        if '/auth/code' in resp.url and resp.status == 200:
            try:
                body = resp.json()
                if body.get('code') == 200:
                    uuid_holder['uuid'] = body['data']['uuid']
                else:
                    uuid_holder['limited'] = body.get('msg')
            except Exception:
                pass
    page.on('response', on_resp)
    for attempt in range(5):
        page.goto(base + '/login')
        page.wait_for_selector('input[placeholder*="账号"], input[placeholder*="用户名"], .login-form', timeout=20000)
        page.wait_for_timeout(1500)
        if uuid_holder.get('uuid'):
            break
        print(f'   验证码限流/未就绪（{uuid_holder.get("limited")}），{35}s 后重试 {attempt + 1}/5')
        page.wait_for_timeout(35000)
    page.remove_listener('response', on_resp)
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


def set_space(page, space_id='1001'):
    """确保 X-Space-Id 指向 FIN 空间（store 持久化键）"""
    page.evaluate(f"localStorage.setItem('ts-current-space-id', '\"{space_id}\"')")


def fill_item(dlg, label, value, kind='input'):
    item = dlg.locator('.el-form-item', has_text=label).first
    item.locator('textarea' if kind == 'textarea' else 'input').first.fill(value)


def select_item(page, dlg, label, option_text):
    dlg.locator('.el-form-item', has_text=label).first.locator('.el-select').first.click()
    page.wait_for_timeout(300)
    page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text=option_text).first.click()
    page.wait_for_timeout(200)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--redis-pwd', default=os.environ.get('TS_REDIS_PASSWORD', 'CHANGE_ME_PASSWORD'))
    a = ap.parse_args()
    suffix = time.strftime('%H%M%S')
    name = f'E2E生态科技{suffix}'
    credit = '91140' + ''.join(random.choices('0123456789ABCDEFGHJKLMNPQRTUWXY', k=13))

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
        page = ctx.new_page()
        page.on('console', lambda m: ERRORS.append(f'[{PHASE[0]}][console.{m.type}] {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: ERRORS.append(f'[{PHASE[0]}][pageerror] {e} | {getattr(e, "stack", "")}'[:600]))
        page.on('response', lambda r: ERRORS.append(f'[{PHASE[0]}][http {r.status}] {r.url}') if r.status >= 400 and '/dev-api/' in r.url else None)

        PHASE[0] = 'login-portal'
        print('== 1. 门户访客 ts_portal 登录 → /space/fin/join 在线填报并提交入驻（F-11：管理端代录入口已移除）')
        login(page, a.base, a.redis_pwd, 'ts_portal', 'admin123')
        PHASE[0] = 'portal-join'
        page.goto(a.base + '/space/fin/join')
        page.wait_for_selector('.wizard__form', timeout=20000)
        page.wait_for_timeout(800)
        f = page.locator('.wizard__form')
        f.locator('.el-form-item', has_text='主体名称').locator('input').fill(name)
        f.locator('.el-form-item', has_text='统一社会信用代码').locator('input').fill(credit)
        f.locator('.el-form-item', has_text='主体类型').locator('.el-select').click()
        page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text='数据服务商').first.click()
        f.locator('.el-form-item', has_text='法定代表人').locator('input').fill('E2E法人')
        f.locator('.el-form-item', has_text='注册地址').locator('input').fill('太原市小店区 E2E 路 1 号')
        f.locator('.el-form-item', has_text='联系人').locator('input').fill('E2E联系人')
        f.locator('.el-form-item', has_text='联系电话').locator('input').fill('13900009999')
        f.locator('.el-form-item', has_text='联系邮箱').locator('input').fill(f'e2e{suffix}@test.cn')
        shot(page, 'portal_join_step1')
        page.locator('.wizard__ops button', has_text='下一步').click()
        page.wait_for_timeout(600)
        assert page.locator('.wizard__steps .el-step__title.is-process').first.inner_text().strip() == '资质上传', '门户入驻应进入第 2 步「资质上传」'
        shot(page, 'portal_join_step2')
        # 沙箱无 MinIO 不做真实上传：第 1 步表单校验通过后，以同账号登录态经页面内 fetch 提交（营业执照用种子 OSS 5003），与 W2 e2e 一致
        r = page.evaluate("""async (b) => { const raw = localStorage.getItem('Admin-Token') || ''; let tk = raw; try { tk = JSON.parse(raw); } catch (e) {}
            const res = await fetch('/dev-api/trustspace/portal/join/submit', {method: 'POST', headers: {Authorization: 'Bearer ' + tk, clientid: 'e5cd7e4891bf95d1d19206ce24a7b32e', 'Content-Type': 'application/json'}, body: JSON.stringify(b)});
            return await res.json(); }""", {
            'slug': 'fin', 'subjectName': name, 'creditCode': credit, 'subjectType': 'DATA_SERVICE', 'legalPerson': 'E2E法人', 'registerAddress': '太原市小店区 E2E 路 1 号',
            'contactName': 'E2E联系人', 'contactPhone': '13900009999', 'contactEmail': f'e2e{suffix}@test.cn', 'licenseOssIds': [5003],
            'applyRole': 'SERVICE_PROVIDER', 'industryCodes': ['FIN'], 'capabilityDesc': 'E2E 自动化联调门户入驻，可删除。'})
        assert r.get('code') == 200, f'门户入驻提交失败：{r}'
        page.goto(a.base + '/space/fin/join?tab=mine')
        page.wait_for_selector('[data-testid=join-progress]', timeout=20000)
        page.wait_for_timeout(600)
        prog = page.locator('[data-testid=join-progress]')
        assert name in prog.inner_text() and '审核中' in prog.inner_text(), '门户「我的申请」应显示新申请且为审核中'
        shot(page, 'portal_join_mine')
        print('   门户入驻申请已提交:', name)

        PHASE[0] = 'login-admin'
        print('== 2. 管理员登录审核通过')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        set_space(page)
        PHASE[0] = 'audit'
        page.goto(a.base + '/space-admin/eco/entry')
        page.wait_for_selector('.el-table', timeout=20000)
        page.wait_for_timeout(800)
        page.locator('.query-card input').first.fill(name)
        page.locator('.query-card button', has_text='查询').click()
        page.wait_for_timeout(1000)
        row = page.locator('.el-table__row', has_text=name).first
        assert row.count(), '管理员列表未看到申请'
        row.locator('button', has_text='审核').click()
        page.wait_for_selector('.el-dialog.entry-audit-dialog .el-steps', timeout=10000)
        page.wait_for_timeout(500)
        shot(page, 'audit_dialog')
        adlg = page.locator('.el-dialog').last
        adlg.locator('button', has_text='预览').click()
        page.wait_for_timeout(800)
        shot(page, 'audit_qual_preview')
        select_item(page, adlg, '初始分级', '核心')
        adlg.locator('textarea').fill('E2E 联调通过')
        adlg.locator('button', has_text='审核通过').click()
        page.wait_for_timeout(400)
        page.locator('.el-message-box button', has_text='确定').click()
        page.wait_for_timeout(1800)
        shot(page, 'audit_done')
        page.locator('.query-card button', has_text='查询').click()
        page.wait_for_timeout(1000)
        row = page.locator('.el-table__row', has_text=name).first
        assert '已通过' in row.inner_text(), '审核后状态不是已通过'
        print('   审核通过')

        PHASE[0] = 'detail'
        print('== 3. 详情显示伙伴编号')
        # R6 UI：已通过行操作文字链按墨刀 025 改为「查看档案」（原「详情」）
        row.locator('button', has_text='查看档案').click()
        page.wait_for_selector('.el-dialog.entry-audit-dialog .el-steps', timeout=10000)
        page.wait_for_timeout(600)
        shot(page, 'detail_partner_no')
        txt = page.locator('.el-dialog').last.inner_text()
        assert 'HB-FIN-' in txt, '详情未显示 HB-FIN 伙伴编号'
        partner_no = txt[txt.index('HB-FIN-'):txt.index('HB-FIN-') + 12]
        print('   伙伴编号:', partner_no)
        page.locator('.el-dialog').last.locator('button', has_text='关闭').click()

        PHASE[0] = 'message'
        print('== 4. 申请人（ts_portal）收到审核结果站内消息（unreadCount ≥ 1）')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_portal', 'admin123')
        page.goto(a.base + '/space/fin/join?tab=mine')
        page.wait_for_selector('[data-testid=join-progress]', timeout=20000)
        page.wait_for_timeout(800)
        shot(page, 'portal_join_approved')
        assert '已通过' in page.locator('[data-testid=join-progress]').inner_text() or '入驻完成' in page.locator('[data-testid=join-progress]').inner_text(), '门户「我的申请」进度未显示已通过'
        api = page.evaluate("""async () => { const raw = localStorage.getItem('Admin-Token') || ''; let tk = raw; try { tk = JSON.parse(raw); } catch (e) {}
            const r = await fetch('/dev-api/trustspace/message/unreadCount', {headers: {Authorization: 'Bearer ' + tk, clientid: 'e5cd7e4891bf95d1d19206ce24a7b32e'}}); return (await r.json()).data; }""")
        print('   申请人未读数：', api)
        assert (api or 0) >= 1, '申请人未收到审核结果消息'

        PHASE[0] = 'task-create'
        print('== 5. 任务协同：ts_admin 创建分派')
        task_title = f'E2E任务{suffix}'
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        set_space(page)
        page.goto(a.base + '/space-admin/eco/task')
        page.wait_for_selector('.el-table', timeout=20000)
        page.wait_for_timeout(800)
        shot(page, 'task_list')
        page.locator('.page-head button', has_text='分派任务').click()
        page.wait_for_selector('.el-dialog.eco-task-assign-dialog', timeout=10000)
        page.wait_for_timeout(500)
        tdlg = page.locator('.el-dialog.eco-task-assign-dialog')
        # 第 1 步：选受理人（受理人选择器：伙伴下拉，仅 ACTIVE）
        rp = tdlg.locator('.receiver-picker')
        page.wait_for_timeout(800)  # 远程下拉首屏加载（仅 ACTIVE 伙伴）
        rp_inp = rp.locator('.el-select input').first
        rp_inp.click(force=True)
        page.wait_for_timeout(300)
        rp_inp.type('融资担保', delay=40)
        page.wait_for_timeout(1200)
        page.locator('.el-select-dropdown__item', has_text='山西省融资担保集团').first.click()
        page.wait_for_timeout(400)
        assert rp.locator('.el-tag', has_text='山西省融资担保集团').count() == 1, '受理人未加入'
        shot(page, 'task_assign_step1')
        tdlg.locator('.el-dialog__footer button', has_text='下一步').click()
        page.wait_for_timeout(400)
        # 第 2 步：填任务
        fill_item(tdlg, '任务名称', task_title)
        select_item(page, tdlg, '任务类型', '资料补充')
        select_item(page, tdlg, '优先级', '高')
        tdlg.locator('.el-form-item', has_text='截止时间').locator('input').first.fill('2030-12-31 18:00:00')
        page.keyboard.press('Enter')
        tdlg.locator('.el-dialog__header').click()  # 收起日期面板（勿按 Escape：会关闭整个弹窗）
        page.wait_for_timeout(300)
        fill_item(tdlg, '任务说明', 'E2E 自动化联调任务，可删除。', 'textarea')
        shot(page, 'task_create_filled')
        tdlg.locator('.el-dialog__footer button', has_text='分派并通知').click()
        page.wait_for_timeout(1800)
        shot(page, 'task_created')
        row = page.locator('.el-table__row', has_text=task_title).first
        assert row.count(), 'P20 列表未出现新任务'
        assert '待受理' in row.inner_text(), '新任务状态不是待受理'
        print('   任务已分派:', task_title)

        PHASE[0] = 'task-accept'
        print('== 6. 伙伴 ts_provider 受理并交付')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_provider', 'admin123')
        set_space(page)
        page.goto(a.base + '/eco-admin/task/my')
        page.wait_for_selector('.el-table', timeout=20000)
        page.wait_for_timeout(800)
        shot(page, 'my_task_list')
        row = page.locator('.el-table__row', has_text=task_title).first
        assert row.count(), '伙伴侧我的任务未看到新任务'
        row.locator('button', has_text='受理').click()
        page.wait_for_timeout(400)
        page.locator('.el-message-box button', has_text='确定').click()
        page.wait_for_timeout(1500)
        shot(page, 'my_task_accepted')
        row = page.locator('.el-table__row', has_text=task_title).first
        assert '进行中' in row.inner_text(), '受理后状态不是进行中'
        row.locator('button', has_text='详情').click()
        page.wait_for_selector('.el-dialog.eco-task-dialog .el-steps', timeout=10000)
        page.wait_for_timeout(500)
        shot(page, 'my_task_detail')
        task_id = page.evaluate("""async (title) => { const raw = localStorage.getItem('Admin-Token') || ''; let tk = raw; try { tk = JSON.parse(raw); } catch (e) {} const h = {Authorization: 'Bearer ' + tk, clientid: 'e5cd7e4891bf95d1d19206ce24a7b32e', 'Content-Type': 'application/json', 'X-Space-Id': '1001'};
            const l = await (await fetch('/dev-api/trustspace/task/my?pageNum=1&pageSize=50&keyword=' + encodeURIComponent(title), {headers: h})).json();
            const t = (l.rows || [])[0]; if (!t) return null;
            // 沙箱无 MinIO：交付物上传用种子 ossId 直调接口（版本累加 + 提交验收）
            const d = await (await fetch('/dev-api/trustspace/task/deliver', {method: 'POST', headers: h, body: JSON.stringify({taskId: t.taskId, ossIds: [5003], opinion: 'E2E 交付 v1'})})).json();
            return d.code === 200 ? t.taskId : 'ERR:' + d.msg; }""", task_title)
        assert task_id and not str(task_id).startswith('ERR'), f'交付失败: {task_id}'
        page.locator('.el-dialog.eco-task-dialog .el-dialog__footer button', has_text='关 闭').click()
        page.wait_for_timeout(300)
        page.reload()
        page.wait_for_selector('.el-table', timeout=20000)
        page.wait_for_timeout(1000)
        shot(page, 'my_task_submitted')
        row = page.locator('.el-table__row', has_text=task_title).first
        assert '待验收' in row.inner_text(), '交付后伙伴侧状态不是待验收'
        print('   已受理并交付, taskId =', task_id)

        PHASE[0] = 'task-acceptance'
        print('== 7. ts_admin 验收通过')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        set_space(page)
        page.goto(a.base + '/space-admin/eco/task')
        page.wait_for_selector('.el-table', timeout=20000)
        page.wait_for_timeout(800)
        page.locator('.query-card input').first.fill(task_title)
        page.locator('.query-card button', has_text='查询').click()
        page.wait_for_timeout(1000)
        row = page.locator('.el-table__row', has_text=task_title).first
        assert '待验收' in row.inner_text(), '运营侧状态不是待验收'
        row.locator('button', has_text='详情').click()
        page.wait_for_selector('.el-dialog.eco-task-dialog .el-steps', timeout=10000)
        page.wait_for_timeout(500)
        shot(page, 'task_deliverables')
        assert page.locator('.el-dialog.eco-task-dialog .ts-file-card', has_text='v1').count() >= 1, '详情未显示 v1 交付物'
        page.locator('.el-dialog.eco-task-dialog .el-dialog__footer button', has_text='验收通过').click()
        page.wait_for_selector('.el-dialog:not(.eco-task-dialog):visible', timeout=10000)
        page.wait_for_timeout(400)
        adlg = page.locator('.el-dialog:visible').last
        adlg.locator('.el-rate__item').nth(4).click()
        adlg.locator('textarea').fill('E2E 验收通过')
        shot(page, 'task_acceptance_dialog')
        adlg.locator('.el-dialog__footer button', has_text='通过').click()
        page.wait_for_timeout(1800)
        if page.locator('.el-dialog.eco-task-dialog').count():
            page.locator('.el-dialog.eco-task-dialog .el-dialog__footer button', has_text='关 闭').click()
            page.wait_for_timeout(300)
        page.locator('.query-card button', has_text='查询').click()
        page.wait_for_timeout(1000)
        shot(page, 'task_done')
        row = page.locator('.el-table__row', has_text=task_title).first
        assert '已完成' in row.inner_text(), '验收后状态不是已完成'
        print('   任务已完成')

        PHASE[0] = 'overdue-scan'
        print('== 8. 逾期扫描（P20 手动触发，定时任务同逻辑）')
        page.locator('.query-card button', has_text='重置').click()
        page.wait_for_timeout(800)
        page.locator('.page-head .btn-overdue-scan').click()
        page.wait_for_selector('.el-message-box', timeout=10000)
        page.locator('.el-message-box button', has_text='确定').click()
        page.wait_for_timeout(2000)
        shot(page, 'overdue_scan_done')
        toast = page.locator('.el-message--success', has_text='逾期任务')
        assert toast.count() >= 1 or page.locator('.el-message', has_text='扫描').count() >= 1, '未出现逾期扫描结果提示'
        overdue_rows = page.locator('.el-table__row', has_text='逾期')
        assert overdue_rows.count() >= 1, 'P20 列表未见逾期任务'
        print('   逾期扫描完成，列表逾期任务 ≥1')

        PHASE[0] = 'overdue-message'
        print('== 9. 消息中心出现逾期提醒（分派人 ts_admin 收件箱）')
        page.goto(a.base + '/space-admin/eco/message')
        page.wait_for_selector('.el-table', timeout=20000)
        page.wait_for_timeout(1200)
        shot(page, 'message_inbox')
        mrow = page.locator('.el-table__row', has_text='任务已逾期').first
        assert mrow.count(), '收件箱未出现「任务已逾期」提醒'
        mrow.click()
        page.wait_for_timeout(1200)
        shot(page, 'message_overdue_detail')
        page.wait_for_selector('.el-dialog.eco-message-dialog', timeout=10000)
        dtxt = page.locator('.el-dialog.eco-message-dialog').inner_text()
        assert '已逾期' in dtxt and ('RW' in dtxt or '截止' in dtxt), '逾期消息详情内容不符'
        page.locator('.el-dialog.eco-message-dialog .el-dialog__footer button', has_text='关 闭').click()
        page.wait_for_timeout(400)
        print('   逾期提醒已出现并可打开')

        PHASE[0] = 'preview'
        print('== 10. 交付物在线预览抽屉')
        page.goto(a.base + '/space-admin/eco/task')
        page.wait_for_selector('.el-table', timeout=20000)
        page.wait_for_timeout(800)
        page.locator('.query-card input').first.fill(task_title)
        page.locator('.query-card button', has_text='查询').click()
        page.wait_for_timeout(1000)
        row = page.locator('.el-table__row', has_text=task_title).first
        row.locator('button', has_text='详情').click()
        page.wait_for_selector('.el-dialog.eco-task-dialog .el-steps', timeout=10000)
        page.wait_for_timeout(500)
        page.locator('.el-dialog.eco-task-dialog .btn-preview').first.click()
        page.wait_for_selector('.el-drawer:visible .file-preview', timeout=10000)
        page.wait_for_timeout(800)
        shot(page, 'deliverable_preview_drawer')
        pv = page.locator('.el-drawer:visible', has_text='预览 ·').last
        assert pv.count(), '预览抽屉未打开'
        ptxt = pv.inner_text()
        assert 'license-3.pdf' in ptxt and ('PDF' in ptxt or '下载' in ptxt), f'预览抽屉内容不符: {ptxt[:120]}'
        assert pv.locator('.file-preview__iframe, .file-preview__img, .el-result').count() >= 1, '预览区域未渲染'
        print('   预览抽屉：PDF iframe / 下载按钮已渲染')
        page.keyboard.press('Escape')
        page.wait_for_timeout(400)

        PHASE[0] = 'portal-preview'
        print('== 11. 查看伙伴门户主页（受理人页签 → 新标签 /space/fin/merchant?partnerId=）')
        btn = page.locator('.el-dialog.eco-task-dialog .btn-portal-preview').first
        assert btn.count(), '受理人页签未显示「查看伙伴门户主页」按钮'
        with ctx.expect_page(timeout=15000) as popup_info:
            btn.click()
        newp = popup_info.value
        newp.wait_for_load_state('domcontentloaded', timeout=20000)
        newp.wait_for_timeout(1500)
        shot(newp, 'partner_portal_merchant')
        assert '/space/fin/merchant' in newp.url and 'partnerId=' in newp.url, f'新页 URL 不符: {newp.url}'
        print('   新页 URL:', newp.url)
        newp.close()
        browser.close()

    noise = ('favicon', 'sse', '/resource/sse')
    # 沙箱无 MinIO：预览抽屉 iframe/img 直链（sys_oss.url → 127.0.0.1:9000）加载 404 属环境噪音，仅在 preview 阶段忽略该签名
    real = [e for e in ERRORS if not any(n in e for n in noise)
            and not (e.startswith('[preview]') and 'Failed to load resource' in e and '404' in e)]
    print('\n== 控制台/请求异常：', len(real))
    for e in real[:30]:
        print('  ', e[:300])
    if ERRORS and not real:
        print('  （仅已知噪音：', len(ERRORS), '条，已忽略）')
    print('== 步骤：', STEP, '截图 →', SHOTS)
    sys.exit(1 if real else 0)


if __name__ == '__main__':
    main()
