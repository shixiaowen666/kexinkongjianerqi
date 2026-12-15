#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W4 需求域接口冒烟（P02 需求库 / P03 需求超市 / 匹配 / 发布 / 转线索）

用途：
  复用 smoke_space_flow.Client（RSA/AES 加密登录 + 验证码直读 Redis），覆盖：
    1. 需求库列表 / 统计 / 详情 / 数据权限（ts_manager1 一部 vs ts_manager3 二部）
    2. 录入（STAFF）→ 待认领 → 部门待办 → 一部认领 → 二部不可认领 / 已认领他人不可再认领
    3. 跟进（计数 + 最近跟进时间）→ 匹配（分数 + 理由 + ts_match_log）→ 转线索（ts_clue + clue_id 回填 + 重复拦截）
    9b. 知识门户匿名只读 /knowledge/public/**；10. 跨包集成：W1 驳回→重新发布→审核通过→门户可见→下架 / W5 线索列表 / W3 方案引用→refSolutions
    4. 发布到需求超市（ts_demand_shelf PENDING/AUDITING + ts_admin 待办）→ 重复发布拦截 → 撤回
    R7（F-12 / F-13 / F-17）：未发布需求仅创建人可见可跟进、认领只允许 shelf ON（录入 → 发布 → ts_admin 审核通过 → 认领）；
       已发布（ON/AUDITING）详情 canPublish=false；已转线索需求默认列表 / 超市排除，converted=true 可见，stats 同口径
    5. 释放（原因必填）/ 关闭（原因必填、关闭后不可编辑）/ 草稿删除 / 负向校验（行业非法、预算倒挂、手机号格式）
    6. P03 需求超市 tab 过滤 / P06 能力库检索 + 联系留痕 / P07 知识树 + 发布 + 置顶 ≤3 + 阅读量
用法：python3 smoke_w4_demand.py [--base http://localhost:8080] [--redis-pwd CHANGE_ME_PASSWORD]
说明：计数断言全部为相对断言（先取基线再比差值），脚本末尾用 psql 清理本次新建的需求 / 跟进 / 认领 / 匹配 / 上架 / 线索 / 知识 / 待办，可重复运行。

版本：v2.0.0-m1   创建：AI研发（W4）   日期：2026-12-12
"""
import argparse
import os
import random
import string
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import smoke_space_flow as base  # noqa: E402
from smoke_space_flow import Client, ok  # noqa: E402


def psql(sql):
    env = dict(os.environ, PGPASSWORD=os.environ.get('TS_DB_PASSWORD', 'CHANGE_ME_PASSWORD'))
    r = subprocess.run(['psql', '-h', os.environ.get('TS_DB_HOST', 'localhost'), '-U', os.environ.get('TS_DB_USER', 'trustspace'),
                        '-d', os.environ.get('TS_DB_NAME', 'trustspace'), '-tAc', sql], capture_output=True, text=True, env=env)
    return r.stdout.strip()


CREATED = {'demand': [], 'knowledge': []}


def cleanup():
    """删除本次新建数据（按 ID / 名称前缀），不动种子"""
    ids = ','.join(str(i) for i in CREATED['demand'] if i) or '0'
    psql(f"delete from ts_clue where demand_id in ({ids}) or clue_name like '冒烟W4%'")
    psql(f"delete from ts_match_log where demand_id in ({ids})")
    psql(f"delete from ts_solution_ref where demand_id in ({ids})")
    psql(f"delete from ts_visit_log where obj_type='DEMAND' and obj_id in ({ids})")
    psql(f"delete from ts_portal_consult where obj_type='DEMAND' and obj_id in ({ids})")
    psql(f"delete from ts_demand_claim where demand_id in ({ids})")
    psql(f"delete from ts_demand_follow where demand_id in ({ids})")
    psql(f"delete from ts_approve_log where biz_type='DEMAND_SHELF' and biz_id in (select shelf_id from ts_demand_shelf where demand_id in ({ids}))")
    psql(f"delete from ts_todo where (biz_type='DEMAND' and biz_id in ({ids})) or (biz_type='DEMAND_SHELF' and biz_id in (select shelf_id from ts_demand_shelf where demand_id in ({ids})))")
    psql(f"delete from ts_demand_shelf where demand_id in ({ids})")
    psql(f"delete from ts_attachment where biz_type='DEMAND' and biz_id in ({ids})")
    psql(f"delete from ts_demand where demand_id in ({ids}) or demand_name like '冒烟W4%'")
    kids = ','.join(str(i) for i in CREATED['knowledge'] if i) or '0'
    psql(f"delete from ts_visit_log where obj_type='KNOWLEDGE' and obj_id in ({kids})")
    psql(f"delete from ts_attachment where biz_type='KNOWLEDGE' and biz_id in ({kids})")
    psql(f"delete from ts_knowledge where knowledge_id in ({kids}) or title like '冒烟W4%'")
    psql("delete from ts_sensitive_view_log where remark like 'SMOKE_W4%'")
    # 跨冒烟污染还原：smoke_space_flow 审批通过会给申请负责人 1003(ts_manager1) 授 ts_admin(11) 且不回收，
    # 导致客户经理变全量权限、W4 部门隔离断言失效；种子中 1003/1004/1009/1010 仅有角色 13，此处还原
    psql("delete from sys_user_role where user_id in (1003,1004,1009,1010) and role_id in (11,12)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=os.environ.get('TS_BASE', 'http://localhost:8080'))
    ap.add_argument('--redis-pwd', default=os.environ.get('TS_REDIS_PASSWORD', 'CHANGE_ME_PASSWORD'))
    a = ap.parse_args()
    sfx = ''.join(random.choices(string.ascii_uppercase, k=4))

    print('== 1. 登录')
    cleanup()  # 先清上次残留 + 还原种子角色（须在登录前，Sa-Token 登录时缓存角色）
    m1 = Client(a.base, a.redis_pwd); m1.login('ts_manager1', 'admin123')   # 一部 客户经理
    m2 = Client(a.base, a.redis_pwd); m2.login('ts_manager2', 'admin123')   # 一部 客户经理（同部门他人）
    m3 = Client(a.base, a.redis_pwd); m3.login('ts_manager3', 'admin123')   # 二部 客户经理
    ld = Client(a.base, a.redis_pwd); ld.login('ts_leader', 'admin123')     # 一部 部门负责人
    adm = Client(a.base, a.redis_pwd); adm.login('ts_admin', 'admin123')    # 管理员
    ok('五个账号登录成功', all(c.token for c in (m1, m2, m3, ld, adm)))

    print('== 2. 需求库只读 / 数据权限')
    # R7 口径：F-17 默认排除已转线索（clue_id not null）；F-12 非全量范围只看「本人录入 / 本人认领」+「已发布(shelf ON/AUDITING) 的本部门归属 / 本部门认领 / 未分配待认领」
    PUB = "exists (select 1 from ts_demand_shelf s where s.demand_id=d.demand_id and s.shelf_status in ('ON','AUDITING'))"
    base_total = int(psql("select count(*) from ts_demand d where del_flag='0' and clue_id is null and (demand_status<>'DRAFT' or create_by=1001)"))
    base_uncl = int(psql("select count(*) from ts_demand d where del_flag='0' and clue_id is null and demand_status='UNCLAIMED'"))
    base_conv = int(psql("select count(*) from ts_demand d where del_flag='0' and clue_id is not null and (demand_status<>'DRAFT' or create_by=1001)"))
    base_dept1 = int(psql(f"select count(*) from ts_demand d where del_flag='0' and clue_id is null and (create_by=1003 or claim_user_id=1003 or (demand_status<>'DRAFT' and {PUB} and (owner_dept_id=201 or claim_dept_id=201 or (owner_dept_id is null and demand_status='UNCLAIMED'))))"))
    base_dept2 = int(psql(f"select count(*) from ts_demand d where del_flag='0' and clue_id is null and (create_by=1009 or claim_user_id=1009 or (demand_status<>'DRAFT' and {PUB} and (owner_dept_id=202 or claim_dept_id=202 or (owner_dept_id is null and demand_status='UNCLAIMED'))))"))
    r = adm.get('/trustspace/demand/list', pageNum=1, pageSize=10)
    ok('管理员需求库列表 total 与对账 SQL 一致（非草稿 + 本人草稿）', r.get('code') == 200 and r.get('total') == base_total, f"{r.get('total')} vs {base_total}")
    ok('列表手机号脱敏', all('****' in (x.get('contactPhone') or '****') for x in r.get('rows', [])), str([x.get('contactPhone') for x in r.get('rows', [])])[:120])
    r = adm.get('/trustspace/demand/list', pageNum=1, pageSize=10, demandStatusList='UNCLAIMED')
    ok('按状态过滤 UNCLAIMED 与对账一致', r.get('total') == base_uncl, f"{r.get('total')} vs {base_uncl}")
    r = adm.get('/trustspace/demand/list', pageNum=1, pageSize=10, keyword='XQ2026')
    ok('关键字匹配编号', r.get('total', 0) > 0, str(r)[:200])
    r = adm.get('/trustspace/demand/list', pageNum=1, pageSize=10, orderByColumn='urgency', isAsc='asc')
    ok('排序白名单列 urgency 可用', r.get('code') == 200, str(r)[:200])
    r = adm.get('/trustspace/demand/list', pageNum=1, pageSize=500)
    ok('pageSize 上限 100', r.get('code') == 200 and len(r.get('rows', [])) <= 100)
    r = adm.get('/trustspace/demand/stats')
    ok('统计卡 total/UNCLAIMED 与列表一致（F-17 排除已转化）', r.get('code') == 200 and r['data'].get('total') == base_total and r['data'].get('UNCLAIMED') == base_uncl, str(r)[:200])
    ok('统计卡 toClue = 已转化数', r['data'].get('toClue') == base_conv, f"{r['data'].get('toClue')} vs {base_conv}")
    r = adm.get('/trustspace/demand/list', pageNum=1, pageSize=100, converted='true')
    ok('F-17 converted=true 只看已转化且与对账一致', r.get('code') == 200 and r.get('total') == base_conv and all(x.get('clueId') for x in r.get('rows', [])), f"{r.get('total')} vs {base_conv}")
    r1 = m1.get('/trustspace/demand/list', pageNum=1, pageSize=100)
    r3 = m3.get('/trustspace/demand/list', pageNum=1, pageSize=100)
    ok('一部客户经理数据权限与对账一致（F-12 未发布仅本人）', r1.get('code') == 200 and r1.get('total') == base_dept1, f"{r1.get('total')} vs {base_dept1}")
    ok('二部客户经理数据权限与对账一致且 < 全量', r3.get('code') == 200 and r3.get('total') == base_dept2 and base_dept2 < base_total, f"{r3.get('total')} vs {base_dept2}")
    r3s = m3.get('/trustspace/demand/stats')
    ok('二部 stats total 与其列表一致', r3s.get('code') == 200 and r3s['data'].get('total') == base_dept2, str(r3s)[:200])
    d = adm.get('/trustspace/demand/110001')
    ok('详情含跟进记录 / 认领记录 / 最近匹配', d.get('code') == 200 and len(d['data'].get('follows') or []) >= 2
       and len(d['data'].get('claims') or []) >= 1 and d['data'].get('lastMatch') is not None, str(d)[:300])
    ok('详情 lastMatch.results 已解析', len((d['data'].get('lastMatch') or {}).get('results') or []) > 0)
    r = m3.get('/trustspace/demand/110001')
    ok('二部查看一部跟进中需求被拒', r.get('code') != 200, str(r)[:200])
    r = m1.get('/trustspace/demand/110001/contact')
    ok('认领人查看手机号明文（留痕）', r.get('code') == 200 and r.get('data', '').startswith('1') and '*' not in r.get('data', ''), str(r)[:200])

    def publish_and_approve(c, demand_id, desc='冒烟发布（R7 认领前置）'):
        """F-12：认领前置 —— 创建人发布到需求超市 → ts_admin 审核通过 → shelf ON；返回 shelf_id"""
        rr = c.post('/trustspace/demand/publish', {'demandId': demand_id, 'shelfDesc': desc, 'validUntil': '2027-06-30'})
        sid = rr.get('data')
        ok(f'[前置] 发布需求 {demand_id} 到需求超市', rr.get('code') == 200 and sid, str(rr)[:200])
        rr = adm.post('/trustspace/shelf/demand/approve', {'shelfId': sid, 'remark': f'冒烟通过 {demand_id}'})
        ok(f'[前置] ts_admin 审核通过 shelf {sid}', rr.get('code') == 200, str(rr)[:200])
        return sid

    print('== 3. 录入 → 发布 → 审核通过 → 待认领 → 认领（F-12 发布前置 / 部门约束 / 防重复）')
    body = {'demandName': f'冒烟W4采购需求{sfx}', 'proposerType': 'CUSTOMER', 'proposerName': '冒烟测试客户', 'industryCode': 'FIN',
            'demandType': 'PURCHASE', 'urgency': 'HIGH', 'expectedValue': 500000, 'budgetMin': 50000, 'budgetMax': 200000,
            'description': '用于自动化冒烟测试的需求，可随时删除。需要小微企业征信评分数据。', 'expectedDate': '2027-03-01',
            'tags': '小微企业,征信,风控', 'contactName': '冒烟联系人', 'contactPhone': '13900000001', 'spaceId': 1001}
    r = m1.post('/trustspace/demand/add', body)
    ok('一部录入需求', r.get('code') == 200 and r.get('data'), str(r)[:300])
    did = r.get('data')
    CREATED['demand'].append(did)
    d = m1.get(f'/trustspace/demand/{did}')['data']
    ok('编号 XQ 前缀 / 来源 STAFF / 状态 UNCLAIMED / 归属一部', d.get('demandNo', '').startswith('XQ') and d.get('demandSource') == 'STAFF'
       and d.get('demandStatus') == 'UNCLAIMED' and d.get('ownerDeptId') == 201, str(d)[:300])
    todos = ld.get('/trustspace/todo/list', endType='ECO', limit=50)
    ok('部门负责人收到待认领待办', any(t.get('bizId') == did and t.get('todoType') == 'DEMAND_CLAIM' for t in todos.get('data') or []), str(todos)[:200])
    # ---- F-12 负向：未发布需求（无 ON/AUDITING 上架记录）仅创建人可见；同部门他人 / 二部在 list / detail / market 三处都看不到
    r = m3.get('/trustspace/demand/list', pageNum=1, pageSize=100, keyword=body['demandName'])
    ok('F-12 二部需求库看不到一部未发布需求', r.get('code') == 200 and all(x['demandId'] != did for x in r.get('rows', [])), str(r.get('total')))
    r = m3.get(f'/trustspace/demand/{did}')
    ok('F-12 二部查看未发布需求详情被拒', r.get('code') != 200, str(r)[:200])
    r = m3.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='UNCLAIMED')
    ok('F-12 二部超市待认领不含一部未发布需求', r.get('code') == 200 and all(x['demandId'] != did for x in r.get('rows', [])), str(r.get('total')))
    r = m2.get('/trustspace/demand/list', pageNum=1, pageSize=100, keyword=body['demandName'])
    ok('F-12 同部门他人需求库看不到未发布需求', r.get('code') == 200 and all(x['demandId'] != did for x in r.get('rows', [])), str(r.get('total')))
    r = m2.get(f'/trustspace/demand/{did}')
    ok('F-12 同部门他人查看未发布需求详情被拒', r.get('code') != 200, str(r)[:200])
    r = m2.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='UNCLAIMED')
    ok('F-12 同部门他人超市待认领不含未发布需求', r.get('code') == 200 and all(x['demandId'] != did for x in r.get('rows', [])), str(r.get('total')))
    r = m1.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='UNCLAIMED')
    row = next((x for x in r.get('rows', []) if x['demandId'] == did), None)
    ok('创建人超市待认领可见该需求但 canClaim=false（未上架）', row is not None and row.get('canClaim') is False, str(row)[:200])
    r = m1.post('/trustspace/demand/claim', {'demandId': did})
    ok('F-12 未发布需求认领被拒（含创建人）', r.get('code') != 200 and '尚未发布' in (r.get('msg') or ''), str(r)[:200])
    # ---- 发布 → 审核中（AUDITING = 已发布，可见但仍不可认领）→ ts_admin 通过 → ON 可认领
    r = m1.post('/trustspace/demand/publish', {'demandId': did, 'shelfDesc': '冒烟发布（认领前置）', 'validUntil': '2027-06-30'})
    ok('创建人发布到需求超市', r.get('code') == 200 and r.get('data'), str(r)[:200])
    shelf_id = r.get('data')
    r = m2.get(f'/trustspace/demand/{did}')
    ok('AUDITING 后同部门他人可见详情', r.get('code') == 200 and r['data'].get('shelfStatus') == 'AUDITING', str(r)[:200])
    ok('F-13 AUDITING 详情 canPublish=false / canClaim=false', r['data'].get('canPublish') is False and r['data'].get('canClaim') is False, str(r)[:200])
    r = m2.post('/trustspace/demand/claim', {'demandId': did})
    ok('AUDITING（未审核通过）认领仍被拒', r.get('code') != 200, str(r)[:200])
    r = adm.post('/trustspace/shelf/demand/approve', {'shelfId': shelf_id, 'remark': '冒烟通过'})
    ok('ts_admin 审核通过 → shelf ON', r.get('code') == 200 and psql(f"select shelf_status from ts_demand_shelf where shelf_id={shelf_id}") == 'ON', str(r)[:200])
    r = m3.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='UNCLAIMED')
    ok('二部超市待认领不含一部需求', r.get('code') == 200 and all(x['demandId'] != did for x in r.get('rows', [])), str(r.get('total')))
    r = m1.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='UNCLAIMED')
    ok('一部超市待认领包含该需求且 canClaim=true', any(x['demandId'] == did and x.get('canClaim') is True for x in r.get('rows', [])), str(r.get('total')))
    r = m2.get('/trustspace/demand/list', pageNum=1, pageSize=100, keyword=body['demandName'])
    ok('发布后同部门他人需求库可见', any(x['demandId'] == did for x in r.get('rows', [])), str(r.get('total')))
    r = m3.post('/trustspace/demand/claim', {'demandId': did})
    ok('二部认领一部需求被拒', r.get('code') != 200, str(r)[:200])
    r = m1.post('/trustspace/demand/claim', {'demandId': did})
    ok('一部认领成功（shelf ON）', r.get('code') == 200, str(r)[:200])
    r = m2.post('/trustspace/demand/claim', {'demandId': did})
    ok('已认领后他人不可再认领', r.get('code') != 200, str(r)[:200])
    d = m1.get(f'/trustspace/demand/{did}')['data']
    ok('状态 FOLLOWING / 认领人赵强 / 认领记录 1 条', d.get('demandStatus') == 'FOLLOWING' and d.get('claimUserName') == '赵强' and len(d.get('claims') or []) == 1, str(d)[:300])
    r = m1.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='MINE')
    ok('我认领的页签包含该需求', any(x['demandId'] == did for x in r.get('rows', [])))
    todos = ld.get('/trustspace/todo/list', endType='ECO', limit=50)
    ok('认领后待办已办结', all(not (t.get('bizId') == did and t.get('status') == 'PENDING') for t in todos.get('data') or []))

    print('== 4. 跟进 / 匹配 / 转线索')
    r = m2.post('/trustspace/demand/follow', {'demandId': did, 'followType': 'PHONE', 'content': '非认领人跟进'})
    ok('非认领人跟进被拒', r.get('code') != 200, str(r)[:200])
    r = m1.post('/trustspace/demand/follow', {'demandId': did, 'followType': 'PHONE', 'content': '电话沟通需求细节', 'nextTime': '2026-12-20 10:00:00'})
    ok('认领人添加跟进', r.get('code') == 200, str(r)[:200])
    r = ld.post('/trustspace/demand/follow', {'demandId': did, 'followType': 'MEETING', 'content': '部门负责人参与会议'})
    ok('部门负责人可跟进', r.get('code') == 200, str(r)[:200])
    r = m1.post('/trustspace/demand/follow', {'demandId': did, 'followType': 'SYSTEM', 'content': '伪造系统记录'})
    ok('SYSTEM 跟进方式被拒', r.get('code') != 200, str(r)[:200])
    d = m1.get(f'/trustspace/demand/{did}')['data']
    ok('followCount=2 且 lastFollowTime 已更新', d.get('followCount') == 2 and d.get('lastFollowTime'), str(d.get('followCount')))
    ok('详情 canFollow=true（已发布 + 认领人）', d.get('canFollow') is True)
    ok('同部门他人详情 canFollow=false', m2.get(f'/trustspace/demand/{did}')['data'].get('canFollow') is False)
    r = m1.post(f'/trustspace/demand/{did}/match')
    ok('执行匹配', r.get('code') == 200 and r['data'].get('resultCount', 0) > 0, str(r)[:300])
    res = r['data'].get('results') or []
    ok('结果含 PRODUCT 与 PARTNER 两类', {x['objType'] for x in res} >= {'PRODUCT', 'PARTNER'}, str({x['objType'] for x in res}))
    ok('每类 ≤10 且含分数与理由', all(x.get('score', 0) > 0 and x.get('reasons') for x in res)
       and all(sum(1 for x in res if x['objType'] == t) <= 10 for t in ('PRODUCT', 'SOLUTION', 'PARTNER')))
    ok('行业一致项得分 ≥40', any('行业一致' in x['reasons'] and x['score'] >= 40 for x in res))
    ok('标签命中计分', any(any(rs.startswith('标签命中') for rs in x['reasons']) for x in res))
    ok('按分数降序', all(res[i]['score'] >= res[i + 1]['score'] for i in range(len(res) - 1) if res[i]['objType'] == res[i + 1]['objType']))
    h = m1.get(f'/trustspace/demand/{did}/match/history')
    ok('匹配历史写入 ts_match_log', h.get('code') == 200 and len(h['data']) == 1 and h['data'][0].get('matchUserName') == '赵强', str(h)[:200])
    r = m2.post('/trustspace/demand/toClue', {'demandId': did})
    ok('非认领人转线索被拒', r.get('code') != 200, str(r)[:200])
    # 认领人转线索移至第 10 节 ②（F-17：转化后需求退出默认列表 / 超市，需先完成第 5–10 节的超市链路）

    print('== 5. 发布到需求超市 / 撤回（第 3 节已 ON：先由 W1 下架 → 再次发布复用同一上架记录）')
    d = m1.get(f'/trustspace/demand/{did}')['data']
    ok('F-13 shelf ON 详情 canPublish=false / canWithdrawPublish=false', d.get('shelfStatus') == 'ON' and d.get('canPublish') is False and d.get('canWithdrawPublish') is False, str(d)[:200])
    r = m1.post('/trustspace/demand/publish', {'demandId': did})
    ok('已上架需求重复发布被拒', r.get('code') != 200, str(r)[:200])
    r = adm.put(f'/trustspace/shelf/demand/{shelf_id}/offline', reason='冒烟下架（为再次发布）')
    ok('W1 下架 → 可再次发布', r.get('code') == 200 and m1.get(f'/trustspace/demand/{did}')['data'].get('canPublish') is True, str(r)[:200])
    # F-12：下架后 = 未发布；跟进中需求仅创建人可跟进（本例创建人 = 认领人 m1），部门负责人不可
    r = ld.post('/trustspace/demand/follow', {'demandId': did, 'followType': 'PHONE', 'content': '未发布态负责人跟进'})
    ok('F-12 未发布态部门负责人跟进被拒', r.get('code') != 200 and '仅创建人' in (r.get('msg') or ''), str(r)[:200])
    r = m1.post('/trustspace/demand/follow', {'demandId': did, 'followType': 'PHONE', 'content': '未发布态创建人跟进'})
    ok('F-12 未发布态创建人可跟进', r.get('code') == 200, str(r)[:200])
    r = m1.post('/trustspace/demand/publish', {'demandId': did, 'shelfDesc': '冒烟发布', 'validUntil': '2027-06-30'})
    ok('发布到需求超市（复用同一上架记录）', r.get('code') == 200 and r.get('data') == shelf_id, str(r)[:300])
    d = m1.get(f'/trustspace/demand/{did}')['data']
    ok('shelfStatus=AUDITING / auditStatus=PENDING / canPublish=false', d.get('shelfStatus') == 'AUDITING' and d.get('shelfAuditStatus') == 'PENDING' and d.get('canPublish') is False, str(d)[:300])
    r = m1.post('/trustspace/demand/publish', {'demandId': did})
    ok('重复发布被拒', r.get('code') != 200, str(r)[:200])
    todos = adm.get('/trustspace/todo/list', endType='ECO', limit=50)
    ok('管理员收到 DEMAND_SHELF 待办', any(t.get('bizId') == shelf_id and t.get('todoType') == 'DEMAND_SHELF' and t.get('perms') == 'ts:shelfAudit:demandApprove'
                                             for t in todos.get('data') or []), str(todos)[:200])
    r = m2.put(f'/trustspace/demand/{did}/withdrawPublish')
    ok('非发布人撤回被拒', r.get('code') != 200, str(r)[:200])
    r = m1.put(f'/trustspace/demand/{did}/withdrawPublish')
    ok('发布人撤回', r.get('code') == 200, str(r)[:200])
    d = m1.get(f'/trustspace/demand/{did}')['data']
    ok('撤回后 shelfStatus=OFF 且 canPublish=true', d.get('shelfStatus') == 'OFF' and d.get('canPublish') is True, str(d)[:200])
    r = m1.post('/trustspace/demand/publish', {'demandId': did})
    ok('撤回后可再次发布（复用同一上架记录）', r.get('code') == 200 and r.get('data') == shelf_id, str(r)[:200])

    print('== 6. 释放 / 关闭 / 草稿 / 负向校验')
    body2 = dict(body, demandName=f'冒烟W4释放{sfx}', contactPhone='')
    did2 = m1.post('/trustspace/demand/add', body2).get('data')
    CREATED['demand'].append(did2)
    publish_and_approve(m1, did2)
    m1.post('/trustspace/demand/claim', {'demandId': did2})
    r = ld.post('/trustspace/demand/release', {'demandId': did2})
    ok('释放不填原因被拒', r.get('code') != 200, str(r)[:200])
    r = m3.post('/trustspace/demand/release', {'demandId': did2, 'reason': '越权'})
    ok('非认领人释放被拒', r.get('code') != 200, str(r)[:200])
    r = m1.post('/trustspace/demand/release', {'demandId': did2, 'reason': '工作调整'})
    if r.get('code') == 403:  # 客户经理无 release 按钮权限（按权限矩阵 ADMIN_LIKE|部门负责人），改由部门负责人释放
        r = ld.post('/trustspace/demand/release', {'demandId': did2, 'reason': '工作调整'})
    ok('认领人 / 部门负责人释放', r.get('code') == 200, str(r)[:200])
    d = m1.get(f'/trustspace/demand/{did2}')['data']
    ok('释放后回到 UNCLAIMED、认领人清空、认领记录含释放时间', d.get('demandStatus') == 'UNCLAIMED' and not d.get('claimUserId')
       and d['claims'][0].get('releaseTime'), str(d)[:300])
    r = m1.post('/trustspace/demand/toClue', {'demandId': did2})
    ok('待认领需求不可转线索', r.get('code') != 200, str(r)[:200])
    r = m1.post('/trustspace/demand/close', {'demandId': did2})
    ok('关闭不填原因被拒', r.get('code') != 200, str(r)[:200])
    r = m1.post('/trustspace/demand/close', {'demandId': did2, 'reason': '客户取消'})
    ok('关闭需求', r.get('code') == 200, str(r)[:200])
    r = m1.put('/trustspace/demand/edit', dict(body2, demandId=did2, demandName='改名'))
    ok('关闭后不可编辑', r.get('code') != 200, str(r)[:200])
    r = m1.post('/trustspace/demand/publish', {'demandId': did2})
    ok('关闭后不可发布', r.get('code') != 200, str(r)[:200])
    did3 = m1.post('/trustspace/demand/add', dict(body, demandName=f'冒烟W4草稿{sfx}', saveAsDraft=True)).get('data')
    CREATED['demand'].append(did3)
    d = m1.get(f'/trustspace/demand/{did3}')['data']
    ok('草稿状态 DRAFT', d.get('demandStatus') == 'DRAFT')
    r = adm.get('/trustspace/demand/list', pageNum=1, pageSize=100, demandStatusList='DRAFT')
    ok('他人草稿对管理员不可见', all(x['demandId'] != did3 for x in r.get('rows', [])))
    r = m1.post(f'/trustspace/demand/{did3}/match')
    ok('草稿不可匹配', r.get('code') != 200, str(r)[:200])
    r = m1.put('/trustspace/demand/edit', dict(body, demandId=did3, demandName=f'冒烟W4草稿提交{sfx}'))
    ok('草稿编辑提交 → UNCLAIMED', r.get('code') == 200 and m1.get(f'/trustspace/demand/{did3}')['data'].get('demandStatus') == 'UNCLAIMED', str(r)[:200])
    r = m1.delete(f'/trustspace/demand/{did3}')
    ok('非草稿不可删除', r.get('code') != 200, str(r)[:200])
    did4 = m1.post('/trustspace/demand/add', dict(body, demandName=f'冒烟W4删草稿{sfx}', saveAsDraft=True)).get('data')
    CREATED['demand'].append(did4)
    r = m2.delete(f'/trustspace/demand/{did4}')
    ok('他人不可删草稿', r.get('code') != 200, str(r)[:200])
    r = m1.delete(f'/trustspace/demand/{did4}')
    if r.get('code') == 403:  # 客户经理无 remove 按钮权限时由管理员删除
        r = adm.delete(f'/trustspace/demand/{did4}')
    ok('删除草稿', r.get('code') == 200, str(r)[:200])
    r = m1.post('/trustspace/demand/add', dict(body, industryCode='XXX'))
    ok('行业非法被拒', r.get('code') != 200, str(r)[:200])
    r = m1.post('/trustspace/demand/add', dict(body, budgetMin=300000, budgetMax=1000))
    ok('预算倒挂被拒', r.get('code') != 200, str(r)[:200])
    r = m1.post('/trustspace/demand/add', dict(body, contactPhone='12345'))
    ok('手机号格式被拒', r.get('code') != 200, str(r)[:200])
    r = m1.post('/trustspace/demand/add', dict(body, demandName='x'))
    ok('名称过短被拒', r.get('code') != 200, str(r)[:200])
    r = m1.post('/trustspace/demand/add', dict(body, demandType='BAD'))
    ok('需求类型非法被拒', r.get('code') != 200, str(r)[:200])

    print('== 7. P03 需求超市（tab 过滤 / 部门隔离 / 释放权限）')
    did5 = m1.post('/trustspace/demand/add', dict(body, demandName=f'冒烟W4超市{sfx}')).get('data')
    CREATED['demand'].append(did5)
    ok('F-12 未发布需求创建人认领被拒', m1.post('/trustspace/demand/claim', {'demandId': did5}).get('code') != 200)
    shelf5 = publish_and_approve(m1, did5)
    r = m1.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='UNCLAIMED')
    ok('一部待认领页签仅含 owner_dept=201', r.get('code') == 200 and all(x.get('ownerDeptId') == 201 for x in r.get('rows', [])) and any(x['demandId'] == did5 for x in r['rows']), str(r.get('total')))
    r = m3.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='UNCLAIMED')
    ok('二部待认领页签仅含 owner_dept=202', r.get('code') == 200 and all(x.get('ownerDeptId') == 202 for x in r.get('rows', [])), str(r.get('total')))
    r = adm.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='UNCLAIMED')
    ok('管理员待认领页签含全部部门', r.get('code') == 200 and len({x.get('ownerDeptId') for x in r.get('rows', [])}) >= 2, str(r.get('total')))
    ok('待认领行 canClaim=true', any(x['demandId'] == did5 and x.get('canClaim') for x in m1.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='UNCLAIMED')['rows']))
    m2.post('/trustspace/demand/claim', {'demandId': did5})
    r = m1.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='CLAIMED')
    ok('已认领页签含本部门他人认领', any(x['demandId'] == did5 and x.get('claimUserName') == '孙丽' for x in r.get('rows', [])))
    r = m1.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='MINE')
    ok('我认领的页签不含他人认领', all(x['demandId'] != did5 for x in r.get('rows', [])))
    r = m1.post('/trustspace/demand/release', {'demandId': did5, 'reason': '越权释放'})
    ok('ts_manager1 释放 ts_manager2 认领被拒', r.get('code') != 200, str(r)[:200])
    r = m2.post('/trustspace/demand/release', {'demandId': did5, 'reason': '本人释放'})
    ok('ts_manager2 释放自己认领成功', r.get('code') == 200, str(r)[:200])
    ok('释放后回到待认领页签', any(x['demandId'] == did5 for x in m1.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='UNCLAIMED')['rows']))
    r = m1.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='BOGUS')
    ok('非法 tab 回落为待认领', r.get('code') == 200 and all(x.get('demandStatus') == 'UNCLAIMED' for x in r.get('rows', [])))
    # F-12：创建人 ≠ 认领人时的未发布跟进权：m2 再认领 → W1 下架（未发布）→ 创建人 m1 可跟进、认领人 m2 不可；重新上架后恢复认领人可跟进
    # claim 带 @RepeatSubmit：同账号同体短时重复会被拦，这里带 reason 区分请求体
    r = m2.post('/trustspace/demand/claim', {'demandId': did5, 'reason': '冒烟二次认领'})
    ok('ts_manager2 再次认领', r.get('code') == 200, str(r)[:200])
    ok('W1 下架（制造未发布态）', adm.put(f'/trustspace/shelf/demand/{shelf5}/offline', reason='冒烟下架').get('code') == 200)
    d1 = m1.get(f'/trustspace/demand/{did5}')['data']
    d2 = m2.get(f'/trustspace/demand/{did5}')['data']
    ok('F-12 未发布：创建人 canFollow=true / 认领人 canFollow=false', d1.get('canFollow') is True and d2.get('canFollow') is False, f"{d1.get('canFollow')} {d2.get('canFollow')}")
    r = m2.post('/trustspace/demand/follow', {'demandId': did5, 'followType': 'PHONE', 'content': '认领人在未发布态跟进'})
    ok('F-12 未发布：认领人跟进被拒', r.get('code') != 200, str(r)[:200])
    r = m1.post('/trustspace/demand/follow', {'demandId': did5, 'followType': 'PHONE', 'content': '创建人在未发布态跟进'})
    ok('F-12 未发布：创建人跟进成功', r.get('code') == 200, str(r)[:200])
    r = m3.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='CLAIMED')
    ok('F-12 未发布跟进中需求对二部超市已认领页签不可见', all(x['demandId'] != did5 for x in r.get('rows', [])))
    r = ld.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='CLAIMED')
    ok('F-12 未发布跟进中需求对同部门非本人（负责人）超市已认领页签不可见', all(x['demandId'] != did5 for x in r.get('rows', [])))

    print('== 8. P06 能力资源库（只读 + 留痕）')
    cap_all = int(psql("select count(*) from ts_capability where del_flag='0' and status='0'"))
    cap_partner = int(psql("select count(*) from ts_capability where del_flag='0' and status='0' and cap_source='PARTNER'"))
    r = m1.get('/trustspace/capability/query/list', pageNum=1, pageSize=100)
    ok('能力列表默认仅启用，与对账一致', r.get('code') == 200 and r.get('total') == cap_all, f"{r.get('total')} vs {cap_all}")
    ok('列表手机号脱敏', all('****' in (x.get('contactPhone') or '****') for x in r.get('rows', [])))
    r = m1.get('/trustspace/capability/query/list', pageNum=1, pageSize=100, capSource='PARTNER')
    ok('按来源 PARTNER 过滤并带伙伴名称', r.get('total') == cap_partner and all(x.get('partnerName') for x in r.get('rows', [])), f"{r.get('total')} vs {cap_partner}")
    r = m1.get('/trustspace/capability/query/list', pageNum=1, pageSize=100, activeOnly='false')
    ok('activeOnly=false 含停用', r.get('total', 0) > cap_all)
    tags = m1.get('/trustspace/capability/query/sceneTags')
    ok('场景标签云非空且含计数', tags.get('code') == 200 and tags['data'] and tags['data'][0].get('count'), str(tags)[:200])
    t0 = tags['data'][0]['tag']
    r = m1.get('/trustspace/capability/query/list', pageNum=1, pageSize=100, sceneTags=t0)
    ok(f'按场景标签「{t0}」过滤全部命中', r.get('total', 0) > 0 and all(t0 in (x.get('sceneTags') or '') for x in r.get('rows', [])))
    r = m1.get('/trustspace/capability/query/list', pageNum=1, pageSize=100, capabilityTypes='REGISTER,EVALUATE')
    ok('按能力类型多选过滤', r.get('total', 0) > 0 and all(x['capabilityType'] in ('REGISTER', 'EVALUATE') for x in r.get('rows', [])))
    cid = 96001
    d = m1.get(f'/trustspace/capability/query/{cid}')
    ok('能力详情含提供人列表', d.get('code') == 200 and len(d['data'].get('providers') or []) > 0, str(d)[:200])
    before = int(psql(f"select count(*) from ts_sensitive_view_log where obj_type='CAPABILITY' and obj_id={cid} and action='VIEW_PLAIN'"))
    r = m1.get(f'/trustspace/capability/query/{cid}/contact')
    after_cnt = int(psql(f"select count(*) from ts_sensitive_view_log where obj_type='CAPABILITY' and obj_id={cid} and action='VIEW_PLAIN'"))
    ok('联系方式明文且留痕 +1', r.get('code') == 200 and '*' not in r.get('data', '*') and after_cnt == before + 1, f"{r.get('data')} log {before}->{after_cnt}")
    psql(f"delete from ts_sensitive_view_log where obj_type='CAPABILITY' and obj_id={cid} and user_id=1003 and view_time > now() - interval '1 minute'")
    r = m1.get('/trustspace/capability/query/99999999')
    ok('不存在的能力报错', r.get('code') != 200)

    print('== 9. P07 知识体系（树 / 发布 / 置顶 ≤3 / 阅读量）')
    tree = m1.get('/trustspace/knowledge/tree')
    ok('知识树固定 9 栏目', tree.get('code') == 200 and len(tree['data']) == 9 and tree['data'][7]['columnCode'] == 'POLICY', str(tree)[:200])
    top_now = int(psql("select count(*) from ts_knowledge where del_flag='0' and top_flag='1'"))
    ok('树置顶计数与库一致', sum(n['topCount'] for n in tree['data']) == top_now)
    rich = ('<h2>要点</h2><p>正文内容<script>alert(1)</script><a href="#" onclick="x()">链接</a></p>'
            '<img src="https://example.com/a.png" alt="图" /><table><tr><td>单元格</td></tr></table>'
            '<p><a href="javascript:alert(2)">坏链</a><iframe src="https://x"></iframe></p>')
    kb = {'columnCode': 'POLICY', 'title': f'冒烟W4政策解读{sfx}', 'summary': '冒烟摘要', 'content': rich,
          'source': '冒烟来源', 'effectiveDate': '2026-12-01', 'tags': '政策,解读'}
    r = m1.post('/trustspace/knowledge/add', kb)
    ok('发布知识', r.get('code') == 200 and r.get('data'), str(r)[:200])
    kid = r.get('data')
    CREATED['knowledge'].append(kid)
    d = m1.get(f'/trustspace/knowledge/{kid}', preview='true')['data']
    c = d['content']
    ok('后端 sanitize 剥离 <script> / on*= / javascript: / <iframe>', '<script' not in c and 'onclick' not in c and 'javascript:' not in c and '<iframe' not in c, c[:200])
    # application.yml xss.excludeUrls 已放行 /trustspace/knowledge/*（架构师 R3 处理）：常规富文本标签必须保留
    ok('富文本 <h2>/<img>/<table> 保留（XSS excludeUrls 生效）', '<h2>' in c and '<img' in c and '<table>' in c, c[:200])
    ok('默认直接 PUBLISHED / columnName 回填', d['publishStatus'] == 'PUBLISHED' and d['columnName'] == '政策法规')
    rc0 = d['readCount']
    m2.get(f'/trustspace/knowledge/{kid}')
    m3.get(f'/trustspace/knowledge/{kid}')
    d = m1.get(f'/trustspace/knowledge/{kid}', preview='true')['data']
    vl = int(psql(f"select count(*) from ts_visit_log where obj_type='KNOWLEDGE' and obj_id={kid}"))
    ok('阅读量 +2 且 ts_visit_log 写 2 条', d['readCount'] == rc0 + 2 and vl == 2, f"read {rc0}->{d['readCount']} visit {vl}")
    r = m1.post('/trustspace/knowledge/add', dict(kb, title=f'冒烟W4草稿{sfx}', saveAsDraft=True))
    kid2 = r.get('data')
    CREATED['knowledge'].append(kid2)
    r = m3.get(f'/trustspace/knowledge/{kid2}')
    ok('他人草稿不可见', r.get('code') != 200, str(r)[:200])

    print('== 9b. 知识门户匿名只读 /trustspace/knowledge/public/**（契约冻结，W2 接入）')
    anon = Client(a.base, a.redis_pwd)  # 不登录
    r = anon.get('/trustspace/knowledge/public/list', spaceId=1001, category='POLICY', limit=5)
    rows = r.get('data') or []
    ok('匿名 public/list 200 且 ≤limit', r.get('code') == 200 and 0 < len(rows) <= 5, str(r)[:200])
    ok('public/list 仅 POLICY、不含正文、字段 id/title/category/publishTime/summary', all(x.get('category') == 'POLICY' and not x.get('content') and x.get('id') and x.get('title') is not None and 'publishTime' in x and 'summary' in x for x in rows), str(rows[:1])[:300])
    ok('public/list 含刚发布的知识、不含草稿', any(x['id'] == kid for x in (anon.get('/trustspace/knowledge/public/list', category='POLICY', limit=20).get('data') or []))
       and all(x['id'] != kid2 for x in (anon.get('/trustspace/knowledge/public/list', limit=20).get('data') or [])))
    r = anon.get('/trustspace/knowledge/public/list', limit=100)
    ok('public/list limit 上限 20', r.get('code') == 200 and len(r.get('data') or []) <= 20, str(len(r.get('data') or [])))
    r = anon.get('/trustspace/knowledge/public/list', category='BAD')
    ok('public/list 栏目非法被拒', r.get('code') != 200, str(r)[:200])
    rc_pub = int(psql(f"select read_count from ts_knowledge where knowledge_id={kid}"))
    vl_pub = int(psql(f"select count(*) from ts_visit_log where obj_type='KNOWLEDGE' and obj_id={kid}"))
    r = anon.get(f'/trustspace/knowledge/public/{kid}', spaceId=1001)
    ok('匿名 public/{id} 返回正文', r.get('code') == 200 and '<h2>' in (r.get('data') or {}).get('content', ''), str(r)[:200])
    ok('public/{id} 阅读量 +1 且 ts_visit_log(space 1001) +1', int(psql(f"select read_count from ts_knowledge where knowledge_id={kid}")) == rc_pub + 1
       and int(psql(f"select count(*) from ts_visit_log where obj_type='KNOWLEDGE' and obj_id={kid} and space_id=1001")) >= 1
       and int(psql(f"select count(*) from ts_visit_log where obj_type='KNOWLEDGE' and obj_id={kid}")) == vl_pub + 1)
    r = anon.get(f'/trustspace/knowledge/public/{kid2}')
    ok('public/{id} 草稿不可见', r.get('code') != 200, str(r)[:200])
    r = anon.get('/trustspace/knowledge/list', pageNum=1, pageSize=1)
    ok('匿名访问管理端 /knowledge/list 被拒', r.get('code') != 200, str(r)[:200])
    r = m3.get('/trustspace/knowledge/list', pageNum=1, pageSize=100, columnCode='POLICY')
    ok('列表不含他人草稿且不返回 content', all(x['knowledgeId'] != kid2 and not x.get('content') for x in r.get('rows', [])))
    r = m1.put(f'/trustspace/knowledge/{kid2}/top')
    ok('草稿不可置顶', r.get('code') != 200, str(r)[:200])
    r = m1.put(f'/trustspace/knowledge/{kid2}/publish')
    ok('发布草稿', r.get('code') == 200)
    # 置顶 ≤3（与种子置顶数无关）：先把置顶调到恰好 3 → 再置顶应被拦截 → 取消 1 条 → 置顶成功 → 还原
    top_ids = [x for x in psql("select knowledge_id from ts_knowledge where del_flag='0' and top_flag='1' order by knowledge_id").split('\n') if x]
    extra, removed = [], []
    while len(top_ids) - len(removed) + len(extra) < 3:
        cand = psql(f"select knowledge_id from ts_knowledge where del_flag='0' and top_flag='0' and publish_status='PUBLISHED' and knowledge_id not in ({kid},{kid2}) order by knowledge_id limit 1")
        adm.put(f'/trustspace/knowledge/{cand}/top')
        extra.append(cand)
    while len(top_ids) - len(removed) + len(extra) > 3:
        psql(f"update ts_knowledge set top_flag='0' where knowledge_id={top_ids[len(removed)]}")
        removed.append(top_ids[len(removed)])
    ok('置顶数已调整为 3', int(psql("select count(*) from ts_knowledge where del_flag='0' and top_flag='1'")) == 3)
    r = adm.put(f'/trustspace/knowledge/{kid}/top')
    ok('置顶超过 3 条被拦截', r.get('code') != 200 and '上限' in r.get('msg', ''), str(r)[:200])
    cur_tops = [x for x in psql("select knowledge_id from ts_knowledge where del_flag='0' and top_flag='1' order by knowledge_id").split('\n') if x]
    victim = cur_tops[0]
    r = adm.put(f'/trustspace/knowledge/{victim}/top', top='false')
    ok('取消一条置顶', r.get('code') == 200, str(r)[:200])
    r = adm.put(f'/trustspace/knowledge/{kid}/top')
    ok('腾出名额后置顶成功', r.get('code') == 200, str(r)[:200])
    top = adm.get('/trustspace/knowledge/top')
    ok('置顶列表 ≤3 且含新置顶', top.get('code') == 200 and len(top['data']) <= 3 and any(x['knowledgeId'] == kid for x in top['data']))
    # 还原置顶到脚本开始前的状态
    adm.put(f'/trustspace/knowledge/{kid}/top', top='false')
    for e in extra:
        psql(f"update ts_knowledge set top_flag='0' where knowledge_id={e}")
    for v in [victim] + removed:
        psql(f"update ts_knowledge set top_flag='1' where knowledge_id={v}")
    ok('置顶还原', int(psql("select count(*) from ts_knowledge where del_flag='0' and top_flag='1'")) == top_now)
    r = m3.put('/trustspace/knowledge/edit', dict(kb, knowledgeId=kid, title='他人改'))
    ok('非发布人不可编辑', r.get('code') != 200, str(r)[:200])
    r = m1.put('/trustspace/knowledge/edit', dict(kb, knowledgeId=kid, title=f'冒烟W4政策解读改{sfx}', content=rich.replace('要点', '要点改')))
    d = m1.get(f'/trustspace/knowledge/{kid}', preview='true')['data']
    ok('发布人编辑', r.get('code') == 200 and d['title'].endswith(f'改{sfx}'))
    ok('编辑后富文本标签保留且脚本仍被剥离', '<h2>要点改</h2>' in d['content'] and '<table>' in d['content'] and '<script' not in d['content'] and 'onclick' not in d['content'], d['content'][:200])
    r = m1.post('/trustspace/knowledge/add', dict(kb, columnCode='BAD'))
    ok('栏目非法被拒', r.get('code') != 200)
    r = m1.post('/trustspace/knowledge/add', dict(kb, content='<p> </p>'))
    ok('空正文被拒', r.get('code') != 200)
    r = m3.delete(f'/trustspace/knowledge/{kid}')
    ok('非发布人不可删除', r.get('code') != 200)
    r = adm.delete(f'/trustspace/knowledge/{kid2}')
    ok('管理员删除', r.get('code') == 200)

    print('== 10. 跨包集成（W1 上架审核 → 门户 / 驳回 → 重新发布；W5 线索；W3 方案引用）')
    # ① did 在第 5 节已重新发布（AUDITING / 同一 shelf_id）。先驳回 → P03/P02 显示驳回原因并可重新发布 → 审核通过 → shelf ON → 门户可见
    r = adm.post('/trustspace/shelf/demand/reject', {'shelfId': shelf_id})
    ok('W1 驳回不填意见被拒', r.get('code') != 200, str(r)[:200])
    r = adm.post('/trustspace/shelf/demand/reject', {'shelfId': shelf_id, 'remark': '冒烟驳回：说明不完整'})
    ok('W1 驳回需求上架', r.get('code') == 200, str(r)[:200])
    d = m1.get(f'/trustspace/demand/{did}')['data']
    ok('驳回后 P02 详情 shelfAuditStatus=REJECTED / OFF / 显示驳回原因 / canPublish', d.get('shelfAuditStatus') == 'REJECTED' and d.get('shelfStatus') == 'OFF'
       and '冒烟驳回' in (d.get('shelfAuditRemark') or '') and d.get('canPublish') is True, str(d)[:300])
    r = m1.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='MINE')
    row = next((x for x in r.get('rows', []) if x['demandId'] == did), None)
    ok('P03「我认领的」卡片带驳回原因', row is not None and row.get('shelfAuditStatus') == 'REJECTED' and '冒烟驳回' in (row.get('shelfAuditRemark') or ''), str(row)[:300])
    anon = Client(a.base, a.redis_pwd)
    r = anon.get('/trustspace/portal/fin/demand', pageNum=1, pageSize=100)
    ok('驳回态门户需求大厅不可见', r.get('code') == 200 and all(x.get('demandId') != did for x in r.get('rows', [])), str(r.get('total')))
    r = m1.post('/trustspace/demand/publish', {'demandId': did, 'shelfDesc': '冒烟重新发布（已补充说明）'})
    ok('驳回后重新发布复用同一 shelf 记录', r.get('code') == 200 and r.get('data') == shelf_id, str(r)[:200])
    ok('重新发布后审核字段清空（audit_status=PENDING / remark 空 / AUDITING）',
       psql(f"select audit_status||'|'||coalesce(audit_remark,'')||'|'||shelf_status||'|'||coalesce(audit_user_id::text,'') from ts_demand_shelf where shelf_id={shelf_id}") == 'PENDING||AUDITING|')
    r = m1.post('/trustspace/shelf/demand/approve', {'shelfId': shelf_id})
    ok('客户经理无权审核上架', r.get('code') != 200, str(r)[:200])
    # approve 带 @RepeatSubmit：第 3 节已用同 shelfId 通过一次，这里 remark 区分请求体
    r = adm.post('/trustspace/shelf/demand/approve', {'shelfId': shelf_id, 'remark': '冒烟通过（驳回后重新发布）'})
    ok('W1 审核通过需求上架', r.get('code') == 200, str(r)[:200])
    ok('ts_demand_shelf ON + publish_time', psql(f"select shelf_status||'|'||audit_status||'|'||(publish_time is not null) from ts_demand_shelf where shelf_id={shelf_id}") in ('ON|APPROVED|t', 'ON|APPROVED|true'))
    d = m1.get(f'/trustspace/demand/{did}')['data']
    ok('P02 详情 shelfStatus=ON 且不可再发布 / 不可撤回', d.get('shelfStatus') == 'ON' and d.get('canPublish') is False and d.get('canWithdrawPublish') is False, str(d)[:300])
    r = anon.get('/trustspace/portal/fin/demand', pageNum=1, pageSize=100)
    ok('W2 门户需求大厅（匿名）可见已上架需求', r.get('code') == 200 and any(x.get('demandId') == did for x in r.get('rows', [])), str(r.get('total')))
    r = anon.get(f'/trustspace/portal/fin/demand/{did}')
    ok('门户需求详情联系人脱敏', r.get('code') == 200 and '****' in (r['data'].get('contactPhone') or '****'), str(r)[:200])
    r = adm.put(f'/trustspace/shelf/demand/{shelf_id}/offline', reason='冒烟下架')
    ok('W1 下架', r.get('code') == 200, str(r)[:200])
    d = m1.get(f'/trustspace/demand/{did}')['data']
    ok('下架后 P02 可再次发布', d.get('shelfStatus') == 'OFF' and d.get('canPublish') is True, str(d)[:200])
    # ② 转线索（自第 4 节移至此：F-17 转化后需求退出默认列表 / 超市）：ts_clue 存在 + clue_id 回填 + W5 线索列表可见并带 demandId
    r = m1.post('/trustspace/demand/toClue', {'demandId': did, 'clueLevel': 'B', 'contactTitle': '采购总监'})
    ok('认领人转线索', r.get('code') == 200 and r.get('data'), str(r)[:300])
    clue_id = r.get('data')
    d = m1.get(f'/trustspace/demand/{did}')['data']
    ok('clue_id 回填 + clueNo XS 前缀', d.get('clueId') == clue_id and (d.get('clueNo') or '').startswith('XS'), str(d.get('clueNo')))
    ok('转线索后 canToClue=false', d.get('canToClue') is False)
    r = m1.post('/trustspace/demand/toClue', {'demandId': did})
    ok('重复转线索被拒', r.get('code') != 200, str(r)[:200])
    r = m1.get('/trustspace/demand/list', pageNum=1, pageSize=100, keyword=f'冒烟W4采购需求{sfx}')
    ok('F-17 已转化需求不在需求库默认列表', r.get('code') == 200 and all(x['demandId'] != did for x in r.get('rows', [])), str(r.get('total')))
    r = adm.get('/trustspace/demand/list', pageNum=1, pageSize=100, keyword=f'冒烟W4采购需求{sfx}')
    ok('F-17 管理员默认列表同样排除', r.get('code') == 200 and all(x['demandId'] != did for x in r.get('rows', [])), str(r.get('total')))
    r = m1.get('/trustspace/demand/list', pageNum=1, pageSize=100, keyword=f'冒烟W4采购需求{sfx}', converted='true')
    ok('F-17 converted=true 可见且带 clueNo', any(x['demandId'] == did and (x.get('clueNo') or '').startswith('XS') for x in r.get('rows', [])), str(r.get('total')))
    for tb in ('UNCLAIMED', 'CLAIMED', 'MINE'):
        r = m1.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab=tb)
        ok(f'F-17 需求超市 {tb} 页签排除已转化需求', r.get('code') == 200 and all(x['demandId'] != did for x in r.get('rows', [])), str(r.get('total')))
    st = m1.get('/trustspace/demand/stats')['data']
    lst = m1.get('/trustspace/demand/list', pageNum=1, pageSize=1)
    ok('F-17 stats total 与默认列表 total 一致', st.get('total') == lst.get('total'), f"{st.get('total')} vs {lst.get('total')}")
    ok('W5 ts_clue 存在且 demand_id 回填', psql(f"select count(*) from ts_clue where clue_id={clue_id} and demand_id={did}") == '1')
    ok('ts_demand.clue_id 回填', psql(f"select clue_id from ts_demand where demand_id={did}") == str(clue_id))
    r = m1.get('/trustspace/clue/list', pageNum=1, pageSize=100, keyword='冒烟W4')
    crow = next((x for x in r.get('rows', []) if str(x.get('clueId')) == str(clue_id)), None)
    ok('W5 P08 线索列表可见该线索且 demandId 指向需求', r.get('code') == 200 and crow is not None and str(crow.get('demandId')) == str(did), str(r)[:300])
    ok('线索来源按提出方映射（CUSTOMER→OTHER / PARTNER→PARTNER / 门户→WEBSITE）', crow is not None and crow.get('clueSource') in ('OTHER', 'PARTNER', 'WEBSITE'), str(crow and crow.get('clueSource')))
    # ③ 方案引用：POST /trustspace/reslib/solution/{id}/reference?demandId → P02 详情 refSolutions
    sol = psql("select solution_id from ts_solution where del_flag='0' and publish_status='PUBLISHED' order by solution_id limit 1")
    d = m1.get(f'/trustspace/demand/{did}')['data']
    ref0 = len(d.get('refSolutions') or [])
    r = m1.post(f'/trustspace/reslib/solution/{sol}/reference', demandId=did)
    ok('W3 引用方案到需求', r.get('code') == 200 and r.get('data'), str(r)[:200])
    d = m1.get(f'/trustspace/demand/{did}')['data']
    rs = d.get('refSolutions') or []
    ok('P02 详情 refSolutions +1 且含方案名 / 引用人 / 引用时间', len(rs) == ref0 + 1 and str(rs[0].get('solutionId')) == sol and rs[0].get('solutionName') and rs[0].get('refUserName') and rs[0].get('refTime'), str(rs)[:300])
    r = m1.get('/trustspace/demand/list', pageNum=1, pageSize=100, keyword=f'冒烟W4采购需求{sfx}', converted='true')
    ok('列表接口不带 refSolutions（仅详情）', r.get('code') == 200 and r.get('total', 0) >= 1 and all(x.get('refSolutions') is None for x in r.get('rows', [])))
    draft_sol = psql("select solution_id from ts_solution where del_flag='0' and publish_status<>'PUBLISHED' order by solution_id limit 1")
    if draft_sol:
        r = m1.post(f'/trustspace/reslib/solution/{draft_sol}/reference', demandId=did)
        ok('未发布方案不可引用', r.get('code') != 200, str(r)[:200])

    cleanup()
    left = psql("select count(*) from ts_demand where demand_name like '冒烟W4%'") + psql("select count(*) from ts_knowledge where title like '冒烟W4%'")
    ok('末尾清理：冒烟数据已删除', left == '00', left)
    ok('末尾清理：需求总数回到基线', int(psql("select count(*) from ts_demand where del_flag='0' and clue_id is null and (demand_status<>'DRAFT' or create_by=1001)")) == base_total)

    print(f'\n== 结果：PASS={base.PASS} FAIL={base.FAIL}')
    sys.exit(1 if base.FAIL else 0)


if __name__ == '__main__':
    main()
