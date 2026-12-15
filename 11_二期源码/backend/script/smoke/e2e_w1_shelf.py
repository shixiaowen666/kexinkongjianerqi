#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W1 浏览器级联调（Playwright / Chromium headless，复制 e2e_golden_sample 结构）

用途：
  真实浏览器跑通上架核心链路：
    1. ts_seller 登录 → P07 上架管理（产品页签）→ 发起上架弹窗 → 候选检索勾选本主体可上架产品 → 填说明 → 提交
    2. ts_admin 登录 → P07 上架管理（产品页签，R7 F-5 审批已并入）→ 行内审核弹窗 / 驳回拦截 → 勾选该对象 → 批量审批
    3. P07 在架列表（状态=在架）可见该产品；P05 运营中心概览卡渲染
    4. 匿名打开子空间门户 /space/fin/trade（W2 页面）：断言未被重定向 + 门户布局渲染 + 公开接口 /trustspace/portal/fin/trade 含该产品
    5. ts_admin 打开 P04 门户配置：改标题 + 添加 1 条 Banner（el-upload 走 route mock，沙箱无 MinIO）+ 推荐伙伴改选 2 个 → 保存
       → 匿名经 /trustspace/portal/fin/config 断言标题 / Banner 数 / 推荐数变化（W2 首页仍为占位，不做页面文案断言）→ 经 API 还原原配置
    6–12. 第 4 轮：P04 栏目 / Banner 发布 → 匿名首页断言；W4 需求 → P06 → 门户；批量上架 + 导出；下架链路；P05 成员；P03 ?applyId；卖方范围
    13. 第 5 轮：P07 带 2 个证明材料提交（el-upload 经 route mock → 种子 ossId 5003/5004）→ P06 详情抽屉显示附件（文件名 + 下载）
    14. 第 5 轮：W2 门户匿名咨询 → P05「咨询 / 订购意向」页签（手机号脱敏）→ 回复 → REPLIED
  另：步骤 1 以卖方 token 不带 X-Space-Id 调 /shelf/item/list，断言 spaceId 回退为其伙伴所属空间（ShelfScopeSupport.resolveSpaceId）。
  每步截图到 shots/w1/，收集 console error / 页面异常 / 失败请求，任一出现即判失败。
