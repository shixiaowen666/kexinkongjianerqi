#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W5 CRM 接口冒烟（线索 → 商机 → 赢单 → 项目）

用途：
  复用 smoke_space_flow.Client（RSA/AES 加密登录 + 验证码直读 Redis），跑通 P10/P11 核心链路：
    1. 线索登记（字典来源 PHONE/EXPO/PARTNER）→ 列表 / 快捷筛选 / 详情脱敏与 plain 留痕 → 跟进（PENDING→FOLLOWING）→ 编辑
    2. 转商机（CONVERTED + opportunity_id 回链）→ 阶段推进 CONFIRM→QUOTE→NEGOTIATE（写 stage_log、赢率/加权金额）
    3. orders/search 取一期订单 → linkOrder → win（回填 sign_date/sign_amount，自动建项目 PENDING，待办）
    4. 负向：无订单赢单 / 同一订单被两个商机占用 / 非负责人操作（ts_manager2）/ 输单 OTHER 无说明 / CONVERTED 后再 edit
       / 跟进方式不合法 / 非法阶段 / 终态后推进 / 协同人超 5 人 / 失效原因缺失
  可重复运行：全部新建记录以 clueName/opportunityName 前缀 SMKW5- 标识，结束时按本次 ID 从库中物理删除（含待办 / 阶段日志 / 项目 / 敏感留痕）。

