#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W7 浏览器级联调（Playwright / Chromium headless）

用途：
  在真实浏览器中跑通：登录(ts_admin) → P24 报告中心 → 生成报告（月报 / 勾选章节）→ 列表进度轮询到「成功」
  → 任务详情抽屉 → 章节在线预览（目录 + HTML + 图表）→ 下载（新窗口 GET /file?token= 200 application/pdf）
  → P04 需求洞察（摘要 / 排行 / 图表 / 供需缺口）→ P05 画像（列表 / 详情 / 查看完整留痕 / 刷新）→ P12 团队/渠道 Tab
  → P13 行业下钻 URL 带 industryCodes → P16 导出 Excel 非空 → P24 删除任务（二次确认）。PDF 下载后用 pypdf 抽中文断言。
  每步截图到 shots/w7/，收集 console error / 页面异常 / 失败请求，任一出现即判失败；结束清理本次创建的任务。
用法：python3 e2e_w7_report.py [--base http://localhost:5177] [--redis-pwd CHANGE_ME_PASSWORD]
前置：前端 dev server(5177) 与后端(8080) 已启动；验证码通过 redis-cli 直读。连跑多套 E2E 注意 /auth/code 限流（每分钟 10 次）。

版本：v2.0.0-m4   创建：AI研发(W7)   日期：2026-12-12
"""
import argparse
import datetime as dt
import os
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright

SHOTS = os.path.join(os.path.dirname(__file__), 'shots', 'w7')
ERRORS = []
STEP = 0
PHASE = ['init']
TAG = 'E2EW7-' + time.strftime('%H%M%S')


def shot(page, name):
    global STEP
    STEP += 1
    os.makedirs(SHOTS, exist_ok=True)
    page.screenshot(path=os.path.join(SHOTS, f'{STEP:02d}_{name}.png'), full_page=True)


def sql(q):
    env = dict(os.environ, PGPASSWORD=os.environ.get('TS_DB_PASSWORD', 'CHANGE_ME_PASSWORD'))
    return subprocess.run(['psql', '-h', 'localhost', '-U', 'trustspace', '-d', 'trustspace', '-tAc', q],
                          capture_output=True, text=True, env=env).stdout.strip()


def cleanup(prefix=None):
    """清理本次（缺省 TAG）或全部历史 E2EW7-* 残留任务（上次被中断时未清理的脏数据）"""
    like = (prefix or TAG) + '%'
    ids = sql(f"select string_agg(task_id::text, ',') from ts_report_task where report_title like '{like}'")
    if ids:
        rids = sql(f"select string_agg(report_id::text, ',') from ts_report where task_id in ({ids})")
        if rids:
            sql(f"delete from ts_report_section where report_id in ({rids})")
            sql(f"delete from ts_report where report_id in ({rids})")
            for rid in rids.split(','):
                p = os.path.join(os.path.dirname(__file__), '..', '..', 'logs', 'report', f'report-{rid}.pdf')
                if os.path.exists(p):
                    os.remove(p)
        sql(f"delete from ts_todo where biz_type = 'REPORT' and biz_id in ({ids})")
        sql(f"delete from ts_message_read where message_id in (select message_id from ts_message where biz_type = 'REPORT' and biz_id in ({ids}))")
        sql(f"delete from ts_message where biz_type = 'REPORT' and biz_id in ({ids})")
        sql(f"delete from ts_report_task where task_id in ({ids})")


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
    page.reload()
    page.wait_for_timeout(1500)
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


def confirm_box(page):
    """点击 ElMessageBox「确定」：等动画结束后点击；按钮在请求期间会短暂 disabled 触发 Playwright 稳定性超时，此时点击已生效，忽略即可"""
    page.wait_for_selector('.el-message-box:visible .el-message-box__btns .el-button--primary', timeout=5000)
    page.wait_for_timeout(800)  # 等开启动画结束
    box = page.locator('.el-message-box:visible').last
    # 平台补丁（plugins/modal.ts）：文案含「删除」的确认框需手动输入「确认删除」才可执行
    if box.locator('input:visible').count():
        box.locator('input:visible').first.fill('确认删除')
        page.wait_for_timeout(300)
    btn = page.locator('.el-message-box:visible .el-message-box__btns .el-button--primary').last
    # 直接派发 DOM click，绕过 Playwright 稳定性检查（按钮点击后立即 loading/disabled 会导致 click() 超时）
    btn.evaluate('el => el.click()')
    for _ in range(20):
        page.wait_for_timeout(250)
        if page.locator('.el-message-box:visible').count() == 0:
            return


def free_month():
    """找一个 ts_admin 尚无 MONTHLY/ALL 任务的月份（避开去重索引）"""
    ym = dt.date.today().replace(day=1)
    for _ in range(36):
        ym = (ym - dt.timedelta(days=1)).replace(day=1)
        period = ym.strftime('%Y-%m')
        n = sql(f"select count(1) from ts_report_task where template_code='MONTHLY' and period_value='{period}' and space_scope='ALL' "
                f"and create_by=(select user_id from sys_user where user_name='ts_admin')")
        if n == '0':
            return period
    raise RuntimeError('找不到可用月份')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--redis-pwd', default='CHANGE_ME_PASSWORD')
    a = ap.parse_args()
    cleanup('E2EW7-')  # 自愈：清理上次中断遗留
    period = free_month()
    title = f'{TAG} 全部空间运营月报 {period}'
    sections = ['经营概览', '交易分析', '需求分析', '运营建议']
    steps_ok = 0

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
        page = ctx.new_page()
        page.on('console', lambda m: ERRORS.append(f'[{PHASE[0]}][console.{m.type}] {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: ERRORS.append(f'[{PHASE[0]}][pageerror] {e} | {getattr(e, "stack", "")}'[:600]))
        page.on('response', lambda r: ERRORS.append(f'[{PHASE[0]}][http {r.status}] {r.url}') if r.status >= 400 and '/dev-api/' in r.url else None)

        PHASE[0] = 'login'
        print('== 1. ts_admin 登录')
        login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')
        steps_ok += 1

        PHASE[0] = 'report-list'
        print('== 2. 报告中心列表')
        page.goto(a.base + '/space-admin/analysis/report')
        page.wait_for_selector('.el-table', timeout=20000)
        page.wait_for_timeout(1200)
        assert page.locator('.page-head__title', has_text='报告中心').count(), '未进入报告中心页面（可能落到占位页）'
        assert page.locator('.el-table__row').count() >= 1, '任务列表为空（种子应有 8 条）'
        shot(page, 'report_list')
        steps_ok += 1

        PHASE[0] = 'report-create'
        print('== 3. 打开创建抽屉并填写')
        page.locator('.page-head button', has_text='生成报告').click()
        page.wait_for_selector('.el-drawer:visible', timeout=10000)
        page.wait_for_timeout(600)
        drawer = page.locator('.el-drawer:visible').filter(has_text='报告模板')
        drawer.locator('.el-radio-button', has_text='经营月报').click()
        page.wait_for_timeout(300)
        # 月份选择器：填值后回车
        month_input = drawer.locator('.el-form-item', has_text='统计周期').locator('input').first
        month_input.click()
        month_input.fill(period)
        month_input.press('Enter')
        page.wait_for_timeout(300)
        # 收起日期弹层：点抽屉标题（不要按 Escape，会关闭 el-drawer）
        drawer.locator('.el-drawer__header').click()
        page.wait_for_timeout(300)
        # 章节：先全部取消，再勾选 4 章
        group = drawer.locator('.el-form-item', has_text='报告章节')
        for cb in group.locator('.el-checkbox').all():
            if 'is-checked' in (cb.get_attribute('class') or ''):
                cb.click()
                page.wait_for_timeout(120)
        for s in sections:
            group.locator('.el-checkbox', has_text=s).click()
            page.wait_for_timeout(120)
        drawer.locator('.el-form-item', has_text='报告标题').locator('input').fill(title)
        shot(page, 'create_filled')
        assert '已选 4 章' in group.inner_text(), '章节勾选数不为 4'
        drawer.locator('button', has_text='开始生成').click()
        page.wait_for_timeout(1500)
        shot(page, 'create_submitted')
        row = page.locator('.el-table__row', has_text=title).first
        assert row.count(), '列表中未出现新任务'
        steps_ok += 1

        PHASE[0] = 'report-poll'
        print('== 4. 轮询到成功')
        ok = False
        for _ in range(40):
            page.wait_for_timeout(1500)
            txt = page.locator('.el-table__row', has_text=title).first.inner_text()
            if '成功' in txt:
                ok = True
                break
            if '失败' in txt:
                break
        shot(page, 'task_success')
        assert ok, '任务未在 60s 内成功'
        task_no = sql(f"select task_no from ts_report_task where report_title='{title}'")
        print('   任务成功:', task_no)
        steps_ok += 1

        PHASE[0] = 'task-detail'
        print('== 5. 任务详情弹窗（R5 UI 改版：抽屉 → ts-dialog）')
        page.locator('.el-table__row', has_text=title).first.locator('b.link').click()
        page.wait_for_selector('.el-dialog:visible .ts-desc', timeout=10000)
        page.wait_for_timeout(600)
        d = page.locator('.el-dialog:visible').filter(has_text='报告任务')
        assert '成功' in d.inner_text() and task_no in d.inner_text(), '详情弹窗状态 / 编号不符'
        assert all(s in d.inner_text() for s in sections), '详情章节标签与勾选不一致'
        shot(page, 'task_detail')
        steps_ok += 1

        PHASE[0] = 'preview'
        print('== 6. 章节在线预览')
        d.locator('button', has_text='在线预览').click()
        page.wait_for_selector('.el-dialog:visible .preview-toc', timeout=10000)
        page.wait_for_timeout(1500)
        pv = page.locator('.el-dialog:visible').filter(has_text='报告预览')
        toc = pv.locator('.preview-toc__item')
        assert toc.count() == 4, f'目录条数 {toc.count()} ≠ 4'
        assert pv.locator('.preview-section').count() == 4, '章节内容数 ≠ 4'
        assert pv.locator('.rpt-chart canvas').count() >= 1, '图表未渲染'
        toc.nth(2).click()
        page.wait_for_timeout(600)
        shot(page, 'preview')
        steps_ok += 1

        PHASE[0] = 'download'
        print('== 7. 下载（新窗口 GET /file?token=）')
        captured = {}

        def on_ctx_resp(r):
            if '/file?token=' in r.url and 'status' not in captured:
                captured['status'] = r.status
                captured['ctype'] = r.headers.get('content-type', '')
                captured['url'] = r.url

        def on_new_page(pg):
            pg.on('download', lambda d: captured.setdefault('download', d))
        ctx.on('response', on_ctx_resp)
        ctx.on('page', on_new_page)
        popup = None
        try:
            with ctx.expect_page(timeout=8000) as popup_info:
                pv.locator('button', has_text='下载 PDF').click()
            popup = popup_info.value
        except Exception:
            pass
        page.wait_for_timeout(2500)
        if 'status' not in captured and popup is not None and '/file?token=' in popup.url:
            r2 = ctx.request.get(popup.url)
            captured['status'], captured['ctype'], captured['url'] = r2.status, r2.headers.get('content-type', ''), popup.url
        if 'status' not in captured and 'download' in captured:
            d = captured['download']
            path = d.path()
            with open(path, 'rb') as f:
                head = f.read(4)
            captured['status'], captured['ctype'], captured['url'] = (200 if head == b'%PDF' else 0), 'application/pdf(download)', d.url
        assert captured.get('status') == 200 and 'pdf' in captured.get('ctype', ''), f'下载响应 {captured}'
        # 同一令牌二次下载仍 200（30 分钟内可重复）；坏令牌 403
        url = captured['url']
        # PDF 中文文本断言（pypdf）：封面 / 目录 / 页脚页码可抽出且非乱码
        try:
            import io as _io
            from pypdf import PdfReader
            pdf_bytes = ctx.request.get(url).body()
            rd = PdfReader(_io.BytesIO(pdf_bytes))
            txt = ''.join((pg.extract_text() or '') for pg in rd.pages[:3])
            assert '统计周期' in txt and '目录' in txt and '第 1 页' in txt, f'PDF 中文抽取失败：{txt[:120]!r}'
            print(f'   PDF {len(rd.pages)} 页，中文抽取 OK：{txt[:40]!r}…')
        except ImportError:
            print('   （pypdf 未安装，跳过中文断言）')
        assert ctx.request.get(url).status == 200, '同令牌二次下载失败'
        assert ctx.request.get(url.split('token=')[0] + 'token=bad').status == 403, '坏令牌未返回 403'
        print('   下载 200', captured['ctype'], '| 坏令牌 403')
        if popup is not None:
            popup.close()
        shot(page, 'download_ok')
        page.keyboard.press('Escape')
        page.wait_for_timeout(400)
        steps_ok += 1

        PHASE[0] = 'insight'
        print('== 8. 需求洞察页')
        page.goto(a.base + '/eco-admin/demand/insight')
        page.wait_for_selector('.insight-page .summary-card', timeout=20000)
        page.wait_for_timeout(2500)
        assert page.locator('.page-head__title', has_text='需求洞察').count(), '未进入需求洞察页面'
        assert page.locator('.summary-list li').count() >= 2, '结论 / 建议为空'
        assert page.locator('.insight-page canvas').count() >= 4, '图表未全部渲染'
        gap_rows = page.locator('.insight-page .el-table').last.locator('.el-table__row')
        assert gap_rows.count() == 7, f'供需缺口行数 {gap_rows.count()} ≠ 7'
        shot(page, 'insight')
        # 切换周期 → 近 90 天
        page.locator('.query-card .el-radio-button', has_text='近 90 天').click()
        page.wait_for_timeout(2000)
        shot(page, 'insight_90d')
        assert page.locator('.insight-page .stat-card__label', has_text='需求转化商机').count(), '转化商机指标卡缺失'
        assert page.locator('.insight-page .type-table .el-table__row').count() >= 3, '类型分布表（含转化率列）未渲染'
        steps_ok += 1

        PHASE[0] = 'customer'
        print('== 9. P05 客户需求画像：列表 → 详情弹窗 → 查看完整联系人 → 立即刷新')
        page.goto(a.base + '/eco-admin/demand/customer')
        page.wait_for_selector('.customer-page .el-table__row', timeout=20000)
        page.wait_for_timeout(1200)
        rows = page.locator('.customer-page .el-table__row')
        assert rows.count() >= 1, '画像列表为空'
        assert page.locator('.customer-page .status-pill').count() >= 1, '画像标签字典未渲染'
        shot(page, 'customer_list')
        rows.first.locator('b.link').click()
        # R5 UI 改版：详情抽屉 → ts-dialog--lg
        page.wait_for_selector('.el-dialog:visible .mini-stat', timeout=10000)
        page.wait_for_timeout(800)
        dr = page.locator('.el-dialog:visible')
        assert dr.locator('.el-tabs__item').count() >= 3, '详情弹窗缺少 关联需求 / 商机 / 跟进 Tab'
        masked = dr.locator('.contact-phone').all_inner_texts()
        if masked and any('****' in m for m in masked):
            before_log = int(sql("select count(1) from ts_sensitive_view_log where obj_type='CUSTOMER_PROFILE'"))
            dr.locator('button', has_text='查看完整').click()
            page.wait_for_timeout(1500)
            plain = dr.locator('.contact-phone').all_inner_texts()
            assert all('****' not in x for x in plain), f'查看完整后仍脱敏 {plain}'
            after_log = int(sql("select count(1) from ts_sensitive_view_log where obj_type='CUSTOMER_PROFILE'"))
            assert after_log == before_log + 1, f'敏感留痕未 +1 ({before_log}→{after_log})'
            print('   联系人明文 + 敏感留痕 +1')
        shot(page, 'customer_detail')
        dr.locator('.el-dialog__header').click()
        page.keyboard.press('Escape')
        page.wait_for_timeout(500)
        rt_before = sql("select max(refresh_time) from ts_customer_profile")
        page.locator('.customer-page .page-head button', has_text='立即刷新').click()
        confirm_box(page)
        for _ in range(20):
            page.wait_for_timeout(500)
            if sql("select max(refresh_time) from ts_customer_profile") != rt_before:
                break
        assert sql("select max(refresh_time) from ts_customer_profile") != rt_before, '刷新未生效（refresh_time 未更新）'
        shot(page, 'customer_refreshed')
        steps_ok += 1

        PHASE[0] = 'performance'
        print('== 10. P12 业绩分析：团队 → 渠道 Tab')
        page.goto(a.base + '/eco-admin/crm/performance')
        page.wait_for_selector('.perf-page .perf-table', timeout=20000)
        page.wait_for_timeout(1500)
        page.locator('.perf-page .el-radio-button', has_text='本年').click()
        page.wait_for_timeout(1500)
        team_rows = page.locator('.perf-page .perf-table .el-table__row').count()
        assert team_rows >= 1, '团队业绩为空'
        assert page.locator('.perf-page canvas').count() >= 2, '对比图未渲染'
        shot(page, 'perf_team')
        page.locator('.perf-page .el-tabs__item', has_text='渠道分析').click()
        page.wait_for_timeout(1800)
        assert page.locator('.perf-page .el-table__header', has_text='线索来源渠道').count(), '渠道 Tab 表头未切换'
        assert page.locator('.perf-page .perf-table .el-table__row').count() >= 1, '渠道分析为空'
        shot(page, 'perf_channel')
        steps_ok += 1

        PHASE[0] = 'dashboard'
        print('== 11. P13 多维看板：行业维度下钻 → URL 带 industryCodes')
        page.goto(a.base + '/eco-admin/crm/dashboard')
        page.wait_for_selector('.board-page .dim-table .el-table__row', timeout=20000)
        page.wait_for_timeout(1500)
        assert page.locator('.board-page .funnel__row').count() == 5, '漏斗非 5 级'
        shot(page, 'dashboard')
        page.locator('.board-page .dim-table .el-table__row').first.click()
        page.wait_for_url('**/eco-admin/crm/opportunity**', timeout=10000)
        assert 'industryCodes=' in page.url and 'from=dashboard' in page.url, f'下钻 URL 缺参数：{page.url}'
        print('   下钻 →', page.url.split('?')[1])
        page.wait_for_timeout(1500)
        shot(page, 'dashboard_drill')
        steps_ok += 1

        PHASE[0] = 'projectStat'
        print('== 12. P16 项目统计：下钻 + 导出 Excel 非空')
        page.goto(a.base + '/eco-admin/crm/project-stat')
        page.wait_for_selector('.pstat-page .dim-table', timeout=20000)
        page.wait_for_timeout(1800)
        assert page.locator('.pstat-page .stat-card').count() == 4, '总览指标卡非 4 个'
        page.locator('.pstat-page .el-radio-button', has_text='区域').click()
        page.wait_for_timeout(1200)
        shot(page, 'project_stat')
        with page.expect_download(timeout=15000) as dl_info:
            page.locator('.pstat-page .page-head button', has_text='导出 Excel').click()
        dl = dl_info.value
        xlsx = dl.path()
        size = os.path.getsize(xlsx)
        with open(xlsx, 'rb') as f:
            assert f.read(2) == b'PK' and size > 2000, f'导出文件异常 size={size}'
        print(f'   导出 {dl.suggested_filename} {size} B')
        shot(page, 'project_stat_exported')
        steps_ok += 1

        PHASE[0] = 'delete'
        print('== 13. P24 删除任务（二次确认）→ 列表消失')
        page.goto(a.base + '/space-admin/analysis/report')
        page.wait_for_selector('.el-table__row', timeout=20000)
        page.fill('.query-card input[placeholder*="任务编号"]', TAG)
        page.keyboard.press('Enter')
        page.wait_for_timeout(1500)
        row = page.locator('.el-table__row', has_text=TAG).first
        assert row.count(), '未找到本次任务'
        row.locator('button', has_text='删除').click()
        page.wait_for_selector('.el-message-box:visible', timeout=5000)
        assert '不可恢复' in page.locator('.el-message-box:visible').inner_text(), '删除二次确认文案缺失'
        shot(page, 'delete_confirm')
        confirm_box(page)
        for _ in range(16):
            page.wait_for_timeout(500)
            if page.locator('.el-table__row', has_text=TAG).count() == 0:
                break
        assert page.locator('.el-table__row', has_text=TAG).count() == 0, '删除后列表仍存在'
        assert sql(f"select count(1) from ts_report_task where report_title like '{TAG}%'") == '0', '删除后库中仍存在'
        shot(page, 'deleted')
        steps_ok += 1
        browser.close()

    noise = ('favicon', 'sse', '/resource/sse', 'unreadCount')
    real = [e for e in ERRORS if not any(n in e for n in noise)]
    print(f'\n== 步骤 {steps_ok}/13；控制台/请求异常：', len(real))
    for e in real[:30]:
        print('  ', e[:300])
    if ERRORS and not real:
        print('  （仅已知噪音：', len(ERRORS), '条，已忽略）')
    cleanup()
    print('  数据已清理；截图目录', SHOTS)
    sys.exit(1 if real else 0)


if __name__ == '__main__':
    try:
        main()
    except SystemExit:
        raise
    except Exception as e:  # noqa: BLE001
        print('EXCEPTION:', repr(e)[:600])
        print('  已采集异常:', len(ERRORS))
        for x in ERRORS[:10]:
            print('   ', x[:300])
        cleanup()
        sys.exit(2)
