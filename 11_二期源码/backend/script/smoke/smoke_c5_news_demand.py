#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — 阶段 C.5 接口冒烟（F-3 子空间新闻 / F-15 门户发布需求）

用途：
  复用 smoke_space_flow.Client（RSA/AES 加密登录 + 验证码直读 Redis），覆盖：
    1. 子空间新闻（管理端 /trustspace/space/news）：新增草稿 → 门户不可见 → 发布 → 门户列表/置顶/详情可见、阅读量 +1、
       visit log NEWS → 置顶上限 3 → 编辑 → 下线 → 门户不可见 → 删除；客户经理(ts_manager1)无 ts:spaceNews:add 被拒；
       无权限空间 checkAccess 被拒（ts_manager1 不是 1002 空间成员时）
    2. 门户发布需求（/trustspace/portal/{slug}/demand）：匿名 401 → ts_portal 登录发布 → ts_demand source=PORTAL +
       publish_user_id → ts_demand_shelf AUDITING → ts_admin 收到 DEMAND_SHELF 待办（P07 队列）→ GET /mine 可见且带 shelfStatus
用法：python3 smoke_c5_news_demand.py [--base http://localhost:8080] [--redis-pwd CHANGE_ME_PASSWORD]
说明：计数断言为相对断言；脚本末尾用 psql 清理本次新建的新闻 / 需求 / 上架 / 待办 / 访问日志，可重复运行。

版本：v1.0.0   创建：架构师（阶段 C.5）   日期：2026-12-13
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

import requests  # noqa: E402


def psql(sql):
    env = dict(os.environ, PGPASSWORD=os.environ.get('TS_DB_PASSWORD', 'CHANGE_ME_PASSWORD'))
    r = subprocess.run(['psql', '-h', os.environ.get('TS_DB_HOST', 'localhost'), '-U', os.environ.get('TS_DB_USER', 'trustspace'),
                        '-d', os.environ.get('TS_DB_NAME', 'trustspace'), '-tAc', sql], capture_output=True, text=True, env=env)
    return r.stdout.strip()


def cleanup():
    psql("delete from ts_visit_log where obj_type='NEWS' and obj_id in (select news_id from ts_space_news where title like '冒烟C5%')")
    psql("delete from ts_space_news where title like '冒烟C5%'")
    ids = psql("select coalesce(string_agg(demand_id::text, ','), '0') from ts_demand where demand_name like '冒烟C5%'")
    psql(f"delete from ts_approve_log where biz_type='DEMAND_SHELF' and biz_id in (select shelf_id from ts_demand_shelf where demand_id in ({ids}))")
    psql(f"delete from ts_todo where (biz_type='DEMAND' and biz_id in ({ids})) or (biz_type='DEMAND_SHELF' and biz_id in (select shelf_id from ts_demand_shelf where demand_id in ({ids})))")
    psql(f"delete from ts_demand_shelf where demand_id in ({ids})")
    psql(f"delete from ts_demand where demand_id in ({ids})")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=os.environ.get('TS_BASE', 'http://localhost:8080'))
    ap.add_argument('--redis-pwd', default=os.environ.get('TS_REDIS_PASSWORD', 'CHANGE_ME_PASSWORD'))
    a = ap.parse_args()
    sfx = ''.join(random.choices(string.ascii_uppercase, k=4))
    cleanup()

    print('== 1. 登录')
    adm = Client(a.base, a.redis_pwd); adm.login('ts_admin', 'admin123')
    m1 = Client(a.base, a.redis_pwd); m1.login('ts_manager1', 'admin123')
    portal = Client(a.base, a.redis_pwd); portal.login('ts_portal', 'admin123')
    anon = Client(a.base, a.redis_pwd)
    ok('三个账号登录成功', all(c.token for c in (adm, m1, portal)))
    slug = psql("select space_code from ts_space where space_id=1001")
    ok('空间 1001 slug 可用', bool(slug), slug)

    print('== 2. F-3 子空间新闻：管理端 CRUD + 门户可见性')
    base_portal = anon.get(f'/trustspace/portal/{slug}/news', pageNum=1, pageSize=10)
    ok('门户新闻列表匿名可访问', base_portal.get('code') == 200, str(base_portal)[:200])
    base_total = base_portal.get('total', 0)
    body = {'spaceId': 1001, 'title': f'冒烟C5新闻{sfx}', 'summary': '冒烟摘要', 'source': '冒烟来源',
            'content': '<p>正文<b>加粗</b></p><script>alert(1)</script>', 'saveAsDraft': True}
    r = m1.post('/trustspace/space/news', body)
    ok('客户经理无 ts:spaceNews:add 被拒', r.get('code') != 200, str(r)[:200])
    r = adm.post('/trustspace/space/news', body)
    ok('管理员新增草稿', r.get('code') == 200 and r.get('data'), str(r)[:300])
    nid = r.get('data')
    row = psql(f"select publish_status||'|'||coalesce(author,'')||'|'||content from ts_space_news where news_id={nid}")
    ok('草稿 DRAFT / 作者默认登录昵称 / content 已去 script', row.startswith('DRAFT|李明|') and '<script' not in row, row[:200])
    r = anon.get(f'/trustspace/portal/{slug}/news', pageNum=1, pageSize=10)
    ok('草稿门户不可见', r.get('total', 0) == base_total, str(r.get('total')))
    r = anon.get(f'/trustspace/portal/{slug}/news/{nid}')
    ok('草稿门户详情不可见', r.get('code') != 200, str(r)[:200])
    r = adm.get('/trustspace/space/news/list', spaceId=1001, pageNum=1, pageSize=10, keyword=f'冒烟C5新闻{sfx}')
    ok('管理端列表按 keyword 命中草稿', r.get('code') == 200 and r.get('total') == 1 and r['rows'][0].get('spaceName'), str(r)[:300])
    r = adm.put(f'/trustspace/space/news/{nid}/publish')
    ok('发布', r.get('code') == 200, str(r)[:200])
    pt = psql(f"select publish_status||'|'||coalesce(publish_time::text,'') from ts_space_news where news_id={nid}")
    ok('PUBLISHED 且 publish_time 已写', pt.startswith('PUBLISHED|') and len(pt) > 11, pt)
    r = anon.get(f'/trustspace/portal/{slug}/news', pageNum=1, pageSize=10)
    ok('发布后门户列表 +1', r.get('total', 0) == base_total + 1, str(r.get('total')))
    ok('门户列表不含 content 字段', all('content' not in x or x.get('content') is None for x in r.get('rows', [])))
    r = anon.get(f'/trustspace/portal/{slug}/news', pageNum=1, pageSize=10, keyword=sfx)
    ok('门户 keyword 检索', r.get('total') == 1, str(r)[:200])
    read0 = int(psql(f"select read_count from ts_space_news where news_id={nid}"))
    vl0 = int(psql(f"select count(*) from ts_visit_log where obj_type='NEWS' and obj_id={nid}"))
    r = anon.get(f'/trustspace/portal/{slug}/news/{nid}')
    ok('门户详情含 content', r.get('code') == 200 and '加粗' in (r['data'].get('content') or ''), str(r)[:300])
    read1 = int(psql(f"select read_count from ts_space_news where news_id={nid}"))
    vl1 = int(psql(f"select count(*) from ts_visit_log where obj_type='NEWS' and obj_id={nid}"))
    ok('阅读量 +1 且 visit log NEWS +1', read1 == read0 + 1 and vl1 == vl0 + 1, f'{read0}->{read1} {vl0}->{vl1}')
    r = adm.put(f'/trustspace/space/news/{nid}/top', top=True)
    ok('置顶', r.get('code') == 200, str(r)[:200])
    r = anon.get(f'/trustspace/portal/{slug}/news/top', limit=3)
    ok('门户置顶接口含本条', r.get('code') == 200 and any(x.get('newsId') == nid for x in r.get('data') or []), str(r)[:300])
    # 置顶上限 3：再造 3 条已发布置顶，第 4 条置顶应被拒
    extra = []
    for i in range(3):
        rr = adm.post('/trustspace/space/news', dict(body, title=f'冒烟C5新闻{sfx}x{i}', saveAsDraft=False))
        extra.append(rr.get('data'))
    ok('saveAsDraft=false 直接发布 3 条', all(extra) and psql(f"select count(*) from ts_space_news where news_id in ({','.join(map(str, extra))}) and publish_status='PUBLISHED'") == '3')
    tops_now = int(psql("select count(*) from ts_space_news where space_id=1001 and del_flag='0' and top_flag='1'"))
    rejected = None
    for eid in extra:
        rr = adm.put(f'/trustspace/space/news/{eid}/top', top=True)
        if rr.get('code') != 200:
            rejected = rr
            break
    tops_after = int(psql("select count(*) from ts_space_news where space_id=1001 and del_flag='0' and top_flag='1'"))
    ok('置顶上限 3 生效', tops_after <= 3 and (rejected is not None or tops_now >= 3), f'{tops_now}->{tops_after} {str(rejected)[:120]}')
    r = adm.put('/trustspace/space/news', dict(body, newsId=nid, title=f'冒烟C5新闻{sfx}改', summary='改后摘要'))
    ok('编辑', r.get('code') == 200 and psql(f"select title from ts_space_news where news_id={nid}") == f'冒烟C5新闻{sfx}改', str(r)[:200])
    r = adm.put(f'/trustspace/space/news/{nid}/offline')
    ok('下线', r.get('code') == 200 and psql(f"select publish_status||top_flag from ts_space_news where news_id={nid}") == 'OFFLINE0', str(r)[:200])
    r = anon.get(f'/trustspace/portal/{slug}/news/{nid}')
    ok('下线后门户详情不可见', r.get('code') != 200, str(r)[:200])
    r = adm.get(f'/trustspace/space/news/{nid}')
    ok('管理端详情可见下线稿', r.get('code') == 200 and r['data'].get('publishStatus') == 'OFFLINE', str(r)[:200])
    r = adm.delete(f'/trustspace/space/news/{nid}')
    ok('删除（逻辑）', r.get('code') == 200 and psql(f"select del_flag from ts_space_news where news_id={nid}") != '0', str(r)[:200])
    # checkAccess：客户经理 ts_manager1 查询非成员空间
    other = psql("select space_id from ts_space where space_id<>1001 and del_flag='0' and space_id not in (select space_id from ts_space_member where user_id=1003) and owner_user_id<>1003 and create_by<>1003 order by space_id limit 1")
    if other:
        r = m1.get('/trustspace/space/news/list', spaceId=other, pageNum=1, pageSize=10)
        ok('客户经理查询非成员空间新闻被 checkAccess 拒绝', r.get('code') != 200, str(r)[:200])
    r = anon.get('/trustspace/portal/zzz404/news', pageNum=1, pageSize=10)
    ok('不存在 slug → 404', r.get('code') == 404, str(r)[:200])

    print('== 3. F-15 门户发布需求')
    dbody = {'demandName': f'冒烟C5门户需求{sfx}', 'proposerType': 'CUSTOMER', 'proposerName': '门户冒烟企业', 'industryCode': 'FIN',
             'demandType': 'PURCHASE', 'urgency': 'MEDIUM', 'budgetMin': 10000, 'budgetMax': 50000,
             'description': '门户访客通过需求大厅发布的需求，用于阶段 C.5 自动化冒烟，可随时删除。',
             'contactName': '门户联系人', 'contactPhone': '13900000002'}
    r = anon.post(f'/trustspace/portal/{slug}/demand/publish', dbody)
    ok('匿名发布需求 401', r.get('code') == 401, str(r)[:200])
    r = anon.get(f'/trustspace/portal/{slug}/demand/mine')
    ok('匿名 /mine 401', r.get('code') == 401, str(r)[:200])
    todo0 = int(psql("select count(*) from ts_todo where todo_type='DEMAND_SHELF' and assignee_type='ROLE' and assignee_id='ts_admin'"))
    r = portal.post(f'/trustspace/portal/{slug}/demand/publish', dbody)
    ok('ts_portal 登录后发布', r.get('code') == 200 and r.get('data'), str(r)[:300])
    did = r.get('data')
    row = psql(f"select demand_source||'|'||coalesce(publish_user_id::text,'')||'|'||space_id||'|'||demand_status||'|'||coalesce(owner_dept_id::text,'NULL') from ts_demand where demand_id={did}")
    ok('ts_demand demand_source=PORTAL / publish_user_id=1008 / space_id=1001 / UNCLAIMED / owner_dept 未分配', row == 'PORTAL|1008|1001|UNCLAIMED|NULL', row)
    sh = psql(f"select shelf_status||'|'||audit_status from ts_demand_shelf where demand_id={did} order by shelf_id desc limit 1")
    ok('ts_demand_shelf AUDITING|PENDING（进 P07 审核队列）', sh == 'AUDITING|PENDING', sh)
    todo1 = int(psql("select count(*) from ts_todo where todo_type='DEMAND_SHELF' and assignee_type='ROLE' and assignee_id='ts_admin'"))
    ok('ts_admin DEMAND_SHELF 待办 +1', todo1 == todo0 + 1, f'{todo0}->{todo1}')
    r = adm.get('/trustspace/shelf/demand/list', pageNum=1, pageSize=50, auditStatus='PENDING')
    ok('P07 需求审核队列可见该条', r.get('code') == 200 and any(x.get('demandId') == did for x in r.get('rows', [])), str(r)[:300])
    r = portal.get(f'/trustspace/portal/{slug}/demand/mine')
    mine = [x for x in (r.get('data') or []) if x.get('demandId') == did]
    ok('GET /mine 含本条且 shelfStatus=AUDITING / auditStatus=PENDING', r.get('code') == 200 and mine and mine[0].get('shelfStatus') == 'AUDITING'
       and mine[0].get('auditStatus') == 'PENDING', str(r)[:300])
    r = portal.post(f'/trustspace/portal/{slug}/demand/publish', dict(dbody, demandName=''))
    ok('缺必填字段被校验拒绝', r.get('code') != 200, str(r)[:200])
    r = m1.get('/trustspace/demand/list', pageNum=1, pageSize=100, keyword=f'冒烟C5门户需求{sfx}')
    ok('门户需求进入内部需求库（一部客户经理可见未分配待认领）', r.get('code') == 200 and r.get('total', 0) >= 1, str(r)[:200])
    # W4 R7 F-12：AUDITING = 已发布可见，但认领只允许 shelf ON → 此时 canClaim=false；ts_admin 审核通过后 canClaim=true
    r = m1.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='UNCLAIMED', keyword=f'冒烟C5门户需求{sfx}')
    ok('需求超市待认领 tab 可见且 canClaim=false（AUDITING）', r.get('code') == 200 and any(x.get('demandId') == did and x.get('canClaim') is False for x in r.get('rows', [])), str(r)[:300])
    sid = psql(f"select shelf_id from ts_demand_shelf where demand_id={did} order by shelf_id desc limit 1")
    r = adm.post('/trustspace/shelf/demand/approve', {'shelfId': sid, 'remark': 'C5 冒烟通过'})
    ok('ts_admin 审核通过门户需求上架', r.get('code') == 200, str(r)[:200])
    r = m1.get('/trustspace/demand/market/list', pageNum=1, pageSize=100, tab='UNCLAIMED', keyword=f'冒烟C5门户需求{sfx}')
    ok('审核通过后需求超市待认领 canClaim=true', r.get('code') == 200 and any(x.get('demandId') == did and x.get('canClaim') is True for x in r.get('rows', [])), str(r)[:300])

    cleanup()
    left = psql("select count(*) from ts_space_news where title like '冒烟C5%'") + psql("select count(*) from ts_demand where demand_name like '冒烟C5%'")
    ok('末尾清理：冒烟数据已删除', left == '00', left)
    print(f'\n== 结果：PASS={base.PASS} FAIL={base.FAIL}')
    sys.exit(1 if base.FAIL else 0)


if __name__ == '__main__':
    main()
