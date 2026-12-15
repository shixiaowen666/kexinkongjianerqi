#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W5 CRM 浏览器级联调（Playwright / Chromium headless）

用途：
  在真实浏览器中以 ts_admin 跑通：P10 登记线索 → 详情跟进 → 转商机 → P11 看板拖拽到「需求确认」（确认弹窗）
  → 详情关联一期订单并赢单 → 列表显示「赢单」且项目自动生成（ts_project PENDING，查库校验）
  → P14 进入项目填周报 → 发起验收 → ts_leader 登录 P15 确认 → 发起结项 → ts_leader 确认 → 项目详情只读（12 步）。
  每步截图到 shots/w5/，收集 console error / 页面异常 / 失败请求，任一出现即判失败。结束后清理本次数据。
用法：python3 e2e_w5_crm.py [--base http://localhost:5177] [--redis-pwd CHANGE_ME_PASSWORD]
前置：前端 dev server(5177) 与后端(8080) 已启动；验证码通过 redis-cli 直读。

版本：v2.0.0-m0   创建：AI研发   日期：2026-12-12
"""
import argparse
import os
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from e2e_golden_sample import captcha_code, login, logout  # noqa: E402,F401

SHOTS = os.path.join(os.path.dirname(__file__), 'shots', 'w5')
ERRORS = []
STEP = 0
PHASE = ['init']
TAG = 'E2EW5-' + time.strftime('%H%M%S')


def shot(page, name):
    global STEP
    STEP += 1
    os.makedirs(SHOTS, exist_ok=True)
    page.screenshot(path=os.path.join(SHOTS, f'{STEP:02d}_{name}.png'), full_page=True)


def sql(q):
    env = dict(os.environ, PGPASSWORD=os.environ.get('TS_DB_PASSWORD', 'CHANGE_ME_PASSWORD'))
    return subprocess.run(['psql', '-h', 'localhost', '-U', 'trustspace', '-d', 'trustspace', '-tAc', q],
                          capture_output=True, text=True, env=env).stdout.strip()


def cleanup():
    sql("delete from ts_todo where (biz_type='CLUE' and biz_id in (select clue_id from ts_clue where clue_name like 'E2EW5-%'))"
        " or (biz_type='OPPORTUNITY' and biz_id in (select opportunity_id from ts_opportunity where opportunity_name like 'E2EW5-%'))"
        " or (biz_type='PROJECT' and biz_id in (select project_id from ts_project where project_name like 'E2EW5-%'))")
    pj = "select project_id from ts_project where project_name like 'E2EW5-%'"
    sql(f"delete from ts_message_read where message_id in (select message_id from ts_message where biz_type='PROJECT' and biz_id in ({pj}))")
    sql(f"delete from ts_message where biz_type='PROJECT' and biz_id in ({pj})")
    sql(f"delete from ts_attachment where biz_type='PROJECT' and biz_id in (select deliverable_id from ts_project_deliverable where project_id in ({pj}))")
    for t in ('ts_project_member', 'ts_project_milestone', 'ts_project_weekly', 'ts_project_deliverable', 'ts_project_minutes', 'ts_project_acceptance'):
        sql(f"delete from {t} where project_id in ({pj})")
    sql("delete from ts_project where project_name like 'E2EW5-%'")
    sql("delete from ts_opportunity_stage_log where opportunity_id in (select opportunity_id from ts_opportunity where opportunity_name like 'E2EW5-%')")
    sql("delete from ts_opportunity_member where opportunity_id in (select opportunity_id from ts_opportunity where opportunity_name like 'E2EW5-%')")
    sql("delete from ts_opportunity where opportunity_name like 'E2EW5-%'")
    sql("delete from ts_clue_follow where clue_id in (select clue_id from ts_clue where clue_name like 'E2EW5-%')")
    sql("delete from ts_sensitive_view_log where obj_type='CLUE' and obj_id in (select clue_id from ts_clue where clue_name like 'E2EW5-%')")
    sql("delete from ts_clue where clue_name like 'E2EW5-%'")


def drawer_of(page, text):
    """管理端布局自带一个空 el-drawer（设置面板），按内容定位本页抽屉"""
    d = page.locator('.el-drawer').filter(has_text=text).first
    d.wait_for(state='visible', timeout=10000)
    return d


def dialog_of(page, text):
    """阶段 2 UI：详情抽屉改为居中 el-dialog.ts-dialog，按内容定位可见弹窗"""
    d = page.locator('.el-dialog:visible').filter(has_text=text).first
    d.wait_for(state='visible', timeout=10000)
    return d


def select_option(page, container, label, option_text):
    container.locator('.el-form-item', has_text=label).locator('.el-select').first.click()
    page.wait_for_timeout(300)
    page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text=option_text).first.click()
    page.wait_for_timeout(200)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--redis-pwd', default='CHANGE_ME_PASSWORD')
    a = ap.parse_args()
    clue_name = f'{TAG} 晋能集团数据服务'
    used = set(x.strip() for x in sql("select order_no from ts_opportunity where stage='WON' and order_no is not null").splitlines())
    order_no = next(o for o in sql("select order_no from ts_p1_order order by order_time desc limit 30").splitlines() if o.strip() not in used).strip()
    print('   使用一期订单:', order_no)
    passed = 0

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1600, 'height': 960}, locale='zh-CN')
        page = ctx.new_page()
        page.on('console', lambda m: ERRORS.append(f'[{PHASE[0]}][console.{m.type}] {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: ERRORS.append(f'[{PHASE[0]}][pageerror] {e} | {getattr(e, "stack", "")}'[:600]))
        page.on('response', lambda r: ERRORS.append(f'[{PHASE[0]}][http {r.status}] {r.url}') if r.status >= 400 and '/dev-api/' in r.url else None)

        try:
            PHASE[0] = 'login'
            print('== 1. ts_admin 登录 → 线索管理')
            login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
            page.goto(a.base + '/eco-admin/crm/clue')
            page.wait_for_selector('.el-table', timeout=20000)
            page.wait_for_timeout(1000)
            shot(page, 'clue_list')
            assert page.locator('.el-table__row').count() > 0, '线索列表为空'
            assert page.locator('.el-table .row-od-warn, .el-table .row-od-danger').count() > 0, '列表无超期标色行'
            passed += 1

            PHASE[0] = 'clue-create'
            print('== 2. 登记线索')
            page.locator('.page-head button', has_text='登记线索').click()
            page.wait_for_selector('.el-dialog', timeout=10000)
            dlg = page.locator('.el-dialog').last
            dlg.locator('.el-form-item', has_text='线索名称').locator('input').fill(clue_name)
            dlg.locator('.el-form-item', has_text='客户名称').locator('input').fill('晋能控股集团')
            select_option(page, dlg, '来源渠道', '展会')
            select_option(page, dlg, '所属行业', '工业能源')
            dlg.locator('.el-form-item', has_text='线索等级').locator('.el-radio-button', has_text='A').click()
            dlg.locator('.el-form-item', has_text='联系人').first.locator('input').fill('王处长')
            dlg.locator('.el-form-item', has_text='联系电话').locator('input').fill('13912345678')
            dlg.locator('.el-form-item', has_text='预算').locator('input').fill('500000')
            # 负责人指定 ts_manager1（客户经理一部），使后续验收由 ts_leader（一部负责人）确认
            dlg.locator('.el-form-item', has_text='负责人').locator('.el-select').click()
            page.wait_for_timeout(300)
            dlg.locator('.el-form-item', has_text='负责人').locator('input').first.fill('赵强')
            page.wait_for_timeout(1200)
            page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text='赵强').first.click()
            page.wait_for_timeout(200)
            dlg.locator('.el-form-item', has_text='需求意向').locator('textarea').fill('E2E：能源企业碳排数据服务，自动化联调创建，可删除。')
            shot(page, 'clue_form_filled')
            dlg.locator('button', has_text='登记').click()
            page.wait_for_timeout(1500)
            shot(page, 'clue_created')
            row = page.locator('.el-table__row', has_text=clue_name).first
            assert row.count(), '列表未出现新线索'
            assert '待跟进' in row.inner_text(), '新线索状态不是待跟进'
            passed += 1

            PHASE[0] = 'clue-export'
            print('== 3. 线索导出下载（xlsx）')
            with page.expect_download(timeout=30000) as dl_info:
                page.locator('.page-head button', has_text='导出').click()
            dl = dl_info.value
            dl_path = dl.path()
            page.wait_for_timeout(800)
            raw = open(dl_path, 'rb').read()
            print('   下载文件:', dl.suggested_filename, len(raw), 'bytes')
            assert dl.suggested_filename.endswith('.xlsx'), '导出文件名不是 .xlsx'
            assert len(raw) > 1000 and raw[:2] == b'PK', '导出文件为空或不是 xlsx(zip)'
            shot(page, 'clue_exported')
            passed += 1

            PHASE[0] = 'clue-follow'
            print('== 4. 详情抽屉：查看完整电话 + 跟进')
            row.locator('b.link').click()
            drawer = dialog_of(page, '线索详情')
            page.wait_for_timeout(800)
            assert '****' in drawer.inner_text(), '详情电话未脱敏'
            drawer.locator('button', has_text='查看完整').click()
            page.wait_for_timeout(800)
            assert '13912345678' in drawer.inner_text(), 'plain 查看未返回完整号码'
            shot(page, 'clue_detail_plain')
            drawer.locator('button', has_text='添加跟进记录').click()
            fdlg = page.locator('.el-dialog.follow-card:visible').first
            fdlg.wait_for(state='visible', timeout=10000)
            fdlg.locator('.follow-card textarea, textarea').first.fill('E2E：电话沟通，客户明确有预算，约下周上门。')
            fdlg.locator('button', has_text='保存跟进记录').click()
            page.wait_for_timeout(1200)
            shot(page, 'clue_followed')
            drawer = dialog_of(page, '线索详情')
            assert '跟进中' in drawer.inner_text() and 'E2E：电话沟通' in drawer.inner_text(), '跟进后状态/记录未更新'
            passed += 1

            PHASE[0] = 'clue-convert'
            print('== 5. 转商机')
            drawer.locator('.el-dialog__footer button', has_text='转为商机').click()
            page.wait_for_selector('.el-dialog', timeout=10000)
            cdlg = page.locator('.el-dialog').last
            amt = cdlg.locator('.el-form-item', has_text='预计金额').locator('input')
            if not amt.input_value():
                amt.fill('500000')
            cdlg.locator('.el-form-item', has_text='预计签约').locator('input').fill(time.strftime('%Y-%m-%d', time.localtime(time.time() + 45 * 86400)))
            page.keyboard.press('Enter')
            page.wait_for_timeout(300)
            shot(page, 'convert_dialog')
            cdlg.locator('button', has_text='确认转化').click()
            page.wait_for_selector('.el-message-box', timeout=10000)
            page.locator('.el-message-box button', has_text='留在本页').click()
            page.wait_for_timeout(1200)
            # F-16：转商机后默认列表不再展示，需切到「已转化」页签
            assert page.locator('.el-table__row', has_text=clue_name).count() == 0, 'F-16：已转化线索仍出现在默认列表'
            page.locator('.el-tabs__item', has_text='已转化').click()
            page.wait_for_timeout(1200)
            shot(page, 'clue_converted')
            row = page.locator('.el-table__row', has_text=clue_name).first
            assert row.count() and '已转商机' in row.inner_text(), '「已转化」页签未显示已转商机线索'
            opp_id = sql(f"select opportunity_id from ts_clue where clue_name='{clue_name}'")
            assert opp_id, '线索未回链 opportunity_id'
            passed += 1

            PHASE[0] = 'board-drag'
            print('== 6. 商机看板拖拽 → 需求确认')
            page.goto(a.base + '/eco-admin/crm/opportunity?view=board')
            page.wait_for_selector('.board', timeout=20000)
            page.wait_for_timeout(1200)
            shot(page, 'opp_board')
            card = page.locator('.opp-card', has_text=clue_name).first
            assert card.count(), '看板未出现新商机'
            # 阶段 2 UI：看板上方多了统计卡 + 竖排筛选，先把看板滚到视口顶部，避免 Playwright 在 mousedown 后自动滚动导致 dragstart 命中错误卡片
            page.evaluate("document.querySelector('.board').scrollIntoView({ block: 'start' })")
            page.wait_for_timeout(400)
            target = page.locator('.board-col').nth(1)
            card.drag_to(target.locator('.board-col__body'), target_position={'x': 60, 'y': 40})
            page.wait_for_selector('.el-dialog', timeout=10000)
            page.wait_for_timeout(500)
            sdlg = page.locator('.el-dialog').last
            assert '需求确认' in sdlg.inner_text(), '拖拽确认弹窗未预选需求确认'
            sdlg.locator('textarea').fill('E2E：客户确认需求范围')
            shot(page, 'stage_dialog')
            sdlg.locator('button', has_text='确认变更').click()
            page.wait_for_timeout(1500)
            shot(page, 'board_after_drag')
            assert page.locator('.board-col').nth(1).locator('.opp-card', has_text=clue_name).count(), '商机未出现在需求确认列'
            assert sql(f"select stage||'|'||win_rate from ts_opportunity where opportunity_id={opp_id}") == 'CONFIRM|40', '库中阶段未更新'
            passed += 1

            PHASE[0] = 'win'
            print('== 7. 详情关联订单并赢单')
            page.locator('.board-col').nth(1).locator('.opp-card', has_text=clue_name).first.click()
            odr = dialog_of(page, '商机详情')
            page.wait_for_timeout(800)
            assert odr.locator('.ts-timeline > li').count() >= 2, '阶段日志不足 2 条'  # 阶段 E：el-timeline → ts-timeline 积木
            shot(page, 'opp_detail')
            odr.locator('.el-dialog__footer button', has_text='赢单').click()
            page.wait_for_timeout(500)
            wdlg = page.locator('.el-dialog:visible').filter(has_text='关联订单并生成项目').first
            wdlg.wait_for(state='visible', timeout=10000)
            # 阶段 2 UI：orderPicker 由下拉改为「搜索 + 表格单选」
            wdlg.locator('.order-picker input').first.fill(order_no)
            page.keyboard.press('Enter')
            page.wait_for_timeout(1200)
            wdlg.locator('.order-picker .el-table__row', has_text=order_no).first.click()
            page.wait_for_timeout(500)
            assert order_no in (wdlg.locator('.order-picker__picked').inner_text() if wdlg.locator('.order-picker__picked').count() else ''), '订单未选中'
            shot(page, 'win_dialog')
            wdlg.locator('button', has_text='确认赢单').click()
            page.wait_for_selector('.el-message-box', timeout=15000)
            assert '自动生成交付项目' in page.locator('.el-message-box').inner_text(), '赢单成功提示缺失'
            page.locator('.el-message-box button', has_text='留在本页').click()
            page.wait_for_timeout(1500)
            shot(page, 'won_detail')
            assert '已赢单' in dialog_of(page, '商机详情').inner_text(), '详情未显示已赢单'
            passed += 1

            PHASE[0] = 'verify'
            print('== 8. F-17 默认列表不含 WON →「已赢单」页签显示 + 项目自动生成')
            page.keyboard.press('Escape')
            page.goto(a.base + '/eco-admin/crm/opportunity')
            page.wait_for_selector('.el-table', timeout=20000)
            page.locator('.query-card input').first.fill(TAG)
            page.locator('.query-card button', has_text='查询').click()
            page.wait_for_timeout(1200)
            assert page.locator('.el-table__row', has_text=clue_name).count() == 0, 'F-17：赢单商机仍出现在默认列表'
            page.locator('.el-tabs__item', has_text='已赢单').click()
            page.wait_for_timeout(1200)
            shot(page, 'opp_list_won')
            orow = page.locator('.el-table__row', has_text=clue_name).first
            assert orow.count() and '赢单' in orow.inner_text() and order_no in orow.inner_text(), '「已赢单」页签未显示赢单/订单'
            prow = sql(f"select project_status||'|'||order_no||'|'||owner_user_id from ts_project where opportunity_id={opp_id}")
            assert prow.startswith('PENDING|' + order_no), f'项目未自动生成或字段不符: {prow}'
            assert sql(f"select count(*) from ts_opportunity where opportunity_id={opp_id} and stage='WON' and sign_date is not null and sign_amount > 0") == '1', 'sign_* 未回填'
            project_id = sql(f"select project_id from ts_project where opportunity_id={opp_id}")
            print('   项目已生成:', sql(f"select project_no from ts_project where project_id={project_id}"))
            passed += 1

            PHASE[0] = 'opp-drill'
            print('== 9. W7 下钻参数：?stageList=NEGOTIATE 打开商机列表 → 结果全为商务谈判')
            page.goto(a.base + '/eco-admin/crm/opportunity?stageList=NEGOTIATE&industryCodes=')
            page.wait_for_selector('.el-table', timeout=20000)
            page.wait_for_timeout(1500)
            shot(page, 'opp_list_drill_negotiate')
            drows = page.locator('.el-table__row')
            n = drows.count()
            assert n > 0, '下钻列表为空（种子应含 NEGOTIATE 商机）'
            stages = [drows.nth(i).locator('td').nth(2).inner_text().strip() for i in range(n)]
            assert all('商务谈判' in drows.nth(i).inner_text() for i in range(n)), f'下钻结果含非商务谈判行：{stages}'
            expect_n = int(sql("select count(*) from ts_opportunity where del_flag='0' and stage='NEGOTIATE'"))
            total_txt = page.locator('.el-pagination__total').inner_text() if page.locator('.el-pagination__total').count() else ''
            assert str(expect_n) in total_txt or n == expect_n, f'下钻总数不符：页面 {total_txt or n} / 库 {expect_n}'
            assert page.locator('.el-select__tags, .el-select__selection').filter(has_text='商务谈判').count() > 0, '阶段筛选框未回填商务谈判'
            passed += 1

            PHASE[0] = 'project-scan'
            print('== 10. 项目管理：ts_admin 点「超期扫描」→ 成功提示（同日幂等）')
            page.goto(a.base + '/eco-admin/crm/project')
            page.wait_for_selector('.el-table', timeout=20000)
            page.wait_for_timeout(800)
            scan_btn = page.locator('.page-head button', has_text='超期扫描')
            assert scan_btn.count() == 1, '管理员未看到超期扫描按钮'
            scan_btn.click()
            page.wait_for_selector('.el-message--success', timeout=15000)
            msg = page.locator('.el-message--success').last.inner_text()
            assert '扫描' in msg and '新置延期' in msg, f'扫描提示异常：{msg}'
            print('   ', msg)
            shot(page, 'project_overdue_scan')
            assert sql("select count(*) from ts_project where del_flag='0' and plan_end_date < current_date and project_status in ('PENDING','IN_PROGRESS')") == '0', '扫描后仍有过期未置 DELAYED 的项目'
            passed += 1

            PHASE[0] = 'project-weekly'
            print('== 11. 项目管理：进入项目填周报')
            page.goto(a.base + f'/eco-admin/crm/project?projectId={project_id}&tab=weekly')
            pdr = dialog_of(page, '项目编号')
            page.wait_for_timeout(1000)
            assert '待启动' in pdr.inner_text(), '项目初始状态不是待启动'
            shot(page, 'project_detail')
            pdr.locator('.weekly-card .el-slider__input input').fill('60')
            page.keyboard.press('Enter')
            pdr.locator('.weekly-card textarea').first.fill('E2E：本周完成数据接入与清洗，进度 60%。')
            pdr.locator('.weekly-card button', has_text='提交周报').click()
            page.wait_for_timeout(1500)
            shot(page, 'project_weekly_saved')
            pdr = dialog_of(page, '项目编号')
            assert '进行中' in pdr.inner_text() and 'E2E：本周完成' in pdr.inner_text(), '周报后状态未变进行中或记录缺失'
            assert sql(f"select project_status||'|'||progress from ts_project where project_id={project_id}") == 'IN_PROGRESS|60', '库中状态/进度未更新'
            passed += 1

            PHASE[0] = 'project-milestone-sort'
            print('== 12. 里程碑新建 ×2 + 上下箭头排序')
            pdr.locator('.el-tabs__item', has_text='项目计划').click()
            page.wait_for_timeout(500)
            for nm, dt in (('E2E-里程碑A', '2026-12-20'), ('E2E-里程碑B', '2026-12-25')):
                pdr.locator('button', has_text='新建里程碑').click()
                page.wait_for_selector('.el-dialog', timeout=10000)
                mdlg = page.locator('.el-dialog:visible').last
                mdlg.locator('.el-form-item', has_text='名称').locator('input').fill(nm)
                mdlg.locator('.el-form-item', has_text='计划日期').locator('input').fill(dt)
                page.keyboard.press('Enter')
                page.wait_for_timeout(300)
                mdlg.locator('button', has_text='保存').click()
                page.wait_for_timeout(1200)
            pdr = dialog_of(page, '项目编号')
            rows = pdr.locator('.gantt-row')
            assert rows.count() == 2, f'里程碑数不是 2：{rows.count()}'
            names_before = [rows.nth(i).locator('.gantt-row__name').inner_text() for i in range(2)]
            assert 'A' in names_before[0] and 'B' in names_before[1], f'初始顺序异常 {names_before}'
            shot(page, 'milestone_before_sort')
            rows.first.locator('button[title="下移"]').click()
            page.wait_for_timeout(1500)
            pdr = dialog_of(page, '项目编号')
            rows = pdr.locator('.gantt-row')
            names_after = [rows.nth(i).locator('.gantt-row__name').inner_text() for i in range(2)]
            assert 'B' in names_after[0] and 'A' in names_after[1], f'下移后顺序未变 {names_after}'
            db_order = sql(f"select string_agg(milestone_name, ',' order by sort_no) from ts_project_milestone where project_id={project_id}")
            assert db_order == 'E2E-里程碑B,E2E-里程碑A', f'库中 sort_no 未更新：{db_order}'
            shot(page, 'milestone_after_sort')
            passed += 1

            PHASE[0] = 'project-accept-initiate'
            print('== 13. 发起验收')
            pdr.locator('.el-dialog__footer button', has_text='发起验收').click()
            page.wait_for_selector('.el-dialog', timeout=10000)
            adlg = page.locator('.el-dialog:visible').last
            adlg.locator('textarea').fill('E2E：交付物齐备，申请验收')
            shot(page, 'accept_initiate_dialog')
            adlg.locator('button', has_text='提交').click()
            page.wait_for_timeout(1500)
            assert '待部门负责人确认' in dialog_of(page, '项目编号').inner_text(), '发起验收后未显示待确认提示'
            assert sql(f"select acceptance_status from ts_project where project_id={project_id}") == 'PENDING', '库中 acceptance_status 不是 PENDING'
            passed += 1

            PHASE[0] = 'leader-confirm-accept'
            print('== 14. ts_leader 登录 P15 确认验收')
            page.keyboard.press('Escape')
            logout(page, a.base)
            login(page, a.base, a.redis_pwd, 'ts_leader', 'admin123')
            page.goto(a.base + '/eco-admin/crm/acceptance')
            page.wait_for_selector('.el-table', timeout=20000)
            page.wait_for_timeout(1200)
            shot(page, 'acceptance_queue')
            arow = page.locator('.el-table__row', has_text=clue_name).first
            assert arow.count(), '待验收队列未看到项目'
            arow.locator('button', has_text='确认验收').click()
            page.wait_for_selector('.el-dialog', timeout=10000)
            page.wait_for_timeout(800)
            cdlg2 = page.locator('.el-dialog').last
            assert 'E2E：交付物齐备' in cdlg2.inner_text(), '确认弹窗未显示发起说明'
            cdlg2.locator('textarea').fill('E2E：验收通过')
            shot(page, 'accept_confirm_dialog')
            cdlg2.locator('button', has_text='通过').last.click()
            page.wait_for_selector('.el-message-box', timeout=10000)
            page.locator('.el-message-box button', has_text='确定').click()
            page.wait_for_timeout(1500)
            assert sql(f"select project_status||'|'||acceptance_status from ts_project where project_id={project_id}") == 'DELIVERED|PASS', '验收通过后状态不是 DELIVERED'
            shot(page, 'accept_confirmed')
            passed += 1

            PHASE[0] = 'close'
            print('== 15. 负责人发起结项 → ts_leader 确认结项')
            logout(page, a.base)
            login(page, a.base, a.redis_pwd, 'ts_manager1', 'admin123')
            page.goto(a.base + f'/eco-admin/crm/project?projectId={project_id}')
            pdr = dialog_of(page, '项目编号')
            page.wait_for_timeout(1000)
            assert '已交付' in pdr.inner_text(), '负责人视角状态不是已交付'
            pdr.locator('.el-dialog__footer button', has_text='发起结项').click()
            page.wait_for_selector('.el-dialog', timeout=10000)
            page.locator('.el-dialog:visible').last.locator('textarea').fill('E2E：项目交付完成，申请结项')
            page.locator('.el-dialog:visible').last.locator('button', has_text='提交').click()
            page.wait_for_timeout(1500)
            assert sql(f"select acceptance_status from ts_project where project_id={project_id}") == 'CLOSING', '发起结项后不是 CLOSING'
            shot(page, 'close_initiated')
            page.keyboard.press('Escape')
            logout(page, a.base)
            login(page, a.base, a.redis_pwd, 'ts_leader', 'admin123')
            page.goto(a.base + f'/eco-admin/crm/acceptance?projectId={project_id}')
            page.wait_for_selector('.el-dialog', timeout=20000)
            page.wait_for_timeout(1000)
            cdlg3 = page.locator('.el-dialog').last
            assert '确认结项' in cdlg3.inner_text(), '未打开结项确认弹窗'
            cdlg3.locator('textarea').fill('E2E：同意结项')
            shot(page, 'close_confirm_dialog')
            cdlg3.locator('button', has_text='通过').last.click()
            page.wait_for_selector('.el-message-box', timeout=10000)
            page.locator('.el-message-box button', has_text='确定').click()
            page.wait_for_timeout(1500)
            assert sql(f"select project_status||'|'||acceptance_status from ts_project where project_id={project_id}") == 'CLOSED|CLOSED', '结项后状态不是 CLOSED'
            passed += 1

            PHASE[0] = 'readonly'
            print('== 16. 结项后项目详情只读')
            page.goto(a.base + f'/eco-admin/crm/project?projectId={project_id}')
            pdr = dialog_of(page, '项目编号')
            page.wait_for_timeout(1000)
            shot(page, 'project_closed_readonly')
            txt = pdr.inner_text()
            assert '已结项' in txt and '（只读）' in txt, '结项后未显示只读'
            assert pdr.locator('.el-dialog__footer button', has_text='编辑').count() == 0, '只读态仍显示编辑按钮'
            assert pdr.locator('.weekly-card').count() == 0, '只读态仍显示周报表单'
            page.goto(a.base + '/eco-admin/crm/acceptance')
            page.wait_for_selector('.el-table', timeout=20000)
            page.locator('.stat-card', has_text='已结项').click()
            page.wait_for_timeout(1200)
            assert page.locator('.el-table__row', has_text=clue_name).count(), '已结项队列未看到项目'
            shot(page, 'acceptance_done_queue')
            passed += 1
        finally:
            browser.close()

    noise = ('favicon', 'sse', '/resource/sse', 'unreadCount')
    real = [e for e in ERRORS if not any(n in e for n in noise)]
    print(f'\n== 步骤通过：{passed}/16')
    print('== 控制台/请求异常：', len(real))
    for e in real[:30]:
        print('  ', e[:300])
    if ERRORS and not real:
        print('  （仅已知噪音：', len(ERRORS), '条，已忽略）')
    cleanup()
    print('  数据已清理；截图目录:', SHOTS)
    sys.exit(1 if real or passed < 16 else 0)


if __name__ == '__main__':
    try:
        main()
    except SystemExit:
        raise
    except Exception as e:  # noqa: BLE001
        print('EXCEPTION:', repr(e)[:500])
        cleanup()
        sys.exit(2)