依赖：python3 + cryptography + requests + psql（沙盒已装）。
用法：python3 smoke_w5_crm.py [--base http://localhost:8080] [--redis-pwd CHANGE_ME_PASSWORD] [--keep]

版本：v2.0.0-m0   创建：AI研发   日期：2026-12-12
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

PASS = 0
FAIL = 0
TAG = 'SMKW5-' + ''.join(random.choices(string.ascii_uppercase, k=4))
CREATED = {'clue': set(), 'opp': set(), 'proj': set(), 'demand': set()}


def ok(name, cond, detail=''):
    global PASS, FAIL
    if cond:
        PASS += 1
        print(f'  [PASS] {name}')
    else:
        FAIL += 1
        print(f'  [FAIL] {name}  {str(detail)[:300]}')


def sql(q):
    env = dict(os.environ, PGPASSWORD=os.environ.get('TS_DB_PASSWORD', 'CHANGE_ME_PASSWORD'))
    r = subprocess.run(['psql', '-h', 'localhost', '-U', 'trustspace', '-d', 'trustspace', '-tAc', q],
                       capture_output=True, text=True, env=env)
    return r.stdout.strip()


def today(delta=0):
    return (dt.date.today() + dt.timedelta(days=delta)).isoformat()


def clue_body(name, **kw):
    b = {'clueName': f'{TAG} {name}', 'customerName': f'{TAG} 客户', 'clueSource': 'PHONE', 'industryCode': 'FIN',
         'contactName': '冒烟联系人', 'contactTitle': '信息中心主任', 'contactPhone': '13900001234',
         'intention': '冒烟测试线索，可随时删除。', 'budget': 120000, 'expectedDealDate': today(60), 'clueLevel': 'B'}
    b.update(kw)
    return b


def cleanup():
    cl = ','.join(str(i) for i in CREATED['clue']) or '0'
    op = ','.join(str(i) for i in CREATED['opp']) or '0'
    pj = ','.join(str(i) for i in CREATED['proj']) or '0'
    sql(f"delete from ts_todo where (biz_type='CLUE' and biz_id in ({cl})) or (biz_type='OPPORTUNITY' and biz_id in ({op})) or (biz_type='PROJECT' and biz_id in ({pj}))")
    sql(f"delete from ts_sensitive_view_log where obj_type='CLUE' and obj_id in ({cl})")
    sql(f"delete from ts_project_member where project_id in ({pj})")
    sql(f"delete from ts_project where project_id in ({pj}) or opportunity_id in ({op})")
    sql(f"delete from ts_opportunity_stage_log where opportunity_id in ({op})")
    sql(f"delete from ts_opportunity_member where opportunity_id in ({op})")
    sql(f"delete from ts_opportunity where opportunity_id in ({op})")
    sql(f"delete from ts_clue_follow where clue_id in ({cl})")
    sql(f"delete from ts_clue where clue_id in ({cl})")
    dm = ','.join(str(i) for i in CREATED['demand']) or '0'
    sql(f"delete from ts_clue where demand_id in ({dm})")
    sql(f"delete from ts_match_log where demand_id in ({dm})")
    sql(f"delete from ts_demand_claim where demand_id in ({dm})")
    sql(f"delete from ts_demand_follow where demand_id in ({dm})")
    sql(f"delete from ts_todo where biz_type='DEMAND' and biz_id in ({dm})")
    sql(f"delete from ts_approve_log where biz_type='DEMAND_SHELF' and biz_id in (select shelf_id from ts_demand_shelf where demand_id in ({dm}))")
    sql(f"delete from ts_todo where biz_type='DEMAND_SHELF' and biz_id in (select shelf_id from ts_demand_shelf where demand_id in ({dm}))")
    sql(f"delete from ts_demand_shelf where demand_id in ({dm})")
    sql(f"delete from ts_demand where demand_id in ({dm}) or demand_name like 'SMKW5-%'")
    # 兜底：按前缀清理历史残留
    sql(f"delete from ts_project where project_name like 'SMKW5-%'")
    sql(f"delete from ts_opportunity where opportunity_name like 'SMKW5-%'")
    sql(f"delete from ts_clue where clue_name like 'SMKW5-%'")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=os.environ.get('TS_BASE', 'http://localhost:8080'))
    ap.add_argument('--redis-pwd', default=os.environ.get('TS_REDIS_PASSWORD', 'CHANGE_ME_PASSWORD'))
    ap.add_argument('--keep', action='store_true', help='结束后保留本次数据')
    a = ap.parse_args()

    print('== 1. 登录')
    mgr = Client(a.base, a.redis_pwd)
    mgr.login('ts_manager1', 'admin123')
    ok('ts_manager1 登录', bool(mgr.token))
    mgr2 = Client(a.base, a.redis_pwd)
    mgr2.login('ts_manager2', 'admin123')
    ok('ts_manager2 登录', bool(mgr2.token))
    leader = Client(a.base, a.redis_pwd)
    leader.login('ts_leader', 'admin123')
    ok('ts_leader 登录', bool(leader.token))
    admin = Client(a.base, a.redis_pwd)
    admin.login('ts_admin', 'admin123')
    ok('ts_admin 登录', bool(admin.token))

    print('== 2. 线索只读 / 数据范围')
    # 数据范围断言以全状态为基线（R7 F-16 后默认列表排除 CONVERTED，故显式 includeConverted=true）
    r = admin.get('/trustspace/clue/list', pageNum=1, pageSize=10, includeConverted='true')
    all_cnt = r.get('total', 0)
    ok('管理员线索列表（含已转化）≥32（种子 32 + 其它冒烟遗留）', r.get('code') == 200 and all_cnt >= 32, r)
    r = admin.get('/trustspace/clue/list', pageNum=1, pageSize=200, includeConverted='true')
    ok('pageSize>100 被截断为 100', r.get('code') == 200 and len(r.get('rows') or []) <= 100, r.get('total'))
    r = mgr.get('/trustspace/clue/list', pageNum=1, pageSize=50, includeConverted='true')
    mgr_cnt = r.get('total', 0)
    ok('客户经理仅看本人（≥8 且 < 全量）', r.get('code') == 200 and 8 <= mgr_cnt < all_cnt, r.get('total'))
    r = leader.get('/trustspace/clue/list', pageNum=1, pageSize=50, includeConverted='true')
    ok('部门负责人看本部门（≥16、≥本人、< 全量）', r.get('code') == 200 and 16 <= r.get('total', 0) < all_cnt and r.get('total', 0) >= mgr_cnt, r.get('total'))
    r = admin.get('/trustspace/clue/list', pageNum=1, pageSize=50, statusList='PENDING,FOLLOWING')
    db_cnt = int(sql("select count(1) from ts_clue where clue_status in ('PENDING','FOLLOWING') and del_flag='0'"))
    ok('状态多选过滤 = 库中 PENDING+FOLLOWING', r.get('total') == db_cnt, f"api={r.get('total')} db={db_cnt}")
    r = admin.get('/trustspace/clue/list', pageNum=1, pageSize=50, quick='OVERDUE')
    rows = r.get('rows') or []
    ok('quick=OVERDUE 全部为 WARN/DANGER 且未终态', r.get('code') == 200 and rows and all(
        x['overdueLevel'] in ('WARN', 'DANGER') and x['clueStatus'] in ('PENDING', 'FOLLOWING') for x in rows), r.get('total'))
    r = admin.get('/trustspace/clue/list', pageNum=1, pageSize=50, statusList='CONVERTED')
    ok('CONVERTED 线索均 overdueLevel=NONE 且含 opportunityId', all(x['overdueLevel'] == 'NONE' and x.get('opportunityId') for x in r.get('rows') or []), r)
    # F-16：默认列表排除 CONVERTED；includeConverted=true 或 statusList 显式含 CONVERTED 才可见
    conv_db = int(sql("select count(1) from ts_clue where clue_status='CONVERTED' and del_flag='0'"))
    r = admin.get('/trustspace/clue/list', pageNum=1, pageSize=100)
    ok('F-16 默认列表不含 CONVERTED', r.get('code') == 200 and all(x['clueStatus'] != 'CONVERTED' for x in r.get('rows') or []), r.get('total'))
    r2 = admin.get('/trustspace/clue/list', pageNum=1, pageSize=100, includeConverted='true')
    ok('F-16 includeConverted=true 总数 = 默认 + 库中 CONVERTED', r2.get('total') == r.get('total', 0) + conv_db, (r.get('total'), r2.get('total'), conv_db))
    r = admin.get('/trustspace/clue/list', pageNum=1, pageSize=5, orderByColumn='budget', isAsc='desc')
    # budget 以字符串序列化（"790000.00"），空预算行在 PG DESC 下 NULLS FIRST；统一转 float 并跳过空值（架构师 R4 修复：脏库下 int/str 混排 TypeError）
    bs = [float(x['budget']) for x in (r.get('rows') or []) if x.get('budget') not in (None, '')]
    ok('排序白名单 budget desc 生效', bs == sorted(bs, reverse=True), bs)
    r = admin.get('/trustspace/clue/list', pageNum=1, pageSize=5, orderByColumn='clue_no;drop', isAsc='desc')
    ok('非法排序列被忽略（仍 200）', r.get('code') == 200, r)
    r = admin.get('/trustspace/clue/120001')
    ok('详情电话脱敏 1**' , r.get('code') == 200 and '****' in (r['data'].get('contactPhone') or ''), r)
    r = admin.get('/trustspace/clue/120001', plain='true')
    ok('plain=true 返回完整电话', r.get('code') == 200 and '****' not in r['data']['contactPhone'], r)
    ok('plain 查看写入敏感留痕', sql("select count(*) from ts_sensitive_view_log where obj_type='CLUE' and obj_id=120001 and action='VIEW_PLAIN'") not in ('', '0'))
    ok('详情含跟进记录列表', isinstance(r['data'].get('follows'), list))
    other = sql("select clue_id from ts_clue where owner_user_id=1009 and clue_status in ('PENDING','FOLLOWING') limit 1")
    r = mgr.get(f'/trustspace/clue/{other}')
    ok('客户经理查看他部门线索被拒', r.get('code') != 200, r)

    print('== 3. 线索登记 / 校验')
    r = mgr.post('/trustspace/clue/add', clue_body('电话线索'))
    ok('登记线索（PHONE）', r.get('code') == 200 and r.get('data'), r)
    c1 = r.get('data')
    CREATED['clue'].add(c1)
    d = mgr.get(f'/trustspace/clue/{c1}')['data']
    ok('编号 XS 前缀 + PENDING + 负责人=本人', d['clueNo'].startswith('XS') and d['clueStatus'] == 'PENDING' and d['ownerUserId'] == 1003, d)
    ok('owner_dept_id 已维护（201）', d['ownerDeptId'] == 201, d)
    ok('新线索 overdueLevel=NONE idleDays=0', d['overdueLevel'] == 'NONE' and d['idleDays'] == 0, d)
    r = mgr.post('/trustspace/clue/add', clue_body('坏来源', clueSource='WEIBO'))
    ok('负向：来源不合法', r.get('code') != 200 and '来源' in r.get('msg', ''), r)
    r = mgr.post('/trustspace/clue/add', clue_body('坏行业', industryCode='XXX'))
    ok('负向：行业不合法', r.get('code') != 200, r)
    r = mgr.post('/trustspace/clue/add', clue_body('坏手机', contactPhone='123'))
    ok('负向：手机号格式', r.get('code') != 200, r)
    r = mgr.post('/trustspace/clue/add', clue_body('缺意向', intention=''))
    ok('负向：需求意向必填', r.get('code') != 200, r)
    r = mgr.post('/trustspace/clue/add', clue_body('伙伴缺 ID', clueSource='PARTNER'))
    ok('负向：PARTNER 须选推荐伙伴', r.get('code') != 200 and '伙伴' in r.get('msg', ''), r)
    r = mgr.post('/trustspace/clue/add', clue_body('伙伴不存在', clueSource='PARTNER', referrerPartnerId=1))
    ok('负向：推荐伙伴不存在', r.get('code') != 200, r)
    paused = sql("select partner_id from ts_partner where del_flag='0' and coop_status <> 'ACTIVE' limit 1")
    if paused:
        r = mgr.post('/trustspace/clue/add', clue_body('伙伴已停用', clueSource='PARTNER', referrerPartnerId=int(paused)))
        ok('跨包 W3：停用伙伴不可作为推荐伙伴', r.get('code') != 200 and '停用' in r.get('msg', ''), r)
        r = mgr.get('/trustspace/clue/partners/options', keyword='')
        ok('跨包 W3：partnerOptions 仅返回 ACTIVE 伙伴', r.get('code') == 200 and all(str(x.get('partnerId')) != paused for x in r.get('data') or []), str(r)[:200])
    else:
        ok('跨包 W3：库中无停用伙伴（跳过停用校验）', True)
        ok('跨包 W3：partnerOptions 可用', mgr.get('/trustspace/clue/partners/options', keyword='').get('code') == 200)
    pid, pname = sql("select partner_id||'|'||partner_name from ts_partner where del_flag='0' and coop_status='ACTIVE' limit 1").split('|', 1)
    r = mgr.post('/trustspace/clue/add', clue_body('伙伴线索', clueSource='PARTNER', referrerPartnerId=int(pid)))
    ok('登记线索（PARTNER）', r.get('code') == 200, r)
    c2 = r.get('data')
    CREATED['clue'].add(c2)
    d = mgr.get(f'/trustspace/clue/{c2}')['data']
    ok('伙伴名称快照', d.get('referrerPartnerName') == pname, d)
    r = mgr.post('/trustspace/clue/add', clue_body('指派他人', ownerUserId=1004, clueSource='EXPO'))
    ok('登记并指派给 ts_manager2', r.get('code') == 200, r)
    c3 = r.get('data')
    CREATED['clue'].add(c3)
    ok('指派他人生成待办', sql(f"select count(*) from ts_todo where biz_type='CLUE' and biz_id={c3} and status='PENDING'") == '1')
    r = mgr.get('/trustspace/clue/list', pageNum=1, pageSize=10, keyword=TAG)
    ok('关键字命中本次 3 条', r.get('total') == 3, r.get('total'))
    r = mgr.get('/trustspace/clue/list', pageNum=1, pageSize=10, keyword=TAG, quick='MINE')
    ok('quick=MINE 排除指派他人的 1 条', r.get('total') == 2, r.get('total'))
    r = mgr.get('/trustspace/clue/list', pageNum=1, pageSize=10, keyword=TAG, sourceList='PARTNER')
    ok('来源过滤 PARTNER=1', r.get('total') == 1, r.get('total'))

    print('== 4. 跟进 / 编辑 / 归属')
    r = mgr.post('/trustspace/clue/follow', {'clueId': c1, 'followType': 'VISIT', 'content': '上门拜访，介绍方案', 'nextFollowTime': today(3) + ' 10:00:00', 'clueLevel': 'A'})
    ok('跟进（VISIT）', r.get('code') == 200, r)
    d = mgr.get(f'/trustspace/clue/{c1}')['data']
    ok('PENDING→FOLLOWING / follow_count=1 / 等级 A / 下次跟进', d['clueStatus'] == 'FOLLOWING' and d['followCount'] == 1 and d['clueLevel'] == 'A' and d.get('nextFollowTime'), d)
    ok('详情跟进记录 1 条且含跟进人', len(d['follows']) == 1 and d['follows'][0]['followUserName'] == '赵强', d['follows'])
    r = mgr.post('/trustspace/clue/follow', {'clueId': c1, 'followType': 'FAX', 'content': 'x'})
    ok('负向：跟进方式不合法', r.get('code') != 200, r)
    r = mgr.post('/trustspace/clue/follow', {'clueId': c1, 'followType': 'PHONE', 'content': ''})
    ok('负向：跟进内容必填', r.get('code') != 200, r)
    r = mgr2.post('/trustspace/clue/follow', {'clueId': c1, 'followType': 'PHONE', 'content': '越权'})
    ok('负向：非负责人（ts_manager2）跟进被拒', r.get('code') != 200 and '负责人' in r.get('msg', ''), r)
    r = leader.post('/trustspace/clue/follow', {'clueId': c1, 'followType': 'PHONE', 'content': '部门负责人电话跟进'})
    ok('部门负责人可跟进本部门线索', r.get('code') == 200, r)
    body = clue_body('电话线索-改', clueId=c1, budget=150000)
    r = mgr.put('/trustspace/clue/edit', body)
    ok('编辑线索（预算）', r.get('code') == 200, r)
    d = mgr.get(f'/trustspace/clue/{c1}')['data']
    ok('编辑后保留状态/编号/跟进数', d['clueStatus'] == 'FOLLOWING' and d['followCount'] == 2 and float(d['budget']) == 150000, d)
    r = mgr.put('/trustspace/clue/edit', dict(body, ownerUserId=1004))
    ok('负向：客户经理不得改派负责人', r.get('code') != 200 and '改派' in r.get('msg', ''), r)
    r = mgr.put(f'/trustspace/clue/{c1}/reassign', ownerUserId=1004)
    ok('负向：客户经理无 reassign 权限（403/业务拒绝）', r.get('code') != 200, r)
    r = leader.put(f'/trustspace/clue/{c3}/reassign', ownerUserId=1003)
    ok('部门负责人改派 c3 → ts_manager1', r.get('code') == 200, r)
    ok('改派后旧待办取消 + 新待办', sql(f"select string_agg(status,',' order by status) from ts_todo where biz_type='CLUE' and biz_id={c3}") == 'CANCELED,PENDING')
    r = leader.put(f'/trustspace/clue/{c3}/reassign', ownerUserId=1003)
    ok('负向：改派为同一人', r.get('code') != 200, r)

    print('== 5. 失效 / 转商机')
    r = mgr.post('/trustspace/clue/invalid', {'clueId': c2, 'invalidReason': ''})
    ok('负向：失效原因必填', r.get('code') != 200, r)
    r = mgr.post('/trustspace/clue/invalid', {'clueId': c2, 'invalidReason': '客户预算取消'})
    ok('标记失效', r.get('code') == 200, r)
    d = mgr.get(f'/trustspace/clue/{c2}')['data']
    ok('INVALID + 原因 + canEdit=false', d['clueStatus'] == 'INVALID' and d['invalidReason'] and d['canEdit'] is False, d)
    r = mgr.post('/trustspace/clue/follow', {'clueId': c2, 'followType': 'PHONE', 'content': 'x'})
    ok('负向：失效后不可跟进', r.get('code') != 200, r)
    r = mgr.post('/trustspace/clue/toOpportunity', {'clueId': c1, 'expectedAmount': 300000})
    ok('负向：转商机缺预计签约日期', r.get('code') != 200 and '签约' in r.get('msg', ''), r)
    r = mgr.post('/trustspace/clue/toOpportunity', {'clueId': c1, 'expectedAmount': 0, 'expectedSignDate': today(45)})
    ok('负向：预计金额须>0', r.get('code') != 200, r)
    r = mgr.post('/trustspace/clue/toOpportunity', {'clueId': c1, 'expectedAmount': 300000, 'expectedSignDate': today(45),
                                                    'memberUserIds': [1004, 1005, 1009, 1010, 1011, 1002]})
    ok('负向：协同人超 5 人', r.get('code') != 200, r)
    r = mgr.post('/trustspace/clue/toOpportunity', {'clueId': c1, 'opportunityName': f'{TAG} 商机A', 'expectedAmount': 300000,
                                                    'expectedSignDate': today(45), 'competitors': '本地集成商', 'memberUserIds': [1004, 1003]})
    ok('转商机', r.get('code') == 200 and r.get('data'), r)
    o1 = r.get('data')
    CREATED['opp'].add(o1)
    d = mgr.get(f'/trustspace/clue/{c1}')['data']
    ok('线索 CONVERTED + 回链 opportunity_id/No', d['clueStatus'] == 'CONVERTED' and d['opportunityId'] == o1 and (d.get('opportunityNo') or '').startswith('SJ'), d)
    r = mgr.get('/trustspace/clue/list', pageNum=1, pageSize=50, keyword=TAG)
    ok('F-16 转商机后线索默认列表不含该线索', r.get('code') == 200 and all(x['clueId'] != c1 for x in r.get('rows') or []), r.get('total'))
    r = mgr.get('/trustspace/clue/list', pageNum=1, pageSize=50, keyword=TAG, includeConverted='true')
    ok('F-16 includeConverted=true 可见该线索', any(x['clueId'] == c1 for x in r.get('rows') or []), r.get('total'))
    r = mgr.get('/trustspace/clue/list', pageNum=1, pageSize=50, keyword=TAG, statusList='CONVERTED')
    ok('F-16 statusList 显式含 CONVERTED 可见该线索', any(x['clueId'] == c1 for x in r.get('rows') or []), r.get('total'))
    ok('F-16 线索详情仍可按 ID 打开（商机侧「来源线索」）', d.get('clueId') == c1 and (d.get('clueNo') or '').startswith('XS'), d.get('clueNo'))
    ok('线索待办办结（无 PENDING）', sql(f"select count(*) from ts_todo where biz_type='CLUE' and biz_id={c1} and status='PENDING'") == '0')
    r = mgr.put('/trustspace/clue/edit', clue_body('已转再改', clueId=c1))
    ok('负向：CONVERTED 后不可编辑', r.get('code') != 200 and '转为商机' in r.get('msg', ''), r)
    r = mgr.post('/trustspace/clue/toOpportunity', {'clueId': c1, 'expectedAmount': 1, 'expectedSignDate': today(1)})
    ok('负向：不可重复转商机', r.get('code') != 200, r)
    od = mgr.get(f'/trustspace/opportunity/{o1}')['data']
    ok('商机 CONTACT / 赢率 20 / 加权 60000 / 继承客户行业', od['stage'] == 'CONTACT' and od['winRate'] == 20 and float(od['weightedAmount']) == 60000
       and od['customerName'] == f'{TAG} 客户' and od['industryCode'] == 'FIN' and od['clueId'] == c1, od)
    roles = sorted((m['memberRole'], m['userId']) for m in od['members'])
    ok('协同人：OWNER 1003 + ASSIST 1004（负责人自动去重）', roles == [('ASSIST', 1004), ('OWNER', 1003)], roles)
    ok('阶段日志首条 from=null to=CONTACT', od['stageLogs'] and od['stageLogs'][-1]['fromStage'] is None and od['stageLogs'][-1]['toStage'] == 'CONTACT', od['stageLogs'])
    ok('商机待办发给负责人', sql(f"select count(*) from ts_todo where biz_type='OPPORTUNITY' and biz_id={o1} and status='PENDING'") == '1')

    print('== 6. 商机只读 / 看板')
    # F-17：列表 / 看板默认排除 WON（18 种子含 5 WON）；includeWon=true 或 stageList 显式含 WON 才返回
    r = admin.get('/trustspace/opportunity/list', pageNum=1, pageSize=10)
    ok('F-17 管理员商机默认列表 total=14（18 种子 - 5 WON + 1）', r.get('total') == 14, r.get('total'))
    r = admin.get('/trustspace/opportunity/list', pageNum=1, pageSize=50, includeWon='true')
    ok('F-17 includeWon=true total=19（18 种子 + 1）', r.get('total') == 19, r.get('total'))
    r = admin.get('/trustspace/opportunity/list', pageNum=1, pageSize=50, stageList='WON')
    ok('WON 过滤 5 条且 signDate/signAmount 非空', r.get('total') == 5 and all(x['signDate'] and x['signAmount'] for x in r['rows']), r.get('total'))
    r = admin.get('/trustspace/opportunity/board')
    stages = {x['stage'] for x in r.get('data') or []}
    ok('F-17 看板默认覆盖 5 阶段（无 WON）', r.get('code') == 200 and stages == {'CONTACT', 'CONFIRM', 'QUOTE', 'NEGOTIATE', 'LOST'}, stages)
    r = admin.get('/trustspace/opportunity/board', includeWon='true')
    stages = {x['stage'] for x in r.get('data') or []}
    ok('F-17 看板 includeWon=true 覆盖 6 阶段', r.get('code') == 200 and stages == {'CONTACT', 'CONFIRM', 'QUOTE', 'NEGOTIATE', 'WON', 'LOST'}, stages)
    r = mgr2.get('/trustspace/opportunity/list', pageNum=1, pageSize=50, keyword=TAG)
    ok('协同人（ts_manager2）可见被协同商机', r.get('total') == 1, r.get('total'))
    r = mgr2.get('/trustspace/opportunity/list', pageNum=1, pageSize=50, keyword=TAG, quick='ASSIST')
    ok('quick=ASSIST 命中', r.get('total') == 1, r.get('total'))
    r = admin.get('/trustspace/opportunity/list', pageNum=1, pageSize=5, orderByColumn='expectedAmount', isAsc='asc')
    am = [float(x['expectedAmount']) for x in r['rows']]
    ok('排序白名单 expectedAmount asc', am == sorted(am), am)
    r = mgr.get('/trustspace/opportunity/orders/search', keyword='DD2026')
    orders = r.get('data') or []
    ok('一期订单搜索（Gateway）', r.get('code') == 200 and len(orders) > 0 and orders[0].get('orderNo'), r)
    used = set(x.strip() for x in sql("select order_no from ts_opportunity where stage='WON' and order_no is not null").splitlines())
    free = [o for o in orders if o['orderNo'] not in used]
    r = mgr.get('/trustspace/opportunity/orders/search', keyword=orders[0]['orderNo'])
    ok('按订单号精确搜索', any(o['orderNo'] == orders[0]['orderNo'] for o in r.get('data') or []), r)

    print('== 7. 阶段推进 / 跟进 / 协同人 / 关联订单')
    r = mgr.post('/trustspace/opportunity/stage', {'opportunityId': o1, 'toStage': 'CONFIRM', 'description': '需求已确认'})
    ok('推进 CONFIRM', r.get('code') == 200, r)
    od = mgr.get(f'/trustspace/opportunity/{o1}')['data']
    ok('CONFIRM 默认赢率 40 / 加权 120000 / last_push_time 刷新', od['stage'] == 'CONFIRM' and od['winRate'] == 40 and float(od['weightedAmount']) == 120000 and od['lastPushTime'], od)
    r = mgr.post('/trustspace/opportunity/stage', {'opportunityId': o1, 'toStage': 'QUOTE', 'winRate': 65, 'expectedAmount': 320000, 'description': '方案报价已提交'})
    ok('推进 QUOTE（自定义赢率 65 + 调整金额）', r.get('code') == 200, r)
    od = mgr.get(f'/trustspace/opportunity/{o1}')['data']
    ok('赢率 65 / 金额 320000 / 加权 208000', od['winRate'] == 65 and float(od['expectedAmount']) == 320000 and float(od['weightedAmount']) == 208000, od)
    lg = od['stageLogs'][0]
    ok('阶段日志记录金额前后值', lg['fromStage'] == 'CONFIRM' and lg['toStage'] == 'QUOTE' and float(lg['amountBefore']) == 300000 and float(lg['amountAfter']) == 320000, lg)
    r = mgr.post('/trustspace/opportunity/stage', {'opportunityId': o1, 'toStage': 'QUOTE', 'description': '重复'})
    ok('负向：目标阶段与当前相同', r.get('code') != 200, r)
    r = mgr.post('/trustspace/opportunity/stage', {'opportunityId': o1, 'toStage': 'DONE', 'description': 'x'})
    ok('负向：阶段不合法', r.get('code') != 200, r)
    r = mgr.post('/trustspace/opportunity/stage', {'opportunityId': o1, 'toStage': 'WON', 'description': 'x'})
    ok('负向：stage 接口不可直达 WON', r.get('code') != 200 and '赢单' in r.get('msg', ''), r)
    r = mgr.post('/trustspace/opportunity/stage', {'opportunityId': o1, 'toStage': 'NEGOTIATE', 'description': ''})
    ok('负向：阶段说明必填', r.get('code') != 200, r)
    r = leader.post('/trustspace/opportunity/stage', {'opportunityId': o1, 'toStage': 'NEGOTIATE', 'description': '进入商务谈判'})
    ok('部门负责人推进 NEGOTIATE', r.get('code') == 200, r)
    r = mgr.post('/trustspace/opportunity/stage', {'opportunityId': o1, 'toStage': 'QUOTE', 'description': '客户要求重新报价'})
    ok('允许回退 QUOTE', r.get('code') == 200, r)
    r = mgr.post('/trustspace/opportunity/stage', {'opportunityId': o1, 'toStage': 'NEGOTIATE', 'description': '再次进入谈判'})
    ok('再推进 NEGOTIATE', r.get('code') == 200, r)
    od = mgr.get(f'/trustspace/opportunity/{o1}')['data']
    ok('NEGOTIATE 赢率 80 / 日志 ≥6 条', od['stage'] == 'NEGOTIATE' and od['winRate'] == 80 and len(od['stageLogs']) >= 6, len(od['stageLogs']))
    r = mgr2.post('/trustspace/opportunity/follow', {'opportunityId': o1, 'content': '协同人电话跟进'})
    ok('协同人可跟进', r.get('code') == 200, r)
    r = mgr.put('/trustspace/opportunity/member', {'opportunityId': o1, 'memberUserIds': [1009, 1010]})
    ok('设置协同人（全量覆盖）', r.get('code') == 200, r)
    od = mgr.get(f'/trustspace/opportunity/{o1}')['data']
    ok('协同人更新为 1009/1010，OWNER 保留', sorted(m['userId'] for m in od['members']) == [1003, 1009, 1010], od['members'])
    r = mgr2.post('/trustspace/opportunity/follow', {'opportunityId': o1, 'content': '已被移出'})
    ok('负向：移出协同后 ts_manager2 不可操作', r.get('code') != 200, r)
    r = mgr.put('/trustspace/opportunity/member', {'opportunityId': o1, 'memberUserIds': [1002, 1004, 1005, 1009, 1010, 1011]})
    ok('负向：协同人超 5', r.get('code') != 200, r)
    r = mgr.post('/trustspace/opportunity/linkOrder', {'opportunityId': o1, 'orderNo': 'DD00000000000000'})
    ok('负向：关联不存在的订单', r.get('code') != 200 and '不存在' in r.get('msg', ''), r)
    r = mgr.post('/trustspace/opportunity/linkOrder', {'opportunityId': o1, 'orderNo': free[0]['orderNo']})
    ok('关联一期订单', r.get('code') == 200, r)
    od = mgr.get(f'/trustspace/opportunity/{o1}')['data']
    ok('order_no/order_id 回填且阶段不变', od['orderNo'] == free[0]['orderNo'] and od['orderId'] == free[0]['orderId'] and od['stage'] == 'NEGOTIATE', od)

    print('== 8. 新建商机 / 输单 / 赢单 / 自动建项目')
    r = mgr.post('/trustspace/opportunity/add', {'opportunityName': f'{TAG} 商机B', 'customerName': f'{TAG} 客户B', 'industryCode': 'LOG',
                                                 'expectedAmount': 88000, 'expectedSignDate': today(30), 'memberUserIds': [1004]})
    ok('直接新建商机 B', r.get('code') == 200, r)
    o2 = r.get('data')
    CREATED['opp'].add(o2)
    # 跨包 W7 下钻参数：region（客户名 = 伙伴 partner_name → region_city）
    pr = sql("select partner_name||'|'||region_city from ts_partner where del_flag='0' and region_city is not null and region_city<>'' limit 1")
    if pr:
        pname_r, pcity = pr.split('|', 1)
        r = mgr.post('/trustspace/opportunity/add', {'opportunityName': f'{TAG} 商机R', 'customerName': pname_r, 'industryCode': 'FIN',
                                                     'expectedAmount': 1000, 'expectedSignDate': today(30)})
        o3 = r.get('data')
        if o3:
            CREATED['opp'].add(o3)
        r = mgr.get('/trustspace/opportunity/list', pageNum=1, pageSize=50, keyword=TAG, region=pcity)
        ok(f'跨包 W7 下钻 region={pcity}：仅命中客户为该区域伙伴的商机', r.get('code') == 200 and [x['opportunityId'] for x in r.get('rows', [])] == [o3], (r.get('total'), o3))
        r = mgr.get('/trustspace/opportunity/list', pageNum=1, pageSize=50, keyword=TAG, region='未知')
        ok('跨包 W7 下钻 region=未知：命中无法关联伙伴的商机、不含伙伴客户商机', r.get('code') == 200 and o3 not in [x['opportunityId'] for x in r.get('rows', [])] and r.get('total', 0) >= 2, r.get('total'))
        r = mgr.get('/trustspace/opportunity/list', pageNum=1, pageSize=50, keyword=TAG, region='不存在的区域X')
        ok('跨包 W7 下钻 region 不存在 → 0 条', r.get('code') == 200 and r.get('total') == 0, r.get('total'))
        r = mgr.get('/trustspace/opportunity/list', pageNum=1, pageSize=50, keyword=TAG, stageList='CONTACT', industryCodes='FIN', ownerUserId=1003)
        ok('跨包 W7 下钻 stageList+industryCodes+ownerUserId 组合过滤命中商机R', r.get('code') == 200 and o3 in [x['opportunityId'] for x in r.get('rows', [])] and all(x['stage'] == 'CONTACT' and x['industryCode'] == 'FIN' for x in r.get('rows', [])), r.get('total'))
    else:
        ok('跨包 W7 下钻 region：库中无带区域伙伴（跳过）', True)
    r = mgr.post('/trustspace/opportunity/add', {'opportunityName': f'{TAG} 商机C', 'customerName': 'C', 'industryCode': 'LOG', 'expectedAmount': 1000})
    ok('负向：新建缺预计签约日期', r.get('code') != 200, r)
    r = mgr.post('/trustspace/opportunity/lose', {'opportunityId': o2, 'loseReason': 'OTHER'})
    ok('负向：输单 OTHER 无说明', r.get('code') != 200 and '说明' in r.get('msg', ''), r)
    r = mgr.post('/trustspace/opportunity/lose', {'opportunityId': o2, 'loseReason': 'WEATHER'})
    ok('负向：输单原因不合法', r.get('code') != 200, r)
    r = mgr.post('/trustspace/opportunity/win', {'opportunityId': o2, 'orderNo': ''})
    ok('负向：赢单未关联订单', r.get('code') != 200 and '订单' in r.get('msg', ''), r)
    r = mgr.post('/trustspace/opportunity/win', {'opportunityId': o2, 'orderNo': 'DD00000000000000'})
    ok('负向：赢单关联不存在订单', r.get('code') != 200, r)
    r = mgr2.post('/trustspace/opportunity/win', {'opportunityId': o1, 'orderNo': free[0]['orderNo']})
    ok('负向：非负责人赢单被拒', r.get('code') != 200, r)
    r = mgr.post('/trustspace/opportunity/win', {'opportunityId': o1, 'orderNo': free[0]['orderNo'], 'planStartDate': today(0), 'planEndDate': today(-1)})
    ok('负向：项目计划结束早于开始', r.get('code') != 200, r)
    def eco_metric(cli, key):
        return float(next(m['value'] for m in cli.get('/trustspace/workbench/eco', period='30D')['data']['metrics'] if m['key'] == key))
    eco_before = {k: eco_metric(mgr, k) for k in ('signAmount', 'projectActive', 'won')}
    sign_date = today(0)
    r = mgr.post('/trustspace/opportunity/win', {'opportunityId': o1, 'orderNo': free[0]['orderNo'], 'signDate': sign_date,
                                                 'planEndDate': today(120), 'deliveryContent': '冒烟交付内容'})
    ok('赢单（关联订单 + 自动建项目）', r.get('code') == 200 and r.get('data'), r)
    p1 = r.get('data')
    if p1:
        CREATED['proj'].add(p1)
    od = mgr.get(f'/trustspace/opportunity/{o1}')['data']
    ok('WON / 赢率 100 / sign_date 回填', od['stage'] == 'WON' and od['winRate'] == 100 and (od['signDate'] or '').startswith(sign_date), od)
    ok('sign_amount 缺省取订单金额', float(od['signAmount']) == float(free[0]['amount']), (od['signAmount'], free[0]['amount']))
    ok('详情含 projectId/projectNo(XM)', od['projectId'] == p1 and (od['projectNo'] or '').startswith('XM'), od)
    ok('canEdit=false（终态）', od['canEdit'] is False, od)
    r = mgr.get('/trustspace/opportunity/list', pageNum=1, pageSize=50, keyword=TAG)
    ok('F-17 赢单后商机默认列表不含该商机', r.get('code') == 200 and all(x['opportunityId'] != o1 for x in r.get('rows') or []), r.get('total'))
    r = mgr.get('/trustspace/opportunity/board', keyword=TAG)
    ok('F-17 赢单后看板默认不含该商机', r.get('code') == 200 and all(x['opportunityId'] != o1 for x in r.get('data') or []), len(r.get('data') or []))
    r = mgr.get('/trustspace/opportunity/list', pageNum=1, pageSize=50, keyword=TAG, includeWon='true')
    ok('F-17 includeWon=true 可见该商机', any(x['opportunityId'] == o1 for x in r.get('rows') or []), r.get('total'))
    pd_ = mgr.get(f'/trustspace/project/{p1}').get('data') or {}
    ok('F-17 项目详情含来源商机 opportunityId/opportunityNo(SJ)', pd_.get('opportunityId') == o1 and (pd_.get('opportunityNo') or '').startswith('SJ'), (pd_.get('opportunityId'), pd_.get('opportunityNo')))
    prow = sql(f"select project_status||'|'||order_no||'|'||sign_amount||'|'||owner_user_id||'|'||owner_dept_id||'|'||plan_start_date||'|'||plan_end_date||'|'||delivery_content from ts_project where project_id={p1}")
    ok('项目 PENDING / 订单 / 金额 / 负责人 / 部门 / 计划 / 交付内容', prow.startswith(f"PENDING|{free[0]['orderNo']}|") and f"|1003|201|{sign_date}|{today(120)}|冒烟交付内容" in prow, prow)
    ok('项目成员含项目经理', sql(f"select count(*) from ts_project_member where project_id={p1} and user_id=1003") == '1')
    ok('项目待办发给负责人', sql(f"select count(*) from ts_todo where biz_type='PROJECT' and biz_id={p1} and status='PENDING'") == '1')
    ok('商机待办办结', sql(f"select count(*) from ts_todo where biz_type='OPPORTUNITY' and biz_id={o1} and status='PENDING'") == '0')
    ok('工作台口径：WON 可按 sign_date 统计到', sql(f"select count(*) from ts_opportunity where stage='WON' and sign_date='{sign_date}' and opportunity_id={o1}") == '1')
    eco_after = {k: eco_metric(mgr, k) for k in ('signAmount', 'projectActive', 'won')}
    ok('跨包 workbench/eco：签约金额 +订单金额（相对断言）', abs(eco_after['signAmount'] - eco_before['signAmount'] - float(free[0]['amount'])) < 0.01, (eco_before, eco_after))
    ok('跨包 workbench/eco：在途项目 +1 / 赢单 +1（相对断言）', eco_after['projectActive'] == eco_before['projectActive'] + 1 and eco_after['won'] == eco_before['won'] + 1, (eco_before, eco_after))
    r = mgr.post('/trustspace/opportunity/win', {'opportunityId': o2, 'orderNo': free[0]['orderNo']})
    ok('负向：同一订单被第二个商机赢单占用', r.get('code') != 200 and '已被' in r.get('msg', ''), r)
    r = mgr.post('/trustspace/opportunity/linkOrder', {'opportunityId': o2, 'orderNo': free[0]['orderNo']})
    ok('负向：已赢单订单不可再被关联', r.get('code') != 200, r)
    r = mgr.post('/trustspace/opportunity/stage', {'opportunityId': o1, 'toStage': 'CONFIRM', 'description': 'x'})
    ok('负向：WON 后不可推进', r.get('code') != 200 and '赢单' in r.get('msg', ''), r)
    r = mgr.put('/trustspace/opportunity/edit', {'opportunityId': o1, 'opportunityName': f'{TAG} 改', 'customerName': 'x', 'industryCode': 'FIN', 'expectedAmount': 1, 'expectedSignDate': today(1)})
    ok('负向：WON 后不可编辑', r.get('code') != 200, r)
    r = mgr.post('/trustspace/opportunity/lose', {'opportunityId': o2, 'loseReason': 'PRICE', 'loseDesc': '价格高于竞品 20%'})
    ok('输单 B（PRICE）', r.get('code') == 200, r)
    od2 = mgr.get(f'/trustspace/opportunity/{o2}')['data']
    ok('LOST / 赢率 0 / 加权 0 / 原因', od2['stage'] == 'LOST' and od2['winRate'] == 0 and float(od2['weightedAmount']) == 0 and od2['loseReason'] == 'PRICE', od2)
    r = mgr.post('/trustspace/opportunity/linkOrder', {'opportunityId': o2, 'orderNo': free[1]['orderNo'] if len(free) > 1 else free[0]['orderNo']})
    ok('负向：LOST 后不可关联订单', r.get('code') != 200, r)
    r = admin.get('/trustspace/opportunity/list', pageNum=1, pageSize=10, keyword=TAG, stageList='WON,LOST')
    ok('终态过滤命中 2 条', r.get('total') == 2, r.get('total'))

    print('== 9. 跨包集成：W4 需求转线索 → P08 线索列表')
    body = {'demandName': f'{TAG} W4需求', 'proposerType': 'CUSTOMER', 'proposerName': f'{TAG} 需求客户', 'industryCode': 'FIN',
            'demandType': 'PURCHASE', 'urgency': 'HIGH', 'expectedValue': 500000, 'budgetMin': 50000, 'budgetMax': 200000,
            'description': 'W5 冒烟：验证需求转线索落入线索池并回填 demand_id。', 'expectedDate': '2027-03-01',
            'contactName': f'{TAG} 联系人', 'contactPhone': '13900000005', 'spaceId': 1001}
    r = mgr.post('/trustspace/demand/add', body)
    ok('跨包 W4：录入需求', r.get('code') == 200 and r.get('data'), str(r)[:200])
    did = r.get('data')
    if did:
        CREATED['demand'].add(did)
        # W4 R7 F-12：认领前置 = 创建人发布到需求超市 → ts_admin 审核通过（shelf ON）；录入即认领不再允许
        r = mgr.post('/trustspace/demand/publish', {'demandId': did, 'shelfDesc': 'W5 冒烟发布（R7 认领前置）', 'validUntil': '2027-06-30'})
        sid = r.get('data')
        ok('跨包 W4：发布需求到超市（F-12 认领前置）', r.get('code') == 200 and sid, str(r)[:200])
        r = admin.post('/trustspace/shelf/demand/approve', {'shelfId': sid, 'remark': 'W5 冒烟通过'})
        ok('跨包 W4：ts_admin 审核通过 shelf', r.get('code') == 200, str(r)[:200])
        r = mgr.post('/trustspace/demand/claim', {'demandId': did})
        ok('跨包 W4：认领需求', r.get('code') == 200, str(r)[:200])
        r = mgr.post('/trustspace/demand/toClue', {'demandId': did, 'clueLevel': 'B', 'contactTitle': '采购总监'})
        ok('跨包 W4：需求转线索', r.get('code') == 200 and r.get('data'), str(r)[:200])
        c_d = r.get('data')
        if c_d:
            CREATED['clue'].add(c_d)
            r = mgr.get('/trustspace/clue/list', pageNum=1, pageSize=20, keyword=TAG)
            row = next((x for x in r.get('rows', []) if x['clueId'] == c_d), None)
            ok('跨包 W4：转出线索出现在 P08 线索列表（PENDING / B 级）', row is not None and row['clueStatus'] == 'PENDING' and row['clueLevel'] == 'B', row)
            d = mgr.get(f'/trustspace/clue/{c_d}')['data']
            ok('跨包 W4：demand_id 回填 / 来源 ∈ 字典（员工录入客户需求 → OTHER）', d.get('demandId') == did and d.get('clueSource') in ('PARTNER', 'WEBSITE', 'OTHER'), (d.get('demandId'), d.get('clueSource')))
            ok('跨包 W4：联系人/负责人沿用需求（ts_manager1）', d.get('ownerUserId') == 1003 and d.get('contactName') == f'{TAG} 联系人', d)
            r = mgr.post('/trustspace/clue/follow', {'clueId': c_d, 'followType': 'PHONE', 'content': '转线索后首次跟进'})
            ok('跨包 W4：转出线索可正常跟进', r.get('code') == 200 and mgr.get(f'/trustspace/clue/{c_d}')['data']['clueStatus'] == 'FOLLOWING', r)

    print('== 10. Excel 导出（线索 / 商机）+ 5000 行守卫')
    for name, path, cli in (('线索', '/trustspace/clue/export', mgr), ('商机', '/trustspace/opportunity/export', admin)):
        resp = cli.s.post(cli.base + path, headers=cli._h(), params={'keyword': TAG})
        ctype = resp.headers.get('Content-Type', '')
        ok(f'{name}导出 HTTP 200', resp.status_code == 200, resp.status_code)
        ok(f'{name}导出 content-type 为 xlsx', 'spreadsheetml' in ctype or 'octet-stream' in ctype, ctype)
        ok(f'{name}导出文件非空（xlsx zip 头 PK）', len(resp.content) > 1000 and resp.content[:2] == b'PK', len(resp.content))
    guard_tag = TAG + '-GUARD'
    sql(f"""insert into ts_clue(clue_id, clue_no, clue_name, customer_name, clue_source, industry_code, contact_name, contact_phone, intention, owner_user_id, owner_dept_id, clue_level, clue_status, follow_count, del_flag, create_by, create_time)
           select 910000000 + g, 'XSGUARD' || lpad(g::text, 6, '0'), '{guard_tag} ' || g, 'guard', 'PHONE', 'FIN', 'g', '13900000000', 'g', 1003, 201, 'C', 'PENDING', 0, '0', 1003, now() from generate_series(1, 5001) g""")
    sql(f"""insert into ts_opportunity(opportunity_id, opportunity_no, opportunity_name, customer_name, industry_code, expected_amount, expected_sign_date, owner_user_id, owner_dept_id, stage, win_rate, del_flag, create_by, create_time)
           select 920000000 + g, 'SJGUARD' || lpad(g::text, 6, '0'), '{guard_tag} ' || g, 'guard', 'FIN', 1, current_date + 30, 1003, 201, 'CONTACT', 10, '0', 1003, now() from generate_series(1, 5001) g""")
    try:
        for name, path, cli in (('线索', '/trustspace/clue/export', admin), ('商机', '/trustspace/opportunity/export', admin)):
            resp = cli.s.post(cli.base + path, headers=cli._h(), params={'keyword': guard_tag})
            body = resp.text if 'json' in resp.headers.get('Content-Type', '') else ''
            ok(f'{name}导出守卫：超过 5000 行不截断、提示缩小筛选范围', 'spreadsheetml' not in resp.headers.get('Content-Type', '') and '超过 5000 行' in body and '缩小筛选范围' in body, (resp.status_code, body[:120]))
            resp = cli.s.post(cli.base + path, headers=cli._h(), params={'keyword': guard_tag + ' 1'})
            ok(f'{name}导出守卫：缩小筛选（≤5000）后正常导出', resp.status_code == 200 and resp.content[:2] == b'PK', (resp.status_code, len(resp.content)))
    finally:
        sql(f"delete from ts_opportunity where opportunity_name like '{guard_tag}%'")
        sql(f"delete from ts_clue where clue_name like '{guard_tag}%'")
    ok('导出守卫夹具已清理', sql(f"select count(*) from ts_clue where clue_name like '{guard_tag}%'") == '0' and sql(f"select count(*) from ts_opportunity where opportunity_name like '{guard_tag}%'") == '0')

    print(f'\n== 结果：PASS={PASS} FAIL={FAIL}')
    if not a.keep:
        cleanup()
        print('  数据已清理')
    sys.exit(1 if FAIL else 0)


if __name__ == '__main__':
    try:
        main()
    except SystemExit:
        raise
    except Exception as e:  # noqa: BLE001
        print('EXCEPTION:', repr(e))
        cleanup()
        sys.exit(2)
