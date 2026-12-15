#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W4 需求域浏览器级联调（Playwright / Chromium headless）

用途：
  在真实浏览器中跑通（R7 F-12 顺序：认领前必须发布 + ts_admin 审核通过）：ts_manager1 登录 → P02 录入客户需求（未发布：无认领按钮）
  → 详情发布到需求超市（审核中，F-13 按钮消失）→ ts_admin W1 P06 驳回 → ts_manager1 P03 看到驳回原因重新发布 + 录入第二条并发布
  → ts_admin 审核通过两条 → ts_manager1 列表认领 → 详情添加跟进（ts-timeline）→ 需求匹配（分数 + 理由）→ 引用方案
  → 转为线索（F-17：默认列表排除、「已转化」页签可见、超市排除）
  → P03 需求超市：ts_manager1 只见一部待认领 → ts_manager2 认领 → ts_manager1 不可再认领 / 释放他人被拒 → ts_manager2 释放自己成功
  → P07 知识体系：发布知识 → 置顶 → 详情页路由 /eco-admin/support/knowledge/:id → P06 能力库联系留痕。
  每步截图到 shots/w4/，收集 console error / 页面异常 / 失败请求，任一出现即判失败。
用法：python3 e2e_w4_demand.py [--base http://localhost:5177] [--redis-pwd CHANGE_ME_PASSWORD]
前置：前端 dev server(5177) 与后端(8080) 已启动；验证码通过 redis-cli 直读。
说明：工作包第五节链路首段「ts_portal 门户发布需求」依赖 W2 门户需求页，本脚本以 P02 录入（同样进入待认领队列 + 部门待办）替代，
      W2 合入后可把第 1 步切换为门户发布。

版本：v2.0.0-m1   创建：AI研发（W4）   日期：2026-12-11
"""
import argparse, os, re, sys, time
from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from e2e_golden_sample import login as _login, logout  # noqa: E402

SHOTS = os.path.join(os.path.dirname(__file__), 'shots', 'w4')
ERRORS = []
STEP = 0
PHASE = ['init']


def login(page, base, redis_pwd, user, pwd):
    """黄金样板 login 的退避重试版：/auth/code 带 @RateLimiter，多账号连续登录会触发「Visit too frequently」"""
    last = None
    for i in range(6):
        try:
            return _login(page, base, redis_pwd, user, pwd)
        except AssertionError as e:
            last = e
            time.sleep(6)
    raise last


def shot(page, name):
    global STEP
    STEP += 1
    os.makedirs(SHOTS, exist_ok=True)
    page.screenshot(path=os.path.join(SHOTS, f'{STEP:02d}_{name}.png'), full_page=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--redis-pwd', default='CHANGE_ME_PASSWORD')
    a = ap.parse_args()
    suffix = time.strftime('%H%M%S')
    name = f'E2E需求{suffix}'

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
        page = ctx.new_page()
        page.on('console', lambda m: ERRORS.append(f'[{PHASE[0]}][console.{m.type}] {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: ERRORS.append(f'[{PHASE[0]}][pageerror] {e} | {getattr(e, "stack", "")}'[:600]))
        page.on('response', lambda r: ERRORS.append(f'[{PHASE[0]}][http {r.status}] {r.url}') if r.status >= 400 and '/dev-api/' in r.url else None)

        def create_demand(dname, industry, dtype, desc, with_contact=False):
            """P02 录入客户需求弹窗 → 录入并进入待认领（F-12：此时未发布，仅录入人可见、不可认领）"""
            page.goto(a.base + '/eco-admin/demand/library?action=create')
            page.wait_for_selector('.el-dialog', timeout=20000)
            page.wait_for_timeout(800)
            dlg = page.locator('.el-dialog').last
            dlg.locator('.el-form-item', has_text='需求名称').locator('input').fill(dname)
            dlg.locator('.el-form-item', has_text='提出方').locator('input').last.fill('E2E 测试客户有限公司')
            dlg.locator('.el-form-item', has_text='所属行业').locator('.el-select').click()
            page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text=industry).first.click()
            dlg.locator('.el-form-item', has_text='需求类型').locator('.el-select').click()
            page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text=dtype).first.click()
            if with_contact:
                dlg.locator('.el-form-item', has_text='联系人').locator('input').first.fill('E2E 联系人')
                dlg.locator('.el-form-item', has_text='联系电话').locator('input').fill('13900000002')
                tag_input = dlg.locator('.el-form-item', has_text='标签').locator('input').first
                for t in ('小微企业', '征信'):
                    tag_input.fill(t)
                    page.wait_for_timeout(300)
                    tag_input.press('Enter')
                    page.wait_for_timeout(200)
                page.keyboard.press('Escape')
            dlg.locator('.el-form-item', has_text='需求描述').locator('textarea').fill(desc)
            return dlg

        def find_row(dname):
            page.locator('.query-card input').first.fill(dname)
            page.locator('.query-card button', has_text='查询').click()
            page.wait_for_timeout(1000)
            return page.locator('.el-table__row', has_text=dname).first

        def publish_from_detail(dname, tag):
            """需求库行 → 详情弹窗 → 发布到需求超市（.demand-publish-dialog）→ 审核中 → 关闭详情"""
            row = find_row(dname)
            assert row.count(), f'列表中未出现 {dname}'
            row.locator('b.link').click()
            page.wait_for_selector('.demand-detail-dialog', timeout=10000)
            page.wait_for_timeout(600)
            dd = page.locator('.demand-detail-dialog').last
            dd.locator('.el-dialog__footer button', has_text='发布到需求超市').first.click()
            page.wait_for_selector('.demand-publish-dialog', timeout=10000)
            page.wait_for_timeout(400)
            pdlg = page.locator('.demand-publish-dialog')
            pdlg.locator('textarea').fill(f'E2E 发布到需求超市 {dname}')
            pdlg.locator('.el-dialog__footer button', has_text='确认发布').click()
            page.wait_for_timeout(1800)
            shot(page, tag)
            dd = page.locator('.demand-detail-dialog').last
            assert '审核中' in dd.inner_text(), f'{dname} 发布后未显示审核中'
            # F-13：已发布（AUDITING）后「发布到需求超市」按钮必须消失
            assert dd.locator('.el-dialog__footer button', has_text='发布到需求超市').count() == 0, 'F-13：审核中仍显示「发布到需求超市」'
            dd.locator('.el-dialog__footer button', has_text='关闭').first.click()
            page.wait_for_timeout(500)

        def admin_audit_demand(dname, action, remark=None):
            """ts_admin 在 W1 P06 上下架审批「数据需求」页签 通过 / 驳回"""
            page.goto(a.base + '/space-admin/shelf/audit?tab=DEMAND')
            page.wait_for_selector('.el-tabs__item', timeout=20000)
            page.locator('.el-tabs__item', has_text='数据需求').first.click()
            page.wait_for_timeout(1200)
            drow = page.locator('.el-table__row', has_text=dname).first
            assert drow.count(), f'W1 需求审核页签未看到 {dname}'
            drow.locator('button', has_text=action).click()
            page.wait_for_timeout(500)
            box = page.locator('.el-message-box')
            if remark:
                box.locator('textarea').fill(remark)
                box.locator('button', has_text='确定').click()
            else:
                box.locator('button', has_text='通过').click()
            page.wait_for_timeout(1500)

        PHASE[0] = 'login'
        print('== 1. 客户经理 ts_manager1 登录 → 需求库录入（F-12：未发布 → 列表无「认领」按钮）')
        login(page, a.base, a.redis_pwd, 'ts_manager1', 'admin123')
        PHASE[0] = 'create'
        dlg = create_demand(name, '金融', '数据采购', 'E2E 自动化联调录入：需要小微企业征信评分数据，覆盖山西 11 地市，月度更新。', with_contact=True)
        shot(page, 'create_filled')
        dlg.locator('button', has_text='录入并进入待认领').click()
        page.wait_for_timeout(1500)
        shot(page, 'created')
        row = find_row(name)
        assert row.count(), '列表中未出现新需求'
        assert '待认领' in row.inner_text(), '新需求状态不是待认领'
        assert row.locator('button', has_text='认领').count() == 0, 'F-12：未发布需求不应出现「认领」按钮'
        print('   需求已录入并进入待认领（未发布，不可认领）:', name)

        PHASE[0] = 'publish'
        print('== 2. 详情弹窗 → 发布到需求超市（审核中；F-13 按钮消失）')
        publish_from_detail(name, 'published')
        print('   已发布，等待空间管理员审核')

        PHASE[0] = 'admin-todo'
        print('== 3. 管理员需求库可见审核中 → W1 P06 驳回（意见必填）')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        page.goto(a.base + '/eco-admin/demand/library')
        page.wait_for_selector('.el-table', timeout=20000)
        page.wait_for_timeout(1000)
        row = find_row(name)
        assert row.count() and '审核中' in row.inner_text(), '管理员列表未看到审核中的需求'
        shot(page, 'admin_list')
        PHASE[0] = 'admin-reject'
        admin_audit_demand(name, '驳回', remark='E2E 驳回：上架说明不完整')
        shot(page, 'admin_rejected')
        print('   管理员可见审核中需求并已驳回')

        PHASE[0] = 'republish'
        print('== 4. ts_manager1 在 P03 超市（待认领页签，创建人可见未发布需求）看到驳回原因 → 重新发布；录入第二条并发布')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_manager1', 'admin123')
        page.goto(a.base + '/eco-admin/demand/market?tab=UNCLAIMED')
        page.wait_for_selector('.obj-card, .empty-tip', timeout=20000)
        page.wait_for_timeout(800)
        card = page.locator('.obj-card', has_text=name).first
        assert card.count(), '「待认领」页签创建人未看到自己未发布的需求'
        assert 'E2E 驳回' in card.inner_text(), '卡片未显示驳回原因'
        assert card.locator('button:not([disabled])', has_text=re.compile(r'^\s*认领\s*$')).count() == 0, 'F-12：未上架需求仍显示可点击的认领按钮'
        shot(page, 'market_rejected')
        card.locator('button', has_text='重新发布').click()
        page.wait_for_timeout(400)
        page.locator('.el-message-box button', has_text='确定').click()
        page.wait_for_timeout(1500)
        card = page.locator('.obj-card', has_text=name).first
        assert '审核中' in card.inner_text() and 'E2E 驳回' not in card.inner_text(), '重新发布后未回到审核中'
        shot(page, 'market_republished')
        print('   驳回原因可见，重新发布后回到审核中')
        PHASE[0] = 'create2'
        name2 = f'E2E超市{suffix}'
        dlg = create_demand(name2, '文旅', '方案咨询', 'E2E 超市认领链路用需求。')
        dlg.locator('button', has_text='录入并进入待认领').click()
        page.wait_for_timeout(1200)
        publish_from_detail(name2, 'published2')
        print('   第二条已录入并发布（审核中）')

        PHASE[0] = 'admin-approve'
        print('== 5. ts_admin 在 W1 P06 审核通过两条（F-12：通过后 shelf ON 方可认领）')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        admin_audit_demand(name, '通过')
        admin_audit_demand(name2, '通过')
        shot(page, 'admin_approved')
        print('   两条需求已上架')

        PHASE[0] = 'claim'
        print('== 6. ts_manager1 列表认领（shelf ON）')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_manager1', 'admin123')
        page.goto(a.base + '/eco-admin/demand/library')
        page.wait_for_selector('.el-table', timeout=20000)
        page.wait_for_timeout(1000)
        row = find_row(name)
        assert row.count() and '超市已发布' in row.inner_text(), '审核通过后列表未显示「超市已发布」'
        row.locator('button', has_text='认领').click()
        page.wait_for_selector('.demand-claim-dialog', timeout=10000)
        page.wait_for_timeout(400)
        page.locator('.demand-claim-dialog textarea').fill('E2E 认领说明')
        page.locator('.demand-claim-dialog .el-dialog__footer button', has_text='确认认领').click()
        page.wait_for_timeout(1500)
        shot(page, 'claimed')
        row = page.locator('.el-table__row', has_text=name).first
        assert '跟进中' in row.inner_text() and '赵强' in row.inner_text(), '认领后状态/认领人不正确'
        print('   已认领，状态跟进中')

        PHASE[0] = 'follow'
        print('== 7. 详情弹窗添加跟进（.demand-detail-dialog；跟进为子弹窗 .demand-follow-dialog；R7 跟进记录为 ul.ts-timeline）')
        row.locator('b.link').click()
        page.wait_for_selector('.demand-detail-dialog', timeout=10000)
        page.wait_for_timeout(800)
        drawer = page.locator('.demand-detail-dialog').last
        shot(page, 'detail')
        drawer.locator('button', has_text='添加跟进').first.click()
        page.wait_for_selector('.demand-follow-dialog', timeout=10000)
        page.wait_for_timeout(400)
        fd = page.locator('.demand-follow-dialog')
        fd.locator('textarea[placeholder*="沟通要点"]').first.fill('E2E 电话沟通，客户确认预算区间')
        fd.locator('.el-dialog__footer button', has_text='保存跟进记录').click()
        page.wait_for_timeout(1500)
        shot(page, 'followed')
        assert drawer.locator('.ts-timeline', has_text='E2E 电话沟通').count(), '跟进记录未出现'
        print('   跟进已添加')

        PHASE[0] = 'match'
        print('== 8. 需求匹配')
        drawer.locator('.el-tabs__item', has_text='需求匹配').first.click()
        page.wait_for_timeout(400)
        drawer.locator('button', has_text='开始匹配').click()
        page.wait_for_timeout(2500)
        shot(page, 'matched')
        tbl = drawer.locator('.match-cols .el-table')
        assert tbl.count() and drawer.locator('.match-cols .el-table__row').count() > 0, '匹配结果为空'
        first = drawer.locator('.match-cols .el-table__row').first.inner_text()
        assert '行业一致' in first or '标签命中' in first, '匹配结果未显示命中理由'
        print('   匹配完成，首行:', first.replace('\n', ' ')[:80])

        PHASE[0] = 'reference'
        print('== 8b. 引用方案 → 「关联方案」页签（W3 reslib 跨包）')
        sol_tab = drawer.locator('.match-card', has_text='匹配方案').locator('button', has_text='引用方案')
        if sol_tab.count():
            sol_tab.first.click()
            page.wait_for_timeout(300)
            page.locator('.el-message-box button', has_text='确定').click()
            page.wait_for_timeout(1500)
            drawer = page.locator('.demand-detail-dialog').last
            drawer.locator('.el-tabs__item', has_text='关联方案').first.click()
            page.wait_for_timeout(500)
            shot(page, 'ref_solutions')
            assert drawer.locator('.ref-solutions .el-table__row').count() >= 1, '关联方案页签未出现引用记录'
            assert '赵强' in drawer.locator('.ref-solutions').inner_text(), '关联方案未显示引用人'
            print('   方案已引用，关联方案页签', drawer.locator('.ref-solutions .el-table__row').count(), '条')
        else:
            print('   [SKIP] 匹配结果无场景方案分组，跳过引用（种子依赖）')

        PHASE[0] = 'toclue'
        print('== 9. 转为线索（F-17：转化后退出默认列表，进入「已转化」页签）')
        drawer.locator('.el-dialog__footer button', has_text='转为线索').first.click()
        page.wait_for_selector('.to-clue-dialog', timeout=10000)
        page.wait_for_timeout(500)
        shot(page, 'toclue_dialog')
        cdlg = page.locator('.to-clue-dialog')
        cdlg.locator('.el-form-item', has_text='可靠度初评').locator('.el-select').click()
        page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text='B').first.click()
        cdlg.locator('.el-dialog__footer button', has_text='确认转化').click()
        page.wait_for_timeout(1800)
        shot(page, 'toclue_done')
        drawer = page.locator('.demand-detail-dialog').last
        txt = drawer.inner_text()
        assert 'XS' in txt and '已转化' in txt, '详情未显示线索编号 / 已转化提示'
        drawer.locator('.el-dialog__footer button', has_text='关闭').first.click()
        page.wait_for_timeout(800)
        row = find_row(name)
        assert row.count() == 0, 'F-17：已转化需求仍出现在需求库默认列表'
        page.locator('.table-card .el-tabs__item', has_text='已转化').click()
        page.wait_for_timeout(1000)
        row = page.locator('.el-table__row', has_text=name).first
        assert row.count() and 'XS' in row.inner_text(), 'F-17：「已转化」页签未看到该需求 / 线索编号'
        shot(page, 'converted_tab')
        print('   已转线索，默认列表排除、「已转化」页签可见')

        PHASE[0] = 'market-m1'
        print('== 10. P03 需求超市：一部只见一部待认领（第二条已上架可认领）')
        page.goto(a.base + '/eco-admin/demand/market')
        page.wait_for_selector('.obj-card, .empty-tip', timeout=20000)
        page.wait_for_timeout(800)
        shot(page, 'market_m1_unclaimed')
        cards = page.locator('.obj-card')
        texts = [cards.nth(i).inner_text() for i in range(cards.count())]
        assert any(name2 in t for t in texts), '超市待认领未出现第二条需求'
        assert all(name not in t for t in texts), 'F-17：已转化需求仍出现在需求超市'
        assert all('客户经理一部' in t for t in texts), '一部客户经理看到了非一部的待认领需求'
        card2 = page.locator('.obj-card', has_text=name2).first
        assert card2.locator('button:not([disabled])', has_text=re.compile(r'^\s*认领\s*$')).count() == 1, '已上架需求应显示可点击「认领」'
        print('   一部待认领全部归属客户经理一部，共', len(texts), '条')

        PHASE[0] = 'market-m2'
        print('== 11. ts_manager2 认领 → 跳转需求库详情')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_manager2', 'admin123')
        page.goto(a.base + '/eco-admin/demand/market')
        page.wait_for_selector('.obj-card', timeout=20000)
        page.wait_for_timeout(600)
        card = page.locator('.obj-card', has_text=name2).first
        card.locator('button', has_text='认领').click()
        page.wait_for_selector('.demand-claim-dialog', timeout=10000)
        page.wait_for_timeout(300)
        shot(page, 'market_claim_dialog')
        page.locator('.demand-claim-dialog .el-dialog__footer button', has_text='确认认领').click()
        page.wait_for_url(lambda u: '/eco-admin/demand/library' in u and 'demandId=' in u, timeout=15000)
        page.wait_for_selector('.demand-detail-dialog', timeout=10000)
        page.wait_for_timeout(800)
        shot(page, 'market_m2_claimed_detail')
        assert '孙丽' in page.locator('.demand-detail-dialog').last.inner_text(), '认领后详情未显示认领人孙丽'
        demand_id2 = re.search(r'demandId=(\d+)', page.url).group(1)
        print('   孙丽认领成功并跳转需求库详情')

        PHASE[0] = 'market-m1-denied'
        print('== 12. ts_manager1 不可再认领、释放他人被拒')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_manager1', 'admin123')
        page.goto(a.base + '/eco-admin/demand/market?tab=CLAIMED')
        page.wait_for_selector('.obj-card, .empty-tip', timeout=20000)
        page.wait_for_timeout(600)
        card = page.locator('.obj-card', has_text=name2).first
        assert card.count(), '已认领页签未看到 m2 认领的需求'
        # UI R6（墨刀 064）：已认领卡片显示置灰「已认领」按钮，这里断言「没有可点击的认领按钮」
        assert card.locator('button:not([disabled])', has_text=re.compile(r'^\s*认领\s*$')).count() == 0, '已认领需求仍显示可点击的认领按钮'
        assert card.locator('button', has_text='释放').count() == 0, '非认领人仍显示释放按钮'
        shot(page, 'market_m1_claimed_tab')
        # 页面已按 canRelease 隐藏按钮；再从浏览器会话直接调接口验证后端拒绝
        js = ("(id) => fetch('/dev-api/trustspace/demand/release',{method:'POST',headers:{'Content-Type':'application/json',"
              "clientid:'e5cd7e4891bf95d1d19206ce24a7b32e',Authorization:'Bearer '+(t=>{try{return JSON.parse(t)}catch(e){return t}})(localStorage.getItem('Admin-Token')||'')},"
              "body:JSON.stringify({demandId:id,reason:'E2E 越权释放'})}).then(r=>r.json())")
        res = page.evaluate(js, demand_id2)
        assert res.get('code') != 200, f'ts_manager1 释放他人认领应被拒: {res}'
        print('   ts_manager1 释放他人认领被拒:', res.get('msg'))

        PHASE[0] = 'market-m2-release'
        print('== 13. ts_manager2 释放自己认领成功')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_manager2', 'admin123')
        page.goto(a.base + '/eco-admin/demand/market?tab=MINE')
        page.wait_for_selector('.obj-card', timeout=20000)
        page.wait_for_timeout(600)
        card = page.locator('.obj-card', has_text=name2).first
        card.locator('button', has_text='释放').click()
        page.wait_for_selector('.el-message-box textarea', timeout=5000)
        page.locator('.el-message-box textarea').fill('E2E 本人释放')
        page.locator('.el-message-box button', has_text='确定').click()
        page.wait_for_timeout(1500)
        shot(page, 'market_m2_released')
        page.goto(a.base + '/eco-admin/demand/market?tab=UNCLAIMED')
        page.wait_for_selector('.obj-card', timeout=20000)
        page.wait_for_timeout(600)
        assert page.locator('.obj-card', has_text=name2).count(), '释放后未回到待认领'
        print('   释放成功，回到待认领队列')

        PHASE[0] = 'knowledge'
        print('== 14. P07 知识体系：发布 → 置顶 → 详情路由页')
        ktitle = f'E2E政策解读{suffix}'
        page.goto(a.base + '/eco-admin/support/knowledge?action=create')
        page.wait_for_selector('.el-dialog', timeout=20000)
        page.wait_for_timeout(1200)
        kd = page.locator('.el-dialog').last
        kd.locator('.el-form-item', has_text='知识分类').locator('.el-select').click()
        page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text='政策法规').first.click()
        kd.locator('.el-form-item', has_text='标题').locator('input').first.fill(ktitle)
        kd.locator('.el-form-item', has_text='来源').locator('input').first.fill('E2E 来源')
        kd.locator('.ql-editor').click()
        page.keyboard.type('E2E 政策正文第一段。')
        shot(page, 'knowledge_form')
        kd.locator('.el-dialog__footer button', has_text='发布').click()
        page.wait_for_timeout(1500)
        page.locator('.col-tree__item', has_text='政策法规').click()
        page.wait_for_timeout(800)
        row = page.locator('.el-table__row', has_text=ktitle).first
        assert row.count() and '已发布' in row.inner_text(), '知识列表未出现新发布条目'
        shot(page, 'knowledge_list')
        m = re.search(r'置顶 (\d)/3', page.locator('.table-toolbar').last.inner_text())
        top_cnt = int(m.group(1)) if m else 0
        top_btn = row.locator('button', has_text='置顶')
        if top_btn.count() == 0:
            # 置顶按钮 ts:knowledge:top 仅管理员 / 部门负责人可见（权限矩阵），客户经理无按钮即正确
            shot(page, 'knowledge_top_hidden')
            print('   客户经理无置顶权限，按钮隐藏（符合权限矩阵）')
        else:
            top_btn.first.click()
            page.wait_for_timeout(1200)
            shot(page, 'knowledge_top')
            if top_cnt >= 3:
                assert page.locator('.el-message', has_text='上限').count(), '置顶超 3 条未被拦截'
                print('   置顶已满 3 条，拦截提示正确')
            else:
                row = page.locator('.el-table__row', has_text=ktitle).first
                assert '置顶' in row.inner_text(), '置顶后未显示置顶标记'
                row.locator('button', has_text='取消置顶').click()
                page.wait_for_timeout(800)
                print('   置顶 / 取消置顶成功')
        row = page.locator('.el-table__row', has_text=ktitle).first
        row.locator('b.link').click()
        page.wait_for_selector('.knowledge-detail-dialog', timeout=10000)
        page.wait_for_timeout(600)
        drawer = page.locator('.knowledge-detail-dialog').last
        assert 'E2E 政策正文' in drawer.inner_text(), '详情未显示正文'
        drawer.locator('button', has_text='独立页面').click()
        page.wait_for_url(lambda u: '/eco-admin/support/knowledge/' in u, timeout=10000)
        page.wait_for_timeout(1000)
        shot(page, 'knowledge_detail_page')
        body = page.inner_text('body')
        assert ktitle in body and '阅读' in body, '知识详情路由页渲染异常'
        print('   知识详情路由页 OK:', page.url.split('/eco-admin')[1])

        PHASE[0] = 'capability'
        print('== 15. P06 能力资源库：来源页签 + 联系留痕')
        page.goto(a.base + '/eco-admin/support/capability?capSource=')
        page.wait_for_selector('.table-card .el-table__row', timeout=20000)
        page.wait_for_timeout(600)
        # UI R6（墨刀 073/074 为表格）：默认表格视图，切到「卡片」后沿用 .obj-card 断言
        page.locator('.table-toolbar .el-radio-button', has_text='卡片').click()
        page.wait_for_selector('.obj-card', timeout=20000)
        page.wait_for_timeout(800)
        n_all = page.locator('.obj-card').count()
        page.locator('.src-tabs .el-tabs__item', has_text='生态伙伴能力').click()
        page.wait_for_timeout(1000)
        n = page.locator('.obj-card').count()
        assert n and all('伙伴' in page.locator('.obj-card').nth(i).inner_text() for i in range(n)), '伙伴页签出现内部能力'
        page.locator('.obj-card').first.locator('button', has_text='联系').click()
        page.wait_for_selector('.el-message-box', timeout=5000)
        page.wait_for_timeout(400)
        shot(page, 'capability_contact')
        box = page.locator('.el-message-box').inner_text()
        assert re.search(r'1\d{10}', box) and '留痕' in box, '联系弹窗未显示明文手机号 / 留痕提示'
        page.locator('.el-message-box button', has_text='知道了').click()
        print('   能力库卡片', n_all, '张，伙伴页签', n, '张，联系明文 + 留痕提示 OK')
        browser.close()

    # 「访问过于频繁」= /auth/code @RateLimiter 被本脚本 6 次连续登录触发（login 已退避重试成功），属测试脚手架噪音
    noise = ('favicon', 'sse', '/resource/sse', 'unreadCount', '访问过于频繁')
    real = [e for e in ERRORS if not any(n in e for n in noise)]
    print('\n== 控制台/请求异常：', len(real))
    for e in real[:30]:
        print('  ', e[:300])
    if ERRORS and not real:
        print('  （仅已知噪音：', len(ERRORS), '条，已忽略）')
    print('== 截图目录：', SHOTS, ' 步骤数：', STEP)
    sys.exit(1 if real else 0)


if __name__ == '__main__':
    main()
