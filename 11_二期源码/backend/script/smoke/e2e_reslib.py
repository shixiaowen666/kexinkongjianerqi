#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — 运营资源库 P08–P13 浏览器级联调（Playwright / Chromium headless）
用途：
  ts_admin 登录 →
    P08 /space-admin/reslib/resource（分类树 + 卡片 ≥1，仅本空间在架）→ 点卡片进 P09 抽屉（字段/样例/关联产品 tab；F-7 后无申请/预置）
    P10 /space-admin/reslib/product（卡片 ≥1）→ P11 抽屉（场景/案例 tab）→ 切换热度标签 HOT → 还原
    P12 /space-admin/reslib/solution（表格）→ 新建草稿 → P13 详情抽屉 → 发布 → 下架 → 关闭
  每步截图到 shots/，收集 console error / 页面异常 / 失败请求（4xx/5xx），任一出现即判失败。
用法：python3 e2e_reslib.py [--base http://localhost:5177] [--redis-pwd CHANGE_ME_PASSWORD]
版本：v2.0.0-m1   创建：AI研发   日期：2026-12-11
"""
import argparse, os, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import e2e_golden_sample as g  # 复用 login / shot / ERRORS 收集


def wait_cards(page, n=1, timeout=15000):
    page.wait_for_function(f"document.querySelectorAll('.obj-card').length >= {n}", timeout=timeout)
    page.wait_for_timeout(600)


def drawer(page):
    return page.locator('.el-drawer:visible').last


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://localhost:5177')
    ap.add_argument('--redis-pwd', default='CHANGE_ME_PASSWORD')
    a = ap.parse_args()
    os.makedirs(g.SHOTS, exist_ok=True)
    steps = 0
    stamp = time.strftime('%m%d%H%M%S')
    with sync_playwright() as p:
        br = p.chromium.launch()
        ctx = br.new_context(viewport={'width': 1440, 'height': 900}, locale='zh-CN')
        page = ctx.new_page()
        page.on('console', lambda m: g.ERRORS.append(f'[console.{m.type}] {g.PHASE[0]}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: g.ERRORS.append(f'[pageerror] {g.PHASE[0]}: {e}'))
        page.on('response', lambda r: g.ERRORS.append(f'[http {r.status}] {g.PHASE[0]}: {r.url}') if r.status >= 400 and '/dev-api/' in r.url else None)

        g.PHASE[0] = 'login'; g.login(page, a.base, a.redis_pwd, 'ts_admin', 'admin123')

        # ---------------- P08 资源目录
        g.PHASE[0] = 'P08-resource-list'
        # v3.0（阶段 C 墨刀 017/018）：左树 + 卡片 → ts-filter + ts-table；详情抽屉 → 同页二级页 .resource-detail
        page.goto(a.base + '/space-admin/reslib/resource')
        page.wait_for_selector('.el-table__row', timeout=15000); page.wait_for_timeout(800)
        assert '数据资源目录' in page.locator('.page-head__title').inner_text()
        assert page.locator('.el-cascader').count() >= 1, '资源分类级联未渲染'
        g.shot(page, 'reslib_p08_list'); steps += 1
        # 关键字搜索
        page.get_by_placeholder('资源名称 / 业务含义').fill('数据'); page.keyboard.press('Enter'); page.wait_for_timeout(1200)
        g.shot(page, 'reslib_p08_search'); steps += 1

        # ---------------- P09 详情二级页（F-7：只读，无便捷申请 / 预置）
        g.PHASE[0] = 'P09-resource-detail'
        page.locator('.el-table__row').first.locator('.ts-ops .el-button').click()
        d = page.locator('.resource-detail'); d.wait_for(state='visible'); page.wait_for_timeout(1200)
        assert d.locator('.ts-desc').count() >= 1, '资源详情描述未渲染'
        for tab in ['样例数据']:
            d.get_by_role('tab', name=tab).click(); page.wait_for_timeout(400)
        assert d.get_by_role('tab', name='申请记录').count() == 0, 'F-7 后不应再有申请记录 tab'
        assert d.get_by_role('button', name='提交申请').count() == 0, 'F-7 后不应再有提交申请按钮'
        assert d.get_by_role('button', name='预置到本空间').count() == 0, 'F-7 后不应再有预置按钮'
        g.shot(page, 'reslib_p09_detail'); steps += 1
        d.get_by_role('button', name='返回目录').first.click(); page.wait_for_timeout(600)
        assert page.locator('.el-table__row').count() >= 1, '返回目录后列表未恢复'

        # ---------------- P10 产品目录
        g.PHASE[0] = 'P10-product-list'
        # v3.0（阶段 C 墨刀 019/020）：卡片 → ts-table；详情抽屉 → 同页二级页 .product-detail（顶部页签，热度标签维护在页头）
        page.goto(a.base + '/space-admin/reslib/product')
        page.wait_for_selector('.el-table__row', timeout=15000); page.wait_for_timeout(800)
        assert '数据产品目录' in page.locator('.page-head__title').inner_text()
        g.shot(page, 'reslib_p10_list'); steps += 1

        # ---------------- P11 详情 + 热度标签
        g.PHASE[0] = 'P11-product-detail'
        page.locator('.el-table__row').first.locator('.ts-ops .el-button').click()
        d = page.locator('.product-detail'); d.wait_for(state='visible'); page.wait_for_timeout(1200)
        assert d.locator('.ts-desc').count() >= 1, '产品详情描述未渲染'
        for tab in ['典型场景', '客户评价与案例', 'API 文档', '关联推荐', '产品概览']:
            d.get_by_role('tab', name=tab).click(); page.wait_for_timeout(300)
        g.shot(page, 'reslib_p11_detail'); steps += 1
        heat_sel = d.locator('.product-detail__heat .el-select')
        if heat_sel.count():
            before = heat_sel.inner_text().strip()
            if before in ('', '请选择'):  # 无标签时下拉显示占位符，还原应选「无」
                before = '无'
            heat_sel.click(); page.wait_for_timeout(300)
            target = '新品' if before == '高频使用' else '高频使用'
            page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text=target).first.click(); page.wait_for_timeout(1200)
            msgs = [page.locator('.el-message').nth(i).inner_text() for i in range(page.locator('.el-message').count())]
            assert page.locator('.el-message--success').count() >= 1, f'热度标签更新未提示成功 before={before!r} target={target!r} msgs={msgs}'
            g.shot(page, 'reslib_p11_heat'); steps += 1
            # 还原
            heat_sel.click(); page.wait_for_timeout(300)
            page.locator('.el-select-dropdown:visible .el-select-dropdown__item', has_text=before or '无').first.click(); page.wait_for_timeout(800)
        d.get_by_role('button', name='返回目录').first.click(); page.wait_for_timeout(600)
        assert page.locator('.el-table__row').count() >= 1, '返回目录后产品列表未恢复'

        # ---------------- P12 场景方案列表 → 新建
        g.PHASE[0] = 'P12-solution-list'
        # v3.0（阶段 C 墨刀 021/022/023）：表格 → 卡片网格 .sol-card；新建弹窗 ts-dialog--lg；详情抽屉 → 同页二级页 .solution-detail
        page.goto(a.base + '/space-admin/reslib/solution')
        page.wait_for_selector('.sol-grid', timeout=15000); page.wait_for_timeout(1000)
        g.shot(page, 'reslib_p12_list'); steps += 1
        page.get_by_role('button', name='新建场景方案').click()
        dlg = page.locator('.solution-form-dialog').last; dlg.wait_for(state='visible'); page.wait_for_timeout(600)
        name = f'E2E 联调方案 {stamp}'
        dlg.locator('.el-form-item', has_text='方案标题').locator('input').fill(name)
        dlg.locator('.el-form-item', has_text='所属行业').locator('.el-select').click(); page.wait_for_timeout(300)
        page.locator('.el-select-dropdown:visible .el-select-dropdown__item').first.click(); page.wait_for_timeout(200)
        dlg.get_by_placeholder('20–1000 字').fill('面向中小企业的信贷风控联合建模场景：聚合税务、工商、司法数据，输出企业信用评分，用于银行授信审批。')
        dlg.locator('.ql-editor').fill('步骤一：数据归集；步骤二：隐私计算联合建模；步骤三：评分输出与接口交付。')
        g.shot(page, 'reslib_p12_form'); steps += 1
        dlg.get_by_role('button', name='创建草稿').click(); page.wait_for_timeout(1500)
        assert page.locator('.el-message--success').count() >= 1, '创建草稿未提示成功'
        page.get_by_placeholder('方案名称 / 编号').fill(name) if page.get_by_placeholder('方案名称 / 编号').count() else None
        page.get_by_role('button', name='查询').click(); page.wait_for_timeout(1200)
        row = page.locator('.sol-card', has_text=name).first
        assert row.count() == 1, '新建方案未出现在列表'
        g.shot(page, 'reslib_p12_created'); steps += 1

        # ---------------- P13 详情二级页 → 发布 → 下线
        g.PHASE[0] = 'P13-solution-detail'
        row.locator('b.link').click()
        d = page.locator('.solution-detail'); d.wait_for(state='visible'); page.wait_for_timeout(1200)
        assert name in d.inner_text()
        for sec in ['场景概述', '解决思路', '技术架构', '所用数据产品 / 资源', '落地案例简介', '方案附件']:
            assert d.locator('.ts-card__title', has_text=sec).count() >= 1, f'P13 缺少分区 {sec}'
        g.shot(page, 'reslib_p13_detail'); steps += 1
        d.get_by_role('button', name='发布到门户').click(); page.wait_for_timeout(500)
        page.locator('.el-message-box__btns .el-button--primary').click(); page.wait_for_timeout(1500)
        assert '已发布' in d.inner_text(), '发布后状态应为已发布'
        g.shot(page, 'reslib_p13_published'); steps += 1
        d.get_by_role('button', name='下线').click(); page.wait_for_timeout(500)
        page.locator('.el-message-box__btns .el-button--primary').click(); page.wait_for_timeout(1500)
        assert '已下架' in d.inner_text(), '下架后状态应为已下架'
        g.shot(page, 'reslib_p13_offline'); steps += 1
        d.get_by_role('button', name='返回目录').first.click(); page.wait_for_timeout(800)
        assert page.locator('.sol-grid').count() >= 1, '返回目录后方案列表未恢复'

        br.close()

    print(f'\n步骤 {steps}，错误 {len(g.ERRORS)}')
    for e in g.ERRORS:
        print('  ', e)
    sys.exit(1 if g.ERRORS else 0)


if __name__ == '__main__':
    main()
