#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W1 接口冒烟（空间运营与上架：P04 门户配置 / P05 成员 / P06 上下架审批 / P07 上架管理）

用途：
  复用 smoke_space_flow.Client（RSA/AES 加密登录），覆盖 W1 后端核心流程与负向校验：
    1. P07：候选检索（经 Gateway）→ ts_seller 发起产品上架（CP 前缀）→ 卖方只见本主体
    2. P06：申请列表 / 详情 / 提交人不可自审 / 驳回无意见被拦截 / 批量通过 → 在架 +N → 待办办结 → 空间进度刷新
    3. P06：驳回（在架记录回滚）/ 撤回（仅本人）/ 下架申请 → 审批 → item OFF
    4. P06：需求上架审核 list / approve / reject / offline（种子无 PENDING，脚本先造 1 条）
    5. P04：门户配置 GET / PUT（Banner ≤5、推荐 ≤6、停用空间只读）/ publish
    6. P05：运营中心概览 / 成员 list / add（SPACE_ADMIN 授角色 11）/ toggle / remove / 负责人不可移除
    7–8. R4：跨包集成（W4 需求→P06→W2 门户；reslib 预置→P06→W2 交易大厅；进度刷新；下架链路）/ 批量上架 + 导出对账
    9. R5：上架申请证明材料（3 个 ossId → attachments=3；6 个 / docx 被拒；批量逐条绑定）
    10. R5：P05 咨询/订购意向（W2 门户 ORDER → 列表脱敏 → 回复 REPLIED；ts_manager2 403；只改三列契约）
    11. R5：导出守卫（造数 5001 行 → JSON 提示「超过 5000 行」；缩小筛选后正常 xlsx；自清理）
  计数类断言基于干净种子，跑过几轮后先重跑 06_seed.sql 还原。

