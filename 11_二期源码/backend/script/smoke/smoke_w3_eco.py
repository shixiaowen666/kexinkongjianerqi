#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W3 生态管理 后端冒烟（P14/P15 入驻与资质审核 · P16 伙伴档案 · P17 能力目录 · P18 伙伴管理 · P19 消息中心 · P20 任务协同）

用途：
  复用 smoke_space_flow.Client（RSA/AES 加密登录 + Redis 读验证码），不依赖前端验证 W3 第 1 轮后端：
    1. 入驻申请队列：种子计数（PENDING 8）、渠道 / 状态过滤、客户经理数据权限、详情脱敏
    2. 代填链路：ts_manager1 保存待提交 → 提交 → 待办生成 → ts_admin 审核通过 → ts_partner HB-FIN-xxxxx + 资质回填 +
       绑定账号授角色 + 待办办结 + 站内消息（AUDIT_RESULT）
    3. 负向：代填渠道校验 / 缺营业执照 / 提交人自审 / 驳回意见必填 / 重复入驻 / 非审核员访问他人申请
    4. 伙伴档案：列表手机号掩码 138****xxxx、查看完整写 ts_sensitive_view_log、编辑、分级流水、合作状态、评级录入、导出
    5. 消息中心：unreadCount / list / read / readAll / publish（ROLE → 目标角色未读 +1）
    6. 第 3 轮：能力目录 add/edit/toggle/disable + 负向；伙伴贡献明细 / 状态权限；任务 create→accept→deliver→reject→重传→acceptance、
       PAUSED 伙伴分派被拒、转交 / 追加分派、逾期过滤；末尾自清理本段数据（计数均用 ≥，负向权限用 ts_manager2）
    7. 第 4 轮：逾期扫描 overdueScan（夹具回拨截止 → 置 OVERDUE + 消息 +1 → 同日重复不重复发）；跨包集成对账：
       W2 门户 join → P14 队列 → 通过 → ts_partner + 角色 15 + 门户数商可见 + W5 线索来源选项；W4 能力只读侧读到 P17 新增/停用
    8. 第 5 轮：伙伴导出 5000 行守卫（SQL 造 5001 行夹具 → 提示缩小范围 → 缩小后成功 → 清理）；任务详情 spaceCode（门户主页跳转）