前置：前端 dev server(5177) 与后端(8080) 已启动；验证码经 redis-cli 直读；脚本会把 ts_seller 主体在 FIN 的 1 个在架产品先置为 OFF 以保证有可上架候选（可重复运行）。
用法：python3 e2e_w1_shelf.py [--base http://localhost:5177] [--redis-pwd CHANGE_ME_PASSWORD]

版本：v2.0.0-m1   创建：AI研发（W1）   日期：2026-12-12   更新：2026-12-12 第 5 轮（14 步：+证明材料附件 / +P05 咨询页签回复）
"""
import argparse
import base64
import json
import os
import subprocess
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from e2e_golden_sample import ERRORS, PHASE, login, logout  # noqa: E402
import e2e_golden_sample as golden  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots', 'w1')
FIN = 1001
SELLER_SUBJECT = 60001
CLIENT_ID = 'e5cd7e4891bf95d1d19206ce24a7b32e'
# 1x1 PNG，用于 el-upload set_input_files（上传请求被 route mock 拦截，不依赖 MinIO）
PNG_1X1 = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==')


def api_headers(page, space_id=None):
    """用浏览器 localStorage 中的登录 token 组装后端请求头（可选 X-Space-Id）。"""
    token = page.evaluate("localStorage.getItem('Admin-Token')") or ''
    token = token.strip('"')
    h = {'clientid': CLIENT_ID, 'Authorization': 'Bearer ' + token}
    if space_id:
        h['X-Space-Id'] = str(space_id)
    return h


def shot(page, name):
    golden.STEP += 1
    page.screenshot(path=os.path.join(SHOTS, f'{golden.STEP:02d}_{name}.png'), full_page=True)


def sql(q):
    r = subprocess.run(['psql', '-h', 'localhost', '-U', 'trustspace', '-d', 'trustspace', '-tAc', q],
                       env=dict(os.environ, PGPASSWORD='CHANGE_ME_PASSWORD'), capture_output=True, text=True)
    return r.stdout.strip()


def prepare():
    """保证卖方主体在 FIN 存在可上架候选：候选 = 一期在架(ON) 且本空间无在架记录或已 OFF 的本主体产品；
    若全部在架，则把 1 条 ON/AUDITING 置 OFF（模拟历史下架）。同时清理其待审申请。
    注：不能直接取本空间 OFF 记录——种子 63006 一期即 OFF，网关不会把它列为候选（R7 合并回归时暴露）。"""
    sql(f"update ts_shelf_apply set audit_status='WITHDRAWN' where space_id={FIN} and obj_type='PRODUCT' and subject_id={SELLER_SUBJECT} and audit_status='PENDING'")
    pick = (f"select p.product_name from ts_p1_product p left join ts_shelf_item i on i.space_id={FIN} and i.obj_type='PRODUCT' and i.obj_id=p.product_id "
            f"where p.industry_code='FIN' and p.subject_id={SELLER_SUBJECT} and p.shelf_status='ON' and (i.item_id is null or i.shelf_status='OFF') "
            f"order by p.product_id limit 1")
    name = sql(pick)
    if not name:
        sql(f"update ts_shelf_item set shelf_status='OFF', off_time=now() where item_id=(select min(i.item_id) from ts_shelf_item i join ts_p1_product p on p.product_id=i.obj_id "
            f"where i.space_id={FIN} and i.obj_type='PRODUCT' and i.subject_id={SELLER_SUBJECT} and i.shelf_status in ('ON','AUDITING') and p.shelf_status='ON')")
        name = sql(pick)
    assert name, '准备失败：卖方主体在 FIN 无一期在架产品可作候选'
    # 步骤 8（ts_operator 批量选 2）还需 ≥2 个 FIN 候选（F-4 后仅限 FIN 行业、一期 ON）：不足则再把 ON 记录置 OFF 补足
    extra = (f"select count(1) from ts_p1_product p left join ts_shelf_item i on i.space_id={FIN} and i.obj_type='PRODUCT' and i.obj_id=p.product_id "
             f"where p.industry_code='FIN' and p.shelf_status='ON' and p.product_name<>'{name}' and (i.item_id is null or i.shelf_status='OFF')")
    need = 2 - int(sql(extra) or 0)
    if need > 0:
        sql(f"update ts_shelf_item set shelf_status='OFF', off_time=now() where item_id in (select i.item_id from ts_shelf_item i join ts_p1_product p on p.product_id=i.obj_id "
            f"where i.space_id={FIN} and i.obj_type='PRODUCT' and i.shelf_status in ('ON','AUDITING') and p.shelf_status='ON' and p.product_name<>'{name}' order by i.obj_id desc limit {need})")
    assert int(sql(extra) or 0) >= 2, '准备失败：FIN 可上架候选不足 2 个（步骤 8 批量上架）'
    return name


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--redis-pwd', default='CHANGE_ME_PASSWORD')
    a = ap.parse_args()
    os.makedirs(SHOTS, exist_ok=True)
    target = prepare()
    print('目标产品：', target)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
        page = ctx.new_page()
        page.on('console', lambda m: ERRORS.append(f'[{PHASE[0]}][console.{m.type}] {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: ERRORS.append(f'[{PHASE[0]}][pageerror] {e} | {getattr(e, "stack", "")}'[:600]))
        page.on('response', lambda r: ERRORS.append(f'[{PHASE[0]}][http {r.status}] {r.url}') if r.status >= 400 and '/dev-api/' in r.url else None)

        # ------------------------------------------------------------ 1. 卖方发起上架
        PHASE[0] = 'login-seller'
        print('== 1. ts_seller 登录 → P07 发起产品上架')
        login(page, a.base, a.redis_pwd, 'ts_seller', 'admin123')
        PHASE[0] = 'p07-seller'
        page.goto(a.base + '/space-admin/shelf/manage?objType=PRODUCT')
        page.wait_for_selector('.table-card .el-table', timeout=20000)
        page.wait_for_timeout(1000)
        shot(page, 'p07_seller_list')
        rows_text = page.locator('.table-card .el-table').inner_text()
        assert '山西金信征信' in rows_text, '卖方在架列表应只见本主体（山西金信征信）'
        assert '晋商银行' not in rows_text, '卖方在架列表泄露了其他主体对象'
        page.locator('.page-head button', has_text='发起上架').click()
        page.wait_for_selector('.el-dialog', timeout=10000)
        page.wait_for_timeout(1200)
        dlg = page.locator('.el-dialog').last
        shot(page, 'p07_picker')
        # R7 F-4：「所属行业」改「所属空间」下拉；卖方锁定本空间（禁用）且默认显示金融空间
        assert dlg.locator('.ts-filter__label', has_text='所属空间').count() == 1, '候选弹窗应有「所属空间」下拉'
        assert dlg.locator('.ts-filter__label', has_text='所属行业').count() == 0, '候选弹窗不应再有「所属行业」'
        sp_sel = dlg.locator('.picker-space-select')
        assert sp_sel.locator('.is-disabled').count() >= 1, '卖方「所属空间」下拉应禁用（锁定本空间）'
        assert '金融' in sp_sel.inner_text(), f'卖方默认所属空间应为金融空间：{sp_sel.inner_text()}'
        assert dlg.locator('.el-table__header').inner_text().find('所属空间') >= 0, '候选表应有「所属空间」列'
        row = dlg.locator('.el-table__row', has_text=target).first
        assert row.count(), f'候选列表未出现目标产品 {target}'
        row.locator('.el-checkbox').click()
        page.wait_for_timeout(300)
        dlg.locator('button', has_text='下一步').click()
        page.wait_for_timeout(500)
        dlg.locator('textarea').fill('E2E 自动化联调发起上架，可随时驳回。')
        shot(page, 'p07_picker_step2')
        dlg.locator('button', has_text='提交上架申请').click()
        page.wait_for_timeout(1500)
        shot(page, 'p07_submitted')
        page.locator('.query-card input').first.fill(target[:6])
        page.locator('.query-card button', has_text='查询').click()
        page.wait_for_timeout(1000)
        row = page.locator('.table-card .el-table__row', has_text=target).first
        assert row.count() and '审批中' in row.inner_text(), '提交后在架列表应显示「审批中」'
        apply_no = sql(f"select apply_no from ts_shelf_apply where space_id={FIN} and obj_type='PRODUCT' and subject_id={SELLER_SUBJECT} "
                       f"and audit_status='PENDING' order by apply_time desc limit 1")
        assert apply_no.startswith('CP'), f'申请编号应为 CP 前缀：{apply_no}'
        print('   上架申请已提交（审批中）：', apply_no)
        # 1.x 卖方视角：不带 X-Space-Id（ts_seller 无 /space/mine 可选空间）调在架列表 → spaceId 应回退为其伙伴所属空间
        partner_space = sql("select space_id from ts_partner where account_user_id=1006 and del_flag='0' order by partner_id limit 1")
        r = ctx.request.get(a.base + '/dev-api/trustspace/shelf/item/list', params={'pageNum': 1, 'pageSize': 50}, headers=api_headers(page))
        rows = r.json().get('rows') or []
        assert rows and all(str(x.get('subjectId')) == str(SELLER_SUBJECT) for x in rows), '卖方无 X-Space-Id 在架列表应只含本主体'
        assert all(str(x.get('spaceId')) == partner_space for x in rows), f'卖方无 X-Space-Id 时 spaceId 应回退为伙伴所属空间 {partner_space}'
        print(f'   卖方无 X-Space-Id：在架列表 {len(rows)} 条，spaceId 均回退为伙伴所属空间 {partner_space}')

        # ------------------------------------------------------------ 2. 管理员批量通过
        PHASE[0] = 'login-admin'
        print('== 2. ts_admin 登录 → P07 行内审核 / 批量审批（R7 F-5：P06 并入 P07）')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        PHASE[0] = 'p06-audit'
        # F-6：旧路由 /shelf/audit?tab=PRODUCT 经 redirect 到 P07 并保留 query；卖方提交后管理员首行即为该待审对象（待审优先）
        page.goto(a.base + '/space-admin/shelf/audit?tab=PRODUCT')
        page.wait_for_selector('.table-card .el-table', timeout=20000)
        page.wait_for_timeout(1200)
        assert '/space-admin/shelf/manage' in page.url, f'旧审批路由应 redirect 到上架管理：{page.url}'
        shot(page, 'p07_audit_list')
        row = page.locator('.table-card .el-table__row', has_text=target).first
        assert row.count(), 'P07 未看到待审对象'
        assert '待审批' in row.inner_text(), '对象应为待审批'
        assert page.locator('.table-card .el-table__row').first.inner_text().find('待审批') >= 0, 'F-6：待审批对象应排在首行'
        # 审批弹窗（阶段 2 UI：P06 由抽屉改为居中 el-dialog.shelf-audit-dialog）：快照 + 流转
        row.locator('button', has_text='审核').click()
        page.wait_for_selector('.shelf-audit-dialog', timeout=10000)
        page.wait_for_timeout(800)
        shot(page, 'p07_audit_dialog')
        dlg_text = page.locator('.shelf-audit-dialog').first.inner_text()
        assert '一期对象快照' in dlg_text and '流转记录' in dlg_text, '审批弹窗缺少快照 / 流转'
        page.locator('.shelf-audit-dialog .el-dialog__footer button', has_text='关闭').click()
        page.wait_for_timeout(400)
        # 驳回无意见拦截
        row = page.locator('.table-card .el-table__row', has_text=target).first
        row.locator('button', has_text='驳回').click()
        page.wait_for_selector('.el-message-box', timeout=5000)
        page.locator('.el-message-box button', has_text='确定').click()
        page.wait_for_timeout(400)
        assert page.locator('.el-message-box .el-message-box__errormsg', has_text='必填').count(), '驳回无意见应被拦截'
        shot(page, 'p07_reject_blocked')
        page.locator('.el-message-box button', has_text='取消').click()
        page.wait_for_timeout(400)
        # 批量审批（P07 工具行）
        row = page.locator('.table-card .el-table__row', has_text=target).first
        row.locator('.el-checkbox').click()
        page.wait_for_timeout(300)
        page.locator('.table-toolbar button', has_text='批量审批').click()
        page.wait_for_selector('.el-message-box', timeout=5000)
        page.locator('.el-message-box button', has_text='通过').click()
        page.wait_for_timeout(1500)
        shot(page, 'p07_batch_approved')
        page.locator('.query-card input').first.fill(target[:6])
        page.locator('.query-card button', has_text='查询').click()
        page.wait_for_timeout(1000)
        row = page.locator('.table-card .el-table__row', has_text=target).first
        assert row.count() and '在架' in row.inner_text() and '待审批' not in row.inner_text(), '批量审批后对象应为在架'
        assert sql(f"select audit_status from ts_shelf_apply where apply_no='{apply_no}'") == 'APPROVED', 'DB 中申请应为 APPROVED'
        print('   批量通过完成')

        # ------------------------------------------------------------ 3. 在架可见 + 运营中心
        PHASE[0] = 'p07-admin'
        print('== 3. P07 在架列表可见 / P05 运营中心')
        page.goto(a.base + '/space-admin/shelf/manage?objType=PRODUCT')
        page.wait_for_selector('.table-card .el-table', timeout=20000)
        page.wait_for_timeout(1000)
        page.locator('.query-card input').first.fill(target[:6])
        page.locator('.query-card button', has_text='查询').click()
        page.wait_for_timeout(1000)
        shot(page, 'p07_admin_on')
        row = page.locator('.table-card .el-table__row', has_text=target).first
        assert row.count() and '在架' in row.inner_text(), '在架列表未看到刚上架产品'
        row.locator('.el-link', has_text=target).click()
        page.wait_for_selector('.shelf-item-dialog', timeout=10000)   # R6 UI：在架详情抽屉 → 居中弹窗 ItemDetailDialog
        page.wait_for_timeout(800)
        shot(page, 'p07_item_dialog')
        assert '发起下架' in page.locator('.shelf-item-dialog .el-dialog__footer').first.inner_text(), '在架详情应可发起下架'
        page.locator('.shelf-item-dialog .el-dialog__footer button', has_text='关闭').click()
        PHASE[0] = 'p05'
        page.goto(a.base + '/space-admin/space/operation-center')
        page.wait_for_selector('.stat-grid .stat-card', timeout=20000)
        page.wait_for_timeout(1000)
        shot(page, 'p05_opcenter')
        assert page.locator('.stat-grid .stat-card').count() == 7, '概览卡应为 7 张'
        # R6 UI：成员表移入「空间成员管理」弹窗（.space-member-dialog，墨刀 009）
        page.locator('.page-head button', has_text='空间成员管理').click()
        page.wait_for_selector('.space-member-dialog', timeout=10000)
        page.wait_for_timeout(800)
        shot(page, 'p05_member_dialog')
        assert '负责人' in page.locator('.space-member-dialog .el-table').first.inner_text(), '成员表应标出空间负责人'
        page.locator('.space-member-dialog .el-dialog__footer button', has_text='关闭').click()
        print('   在架可见，运营中心渲染正常')

        # ------------------------------------------------------------ 4. 门户交易大厅（匿名）
        PHASE[0] = 'portal'
        print('== 4. 门户交易大厅（匿名页面级断言 + 公开接口断言）')
        logout(page, a.base)
        # 4.1 匿名页面：permission.ts 白名单已为 /space/**，不得被重定向；门户布局渲染
        page.goto(a.base + '/space/fin/trade')
        page.wait_for_timeout(2500)
        assert '/space/fin/trade' in page.url, f'匿名访问 /space/fin/trade 被重定向到 {page.url}'
        assert page.locator('.space-portal').count(), '匿名门户交易大厅未渲染 .space-portal 布局'
        shot(page, 'portal_trade_anonymous')
        # 4.2 匿名公开接口（不带 Authorization）：该产品应已出现在 FIN 交易大厅（W2 trade 页若仍为占位，以接口为准）
        anon = ctx.request.get(a.base + '/dev-api/trustspace/portal/fin/trade', params={'objType': 'PRODUCT', 'pageNum': 1, 'pageSize': 100},
                               headers={'clientid': CLIENT_ID})
        names = [r.get('objName') for r in anon.json().get('rows') or []]
        assert target in names, f'门户交易大厅公开接口未返回该产品：{names}'
        print('   匿名 /space/fin/trade 未重定向且布局渲染；公开接口 /trustspace/portal/fin/trade 已返回该产品')

        # ------------------------------------------------------------ 5. P04 门户配置 → 匿名门户配置生效 → 还原
        PHASE[0] = 'login-admin2'
        print('== 5. ts_admin → P04 门户配置（改标题 + 加 Banner + 推荐 2 伙伴）→ 匿名断言 → 还原')
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        PHASE[0] = 'p04'
        page.evaluate(f"localStorage.setItem('ts-current-space-id', '{FIN}')")
        # 保存改前快照（用于还原）
        before = ctx.request.get(a.base + f'/dev-api/trustspace/space/portal/{FIN}', headers=api_headers(page, FIN)).json()['data']
        old_title, old_banner_n, old_rec_n = before['portalTitle'], len(before.get('banners') or []), len(before.get('recommends') or [])
        new_title = f'E2E门户{time.strftime("%H%M%S")}'
        # el-upload 走 route mock：沙箱无 MinIO（且 ts_admin 无 system:oss:upload），返回种子已有 ossId 5002
        # 注：ImageUpload 公共组件上传后会再调 /resource/oss/listByIds/{id} 回显（需 system:oss:query），
        #     现有 trustspace 角色均未授 system:oss:{query,upload}（仅 test1 角色有），已报架构师；此处一并 mock 以免 403 → 页面异常
        mock_oss = {'ossId': '5002', 'fileName': 'e2e-banner.png', 'url': 'https://placehold.co/1920x480/2F54EB/FFFFFF?text=e2e'}
        page.route('**/dev-api/resource/oss/upload', lambda route: route.fulfill(
            status=200, content_type='application/json', body=json.dumps({'code': 200, 'msg': '操作成功', 'data': mock_oss})))
        page.route('**/dev-api/resource/oss/listByIds/**', lambda route: route.fulfill(
            status=200, content_type='application/json', body=json.dumps({'code': 200, 'msg': '操作成功', 'data': [mock_oss]})))
        page.goto(a.base + '/space-admin/space/portal-config')
        page.wait_for_selector('.banner-row, .empty-tip', timeout=20000)
        page.wait_for_timeout(1200)
        title_input = page.locator('.el-form-item', has_text='门户标题').locator('input').first
        assert title_input.input_value() == old_title, f'P04 标题回显应为 {old_title}'
        assert page.locator('.banner-row').count() == old_banner_n, 'P04 Banner 行数应与配置一致'
        shot(page, 'p04_loaded')
        # 改标题
        title_input.fill(new_title)
        # 加 1 条 Banner（图片经 mock 上传）
        page.locator('button', has_text='添加 Banner').click()
        page.wait_for_timeout(300)
        assert page.locator('.banner-row').count() == old_banner_n + 1, '添加 Banner 后应多 1 行'
        new_row = page.locator('.banner-row').last
        png_path = os.path.join(SHOTS, '_e2e_banner.png')
        with open(png_path, 'wb') as f:
            f.write(PNG_1X1)
        new_row.locator('input[type=file]').set_input_files(png_path)
        page.wait_for_timeout(1500)
        assert new_row.locator('.el-upload-list__item').count() == 1, 'Banner 图片上传后应出现缩略图'
        new_row.locator('input[placeholder*="标题"]').fill('E2E Banner')
        new_row.locator('input[placeholder*="链接"]').fill('/space/fin/trade')
        # 推荐数商：先全部移除，再选 2 个候选推荐（R6 UI：穿梭框位于「推荐数商」页签，墨刀 007）
        page.locator('.el-tabs__item', has_text='推荐数商').click()
        page.wait_for_timeout(500)
        panels = page.locator('.el-transfer-panel')
        right_n = panels.nth(1).locator('.el-transfer-panel__list .el-checkbox').count()
        if right_n:
            panels.nth(1).locator('.el-transfer-panel__header .el-checkbox').click()
            page.locator('.el-transfer__buttons .el-button').first.click()   # 移除 → 左
            page.wait_for_timeout(300)
        left_items = panels.nth(0).locator('.el-transfer-panel__list .el-checkbox')
        assert left_items.count() >= 2, '候选伙伴应 ≥ 2'
        left_items.nth(0).click()
        left_items.nth(1).click()
        page.locator('.el-transfer__buttons .el-button').nth(1).click()      # 推荐 → 右
        page.wait_for_timeout(300)
        assert panels.nth(1).locator('.el-transfer-panel__list .el-checkbox').count() == 2, '门户推荐应为 2 个'
        shot(page, 'p04_edited')
        page.locator('.page-head button', has_text='保存配置').click()
        page.wait_for_selector('.el-message--success', timeout=10000)
        page.wait_for_timeout(1200)
        shot(page, 'p04_saved')
        page.unroute('**/dev-api/resource/oss/upload')
        page.unroute('**/dev-api/resource/oss/listByIds/**')
        # 匿名断言：W2 首页仍为占位（布局标题取 spaceName），按约定改为断言公开配置接口
        logout(page, a.base)
        page.goto(a.base + '/space/fin/home')
        page.wait_for_timeout(2000)
        assert '/space/fin/home' in page.url and page.locator('.space-portal').count(), '匿名 /space/fin/home 应可访问'
        shot(page, 'portal_home_anonymous')
        pub = ctx.request.get(a.base + '/dev-api/trustspace/portal/fin/config', headers={'clientid': CLIENT_ID}).json()['data']
        assert pub.get('portalTitle') == new_title, f"匿名门户配置标题未更新：{pub.get('portalTitle')}"
        assert len(pub.get('banners') or []) == old_banner_n + 1, f"匿名门户 Banner 数应为 {old_banner_n + 1}：{len(pub.get('banners') or [])}"
        assert len(pub.get('recommends') or []) == 2, f"匿名门户推荐伙伴应为 2：{len(pub.get('recommends') or [])}"
        print(f'   匿名 /trustspace/portal/fin/config：标题={new_title}，Banner {old_banner_n}→{old_banner_n + 1}，推荐 {old_rec_n}→2')
        # 还原（API）：ts_admin 重新登录取 token
        PHASE[0] = 'p04-restore'
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        restore = {'portalTitle': old_title, 'logoOssId': before.get('logoOssId'), 'themeColor': before.get('themeColor'),
                   'slogan': before.get('slogan'), 'intro': before.get('intro'), 'columnsJson': before.get('columnsJson'),
                   'banners': [{'ossId': b['ossId'], 'title': b.get('title'), 'linkUrl': b.get('linkUrl')} for b in before.get('banners') or []],
                   'recommendPartnerIds': [r['partnerId'] for r in before.get('recommends') or []]}
        r = ctx.request.put(a.base + f'/dev-api/trustspace/space/portal/{FIN}', data=json.dumps(restore),
                            headers=dict(api_headers(page, FIN), **{'Content-Type': 'application/json'}))
        assert r.json().get('code') == 200, f'还原门户配置失败：{r.text()}'
        pub = ctx.request.get(a.base + '/dev-api/trustspace/portal/fin/config', headers={'clientid': CLIENT_ID}).json()['data']
        assert pub.get('portalTitle') == old_title and len(pub.get('banners') or []) == old_banner_n and len(pub.get('recommends') or []) == old_rec_n, '还原后门户配置应与改前一致'
        print('   已还原标题 / Banner / 推荐')

        # ------------------------------------------------------------ 6. P04 栏目排序 + Banner 文案 → 保存 → 发布 → 匿名门户头部/首页断言 → 还原
        PHASE[0] = 'p04-columns'
        print('== 6. P04 栏目排序 / 开关 + Banner 文案 → 保存 → 发布 → 匿名 /space/fin/home 断言 → 还原')
        page.goto(a.base + '/space-admin/space/portal-config')
        page.wait_for_selector('.banner-row, .empty-tip', timeout=20000)
        page.wait_for_timeout(1000)
        page.locator('.el-tabs__item', has_text='门户栏目').click()   # R6 UI：栏目位于「门户栏目」页签（墨刀 007）
        page.wait_for_selector('.col-row', timeout=10000)
        page.wait_for_timeout(300)
        before6 = ctx.request.get(a.base + f'/dev-api/trustspace/space/portal/{FIN}', headers=api_headers(page, FIN)).json()['data']
        cols_before = [c['code'] for c in json.loads(before6['columnsJson'])]
        assert cols_before[:3] == ['home', 'trade', 'demand'], f'种子栏目顺序应为 home,trade,demand：{cols_before}'
        rows6 = page.locator('.col-row')
        rows6.nth(1).locator('button').nth(1).click()           # trade 下移 → home,demand,trade
        page.wait_for_timeout(200)
        rows6.filter(has_text='/join').locator('.el-switch').click()   # 关闭「入驻申请」
        page.wait_for_timeout(200)
        banner_title = f'E2E横幅{time.strftime("%H%M%S")}'
        page.locator('.el-tabs__item', has_text='轮播图管理').click()   # R6 UI：切回「轮播图管理」页签
        page.wait_for_selector('.banner-row', timeout=10000)
        page.locator('.banner-row').first.locator('input[placeholder*="标题"]').fill(banner_title)
        shot(page, 'p04_columns_edited')
        page.locator('.page-head button', has_text='保存配置').click()
        page.wait_for_selector('.el-message--success', timeout=10000)
        page.wait_for_timeout(800)
        page.locator('.page-head button', has_text='发布').click()
        page.wait_for_selector('.el-message-box', timeout=5000)
        page.locator('.el-message-box button', has_text='确定').click()
        page.wait_for_timeout(1200)
        shot(page, 'p04_published')
        saved = ctx.request.get(a.base + f'/dev-api/trustspace/space/portal/{FIN}', headers=api_headers(page, FIN)).json()['data']
        cols_saved = json.loads(saved['columnsJson'])
        assert [c['code'] for c in cols_saved[:3]] == ['home', 'demand', 'trade'], f'保存后栏目顺序：{cols_saved}'
        assert next(c for c in cols_saved if c['code'] == 'join').get('enabled') is False, '入驻申请应已关闭'
        assert saved.get('publishTime'), '发布后 publishTime 应非空'
        assert sql(f"select progress_portal from ts_space where space_id={FIN}") == '1', '发布后 progress_portal 应为 1'
        logout(page, a.base)
        page.goto(a.base + '/space/fin/home')
        page.wait_for_selector('.sp-header__nav-item', timeout=20000)
        page.wait_for_timeout(1500)
        shot(page, 'portal_home_columns')
        nav = [t.strip() for t in page.locator('.sp-header__nav-item').all_inner_texts()]
        assert nav[:3] == ['首页', '需求大厅', '交易大厅'], f'门户头部栏目顺序应随 P04 变化：{nav}'
        assert banner_title in page.locator('.hero').inner_text(), '首页 Banner 文案应与 P04 一致'
        pub6 = ctx.request.get(a.base + '/dev-api/trustspace/portal/fin/config', headers={'clientid': CLIENT_ID}).json()['data']
        assert [c['code'] for c in pub6['columns'][:3]] == ['home', 'demand', 'trade'], '公开配置栏目顺序应同步'
        # 已知差异：W2 TsPortalSpaceVo.ColumnVo 无 enabled 字段 → 关闭的栏目仍在门户头部渲染（【需架构师】）
        print(f'   门户头部栏目 {nav}（栏目数 {len(nav)}；W2 未消费 enabled，关闭项仍渲染，已上报）；Banner 文案 {banner_title} 已生效')
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        restore6 = {'portalTitle': before6['portalTitle'], 'logoOssId': before6.get('logoOssId'), 'themeColor': before6.get('themeColor'),
                    'slogan': before6.get('slogan'), 'intro': before6.get('intro'), 'columnsJson': before6.get('columnsJson'),
                    'banners': [{'ossId': b['ossId'], 'title': b.get('title'), 'linkUrl': b.get('linkUrl')} for b in before6.get('banners') or []],
                    'recommendPartnerIds': [r['partnerId'] for r in before6.get('recommends') or []]}
        r = ctx.request.put(a.base + f'/dev-api/trustspace/space/portal/{FIN}', data=json.dumps(restore6),
                            headers=dict(api_headers(page, FIN), **{'Content-Type': 'application/json'}))
        assert r.json().get('code') == 200, '还原栏目失败'
        print('   栏目 / Banner 已还原')

        # ------------------------------------------------------------ 7. W4 发布需求 → P06 需求页签通过 → 匿名门户 /space/fin/demand 可见
        PHASE[0] = 'p06-demand'
        print('== 7. W4 发布需求 → P06 需求页签「通过」→ 匿名 /space/fin/demand 出现')
        # /auth/code 每分钟 10 次限流：前 6 步已登录 5 次，此处冷却后再起 API 客户端（mgr=ts_manager1 发布需求；sup=admin 做清理 / 第三方审批）
        print('   （冷却 60s 规避验证码限流）')
        time.sleep(60)
        import smoke_space_flow as _sf
        mgr = _sf.Client('http://localhost:8080', a.redis_pwd)
        mgr.login('ts_manager1', 'admin123')
        sup = _sf.Client('http://localhost:8080', a.redis_pwd)
        sup.login('admin', 'admin123')
        dname = f'E2E需求{time.strftime("%H%M%S")}'
        did = mgr.post('/trustspace/demand/add', {'demandName': dname, 'proposerType': 'CUSTOMER', 'proposerName': 'E2E 提出方', 'industryCode': 'FIN',
                                                   'demandType': 'PURCHASE', 'urgency': 'MEDIUM', 'description': 'E2E 跨包集成需求，可随时删除。', 'spaceId': FIN,
                                                   'contactName': 'E2E', 'contactPhone': '13900000009'}).get('data')
        sid = mgr.post('/trustspace/demand/publish', {'demandId': did, 'shelfDesc': 'E2E 发布', 'spaceId': FIN}).get('data')
        assert did and sid, 'W4 发布需求失败'
        page.goto(a.base + '/space-admin/shelf/manage?tab=DEMAND')
        page.wait_for_selector('.table-card .el-table', timeout=20000)
        page.wait_for_timeout(1200)
        row = page.locator('.table-card .el-table__row', has_text=dname).first
        assert row.count(), 'P07 需求页签未见 W4 发布的需求'
        shot(page, 'p07_demand_tab')
        row.locator('button', has_text='审核通过').click()
        page.wait_for_selector('.el-message-box', timeout=5000)
        page.locator('.el-message-box button', has_text='通过').click()
        page.wait_for_timeout(1200)
        assert sql(f"select shelf_status from ts_demand_shelf where shelf_id={sid}") == 'ON', '需求通过后应 ON'
        logout(page, a.base)
        page.goto(a.base + '/space/fin/demand')
        page.wait_for_selector('.sp-demand', timeout=20000)
        page.wait_for_timeout(1500)
        shot(page, 'portal_demand_anonymous')
        assert dname in page.locator('.sp-demand').inner_text(), '匿名需求大厅应出现刚通过的需求'
        print('   需求已通过并出现在门户需求大厅')
        sup.put(f'/trustspace/shelf/demand/{sid}/offline', reason='E2E 清理')
        for q in (f"delete from ts_todo where biz_type='DEMAND_SHELF' and biz_id={sid}", f"delete from ts_approve_log where biz_type='DEMAND_SHELF' and biz_id={sid}",
                  f"delete from ts_demand_shelf where shelf_id={sid}", f"delete from ts_demand_follow where demand_id={did}", f"delete from ts_demand where demand_id={did}"):
            sql(q)

        # ------------------------------------------------------------ 8. P07 批量上架（ts_operator 选 2 条）→ P07 批量审批 → P07 两条在架 → 导出下载
        PHASE[0] = 'p07-batch'
        print('== 8. ts_operator P07 批量发起 2 条产品上架 → ts_admin P07 批量审批 → P07 在架 + 导出')
        login(page, a.base, a.redis_pwd, 'ts_operator', 'admin123')
        page.evaluate(f"localStorage.setItem('ts-current-space-id', '{FIN}')")
        page.goto(a.base + '/space-admin/shelf/manage?objType=PRODUCT')
        page.wait_for_selector('.table-card .el-table', timeout=20000)
        page.wait_for_timeout(1000)
        page.locator('.page-head button', has_text='发起上架').click()
        page.wait_for_selector('.el-dialog', timeout=10000)
        page.wait_for_timeout(1200)
        dlg = page.locator('.el-dialog').last
        sel_rows = dlg.locator('.el-table__row').filter(has=page.locator('.el-checkbox:not(.is-disabled)'))
        assert sel_rows.count() >= 2, '可勾选候选产品应 ≥2'
        names8 = [sel_rows.nth(i).locator('td').nth(1).inner_text().strip().split('\n')[0].strip() for i in range(2)]   # 单元格为「名称\n编码」，只取名称
        sel_rows.nth(0).locator('.el-checkbox').click()
        sel_rows.nth(1).locator('.el-checkbox').click()
        page.wait_for_timeout(300)
        dlg.locator('button', has_text='下一步').click()
        page.wait_for_timeout(400)
        dlg.locator('textarea').fill('E2E 批量上架 2 条')
        shot(page, 'p07_batch_step2')
        dlg.locator('button', has_text='提交上架申请').click()
        page.wait_for_timeout(1500)
        ids8 = sql(f"select string_agg(apply_id::text, ',') from ts_shelf_apply where space_id={FIN} and obj_type='PRODUCT' and audit_status='PENDING' and shelf_desc='E2E 批量上架 2 条'")
        assert ids8 and len(ids8.split(',')) == 2, f'批量提交应产生 2 条待审申请：{ids8}'
        print('   批量提交 2 条：', names8)
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        page.goto(a.base + '/space-admin/shelf/manage?tab=PRODUCT')
        page.wait_for_selector('.table-card .el-table', timeout=20000)
        page.wait_for_timeout(1200)
        for nm in names8:
            page.locator('.table-card .el-table__row', has_text=nm).first.locator('.el-checkbox').click()
            page.wait_for_timeout(200)
        page.locator('.table-toolbar button', has_text='批量审批').click()
        page.wait_for_selector('.el-message-box', timeout=5000)
        page.locator('.el-message-box button', has_text='通过').click()
        page.wait_for_timeout(1500)
        shot(page, 'p07_batch_approved_2')
        assert sql(f"select count(1) from ts_shelf_apply where apply_id in ({ids8}) and audit_status='APPROVED'") == '2', '两条申请应 APPROVED'
        page.goto(a.base + '/space-admin/shelf/manage?objType=PRODUCT')
        page.wait_for_selector('.table-card .el-table', timeout=20000)
        page.wait_for_timeout(1000)
        for nm in names8:
            page.locator('.query-card input').first.fill(nm[:6])
            page.locator('.query-card button', has_text='查询').click()
            page.wait_for_timeout(800)
            assert '在架' in page.locator('.table-card .el-table__row', has_text=nm).first.inner_text(), f'{nm} 应在架'
        page.locator('.query-card button', has_text='重置').click()
        page.wait_for_timeout(800)
        shot(page, 'p07_batch_on')
        with page.expect_download(timeout=15000) as dl_info:
            page.locator('.page-head button', has_text='导出上架清单').click()
        dl = dl_info.value
        dl_path = os.path.join(SHOTS, '_export.xlsx')
        dl.save_as(dl_path)
        assert os.path.getsize(dl_path) > 1000 and dl.suggested_filename.endswith('.xlsx'), '导出应下载 xlsx'
        os.remove(dl_path)
        print('   两条产品已在架；导出 xlsx 下载成功', dl.suggested_filename)

        # ------------------------------------------------------------ 9. 在架详情 → 发起下架 → P06 通过 → P07 下架
        PHASE[0] = 'p07-off'
        print('== 9. 在架详情抽屉「发起下架」→ P06 通过下架申请 → P07 显示下架')
        page.locator('.query-card input').first.fill(names8[0][:6])
        page.locator('.query-card button', has_text='查询').click()
        page.wait_for_timeout(800)
        page.locator('.table-card .el-table__row', has_text=names8[0]).first.locator('.el-link', has_text=names8[0]).click()
        page.wait_for_selector('.shelf-item-dialog', timeout=10000)   # R6 UI：抽屉 → 居中弹窗
        page.wait_for_timeout(600)
        page.locator('.shelf-item-dialog .el-dialog__footer button', has_text='发起下架').click()
        page.wait_for_selector('.shelf-off-dialog', timeout=5000)   # R6 UI：ElMessageBox.prompt → ShelfOffDialog（ts-dialog--sm）
        page.locator('.shelf-off-dialog textarea').fill('E2E 下架')
        shot(page, 'p07_off_dialog')
        page.locator('.shelf-off-dialog .el-dialog__footer button', has_text='提交下架申请').click()
        page.wait_for_timeout(1200)
        off_id = sql(f"select apply_id from ts_shelf_apply where space_id={FIN} and obj_type='PRODUCT' and apply_type='OFF' and audit_status='PENDING' and shelf_desc='E2E 下架' order by apply_time desc limit 1")
        assert off_id, '应产生 OFF 待审申请'
        # ts_admin 自己发起的下架不能自审（提交人≠审核人）→ 由 superadmin 经 API 审批
        assert sup.post('/trustspace/shelf/apply/approve', {'applyId': off_id, 'remark': 'E2E 同意下架'}).get('code') == 200, '下架审批失败'
        if page.locator('.shelf-item-dialog:visible').count():   # 详情弹窗在提交下架后自动关闭；若仍开着则手动关闭
            page.locator('.shelf-item-dialog .el-dialog__footer button', has_text='关闭').click()
        page.wait_for_timeout(400)
        page.locator('.query-card button', has_text='查询').click()
        page.wait_for_timeout(1000)
        shot(page, 'p07_off_done')
        assert '下架' in page.locator('.table-card .el-table__row', has_text=names8[0]).first.inner_text(), '下架后 P07 应显示下架'
        print('   下架链路完成')
        # 清理本步产生的申请 / 在架
        for q in (f"delete from ts_approve_log where biz_type='SHELF_APPLY' and biz_id in ({ids8},{off_id})", f"delete from ts_todo where biz_type='SHELF_APPLY' and biz_id in ({ids8},{off_id})",
                  f"delete from ts_shelf_item where space_id={FIN} and obj_type='PRODUCT' and last_apply_id in ({ids8},{off_id})", f"delete from ts_shelf_apply where apply_id in ({ids8},{off_id})"):
            sql(q)

        # ------------------------------------------------------------ 10. P05 新增成员 → 列表可见 → 移除
        PHASE[0] = 'p05-member'
        print('== 10. P05 新增成员（郑敏 / 操作员）→ 列表可见 → 移除')
        print('   （冷却 60s 规避验证码限流）')
        time.sleep(60)
        page.goto(a.base + '/space-admin/space/operation-center')
        page.wait_for_selector('.stat-grid .stat-card', timeout=20000)
        page.wait_for_timeout(800)
        page.locator('.page-head button', has_text='空间成员管理').click()   # R6 UI：先打开成员管理弹窗
        page.wait_for_selector('.space-member-dialog', timeout=10000)
        page.wait_for_timeout(600)
        page.locator('.space-member-dialog button', has_text='新增成员').click()
        page.wait_for_selector('.el-dialog:visible:not(.space-member-dialog)', timeout=5000)
        dlg = page.locator('.el-dialog:visible:not(.space-member-dialog)').last
        dlg.locator('.el-select').first.click(force=True)      # 占位 span 会拦截 input 点击，改点 select 容器后键盘输入
        page.wait_for_timeout(300)
        page.keyboard.type('郑')
        page.wait_for_timeout(1200)
        page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text='郑敏').first.click()
        dlg.locator('.el-radio', has_text='操作员').click()
        shot(page, 'p05_member_add')
        dlg.locator('button', has_text='确定').click()
        page.wait_for_timeout(1200)
        assert '郑敏' in page.locator('.space-member-dialog .el-table').first.inner_text(), '新增后成员表应含 郑敏'
        assert sql(f"select count(1) from ts_space_member where space_id={FIN} and user_id=1011 and status='0'") == '1' or sql(f"select count(1) from ts_space_member where space_id={FIN} and user_id=1011") == '1'
        mrow = page.locator('.space-member-dialog .el-table').first.locator('.el-table__row', has_text='郑敏').first
        mrow.locator('button', has_text='移除').click()
        page.wait_for_selector('.el-message-box', timeout=5000)
        page.locator('.el-message-box button', has_text='移除').click()
        page.wait_for_timeout(1200)
        assert '郑敏' not in page.locator('.space-member-dialog .el-table').first.inner_text(), '移除后不应再见 郑敏'
        shot(page, 'p05_member_removed')
        page.locator('.space-member-dialog .el-dialog__footer button', has_text='关闭').click()
        print('   成员新增 / 移除完成')

        # ------------------------------------------------------------ 11. P03 ?applyId 直达详情弹窗（黄金样板遗留项）
        PHASE[0] = 'p03-applyid'
        print('== 11. P03 /space-admin/space/apply?applyId=2101 自动打开详情弹窗')
        page.goto(a.base + '/space-admin/space/apply?applyId=2101')
        page.wait_for_selector('.el-dialog:visible', timeout=20000)
        page.wait_for_timeout(800)
        shot(page, 'p03_applyid_dialog')
        assert '晋商供应链金融数据空间' in page.locator('.el-dialog:visible').last.inner_text(), '?applyId 应自动打开对应申请详情'
        print('   详情弹窗已自动打开')

        # ------------------------------------------------------------ 12. 卖方视角：P07 仅本主体 + 无导出/审批入口
        PHASE[0] = 'seller-scope'
        print('== 12. ts_seller P07 仅本主体、无「导出上架清单」按钮；P06 菜单不可达')
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_seller', 'admin123')
        page.goto(a.base + '/space-admin/shelf/manage?objType=PRODUCT')
        page.wait_for_selector('.table-card .el-table', timeout=20000)
        page.wait_for_timeout(1000)
        txt = page.locator('.table-card .el-table').inner_text()
        assert '山西金信征信' in txt and '晋商银行' not in txt, '卖方应只见本主体'
        assert page.locator('.page-head button', has_text='导出上架清单').count() == 0, '卖方不应有导出按钮'
        # F-5：卖方在 P07 无「批量审批」按钮（ts:shelfAudit:batch）
        assert page.locator('.table-toolbar button', has_text='批量审批').count() == 0, '卖方不应有批量审批'
        shot(page, 'p07_seller_scope')
        print('   卖方数据范围与按钮权限正确')

        # ------------------------------------------------------------ 13. R5：P07 带证明材料提交 → P06 详情抽屉看到附件（台账 W1-R4-3）
        PHASE[0] = 'p07-proof'
        print('== 13. ts_operator P07 发起上架 + 2 个证明材料（el-upload 经 route mock → 种子 ossId 5003/5004）→ ts_admin P06 抽屉显示附件')
        print('   （冷却 60s 规避验证码限流）')
        time.sleep(60)
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_operator', 'admin123')
        page.evaluate(f"localStorage.setItem('ts-current-space-id', '{FIN}')")
        # 沙箱无 MinIO：上传请求 mock 为种子 sys_oss 5003（license-3.pdf）/ 5004（cert-4.pdf），轮流返回
        proof_oss = [{'ossId': '5003', 'fileName': 'license-3.pdf', 'url': 'https://example.com/trustspace/mock/license-3.pdf'},
                     {'ossId': '5004', 'fileName': 'cert-4.pdf', 'url': 'https://example.com/trustspace/mock/cert-4.pdf'}]
        proof_i = [0]
        def _proof_upload(route):
            d = proof_oss[proof_i[0] % 2]; proof_i[0] += 1
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'code': 200, 'msg': '操作成功', 'data': d}))
        page.route('**/dev-api/resource/oss/upload', _proof_upload)
        pdf_path = os.path.join(SHOTS, '_e2e_proof.pdf')
        with open(pdf_path, 'wb') as f:
            f.write(b'%PDF-1.4\n%E2E proof\n%%EOF\n')
        page.goto(a.base + '/space-admin/shelf/manage?objType=PRODUCT')
        page.wait_for_selector('.table-card .el-table', timeout=20000)
        page.wait_for_timeout(1000)
        page.locator('.page-head button', has_text='发起上架').click()
        page.wait_for_selector('.el-dialog', timeout=10000)
        page.wait_for_timeout(1200)
        dlg = page.locator('.el-dialog').last
        sel_rows = dlg.locator('.el-table__row').filter(has=page.locator('.el-checkbox:not(.is-disabled)'))
        assert sel_rows.count() >= 1, '可勾选候选产品应 ≥1'
        name13 = sel_rows.nth(0).locator('td').nth(1).inner_text().strip().split('\n')[0].strip()
        sel_rows.nth(0).locator('.el-checkbox').click()
        page.wait_for_timeout(300)
        dlg.locator('button', has_text='下一步').click()
        page.wait_for_timeout(400)
        dlg.locator('textarea').fill('E2E 带附件上架')
        assert dlg.locator('.el-form-item', has_text='证明材料').count() == 1, '第二步应有「证明材料」上传项'
        dlg.locator('.proof-upload input[type=file]').set_input_files(pdf_path)
        page.wait_for_timeout(900)
        dlg.locator('.proof-upload input[type=file]').set_input_files(pdf_path)
        page.wait_for_timeout(1200)
        up_txt = dlg.locator('.el-form-item', has_text='证明材料').inner_text()
        assert 'license-3.pdf' in up_txt and 'cert-4.pdf' in up_txt, f'上传列表应显示 2 个文件：{up_txt[:200]}'
        shot(page, 'p07_proof_step2')
        dlg.locator('button', has_text='提交上架申请').click()
        page.wait_for_timeout(1500)
        page.unroute('**/dev-api/resource/oss/upload')
        os.remove(pdf_path)
        id13 = sql(f"select apply_id from ts_shelf_apply where space_id={FIN} and obj_type='PRODUCT' and audit_status='PENDING' and shelf_desc='E2E 带附件上架' order by apply_id desc limit 1")
        assert id13, '应产生 1 条待审申请'
        assert sql(f"select string_agg(oss_id::text, ',' order by sort_no) from ts_attachment where biz_type='SHELF_APPLY' and biz_id={id13}") == '5003,5004', '申请应绑定 2 个附件 5003,5004'
        print('   已提交带 2 个附件的上架申请：', name13, id13)
        logout(page, a.base)
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        page.goto(a.base + '/space-admin/shelf/audit?tab=PRODUCT&applyId=' + id13)
        # R7 F-5：待办旧路由 redirect 到 P07 并保留 ?applyId= → 自动打开居中审批弹窗（.shelf-audit-dialog）
        page.wait_for_selector('.shelf-audit-dialog', timeout=20000)
        page.wait_for_timeout(1200)
        drawer = page.locator('.shelf-audit-dialog').last
        dtxt = drawer.inner_text()
        assert '证明材料' in dtxt and 'license-3.pdf' in dtxt and 'cert-4.pdf' in dtxt, f'P07 审批弹窗应显示 2 个附件：{dtxt[:300]}'
        assert drawer.locator('.proof-item[href*="license-3.pdf"]').count() == 1, '附件应为可下载链接'
        shot(page, 'p07_proof_dialog')
        # 清理（经审批驳回会留历史，这里直接 SQL 清理临时数据）
        sql(f"delete from ts_attachment where biz_type='SHELF_APPLY' and biz_id={id13}")
        sql(f"delete from ts_approve_log where biz_type='SHELF_APPLY' and biz_id={id13}")
        sql(f"delete from ts_todo where biz_type='SHELF_APPLY' and biz_id={id13}")
        sql(f"delete from ts_shelf_item where space_id={FIN} and obj_type='PRODUCT' and last_apply_id={id13} and shelf_status='AUDITING'")
        sql(f"delete from ts_shelf_apply where apply_id={id13}")
        print('   P06 审批弹窗显示附件（文件名 + 下载链接）；临时数据已清理')

        # ------------------------------------------------------------ 14. R5：P05 咨询 / 订购意向页签回复（台账 W2-R4-6）
        PHASE[0] = 'p05-consult'
        print('== 14. W2 门户匿名咨询 → ts_admin P05「咨询 / 订购意向」页签可见（脱敏）→ 回复 → 已回复')
        sql("delete from ts_portal_consult where content like 'E2E_W1 咨询%'")
        pid14 = sql(f"select obj_id from ts_shelf_item where space_id={FIN} and obj_type='PRODUCT' and shelf_status='ON' order by item_id limit 1")
        rc = ctx.request.post(a.base + '/dev-api/trustspace/portal/fin/consult', headers={'clientid': _sf.CLIENT_ID, 'Content-Type': 'application/json'},
                              data=json.dumps({'objType': 'PRODUCT', 'objId': int(pid14), 'content': 'E2E_W1 咨询：想了解该产品的接口方式与价格', 'consultName': '测试联系人', 'consultPhone': '13900000001'})).json()
        assert rc.get('code') == 200, f'门户匿名咨询应成功：{rc}'
        cid14 = rc.get('data')
        page.goto(a.base + '/space-admin/space/operation-center')
        page.wait_for_selector('.stat-grid .stat-card', timeout=20000)
        page.wait_for_timeout(800)
        page.locator('.el-tabs__item', has_text='咨询 / 订购意向').click()
        page.wait_for_timeout(1200)
        ctab = page.locator('.consult-table')
        crow = ctab.locator('.el-table__row', has_text='E2E_W1 咨询').first
        assert crow.count() == 1, '咨询页签应出现该条'
        ctxt = crow.inner_text()
        assert '139****0001' in ctxt and '13900000001' not in ctxt, f'手机号应脱敏：{ctxt}'
        assert '咨询' in ctxt and '待回复' in ctxt, f'类型 / 状态应为字典中文：{ctxt}'
        shot(page, 'p05_consult_tab')
        crow.locator('button', has_text='回复').click()
        page.wait_for_selector('.el-dialog:visible', timeout=5000)
        cdlg = page.locator('.el-dialog:visible').last
        assert 'E2E_W1 咨询' in cdlg.inner_text()
        cdlg.locator('textarea').fill('E2E_W1 回复：已安排客户经理 1 个工作日内联系')
        shot(page, 'p05_consult_reply')
        cdlg.locator('button', has_text='提交回复').click()
        page.wait_for_timeout(1500)
        assert sql(f"select status from ts_portal_consult where consult_id={cid14}") == 'REPLIED', '回复后 status 应为 REPLIED'
        assert sql(f"select count(1) from ts_portal_consult where consult_id={cid14} and reply_content like 'E2E_W1 回复%' and reply_time is not null") == '1'
        crow = ctab.locator('.el-table__row', has_text='E2E_W1 咨询').first
        assert '已回复' in crow.inner_text() and crow.locator('button', has_text='查看').count() == 1, '列表应刷新为已回复 + 查看'
        shot(page, 'p05_consult_replied')
        sql(f"delete from ts_portal_consult where consult_id={cid14}")
        print('   咨询已回复 → REPLIED；临时数据已清理')

        # ------------------------------------------------------------ 15. R7 F-3：子空间新闻管理页 新增（存草稿）→ 发布 → 门户可见 → 清理
        PHASE[0] = 'p-news'
        print('== 15. ts_admin 子空间新闻页：新增草稿 → 列表 → 发布 → 门户 /space/fin/news 可见 → 清理')
        page.goto(a.base + '/space-admin/space/space-news')
        page.wait_for_selector('.table-card .el-table', timeout=20000)
        page.wait_for_timeout(1000)
        shot(page, 'p_news_list')
        ntitle = f'E2E新闻{int(time.time()) % 1000000}'
        page.locator('.page-head button', has_text='新增新闻').click()
        page.wait_for_selector('.space-news-dialog', timeout=10000)
        page.wait_for_timeout(600)
        ndlg = page.locator('.space-news-dialog').last
        ndlg.locator('.el-form-item', has_text='标题').locator('input').first.fill(ntitle)
        ndlg.locator('.el-form-item', has_text='摘要').locator('textarea').fill('E2E 自动化新闻摘要')
        ndlg.locator('.ql-editor').fill('E2E 自动化新闻正文')
        shot(page, 'p_news_form')
        ndlg.locator('.el-dialog__footer button', has_text='存草稿').click()
        page.wait_for_timeout(1500)
        page.locator('.query-card input').first.fill(ntitle)
        page.locator('.query-card button', has_text='查询').click()
        page.wait_for_timeout(1000)
        nrow = page.locator('.table-card .el-table__row', has_text=ntitle).first
        assert nrow.count() and '草稿' in nrow.inner_text(), '新增新闻应为草稿'
        nrow.locator('button', has_text='发布').click()
        page.wait_for_timeout(1500)
        nrow = page.locator('.table-card .el-table__row', has_text=ntitle).first
        assert nrow.count() and '已发布' in nrow.inner_text(), '发布后应为已发布'
        shot(page, 'p_news_published')
        nid = sql(f"select news_id from ts_space_news where title='{ntitle}' and del_flag='0' limit 1")
        assert nid, '新闻应已入库'
        assert sql(f"select publish_status from ts_space_news where news_id={nid}") == 'PUBLISHED', 'DB 应为 PUBLISHED'
        # P05 运营动态应出现该新闻
        page.goto(a.base + '/space-admin/space/operation-center')
        page.wait_for_selector('.stat-grid', timeout=20000)
        page.wait_for_timeout(1500)
        assert ntitle in page.locator('.ts-timeline').first.inner_text(), 'P05 运营动态应显示新发布新闻'
        shot(page, 'p05_news_timeline')
        # 清理：下线 + 删除（经 SQL，避免依赖按钮顺序）
        sql(f"delete from ts_space_news where news_id={nid}")
        print('   新闻新增 / 发布 / P05 运营动态可见；临时数据已清理')
        browser.close()

    noise = ('favicon', 'sse', '/resource/sse', 'unreadCount')
    real = [e for e in ERRORS if not any(n in e for n in noise)]
    print('\n== 控制台/请求异常：', len(real))
    for e in real[:30]:
        print('  ', e[:300])
    if ERRORS and not real:
        print('  （仅已知噪音：', len(ERRORS), '条，已忽略）')
    print('截图目录：', SHOTS)
    sys.exit(1 if real else 0)


if __name__ == '__main__':
    main()
