#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W5 P14 项目管理接口冒烟（赢单建项目 → 计划 → 周报 → 交付物 → 验收 → 结项 → 只读 → 超期任务）

用途：
  复用 smoke_space_flow.Client，跑通 /trustspace/project/** 核心链路与负向校验：
    1. 商机赢单自动建项目（PENDING）→ 列表 / 详情 / 数据范围（相对断言 + SQL 对账，不写死种子计数）
    2. 里程碑增改删排序（≤10；首次建计划 PENDING→IN_PROGRESS）→ 周报同周覆盖（year_week 唯一，进度同步）→ 纪要 → 交付物两个版本 → 风险标记/解除
    3. 发起验收（ts_leader 待办 + 消息）→ ts_manager2 确认被拒 → ts_leader REJECT 意见必填 → PASS → DELIVERED
    4. 发起结项 → ts_leader 确认 → CLOSED → 结项后所有写接口被拒（只读）
    5. 手动触发超期任务 POST /job/overdue → 过期 PENDING/IN_PROGRESS 置 DELAYED；终止需原因
  可重复运行：本次新建记录按名称前缀 SMKW5P- 识别，结束时物理删除（含待办 / 消息 / 附件登记）。

用法：python3 smoke_w5_project.py [--base http://localhost:8080] [--redis-pwd CHANGE_ME_PASSWORD] [--keep]
版本：v2.0.0-m1   创建：AI研发   日期：2026-12-12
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
TAG = 'SMKW5P-' + ''.join(random.choices(string.ascii_uppercase, k=4))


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
    return subprocess.run(['psql', '-h', 'localhost', '-U', 'trustspace', '-d', 'trustspace', '-tAc', q],
                          capture_output=True, text=True, env=env).stdout.strip()


def today(delta=0):
    return (dt.date.today() + dt.timedelta(days=delta)).isoformat()


def year_week(d=None):
    d = d or dt.date.today()
    y, w, _ = d.isocalendar()
    return f'{y}W{w:02d}'


def cleanup():
    pj = "select project_id from ts_project where project_name like 'SMKW5P-%'"
    op = "select opportunity_id from ts_opportunity where opportunity_name like 'SMKW5P-%'"
    sql(f"delete from ts_todo where (biz_type='PROJECT' and biz_id in ({pj})) or (biz_type='OPPORTUNITY' and biz_id in ({op}))")
    sql(f"delete from ts_message_read where message_id in (select message_id from ts_message where biz_type='PROJECT' and biz_id in ({pj}))")
    sql(f"delete from ts_message where biz_type='PROJECT' and biz_id in ({pj})")
    sql(f"delete from ts_attachment where biz_type='PROJECT' and biz_id in (select deliverable_id from ts_project_deliverable where project_id in ({pj}))")
    for t in ('ts_project_member', 'ts_project_milestone', 'ts_project_weekly', 'ts_project_deliverable', 'ts_project_minutes', 'ts_project_acceptance'):
        sql(f"delete from {t} where project_id in ({pj})")
    sql("delete from ts_project where project_name like 'SMKW5P-%'")
    sql(f"delete from ts_opportunity_stage_log where opportunity_id in ({op})")
    sql(f"delete from ts_opportunity_member where opportunity_id in ({op})")
    sql("delete from ts_opportunity where opportunity_name like 'SMKW5P-%'")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=os.environ.get('TS_BASE', 'http://localhost:8080'))
    ap.add_argument('--redis-pwd', default=os.environ.get('TS_REDIS_PASSWORD', 'CHANGE_ME_PASSWORD'))
    ap.add_argument('--keep', action='store_true')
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
    leader2 = Client(a.base, a.redis_pwd)
    leader2.login('ts_leader2', 'admin123')
    ok('ts_leader2 登录', bool(leader2.token))
    admin = Client(a.base, a.redis_pwd)
    admin.login('ts_admin', 'admin123')
    ok('ts_admin 登录', bool(admin.token))

    print('== 2. 赢单自动建项目')
    used = set(x.strip() for x in sql("select order_no from ts_opportunity where stage='WON' and order_no is not null union select order_no from ts_project").splitlines())
    orders = [o for o in mgr.get('/trustspace/opportunity/orders/search', keyword='DD2026').get('data') or [] if o['orderNo'] not in used]
    ok('可用一期订单 ≥2', len(orders) >= 2, len(orders))
    r = mgr.post('/trustspace/opportunity/add', {'opportunityName': f'{TAG} 商机', 'customerName': f'{TAG} 客户', 'industryCode': 'IND',
                                                 'expectedAmount': 200000, 'expectedSignDate': today(10)})
    ok('新建商机', r.get('code') == 200, r)
    o1 = r['data']
    r = mgr.post('/trustspace/opportunity/win', {'opportunityId': o1, 'orderNo': orders[0]['orderNo'], 'planEndDate': today(60), 'deliveryContent': '冒烟交付'})
    ok('赢单 → 返回项目 ID', r.get('code') == 200 and r.get('data'), r)
    p1 = r['data']
    d = mgr.get(f'/trustspace/project/{p1}')['data']
    ok('项目 PENDING / XM 编号 / 订单 / 金额=订单额 / 负责人 1003 部门 201',
       d['projectStatus'] == 'PENDING' and d['projectNo'].startswith('XM') and d['orderNo'] == orders[0]['orderNo']
       and float(d['signAmount']) == float(orders[0]['amount']) and d['ownerUserId'] == 1003 and d['ownerDeptId'] == 201, d)
    ok('详情含 opportunityNo 回链 / currentYearWeek / 成员含项目经理', (d.get('opportunityNo') or '').startswith('SJ') and d['currentYearWeek'] == year_week()
       and any(m['userId'] == 1003 and m['roleName'] == '项目经理' for m in d['members']), d)
    ok('canEdit=true canConfirm=false（负责人）', d['canEdit'] is True and d['canConfirm'] is False, d)
    ok('remainDays≈60 且 overdue=false', 58 <= d['remainDays'] <= 60 and d['overdue'] is False, d)

    print('== 3. 列表 / 数据范围（相对断言 + SQL 对账）')
    r = admin.get('/trustspace/project/list', pageNum=1, pageSize=100)
    ok('管理员列表 total 与库一致', r.get('total') == int(sql("select count(*) from ts_project where del_flag='0'")), r.get('total'))
    r = mgr.get('/trustspace/project/list', pageNum=1, pageSize=100)
    mine = int(sql("select count(*) from ts_project where del_flag='0' and (owner_user_id=1003 or create_by=1003 or project_id in (select project_id from ts_project_member where user_id=1003))"))
    ok('客户经理 SELF 范围与库一致', r.get('total') == mine and any(x['projectId'] == p1 for x in r['rows']), (r.get('total'), mine))
    r = leader.get('/trustspace/project/list', pageNum=1, pageSize=100)
    dept = int(sql("select count(*) from ts_project where del_flag='0' and (owner_dept_id=201 or owner_user_id=1005 or create_by=1005)"))
    ok('部门负责人 DEPT 范围与库一致', r.get('total') == dept, (r.get('total'), dept))
    r = mgr2.get(f'/trustspace/project/{p1}')
    ok('负向：非成员同部门客户经理不可查看', r.get('code') != 200, r)
    r = admin.get('/trustspace/project/list', pageNum=1, pageSize=100, statusList='PENDING', keyword=TAG)
    ok('状态 + 关键字过滤命中新项目', r.get('total') == 1 and r['rows'][0]['projectId'] == p1, r.get('total'))
    r = admin.get('/trustspace/project/list', pageNum=1, pageSize=100, quick='OVERDUE')
    ok('quick=OVERDUE 全部 overdue=true', r.get('code') == 200 and all(x['overdue'] for x in r['rows']), r.get('total'))
    r = admin.get('/trustspace/project/list', pageNum=1, pageSize=5, orderByColumn='planEndDate', isAsc='asc')
    ds = [x['planEndDate'] for x in r['rows']]
    ok('排序白名单 planEndDate asc', ds == sorted(ds), ds)
    r = admin.get('/trustspace/project/list', pageNum=1, pageSize=5, orderByColumn='x;drop')
    ok('非法排序列忽略（200）', r.get('code') == 200, r)

    print('== 4. 手动新建 / 校验')
    r = mgr.post('/trustspace/project/add', {'projectName': f'{TAG} 手建', 'orderNo': orders[0]['orderNo'], 'customerName': 'c', 'planStartDate': today(), 'planEndDate': today(30), 'deliveryContent': 'x'})
    ok('负向：订单已关联项目', r.get('code') != 200 and '已关联' in r.get('msg', ''), r)
    r = mgr.post('/trustspace/project/add', {'projectName': f'{TAG} 手建', 'orderNo': 'DD00000000000000', 'customerName': 'c', 'planStartDate': today(), 'planEndDate': today(30), 'deliveryContent': 'x'})
    ok('负向：订单不存在', r.get('code') != 200, r)
    r = mgr.post('/trustspace/project/add', {'projectName': f'{TAG} 手建', 'orderNo': orders[1]['orderNo'], 'customerName': 'c', 'planStartDate': today(), 'planEndDate': today(-1), 'deliveryContent': 'x'})
    ok('负向：计划结束早于开始', r.get('code') != 200, r)
    r = mgr.post('/trustspace/project/add', {'projectName': f'{TAG} 手建', 'orderNo': orders[1]['orderNo'], 'customerName': 'c', 'planStartDate': today(), 'planEndDate': today(30), 'deliveryContent': '手建项目', 'memberUserIds': [1004]})
    ok('手动新建项目（含成员 ts_manager2）', r.get('code') == 200, r)
    p2 = r['data']
    r = mgr2.get(f'/trustspace/project/{p2}')
    ok('成员 ts_manager2 可查看 p2', r.get('code') == 200 and r['data']['canEdit'] is True, r)
    r = mgr.put('/trustspace/project/edit', {'projectId': p2, 'projectName': f'{TAG} 手建-改', 'customerName': 'c2', 'planStartDate': today(), 'planEndDate': today(45), 'deliveryContent': '改', 'ownerUserId': 1004})
    ok('负向：客户经理不得变更负责人', r.get('code') != 200 and '负责人' in r.get('msg', ''), r)
    r = mgr.put('/trustspace/project/edit', {'projectId': p2, 'projectName': f'{TAG} 手建-改', 'customerName': 'c2', 'planStartDate': today(), 'planEndDate': today(45), 'deliveryContent': '改'})
    ok('编辑项目', r.get('code') == 200 and mgr.get(f'/trustspace/project/{p2}')['data']['projectName'].endswith('-改'), r)

    print('== 5. 里程碑')
    ms_ids = []
    for i in range(3):
        r = mgr.post('/trustspace/project/milestone', {'projectId': p1, 'milestoneName': f'M{i + 1}', 'planDate': today(10 * (i + 1)), 'ownerUserId': 1003})
        ms_ids.append(r.get('data'))
    ok('新增 3 个里程碑', all(ms_ids), ms_ids)
    d = mgr.get(f'/trustspace/project/{p1}')['data']
    ok('首次建计划 PENDING→IN_PROGRESS / milestone_total=3', d['projectStatus'] == 'IN_PROGRESS' and d['milestoneTotal'] == 3 and d['milestoneDone'] == 0, d)
    r = mgr.post('/trustspace/project/milestone', {'projectId': p1, 'milestoneId': ms_ids[0], 'milestoneName': 'M1-完成', 'planDate': today(10), 'doneFlag': '1'})
    ok('里程碑标记完成', r.get('code') == 200 and mgr.get(f'/trustspace/project/{p1}')['data']['milestoneDone'] == 1, r)
    r = mgr.put(f'/trustspace/project/{p1}/milestone/sort', [ms_ids[2], ms_ids[1], ms_ids[0]])
    d = mgr.get(f'/trustspace/project/{p1}')['data']
    ok('里程碑排序生效', r.get('code') == 200 and [m['milestoneId'] for m in d['milestones']] == [ms_ids[2], ms_ids[1], ms_ids[0]], [m['milestoneId'] for m in d['milestones']])
    r = mgr2.put(f'/trustspace/project/{p1}/milestone/sort', [ms_ids[0], ms_ids[1], ms_ids[2]])
    d = mgr.get(f'/trustspace/project/{p1}')['data']
    ok('负向：非项目成员排序里程碑被拒（越权）', r.get('code') != 200 and [m['milestoneId'] for m in d['milestones']] == [ms_ids[2], ms_ids[1], ms_ids[0]], r)
    r = mgr.put(f'/trustspace/project/{p1}/milestone/sort', [ms_ids[0], 999999999])
    ok('负向：排序 id 不属于本项目被拒', r.get('code') != 200, r)
    r = mgr.post('/trustspace/project/milestone', {'projectId': p1, 'milestoneName': '过期未完成', 'planDate': today(-3)})
    d = mgr.get(f'/trustspace/project/{p1}')['data']
    ok('过期未完成里程碑 overdue=true', any(m['milestoneName'] == '过期未完成' and m['overdue'] for m in d['milestones']), d['milestones'])
    r = mgr.delete(f'/trustspace/project/{p1}/milestone/{r["data"]}')
    ok('删除里程碑 → total 回到 3', r.get('code') == 200 and mgr.get(f'/trustspace/project/{p1}')['data']['milestoneTotal'] == 3, r)
    for i in range(7):
        mgr.post('/trustspace/project/milestone', {'projectId': p1, 'milestoneName': f'X{i}', 'planDate': today(5)})
    r = mgr.post('/trustspace/project/milestone', {'projectId': p1, 'milestoneName': 'X11', 'planDate': today(5)})
    ok('负向：里程碑超 10 个', r.get('code') != 200 and '10' in r.get('msg', ''), r)
    r = mgr2.post('/trustspace/project/milestone', {'projectId': p1, 'milestoneName': '越权', 'planDate': today(5)})
    ok('负向：非成员不可建里程碑', r.get('code') != 200, r)
    r = leader.post('/trustspace/project/milestone', {'projectId': p1, 'milestoneId': ms_ids[1], 'milestoneName': 'M2-部门负责人改', 'planDate': today(20)})
    ok('部门负责人可编辑本部门项目里程碑', r.get('code') == 200, r)

    print('== 6. 周报 / 纪要 / 交付物 / 风险')
    yw = year_week()
    r = mgr.post('/trustspace/project/weekly', {'projectId': p1, 'progress': 30, 'doneContent': '本周完成需求澄清', 'nextPlan': '下周出方案'})
    ok('周报填报（默认本周）', r.get('code') == 200, r)
    w1 = r['data']
    r = mgr.post('/trustspace/project/weekly', {'projectId': p1, 'yearWeek': yw, 'progress': 45, 'doneContent': '覆盖：本周完成方案评审', 'riskIssue': '接口对接延迟'})
    ok('同周再次填报 → upsert 覆盖（同一 weekly_id）', r.get('code') == 200 and r['data'] == w1, (r.get('data'), w1))
    d = mgr.get(f'/trustspace/project/{p1}')['data']
    ok('周报仅 1 条且内容为覆盖后 / 项目 progress=45', len(d['weeklies']) == 1 and d['weeklies'][0]['progress'] == 45 and '覆盖' in d['weeklies'][0]['doneContent'] and d['progress'] == 45, d['weeklies'])
    ok('库中 (project_id, year_week) 唯一', sql(f"select count(*) from ts_project_weekly where project_id={p1} and year_week='{yw}'") == '1')
    r = mgr.post('/trustspace/project/weekly', {'projectId': p1, 'yearWeek': '2026-50', 'progress': 10, 'doneContent': 'x'})
    ok('负向：年周格式', r.get('code') != 200, r)
    r = mgr.post('/trustspace/project/weekly', {'projectId': p1, 'progress': 120, 'doneContent': 'x'})
    ok('负向：进度 >100', r.get('code') != 200, r)
    r = mgr.post('/trustspace/project/weekly', {'projectId': p1, 'yearWeek': year_week(dt.date.today() - dt.timedelta(days=7)), 'progress': 20, 'doneContent': '上周补报'})
    ok('补报上周 → 新增一条，项目进度仍取最新周 45', r.get('code') == 200 and mgr.get(f'/trustspace/project/{p1}')['data']['progress'] == 45, r)
    r = mgr.post('/trustspace/project/minutes', {'projectId': p1, 'title': '启动会', 'content': '明确范围与里程碑', 'attendees': '赵强、王处长', 'meetingTime': today() + ' 10:00:00'})
    ok('添加纪要', r.get('code') == 200 and len(mgr.get(f'/trustspace/project/{p1}')['data']['minutes']) == 1, r)
    r = mgr.post('/trustspace/project/minutes', {'projectId': p1, 'title': '', 'content': 'x', 'meetingTime': today() + ' 10:00:00'})
    ok('负向：纪要标题必填', r.get('code') != 200, r)
    r = mgr.post('/trustspace/project/deliverable', {'projectId': p1, 'title': '需求规格说明书', 'description': 'v1'})
    ok('交付物 v1', r.get('code') == 200, r)
    r = mgr.post('/trustspace/project/deliverable', {'projectId': p1, 'title': '需求规格说明书', 'description': 'v2 修订'})
    ok('交付物 v2（同标题）', r.get('code') == 200, r)
    dl2 = r['data']
    d = mgr.get(f'/trustspace/project/{p1}')['data']
    vers = sorted([x['version'] for x in d['deliverables'] if x['title'] == '需求规格说明书'])
    ok('同标题两条版本号 1、2，最新在前', vers == [1, 2] and d['deliverables'][0]['version'] == 2, d['deliverables'])
    r = mgr.post('/trustspace/project/deliverable', {'projectId': p1, 'deliverableType': 'FOO', 'title': 'x'})
    ok('负向：交付物类型不合法', r.get('code') != 200, r)
    r = mgr.delete(f'/trustspace/project/{p1}/deliverable/{dl2}')
    ok('删除 v2 交付物', r.get('code') == 200 and len([x for x in mgr.get(f'/trustspace/project/{p1}')['data']['deliverables'] if x['title'] == '需求规格说明书']) == 1, r)
    r = mgr.post('/trustspace/project/risk', {'projectId': p1, 'flag': True})
    ok('负向：标记风险须填说明', r.get('code') != 200, r)
    r = mgr.post('/trustspace/project/risk', {'projectId': p1, 'flag': True, 'riskDesc': '客户侧接口延迟'})
    ok('标记风险', r.get('code') == 200 and mgr.get(f'/trustspace/project/{p1}')['data']['riskFlag'] == '1', r)
    r = admin.get('/trustspace/project/list', pageNum=1, pageSize=100, riskOnly='true', keyword=TAG)
    ok('riskOnly 过滤命中', r.get('total') == 1 and r['rows'][0]['projectId'] == p1, r.get('total'))
    r = mgr.post('/trustspace/project/risk', {'projectId': p1, 'flag': False})
    ok('解除风险', r.get('code') == 200 and mgr.get(f'/trustspace/project/{p1}')['data']['riskFlag'] == '0', r)

    print('== 7. 验收')
    r = mgr.post('/trustspace/project/acceptance/confirm', {'projectId': p1, 'result': 'PASS'})
    ok('负向：无待确认申请时确认被拒', r.get('code') != 200, r)
    r = mgr.post('/trustspace/project/close', {'projectId': p1})
    ok('负向：未验收不可发起结项', r.get('code') != 200 and '已交付' in r.get('msg', ''), r)
    r = mgr.post('/trustspace/project/acceptance/initiate', {'projectId': p1, 'opinion': '里程碑全部完成，申请验收'})
    ok('发起验收', r.get('code') == 200, r)
    d = mgr.get(f'/trustspace/project/{p1}')['data']
    ok('acceptance_status=PENDING 且状态仍 IN_PROGRESS', d['acceptanceStatus'] == 'PENDING' and d['projectStatus'] == 'IN_PROGRESS', d)
    ok('ts_leader（部门 201 负责人）收到待办', sql(f"select count(*) from ts_todo where biz_type='PROJECT' and biz_id={p1} and status='PENDING' and assignee_type='USER' and assignee_id='1005'") == '1')
    ok('ts_leader 收到消息', sql(f"select count(*) from ts_message where biz_type='PROJECT' and biz_id={p1} and target_type='USER' and (','||target_ids||',') like '%,1005,%'") not in ('', '0'))
    r = leader.get('/trustspace/project/list', pageNum=1, pageSize=100, quick='ACCEPTING')
    ok('quick=ACCEPTING 命中（部门负责人）', any(x['projectId'] == p1 and x['canConfirm'] for x in r.get('rows') or []), r.get('total'))
    r = mgr.post('/trustspace/project/acceptance/initiate', {'projectId': p1})
    ok('负向：重复发起验收', r.get('code') != 200, r)
    r = mgr2.post('/trustspace/project/acceptance/confirm', {'projectId': p1, 'result': 'PASS'})
    ok('负向：ts_manager2 确认验收被拒（403/业务）', r.get('code') != 200, r)
    r = mgr.post('/trustspace/project/acceptance/confirm', {'projectId': p1, 'result': 'PASS'})
    ok('负向：发起人 ts_manager1 自确认被拒', r.get('code') != 200, r)
    r = leader2.post('/trustspace/project/acceptance/confirm', {'projectId': p1, 'result': 'PASS'})
    ok('负向：他部门负责人 ts_leader2 确认被拒', r.get('code') != 200 and '本部门' in r.get('msg', ''), r)
    r = leader.post('/trustspace/project/acceptance/confirm', {'projectId': p1, 'result': 'REJECT'})
    ok('负向：REJECT 意见必填', r.get('code') != 200 and '意见' in r.get('msg', ''), r)
    r = leader.post('/trustspace/project/acceptance/confirm', {'projectId': p1, 'result': 'MAYBE', 'opinion': 'x'})
    ok('负向：结果值不合法', r.get('code') != 200, r)
    r = leader.post('/trustspace/project/acceptance/confirm', {'projectId': p1, 'result': 'REJECT', 'opinion': '交付物不完整，请补充'})
    ok('ts_leader 验收不通过', r.get('code') == 200, r)
    d = mgr.get(f'/trustspace/project/{p1}')['data']
    ok('REJECT → 回 IN_PROGRESS / acceptance_status=REJECT / 记录 result=REJECT', d['projectStatus'] == 'IN_PROGRESS' and d['acceptanceStatus'] == 'REJECT'
       and d['acceptances'][0]['result'] == 'REJECT' and d['acceptances'][0]['confirmUserName'] == '周伟', d)
    ok('待办已办结 / 负责人收到结果消息', sql(f"select count(*) from ts_todo where biz_type='PROJECT' and biz_id={p1} and status='PENDING'") == '0'
       and sql(f"select count(*) from ts_message where biz_type='PROJECT' and biz_id={p1} and (','||target_ids||',') like '%,1003,%' and title like '%未通过%'") not in ('', '0'))
    r = mgr.post('/trustspace/project/acceptance/initiate', {'projectId': p1, 'opinion': '已补充交付物，再次申请'})
    ok('再次发起验收', r.get('code') == 200, r)
    r = leader.post('/trustspace/project/acceptance/confirm', {'projectId': p1, 'result': 'PASS', 'opinion': '验收通过'})
    ok('ts_leader 验收通过', r.get('code') == 200, r)
    d = mgr.get(f'/trustspace/project/{p1}')['data']
    ok('PASS → DELIVERED / progress 100 / actual_end_date / 2 条验收记录', d['projectStatus'] == 'DELIVERED' and d['progress'] == 100 and d['actualEndDate'] and len(d['acceptances']) == 2, d)
    r = mgr.post('/trustspace/project/acceptance/initiate', {'projectId': p1})
    ok('负向：DELIVERED 后不可再发起验收', r.get('code') != 200, r)
    r = mgr.post('/trustspace/project/weekly', {'projectId': p1, 'progress': 100, 'doneContent': '交付后补周报'})
    ok('DELIVERED 仍可写（未结项）', r.get('code') == 200, r)

    print('== 8. 结项 → 只读')
    r = mgr.post('/trustspace/project/close/confirm', {'projectId': p1, 'result': 'PASS'})
    ok('负向：无待确认结项申请', r.get('code') != 200, r)
    r = mgr.post('/trustspace/project/close', {'projectId': p1, 'opinion': '项目交付完成，申请结项'})
    ok('发起结项', r.get('code') == 200, r)
    d = mgr.get(f'/trustspace/project/{p1}')['data']
    ok('acceptance_status=CLOSING / close_desc', d['acceptanceStatus'] == 'CLOSING' and d['closeDesc'] == '项目交付完成，申请结项', d)
    ok('ts_leader 收到结项待办', sql(f"select count(*) from ts_todo where biz_type='PROJECT' and biz_id={p1} and status='PENDING' and assignee_id='1005' and todo_type='PROJECT_CLOSE'") == '1')
    r = mgr.post('/trustspace/project/close', {'projectId': p1})
    ok('负向：重复发起结项', r.get('code') != 200, r)
    r = mgr2.post('/trustspace/project/close/confirm', {'projectId': p1, 'result': 'PASS'})
    ok('负向：ts_manager2 确认结项被拒', r.get('code') != 200, r)
    r = leader.post('/trustspace/project/close/confirm', {'projectId': p1, 'result': 'REJECT', 'opinion': '结项报告缺附件'})
    ok('结项不通过 → 回 DELIVERED/PASS', r.get('code') == 200 and mgr.get(f'/trustspace/project/{p1}')['data']['acceptanceStatus'] == 'PASS', r)
    r = mgr.post('/trustspace/project/close', {'projectId': p1, 'opinion': '已补结项报告'})
    r = leader.post('/trustspace/project/close/confirm', {'projectId': p1, 'result': 'PASS', 'opinion': '同意结项'})
    ok('ts_leader 确认结项', r.get('code') == 200, r)
    d = mgr.get(f'/trustspace/project/{p1}')['data']
    ok('CLOSED / acceptance_status=CLOSED / close_time / canEdit=false', d['projectStatus'] == 'CLOSED' and d['acceptanceStatus'] == 'CLOSED' and d['closeTime'] and d['canEdit'] is False, d)
    ok('负责人收到结项消息', sql(f"select count(*) from ts_message where biz_type='PROJECT' and biz_id={p1} and (','||target_ids||',') like '%,1003,%' and title like '%已结项%'") not in ('', '0'))
    ok('工作台口径：CLOSED 不计入进行中', sql(f"select count(*) from ts_project where project_id={p1} and project_status in ('PENDING','IN_PROGRESS','DELAYED')") == '0')
    ro = [
        ('edit', lambda: mgr.put('/trustspace/project/edit', {'projectId': p1, 'projectName': f'{TAG} 改', 'customerName': 'c', 'planStartDate': today(), 'planEndDate': today(30), 'deliveryContent': 'x'})),
        ('milestone', lambda: mgr.post('/trustspace/project/milestone', {'projectId': p1, 'milestoneName': 'x', 'planDate': today()})),
        ('weekly', lambda: mgr.post('/trustspace/project/weekly', {'projectId': p1, 'progress': 1, 'doneContent': 'x'})),
        ('minutes', lambda: mgr.post('/trustspace/project/minutes', {'projectId': p1, 'title': 'x', 'content': 'x', 'meetingTime': today() + ' 10:00:00'})),
        ('deliverable', lambda: mgr.post('/trustspace/project/deliverable', {'projectId': p1, 'title': 'x'})),
        ('risk', lambda: mgr.post('/trustspace/project/risk', {'projectId': p1, 'flag': True, 'riskDesc': 'x'})),
        ('acceptance/initiate', lambda: mgr.post('/trustspace/project/acceptance/initiate', {'projectId': p1})),
        ('close', lambda: mgr.post('/trustspace/project/close', {'projectId': p1})),
        ('terminate', lambda: admin.post('/trustspace/project/terminate', {'projectId': p1, 'reason': 'x'})),
    ]
    for name, fn in ro:
        r = fn()
        ok(f'负向：结项后只读 · {name} 被拒', r.get('code') != 200 and '只读' in r.get('msg', ''), r)
    r = mgr.get(f'/trustspace/project/{p1}')
    ok('结项后仍可查看详情', r.get('code') == 200 and len(r['data']['acceptances']) == 4, r)

    print('== 9. 超期任务 / 终止')
    sql(f"update ts_project set plan_end_date = current_date - 1 where project_id={p2}")
    r = mgr.post('/trustspace/project/job/overdue')
    ok('负向：客户经理无权触发超期任务（403）', r.get('code') != 200, r)
    r = mgr2.post('/trustspace/project/overdueScan')
    ok('负向：ts_manager2 无 ts:project:scan 权限（403）', r.get('code') == 403 or (r.get('code') != 200 and '权限' in r.get('msg', '')), r)
    r = leader.post('/trustspace/project/overdueScan')
    ok('负向：部门负责人亦无超期扫描权限（ADMIN_LIKE）', r.get('code') != 200, r)
    before_scan_msgs = sql("select count(*) from ts_message where biz_type='PROJECT' and title like '%超期%'")
    r = admin.post('/trustspace/project/overdueScan')
    sc = r.get('data') or {}
    ok('管理员超期扫描 200 且返回 {scanned, marked, notified}', r.get('code') == 200 and all(k in sc for k in ('scanned', 'marked', 'notified', 'markedProjectNos')), r)
    ok('超期扫描 scanned ≥1 / marked ≥1 / notified ≥1 且 marked ≤ scanned', sc.get('scanned', 0) >= 1 and sc.get('marked', 0) >= 1 and sc.get('notified', 0) >= 1 and sc['marked'] <= sc['scanned'], sc)
    ok('markedProjectNos 含 p2 编号', sql(f"select project_no from ts_project where project_id={p2}") in sc.get('markedProjectNos', []), sc.get('markedProjectNos'))
    ok('超期扫描后全库超期消息 +notified', int(sql("select count(*) from ts_message where biz_type='PROJECT' and title like '%超期%'")) == int(before_scan_msgs) + sc.get('notified', 0))
    r = admin.post('/trustspace/project/overdueScan')
    ok('幂等：同日二次扫描 scanned=0 / marked=0 / notified=0', r.get('code') == 200 and r['data']['scanned'] == 0 and r['data']['marked'] == 0 and r['data']['notified'] == 0, r)
    r = admin.post('/trustspace/project/job/overdue')
    ok('兼容：job/overdue 仍可用且同日返回 0', r.get('code') == 200 and r.get('data') == 0, r)
    d = mgr.get(f'/trustspace/project/{p2}')['data']
    ok('p2 PENDING → DELAYED / overdue=true / remainDays=-1', d['projectStatus'] == 'DELAYED' and d['overdue'] is True and d['remainDays'] == -1, d)
    ok('已结项 p1 不受超期任务影响', sql(f"select project_status from ts_project where project_id={p1}") == 'CLOSED')
    ok('库中无「过期且仍 PENDING/IN_PROGRESS」的项目', sql("select count(*) from ts_project where del_flag='0' and plan_end_date < current_date and project_status in ('PENDING','IN_PROGRESS')") == '0')
    msg_q = f"select count(*) from ts_message where biz_type='PROJECT' and biz_id={p2} and title like '%超期%'"
    ok('超期任务向负责人发送 1 条超期提醒', sql(msg_q) == '1', sql(msg_q))
    before_msgs = sql("select count(*) from ts_message where biz_type='PROJECT' and title like '%超期%'")
    r = admin.post('/trustspace/project/job/overdue')
    ok('幂等：同日第二次触发超期任务返回 0 行', r.get('code') == 200 and r.get('data') == 0, r)
    ok('幂等：第二次触发不重复发消息', sql("select count(*) from ts_message where biz_type='PROJECT' and title like '%超期%'") == before_msgs)
    ok('幂等：p2 仍为 DELAYED', sql(f"select project_status from ts_project where project_id={p2}") == 'DELAYED')
    r = mgr.put('/trustspace/project/edit', {'projectId': p2, 'projectName': f'{TAG} 手建-延', 'customerName': 'c2', 'planStartDate': today(), 'planEndDate': today(30), 'deliveryContent': '改'})
    ok('延期项目调整计划结束到未来 → 恢复 IN_PROGRESS', r.get('code') == 200 and mgr.get(f'/trustspace/project/{p2}')['data']['projectStatus'] == 'IN_PROGRESS', r)
    r = mgr.post('/trustspace/project/acceptance/initiate', {'projectId': p2})
    r = leader.post('/trustspace/project/acceptance/confirm', {'projectId': p2, 'result': 'PASS'})
    ok('p2 验收通过（为终止做准备）', r.get('code') == 200, r)
    r = mgr.post('/trustspace/project/terminate', {'projectId': p2, 'reason': '客户取消'})
    ok('负向：客户经理无权终止', r.get('code') != 200, r)
    r = leader.post('/trustspace/project/terminate', {'projectId': p2, 'reason': ''})
    ok('负向：终止原因必填', r.get('code') != 200, r)
    r = leader.post('/trustspace/project/terminate', {'projectId': p2, 'reason': '客户预算取消'})
    ok('部门负责人终止项目', r.get('code') == 200, r)
    d = mgr.get(f'/trustspace/project/{p2}')['data']
    ok('TERMINATED / close_desc 含原因 / canEdit=false', d['projectStatus'] == 'TERMINATED' and '客户预算取消' in d['closeDesc'] and d['canEdit'] is False, d)
    r = mgr.post('/trustspace/project/weekly', {'projectId': p2, 'progress': 1, 'doneContent': 'x'})
    ok('负向：终止后只读', r.get('code') != 200 and '只读' in r.get('msg', ''), r)
    r = admin.get('/trustspace/project/list', pageNum=1, pageSize=100, keyword=TAG, statusList='CLOSED,TERMINATED')
    ok('终态过滤命中 2 条', r.get('total') == 2, r.get('total'))

    print('== 10. Excel 导出')
    resp = admin.s.post(admin.base + '/trustspace/project/export', headers=admin._h(), params={'keyword': TAG})
    ctype = resp.headers.get('Content-Type', '')
    ok('项目导出 HTTP 200', resp.status_code == 200, resp.status_code)
    ok('项目导出 content-type 为 xlsx', 'spreadsheetml' in ctype or 'octet-stream' in ctype, ctype)
    ok('项目导出文件非空（xlsx zip 头 PK）', len(resp.content) > 1000 and resp.content[:2] == b'PK', len(resp.content))
    resp = mgr.s.post(mgr.base + '/trustspace/project/export', headers=mgr._h(), params={'keyword': TAG})
    ok('客户经理导出（SELF 范围）HTTP 200 且非空', resp.status_code == 200 and resp.content[:2] == b'PK', resp.status_code)
    # 导出守卫（台账 W5-R4-6）：SQL 造 5001 行同前缀项目 → 导出被拒并提示缩小范围；清理后恢复
    guard_tag = TAG + '-GUARD'
    sql(f"""insert into ts_project(project_id, project_no, project_name, order_id, order_no, sign_amount, customer_name, owner_user_id, owner_dept_id, project_status, plan_start_date, plan_end_date, delivery_content, progress, milestone_total, milestone_done, risk_flag, del_flag, create_by, create_time)
           select 900000000 + g, 'XMGUARD' || lpad(g::text, 6, '0'), '{guard_tag} ' || g, 0, 'DDGUARD', 0, 'guard', 1003, 201, 'PENDING', current_date, current_date + 30, 'guard', 0, 0, 0, '0', '0', 1003, now() from generate_series(1, 5001) g""")
    try:
        ok('守卫夹具：5001 行入库', sql(f"select count(*) from ts_project where project_name like '{guard_tag}%'") == '5001')
        resp = admin.s.post(admin.base + '/trustspace/project/export', headers=admin._h(), params={'keyword': guard_tag})
        body = resp.text if 'json' in resp.headers.get('Content-Type', '') else ''
        ok('导出守卫：超过 5000 行不截断、返回业务错误', 'spreadsheetml' not in resp.headers.get('Content-Type', '') and '超过 5000 行' in body and '缩小筛选范围' in body, (resp.status_code, resp.headers.get('Content-Type'), body[:120]))
        resp = admin.s.post(admin.base + '/trustspace/project/export', headers=admin._h(), params={'keyword': guard_tag + ' 1'})
        ok('导出守卫：缩小筛选后（≤5000）正常导出', resp.status_code == 200 and resp.content[:2] == b'PK', (resp.status_code, len(resp.content)))
    finally:
        sql(f"delete from ts_project where project_name like '{guard_tag}%'")
    ok('守卫夹具已清理', sql(f"select count(*) from ts_project where project_name like '{guard_tag}%'") == '0')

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
        print('EXCEPTION:', repr(e)[:500])
        cleanup()
        sys.exit(2)