依赖：python3 + cryptography + requests；psql（校验留痕表）。
用法：python3 smoke_w3_eco.py [--base http://localhost:8080] [--redis-pwd CHANGE_ME_PASSWORD]
注意：脚本会新增入驻申请 / 伙伴 / 消息，如需还原执行 06_seed.sql。

版本：v2.0.0-m1   创建：AI研发(W3)   日期：2026-12-11
"""
import argparse
import os
import random
import string
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from smoke_space_flow import Client  # noqa: E402

PASS = 0
FAIL = 0


def ok(name, cond, detail=''):
    global PASS, FAIL
    if cond:
        PASS += 1
        print(f'  [PASS] {name}')
    else:
        FAIL += 1
        print(f'  [FAIL] {name}  {detail}')


def psql(sql):
    env = dict(os.environ, PGPASSWORD=os.environ.get('TS_DB_PASSWORD', 'CHANGE_ME_PASSWORD'))
    r = subprocess.run(['psql', '-h', os.environ.get('TS_DB_HOST', 'localhost'), '-U', os.environ.get('TS_DB_USER', 'trustspace'),
                        '-d', os.environ.get('TS_DB_NAME', 'trustspace'), '-tAc', sql], capture_output=True, text=True, env=env)
    return r.stdout.strip()


def rand_credit():
    return '91140' + ''.join(random.choices('0123456789ABCDEFGHJKLMNPQRTUWXY', k=13))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=os.environ.get('TS_BASE', 'http://localhost:8080'))
    ap.add_argument('--redis-pwd', default=os.environ.get('TS_REDIS_PASSWORD', 'CHANGE_ME_PASSWORD'))
    a = ap.parse_args()
    suffix = ''.join(random.choices(string.ascii_uppercase, k=4))
    FIN = {'X-Space-Id': '1001'}

    print('== 1. 登录')
    admin = Client(a.base, a.redis_pwd); admin.login('ts_admin', 'admin123'); admin.s.headers.update(FIN)
    mgr = Client(a.base, a.redis_pwd); mgr.login('ts_manager1', 'admin123'); mgr.s.headers.update(FIN)
    mgr3 = Client(a.base, a.redis_pwd); mgr3.login('ts_manager3', 'admin123'); mgr3.s.headers.update(FIN)
    seller = Client(a.base, a.redis_pwd); seller.login('ts_seller', 'admin123'); seller.s.headers.update(FIN)
    ok('四账号登录', all([admin.token, mgr.token, mgr3.token, seller.token]))

    print('== 2. 入驻申请队列（P14）')
    r = admin.get('/trustspace/partner/apply/list', pageNum=1, pageSize=10, spaceId=0) if False else None
    all_ = Client(a.base, a.redis_pwd); all_.login('ts_admin', 'admin123')  # 无 X-Space-Id → 全空间
    r = all_.get('/trustspace/partner/apply/list', pageNum=1, pageSize=10)
    ok('全空间申请 ≥45 条（种子 45 + 冒烟遗留）', r.get('code') == 200 and r.get('total', 0) >= 45, str(r)[:200])
    r = all_.get('/trustspace/partner/apply/list', pageNum=1, pageSize=10, auditStatusList='PENDING')
    ok('待审核 ≥8 条', r.get('total', 0) >= 8, str(r)[:200])
    ok('默认排序待审核优先', all(x['auditStatus'] == 'PENDING' for x in (r.get('rows') or [])[:8]))
    r = admin.get('/trustspace/partner/apply/list', pageNum=1, pageSize=10)
    ok('X-Space-Id=1001 仅 FIN 空间', r.get('code') == 200 and all(x['spaceId'] == 1001 for x in r.get('rows') or []), str(r)[:200])
    fin_total = r.get('total')
    r = all_.get('/trustspace/partner/apply/list', pageNum=1, pageSize=10, joinChannels='INVEST,REFERRAL')
    ok('渠道过滤 INVEST,REFERRAL', r.get('code') == 200 and all(x['joinChannel'] in ('INVEST', 'REFERRAL') for x in r.get('rows') or []))
    row = (all_.get('/trustspace/partner/apply/list', pageNum=1, pageSize=1, auditStatusList='APPROVED').get('rows') or [{}])[0]
    ok('列表手机号掩码', '****' in (row.get('contactPhone') or ''), row.get('contactPhone'))
    ok('列表信用代码掩码', '********' in (row.get('creditCode') or ''), row.get('creditCode'))
    ok('列表含资质数 qualCount', (row.get('qualCount') or 0) >= 1, str(row.get('qualCount')))
    r = mgr3.get('/trustspace/partner/apply/list', pageNum=1, pageSize=10)
    ok('客户经理仅看本人代填', r.get('code') == 200 and r.get('total', 99) < fin_total, str(r)[:200])
    r = seller.get('/trustspace/partner/apply/list', pageNum=1, pageSize=10)
    ok('卖方无入驻审核权限（应 403/失败）', r.get('code') != 200, str(r)[:120])
    d = admin.get(f"/trustspace/partner/apply/{row['applyId']}")
    ok('详情含资质 / 流转日志字段', d.get('code') == 200 and 'qualifications' in d['data'] and 'logs' in d['data'], str(d)[:200])
    q = admin.get(f"/trustspace/partner/apply/{row['applyId']}/qualifications")
    ok('资质材料接口', q.get('code') == 200 and len(q.get('data') or []) >= 1, str(q)[:200])
    cnt = psql(f"select count(*) from ts_sensitive_view_log where obj_type='PARTNER_APPLY' and obj_id={row['applyId']} and action='ENTER_PREVIEW'")
    ok('资质预览已留痕 ENTER_PREVIEW', cnt.isdigit() and int(cnt) >= 1, cnt)

    print('== 3. 代填 → 提交 → 审核通过（P15 → P14）')
    credit = rand_credit()
    body = {'subjectName': f'冒烟科技有限公司{suffix}', 'creditCode': credit, 'subjectType': 'DATA_SERVICE', 'applyRole': 'SERVICE_PROVIDER',
            'industryCodes': 'FIN,CUL', 'legalPerson': '冒烟法人', 'contactName': '冒烟联系人', 'contactPhone': '13900001234',
            'contactEmail': f'smoke{suffix.lower()}@test.cn', 'registerAddress': '太原市小店区测试路 1 号', 'registerCapital': 1000,
            'establishDate': '2020-01-01', 'businessScope': '数据服务', 'capabilityDesc': '冒烟能力', 'joinChannel': 'INVEST',
            'joinDesc': '冒烟代填', 'qualifications': [
                {'qualType': 'LICENSE', 'qualName': '营业执照', 'certNo': 'SMK' + suffix, 'issuer': '山西省市场监督管理局', 'validFrom': '2020-01-01', 'validUntil': '2030-01-01', 'ossId': 5003},
                {'qualType': 'CERT', 'qualName': 'ISO27001', 'certNo': 'ISO' + suffix, 'validUntil': '2027-01-10', 'ossId': 5003}]}
    r = mgr.post('/trustspace/partner/apply/submit', dict(body, joinChannel='SELF'))
    ok('代填渠道 SELF 应被拒绝', r.get('code') != 200, str(r)[:160])
    r = mgr.post('/trustspace/partner/apply/submit', dict(body, qualifications=[body['qualifications'][1]]))
    ok('缺营业执照提交应失败', r.get('code') != 200, str(r)[:160])
    r = mgr.post('/trustspace/partner/apply/submit', dict(body, joinChannel='REFERRAL'))
    ok('推荐渠道未选推荐伙伴应失败', r.get('code') != 200, str(r)[:160])
    r = mgr.post('/trustspace/partner/apply/save', {'subjectName': body['subjectName'], 'creditCode': credit, 'joinChannel': 'INVEST'})
    ok('保存缺必填字段应失败（Bean 校验）', r.get('code') != 200, str(r)[:160])
    r = mgr.post('/trustspace/partner/apply/save', dict(body, qualifications=[]))
    ok('保存待提交 UNSUBMITTED（无资质亦可）', r.get('code') == 200 and r.get('data'), str(r)[:200])
    draft_id = r.get('data')
    d = mgr.get(f'/trustspace/partner/apply/{draft_id}')
    ok('待提交状态 & RZ 编号 & canEdit', d['data']['auditStatus'] == 'UNSUBMITTED' and str(d['data']['applyNo']).startswith('RZ') and d['data'].get('canEdit') is True, str(d)[:200])
    r = mgr3.get(f'/trustspace/partner/apply/{draft_id}')
    ok('其他客户经理不可看他人申请', r.get('code') != 200, str(r)[:120])
    r = mgr.post('/trustspace/partner/apply/submit', dict(body, applyId=draft_id))
    ok('提交审核', r.get('code') == 200, str(r)[:300])
    apply_id = r.get('data') or draft_id
    d = mgr.get(f'/trustspace/partner/apply/{apply_id}')
    ok('状态 PENDING，资质 2 条', d['data']['auditStatus'] == 'PENDING' and len(d['data']['qualifications']) == 2, str(d)[:200])
    todo = admin.get('/trustspace/todo/list', endType='SPACE', spaceId=1001, limit=50)
    ok('管理员待办含该申请', any(t.get('bizId') == apply_id or str(t.get('bizId')) == str(apply_id) for t in todo.get('data') or []), str(todo)[:200])
    r = mgr.post('/trustspace/partner/apply/submit', dict(body, applyId=None))
    ok('同主体重复提交应失败', r.get('code') != 200, str(r)[:160])
    r = mgr.post('/trustspace/partner/apply/approve', {'applyId': apply_id})
    ok('客户经理无审核权限', r.get('code') != 200, str(r)[:120])
    r = admin.post('/trustspace/partner/apply/reject', {'applyId': apply_id})
    ok('驳回不填意见应失败', r.get('code') != 200, str(r)[:160])
    unread_before = seller.get('/trustspace/message/unreadCount').get('data', 0)
    r = admin.post('/trustspace/partner/apply/approve', {'applyId': apply_id, 'opinion': '冒烟通过', 'accountUserId': None, 'partnerLevel': 'CORE'})
    ok('管理员审核通过', r.get('code') == 200 and r.get('data'), str(r)[:300])
    partner_id = r.get('data')
    d = admin.get(f'/trustspace/partner/apply/{apply_id}')
    ok('申请 APPROVED 并关联 partnerNo HB-FIN-', d['data']['auditStatus'] == 'APPROVED' and str(d['data'].get('partnerNo', '')).startswith('HB-FIN-'), str(d['data'].get('partnerNo')))
    ok('流转日志 ≥ 3 条', len(d['data'].get('logs') or []) >= 3, str(d['data'].get('logs'))[:200])
    p = admin.get(f'/trustspace/partner/{partner_id}')
    ok('伙伴档案：CORE / ACTIVE / 资质 2 条回填', p.get('code') == 200 and p['data']['partnerLevel'] == 'CORE' and p['data']['coopStatus'] == 'ACTIVE'
       and len(p['data'].get('qualifications') or []) == 2, str(p)[:300])
    ok('伙伴资质到期取最早 2027-01-10 → EXPIRING/VALID 计算', p['data'].get('qualExpireDate', '').startswith('2027-01-10'), str(p['data'].get('qualExpireDate')))
    ok('伙伴档案手机掩码 139****1234', p['data'].get('contactPhone') == '139****1234', p['data'].get('contactPhone'))
    done = psql(f"select status from ts_todo where biz_type='PARTNER_APPLY' and biz_id={apply_id}")
    ok('待办已办结 DONE', done == 'DONE', done)
    msg = psql(f"select count(*) from ts_message where biz_type='PARTNER_APPLY' and biz_id={apply_id} and msg_type='AUDIT_RESULT'")
    ok('已发审核结果消息', msg == '1', msg)
    r = mgr.get('/trustspace/message/list', pageNum=1, pageSize=5, unreadOnly='true')
    ok('代填人收件箱有未读审核结果', r.get('code') == 200 and any(m.get('bizId') == apply_id for m in r.get('rows') or []), str(r)[:200])
    r = admin.post('/trustspace/partner/apply/approve', {'applyId': apply_id, 'opinion': '再审'})
    ok('非 PENDING 不可重复审核', r.get('code') != 200, str(r)[:120])

    print('== 4. 驳回分支 + 绑定账号授角色')
    body2 = dict(body, subjectName=f'冒烟驳回公司{suffix}', creditCode=rand_credit(), contactEmail=f'rj{suffix.lower()}@test.cn')
    aid2 = mgr.post('/trustspace/partner/apply/submit', body2).get('data')
    r = admin.post('/trustspace/partner/apply/reject', {'applyId': aid2, 'opinion': '材料不全'})
    ok('驳回成功', r.get('code') == 200, str(r)[:160])
    d = mgr.get(f'/trustspace/partner/apply/{aid2}')
    ok('REJECTED + rejectReason + canEdit', d['data']['auditStatus'] == 'REJECTED' and d['data']['rejectReason'] == '材料不全' and d['data'].get('canEdit') is True, str(d)[:200])
    r = mgr.post('/trustspace/partner/apply/submit', dict(body2, applyId=aid2))
    ok('驳回后可重新提交', r.get('code') == 200, str(r)[:160])
    # 绑定 ts_portal(1008) 授 SELLER 角色 15 —— 先解绑上一次冒烟遗留，保证脚本可重复运行
    psql("update ts_partner set account_user_id=null where account_user_id=1008 and partner_name like '冒烟绑定公司%'")
    psql("delete from sys_user_role where user_id=1008 and role_id=15")
    body3 = dict(body, subjectName=f'冒烟绑定公司{suffix}', creditCode=rand_credit(), applyRole='SELLER', contactEmail=f'bd{suffix.lower()}@test.cn')
    aid3 = mgr.post('/trustspace/partner/apply/submit', body3).get('data')
    r = admin.post('/trustspace/partner/apply/approve', {'applyId': aid3, 'accountUserId': 1006})
    ok('已绑定账号(ts_seller)再绑应失败', r.get('code') != 200, str(r)[:160])
    r = admin.post('/trustspace/partner/apply/approve', {'applyId': aid3, 'accountUserId': 1008})
    ok('通过并绑定 ts_portal 账号', r.get('code') == 200, str(r)[:200])
    roles = psql("select string_agg(role_id::text, ',' order by role_id) from sys_user_role where user_id=1008")
    ok('ts_portal 已授卖方角色 15', '15' in roles.split(','), roles)
    portal = Client(a.base, a.redis_pwd); portal.login('ts_portal', 'admin123')
    r = portal.get('/trustspace/partner/mine')
    ok('绑定账号 /partner/mine 返回伙伴', r.get('code') == 200 and (r.get('data') or {}).get('partnerId') == r.get('data', {}).get('partnerId') and r.get('data'), str(r)[:200])
    r = mgr.delete(f'/trustspace/partner/apply/{aid3}')
    ok('已通过申请不可删除', r.get('code') != 200, str(r)[:120])

    print('== 5. 伙伴档案（P16）/ 伙伴管理（P18）')
    r = all_.get('/trustspace/partner/list', pageNum=1, pageSize=10)
    ok('全空间伙伴 ≥ 37（35 种子 + 2 新增）', r.get('code') == 200 and r.get('total', 0) >= 37, str(r.get('total')))
    r = admin.get('/trustspace/partner/list', pageNum=1, pageSize=10, keyword='HB-FIN-00001')
    row = (r.get('rows') or [{}])[0]
    ok('编号检索 HB-FIN-00001 金信征信', row.get('partnerName', '').startswith('山西金信'), str(row)[:120])
    ok('列表手机号 138****1006', row.get('contactPhone') == '138****1006', row.get('contactPhone'))
    pid = row.get('partnerId')
    r = admin.get('/trustspace/partner/list', pageNum=1, pageSize=10, partnerLevels='STRATEGIC', coopStatusList='ACTIVE')
    ok('分级 + 状态过滤', r.get('code') == 200 and all(x['partnerLevel'] == 'STRATEGIC' and x['coopStatus'] == 'ACTIVE' for x in r.get('rows') or []))
    r = all_.get('/trustspace/partner/list', pageNum=1, pageSize=10, expiringOnly='true')
    ok('资质预警过滤 expiringOnly', r.get('code') == 200 and all(x['qualStatus'] in ('EXPIRING', 'EXPIRED') for x in r.get('rows') or []), str(r)[:200])
    r = admin.get('/trustspace/partner/list', pageNum=1, pageSize=5, orderByColumn='ratingScore', isAsc='desc')
    rows = r.get('rows') or []
    scores = [float(x['ratingScore']) for x in rows if x.get('ratingScore') is not None]
    ok('排序白名单 ratingScore desc', r.get('code') == 200 and scores == sorted(scores, reverse=True), str(scores))
    before = psql(f"select count(*) from ts_sensitive_view_log where obj_type='PARTNER' and obj_id={pid} and action='VIEW_PLAIN'")
    r = admin.get(f'/trustspace/partner/{pid}/full')
    ok('查看完整联系方式返回明文', r.get('code') == 200 and r['data'].get('contactPhone') == '13801001006', str(r)[:200])
    after = psql(f"select count(*) from ts_sensitive_view_log where obj_type='PARTNER' and obj_id={pid} and action='VIEW_PLAIN'")
    ok('ts_sensitive_view_log 留痕 +1', int(after) == int(before) + 1, f'{before}->{after}')
    r = mgr3.get(f'/trustspace/partner/{pid}/full')
    ok('客户经理无 viewContact 权限', r.get('code') != 200, str(r)[:120])
    r = seller.get('/trustspace/partner/list', pageNum=1, pageSize=10)
    ok('卖方无伙伴列表权限', r.get('code') != 200, str(r)[:120])
    r = seller.get('/trustspace/partner/mine')
    ok('卖方 /mine 绑定金信征信', r.get('code') == 200 and (r.get('data') or {}).get('partnerNo') == 'HB-FIN-00001', str(r)[:160])
    d = admin.get(f'/trustspace/partner/{pid}')
    ok('详情 4 页签字段齐全', all(k in d['data'] for k in ('qualifications', 'coopLogs', 'levelLogs')), str(d)[:200])
    r = admin.put('/trustspace/partner/edit', {'partnerId': pid, 'capabilityTags': '风控模型,API服务,冒烟标签', 'regionCity': '太原市', 'intro': '冒烟编辑'})
    ok('编辑档案', r.get('code') == 200, str(r)[:160])
    r = admin.put('/trustspace/partner/edit', {'partnerId': pid, 'capabilityTags': ','.join(f't{i}' for i in range(11))})
    ok('能力标签 >10 应失败', r.get('code') != 200, str(r)[:120])
    cur = admin.get(f'/trustspace/partner/{pid}')['data']['partnerLevel']
    r = admin.put(f'/trustspace/partner/{pid}/level', {'toLevel': cur, 'reason': '同级'})
    ok('同级调整应失败', r.get('code') != 200, str(r)[:120])
    target = 'CORE' if cur != 'CORE' else 'NORMAL'
    r = admin.put(f'/trustspace/partner/{pid}/level', {'toLevel': target, 'reason': '冒烟调级'})
    ok('分级调整', r.get('code') == 200, str(r)[:160])
    d = admin.get(f'/trustspace/partner/{pid}')
    ok('level_log 新增 & 等级变更', d['data']['partnerLevel'] == target and any(l['toLevel'] == target for l in d['data']['levelLogs']), str(d['data']['levelLogs'])[:200])
    admin.put(f'/trustspace/partner/{pid}/level', {'toLevel': cur, 'reason': '冒烟还原'})
    r = admin.put(f'/trustspace/partner/{partner_id}/status', {'coopStatus': 'PAUSED', 'reason': '冒烟暂停'})
    ok('合作状态 → PAUSED', r.get('code') == 200, str(r)[:160])
    r = admin.get(f'/trustspace/partner/{partner_id}/coop', logType='STATUS')
    ok('合作记录含 STATUS', r.get('code') == 200 and any('PAUSED' == x.get('result') for x in r.get('data') or []), str(r)[:200])
    r = admin.post(f'/trustspace/partner/{partner_id}/coop', {'logType': 'RATING', 'title': '冒烟评级', 'score': 4.5, 'content': '表现良好'})
    ok('录入评级', r.get('code') == 200, str(r)[:160])
    d = admin.get(f'/trustspace/partner/{partner_id}')
    ok('评分回写 4.5', str(d['data'].get('ratingScore')) in ('4.5', '4.50'), str(d['data'].get('ratingScore')))
    r = admin.post(f'/trustspace/partner/{partner_id}/coop', {'logType': 'RATING', 'title': '无分', 'content': 'x'})
    ok('评级缺评分应失败', r.get('code') != 200, str(r)[:120])
    resp = admin.s.post(a.base + '/trustspace/partner/export', headers=admin._h(), params={'partnerLevels': 'STRATEGIC'})
    ok('导出 Excel', resp.status_code == 200 and 'sheet' in resp.headers.get('Content-Type', '') or resp.content[:2] == b'PK', resp.headers.get('Content-Type'))
    # 第 5 轮：导出守卫（统一规则 W5-R4-6）—— SQL 造 5001 行夹具（W3 ID 段 220001–225001），超限须提示而非静默截断；结束清理
    psql("delete from ts_partner where partner_id between 220001 and 225001")
    psql("insert into ts_partner (partner_id, partner_no, space_id, partner_name, credit_code, subject_type, partner_level, coop_status, qual_status, del_flag, create_time) "
         "select 220000+g, 'ZZ-GUARD-'||lpad(g::text,5,'0'), 1001, '导出守卫夹具'||g, '91GUARD'||lpad(g::text,11,'0'), 'ENTERPRISE', 'NORMAL', 'ACTIVE', 'VALID', '0', now() from generate_series(1,5001) g")
    try:
        ok('导出守卫夹具 5001 行已造', psql('select count(*) from ts_partner where partner_id between 220001 and 225001') == '5001')
        g = admin.s.post(a.base + '/trustspace/partner/export', headers=admin._h(), params={'keyword': '导出守卫夹具'})
        gj = g.json() if 'json' in g.headers.get('Content-Type', '') else {}
        ok('导出 >5000 行 → 提示「导出结果超过 5000 行，请缩小筛选范围」（不静默截断）', gj.get('code') == 500 and '超过 5000 行' in str(gj.get('msg')) and '缩小筛选范围' in str(gj.get('msg')), str(gj)[:160])
        g2 = admin.s.post(a.base + '/trustspace/partner/export', headers=admin._h(), params={'keyword': '导出守卫夹具1'})
        ok('缩小筛选后导出成功（Excel）', g2.status_code == 200 and ('sheet' in g2.headers.get('Content-Type', '') or g2.content[:2] == b'PK'), g2.headers.get('Content-Type'))
    finally:
        psql("delete from ts_partner where partner_id between 220001 and 225001")
    ok('导出守卫夹具已清理', psql('select count(*) from ts_partner where partner_id between 220001 and 225001') == '0')

    print('== 6. 消息中心（P19）')
    r = seller.get('/trustspace/message/unreadCount')
    ok('unreadCount 返回 data:number', r.get('code') == 200 and isinstance(r.get('data'), int), str(r)[:120])
    n0 = r.get('data')
    r = seller.get('/trustspace/message/list', pageNum=1, pageSize=20)
    ok('收件箱列表 readFlag 字段', r.get('code') == 200 and all('readFlag' in m for m in r.get('rows') or []), str(r)[:200])
    r = seller.get('/trustspace/message/list', pageNum=1, pageSize=20, unreadOnly='true')
    ok('仅未读数量 == unreadCount', r.get('total') == n0, f'{r.get("total")} vs {n0}')
    unread = (r.get('rows') or [{}])[0]
    if unread.get('messageId'):
        r = seller.put(f"/trustspace/message/{unread['messageId']}/read")
        ok('标记已读', r.get('code') == 200, str(r)[:120])
        ok('未读数 -1', seller.get('/trustspace/message/unreadCount').get('data') == n0 - 1)
    r = admin.put('/trustspace/message/999999999/read')
    ok('标记不存在/非本人消息应失败', r.get('code') != 200, str(r)[:120])
    r = seller.get('/trustspace/message/list', pageNum=1, pageSize=20, msgTypes='TASK_REMIND')
    ok('类型过滤 TASK_REMIND', r.get('code') == 200 and all(m['msgType'] == 'TASK_REMIND' for m in r.get('rows') or []))
    r = seller.post('/trustspace/message/publish', {'msgType': 'NOTICE', 'title': 'x', 'targetType': 'ALL'})
    ok('卖方无发布权限', r.get('code') != 200, str(r)[:120])
    m_before = mgr.get('/trustspace/message/unreadCount').get('data')
    l_before = Client(a.base, a.redis_pwd); l_before.login('ts_leader', 'admin123')
    lb = l_before.get('/trustspace/message/unreadCount').get('data')
    r = admin.post('/trustspace/message/publish', {'msgType': 'NOTICE', 'title': f'冒烟 ROLE 通知 {suffix}', 'content': '仅客户经理可见', 'targetType': 'ROLE', 'targetIds': ['ts_account_manager']})
    ok('发布 ROLE 通知', r.get('code') == 200 and r.get('data'), str(r)[:160])
    ok('目标角色未读 +1', mgr.get('/trustspace/message/unreadCount').get('data') == m_before + 1)
    ok('非目标角色未读不变', l_before.get('/trustspace/message/unreadCount').get('data') == lb)
    r = admin.get('/trustspace/message/list', pageNum=1, pageSize=5, sentByMe='true')
    ok('我发布的含触达/已读统计', r.get('code') == 200 and (r.get('rows') or [{}])[0].get('targetCount', 0) >= 4, str(r)[:200])
    r = admin.post('/trustspace/message/publish', {'msgType': 'NOTICE', 'title': 'x', 'targetType': 'USER', 'targetIds': []})
    ok('USER 目标为空应失败', r.get('code') != 200, str(r)[:120])
    r = admin.post('/trustspace/message/publish', {'msgType': 'BAD', 'title': 'x', 'targetType': 'ALL'})
    ok('非法消息类型应失败', r.get('code') != 200, str(r)[:120])
    r = admin.post('/trustspace/message/publish', {'msgType': 'NOTICE', 'title': f'冒烟 SPACE 通知 {suffix}', 'targetType': 'SPACE'})
    ok('发布 SPACE 通知（X-Space-Id=1001）', r.get('code') == 200, str(r)[:160])
    r = mgr.put('/trustspace/message/readAll')
    ok('全部已读', r.get('code') == 200 and r.get('data', 0) >= 1, str(r)[:120])
    ok('全部已读后未读 0', mgr.get('/trustspace/message/unreadCount').get('data') == 0)

    # ------------------------------------------------------------------ 第 3 轮新增：P17 / P18 / P20
    # 约定：不写死种子计数（≥）；负向权限用 ts_manager2（角色 13 客户经理）；末尾自清理本段新增数据。
    mgr2 = Client(a.base, a.redis_pwd); mgr2.login('ts_manager2', 'admin123'); mgr2.s.headers.update(FIN)
    provider = Client(a.base, a.redis_pwd); provider.login('ts_provider', 'admin123'); provider.s.headers.update(FIN)
    cleanup_tasks, cleanup_caps = [], []

    print('== 7. 生态能力目录（P17）')
    cap_total = admin.get('/trustspace/capability/list', pageNum=1, pageSize=5).get('total', 0)
    ok('能力目录可读 ≥1', cap_total >= 1, str(cap_total))
    r = seller.get('/trustspace/capability/list', pageNum=1, pageSize=5)
    ok('登录即可读目录（卖方，供 W4 复用）', r.get('code') == 200, str(r)[:120])
    r = admin.post('/trustspace/capability/add', {'capSource': 'INTERNAL', 'capabilityName': f'冒烟内部能力{suffix}', 'capabilityType': 'TECH', 'serviceContent': '无服务商'})
    ok('INTERNAL 无服务商应失败', r.get('code') != 200, str(r)[:120])
    r = admin.post('/trustspace/capability/add', {'capSource': 'PARTNER', 'capabilityName': f'冒烟伙伴能力{suffix}', 'capabilityType': 'TECH', 'serviceContent': '缺 partnerId'})
    ok('PARTNER 缺 partnerId 应失败', r.get('code') != 200, str(r)[:120])
    r = admin.post('/trustspace/capability/add', {'capSource': 'INTERNAL', 'capabilityName': f'冒烟内部能力{suffix}', 'capabilityType': 'TECH', 'serviceContent': '模型评估',
                                                  'sceneTags': '信贷,风控', 'providerUserIds': [1002, 1003]})
    ok('登记 INTERNAL 能力', r.get('code') == 200 and r.get('data'), str(r)[:160])
    cap_id = r.get('data')
    if cap_id:
        cleanup_caps.append(cap_id)
        d = admin.get(f'/trustspace/capability/{cap_id}')
        ok('NL 编号 + 服务商姓名回填', str(d['data'].get('capabilityNo', '')).startswith('NL') and '王芳' in (d['data'].get('providerNames') or ''), str(d)[:200])
        r = admin.put('/trustspace/capability/edit', {'capabilityId': cap_id, 'capSource': 'INTERNAL', 'capabilityName': f'冒烟内部能力{suffix}改', 'capabilityType': 'TECH',
                                                      'serviceContent': '模型评估+', 'sceneTags': '信贷', 'providerUserIds': [1002]})
        ok('编辑能力', r.get('code') == 200, str(r)[:120])
        r = mgr2.put('/trustspace/capability/edit', {'capabilityId': cap_id, 'capSource': 'INTERNAL', 'capabilityName': 'x', 'capabilityType': 'TECH', 'serviceContent': 'x', 'providerUserIds': [1002]})
        ok('客户经理(ts_manager2)无编辑权限', r.get('code') != 200, str(r)[:120])
        r = mgr2.s.put(a.base + f'/trustspace/capability/{cap_id}/toggle', headers=mgr2._h(), params={'enable': 'false'}).json()
        ok('客户经理(ts_manager2)无启停权限', r.get('code') != 200, str(r)[:120])
        r = admin.s.put(a.base + f'/trustspace/capability/{cap_id}/disable', headers=admin._h()).json()
        ok('停用 /disable 别名', r.get('code') == 200, str(r)[:120])
        ok('status=1 已停用', admin.get(f'/trustspace/capability/{cap_id}')['data'].get('status') == '1')
        r = admin.get('/trustspace/capability/list', pageNum=1, pageSize=50, status='0')
        ok('status=0 过滤不含停用项', all(str(x['capabilityId']) != str(cap_id) for x in r.get('rows') or []))
        r = admin.s.put(a.base + f'/trustspace/capability/{cap_id}/toggle', headers=admin._h(), params={'enable': 'true'}).json()
        ok('重新启用', r.get('code') == 200 and admin.get(f'/trustspace/capability/{cap_id}')['data'].get('status') == '0', str(r)[:120])
    r = admin.post('/trustspace/capability/add', {'capSource': 'PARTNER', 'partnerId': 91003, 'capabilityName': f'冒烟伙伴能力{suffix}', 'capabilityType': 'SOLUTION', 'serviceContent': '实景建模', 'sceneTags': '测绘'})
    ok('登记 PARTNER 能力（91003）', r.get('code') == 200 and r.get('data'), str(r)[:160])
    if r.get('data'):
        cleanup_caps.append(r['data'])
        r = admin.get('/trustspace/capability/list', pageNum=1, pageSize=50, capSource='PARTNER')
        ok('capSource=PARTNER 过滤', r.get('code') == 200 and all(x['capSource'] == 'PARTNER' for x in r.get('rows') or []))

    print('== 8. 伙伴管理（P18）')
    r = admin.get('/trustspace/partner/91001/contribution')
    ok('贡献明细：订单经 Phase1OrderGateway 聚合', r.get('code') == 200 and all(k in r['data'] for k in ('orderCount', 'orderAmount', 'recentOrders', 'manualContribution', 'ratingCount', 'taskTotal', 'taskAccepted')), str(r)[:200])
    r = mgr2.get('/trustspace/partner/91002/contribution')
    ok('客户经理(ts_manager2)可看本人管理伙伴(91002)贡献', r.get('code') == 200, str(r)[:120])
    r = mgr2.get('/trustspace/partner/91001/contribution')
    ok('客户经理(ts_manager2)不可看他人管理伙伴(91001)贡献（数据权限）', r.get('code') != 200, str(r)[:120])
    r = mgr2.put('/trustspace/partner/91003/status', {'coopStatus': 'PAUSED', 'reason': 'x'})
    ok('客户经理(ts_manager2)无状态维护权限', r.get('code') != 200, str(r)[:120])
    r = admin.put('/trustspace/partner/91003/status', {'coopStatus': 'PAUSED'})
    ok('状态变更缺原因应失败', r.get('code') != 200, str(r)[:120])
    r = admin.post('/trustspace/partner/91003/coop', {'logType': 'CONTRIBUTION', 'title': f'冒烟贡献{suffix}', 'amount': 1234.5, 'content': '手工贡献'})
    ok('录入贡献 CONTRIBUTION', r.get('code') == 200, str(r)[:120])
    contrib = admin.get('/trustspace/partner/91003/contribution')['data']
    ok('贡献明细 manualContribution ≥ 1234.5', float(contrib.get('manualContribution') or 0) >= 1234.5, str(contrib.get('manualContribution')))

    print('== 9. 任务协同（P20）')
    FUTURE = '2030-12-31 18:00:00'
    base_task = {'taskType': 'MATERIAL', 'priority': 'HIGH', 'deadline': FUTURE, 'description': '冒烟任务说明'}
    t0 = admin.get('/trustspace/task/list', pageNum=1, pageSize=5)
    ok('运营侧任务列表 ≥1（含 overdue / actions 字段）', t0.get('code') == 200 and t0.get('total', 0) >= 1 and all('overdue' in x and 'actions' in x for x in t0.get('rows') or []), str(t0)[:200])
    r = admin.get('/trustspace/task/list', pageNum=1, pageSize=50, overdueOnly='true')
    ok('overdueOnly 过滤全部 OVERDUE', r.get('code') == 200 and all(x['taskStatus'] == 'OVERDUE' and x['overdue'] for x in r.get('rows') or []), str(r)[:200])
    r = seller.get('/trustspace/task/list', pageNum=1, pageSize=5)
    ok('卖方(角色 15)有 ts:task:query 可读列表（仅可见与己相关）', r.get('code') == 200, str(r)[:120])
    r = admin.post('/trustspace/task/create', dict(base_task, title=f'冒烟-暂停伙伴{suffix}', receivers=[{'receiverType': 'PARTNER', 'partnerId': 91004}]))
    ok('分派给 PAUSED 伙伴(91004)应被拒', r.get('code') != 200 and '不可分派' in str(r.get('msg', '')), str(r)[:160])
    r = admin.post('/trustspace/task/create', dict(base_task, title=f'冒烟-过去截止{suffix}', deadline='2020-01-01 00:00:00', receivers=[{'receiverType': 'PARTNER', 'partnerId': 91003}]))
    ok('截止时间已过应失败（@Future）', r.get('code') != 200, str(r)[:120])
    r = admin.post('/trustspace/task/create', dict(base_task, title=f'冒烟-无受理人{suffix}', receivers=[]))
    ok('无受理人应失败', r.get('code') != 200, str(r)[:120])
    r = mgr2.post('/trustspace/task/create', dict(base_task, title=f'冒烟-越权{suffix}', receivers=[{'receiverType': 'PARTNER', 'partnerId': 91003}]))
    ok('客户经理(ts_manager2)无分派权限', r.get('code') != 200, str(r)[:120])
    p_unread0 = provider.get('/trustspace/message/unreadCount').get('data')
    r = admin.post('/trustspace/task/create', dict(base_task, title=f'冒烟-主流程{suffix}', refType='PRODUCT', refName='冒烟产品', receivers=[{'receiverType': 'PARTNER', 'partnerId': 91003}]))
    ok('创建并分派给 ACTIVE 伙伴 91003（ts_provider）', r.get('code') == 200 and r.get('data'), str(r)[:160])
    tid = r.get('data')
    if tid:
        cleanup_tasks.append(tid)
        d = admin.get(f'/trustspace/task/{tid}')['data']
        ok('RW 编号 + PENDING_ACCEPT + 受理人 1 条 + 日志 ≥2', str(d.get('taskNo', '')).startswith('RW') and d['taskStatus'] == 'PENDING_ACCEPT' and len(d['receivers']) == 1 and len(d['logs']) >= 2, str(d)[:200])
        ok('详情含 spaceCode=FIN 且 PARTNER 受理人带 partnerId（供「查看伙伴门户主页」/space/fin/merchant?partnerId=）', d.get('spaceCode') == 'FIN' and d['receivers'][0]['receiverType'] == 'PARTNER' and d['receivers'][0].get('partnerId') == 91003, str(d.get('spaceCode')))
        todo = psql(f"select status from ts_todo where biz_type='TASK' and biz_id={tid} and todo_type='TASK_ACCEPT' and assignee_id='1007'")
        ok('受理人待办 TASK_ACCEPT PENDING（perms ts:task:accept，ECO 端）', todo == 'PENDING', todo)
        ok('受理人收到 TASK_REMIND 消息（未读 +1）', provider.get('/trustspace/message/unreadCount').get('data') == p_unread0 + 1)
        ok('伙伴合作记录 TASK +1', psql(f"select count(*) from ts_partner_coop_log where partner_id=91003 and log_type='TASK' and ref_id={tid}") == '1')
        r = provider.get('/trustspace/task/my', pageNum=1, pageSize=50)
        mine = next((x for x in r.get('rows') or [] if str(x['taskId']) == str(tid)), None)
        ok('伙伴侧 /my 可见且 actions 含 accept', mine is not None and 'accept' in (mine.get('actions') or []), str(mine)[:160])
        r = seller.get(f'/trustspace/task/{tid}')
        ok('非受理人卖方不可看详情', r.get('code') != 200, str(r)[:120])
        r = provider.post('/trustspace/task/deliver', {'taskId': tid, 'ossIds': [5001]})
        ok('未受理不可交付', r.get('code') != 200, str(r)[:120])
        r = admin.post('/trustspace/task/accept', {'taskId': tid})
        ok('非受理人不可受理', r.get('code') != 200, str(r)[:120])
        r = provider.post('/trustspace/task/accept', {'taskId': tid})
        ok('ts_provider 受理', r.get('code') == 200, str(r)[:120])
        ok('任务 IN_PROGRESS & 待办办结', admin.get(f'/trustspace/task/{tid}')['data']['taskStatus'] == 'IN_PROGRESS'
           and psql(f"select status from ts_todo where biz_type='TASK' and biz_id={tid} and todo_type='TASK_ACCEPT'") == 'DONE')
        r = provider.post('/trustspace/task/accept', {'taskId': tid})
        ok('重复受理应失败', r.get('code') != 200, str(r)[:120])
        r = provider.post('/trustspace/task/deliver', {'taskId': tid, 'ossIds': []})
        ok('交付无文件应失败', r.get('code') != 200, str(r)[:120])
        r = provider.post('/trustspace/task/deliver', {'taskId': tid, 'ossIds': [5001, 5002], 'opinion': '第一版'})
        ok('交付 2 个文件并提交验收', r.get('code') == 200, str(r)[:160])
        d = admin.get(f'/trustspace/task/{tid}')['data']
        ok('PENDING_ACCEPTANCE + 交付物 2 条 v1 SUBMITTED + url', d['taskStatus'] == 'PENDING_ACCEPTANCE' and len(d['deliverables']) == 2
           and all(x['versionNo'] == 1 and x['status'] == 'SUBMITTED' and x.get('url') for x in d['deliverables']), str(d.get('deliverables'))[:200])
        ok('运营侧 actions 含 acceptance/reject', 'acceptance' in d['actions'] and 'reject' in d['actions'], str(d['actions']))
        ok('分派人待办 TASK_ACCEPTANCE 生成', psql(f"select count(*) from ts_todo where biz_type='TASK' and biz_id={tid} and todo_type='TASK_ACCEPTANCE' and status='PENDING'") == '1')
        r = admin.post('/trustspace/task/reject', {'taskId': tid})
        ok('驳回不填原因应失败', r.get('code') != 200, str(r)[:120])
        r = mgr2.post('/trustspace/task/reject', {'taskId': tid, 'opinion': 'x'})
        ok('客户经理(ts_manager2)无驳回权限', r.get('code') != 200, str(r)[:120])
        first = d['deliverables'][0]['deliverableId']
        r = admin.post('/trustspace/task/reject', {'taskId': tid, 'deliverableIds': [first], 'opinion': '格式不符，请重传'})
        ok('逐项驳回 1 个交付物', r.get('code') == 200, str(r)[:160])
        d = admin.get(f'/trustspace/task/{tid}')['data']
        rej = [x for x in d['deliverables'] if x['status'] == 'REJECTED']
        ok('任务 REJECTED，仅 1 条交付物 REJECTED 且带原因', d['taskStatus'] == 'REJECTED' and len(rej) == 1 and rej[0]['rejectReason'] == '格式不符，请重传', str(d['deliverables'])[:200])
        ok('伙伴侧 actions 含 deliver（可重传）', 'deliver' in (provider.get(f'/trustspace/task/{tid}')['data'].get('actions') or []))
        r = provider.post('/trustspace/task/deliver', {'taskId': tid, 'ossIds': [5003], 'opinion': '第二版'})
        ok('重传 → 版本 v2', r.get('code') == 200 and max(x['versionNo'] for x in admin.get(f'/trustspace/task/{tid}')['data']['deliverables']) == 2, str(r)[:120])
        r = admin.post('/trustspace/task/acceptance', {'taskId': tid, 'score': 9})
        ok('评分 >5 应失败', r.get('code') != 200, str(r)[:120])
        acc_before = psql("select count(*) from ts_partner_coop_log where partner_id=91003 and log_type='ACCEPT'")
        r = admin.post('/trustspace/task/acceptance', {'taskId': tid, 'score': 4.5, 'opinion': '验收通过'})
        ok('验收通过（评分 4.5）', r.get('code') == 200, str(r)[:160])
        d = admin.get(f'/trustspace/task/{tid}')['data']
        ok('任务 DONE + finishTime + 当前版本交付物 ACCEPTED + actions 空', d['taskStatus'] == 'DONE' and d.get('finishTime')
           and all(x['status'] == 'ACCEPTED' for x in d['deliverables'] if x['status'] != 'REJECTED') and not d['actions'], str(d)[:200])
        ok('合作记录 ACCEPT +1 并回写评分', int(psql("select count(*) from ts_partner_coop_log where partner_id=91003 and log_type='ACCEPT'")) == int(acc_before) + 1
           and psql('select rating_score from ts_partner where partner_id=91003') not in ('', None))
        ok('验收待办办结', psql(f"select count(*) from ts_todo where biz_type='TASK' and biz_id={tid} and status='PENDING'") == '0')
        r = admin.post('/trustspace/task/assign', {'taskId': tid, 'receivers': [{'receiverType': 'STAFF', 'receiverId': 1003}]})
        ok('已完成任务不可再分派', r.get('code') != 200, str(r)[:120])
    # 转交 + 追加分派分支
    r = admin.post('/trustspace/task/create', dict(base_task, title=f'冒烟-转交{suffix}', receivers=[{'receiverType': 'STAFF', 'receiverId': 1003}, {'receiverType': 'PARTNER', 'partnerId': 91003}]))
    ok('创建双受理人任务（内部 1003 + 伙伴 91003）', r.get('code') == 200 and r.get('data'), str(r)[:160])
    tid2 = r.get('data')
    if tid2:
        cleanup_tasks.append(tid2)
        d = admin.get(f'/trustspace/task/{tid2}')['data']
        ok('receiverNames 含两人', '、' in (d.get('receiverNames') or ''), d.get('receiverNames'))
        r = admin.post('/trustspace/task/assign', {'taskId': tid2, 'receivers': [{'receiverType': 'STAFF', 'receiverId': 1003}]})
        ok('重复受理人不可追加', r.get('code') != 200, str(r)[:120])
        r = admin.post('/trustspace/task/assign', {'taskId': tid2, 'receivers': [{'receiverType': 'STAFF', 'receiverId': 1004}]})
        ok('追加受理人 1004', r.get('code') == 200, str(r)[:120])
        r = mgr2.get('/trustspace/task/my', pageNum=1, pageSize=50)
        ok('ts_manager2 /my 可见被追加任务', any(str(x['taskId']) == str(tid2) for x in r.get('rows') or []), str(r.get('total')))
        from_id = next(x['id'] for x in admin.get(f'/trustspace/task/{tid2}')['data']['receivers'] if x['receiverId'] == 1003)
        r = admin.post('/trustspace/task/transfer', {'taskId': tid2, 'fromReceiverId': from_id, 'receivers': [{'receiverType': 'STAFF', 'receiverId': 1003}]})
        ok('转交给自己应失败', r.get('code') != 200, str(r)[:120])
        r = admin.post('/trustspace/task/transfer', {'taskId': tid2, 'fromReceiverId': from_id, 'receivers': [{'receiverType': 'STAFF', 'receiverId': 1002}], 'opinion': '人员调整'})
        ok('管理员转交 1003 → 1002', r.get('code') == 200, str(r)[:160])
        rs = admin.get(f'/trustspace/task/{tid2}')['data']['receivers']
        ok('原受理 TRANSFERRED，新受理 PENDING_ACCEPT 且 transferredFrom 关联', any(x['receiverId'] == 1003 and x['status'] == 'TRANSFERRED' for x in rs)
           and any(x['receiverId'] == 1002 and x['status'] == 'PENDING_ACCEPT' and x.get('transferredFrom') == from_id for x in rs), str(rs)[:240])
        r = provider.post('/trustspace/task/transfer', {'taskId': tid2, 'receivers': [{'receiverType': 'STAFF', 'receiverId': 1005}], 'opinion': '伙伴自转'})
        ok('伙伴自行转交本人受理记录', r.get('code') == 200, str(r)[:160])
        ok('伙伴 /my 不再含已转交任务', all(str(x['taskId']) != str(tid2) for x in provider.get('/trustspace/task/my', pageNum=1, pageSize=50).get('rows') or []))
        r = admin.get('/trustspace/task/list', pageNum=1, pageSize=50, receiverId=1005)
        ok('receiverId 过滤命中转入人', any(str(x['taskId']) == str(tid2) for x in r.get('rows') or []), str(r.get('total')))
        r = admin.get(f'/trustspace/task/{tid2}/logs')
        ok('日志含 TRANSFER ≥2', r.get('code') == 200 and sum(1 for l in r['data'] if l['action'] == 'TRANSFER') >= 2, str(r)[:200])
    r = admin.get('/trustspace/task/list', pageNum=1, pageSize=5, orderByColumn='deadline', isAsc='desc')
    ok('排序白名单 deadline desc', r.get('code') == 200, str(r)[:120])

    print('== 10. 任务逾期提醒（第 4 轮：手动触发 overdueScan，同日幂等）')
    r = mgr2.post('/trustspace/task/overdueScan')
    ok('客户经理(ts_manager2)无逾期扫描权限', r.get('code') != 200, str(r)[:120])
    # 固定夹具：API 受 @Future 约束，先正常创建再用 SQL 回拨截止时间（结束自清理）
    r = admin.post('/trustspace/task/create', dict(base_task, title=f'冒烟-逾期夹具{suffix}', receivers=[{'receiverType': 'PARTNER', 'partnerId': 91003}]))
    ok('创建逾期夹具任务', r.get('code') == 200 and r.get('data'), str(r)[:160])
    tid3 = r.get('data')
    if tid3:
        cleanup_tasks.append(tid3)
        psql(f"update ts_task set deadline = now() - interval '2 day' where task_id={tid3}")
        cnt_sql = f"select count(*) from ts_message where biz_type='TASK' and biz_id={tid3} and msg_type='TASK_REMIND' and title like '任务已逾期：%'"
        p_unread1 = provider.get('/trustspace/message/unreadCount').get('data')
        r = admin.post('/trustspace/task/overdueScan')
        ok('扫描返回 scanned/marked/notified/skipped', r.get('code') == 200 and all(k in r['data'] for k in ('scanned', 'marked', 'notified', 'skipped')), str(r)[:200])
        ok('夹具任务被提醒（notifiedTaskNos 含其编号）', any(no == admin.get(f'/trustspace/task/{tid3}')['data']['taskNo'] for no in r['data'].get('notifiedTaskNos') or []), str(r['data'].get('notifiedTaskNos'))[:200])
        ok('夹具任务状态置 OVERDUE', psql(f'select task_status from ts_task where task_id={tid3}') == 'OVERDUE')
        # 架构师 R4 修正：当天首次扫描（如刚重载 06 种子）会同时通知种子中已逾期的任务，受理人未读数增量 ≥1 而非恰好 1；
        # 精确对账改为「夹具的逾期消息恰 1 条且 target_ids 含受理人 1007」，未读数用 ≥ 断言
        ok('逾期消息 +1（受理人 + 分派人）', psql(cnt_sql) == '1'
           and '1007' in psql(f"select target_ids from ts_message where biz_type='TASK' and biz_id={tid3} and title like '任务已逾期：%'")
           and provider.get('/trustspace/message/unreadCount').get('data') >= p_unread1 + 1)
        msg_targets = psql(f"select target_ids from ts_message where biz_type='TASK' and biz_id={tid3} and title like '任务已逾期：%'")
        ok('消息目标含受理人 1007 与分派人 1001，routePath 指向 P20', '1007' in msg_targets and '1001' in msg_targets
           and psql(f"select route_path from ts_message where biz_type='TASK' and biz_id={tid3} and title like '任务已逾期：%'") == '/space-admin/eco/task', msg_targets)
        r2 = admin.post('/trustspace/task/overdueScan')
        ok('同日重复触发不重复发（消息仍 1 条，skipped ≥1）', psql(cnt_sql) == '1' and (r2.get('data') or {}).get('skipped', 0) >= 1, str(r2)[:160])
        r = admin.get('/trustspace/task/list', pageNum=1, pageSize=50, overdueOnly='true', keyword=f'逾期夹具{suffix}')
        ok('P20 overdueOnly 过滤可见夹具（overdue=true）', any(str(x['taskId']) == str(tid3) and x['overdue'] for x in r.get('rows') or []), str(r.get('total')))

    print('== 11. 跨包集成对账（第 4 轮：W2 门户 join → P14 → 通过 → 伙伴/角色/门户数商/W5 线索来源；W4 能力只读侧）')
    import requests as _rq
    anon_h = {'clientid': 'e5cd7e4891bf95d1d19206ce24a7b32e'}
    # ① 先解绑 ts_portal(1008) 遗留（含本段上次运行），保证可重复
    psql("update ts_partner set account_user_id=null where account_user_id=1008 and partner_name like '冒烟%'")  # 含 §4 的「冒烟绑定公司」
    psql("delete from sys_user_role where user_id=1008 and role_id=15")
    portal2 = Client(a.base, a.redis_pwd); portal2.login('ts_portal', 'admin123')
    cc = rand_credit()
    join_name = f'冒烟门户入驻{suffix}'
    jr = portal2.post('/trustspace/portal/join/submit', {'slug': 'fin', 'subjectName': join_name, 'creditCode': cc, 'subjectType': 'DATA_SERVICE', 'legalPerson': '门户法人',
                                                           'contactName': '门户联系人', 'contactPhone': '13700000001', 'contactEmail': f'join{suffix.lower()}@test.cn',
                                                           'licenseOssIds': [5003], 'applyRole': 'SELLER', 'industryCodes': ['FIN'], 'capabilityDesc': '门户自助入驻冒烟'})
    ok('W2 门户 join/submit 成功', jr.get('code') == 200 and jr.get('data'), str(jr)[:160])
    join_id = jr.get('data')
    if join_id:
        q = admin.get('/trustspace/partner/apply/list', pageNum=1, pageSize=50, auditStatusList='PENDING', joinChannels='SELF', keyword=join_name)
        ok('P14 队列可见（PENDING / 渠道 SELF）', any(str(x['applyId']) == str(join_id) and x['joinChannel'] == 'SELF' for x in q.get('rows') or []), str(q)[:200])
        ok('管理员待办含门户申请（perms ts:partnerApply:approve）', psql(f"select count(*) from ts_todo where biz_type='PARTNER_APPLY' and biz_id={join_id} and status='PENDING' and perms like '%partnerApply:approve%'") == '1')
        r = admin.post('/trustspace/partner/apply/approve', {'applyId': join_id, 'accountUserId': 1008, 'partnerLevel': 'NORMAL', 'opinion': '门户入驻冒烟通过'})
        ok('P14 审核通过并绑定 ts_portal', r.get('code') == 200, str(r)[:200])
        d = admin.get(f'/trustspace/partner/apply/{join_id}')['data']
        new_pid = psql(f"select partner_id from ts_partner where partner_name='{join_name}'")
        ok('ts_partner 生成（HB-FIN 编号 / ACTIVE）', new_pid.isdigit() and str(d.get('partnerNo', '')).startswith('HB-FIN-')
           and psql(f'select coop_status from ts_partner where partner_id={new_pid}') == 'ACTIVE', str(d.get('partnerNo')))
        roles = psql('select string_agg(role_id::text, \',\') from sys_user_role where user_id=1008')
        ok('ts_portal 授卖方角色 15', '15' in (roles or '').split(','), roles)
        mer = _rq.get(a.base + '/trustspace/portal/fin/merchant', params={'pageNum': 1, 'pageSize': 20, 'keyword': join_name}, headers=anon_h).json()
        ok('W2 门户数商列表（匿名）可见新伙伴', mer.get('code') == 200 and any(x.get('partnerName') == join_name for x in mer.get('rows') or []), str(mer)[:200])
        if new_pid.isdigit():
            md = _rq.get(a.base + f'/trustspace/portal/fin/merchant/{new_pid}', headers=anon_h).json()
            ok('W2 门户数商主页 200', md.get('code') == 200 and (md.get('data') or {}).get('partnerName') == join_name, str(md)[:160])
            opts = admin.get('/trustspace/clue/partners/options', keyword=join_name)
            ok('W5 线索来源 PARTNER 选项含新伙伴（只读 ts_partner ACTIVE）', opts.get('code') == 200 and any(str(o.get('partnerId')) == new_pid for o in opts.get('data') or []), str(opts)[:200])
            r = admin.put(f'/trustspace/partner/{new_pid}/status', {'coopStatus': 'PAUSED', 'reason': '冒烟：验证 W5 选项联动'})
            opts2 = admin.get('/trustspace/clue/partners/options', keyword=join_name)
            ok('伙伴 PAUSED 后 W5 选项不再包含', r.get('code') == 200 and all(str(o.get('partnerId')) != new_pid for o in opts2.get('data') or []), str(opts2)[:160])
            mer2 = _rq.get(a.base + '/trustspace/portal/fin/merchant', params={'pageNum': 1, 'pageSize': 20, 'keyword': join_name}, headers=anon_h).json()
            ok('伙伴 PAUSED 后门户数商不再展示', all(x.get('partnerName') != join_name for x in mer2.get('rows') or []), str(mer2.get('total')))
            portal2 = Client(a.base, a.redis_pwd); portal2.login('ts_portal', 'admin123')  # 授角色后重新登录刷新权限缓存
            portal_unread = portal2.get('/trustspace/message/list', pageNum=1, pageSize=20, msgTypes='AUDIT_RESULT')
            ok('申请人(ts_portal)重新登录后收到 AUDIT_RESULT 消息（角色 15 可读消息中心）', portal_unread.get('code') == 200 and any(str(m.get('bizId')) == str(join_id) for m in portal_unread.get('rows') or []), str(portal_unread)[:160])
    # ③ W4 能力只读侧（TsCapabilityView*，/trustspace/capability/query/**）读到 P17 新增 / 停用
    cap_name3 = f'冒烟跨包能力{suffix}'
    r = admin.post('/trustspace/capability/add', {'capSource': 'INTERNAL', 'capabilityName': cap_name3, 'capabilityType': 'EVALUATE', 'serviceContent': '跨包对账', 'sceneTags': '对账', 'providerUserIds': [1002]})
    ok('P17 登记能力（供 W4 读取）', r.get('code') == 200 and r.get('data'), str(r)[:160])
    cap3 = r.get('data')
    if cap3:
        cleanup_caps.append(cap3)
        w4 = admin.get('/trustspace/capability/query/list', pageNum=1, pageSize=20, keyword=cap_name3)
        ok('W4 /capability/query/list 读到新能力（字段 capabilityNo/capSource/status）', w4.get('code') == 200 and any(str(x.get('capabilityId')) == str(cap3) and x.get('status') == '0' and x.get('capabilityNo') for x in w4.get('rows') or []), str(w4)[:200])
        w4d = admin.get(f'/trustspace/capability/query/{cap3}')
        ok('W4 详情读到服务商 providerNames', w4d.get('code') == 200 and '王芳' in ((w4d.get('data') or {}).get('providerNames') or ''), str(w4d)[:200])
        admin.s.put(a.base + f'/trustspace/capability/{cap3}/disable', headers=admin._h())
        w4a = admin.get('/trustspace/capability/query/list', pageNum=1, pageSize=20, keyword=cap_name3, activeOnly='true')
        ok('P17 停用后 W4 activeOnly 不再返回', w4a.get('code') == 200 and all(str(x.get('capabilityId')) != str(cap3) for x in w4a.get('rows') or []), str(w4a.get('total')))
        w4b = admin.get('/trustspace/capability/query/list', pageNum=1, pageSize=20, keyword=cap_name3, activeOnly='false')
        ok('W4 activeOnly=false 仍可见且 status=1', any(str(x.get('capabilityId')) == str(cap3) and x.get('status') == '1' for x in w4b.get('rows') or []), str(w4b)[:160])
    r = mgr2.get('/trustspace/capability/query/list', pageNum=1, pageSize=5)
    ok('客户经理(ts_manager2)有 W4 只读权限 ts:capability:query', r.get('code') == 200, str(r)[:120])

    print('== 12. 自清理（本段新增任务 / 能力 / 冒烟贡献记录 / 门户入驻伙伴）')
    if join_id:
        new_pid = psql(f"select partner_id from ts_partner where partner_name='{join_name}'")
        if new_pid.isdigit():
            psql(f"delete from ts_partner_coop_log where partner_id={new_pid}; delete from ts_partner_level_log where partner_id={new_pid}; delete from ts_partner_qualification where partner_id={new_pid}; delete from ts_partner where partner_id={new_pid};")
        psql(f"delete from ts_todo where biz_type='PARTNER_APPLY' and biz_id={join_id}; delete from ts_approve_log where biz_type='PARTNER_APPLY' and biz_id={join_id}; "
             f"delete from ts_attachment where biz_type='PARTNER_APPLY' and biz_id={join_id}; delete from ts_message_read where message_id in (select message_id from ts_message where biz_id={join_id}); "
             f"delete from ts_message where biz_id={join_id}; delete from ts_partner_apply where apply_id={join_id};")
        psql("delete from sys_user_role where user_id=1008 and role_id=15")
        ok('门户入驻伙伴 / 申请已清理', psql(f"select count(*) from ts_partner where partner_name='{join_name}'") == '0')
    if cleanup_tasks:
        ids = ','.join(str(x) for x in cleanup_tasks)
        psql(f"delete from ts_task_log where task_id in ({ids}); delete from ts_task_deliverable where task_id in ({ids}); delete from ts_task_receiver where task_id in ({ids}); "
             f"delete from ts_todo where biz_type='TASK' and biz_id in ({ids}); delete from ts_attachment where biz_type='TASK' and biz_id in ({ids}); "
             f"delete from ts_partner_coop_log where ref_type='TASK' and ref_id in ({ids}); "
             f"delete from ts_message_read where message_id in (select message_id from ts_message where biz_type='TASK' and biz_id in ({ids})); "
             f"delete from ts_message where biz_type='TASK' and biz_id in ({ids}); delete from ts_task where task_id in ({ids});")
        ok('任务数据已清理', psql(f'select count(*) from ts_task where task_id in ({ids})') == '0')
    if cleanup_caps:
        ids = ','.join(str(x) for x in cleanup_caps)
        psql(f'delete from ts_capability_provider where capability_id in ({ids}); delete from ts_capability where capability_id in ({ids});')
        ok('能力数据已清理', psql(f'select count(*) from ts_capability where capability_id in ({ids})') == '0')
    psql(f"delete from ts_partner_coop_log where partner_id=91003 and log_type='CONTRIBUTION' and title='冒烟贡献{suffix}'")
    ok('能力目录计数回到基线', admin.get('/trustspace/capability/list', pageNum=1, pageSize=5).get('total', -1) == cap_total)

    print(f'\n== 结果：PASS={PASS} FAIL={FAIL}')
    sys.exit(1 if FAIL else 0)


if __name__ == '__main__':
    main()
