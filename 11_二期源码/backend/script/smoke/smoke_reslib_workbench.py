#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — 接口冒烟：运营资源库（P08–P13）+ 两端工作台 + 通用待办
版本：v2.1.0  创建：AI研发  日期：2026-12-11
修改记录：2026-12-13 v2.1.0 架构师 F-7：目录 = 本空间在架 ON；移除便捷申请 / 申请列表 / 预置上架 / preset 字段相关断言

覆盖：
  资源目录(仅本空间在架 ON)分页/分类树/详情(字段/关联产品)/排序白名单/未上架资源详情被拒/未选空间被拒/旧端点 apply & preset 已下线
  产品目录(仅本空间在架 ON)分页/热度筛选/详情/批量卡片/热度标签(仅在架可维护)/旧端点 preset 已下线
  方案列表(非管理员不见他人草稿)/已发布/详情/新建(校验)/编辑/发布/下架/删除/引用
  空间端工作台(指标/趋势/待办/周期校验/跨空间越权)、生态端工作台(ALL/SELF 范围)、待办 list/count

用法：python3 smoke_reslib_workbench.py [--base http://localhost:8080] [--redis-pwd CHANGE_ME_PASSWORD]
依赖：同 smoke_space_flow.py（复用其 Client）
"""
import argparse
import datetime as dt
import os
import random
import string
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from smoke_space_flow import Client  # noqa: E402

PASS = FAIL = 0


def sql(q):
    """psql -tAc 单值查询（对账用）"""
    env = dict(os.environ, PGPASSWORD=os.environ.get('TS_DB_PASSWORD', 'CHANGE_ME_PASSWORD'))
    r = subprocess.run(['psql', '-h', os.environ.get('TS_DB_HOST', 'localhost'), '-U', os.environ.get('TS_DB_USER', 'trustspace'),
                        '-d', os.environ.get('TS_DB_NAME', 'trustspace'), '-tAc', q], capture_output=True, text=True, env=env)
    return r.stdout.strip()


def check(name, cond, detail=''):
    global PASS, FAIL
    if cond:
        PASS += 1
        print(f'  [ ok ] {name}')
    else:
        FAIL += 1
        print(f'  [FAIL] {name}  {str(detail)[:300]}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=os.environ.get('TS_BASE', 'http://localhost:8080'))
    ap.add_argument('--redis-pwd', default=os.environ.get('TS_REDIS_PASSWORD', 'CHANGE_ME_PASSWORD'))
    a = ap.parse_args()
    suffix = ''.join(random.choices(string.ascii_uppercase, k=4))

    admin = Client(a.base, a.redis_pwd); admin.login('ts_admin', 'admin123')
    mgr = Client(a.base, a.redis_pwd); mgr.login('ts_manager1', 'admin123')
    op = Client(a.base, a.redis_pwd); op.login('ts_operator', 'admin123')
    # 纯客户经理（ts_manager1 在黄金样板审批后已被授予 ts_admin，不能用于权限负向断言）
    pure = Client(a.base, a.redis_pwd); pure.login('ts_manager3', 'admin123'); pure.s.headers.update({'X-Space-Id': '1003'})
    # 当前空间：金融 FIN = 1001
    SP = {'X-Space-Id': '1001'}
    for c in (admin, mgr, op):
        c.s.headers.update(SP)
    r2 = Client(a.base, a.redis_pwd); r2.login('ts_manager3', 'admin123'); r2.s.headers.update(SP)  # 二部客户经理，同空间（方案草稿可见性断言用）

    print('== 1. 数据资源目录')
    r = mgr.get('/trustspace/reslib/resource/list', pageNum=1, pageSize=12)
    check('资源目录分页返回 rows/total', r.get('code') == 200 and r['total'] > 0 and len(r['rows']) <= 12, r)
    row0 = r['rows'][0]
    check('卡片含二期字段 visitCount/spaceShelfStatus', 'visitCount' in row0 and 'spaceShelfStatus' in row0, row0)
    r = mgr.get('/trustspace/reslib/resource/list', pageNum=1, pageSize=5, types='API,FILE')
    check('按资源类型多选过滤', r['code'] == 200 and all(x['resourceType'] in ('API', 'FILE') for x in r['rows']), r)
    r = mgr.get('/trustspace/reslib/resource/list', pageNum=1, pageSize=5, orderBy='visitCount', asc='false')
    vc = [x['visitCount'] for x in r['rows']]
    check('按访问量倒序', vc == sorted(vc, reverse=True), vc)
    r = mgr.get('/trustspace/reslib/resource/list', pageNum=1, pageSize=5, orderBy='drop_table', asc='false')
    check('非白名单排序被忽略不报错', r['code'] == 200, r)
    r = mgr.get('/trustspace/reslib/resource/list', pageNum=1, pageSize=200)
    check('分页上限 100', r['code'] == 200 and len(r['rows']) <= 100, len(r['rows']))
    check('目录全部为本空间在架 ON（F-7）', all(x['spaceShelfStatus'] == 'ON' for x in mgr.get('/trustspace/reslib/resource/list', pageNum=1, pageSize=100)['rows']))
    on_cnt = int(sql("select count(*) from ts_shelf_item where space_id=1001 and obj_type='RESOURCE' and shelf_status='ON'"))
    check('目录 total 与 ts_shelf_item ON 对账一致', mgr.get('/trustspace/reslib/resource/list', pageNum=1, pageSize=1)['total'] == on_cnt, on_cnt)
    r = mgr.s.get(a.base + '/trustspace/reslib/resource/list', headers={**mgr._h(), 'X-Space-Id': None}, params={'pageNum': 1, 'pageSize': 5}).json()
    check('未选空间（无 X-Space-Id）被拒', r['code'] != 200, r)
    r = mgr.get('/trustspace/reslib/resource/categoryTree')
    check('分类树', r['code'] == 200 and isinstance(r['data'], list) and len(r['data']) > 0, r)
    rid = row0['resourceId']
    r = mgr.get(f'/trustspace/reslib/resource/{rid}')
    d = r.get('data', {})
    check('资源详情含字段清单', r['code'] == 200 and isinstance(d.get('fields'), list) and len(d['fields']) > 0, r)
    check('资源详情联系方式已脱敏', d.get('providerContactMasked') is None or '*' in d['providerContactMasked'], d.get('providerContactMasked'))
    check('资源详情关联产品 ≤6', isinstance(d.get('relatedProducts'), list) and len(d['relatedProducts']) <= 6, d.get('relatedProducts'))
    r = mgr.get(f'/trustspace/reslib/resource/{rid}')
    check('详情访问后 visitCount +1（埋点异步，允许相等）', r['data']['visitCount'] >= d['visitCount'], (d['visitCount'], r['data']['visitCount']))
    r = mgr.get('/trustspace/reslib/resource/999999999')
    check('不存在资源返回业务错误', r['code'] != 200, r)

    print('== 2. F-7 下线端点 / 未上架对象不可见')
    off_rid = sql("select obj_id from ts_shelf_item where space_id=1001 and obj_type='RESOURCE' and shelf_status<>'ON' limit 1") \
        or sql("select resource_id from ts_p1_data_resource where resource_id not in (select obj_id from ts_shelf_item where space_id=1001 and obj_type='RESOURCE') limit 1")
    if off_rid:
        r = mgr.get(f'/trustspace/reslib/resource/{off_rid}')
        check('非本空间在架资源详情被拒', r['code'] != 200, r)
    r = mgr.post('/trustspace/reslib/resource/apply', {'resourceId': rid, 'purpose': 'x' * 20})
    check('便捷申请端点已下线（404/405/403）', r.get('code') != 200, r)
    r = mgr.get('/trustspace/reslib/resource/apply/list', resourceId=rid, pageNum=1, pageSize=10)
    check('申请列表端点已下线', r.get('code') != 200, r)
    r = admin.post(f'/trustspace/reslib/resource/{rid}/preset')
    check('资源预置端点已下线', r.get('code') != 200, r)
    check('菜单不再含 preset / apply 按钮', sql("select count(*) from sys_menu where perms in ('ts:resource:preset','ts:resource:apply','ts:product:preset')") == '0')
    check('ts_res_apply 表已移除', sql("select count(*) from information_schema.tables where table_name='ts_res_apply'") == '0')

    print('== 4. 数据产品目录')
    r = mgr.get('/trustspace/reslib/product/list', pageNum=1, pageSize=12)
    check('产品目录分页', r['code'] == 200 and r['total'] > 0, r)
    p0 = r['rows'][0]
    check('产品卡片含 heatTag/visitCount 且不再下发 preset', all(k in p0 for k in ('heatTag', 'visitCount')) and 'preset' not in p0, p0)
    check('产品目录全部为本空间在架 ON（F-7）', all(x['spaceShelfStatus'] == 'ON' for x in mgr.get('/trustspace/reslib/product/list', pageNum=1, pageSize=100)['rows']))
    r = mgr.get('/trustspace/reslib/product/list', pageNum=1, pageSize=50, heatTag='HOT')
    check('热度 HOT 快捷筛选', r['code'] == 200 and len(r['rows']) > 0 and all(x['heatTag'] == 'HOT' for x in r['rows']), r)
    r = mgr.get('/trustspace/reslib/product/list', pageNum=1, pageSize=5, orderBy='tradeAmount', asc='false')
    ta = [float(x['tradeAmount'] or 0) for x in r['rows']]
    check('按交易额倒序', ta == sorted(ta, reverse=True), ta)
    r = mgr.get('/trustspace/reslib/product/list', pageNum=1, pageSize=5, deliveryModes='API')
    check('交付方式过滤', r['code'] == 200 and all(x['deliveryMode'] == 'API' for x in r['rows']), r)
    pid = p0['productId']
    r = mgr.get(f'/trustspace/reslib/product/{pid}')
    check('产品详情含 scenesJson/casesJson/relatedProducts', r['code'] == 200 and 'scenesJson' in r['data'] and isinstance(r['data']['relatedProducts'], list), r)
    ids = ','.join(str(x['productId']) for x in mgr.get('/trustspace/reslib/product/list', pageNum=1, pageSize=3)['rows'])
    r = mgr.get('/trustspace/reslib/product/cards', ids=ids)
    check('批量卡片按入参顺序', r['code'] == 200 and [str(x['productId']) for x in r['data']] == ids.split(','), r)
    candp = pid
    r = admin.post(f'/trustspace/reslib/product/{candp}/preset')
    check('产品预置端点已下线', r.get('code') != 200, r)
    r = pure.put(f'/trustspace/reslib/product/{candp}/heatTag', heatTag='NEW')
    check('纯客户经理无 ts:product:heatTag 权限', r['code'] != 200, r)
    old_heat = admin.get(f'/trustspace/reslib/product/{candp}')['data'].get('heatTag')
    r = admin.put(f'/trustspace/reslib/product/{candp}/heatTag', heatTag='NEW')
    check('设置热度标签', r['code'] == 200, r)
    check('热度标签回显 NEW', admin.get(f'/trustspace/reslib/product/{candp}')['data']['heatTag'] == 'NEW')
    r = admin.put(f'/trustspace/reslib/product/{candp}/heatTag', heatTag='BAD')
    check('非法热度标签被拦截', r['code'] != 200, r)
    admin.put(f'/trustspace/reslib/product/{candp}/heatTag', heatTag=old_heat or None)  # 还原
    off_pid = sql("select product_id from ts_p1_data_product where product_id not in (select obj_id from ts_shelf_item where space_id=1001 and obj_type='PRODUCT' and shelf_status='ON') limit 1")
    if off_pid:
        r = admin.put(f'/trustspace/reslib/product/{off_pid}/heatTag', heatTag='HOT')
        check('未在架产品不可维护热度标签', r['code'] != 200, r)
        r = mgr.get(f'/trustspace/reslib/product/{off_pid}')
        check('非本空间在架产品详情被拒', r['code'] != 200, r)

    print('== 5. 场景解决方案')
    r = mgr.get('/trustspace/reslib/solution/list', pageNum=1, pageSize=20)
    check('方案列表', r['code'] == 200 and r['total'] > 0, r)
    s0 = r['rows'][0]
    check('列表含统计字段且不下发正文', 'productCount' in s0 and s0.get('approach') is None, s0)
    r = mgr.get('/trustspace/reslib/solution/published', industryCode='FIN', limit=5)
    check('已发布方案接口', r['code'] == 200 and all(x['publishStatus'] == 'PUBLISHED' for x in r['data']), r)
    r = mgr.get(f"/trustspace/reslib/solution/{s0['solutionId']}")
    check('方案详情含 products/resources/attachments', r['code'] == 200 and all(k in r['data'] for k in ('products', 'resources', 'attachments')), r)
    prd_ids = [x['productId'] for x in mgr.get('/trustspace/reslib/product/list', pageNum=1, pageSize=2)['rows']]
    res_ids = [x['resourceId'] for x in mgr.get('/trustspace/reslib/resource/list', pageNum=1, pageSize=2)['rows']]
    sb = {'solutionName': '冒烟方案' + suffix, 'industryCode': 'FIN', 'sceneSummary': '面向中小微企业信贷风控的场景化数据方案，整合征信与经营数据。',
          'approach': '通过多源数据融合与模型评分，输出企业信用画像与预警指标，支撑银行授信决策流程。', 'productIds': prd_ids, 'resourceIds': res_ids}
    r = mgr.post('/trustspace/reslib/solution', dict(sb, solutionName='A'))
    check('方案名称 <2 字被拦截', r['code'] != 200, r)
    r = mgr.post('/trustspace/reslib/solution', dict(sb, industryCode='XXX'))
    check('非法行业被拦截', r['code'] != 200, r)
    r = mgr.post('/trustspace/reslib/solution', dict(sb, productIds=[999999999]))
    check('不存在产品被拦截', r['code'] != 200, r)
    r = mgr.post('/trustspace/reslib/solution', sb)
    check('新建方案成功', r['code'] == 200 and r['data'], r)
    sid = r['data']
    r = mgr.get(f'/trustspace/reslib/solution/{sid}')
    check('新建为草稿且关联数正确', r['data']['publishStatus'] == 'DRAFT' and r['data']['productCount'] == 2 and r['data']['resourceCount'] == 2, r['data'])
    r = r2.get('/trustspace/reslib/solution/list', pageNum=1, pageSize=100, keyword='冒烟方案' + suffix)
    check('他人看不到我的草稿', r['total'] == 0, r)
    r = r2.get(f'/trustspace/reslib/solution/{sid}')
    check('他人不能打开我的草稿', r['code'] != 200, r)
    r = mgr.put('/trustspace/reslib/solution', dict(sb, solutionId=sid, solutionName='冒烟方案' + suffix + '改', productIds=prd_ids[:1]))
    check('编辑方案', r['code'] == 200, r)
    check('编辑后关联产品数 1', mgr.get(f'/trustspace/reslib/solution/{sid}')['data']['productCount'] == 1)
    r = pure.put(f'/trustspace/reslib/solution/{sid}/publish')
    check('纯客户经理无发布权限', r['code'] != 200, r)
    r = admin.put(f'/trustspace/reslib/solution/{sid}/publish')
    check('管理员发布', r['code'] == 200, r)
    r = r2.get('/trustspace/reslib/solution/list', pageNum=1, pageSize=100, keyword='冒烟方案' + suffix)
    check('发布后全域可见', r['total'] == 1, r)
    r = mgr.put('/trustspace/reslib/solution', dict(sb, solutionId=sid))
    check('已发布不可编辑', r['code'] != 200, r)
    r = mgr.post(f'/trustspace/reslib/solution/{sid}/reference', demandId=110001)
    check('引用方案到需求', r['code'] == 200, r)
    check('refCount=1', mgr.get(f'/trustspace/reslib/solution/{sid}')['data']['refCount'] == 1)
    r = mgr.delete(f'/trustspace/reslib/solution/{sid}')
    check('已发布不可删除', r['code'] != 200, r)
    r = admin.put(f'/trustspace/reslib/solution/{sid}/offline')
    check('下架', r['code'] == 200, r)
    r = mgr.get('/trustspace/reslib/solution/list', pageNum=1, pageSize=100, relObjName=prd_ids and mgr.get(f'/trustspace/reslib/product/{prd_ids[0]}')['data']['productName'][:4])
    check('按关联产品名反查', r['code'] == 200 and any(x['solutionId'] == sid for x in r['rows']), r)
    r = mgr.post('/trustspace/reslib/solution', dict(sb, solutionName='冒烟草稿' + suffix))
    draft = r['data']
    r = mgr.delete(f'/trustspace/reslib/solution/{draft}')
    check('删除草稿', r['code'] == 200, r)

    print('== 6. 行业空间端工作台')
    r = admin.get('/trustspace/workbench/space')
    d = r['data']
    keys = [m['key'] for m in d['metrics']]
    check('空间工作台 7 指标卡', r['code'] == 200 and keys == ['shelfResource', 'shelfProduct', 'pendingShelf', 'orderCount', 'orderAmount', 'newDemand', 'partner'], keys)
    check('默认近 7 天趋势 7 点', d['period'] == '7D' and len(d['trend']) == 7, (d['period'], len(d['trend'])))
    check('空间头信息', d['spaceCode'] == 'FIN' and d['themeColor'], d)
    check('待办 ≤10 且 total ≥ len', len(d['todos']) <= 10 and d['todoTotal'] >= len(d['todos']), (len(d['todos']), d['todoTotal']))
    oc = next(m for m in d['metrics'] if m['key'] == 'orderCount')
    check('订单指标含环比字段', 'ratio' in oc and 'prevValue' in oc, oc)
    r = admin.get('/trustspace/workbench/space', period='30D')
    check('近 30 天趋势 30 点', len(r['data']['trend']) == 30, len(r['data']['trend']))
    check('30 天订单数 ≥ 7 天', float(next(m['value'] for m in r['data']['metrics'] if m['key'] == 'orderCount')) >= float(oc['value']))
    r = admin.get('/trustspace/workbench/space', period='CUSTOM')
    check('自定义缺开始日期报错', r['code'] != 200, r)
    r = admin.get('/trustspace/workbench/space', period='CUSTOM', start='2025-01-01', end='2026-12-11')
    check('自定义跨度 >365 报错', r['code'] != 200, r)
    r = admin.get('/trustspace/workbench/space', period='CUSTOM', start='2026-09-01', end='2026-09-30')
    check('自定义区间 30 点', r['code'] == 200 and len(r['data']['trend']) == 30, r)
    r = pure.s.get(a.base + '/trustspace/workbench/space', headers=pure._h({'X-Space-Id': '1002'})).json()
    check('纯客户经理访问非本人空间被拒', r['code'] != 200, r)
    r = pure.get('/trustspace/workbench/space')
    check('纯客户经理访问本人空间 1003 成功', r['code'] == 200 and r['data']['spaceId'] == 1003, r)
    r = mgr.s.get(a.base + '/trustspace/workbench/space', headers=mgr._h({'X-Space-Id': ''})).json()
    check('未选空间提示', r['code'] != 200 and '空间' in r.get('msg', ''), r)

    print('== 7. 生态管理端工作台')
    r = admin.get('/trustspace/workbench/eco')
    d = r['data']
    check('生态工作台 ALL 范围 9 指标', r['code'] == 200 and d['scope'] == 'ALL' and len(d['metrics']) == 9, d.get('scope'))
    check('默认 30D 趋势 30 点', d['period'] == '30D' and len(d['trend']) == 30, (d['period'], len(d['trend'])))
    wr = next(m for m in d['metrics'] if m['key'] == 'winRate')
    check('赢单率为百分比 0–100', 0 <= float(wr['value']) <= 100, wr)
    r = pure.get('/trustspace/workbench/eco', period='90D')
    check('纯客户经理 SELF 范围', r['code'] == 200 and r['data']['scope'] == 'SELF', r['data'].get('scope'))
    selfclue = float(next(m['value'] for m in pure.get('/trustspace/workbench/eco', period='YEAR')['data']['metrics'] if m['key'] == 'clue'))
    ld = Client(a.base, a.redis_pwd); ld.login('ts_leader', 'admin123')
    r = ld.get('/trustspace/workbench/eco', period='YEAR')
    check('部门负责人 DEPT 范围', r['code'] == 200 and r['data']['scope'] == 'DEPT', r['data'].get('scope'))
    allclue = float(next(m['value'] for m in admin.get('/trustspace/workbench/eco', period='YEAR')['data']['metrics'] if m['key'] == 'clue'))
    deptclue = float(next(m['value'] for m in r['data']['metrics'] if m['key'] == 'clue'))
    check('本人 ≤ 部门 ≤ 全量', selfclue <= allclue and deptclue <= allclue, (selfclue, deptclue, allclue))
    r = admin.get('/trustspace/workbench/eco', period='CUSTOM', start='2024-01-01', end='2026-12-11')
    check('生态自定义 >24 个月报错', r['code'] != 200, r)

    print('== 8. 通用待办')
    r = admin.get('/trustspace/todo/count', endType='SPACE')
    check('SPACE 待办计数', r['code'] == 200 and isinstance(r['data'], int), r)
    r = admin.get('/trustspace/todo/count')
    check('全部待办计数 ≥ SPACE', r['code'] == 200 and r['data'] >= admin.get('/trustspace/todo/count', endType='SPACE')['data'], r)
    r = admin.get('/trustspace/todo/list', endType='ECO', limit=500)
    check('ECO 待办 limit 收敛至 100', r['code'] == 200 and len(r['data']) <= 100, len(r['data']))
    check('待办含 routePath/perms', all('routePath' in t and 'perms' in t for t in r['data']))

    print(f'\n== 结果：PASS={PASS} FAIL={FAIL}')
    sys.exit(1 if FAIL else 0)


if __name__ == '__main__':
    main()