用法：python3 smoke_w1_shelf.py [--base http://localhost:8080] [--redis-pwd CHANGE_ME_PASSWORD]

版本：v2.0.0-m1   创建：AI研发（W1）   日期：2026-12-11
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
FIN = 1001          # 金融空间
CHEM = 1008         # 已停用空间
SELLER_SUBJECT = 60001


def ok(name, cond, detail=''):
    global PASS, FAIL
    if cond:
        PASS += 1
        print(f'  [PASS] {name}')
    else:
        FAIL += 1
        print(f'  [FAIL] {name}  {detail}')


def sql(q):
    r = subprocess.run(['psql', '-h', 'localhost', '-U', 'trustspace', '-d', 'trustspace', '-tAc', q],
                       env=dict(os.environ, PGPASSWORD='CHANGE_ME_PASSWORD'), capture_output=True, text=True)
    return r.stdout.strip()


class SpaceClient(Client):
    """携带 X-Space-Id 请求头"""

    def __init__(self, base, redis_pwd, space_id=None):
        super().__init__(base, redis_pwd)
        self.space_id = space_id

    def _h(self, extra=None):
        h = super()._h(extra)
        if self.space_id:
            h['X-Space-Id'] = str(self.space_id)
        return h


BAK = 'smoke_w1_item_bak'   # F-4 后 FIN 候选仅限 FIN 行业对象（种子全在架）：临时置 OFF 造候选，末尾整行还原


def bak_off(obj_type, n, space_id=FIN):
    """把 n 条在架 ON 对象整行备份到 BAK 后置 OFF（模拟历史下架），返回 obj_id 列表；已备份过的不重复选"""
    sql(f"create table if not exists {BAK} (like ts_shelf_item including all)")
    ids = [x for x in sql(f"select item_id from ts_shelf_item where space_id={space_id} and obj_type='{obj_type}' and shelf_status='ON' "
                          f"and item_id not in (select item_id from {BAK}) order by obj_id desc limit {n}").split('\n') if x]
    if not ids:
        return []
    sql(f"insert into {BAK} select * from ts_shelf_item where item_id in ({','.join(ids)})")
    sql(f"update ts_shelf_item set shelf_status='OFF', off_time=now() where item_id in ({','.join(ids)})")
    return [x for x in sql(f"select obj_id from ts_shelf_item where item_id in ({','.join(ids)}) order by obj_id desc").split('\n') if x]


def bak_restore():
    """按 item_id 删除现行行并从 BAK 整行还原，再删 BAK；返回 (还原条数, 还原后仍为 ON 的条数)"""
    if sql(f"select count(*) from information_schema.tables where table_name='{BAK}'") != '1':
        return 0, 0
    ids = sql(f"select coalesce(string_agg(item_id::text, ','), '0') from {BAK}")
    n = int(sql(f"select count(*) from {BAK}") or 0)
    sql(f"delete from ts_shelf_item where item_id in (select item_id from {BAK})")
    sql(f"insert into ts_shelf_item select * from {BAK}")
    sql(f"drop table {BAK}")
    on = int(sql(f"select count(*) from ts_shelf_item where item_id in ({ids}) and shelf_status='ON'") or 0)
    return n, on


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=os.environ.get('TS_BASE', 'http://localhost:8080'))
    ap.add_argument('--redis-pwd', default=os.environ.get('TS_REDIS_PASSWORD', 'CHANGE_ME_PASSWORD'))
    a = ap.parse_args()
    suffix = ''.join(random.choices(string.ascii_uppercase, k=4))

    print('== 0. 登录')
    bak_restore()   # 上次中断遗留的备份先还原
    admin = SpaceClient(a.base, a.redis_pwd, FIN)
    admin.login('ts_admin', 'admin123')
    seller = SpaceClient(a.base, a.redis_pwd, FIN)
    seller.login('ts_seller', 'admin123')
    mgr = SpaceClient(a.base, a.redis_pwd, FIN)
    mgr.login('ts_manager1', 'admin123')   # FIN 空间负责人 / SPACE_ADMIN
    ok('ts_admin / ts_seller / ts_manager1 登录', all([admin.token, seller.token, mgr.token]))

    # ------------------------------------------------------------------ P07 候选 + 发起上架
    print('== 0.5 卖方无 X-Space-Id 回退伙伴所属空间（ShelfScopeSupport.resolveSpaceId）')
    seller_noctx = SpaceClient(a.base, a.redis_pwd, None)   # 不带 X-Space-Id
    seller_noctx.token = seller.token
    partner_space = sql(f"select space_id from ts_partner where account_user_id=1006 and del_flag='0' order by partner_id limit 1")
    r = seller_noctx.get('/trustspace/shelf/item/list', pageNum=1, pageSize=50)
    ok('卖方无 X-Space-Id：/shelf/item/list 返回本主体在架对象', r.get('code') == 200 and r.get('total', 0) > 0
       and all(x.get('subjectId') == SELLER_SUBJECT for x in r.get('rows', [])), str(r)[:300])
    ok(f'卖方无 X-Space-Id：spaceId 回退为伙伴所属空间 {partner_space}', bool(r.get('rows')) and all(str(x.get('spaceId')) == partner_space for x in r.get('rows', [])),
       str([x.get('spaceId') for x in r.get('rows', [])])[:100])
    r = seller_noctx.get('/trustspace/shelf/candidate/products', pageNum=1, pageSize=20)
    ok('卖方无 X-Space-Id：候选产品仍叠加伙伴空间在架状态', r.get('code') == 200 and any(x.get('spaceShelfStatus') for x in r.get('rows', [])), str(r)[:200])

    print('== 0.6 F-4 候选按所属空间展示（空间行业过滤 + 管理员可切换 + 访问权）')
    r = admin.get('/trustspace/shelf/candidate/resources', pageNum=1, pageSize=100)
    fin_rows = r.get('rows') or []
    ok('FIN 候选全部 industryCode=FIN 且回填 spaceId/spaceName', r.get('code') == 200 and fin_rows
       and all(x.get('industryCode') == 'FIN' and str(x.get('spaceId')) == str(FIN) and x.get('spaceName') for x in fin_rows), str(fin_rows[:2])[:300])
    fin_total = int(sql("select count(*) from ts_p1_resource where industry_code='FIN' and shelf_status='ON'"))
    ok(f'FIN 候选 total={fin_total} 与一期 FIN 在架资源数一致（Gateway 只返回一期 ON）', r.get('total') == fin_total, r.get('total'))
    r = admin.get('/trustspace/shelf/candidate/resources', pageNum=1, pageSize=100, spaceId=1002)
    cul_rows = r.get('rows') or []
    ok('管理员显式 spaceId=1002 切换到 CUL：候选全部 industryCode=CUL / spaceId=1002', r.get('code') == 200 and cul_rows
       and all(x.get('industryCode') == 'CUL' and str(x.get('spaceId')) == '1002' for x in cul_rows), str(cul_rows[:2])[:300])
    ok('切换空间后在架状态按目标空间叠加（CUL 空间 ON 数一致）', sum(1 for x in cul_rows if x.get('spaceShelfStatus') == 'ON')
       == int(sql("select count(*) from ts_shelf_item where space_id=1002 and obj_type='RESOURCE' and shelf_status='ON'")))
    r = admin.get('/trustspace/shelf/candidate/products', pageNum=1, pageSize=100, spaceId=1002, industryCode='FIN')
    ok('传入 industryCode 与目标空间不一致时以空间为准', r.get('code') == 200 and all(x.get('industryCode') == 'CUL' for x in r.get('rows') or []), str(r)[:200])
    r = admin.get('/trustspace/shelf/candidate/resources', pageNum=1, pageSize=10, spaceId=999999)
    ok('不存在空间被拒', r.get('code') != 200, str(r)[:200])
    r = mgr.get('/trustspace/shelf/candidate/resources', pageNum=1, pageSize=10, spaceId=1002)
    ok('FIN 空间负责人 ts_manager1 切到非成员空间 1002 被 checkAccess 拒绝', r.get('code') != 200, str(r)[:200])
    r = mgr.get('/trustspace/shelf/candidate/resources', pageNum=1, pageSize=10)
    ok('FIN 空间负责人本空间候选正常', r.get('code') == 200 and r.get('total', 0) > 0, str(r)[:200])

    print('== 1. P07 候选检索 → 卖方发起产品上架')
    # 种子中卖方主体的产品在 FIN 均已在架：先把其中 1 个置为 OFF（模拟历史下架），保证存在可勾选候选
    sql(f"update ts_shelf_item set shelf_status='OFF', off_time=now() where item_id=(select min(item_id) from ts_shelf_item "
        f"where space_id={FIN} and obj_type='PRODUCT' and subject_id={SELLER_SUBJECT} and shelf_status='ON')")
    r = seller.get('/trustspace/shelf/candidate/products', pageNum=1, pageSize=20)
    ok('卖方候选产品仅本主体', r.get('code') == 200 and r.get('total', 0) > 0
       and all(x.get('subjectId') == SELLER_SUBJECT for x in r.get('rows', [])), str(r)[:300])
    cands = [x for x in r.get('rows', []) if x.get('selectable')]
    ok('存在可勾选候选（未上架 / 已下架）', len(cands) > 0, str(r.get('rows'))[:300])
    r2 = admin.get('/trustspace/shelf/candidate/resources', pageNum=1, pageSize=5, keyword='')
    ok('管理员候选资源（Gateway 分页）', r2.get('code') == 200 and r2.get('total', 0) >= 5, str(r2)[:200])
    on_before = int(sql(f"select count(1) from ts_shelf_item where space_id={FIN} and obj_type='PRODUCT' and shelf_status='ON'"))

    target = cands[0]
    r = seller.post('/trustspace/shelf/apply/submit', {'objType': 'PRODUCT', 'objIds': [target['objId']], 'applyType': 'ON',
                                                         'shelfDesc': f'冒烟上架{suffix}'})
    ok('卖方发起产品上架', r.get('code') == 200 and isinstance(r.get('data'), list) and len(r['data']) == 1, str(r)[:300])
    apply_id = (r.get('data') or [None])[0]
    d = seller.get(f'/trustspace/shelf/apply/{apply_id}')
    ok('申请编号 CP 前缀', str(d.get('data', {}).get('applyNo', '')).startswith('CP'), str(d)[:200])
    ok('申请状态 PENDING + 在架 AUDITING', d.get('data', {}).get('auditStatus') == 'PENDING'
       and sql(f"select shelf_status from ts_shelf_item where space_id={FIN} and obj_type='PRODUCT' and obj_id={target['objId']}") == 'AUDITING')
    ok('详情含一期对象快照', (d.get('data', {}).get('objSnapshot') or {}).get('productId') == target['objId'], str(d)[:200])
    ok('详情 canWithdraw=true（本人）', d.get('data', {}).get('canWithdraw') is True)
    # R7 F-6：卖方提交后，管理员 P07 产品页签 item/list 首条即为该 AUDITING 对象（待审优先排序）+ 回填最近申请摘要
    r = admin.get('/trustspace/shelf/item/list', pageNum=1, pageSize=10, objType='PRODUCT')
    first = (r.get('rows') or [{}])[0]
    ok('F-6：卖方提交后管理员 item/list 首条为 AUDITING（待审优先）', r.get('code') == 200 and first.get('shelfStatus') == 'AUDITING', str(first)[:200])
    ok('F-5：item/list 回填 lastAuditStatus=PENDING / lastApplyType=ON / lastApplicantName', first.get('lastAuditStatus') == 'PENDING'
       and first.get('lastApplyType') == 'ON' and bool(first.get('lastApplicantName')), str(first)[:200])
    ok('F-6：新提交对象在管理员首页可见', any(x.get('objId') == target['objId'] and x.get('shelfStatus') == 'AUDITING' for x in r.get('rows', [])))
    r = seller.post('/trustspace/shelf/apply/submit', {'objType': 'PRODUCT', 'objIds': [target['objId']], 'applyType': 'ON'})
    ok('重复发起被拦截', r.get('code') != 200, str(r)[:200])
    r = seller.post('/trustspace/shelf/apply/submit', {'objType': 'PRODUCT', 'objIds': [999999], 'applyType': 'ON'})
    ok('不存在的一期对象被拦截', r.get('code') != 200, str(r)[:200])
    other = sql(f"select product_id from ts_p1_product where subject_id<>{SELLER_SUBJECT} and shelf_status='ON' limit 1")
    r = seller.post('/trustspace/shelf/apply/submit', {'objType': 'PRODUCT', 'objIds': [int(other)], 'applyType': 'ON'})
    ok('卖方不能上架他人主体对象', r.get('code') != 200, str(r)[:200])
    chem = SpaceClient(a.base, a.redis_pwd, CHEM)
    chem.token = admin.token
    r = chem.post('/trustspace/shelf/apply/submit', {'objType': 'PRODUCT', 'objIds': [int(other)], 'applyType': 'ON'})
    ok('停用空间拒绝上架申请', r.get('code') != 200 and '停用' in str(r.get('msg', '')), str(r)[:200])
    r = seller.get('/trustspace/shelf/apply/list', pageNum=1, pageSize=50)
    ok('卖方申请列表仅本主体', r.get('code') == 200 and r.get('total', 0) >= 1
       and all(x.get('subjectId') == SELLER_SUBJECT for x in r.get('rows', [])), str(r)[:300])
    ok('列表手机号已脱敏', all('*' in (x.get('applicantPhone') or '*') for x in r.get('rows', [])))

    # ------------------------------------------------------------------ P06 审批
    print('== 2. 上下架审批（R7 F-5：P06 并入 P07，接口不变）')
    r = admin.get('/trustspace/shelf/apply/list', pageNum=1, pageSize=100, auditStatusList='PENDING', objType='PRODUCT')
    ok('FIN 待审批产品申请 ≥ 2（1 种子 + 1 新）', r.get('code') == 200 and r.get('total', 0) >= 2, str(r)[:200])
    # 排除 ts_admin 自己提交的（如 reslib 冒烟预置的 CP 申请）：提交人不能审核自己
    pending_ids = [x['applyId'] for x in r.get('rows', []) if str(x.get('applicantId')) != '1001']
    ok('待审批优先排序（首条 PENDING）', (r.get('rows') or [{}])[0].get('auditStatus') == 'PENDING')
    r = admin.get('/trustspace/shelf/apply/list', pageNum=1, pageSize=500)
    ok('分页上限 100', r.get('code') == 200 and len(r.get('rows', [])) <= 100)
    r = seller.post('/trustspace/shelf/apply/approve', {'applyId': apply_id})
    ok('卖方无审批权限（403/非 200）', r.get('code') != 200, str(r)[:200])
    r = admin.post('/trustspace/shelf/apply/reject', {'applyId': apply_id})
    ok('驳回无意见被拦截', r.get('code') != 200 and '必填' in str(r.get('msg', '')), str(r)[:200])
    # 管理员自己提交一条资源上架，再自审 → 应失败
    # F-4 后 FIN 候选仅限 FIN 行业资源，种子里全部 ON/AUDITING：先把 2 条置 OFF 模拟历史下架（末尾 bak_restore 还原）
    bak_off('RESOURCE', 2)
    res_cand = admin.get('/trustspace/shelf/candidate/resources', pageNum=1, pageSize=50, selectableOnly='true')
    rc = [x for x in res_cand.get('rows', []) if x.get('selectable')]
    ok('管理员候选资源有可勾选项', len(rc) >= 2, str(res_cand)[:200])
    r = admin.post('/trustspace/shelf/apply/submit', {'objType': 'RESOURCE', 'objIds': [rc[0]['objId'], rc[1]['objId']], 'applyType': 'ON',
                                                        'shelfDesc': '批量上架'})
    ok('管理员批量发起 2 条资源上架（SH 前缀）', r.get('code') == 200 and len(r.get('data', [])) == 2, str(r)[:300])
    self_ids = r.get('data') or []
    d = admin.get(f'/trustspace/shelf/apply/{self_ids[0]}')
    ok('SH 前缀', str(d.get('data', {}).get('applyNo', '')).startswith('SH'))
    r = admin.post('/trustspace/shelf/apply/approve', {'applyId': self_ids[0]})
    ok('提交人不能审核自己', r.get('code') != 200, str(r)[:200])
    # 待办
    t = admin.get('/trustspace/todo/list', endType='SPACE', limit=50)
    ok('待办含新上架申请', any(x.get('bizId') == apply_id for x in (t.get('data') or [])), str(t)[:200])

    # 批量通过：卖方 1 条 + 种子待审 1 条产品 → 在架 +2（种子 AUDITING→ON）
    # 种子 PENDING 产品申请在首次运行后即被消费，重复运行时 batch 可能只剩卖方 1 条 → 期望按实际条数计算
    batch = [i for i in pending_ids if i != apply_id][:1] + [apply_id]
    r = admin.post('/trustspace/shelf/apply/batchApprove', {'applyIds': batch, 'remark': '批量通过'})
    ok(f'批量通过 {len(batch)} 条', r.get('code') == 200 and r.get('data') == len(batch), str(r)[:300])
    on_after = int(sql(f"select count(1) from ts_shelf_item where space_id={FIN} and obj_type='PRODUCT' and shelf_status='ON'"))
    ok(f'在架产品 +{len(batch)}（{on_before} → {on_after}）', on_after == on_before + len(batch))
    d = admin.get(f'/trustspace/shelf/apply/{apply_id}')
    ok('申请 APPROVED + 审核人', d.get('data', {}).get('auditStatus') == 'APPROVED' and d.get('data', {}).get('auditUserName') == '李明', str(d)[:200])
    ok('流转日志含 APPROVE', any(l.get('action') == 'APPROVE' for l in d.get('data', {}).get('logs') or []))
    ok('待办已办结', sql(f"select status from ts_todo where biz_type='SHELF_APPLY' and biz_id={apply_id}") == 'DONE')
    ok('空间进度 progress_shelf=1', sql(f"select progress_shelf from ts_space where space_id={FIN}") == '1')
    r = admin.post('/trustspace/shelf/apply/approve', {'applyId': apply_id})
    ok('已审批不可重复审批', r.get('code') != 200)
    # 在架列表（P07）
    r = admin.get('/trustspace/shelf/item/list', pageNum=1, pageSize=20, objType='PRODUCT', shelfStatusList='ON', keyword=target['objName'][:4])
    ok('在架列表可见刚上架产品', any(x.get('objId') == target['objId'] for x in r.get('rows', [])), str(r)[:300])
    item_id = next((x['itemId'] for x in r.get('rows', []) if x.get('objId') == target['objId']), None)
    r = seller.get('/trustspace/shelf/item/list', pageNum=1, pageSize=50)
    ok('卖方在架列表仅本主体', r.get('code') == 200 and all(x.get('subjectId') == SELLER_SUBJECT for x in r.get('rows', [])), str(r)[:200])
    d = seller.get(f'/trustspace/shelf/item/{item_id}')
    ok('在架详情（快照 + 最近申请 + 日志 + canOff）', d.get('code') == 200 and d.get('data', {}).get('canOff') is True
       and (d.get('data', {}).get('lastApply') or {}).get('applyId') == apply_id and len(d.get('data', {}).get('logs') or []) >= 2, str(d)[:300])
    r = admin.get('/trustspace/shelf/item/list', pageNum=1, pageSize=10, orderByColumn='objName', isAsc='asc')
    ok('排序白名单 objName', r.get('code') == 200)
    r = admin.get('/trustspace/shelf/item/list', pageNum=1, pageSize=10, orderByColumn='item_id;drop', isAsc='asc')
    ok('非白名单排序被忽略不报错', r.get('code') == 200)

    # ------------------------------------------------------------------ 驳回 / 撤回 / 下架
    print('== 3. 驳回 / 撤回 / 下架')
    r = admin.post('/trustspace/shelf/apply/reject', {'applyId': self_ids[0], 'remark': '字段未脱敏'})
    ok('驳回失败：提交人≠审核人（管理员自驳）', r.get('code') != 200)
    mgr_adm = SpaceClient(a.base, a.redis_pwd, FIN)
    mgr_adm.login('ts_operator', 'admin123')
    r = mgr_adm.post('/trustspace/shelf/apply/reject', {'applyId': self_ids[0], 'remark': '字段未脱敏'})
    ok('操作员驳回成功', r.get('code') == 200, str(r)[:200])
    ok('驳回后在架记录回滚（从未上架→删除 / 历史下架→OFF）', sql(f"select coalesce(min(shelf_status),'DELETED') from ts_shelf_item where space_id={FIN} and obj_type='RESOURCE' and obj_id={rc[0]['objId']}") in ('OFF', 'DELETED'))
    r = seller.put(f'/trustspace/shelf/apply/{self_ids[1]}/withdraw')
    ok('非本人撤回失败', r.get('code') != 200)
    r = admin.put(f'/trustspace/shelf/apply/{self_ids[1]}/withdraw')
    ok('本人撤回成功', r.get('code') == 200, str(r)[:200])
    ok('撤回后待办 CANCELED', sql(f"select status from ts_todo where biz_type='SHELF_APPLY' and biz_id={self_ids[1]}") == 'CANCELED')
    # 下架
    r = seller.put(f'/trustspace/shelf/item/{item_id}/off', reason='产品停售')
    ok('卖方发起下架申请', r.get('code') == 200 and r.get('data'), str(r)[:200])
    off_apply = r.get('data')
    ok('下架期间在架记录仍为 ON', sql(f"select shelf_status from ts_shelf_item where item_id={item_id}") == 'ON')
    r = seller.put(f'/trustspace/shelf/item/{item_id}/off')
    ok('重复下架被拦截', r.get('code') != 200)
    r = admin.post('/trustspace/shelf/apply/approve', {'applyId': off_apply})
    ok('管理员通过下架', r.get('code') == 200, str(r)[:200])
    ok('在架记录置 OFF', sql(f"select shelf_status from ts_shelf_item where item_id={item_id}") == 'OFF')
    r = admin.get('/trustspace/shelf/apply/list', pageNum=1, pageSize=10, applyType='OFF', auditStatusList='APPROVED')
    ok('按 applyType=OFF 过滤', r.get('code') == 200 and all(x.get('applyType') == 'OFF' for x in r.get('rows', [])))
    r = admin.s.post(admin.base + '/trustspace/shelf/apply/export', headers=admin._h(), params={'objType': 'PRODUCT'})
    ok('导出审批清单（xlsx）', r.status_code == 200 and 'sheet' in r.headers.get('Content-Type', '') or r.headers.get('Content-Type', '').startswith('application/'), r.headers.get('Content-Type'))
    r = admin.s.post(admin.base + '/trustspace/shelf/item/export', headers=admin._h(), params={'objType': 'PRODUCT'})
    ok('导出在架清单（xlsx）', r.status_code == 200 and r.headers.get('Content-Type', '').startswith('application/'), r.headers.get('Content-Type'))

    # ------------------------------------------------------------------ 需求上架审核
    print('== 4. 需求超市上架审核')
    did = sql(f"select demand_id from ts_demand where space_id={FIN} and del_flag='0' and demand_id not in (select demand_id from ts_demand_shelf) limit 1")
    sql(f"insert into ts_demand_shelf(shelf_id,space_id,demand_id,sort_no,shelf_desc,audit_status,shelf_status,create_by,create_time) "
        f"values(209001,{FIN},{did},100,'冒烟待审需求','PENDING','AUDITING',1003,now())")
    r = admin.get('/trustspace/shelf/demand/list', pageNum=1, pageSize=20, auditStatusList='PENDING')
    # W4 冒烟也会发布 PENDING 需求 → 不写死总数，只要求包含本脚本插入的 209001 且带需求摘要
    mine = [x for x in (r.get('rows') or []) if str(x.get('shelfId')) == '209001']
    ok('需求审核队列含待审（含需求摘要）', r.get('code') == 200 and r.get('total', 0) >= 1 and mine and mine[0].get('demandName'), str(r)[:300])
    r = admin.post('/trustspace/shelf/demand/reject', {'shelfId': 209001})
    ok('需求驳回无意见被拦截', r.get('code') != 200)
    r = admin.post('/trustspace/shelf/demand/approve', {'shelfId': 209001, 'remark': '同意发布'})
    ok('需求审核通过', r.get('code') == 200, str(r)[:200])
    ok('需求 shelf=ON + publish_time', sql("select shelf_status from ts_demand_shelf where shelf_id=209001") == 'ON'
       and sql("select publish_time is not null from ts_demand_shelf where shelf_id=209001") == 't')
    r = admin.put('/trustspace/shelf/demand/209001/offline', reason='已满足')
    ok('需求下架', r.get('code') == 200 and sql("select shelf_status from ts_demand_shelf where shelf_id=209001") == 'OFF')
    r = admin.put('/trustspace/shelf/demand/209001/offline')
    ok('非在架需求不可下架', r.get('code') != 200)
    r = admin.get('/trustspace/shelf/demand/list', pageNum=1, pageSize=50, keyword='小微')
    ok('需求关键字检索', r.get('code') == 200)
    sql("delete from ts_demand_shelf where shelf_id=209001")

    # ---- 4.5 与 W4 联调：ts_manager1 走 W4 /demand/publish 真实发布 → ts_admin 在 P06 驳回 → W4 详情回显驳回意见
    print('== 4.5 W4 发布 → W1 驳回 → W4 需求详情可见驳回意见（联调）')
    sfx = ''.join(random.choices(string.ascii_uppercase + string.digits, k=5))
    body = {'demandName': f'冒烟W1驳回联调{sfx}', 'proposerType': 'CUSTOMER', 'proposerName': '冒烟提出方', 'industryCode': 'FIN',
            'demandType': 'PURCHASE', 'urgency': 'MEDIUM', 'description': '用于 W1 驳回意见回显联调，可随时删除。', 'spaceId': FIN,
            'contactName': '冒烟联系人', 'contactPhone': '13900000002'}
    r = mgr.post('/trustspace/demand/add', body)
    jd_id = r.get('data')
    ok('W4 录入联调需求', r.get('code') == 200 and jd_id, str(r)[:200])
    if jd_id:
        r = mgr.post('/trustspace/demand/publish', {'demandId': jd_id, 'shelfDesc': '联调发布', 'spaceId': FIN})
        jd_shelf = r.get('data')
        ok('W4 发布到需求超市（AUDITING/PENDING）', r.get('code') == 200 and jd_shelf
           and sql(f"select audit_status||'/'||shelf_status from ts_demand_shelf where shelf_id={jd_shelf}") == 'PENDING/AUDITING', str(r)[:200])
        r = admin.get('/trustspace/shelf/demand/list', pageNum=1, pageSize=50, auditStatusList='PENDING')
        ok('P06 需求页签可见 W4 发布的待审记录', any(str(x.get('shelfId')) == str(jd_shelf) for x in r.get('rows') or []), str(r)[:200])
        reject_remark = f'联调驳回：描述不完整{sfx}'
        r = admin.post('/trustspace/shelf/demand/reject', {'shelfId': jd_shelf, 'remark': reject_remark})
        ok('P06 驳回（带意见）', r.get('code') == 200, str(r)[:200])
        d = mgr.get(f'/trustspace/demand/{jd_id}').get('data') or {}
        ok('W4 需求详情回显 shelfAuditStatus=REJECTED', d.get('shelfAuditStatus') == 'REJECTED' and d.get('shelfStatus') == 'OFF',
           f"{d.get('shelfAuditStatus')}/{d.get('shelfStatus')}")
        ok('W4 需求详情回显驳回意见 shelfAuditRemark', d.get('shelfAuditRemark') == reject_remark, str(d.get('shelfAuditRemark')))
        r = mgr.post('/trustspace/demand/publish', {'demandId': jd_id, 'shelfDesc': '修订后重新发布', 'spaceId': FIN})
        # 注：W4 publish 对已存在 shelf 置 auditRemark=null 后 updateById 不会写 null（MP 默认 NOT_NULL 策略），旧意见会残留在 PENDING 记录上，已报架构师；此处只断言状态回到 PENDING/AUDITING
        ok('驳回后 W4 可重新发布（复用同一 shelf，回到 PENDING/AUDITING）', r.get('code') == 200 and str(r.get('data')) == str(jd_shelf)
           and sql(f"select audit_status||'/'||shelf_status from ts_demand_shelf where shelf_id={jd_shelf}") == 'PENDING/AUDITING', str(r)[:200])
        # 自清理（含 W4 待办 / 审批日志 / 跟进）
        sql(f"delete from ts_todo where biz_type='DEMAND_SHELF' and biz_id={jd_shelf}")
        sql(f"delete from ts_approve_log where biz_type='DEMAND_SHELF' and biz_id={jd_shelf}")
        sql(f"delete from ts_demand_shelf where shelf_id={jd_shelf}")
        sql(f"delete from ts_demand_follow where demand_id={jd_id}")
        sql(f"delete from ts_demand where demand_id={jd_id}")

    # ------------------------------------------------------------------ P04 门户配置
    print('== 5. P04 门户配置')
    r = admin.get(f'/trustspace/space/portal/{FIN}')
    ok('门户配置 GET（含 3 Banner / 3 推荐 / editable）', r.get('code') == 200 and len(r['data'].get('banners') or []) == 3
       and len(r['data'].get('recommends') or []) == 3 and r['data'].get('editable') is True, str(r)[:300])
    cfg = r['data']
    partners = [x['partnerId'] for x in cfg['recommends']]
    body = {'portalTitle': f'金融空间{suffix}', 'themeColor': '#2F54EB', 'slogan': '冒烟标语', 'intro': '冒烟简介', 'columnsJson': cfg.get('columnsJson'),
            'banners': [{'ossId': b['ossId'], 'title': f"B{i}", 'linkUrl': '/space/fin/trade'} for i, b in enumerate(reversed(cfg['banners']))],
            'recommendPartnerIds': partners[:2]}
    r = admin.put(f'/trustspace/space/portal/{FIN}', body)
    ok('门户配置保存（Banner 重排 + 推荐减 1）', r.get('code') == 200, str(r)[:300])
    r = admin.get(f'/trustspace/space/portal/{FIN}')
    ok('回显：标题 / Banner 顺序 / 推荐 2', r['data'].get('portalTitle') == f'金融空间{suffix}'
       and r['data']['banners'][0]['ossId'] == cfg['banners'][-1]['ossId'] and len(r['data']['recommends']) == 2, str(r)[:300])
    r = admin.put(f'/trustspace/space/portal/{FIN}', dict(body, banners=[{'ossId': 1}] * 6))
    ok('Banner >5 被拦截', r.get('code') != 200)
    r = admin.put(f'/trustspace/space/portal/{FIN}', dict(body, recommendPartnerIds=[1, 2, 3, 4, 5, 6, 7]))
    ok('推荐 >6 被拦截', r.get('code') != 200)
    r = admin.put(f'/trustspace/space/portal/{FIN}', dict(body, recommendPartnerIds=[99999]))
    ok('推荐伙伴须本空间有效伙伴', r.get('code') != 200)
    r = admin.put(f'/trustspace/space/portal/{FIN}', dict(body, themeColor='red'))
    ok('主题色格式校验', r.get('code') != 200)
    r = admin.put(f'/trustspace/space/portal/{FIN}', dict(body, portalTitle=''))
    ok('标题必填', r.get('code') != 200)
    r = admin.get(f'/trustspace/space/portal/{CHEM}')
    ok('停用空间 editable=false', r.get('code') == 200 and r['data'].get('editable') is False, str(r)[:200])
    r = admin.put(f'/trustspace/space/portal/{CHEM}', body)
    ok('停用空间保存被拒绝', r.get('code') != 200 and '只读' in str(r.get('msg', '')), str(r)[:200])
    r = admin.put(f'/trustspace/space/portal/{FIN}/publish')
    ok('发布', r.get('code') == 200, str(r)[:200])
    r = seller.get(f'/trustspace/space/portal/{FIN}')
    ok('卖方无门户配置权限', r.get('code') != 200)
    # 还原推荐 / 标题 / 标语 / 简介 / Banner 顺序（R8-D UA-41：此前只还原标题与推荐，门户首页残留「冒烟标语 / 冒烟简介」）
    admin.put(f'/trustspace/space/portal/{FIN}', dict(body, recommendPartnerIds=partners, portalTitle=cfg['portalTitle'], slogan=cfg.get('slogan'), intro=cfg.get('intro'),
                                                     banners=[{'ossId': b['ossId'], 'title': b.get('title'), 'linkUrl': b.get('linkUrl')} for b in cfg['banners']]))
    admin.put(f'/trustspace/space/portal/{FIN}/publish')

    # ------------------------------------------------------------------ P05 成员 / 概览
    print('== 6. P05 运营中心概览 / 成员管理')
    r = admin.get('/trustspace/space/opcenter/overview')
    ok('概览卡（X-Space-Id）', r.get('code') == 200 and r['data'].get('space', {}).get('spaceCode') == 'FIN'
       and r['data'].get('memberCount') == 4 and r['data'].get('template', {}).get('templateCode') == 'FIN', str(r)[:300])
    r = mgr.get('/trustspace/space/member/list')
    ok('成员列表 4 人，负责人 owner=true 排首位', r.get('code') == 200 and len(r['data']) == 4 and r['data'][0].get('owner') is True
       and r['data'][0].get('memberRole') == 'SPACE_ADMIN', str(r)[:300])
    owner_mid = r['data'][0]['memberId']
    ok('成员手机号脱敏', all('*' in (m.get('phone') or '*') for m in r['data']))
    r = admin.post('/trustspace/space/member/add', {'userId': 1003, 'memberRole': 'OPERATOR'})
    ok('重复成员被拦截', r.get('code') != 200)
    r = admin.post('/trustspace/space/member/add', {'userId': 1010, 'memberRole': 'VIEWER'})
    ok('新增 VIEWER 成员（吴刚）', r.get('code') == 200, str(r)[:200])
    mid = r.get('data')
    roles_before = sql("select count(1) from sys_user_role where user_id=1009 and role_id=11")
    r = admin.post('/trustspace/space/member/add', {'userId': 1009, 'memberRole': 'SPACE_ADMIN'})
    ok('新增 SPACE_ADMIN（陈晨）', r.get('code') == 200, str(r)[:200])
    mid2 = r.get('data')
    ok('SPACE_ADMIN 自动授予角色 11', sql("select count(1) from sys_user_role where user_id=1009 and role_id=11") == '1', roles_before)
    m3 = SpaceClient(a.base, a.redis_pwd, FIN)
    m3.login('ts_manager4', 'admin123')
    r = m3.get('/trustspace/space/mine')
    ok('新成员 ts_manager4 /mine 可见 FIN', r.get('code') == 200 and any(s.get('spaceId') == FIN for s in r.get('data') or []), str(r)[:200])
    r = m3.post('/trustspace/space/member/add', {'userId': 1011, 'memberRole': 'VIEWER'})
    ok('VIEWER 成员无成员维护权限', r.get('code') != 200)
    # 负向：纯客户经理 ts_manager2（CUL 空间负责人，无 ts:opCenter:member 按钮权限）；
    # 不能用 ts_manager1（黄金样板后已获 ts_admin），也不能用 ts_manager3（本脚本上方刚把 1009 加为 SPACE_ADMIN 并授角色 11）
    pure = SpaceClient(a.base, a.redis_pwd, 1002)
    pure.login('ts_manager2', 'admin123')
    r = pure.post('/trustspace/space/member/add', {'userId': 1011, 'memberRole': 'VIEWER'})
    ok('客户经理（空间负责人，无 member 按钮权限）新增被拒', r.get('code') != 200, str(r)[:200])
    r = admin.put(f'/trustspace/space/member/{mid}/toggle', enable='false')
    ok('停用成员', r.get('code') == 200)
    r = m3.get('/trustspace/space/mine')
    ok('停用后不再可见 FIN', not any(s.get('spaceId') == FIN for s in r.get('data') or []), str(r)[:200])
    r = admin.put(f'/trustspace/space/member/{mid}/toggle', enable='true')
    ok('启用成员', r.get('code') == 200)
    r = admin.delete(f'/trustspace/space/member/remove/{owner_mid}')
    ok('负责人不可移除', r.get('code') != 200)
    r = admin.put(f'/trustspace/space/member/{owner_mid}/toggle', enable='false')
    ok('负责人不可停用', r.get('code') != 200)
    r = admin.delete(f'/trustspace/space/member/remove/{mid}')
    ok('移除成员', r.get('code') == 200)
    r = admin.delete(f'/trustspace/space/member/remove/{mid2}')
    ok('移除 SPACE_ADMIN 成员', r.get('code') == 200)
    r = mgr.get('/trustspace/space/member/list')
    ok('成员恢复 4 人', len(r.get('data') or []) == 4)
    r = seller.get('/trustspace/space/member/list')
    ok('卖方无成员权限', r.get('code') != 200)
    r = admin.get('/trustspace/space/member/list', spaceId=CHEM, keyword='吴')
    ok('按姓名检索 + spaceId 参数', r.get('code') == 200)
    sql("delete from sys_user_role where user_id=1009 and role_id=11")  # 还原种子
    sql("delete from ts_space_member where user_id=1011 and space_id in (1001,1002) and member_id > 100000")  # 负向用例若误通过，清理脏成员

    # ------------------------------------------------------------------ 7. 跨包集成（R4）
    print('== 7. 跨包集成：W4 发布 → P06 审核 → W2 门户需求大厅；reslib 预置 → P06 通过 → W2 交易大厅；审批通过 → P02 进度')
    import requests as _rq
    PUB = {'clientid': 'e5cd7e4891bf95d1d19206ce24a7b32e'}

    def portal(path, **params):
        return _rq.get(a.base + '/trustspace/portal/fin' + path, params=params, headers=PUB).json()

    # 7.1 W4 发布需求 → P06 需求队列可见 → 通过 → ts_demand_shelf ON → 门户 /demand 出现；驳回 → 不出现
    sfx7 = ''.join(random.choices(string.ascii_uppercase + string.digits, k=5))
    body7 = {'demandName': f'冒烟W1集成需求{sfx7}', 'proposerType': 'CUSTOMER', 'proposerName': '冒烟集成提出方', 'industryCode': 'FIN',
             'demandType': 'PURCHASE', 'urgency': 'MEDIUM', 'description': '用于 W1 R4 跨包集成冒烟，可随时删除。', 'spaceId': FIN,
             'contactName': '冒烟联系人', 'contactPhone': '13900000003'}
    d_ids, s_ids = [], []
    for i in range(2):
        r = mgr.post('/trustspace/demand/add', dict(body7, demandName=f'{body7["demandName"]}-{i}'))
        d_ids.append(r.get('data'))
        r = mgr.post('/trustspace/demand/publish', {'demandId': d_ids[-1], 'shelfDesc': '集成发布', 'spaceId': FIN})
        s_ids.append(r.get('data'))
    ok('7.1 W4 发布 2 条需求到超市（AUDITING/PENDING）', all(d_ids) and all(s_ids)
       and sql(f"select count(1) from ts_demand_shelf where shelf_id in ({s_ids[0]},{s_ids[1]}) and audit_status='PENDING' and shelf_status='AUDITING'") == '2')
    r = admin.get('/trustspace/shelf/demand/list', pageNum=1, pageSize=100, auditStatusList='PENDING')
    seen = {str(x.get('shelfId')) for x in r.get('rows') or []}
    ok('7.1 P06 需求审核队列可见 W4 发布的 2 条', {str(s_ids[0]), str(s_ids[1])} <= seen, str(seen)[:200])
    before_demand = portal('/demand', pageNum=1, pageSize=100)
    before_n = before_demand.get('total', 0)
    ok('7.1 审核前门户需求大厅不含待审需求', not any(str(x.get('demandId')) == str(d_ids[0]) for x in before_demand.get('rows') or []))
    r = admin.post('/trustspace/shelf/demand/approve', {'shelfId': s_ids[0], 'remark': '集成通过'})
    ok('7.1 P06 通过第 1 条', r.get('code') == 200 and sql(f"select shelf_status||'/'||audit_status from ts_demand_shelf where shelf_id={s_ids[0]}") == 'ON/APPROVED', str(r)[:200])
    r = admin.post('/trustspace/shelf/demand/reject', {'shelfId': s_ids[1], 'remark': '集成驳回：描述不完整'})
    ok('7.1 P06 驳回第 2 条 → OFF/REJECTED', r.get('code') == 200 and sql(f"select shelf_status||'/'||audit_status from ts_demand_shelf where shelf_id={s_ids[1]}") == 'OFF/REJECTED', str(r)[:200])
    after_demand = portal('/demand', pageNum=1, pageSize=100)
    rows = after_demand.get('rows') or []
    ok('7.1 W2 门户 /demand：通过的出现、驳回的不出现、total +1',
       any(str(x.get('demandId')) == str(d_ids[0]) for x in rows) and not any(str(x.get('demandId')) == str(d_ids[1]) for x in rows)
       and after_demand.get('total') == before_n + 1, f"{before_n}→{after_demand.get('total')}")
    ok('7.1 门户 total = ts_demand_shelf(ON) SQL 对账', str(after_demand.get('total')) == sql(f"select count(1) from ts_demand_shelf s join ts_demand d on d.demand_id=s.demand_id where s.space_id={FIN} and s.shelf_status='ON' and d.del_flag='0'"))
    r = admin.put(f'/trustspace/shelf/demand/{s_ids[0]}/offline', reason='集成清理下架')
    ok('7.1 下架后门户不再展示', r.get('code') == 200 and not any(str(x.get('demandId')) == str(d_ids[0]) for x in portal('/demand', pageNum=1, pageSize=100).get('rows') or []))
    for sid_, did_ in zip(s_ids, d_ids):
        sql(f"delete from ts_todo where biz_type='DEMAND_SHELF' and biz_id={sid_}")
        sql(f"delete from ts_approve_log where biz_type='DEMAND_SHELF' and biz_id={sid_}")
        sql(f"delete from ts_demand_shelf where shelf_id={sid_}")
        sql(f"delete from ts_demand_follow where demand_id={did_}")
        sql(f"delete from ts_demand where demand_id={did_}")

    # 7.2 P07 候选 → 提交上架申请（PENDING 申请 + AUDITING 在架）→ 审核通过 → item ON → 门户 trade 可见
    # F-7（2026-12-13）后运营资源库不再提供预置端点，上架申请唯一入口为 P07 候选；
    # 由 ts_operator 发起（ts_admin 发起会触发「提交人≠审核人」），空间上下文 FIN
    opr = SpaceClient(a.base, a.redis_pwd, FIN)
    opr.login('ts_operator', 'admin123')
    bak_off('RESOURCE', 1)
    cand = opr.get('/trustspace/shelf/candidate/resources', pageNum=1, pageSize=50, selectableOnly='true')
    cands = [x for x in cand.get('rows') or [] if x.get('selectable')]
    ok('7.2 FIN 存在可上架资源候选', len(cands) >= 1, str(cand)[:200])
    res_id = cands[0]['objId']
    r = opr.post('/trustspace/shelf/apply/submit', {'objType': 'RESOURCE', 'objIds': [res_id], 'applyType': 'ON', 'shelfDesc': 'W1 集成上架'})
    preset_apply = (r.get('data') or [None])[0]
    ok('7.2 reslib 旧预置端点已下线（F-7）', opr.post(f'/trustspace/reslib/resource/{res_id}/preset').get('code') != 200)
    ok('7.2 P07 候选提交返回 applyId，写入 PENDING 申请 + AUDITING 在架', r.get('code') == 200 and preset_apply
       and sql(f"select audit_status from ts_shelf_apply where apply_id={preset_apply}") == 'PENDING'
       and sql(f"select shelf_status from ts_shelf_item where space_id={FIN} and obj_type='RESOURCE' and obj_id={res_id}") == 'AUDITING', str(r)[:200])
    before_trade = portal('/trade', pageNum=1, pageSize=100, objType='RESOURCE')
    ok('7.2 审核前门户交易大厅不含 AUDITING 资源', not any(str(x.get('objId')) == str(res_id) for x in before_trade.get('rows') or []))
    r = admin.get('/trustspace/shelf/apply/list', pageNum=1, pageSize=100, auditStatusList='PENDING', objType='RESOURCE')
    ok('7.2 P07 资源审批队列可见该申请', any(str(x.get('applyId')) == str(preset_apply) for x in r.get('rows') or []))
    p_before = sql(f"select progress_shelf from ts_space where space_id={FIN}")
    sql(f"update ts_space set progress_shelf='0' where space_id={FIN}")   # 制造进度变化以验证 refreshShelfProgress
    r = admin.post('/trustspace/shelf/apply/batchApprove', {'applyIds': [preset_apply], 'remark': '集成通过'})
    ok('7.2 P07 批量通过该申请', r.get('code') == 200, str(r)[:200])
    ok('7.2 ts_shelf_item 置 ON + 申请 APPROVED + 待办办结',
       sql(f"select shelf_status from ts_shelf_item where space_id={FIN} and obj_type='RESOURCE' and obj_id={res_id}") == 'ON'
       and sql(f"select audit_status from ts_shelf_apply where apply_id={preset_apply}") == 'APPROVED'
       and sql(f"select count(1) from ts_todo where biz_type='SHELF_APPLY' and biz_id={preset_apply} and status='PENDING'") == '0')
    after_trade = portal('/trade', pageNum=1, pageSize=100, objType='RESOURCE')
    ok('7.2 W2 门户 /trade 出现该资源且 total +1', any(str(x.get('objId')) == str(res_id) for x in after_trade.get('rows') or [])
       and after_trade.get('total') == before_trade.get('total', 0) + 1, f"{before_trade.get('total')}→{after_trade.get('total')}")
    # 7.3 审批通过后 refreshShelfProgress → P02 空间总览进度条变化
    ok('7.3 审批通过后 ITsSpaceService.refreshShelfProgress 使 progress_shelf 0→1', sql(f"select progress_shelf from ts_space where space_id={FIN}") == '1')
    r = admin.get(f'/trustspace/space/{FIN}')
    ok('7.3 P02 空间详情 progressShelf=1（进度条三项齐全）', r.get('code') == 200 and str(r.get('data', {}).get('progressShelf')) == '1', str(r)[:200])
    r = admin.get('/trustspace/space/list', pageNum=1, pageSize=50, keyword='金融')
    ok('7.3 P02 列表回显进度', any(str(x.get('spaceId')) == str(FIN) and str(x.get('progressShelf')) == '1' for x in r.get('rows') or []))
    # 7.4 下架链路：ts_operator 发起下架申请（OFF 申请，需审批）→ ts_admin 通过 → item OFF → 门户 trade 不再展示
    item_id = sql(f"select item_id from ts_shelf_item where space_id={FIN} and obj_type='RESOURCE' and obj_id={res_id}")
    r = opr.put(f'/trustspace/shelf/item/{item_id}/off', reason='集成清理下架')
    off_apply = r.get('data')
    ok('7.4 发起下架申请（OFF 申请 PENDING，item 仍 ON）', r.get('code') == 200 and off_apply
       and sql(f"select apply_type||'/'||audit_status from ts_shelf_apply where apply_id={off_apply}") == 'OFF/PENDING'
       and sql(f"select shelf_status from ts_shelf_item where item_id={item_id}") == 'ON', str(r)[:200])
    r = admin.post('/trustspace/shelf/apply/approve', {'applyId': off_apply, 'remark': '同意下架'})
    ok('7.4 下架审批通过 → item OFF + 门户 trade 不再展示', r.get('code') == 200 and sql(f"select shelf_status from ts_shelf_item where item_id={item_id}") == 'OFF'
       and not any(str(x.get('objId')) == str(res_id) for x in portal('/trade', pageNum=1, pageSize=100, objType='RESOURCE').get('rows') or []), str(r)[:200])
    sql(f"update ts_space set progress_shelf='{p_before}' where space_id={FIN}")
    for ap_ in (preset_apply, off_apply):
        sql(f"delete from ts_approve_log where biz_type='SHELF_APPLY' and biz_id={ap_}")
        sql(f"delete from ts_todo where biz_type='SHELF_APPLY' and biz_id={ap_}")
        sql(f"delete from ts_shelf_apply where apply_id={ap_}")
    sql(f"delete from ts_shelf_item where item_id={item_id}")

    # ------------------------------------------------------------------ 8. P07 批量上架 + 导出对账（R4）
    print('== 8. P07 批量上架（≥2 候选）→ P06 batchApprove → 全部 ON；导出 Excel 行数 = 列表 total、中文表头')
    import io as _io
    try:
        from openpyxl import load_workbook as _lwb
    except ImportError:  # CI/沙盒未装 openpyxl 时退化：只校验 200 + 非空，不解析表头
        _lwb = None
    bak_off('PRODUCT', 2)
    cand = opr.get('/trustspace/shelf/candidate/products', pageNum=1, pageSize=50, selectableOnly='true')
    pc = [x for x in cand.get('rows') or [] if x.get('selectable')]
    ok('8 FIN 可批量上架产品候选 ≥ 2', len(pc) >= 2, str(cand)[:200])
    pick = [x['objId'] for x in pc[:2]]
    r = opr.post('/trustspace/shelf/apply/submit', {'objType': 'PRODUCT', 'objIds': pick, 'applyType': 'ON', 'shelfDesc': 'R4 批量上架'})
    b_ids = r.get('data') or []
    ok('8 批量提交 2 条产品上架（CP 前缀、AUDITING 在架）', r.get('code') == 200 and len(b_ids) == 2
       and sql(f"select count(1) from ts_shelf_apply where apply_id in ({b_ids[0]},{b_ids[1]}) and apply_no like 'CP%' and audit_status='PENDING'") == '2'
       and sql(f"select count(1) from ts_shelf_item where space_id={FIN} and obj_type='PRODUCT' and obj_id in ({pick[0]},{pick[1]}) and shelf_status='AUDITING'") == '2', str(r)[:200])
    r = opr.post('/trustspace/shelf/apply/submit', {'objType': 'PRODUCT', 'objIds': pick, 'applyType': 'ON'})
    ok('8 重复上架幂等拦截（已有待审 / 在架）', r.get('code') != 200 or not r.get('data'), str(r)[:200])
    on_before = int(sql(f"select count(1) from ts_shelf_item where space_id={FIN} and obj_type='PRODUCT' and shelf_status='ON'"))
    r = admin.post('/trustspace/shelf/apply/batchApprove', {'applyIds': b_ids, 'remark': 'R4 批量通过'})
    ok('8 P06 批量通过 2 条', r.get('code') == 200, str(r)[:200])
    ok('8 全部 ON（在架 +2，申请 APPROVED，待办办结）',
       int(sql(f"select count(1) from ts_shelf_item where space_id={FIN} and obj_type='PRODUCT' and shelf_status='ON'")) == on_before + 2
       and sql(f"select count(1) from ts_shelf_apply where apply_id in ({b_ids[0]},{b_ids[1]}) and audit_status='APPROVED'") == '2'
       and sql(f"select count(1) from ts_todo where biz_type='SHELF_APPLY' and biz_id in ({b_ids[0]},{b_ids[1]}) and status='PENDING'") == '0')
    # 导出对账：在架清单（PRODUCT）行数 = 列表 total；审批清单（PENDING）行数 = 列表 total；表头中文齐全
    lst = admin.get('/trustspace/shelf/item/list', pageNum=1, pageSize=1, objType='PRODUCT')
    rr = admin.s.post(admin.base + '/trustspace/shelf/item/export', headers=admin._h(), params={'objType': 'PRODUCT'})
    if _lwb is None:
        ok('8 在架清单导出：xlsx 200 非空（openpyxl 未安装，跳过表头解析）', rr.status_code == 200 and len(rr.content) > 1000, rr.status_code)
    else:
        ws = _lwb(_io.BytesIO(rr.content), read_only=True).active
        rows_x = list(ws.iter_rows(values_only=True))
        header = [str(c) for c in rows_x[0]] if rows_x else []
        ok('8 在架清单导出：xlsx 200，行数 = 列表 total', rr.status_code == 200 and len(rows_x) - 1 == lst.get('total'), f'{len(rows_x) - 1} vs {lst.get("total")}')
        ok('8 在架清单表头中文齐全（对象类型/对象名称/提供方主体/在架状态/上架时间/上架人）', {'对象类型', '对象名称', '提供方主体', '在架状态', '上架时间', '上架人'} <= set(header), header)
        ok('8 在架清单字典列转中文（在架 / 下架 …）', any(str(x[header.index('在架状态')]) in ('在架', '下架', '审批中', '已过期') for x in rows_x[1:2]), str(rows_x[1:2])[:200])
    lst = admin.get('/trustspace/shelf/apply/list', pageNum=1, pageSize=1, auditStatusList='APPROVED', objType='PRODUCT')
    rr = admin.s.post(admin.base + '/trustspace/shelf/apply/export', headers=admin._h(), params={'auditStatusList': 'APPROVED', 'objType': 'PRODUCT'})
    if _lwb is None:
        ok('8 审批清单导出：xlsx 200 非空（openpyxl 未安装，跳过表头解析）', rr.status_code == 200 and len(rr.content) > 1000, rr.status_code)
    else:
        ws = _lwb(_io.BytesIO(rr.content), read_only=True).active
        rows_x = list(ws.iter_rows(values_only=True))
        header = [str(c) for c in rows_x[0]] if rows_x else []
        ok('8 审批清单导出：行数 = 列表 total（导出即当前视图）', rr.status_code == 200 and len(rows_x) - 1 == lst.get('total'), f'{len(rows_x) - 1} vs {lst.get("total")}')
        ok('8 审批清单表头中文齐全（申请单号/对象名称/申请类型/审批状态/审批人/审批意见/申请时间）', {'申请单号', '对象名称', '申请类型', '审批状态', '审批人', '审批意见', '申请时间'} <= set(header), header)
    ok('8 卖方无导出权限', seller.s.post(seller.base + '/trustspace/shelf/item/export', headers=seller._h(), params={'objType': 'PRODUCT'}).headers.get('Content-Type', '').startswith('application/json'))
    # 清理
    for ap_ in b_ids:
        sql(f"delete from ts_approve_log where biz_type='SHELF_APPLY' and biz_id={ap_}")
        sql(f"delete from ts_todo where biz_type='SHELF_APPLY' and biz_id={ap_}")
        sql(f"delete from ts_shelf_apply where apply_id={ap_}")
    sql(f"delete from ts_shelf_item where space_id={FIN} and obj_type='PRODUCT' and obj_id in ({pick[0]},{pick[1]}) and last_apply_id in ({b_ids[0]},{b_ids[1]})")

    # ------------------------------------------------------------------ R5 §9 证明材料附件（台账 W1-R4-3）
    print('== 9. 上架申请证明材料：3 个 ossId → 详情 attachments=3；6 个被拒；非 pdf/jpg/png 被拒；批量提交逐条绑定')
    bak_off('PRODUCT', 3)
    cand = opr.get('/trustspace/shelf/candidate/products', pageNum=1, pageSize=50, selectableOnly='true')
    pc = [x for x in cand.get('rows') or [] if x.get('selectable')]
    ok('9 可上架产品候选 ≥ 2', len(pc) >= 2, str(cand)[:200])
    a_pick = [x['objId'] for x in pc[:2]]
    # 种子 sys_oss 5001–5099：5001 png / 5002 jpg / 5003 pdf / 5004 pdf / 5005 docx / 5006 png
    r = opr.post('/trustspace/shelf/apply/submit', {'objType': 'PRODUCT', 'objIds': a_pick, 'applyType': 'ON', 'shelfDesc': 'R5 带附件', 'ossIds': [5003, 5004, 5001]})
    a_ids = r.get('data') or []
    ok('9 带 3 个 ossId 批量提交 2 条成功', r.get('code') == 200 and len(a_ids) == 2, str(r)[:200])
    if len(a_ids) == 2:
        d1 = opr.get(f'/trustspace/shelf/apply/{a_ids[0]}')
        d2 = admin.get(f'/trustspace/shelf/apply/{a_ids[1]}')
        att1 = (d1.get('data') or {}).get('attachments') or []
        att2 = (d2.get('data') or {}).get('attachments') or []
        ok('9 详情 attachments 长度 = 3（申请人视角）', len(att1) == 3, str(d1)[:300])
        ok('9 批量提交：第 2 张申请同样绑定 3 个附件（审核人视角，含 fileName/url）', len(att2) == 3 and all(x.get('fileName') and x.get('url') for x in att2), str(att2)[:300])
        ok('9 SQL 对账 ts_attachment biz=SHELF_APPLY 共 6 行', sql(f"select count(1) from ts_attachment where biz_type='SHELF_APPLY' and biz_id in ({a_ids[0]},{a_ids[1]})") == '6')
        ok('9 附件顺序按提交 ossIds（5003 在前）', str(att1[0].get('ossId')) == '5003' if att1 else False, str(att1[:1])[:200])
    r = opr.post('/trustspace/shelf/apply/submit', {'objType': 'PRODUCT', 'objIds': [pc[2]['objId']] if len(pc) > 2 else a_pick, 'applyType': 'ON', 'ossIds': [5001, 5002, 5003, 5004, 5006, 5007]})
    ok('9 6 个附件被拒（≤5）', r.get('code') != 200 and '5' in str(r.get('msg')), str(r)[:200])
    r = opr.post('/trustspace/shelf/apply/submit', {'objType': 'PRODUCT', 'objIds': [pc[2]['objId']] if len(pc) > 2 else a_pick, 'applyType': 'ON', 'ossIds': [5005]})
    ok('9 docx 附件被拒（仅 pdf/jpg/png）', r.get('code') != 200 and 'pdf' in str(r.get('msg')), str(r)[:200])
    ok('9 被拒提交未落库', sql(f"select count(1) from ts_shelf_apply where space_id={FIN} and obj_type='PRODUCT' and audit_status='PENDING' and shelf_desc is null and apply_time > now() - interval '1 minute' and apply_id not in ({','.join(map(str, a_ids)) or '0'})") == '0')
    # 清理
    for ap_ in a_ids:
        sql(f"delete from ts_attachment where biz_type='SHELF_APPLY' and biz_id={ap_}")
        sql(f"delete from ts_approve_log where biz_type='SHELF_APPLY' and biz_id={ap_}")
        sql(f"delete from ts_todo where biz_type='SHELF_APPLY' and biz_id={ap_}")
        sql(f"delete from ts_shelf_apply where apply_id={ap_}")
    if a_ids:
        sql(f"delete from ts_shelf_item where space_id={FIN} and obj_type='PRODUCT' and obj_id in ({a_pick[0]},{a_pick[1]}) and last_apply_id in ({','.join(map(str, a_ids))})")
    # F-4：§2 / §7.2 / §8 / §9 为造候选置 OFF（并被自清理删除）的在架对象整行还原，§10 起需要 FIN 在架产品
    n_bak, n_on = bak_restore()
    ok(f'F-4 造候选备份已整行还原（{n_bak} 条，全部回到 ON）并清理备份表', n_bak > 0 and n_on == n_bak
       and sql(f"select count(*) from information_schema.tables where table_name='{BAK}'") == '0', f'{n_on}/{n_bak}')

    # ------------------------------------------------------------------ R5 §10 P05 咨询 / 订购意向（台账 W2-R4-6）
    print('== 10. W2 门户提交 ORDER 意向 → P05 咨询页签可见（脱敏）→ 回复 → status=REPLIED；ts_manager2 403；只改三列')
    portal = Client(a.base, a.redis_pwd)
    portal.login('ts_portal', 'admin123')
    sql("delete from ts_portal_consult where content like 'SMOKE_W1%'")
    pid = sql(f"select obj_id from ts_shelf_item where space_id={FIN} and obj_type='PRODUCT' and shelf_status='ON' order by item_id limit 1")
    pend_before = admin.get('/trustspace/space/consult/list', pageNum=1, pageSize=1, status='PENDING').get('total') or 0
    r = portal.post('/trustspace/portal/fin/consult', {'objType': 'PRODUCT', 'objId': int(pid), 'content': 'SMOKE_W1 订购意向：希望按月订阅该产品', 'consultType': 'ORDER'})
    cid = r.get('data')
    ok('10 W2 门户登录用户提交 ORDER 意向', r.get('code') == 200 and cid, str(r)[:200])
    lst = admin.get('/trustspace/space/consult/list', pageNum=1, pageSize=20, status='PENDING', consultType='ORDER')
    row = next((x for x in lst.get('rows') or [] if str(x.get('consultId')) == str(cid)), None)
    ok('10 P05 咨询页签 PENDING total +1 且含该条', (admin.get('/trustspace/space/consult/list', pageNum=1, pageSize=1, status='PENDING').get('total') or 0) == pend_before + 1 and row is not None, str(lst)[:300])
    raw_phone = sql(f"select coalesce(consult_phone,'') from ts_portal_consult where consult_id={cid}")
    ok('10 联系人手机号脱敏（含 * 或为空）', row is not None and (not raw_phone or (row.get('consultPhone') or '').count('*') >= 4 and row.get('consultPhone') != raw_phone), str(row)[:200])
    ok('10 类型 ORDER / 对象名称 / 内容回显', row is not None and row.get('consultType') == 'ORDER' and row.get('objName') and 'SMOKE_W1' in row.get('content', ''))
    r = admin.get('/trustspace/space/consult/list', pageNum=1, pageSize=5, orderByColumn='createTime', isAsc='desc')
    ok('10 排序白名单 createTime desc 生效', r.get('code') == 200 and len(r.get('rows') or []) >= 1, str(r)[:200])
    r = admin.get('/trustspace/space/consult/list', pageNum=1, pageSize=5, orderByColumn='consult_phone;drop', isAsc='desc')
    ok('10 非白名单排序被忽略（200，走默认排序）', r.get('code') == 200)
    r = pure.put(f'/trustspace/space/consult/{cid}/reply', {'replyContent': '越权'})
    ok('10 ts_manager2 回复 403', r.get('code') == 403, str(r)[:200])
    r = pure.get('/trustspace/space/consult/list', pageNum=1, pageSize=1)
    ok('10 ts_manager2 列表 403', r.get('code') == 403, str(r)[:200])
    r = admin.put(f'/trustspace/space/consult/{cid}/reply', {'replyContent': ''})
    ok('10 空回复被拒', r.get('code') != 200)
    snap = sql(f"select obj_type||'|'||obj_id||'|'||coalesce(obj_name,'')||'|'||consult_type||'|'||coalesce(consult_name,'')||'|'||coalesce(consult_phone,'')||'|'||content||'|'||coalesce(consult_user_id::text,'') from ts_portal_consult where consult_id={cid}")
    r = admin.put(f'/trustspace/space/consult/{cid}/reply', {'replyContent': 'SMOKE_W1 回复：已安排客户经理联系'})
    ok('10 回复成功', r.get('code') == 200, str(r)[:200])
    ok('10 status=REPLIED + reply_content/reply_time 落库', sql(f"select status from ts_portal_consult where consult_id={cid}") == 'REPLIED'
       and sql(f"select count(1) from ts_portal_consult where consult_id={cid} and reply_content like 'SMOKE_W1 回复%' and reply_time is not null") == '1')
    snap2 = sql(f"select obj_type||'|'||obj_id||'|'||coalesce(obj_name,'')||'|'||consult_type||'|'||coalesce(consult_name,'')||'|'||coalesce(consult_phone,'')||'|'||content||'|'||coalesce(consult_user_id::text,'') from ts_portal_consult where consult_id={cid}")
    ok('10 契约：除 reply_content/reply_time/status 外其余列未变', snap == snap2, f'{snap} vs {snap2}')
    r = admin.put(f'/trustspace/space/consult/{cid}/reply', {'replyContent': '再回复'})
    ok('10 已回复的不可再回复', r.get('code') != 200, str(r)[:200])
    r = admin.get('/trustspace/space/consult/list', pageNum=1, pageSize=20, status='REPLIED')
    ok('10 REPLIED 筛选可见该条（含 replyContent）', any(str(x.get('consultId')) == str(cid) and x.get('replyContent') for x in r.get('rows') or []))
    sql(f"delete from ts_portal_consult where consult_id={cid}")

    # ------------------------------------------------------------------ R5 §11 导出守卫（台账 W5-R4-6）
    print('== 11. 导出守卫：> 5000 行抛「导出结果超过 5000 行，请缩小筛选范围」；≤ 5000 正常')
    # 造数：向 ts_shelf_item 插入 5001 条 OFF 的临时行（marker obj_code=SMOKE_W1_GUARD），导出后删除
    guard_n = 5001
    sql(f"delete from ts_shelf_item where obj_code='SMOKE_W1_GUARD'")
    sql(f"""insert into ts_shelf_item (item_id, space_id, obj_type, obj_id, obj_code, obj_name, subject_id, subject_name, shelf_status, off_time, create_time)
            select 9900000000 + g, {FIN}, 'RESOURCE', 9900000000 + g, 'SMOKE_W1_GUARD', 'SMOKE_W1_GUARD_' || g, {SELLER_SUBJECT}, '冒烟', 'OFF', now(), now()
            from generate_series(1, {guard_n}) g""")
    ok(f'11 造数 {guard_n} 行 OFF 资源', sql("select count(1) from ts_shelf_item where obj_code='SMOKE_W1_GUARD'") == str(guard_n))
    rr = admin.s.post(admin.base + '/trustspace/shelf/item/export', headers=admin._h(), params={'objType': 'RESOURCE', 'shelfStatusList': 'OFF'})
    body = rr.text[:300]
    ok('11 在架清单导出 > 5000 行 → 不静默截断，返回 JSON 提示', rr.headers.get('Content-Type', '').startswith('application/json') and '5000' in body and '缩小筛选范围' in body, body)
    rr = admin.s.post(admin.base + '/trustspace/shelf/item/export', headers=admin._h(), params={'objType': 'RESOURCE', 'shelfStatusList': 'OFF', 'keyword': 'SMOKE_W1_GUARD_1'})
    ok('11 缩小筛选后（≤ 5000）正常导出 xlsx', rr.status_code == 200 and not rr.headers.get('Content-Type', '').startswith('application/json'), rr.headers.get('Content-Type'))
    sql("delete from ts_shelf_item where obj_code='SMOKE_W1_GUARD'")
    ok('11 造数已清理', sql("select count(1) from ts_shelf_item where obj_code='SMOKE_W1_GUARD'") == '0')
    rr = admin.s.post(admin.base + '/trustspace/shelf/apply/export', headers=admin._h(), params={'objType': 'PRODUCT'})
    ok('11 审批清单导出（当前 ≤ 5000）正常 xlsx', rr.status_code == 200 and not rr.headers.get('Content-Type', '').startswith('application/json'))

    # ------------------------------------------------------------------ §12 R7 F-3 子空间新闻管理（新增草稿 → 门户不可见 → 发布 → 可见 → 置顶 → 下线 → 删除，自清理）
    print('== 12. F-3 子空间新闻：草稿 → 门户 /trustspace/portal/fin/news 不可见 → 发布 → 可见 → 置顶 → 下线 → 删除')
    anon = SpaceClient(a.base, a.redis_pwd, None)
    title12 = f'W1冒烟新闻{suffix}'
    r = admin.post('/trustspace/space/news', {'spaceId': FIN, 'title': title12, 'summary': '冒烟摘要', 'content': '<p>冒烟正文</p>', 'source': '冒烟', 'saveAsDraft': True})
    ok('12 新增草稿', r.get('code') == 200 and r.get('data'), str(r)[:200])
    nid = r.get('data')
    r = admin.get('/trustspace/space/news/list', pageNum=1, pageSize=50, keyword=title12)
    ok('12 管理列表可见且 DRAFT', r.get('code') == 200 and any(str(x.get('newsId')) == str(nid) and x.get('publishStatus') == 'DRAFT' for x in r.get('rows', [])), str(r)[:200])
    r = anon.get('/trustspace/portal/fin/news', pageNum=1, pageSize=100)
    ok('12 草稿门户不可见', r.get('code') == 200 and not any(x.get('title') == title12 for x in r.get('rows', [])), str(r)[:200])
    ok('12 发布', admin.put(f'/trustspace/space/news/{nid}/publish', {}).get('code') == 200)
    r = anon.get('/trustspace/portal/fin/news', pageNum=1, pageSize=100)
    ok('12 发布后门户可见', r.get('code') == 200 and any(x.get('title') == title12 for x in r.get('rows', [])), str(r)[:200])
    ok('12 置顶', admin.put(f'/trustspace/space/news/{nid}/top', {}).get('code') == 200)
    r = admin.get(f'/trustspace/space/news/{nid}')
    ok('12 详情 topFlag=1 / PUBLISHED', r.get('code') == 200 and (r.get('data') or {}).get('topFlag') == '1' and (r.get('data') or {}).get('publishStatus') == 'PUBLISHED', str(r)[:200])
    r = admin.get('/trustspace/space/news/list', pageNum=1, pageSize=5, publishStatusList='PUBLISHED')
    ok('12 P05 运营动态数据源（PUBLISHED 5 条）含新发布新闻', r.get('code') == 200 and any(str(x.get('newsId')) == str(nid) for x in r.get('rows', [])), str(r)[:200])
    r = admin.delete(f'/trustspace/space/news/{nid}')
    ok('12 已发布不可直接删除', r.get('code') != 200, str(r)[:200])
    ok('12 下线', admin.put(f'/trustspace/space/news/{nid}/offline', {}).get('code') == 200)
    r = anon.get('/trustspace/portal/fin/news', pageNum=1, pageSize=100)
    ok('12 下线后门户不可见', r.get('code') == 200 and not any(x.get('title') == title12 for x in r.get('rows', [])), str(r)[:200])
    ok('12 删除', admin.delete(f'/trustspace/space/news/{nid}').get('code') == 200)
    ok('12 新闻已清理', sql(f"select count(1) from ts_space_news where news_id={nid} and del_flag='0'") == '0')
    r = seller.post('/trustspace/space/news', {'spaceId': FIN, 'title': '卖方越权', 'content': '<p>x</p>', 'saveAsDraft': True})
    ok('12 卖方无 ts:spaceNews:add 被拒', r.get('code') != 200, str(r)[:200])

    bak_restore()   # 兜底（§9 后已还原，此处应为 0）

    print(f'\n== 结果：PASS={PASS} FAIL={FAIL}')
    sys.exit(1 if FAIL else 0)


if __name__ == '__main__':
    main()
