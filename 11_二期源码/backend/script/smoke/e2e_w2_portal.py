#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W2 子空间门户浏览器级联调（Playwright / Chromium headless，结构复制 e2e_golden_sample.py）

链路：匿名遍历 7 个空间 home + trade（各一张截图，主色互不相同）→ fin / log 其余栏目 → 停用空间 chem 友好 404
      → fin 交易大厅筛选（数据产品 + 固定价）→ 产品详情 → 需求详情匿名「响应需求」留资提交
      → Header 栏目开关（ts_admin 经 P04 接口 PUT columnsJson 去掉「需求大厅」→ 匿名头部少一项 → 还原）
      → 移动端视口 375×812（home / trade / merchant 无横向滚动，各一张截图）
      → ts_seller 登录 → join 页 4 步表单（营业执照必传校验）→ 经接口以种子 OSS 提交 → 「我的申请」页签出现新记录 + 审批进度
      → ts_admin 登录 → /space/fin/home?preview=1 预览模式（预览条可见，config 请求带 preview=true）。
第 4 轮追加：document.title「{栏目} · {空间名}」；about 联系人脱敏；404 页返回总门户；产品详情进入触发 visit 埋点（匿名 user_id 空 / 登录带 user_id）；
      匿名「立即订购」→ 登录引导；ts_seller 登录后「立即订购」→ ConsultDialog（ORDER）提交 → ts_portal_consult consult_type=ORDER +1；
      跨包：ts_admin 审核通过 E2E 入驻申请 → 匿名 merchant 页出现新伙伴 → 清理。
每步截图到 shots/w2/，收集 console error / 页面异常 / 失败请求，任一出现即判失败。
匿名段若出现 el-message-box（如「登录状态已过期」）直接判失败，不做兜底关闭。
用法：python3 e2e_w2_portal.py [--base http://localhost:5177] [--api http://localhost:8080] [--redis-pwd CHANGE_ME_PASSWORD]
前置：前端 dev server(5177) 与后端(8080) 已启动；沙盒无 MinIO，不做真实文件上传（FileUpload 组件保留，营业执照用种子 OSS 5003）。

版本：v3.0.0   创建：AI研发（W2）   日期：2026-12-11
修改记录：2026-12-12 AI研发（W2）去掉 dismiss_relogin 兜底；7 slug 走查；Header 栏目开关段；移动端段；preview=1 段；「我的申请」进度
          2026-12-12 AI研发（W2）第 4 轮：title / about 脱敏 / 404 返回 / visit 埋点 / ORDER 订购 / 跨包 join→merchant
          2026-12-12 AI研发（W2）第 5 轮：列表页 COLUMN 埋点 / about「政策与公告」抽屉 / 已关闭栏目重定向
"""
import argparse, json, os, random, string, subprocess, sys, time
sys.path.insert(0, os.path.dirname(__file__))
from playwright.sync_api import sync_playwright
from smoke_space_flow import Client


def sql(q):
    r = subprocess.run(['psql', '-h', 'localhost', '-U', 'trustspace', '-d', 'trustspace', '-tAc', q], env=dict(os.environ, PGPASSWORD='CHANGE_ME_PASSWORD'), capture_output=True, text=True)
    return r.stdout.strip()

SHOTS = os.path.join(os.path.dirname(__file__), 'shots', 'w2')
ERRORS = []
STEP = 0
PHASE = ['init']
SLUGS = ['fin', 'cul', 'med', 'ind', 'geo', 'met', 'log']
PAGES = ['home', 'trade', 'merchant', 'demand', 'about']
FIN_SPACE_ID = 1001


def shot(page, name):
    global STEP
    STEP += 1
    page.screenshot(path=os.path.join(SHOTS, f'{STEP:02d}_{name}.png'), full_page=True)


def goto(page, base, path, selector='.space-portal__main'):
    page.goto(base + path)
    page.wait_for_selector(selector, timeout=20000)
    page.wait_for_timeout(1200)
    # 不再兜底关闭弹窗：门户任何页面出现 el-message-box（如「登录状态已过期」）即判失败
    assert page.locator('.el-message-box').count() == 0, f'{path} 出现 el-message-box 弹窗'


def no_hscroll(page):
    return page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth')


def login_ui(page, base, api, redis_pwd, user, pwd):
    """与 e2e_golden_sample 相同的登录方式（验证码直读 Redis）"""
    import subprocess
    page.goto(base + '/login')
    page.wait_for_selector('.login-form', timeout=20000)
    holder = {}

    def on_code(r):
        if '/auth/code' in r.url and r.status == 200 and not holder.get('done'):
            try:
                holder['uuid'] = r.json()['data']['uuid']
            except Exception:
                pass
    page.on('response', on_code)
    page.reload()
    page.wait_for_timeout(1500)
    assert holder.get('uuid'), '未拿到验证码 uuid'
    holder['done'] = True
    page.remove_listener('response', on_code)
    code = subprocess.run(['redis-cli', '-a', redis_pwd, '--no-auth-warning', 'get', f"global:captcha_codes:{holder['uuid']}"], capture_output=True, text=True).stdout.strip().strip('"')
    inputs = page.locator('.login-form input')
    inputs.nth(0).fill(user)
    inputs.nth(1).fill(pwd)
    page.locator('.login-form input').filter(has_not=page.locator('[type=password]')).nth(1).fill(code)
    page.locator('.login-form button').first.click()
    page.wait_for_url(lambda u: '/login' not in u, timeout=20000)
    page.wait_for_timeout(800)


def attach_listeners(page):
    page.on('console', lambda m: ERRORS.append(f'[{PHASE[0]}][console.{m.type}] {m.text}') if m.type == 'error' else None)
    page.on('pageerror', lambda e: ERRORS.append(f'[{PHASE[0]}][pageerror] {e}'[:600]))
    page.on('response', lambda r: ERRORS.append(f'[{PHASE[0]}][http {r.status}] {r.url}') if r.status >= 400 and '/dev-api/' in r.url else None)


def portal_config_body(d):
    """由 GET /trustspace/space/portal/{id} 的返回拼 P04 PUT 请求体（只改 columnsJson，其它原样回写）"""
    body = {k: d.get(k) for k in ('portalTitle', 'logoOssId', 'themeColor', 'slogan', 'intro', 'recommendPartnerIds')}
    body['banners'] = [{'ossId': b.get('ossId'), 'title': b.get('title'), 'linkUrl': b.get('linkUrl')} for b in (d.get('banners') or [])]
    body['columnsJson'] = d.get('columnsJson')
    return body


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--api', default='http://localhost:8080')
    ap.add_argument('--redis-pwd', default='CHANGE_ME_PASSWORD')
    a = ap.parse_args()
    os.makedirs(SHOTS, exist_ok=True)
    stamp = time.strftime('%H%M%S')

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
        page = ctx.new_page()
        attach_listeners(page)

        print('== 1. 匿名走查 7 个空间 home + trade（各一张截图）')
        colors = {}
        for slug in SLUGS:
            for col in ('home', 'trade'):
                PHASE[0] = f'{slug}-{col}'
                goto(page, a.base, f'/space/{slug}/{col}')
                assert page.locator('.sp-error').count() == 0, f'{slug}/{col} 渲染为错误页'
                assert page.locator('.sp-header__nav-item').count() >= 5, f'{slug}/{col} 头部栏目缺失'
                assert no_hscroll(page), f'{slug}/{col} 桌面端出现横向滚动'
                sp_name = page.locator('.sp-header__title').inner_text().strip()
                exp_title = f"{'首页' if col == 'home' else '交易大厅'} · {sp_name}"
                assert page.title() == exp_title, f'document.title 应为「{exp_title}」，实际「{page.title()}」'
                shot(page, f'{slug}_{col}')
            colors[slug] = page.evaluate("getComputedStyle(document.querySelector('.space-portal')).getPropertyValue('--sp-primary').trim()")
            print(f'   {slug}: home / trade 渲染正常，主色 {colors[slug]}')
        assert len(set(colors.values())) == len(SLUGS), f'7 个空间主色应互不相同：{colors}'

        print('== 1b. fin / log 其余栏目 + 停用空间')
        for slug in ('fin', 'log'):
            for col in PAGES[2:]:
                PHASE[0] = f'{slug}-{col}'
                goto(page, a.base, f'/space/{slug}/{col}')
                assert page.locator('.sp-error').count() == 0, f'{slug}/{col} 渲染为错误页'
                shot(page, f'{slug}_{col}')
        # 匿名 join 页应是登录引导而非表单
        PHASE[0] = 'join-anon'
        goto(page, a.base, '/space/fin/join')
        assert page.locator('.gate').count() == 1 and page.locator('.wizard').count() == 0, '匿名 join 应显示登录引导'
        PHASE[0] = 'about-mask'
        goto(page, a.base, '/space/fin/about')
        contact = page.locator('[data-testid=about-contact]').inner_text()
        assert '*' in contact and '****' in contact and not any(ch.isdigit() for ch in contact.split('·')[0]), f'about 联系人应按 MaskUtils 脱敏：{contact}'
        assert page.title().startswith('空间介绍 · ')
        # 第 5 轮：政策与公告区块（W4 knowledge/public POLICY）≥1 条 → 点击打开抽屉显示正文
        PHASE[0] = 'about-policy'
        blk = page.locator('[data-testid=about-policy]')
        assert blk.count() == 1 and blk.locator('.policy__item').count() >= 1, 'about 应出现「政策与公告」区块且 ≥1 条'
        first_title = blk.locator('.policy__title').first.inner_text().strip()
        blk.locator('.policy__item').first.click()
        page.wait_for_selector('.el-drawer:visible [data-testid=policy-detail] .policy-detail__content', timeout=10000)
        page.wait_for_timeout(800)
        body = page.locator('.el-drawer:visible [data-testid=policy-detail] .policy-detail__content')
        assert len(body.inner_text().strip()) > 20, '抽屉应显示政策正文'
        assert page.evaluate("document.querySelectorAll('.policy-detail__content script, .policy-detail__content iframe').length") == 0, '正文不应含 script/iframe'
        assert first_title in page.locator('.el-drawer:visible .el-drawer__header').inner_text(), '抽屉标题应为所点政策标题'
        shot(page, 'fin_about_policy_drawer')
        page.keyboard.press('Escape')
        page.wait_for_timeout(500)
        print(f'   政策与公告 {blk.locator(".policy__item").count()} 条，抽屉打开：{first_title[:20]}')
        # 第 5 轮：列表页进入埋点 COLUMN（trade=2 / demand=3 / merchant=4）
        PHASE[0] = 'column-visit'
        col0 = int(sql("select count(1) from ts_visit_log where obj_type='COLUMN' and space_id=1001 and user_id is null"))
        col_reqs = []
        page.on('request', lambda rq: col_reqs.append(rq.post_data or '') if rq.method == 'POST' and '/trustspace/portal/fin/visit' in rq.url and 'COLUMN' in (rq.post_data or '') else None)
        for col in ('trade', 'demand', 'merchant'):
            goto(page, a.base, f'/space/fin/{col}')
        page.wait_for_timeout(800)
        assert len(col_reqs) == 3, f'三个列表页应各上报一次 COLUMN 埋点，实际 {len(col_reqs)}'
        ids = sorted(json.loads(x)['objId'] for x in col_reqs)
        assert ids == [2, 3, 4], f'COLUMN objId 应为 [2,3,4]：{ids}'
        col1 = int(sql("select count(1) from ts_visit_log where obj_type='COLUMN' and space_id=1001 and user_id is null"))
        assert col1 == col0 + 3, f'ts_visit_log COLUMN 应 +3：{col0} → {col1}'
        print(f'   列表页 COLUMN 埋点 objId={ids}，ts_visit_log +3')
        PHASE[0] = 'disabled'
        goto(page, a.base, '/space/chem/home')
        assert page.locator('.sp-error').count() == 1, '停用空间应显示友好 404'
        shot(page, 'chem_disabled_404')
        page.locator('.sp-error button', has_text='返回总门户').click()
        page.wait_for_url(lambda u: '/portal/home' in u, timeout=15000)
        assert page.locator('.el-message-box').count() == 0
        print(f'   fin / log merchant / demand / about 正常（联系人 {contact}）；匿名 join 为登录引导；停用空间 chem → 友好 404 → 返回总门户')

        print('== 2. fin 交易大厅筛选 → 产品详情')
        PHASE[0] = 'trade-filter'
        goto(page, a.base, '/space/fin/trade')
        total_all = int(page.locator('.list__total b').inner_text())
        page.locator('.filter__opt', has_text='数据产品').first.click()
        page.wait_for_timeout(1200)
        page.locator('.filter__opt', has_text='固定价').first.click()
        page.wait_for_timeout(1200)
        total_f = int(page.locator('.list__total b').inner_text())
        assert 0 < total_f < total_all, f'筛选后应减少：{total_all} → {total_f}'
        assert 'objType=PRODUCT' in page.url and 'priceType=FIXED' in page.url, '筛选条件应同步到 URL'
        assert page.locator('.tcard__price.is-neg').count() == 0, '固定价筛选不应出现面议'
        shot(page, 'fin_trade_filtered')
        # 关键词无结果 → 空态 + 分页隐藏
        page.locator('.list__search input').first.fill(f'不存在的关键词{stamp}')
        page.keyboard.press('Enter')
        page.wait_for_timeout(1200)
        assert int(page.locator('.list__total b').inner_text()) == 0, '无结果关键词 total 应为 0'
        assert page.locator('.el-pagination').count() == 0, 'total=0 时分页应隐藏'
        shot(page, 'fin_trade_empty')
        print(f'   筛选 {total_all} → {total_f}，URL 已同步；无结果时分页隐藏')
        PHASE[0] = 'product'
        goto(page, a.base, '/space/fin/trade')
        visit_reqs = []
        page.on('request', lambda rq: visit_reqs.append(rq.url) if rq.method == 'POST' and '/trustspace/portal/fin/visit' in rq.url else None)
        page.locator('.tcard').first.click()
        page.wait_for_selector('.sp-detail__title', timeout=15000)
        page.wait_for_timeout(1500)
        assert '/trade/product/' in page.url
        product_id = page.url.rstrip('/').split('/')[-1].split('?')[0]
        product_name = page.locator('.sp-detail__title').inner_text().strip()
        assert page.title() == f'{product_name} · 金融可信数据空间', f'详情页标题应为对象名：{page.title()}'
        assert len(visit_reqs) == 1, f'进入产品详情应调用 visit 埋点一次，实际 {len(visit_reqs)}'
        v_anon = sql(f"select count(1) from ts_visit_log where obj_type='PRODUCT' and obj_id={product_id} and user_id is null and visit_time > now() - interval '20 seconds'")
        assert int(v_anon) >= 1, 'ts_visit_log 应新增匿名行（user_id 空）'
        page.locator('.el-tabs__item', has_text='客户评价').click()
        page.wait_for_timeout(500)
        shot(page, 'fin_product_detail')
        # 匿名「立即订购」→ 登录引导（不弹 ConsultDialog）
        page.locator('.sp-detail__order', has_text='立即订购').click()
        page.wait_for_selector('.el-message-box', timeout=5000)
        assert '登录' in page.locator('.el-message-box').inner_text(), '匿名订购应提示登录'
        page.locator('.el-message-box button', has_text='取消').click()
        page.wait_for_timeout(400)
        assert page.locator('.sp-consult-dialog').count() == 0, '匿名订购不应打开订购弹窗'
        print(f'   产品详情：{product_name}（埋点 1 次，匿名行已落库）；匿名订购 → 登录引导')

        print('== 3. 需求详情匿名响应（留资）')
        PHASE[0] = 'demand-consult'
        goto(page, a.base, '/space/fin/demand')
        page.locator('.dcard').first.click()
        page.wait_for_selector('.sp-dd__title', timeout=15000)
        page.wait_for_timeout(800)
        before = page.locator('.kv__v', has_text='/').last.inner_text()
        page.locator('button', has_text='响应需求').click()
        page.wait_for_selector('.el-dialog', timeout=10000)
        dlg = page.locator('.el-dialog').last
        dlg.locator('.el-form-item', has_text='您的姓名').locator('input').fill('E2E 访客')
        dlg.locator('.el-form-item', has_text='手机号').locator('input').fill('13900001234')
        dlg.locator('textarea').fill('E2E 自动化：我方具备匹配的数据产品与隐私计算能力，希望响应该需求。')
        shot(page, 'fin_demand_consult_dialog')
        dlg.locator('button', has_text='提交咨询').click()
        page.wait_for_timeout(1500)
        assert page.locator('.el-dialog:visible').count() == 0, '咨询提交后弹窗应关闭'
        after = page.locator('.kv__v', has_text='/').last.inner_text()
        assert after != before, f'响应数应 +1：{before} → {after}'
        shot(page, 'fin_demand_responded')
        print(f'   匿名响应成功，浏览/响应 {before} → {after}')

        print('== 4. Header 栏目开关（P04 columnsJson → 匿名头部）')
        PHASE[0] = 'header-toggle'
        admin = Client(a.api, a.redis_pwd)
        admin.login('ts_admin', 'admin123')
        cfg = admin.get(f'/trustspace/space/portal/{FIN_SPACE_ID}')['data']
        orig_cols = cfg['columnsJson']
        body = portal_config_body(cfg)
        nav_before = page.locator('.sp-header__nav-item')
        goto(page, a.base, '/space/fin/home')
        n0 = page.locator('.sp-header__nav-item').count()
        assert page.locator('.sp-header__nav-item', has_text='需求大厅').count() == 1
        try:
            body['columnsJson'] = json.dumps([c for c in json.loads(orig_cols) if c['code'] != 'demand'], ensure_ascii=False)
            r = admin.put(f'/trustspace/space/portal/{FIN_SPACE_ID}', body)
            assert r.get('code') == 200, f'P04 PUT 失败：{r}'
            goto(page, a.base, '/space/fin/home')
            n1 = page.locator('.sp-header__nav-item').count()
            assert n1 == n0 - 1 and page.locator('.sp-header__nav-item', has_text='需求大厅').count() == 0, f'关闭栏目后头部应少一项：{n0} → {n1}'
            shot(page, 'fin_header_without_demand')
            # 第 5 轮：直接访问已关闭栏目 URL → 跳回 home 并提示「该栏目未开放」
            PHASE[0] = 'closed-column'
            page.goto(a.base + '/space/fin/demand')
            page.wait_for_url(lambda u: u.rstrip('/').endswith('/space/fin/home'), timeout=15000)
            page.wait_for_timeout(600)
            assert page.locator('.el-message', has_text='该栏目未开放').count() >= 1, '应提示「该栏目未开放」'
            assert page.locator('.el-message-box').count() == 0
            shot(page, 'fin_closed_column_redirect')
            print('   访问已关闭的 /space/fin/demand → 重定向 home 并提示「该栏目未开放」')
            PHASE[0] = 'header-toggle'
        finally:
            body['columnsJson'] = orig_cols
            r = admin.put(f'/trustspace/space/portal/{FIN_SPACE_ID}', body)
            assert r.get('code') == 200, f'还原 columnsJson 失败：{r}'
        goto(page, a.base, '/space/fin/home')
        assert page.locator('.sp-header__nav-item').count() == n0, '还原后头部栏目数应恢复'
        goto(page, a.base, '/space/fin/demand')
        assert page.url.rstrip('/').endswith('/space/fin/demand'), '还原后 demand 应可直接访问'
        print(f'   关闭「需求大厅」后头部 {n0} → {n1}，已还原，demand 可再次访问')

        print('== 5. 移动端视口 375×812（无横向滚动）')
        mctx = browser.new_context(viewport={'width': 375, 'height': 812}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='zh-CN')
        mpage = mctx.new_page()
        attach_listeners(mpage)
        for col in ('home', 'trade', 'merchant', 'demand', 'join'):
            PHASE[0] = f'mobile-{col}'
            goto(mpage, a.base, f'/space/fin/{col}')
            assert no_hscroll(mpage), f'移动端 fin/{col} 出现横向滚动'
            assert mpage.locator('.sp-header__nav-item').count() >= 5, '移动端头部栏目应保留（横向滚动）'
            shot(mpage, f'mobile_fin_{col}')
        mctx.close()
        print('   home / trade / merchant / demand / join 均无横向滚动')

        print('== 6. ts_seller 登录 → 入驻申请')
        PHASE[0] = 'login-seller'
        login_ui(page, a.base, a.api, a.redis_pwd, 'ts_seller', 'admin123')
        PHASE[0] = 'join'
        goto(page, a.base, '/space/fin/join')
        assert page.locator('.wizard').count() == 1, '登录后应显示 4 步表单'
        cc = '91140100' + ''.join(random.choices(string.digits + 'ABCDEFGHJKLMNPQRTUWXY', k=10))
        f = page.locator('.wizard__form')
        f.locator('.el-form-item', has_text='主体名称').locator('input').fill(f'E2E 入驻企业 {stamp}')
        f.locator('.el-form-item', has_text='统一社会信用代码').locator('input').fill(cc)
        f.locator('.el-form-item', has_text='主体类型').locator('.el-select').click()
        page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text='数据服务商').first.click()
        f.locator('.el-form-item', has_text='法定代表人').locator('input').fill('张三')
        f.locator('.el-form-item', has_text='联系人').locator('input').fill('李四')
        f.locator('.el-form-item', has_text='联系电话').locator('input').fill('13800000002')
        f.locator('.el-form-item', has_text='联系邮箱').locator('input').fill('e2e@example.com')
        shot(page, 'join_step1')
        page.locator('.wizard__ops button', has_text='下一步').click()
        page.wait_for_timeout(600)
        assert page.locator('.el-step__title.is-process').inner_text().strip() == '资质上传', '应进入第 2 步'
        assert page.locator('.upload-tip').count() == 1, '第 2 步应显示上传失败排查提示'
        shot(page, 'join_step2_upload')
        # 营业执照必传校验：不上传直接下一步应被拦截
        page.locator('.wizard__ops button', has_text='下一步').click()
        page.wait_for_timeout(500)
        assert page.locator('.el-form-item__error', has_text='请上传营业执照').count() == 1, '缺营业执照应提示'
        print('   第 1 步校验通过，第 2 步营业执照必传校验生效，上传提示可见')
        # 沙盒无 MinIO，不做真实上传：营业执照以种子 OSS 5003 经接口提交，页面核对「我的申请」记录与进度
        api = Client(a.api, a.redis_pwd)
        api.login('ts_seller', 'admin123')
        r = api.post('/trustspace/portal/join/submit', {
            'slug': 'fin', 'subjectName': f'E2E 入驻企业 {stamp}', 'creditCode': cc, 'subjectType': 'DATA_SERVICE', 'legalPerson': '张三',
            'contactName': '李四', 'contactPhone': '13800000002', 'contactEmail': 'e2e@example.com', 'licenseOssIds': [5003],
            'applyRole': 'SELLER', 'industryCodes': ['FIN'], 'capabilityDesc': 'E2E 自动化'})
        assert r.get('code') == 200, f'入驻提交失败：{r}'
        PHASE[0] = 'join-mine'
        goto(page, a.base, '/space/fin/join')
        page.locator('[data-testid=join-tab-mine]').click()
        page.wait_for_timeout(1000)
        assert page.locator('[data-testid=join-mine]').is_visible(), '点击「我的申请」页签应显示记录区'
        prog = page.locator('[data-testid=join-progress]')
        assert prog.count() == 1 and f'E2E 入驻企业 {stamp}' in prog.inner_text() and '审核中' in prog.inner_text(), '进度卡应展示最新申请且为审核中'
        assert prog.locator('.el-step__title.is-process', has_text='运营审核').count() == 1, '进度应停在「运营审核」'
        row = page.locator('.mine .el-table__row', has_text=f'E2E 入驻企业 {stamp}')
        assert row.count() == 1 and '审核中' in row.inner_text(), '「我的入驻申请」应出现新记录且为审核中'
        shot(page, 'join_mine_progress')
        # ?tab=mine 直达
        goto(page, a.base, '/space/fin/join?tab=mine')
        assert page.locator('[data-testid=join-progress]').is_visible(), '?tab=mine 应直达「我的申请」'
        print('   入驻申请已提交，「我的申请」显示记录与进度：', row.locator('td').first.inner_text())

        print('== 6b. ts_seller「立即订购」→ ORDER 意向 + 登录态埋点')
        PHASE[0] = 'order'
        order_before = int(sql("select count(1) from ts_portal_consult where space_id=1001 and consult_type='ORDER'"))
        goto(page, a.base, f'/space/fin/trade/product/{product_id}', selector='.sp-detail__title')
        page.wait_for_timeout(800)
        v_login = sql(f"select count(1) from ts_visit_log where obj_type='PRODUCT' and obj_id={product_id} and user_id=1006 and visit_time > now() - interval '20 seconds'")
        assert int(v_login) >= 1, '登录后进入详情，ts_visit_log 应新增带 user_id=1006 的行'
        page.locator('.sp-detail__order', has_text='立即订购').click()
        page.wait_for_selector('.sp-consult-dialog', timeout=5000)
        dlg = page.locator('.sp-consult-dialog').last
        assert dlg.get_attribute('data-consult-type') == 'ORDER' and '订购申请' in dlg.inner_text(), '应打开 ORDER 订购弹窗'
        assert dlg.locator('.el-form-item', has_text='您的姓名').count() == 0, '登录态不需留资'
        preset = dlg.locator('textarea').input_value()
        assert product_name in preset, '弹窗应预填产品名'
        dlg.locator('textarea').fill(preset + ' E2E 自动化：采购 1 年 API 调用，期望下月交付。')
        shot(page, 'fin_product_order_dialog')
        dlg.locator('button', has_text='提交申请').click()
        page.wait_for_timeout(1500)
        assert page.locator('.sp-consult-dialog:visible').count() == 0, '订购提交后弹窗应关闭'
        order_after = int(sql("select count(1) from ts_portal_consult where space_id=1001 and consult_type='ORDER'"))
        assert order_after == order_before + 1, f'ORDER 咨询计数应 +1：{order_before} → {order_after}'
        last = sql(f"select obj_type||'|'||obj_id||'|'||consult_user_id||'|'||status from ts_portal_consult where consult_type='ORDER' order by create_time desc limit 1")
        assert last == f'PRODUCT|{product_id}|1006|PENDING', f'ORDER 落库字段：{last}'
        print(f'   订购意向已写 ts_portal_consult(ORDER) {order_before} → {order_after}；登录埋点 user_id=1006')

        print('== 7. ts_admin 预览模式 ?preview=1')
        PHASE[0] = 'login-admin'
        page.goto(a.base + '/login')  # 切换账号：清 token 后重新登录
        page.evaluate("localStorage.clear(); document.cookie.split(';').forEach(c => document.cookie = c.replace(/^ +/, '').replace(/=.*/, '=;expires=' + new Date(0).toUTCString() + ';path=/'))")
        login_ui(page, a.base, a.api, a.redis_pwd, 'ts_admin', 'admin123')
        PHASE[0] = 'preview'
        preview_reqs = []
        page.on('request', lambda rq: preview_reqs.append(rq.url) if '/trustspace/portal/fin/config' in rq.url and 'preview=true' in rq.url else None)
        goto(page, a.base, '/space/fin/home?preview=1')
        assert page.locator('[data-testid=portal-preview-bar]').is_visible(), '预览模式应显示预览条'
        assert preview_reqs, 'preview=1 应以 preview=true 请求门户配置'
        assert page.locator('.sp-error').count() == 0
        shot(page, 'fin_home_preview')
        # 预览条「退出预览」→ 普通模式
        page.locator('.sp-preview-bar__exit').click()
        page.wait_for_selector('.space-portal__main', timeout=20000)
        page.wait_for_timeout(1200)
        assert 'preview' not in page.url and page.locator('[data-testid=portal-preview-bar]').count() == 0, '退出预览后应回到普通模式'
        # 匿名带 preview=1 不应出现预览条
        actx = browser.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
        apage = actx.new_page()
        attach_listeners(apage)
        PHASE[0] = 'preview-anon'
        goto(apage, a.base, '/space/fin/home?preview=1')
        assert apage.locator('[data-testid=portal-preview-bar]').count() == 0, '匿名 preview=1 不应显示预览条'
        actx.close()
        print(f'   预览条可见，config 请求 {len(preview_reqs)} 次带 preview=true；退出预览正常；匿名忽略 preview')

        print('== 8. 跨包：ts_admin 审核通过 E2E 入驻申请 → 匿名数商大厅出现新伙伴')
        PHASE[0] = 'integration'
        apply_id = r.get('data')
        q = admin.get('/trustspace/partner/apply/list', pageNum=1, pageSize=50, auditStatusList='PENDING', spaceId=FIN_SPACE_ID)
        assert any(x['applyId'] == apply_id for x in q.get('rows') or []), 'W3 审核队列应可见 E2E 入驻申请'
        ap = admin.post('/trustspace/partner/apply/approve', {'applyId': apply_id, 'opinion': 'E2E 通过', 'partnerLevel': 'CORE'})
        assert ap.get('code') == 200 and ap.get('data'), f'审核通过失败：{ap}'
        partner_id = ap.get('data')
        try:
            actx = browser.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
            apage = actx.new_page()
            attach_listeners(apage)
            goto(apage, a.base, '/space/fin/merchant')
            apage.locator('.bar__search input').first.fill(f'E2E 入驻企业 {stamp}')
            apage.keyboard.press('Enter')
            apage.wait_for_timeout(1200)
            card = apage.locator('.pcard', has_text=f'E2E 入驻企业 {stamp}')
            assert card.count() == 1, '匿名数商大厅应出现审核通过的新伙伴'
            card.first.click()
            apage.wait_for_selector('.el-drawer:visible', timeout=10000)
            apage.wait_for_timeout(1000)
            drawer_txt = apage.locator('.el-drawer:visible').inner_text()
            assert '138****0002' in drawer_txt, '新伙伴主页联系电话应脱敏'
            shot(apage, 'fin_merchant_new_partner')
            # 申请人侧（ts_seller，经接口）「我的申请」应变为 APPROVED（页面当前为 ts_admin 会话，不切换账号）
            mine2 = api.get('/trustspace/portal/join/mine', slug='fin')
            me2 = next((x for x in (mine2.get('data') or []) if x['applyId'] == apply_id), None)
            assert me2 is not None and me2['auditStatus'] == 'APPROVED', f'申请人侧状态应为 APPROVED：{me2}'
            actx.close()
            print(f'   伙伴 {partner_id} 已出现在匿名数商大厅（联系方式脱敏），申请人侧状态已通过')
        finally:
            # 清理本次 E2E 产生的伙伴 / 申请 / 咨询（不动种子）
            sql(f"delete from ts_partner_qualification where partner_id={partner_id} or apply_id={apply_id}")
            sql(f"delete from ts_partner_coop_log where partner_id={partner_id}")
            sql(f"delete from ts_approve_log where biz_type='PARTNER_APPLY' and biz_id={apply_id}")
            sql(f"delete from ts_todo where biz_type='PARTNER_APPLY' and biz_id={apply_id}")
            sql(f"delete from ts_message where biz_type='PARTNER_APPLY' and biz_id={apply_id}")
            sql(f"delete from ts_attachment where biz_type='PARTNER_APPLY' and biz_id={apply_id}")
            sql(f"delete from ts_partner where partner_id={partner_id}")
            sql(f"delete from ts_partner_apply where apply_id={apply_id}")
            sql("delete from ts_portal_consult where content like '%E2E 自动化%'")
        browser.close()

    noise = ('favicon', 'sse', '/resource/sse', 'unreadCount')
    real = [e for e in ERRORS if not any(n in e for n in noise)]
    print(f'\n== 步骤 {STEP} 张截图 → {SHOTS}')
    print('== 控制台/请求异常：', len(real))
    for e in real[:30]:
        print('  ', e[:300])
    sys.exit(1 if real else 0)


if __name__ == '__main__':
    main()
