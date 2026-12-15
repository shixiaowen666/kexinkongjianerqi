#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W2 子空间门户接口冒烟（复用 smoke_space_flow.Client）

覆盖：7 个 slug 的 config/home/trade/demand/merchant/about 匿名可访问且主色各异；停用/不存在空间 404；
      交易大厅筛选（类型 / 价格 / 排序）与分页上限；产品详情（评价 / 成交 / 相关）；数商脱敏；
      匿名咨询需留资（负向）→ 留资后成功；登录后入驻提交（负向校验 + 正向写入 ts_partner_apply PENDING + 待办）；
      第 4 轮：ORDER 意向（匿名 401 / 非产品资源拒绝 / 登录成功 consult_type=ORDER 计数 +1）；访问埋点 ts_visit_log 对账（匿名 user_id 空 / 登录带 user_id）；
      跨包集成 ① join 提交 → W3 审核队列 → 审核通过 → 门户 merchant 出现伙伴 ② W1 PUT/publish 门户配置 → 匿名 config 立即变化 ③ W4 发布需求 → W1 审核通过 → 门户 demand 出现。
      脚本结束自清理（删除本次新建的咨询 / 埋点 / 入驻 / 伙伴 / 需求，还原门户配置），脏库可重复运行。
用法：python3 smoke_w2_portal.py [--base http://localhost:8080] [--redis-pwd CHANGE_ME_PASSWORD]
版本：v2.0.0-m1   创建：AI研发（W2）   日期：2026-12-11
修改记录：2026-12-12 AI研发（W2）第 4 轮：ORDER / 埋点对账 / 三条跨包集成 + 自清理
          2026-12-12 AI研发（W2）第 5 轮：COLUMN 列表页埋点对账 +3；W4 knowledge/public 政策区块可用性
          2026-12-13 AI研发（W2）第 7 轮：§10 F-3 新闻 3 接口匿名可访问 / 阅读量 +1 / 不存在 slug 404 / config 第 7 栏 news；F-15 /demand/publish 与 /mine 匿名 401
"""
import json
import argparse, os, random, string, sys, time
sys.path.insert(0, os.path.dirname(__file__))
from smoke_space_flow import Client, ok  # noqa
import smoke_space_flow as S
import subprocess


def sql(q):
    """直查 PG，用于与门户接口返回值对账（避免写死种子计数）"""
    r = subprocess.run(['psql', '-h', 'localhost', '-U', 'trustspace', '-d', 'trustspace', '-tAc', q],
                       env=dict(os.environ, PGPASSWORD='CHANGE_ME_PASSWORD'), capture_output=True, text=True)
    return r.stdout.strip()

SLUGS = ['fin', 'cul', 'med', 'ind', 'geo', 'met', 'log']
CREATED = {'consult': [], 'apply': [], 'partner': [], 'demand': [], 'visit_marker': None}
REDIS_PWD = ['CHANGE_ME_PASSWORD']


def reset_rate():
    """清本机 IP 的门户匿名写限流（consult 5/min、visit 60/min），保证脚本在 1 分钟内可重复运行 / 与 E2E 连跑"""
    args = ['redis-cli', '--no-auth-warning'] + (['-a', REDIS_PWD[0]] if REDIS_PWD[0] else [])
    keys = subprocess.run(args + ['--scan', '--pattern', '*ts:portal:rate:*'], capture_output=True, text=True).stdout.split()
    if keys:
        subprocess.run(args + ['del'] + keys, capture_output=True, text=True)


def cleanup():
    """删除本次新建数据（按 ID），不动种子；门户配置在各段内 finally 还原"""
    reset_rate()
    ids = ','.join(str(i) for i in CREATED['consult'] if i) or '0'
    sql(f"delete from ts_portal_consult where consult_id in ({ids}) or content like 'SMOKE_W2%'")
    if CREATED['visit_marker']:
        sql(f"delete from ts_visit_log where visit_time >= '{CREATED['visit_marker']}' and visit_ip in ('127.0.0.1','0:0:0:0:0:0:0:1','::1')")
    pids = ','.join(str(i) for i in CREATED['partner'] if i) or '0'
    aids = ','.join(str(i) for i in CREATED['apply'] if i) or '0'
    sql(f"delete from ts_partner_qualification where partner_id in ({pids}) or apply_id in ({aids})")
    sql(f"delete from ts_partner_coop_log where partner_id in ({pids})")
    sql(f"delete from ts_approve_log where biz_type='PARTNER_APPLY' and biz_id in ({aids})")
    sql(f"delete from ts_todo where biz_type='PARTNER_APPLY' and biz_id in ({aids})")
    sql(f"delete from ts_message where biz_type='PARTNER_APPLY' and biz_id in ({aids})")
    sql(f"delete from ts_attachment where biz_type='PARTNER_APPLY' and biz_id in ({aids})")
    sql(f"delete from ts_partner where partner_id in ({pids})")
    sql(f"delete from ts_partner_apply where apply_id in ({aids}) or subject_name like '冒烟W2%'")
    dids = ','.join(str(i) for i in CREATED['demand'] if i) or '0'
    sql(f"delete from ts_approve_log where biz_type='DEMAND_SHELF' and biz_id in (select shelf_id from ts_demand_shelf where demand_id in ({dids}))")
    sql(f"delete from ts_todo where (biz_type='DEMAND' and biz_id in ({dids})) or (biz_type='DEMAND_SHELF' and biz_id in (select shelf_id from ts_demand_shelf where demand_id in ({dids})))")
    sql(f"delete from ts_demand_shelf where demand_id in ({dids})")
    sql(f"delete from ts_demand_claim where demand_id in ({dids})")
    sql(f"delete from ts_demand where demand_id in ({dids}) or demand_name like '冒烟W2%'")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=os.environ.get('TS_BASE', 'http://localhost:8080'))
    ap.add_argument('--redis-pwd', default=os.environ.get('TS_REDIS_PASSWORD', 'CHANGE_ME_PASSWORD'))
    a = ap.parse_args()
    REDIS_PWD[0] = a.redis_pwd
    anon = Client(a.base, a.redis_pwd)
    cleanup()  # 上次异常中断的残留 + 限流 key

    print('== 1. 匿名读取 7 个空间门户')
    colors = set()
    for s in SLUGS:
        cfg = anon.get(f'/trustspace/portal/{s}/config')
        ok(f'{s} config 200', cfg.get('code') == 200, str(cfg)[:120])
        d = cfg.get('data') or {}
        colors.add(d.get('themeColor'))
        ok(f'{s} 栏目/Banner/统计齐全', len(d.get('columns') or []) >= 5 and len(d.get('banners') or []) >= 1 and (d.get('stats') or {}).get('productCount', 0) > 0)
        home = anon.get(f'/trustspace/portal/{s}/home')
        ok(f'{s} home 热门产品/最新需求/推荐数商', home.get('code') == 200 and len(home['data']['hotProducts']) > 0
           and len(home['data']['latestDemands']) > 0 and len(home['data']['recommendPartners']) > 0, str(home)[:120])
        for col in ('trade', 'demand', 'merchant'):
            r = anon.get(f'/trustspace/portal/{s}/{col}')
            ok(f'{s} {col} 列表有数据', r.get('code') == 200 and r.get('total', 0) > 0, str(r)[:120])
        about = anon.get(f'/trustspace/portal/{s}/about')
        ok(f'{s} about 有定位/数据来源', about.get('code') == 200 and about['data']['config'].get('positioning'))
    kp = anon.get('/trustspace/knowledge/public/list', spaceId=1001, category='POLICY', limit=5)
    ok('W4 公开知识 POLICY 匿名可读（about 政策与公告区块数据源）', kp.get('code') == 200 and len(kp.get('data') or []) >= 1 and 'content' not in (kp['data'][0] or {}) or (kp['data'][0] or {}).get('content') is None, str(kp)[:160])
    if kp.get('data'):
        kd = anon.get(f"/trustspace/knowledge/public/{kp['data'][0]['id']}", spaceId=1001)
        ok('W4 公开知识详情含正文且无 <script>', kd.get('code') == 200 and kd['data'].get('content') and '<script' not in kd['data']['content'].lower(), str(kd)[:120])
    ok('7 个空间主色各异', len(colors) == 7, str(colors))

    print('== 2. 负向：停用 / 不存在空间')
    ok('停用空间 chem → 404', anon.get('/trustspace/portal/chem/home').get('code') == 404)
    ok('不存在空间 xyz → 404', anon.get('/trustspace/portal/xyz/config').get('code') == 404)
    ok('非法 slug → 404', anon.get('/trustspace/portal/a-b/config').get('code') == 404)

    print('== 3. 交易大厅筛选 / 排序 / 分页')
    allr = anon.get('/trustspace/portal/fin/trade')
    prod = anon.get('/trustspace/portal/fin/trade', objType='PRODUCT')
    res = anon.get('/trustspace/portal/fin/trade', objType='RESOURCE')
    ok('全部 = 产品 + 资源', allr['total'] == prod['total'] + res['total'] and prod['total'] > 0 and res['total'] > 0)
    on_prod = int(sql("select count(1) from ts_shelf_item where space_id=1001 and obj_type='PRODUCT' and shelf_status='ON'"))
    ok('在架对象均为 ON（无 OFF/AUDITING 泄露）', prod['total'] == on_prod, f"product total={prod['total']} db ON={on_prod}")
    fixed = anon.get('/trustspace/portal/fin/trade', objType='PRODUCT', priceType='FIXED', orderBy='priceAsc')
    prices = [x['price'] for x in fixed['rows']]
    ok('固定价升序', prices == sorted(prices) and all(p is not None for p in prices), str(prices))
    neg = anon.get('/trustspace/portal/fin/trade', priceType='NEGOTIABLE')
    ok('面议筛选无价格', all(x['price'] is None for x in neg['rows']) and neg['total'] > 0)
    rng = anon.get('/trustspace/portal/fin/trade', priceMin=20000, priceMax=40000)
    ok('价格区间过滤', all(20000 <= float(x['price']) <= 40000 for x in rng['rows']) and rng['total'] > 0)
    api = anon.get('/trustspace/portal/fin/trade', subType='API')
    ok('子类型 API 过滤', all(x['objSubType'] == 'API' for x in api['rows']) and api['total'] > 0)
    big = anon.get('/trustspace/portal/fin/trade', pageSize=500)
    ok('分页上限 ≤100', len(big['rows']) <= 100)
    p2 = anon.get('/trustspace/portal/fin/trade', pageSize=3, pageNum=2)
    ok('第 2 页 3 条', len(p2['rows']) == 3 and p2['total'] == allr['total'])

    print('== 4. 详情页')
    pid = prod['rows'][0]['objId']
    pd = anon.get(f'/trustspace/portal/fin/product/{pid}')
    ok('产品详情含评价/成交/相关', pd['code'] == 200 and pd['data']['reviews'] is not None and pd['data']['tradeRecords'] is not None and len(pd['data']['related']) > 0)
    ok('评价人已脱敏', all('*' in (r['reviewerName'] or '*') for r in pd['data']['reviews']))
    ok('未上架产品 → 404', anon.get('/trustspace/portal/fin/product/63006').get('code') == 404)
    rid = res['rows'][0]['objId']
    rd = anon.get(f'/trustspace/portal/fin/resource/{rid}')
    ok('资源详情含字段清单', rd['code'] == 200 and len(rd['data']['fields']) > 0)
    dem = anon.get('/trustspace/portal/fin/demand')
    did = dem['rows'][0]['demandId']
    dd = anon.get(f'/trustspace/portal/fin/demand/{did}')
    ok('需求详情手机号脱敏', dd['code'] == 200 and '****' in (dd['data']['contactPhone'] or '****'))
    ok('未上架需求 → 404', anon.get('/trustspace/portal/fin/demand/110005').get('code') == 404)
    mer = anon.get('/trustspace/portal/fin/merchant')
    ok('数商手机号/信用代码脱敏', all('****' in (m['contactPhone'] or '****') and '****' in (m['creditCode'] or '****') for m in mer['rows']))
    ok('数商等级优先排序', mer['rows'][0]['partnerLevel'] == 'STRATEGIC')
    active_cnt = int(sql("select count(1) from ts_partner where space_id=1001 and coop_status='ACTIVE' and del_flag='0'"))
    ok('暂停合作伙伴不出现', all(m['coopStatus'] == 'ACTIVE' for m in mer['rows']) and mer['total'] == active_cnt, f"total={mer['total']} db ACTIVE={active_cnt}")
    md = anon.get(f"/trustspace/portal/fin/merchant/{mer['rows'][0]['partnerId']}")
    ok('数商主页含在架产品', md['code'] == 200 and isinstance(md['data']['products'], list))
    lvl = anon.get('/trustspace/portal/fin/merchant', partnerLevel='CORE')
    core_cnt = int(sql("select count(1) from ts_partner where space_id=1001 and coop_status='ACTIVE' and partner_level='CORE' and del_flag='0'"))
    ok('数商等级筛选', all(m['partnerLevel'] == 'CORE' for m in lvl['rows']) and lvl['total'] == core_cnt, f"total={lvl['total']} db CORE={core_cnt}")

    print('== 5. 咨询 / 埋点')
    bad = anon.post('/trustspace/portal/fin/consult', {'objType': 'PRODUCT', 'objId': pid, 'content': '匿名咨询缺留资'})
    ok('匿名咨询缺留资 → 拒绝', bad.get('code') != 200)
    bad2 = anon.post('/trustspace/portal/fin/consult', {'objType': 'PRODUCT', 'objId': pid, 'content': '短'})
    ok('咨询内容过短 → 拒绝', bad2.get('code') != 200)
    good = anon.post('/trustspace/portal/fin/consult', {'objType': 'DEMAND', 'objId': did, 'content': '我们可以响应该需求，请联系。', 'consultName': '冒烟', 'consultPhone': '13900000000'})
    ok('留资后匿名咨询成功', good.get('code') == 200 and good.get('data'), str(good)[:120])
    dd2 = anon.get(f'/trustspace/portal/fin/demand/{did}')
    ok('需求咨询数 +1', dd2['data']['consultCount'] == dd['data']['consultCount'] + 1)
    ok('访问埋点 200', anon.post('/trustspace/portal/fin/visit', {'objType': 'PRODUCT', 'objId': pid}).get('code') == 200)
    ok('非法埋点类型 → 拒绝', anon.post('/trustspace/portal/fin/visit', {'objType': 'XXX', 'objId': pid}).get('code') != 200)

    print('== 6. 入驻申请')
    ok('匿名提交入驻 → 401', anon.post('/trustspace/portal/join/submit', {}).get('code') == 401)
    portal = Client(a.base, a.redis_pwd)
    portal.login('ts_portal', 'admin123')
    cc = '91140100' + ''.join(random.choices(string.digits + 'ABCDEFGHJKLMNPQRTUWXY', k=10))
    body = {'slug': 'fin', 'subjectName': '冒烟入驻企业' + cc[-4:], 'creditCode': cc, 'subjectType': 'DATA_SERVICE', 'legalPerson': '张三',
            'contactName': '李四', 'contactPhone': '13800000001', 'contactEmail': 'smoke@example.com',
            'licenseOssIds': [5003], 'certOssIds': [5004], 'applyRole': 'SELLER', 'industryCodes': ['FIN'], 'capabilityDesc': '冒烟'}
    r = portal.post('/trustspace/portal/join/submit', {**body, 'creditCode': 'BAD'})
    ok('信用代码格式错误 → 拒绝', r.get('code') != 200)
    r = portal.post('/trustspace/portal/join/submit', {**body, 'licenseOssIds': []})
    ok('缺营业执照 → 拒绝', r.get('code') != 200)
    r = portal.post('/trustspace/portal/join/submit', {**body, 'industryCodes': ['FIN', 'CUL', 'MED', 'IND']})
    ok('行业超过 3 个 → 拒绝', r.get('code') != 200)
    r = portal.post('/trustspace/portal/join/submit', {**body, 'applyRole': 'HACKER'})
    ok('身份非法 → 拒绝', r.get('code') != 200)
    r = portal.post('/trustspace/portal/join/submit', body)
    ok('入驻提交成功', r.get('code') == 200 and r.get('data'), str(r)[:160])
    time.sleep(0.5)
    r2 = portal.post('/trustspace/portal/join/submit', body)
    ok('同主体重复提交 → 拒绝', r2.get('code') != 200)
    mine = portal.get('/trustspace/portal/join/mine', slug='fin')
    me = next((x for x in (mine.get('data') or []) if str(x['applyId']) == str(r.get('data'))), None)
    ok('我的申请可见且 PENDING + 编号 RZ + 附件 + 日志', me is not None and me['auditStatus'] == 'PENDING'
       and me['applyNo'].startswith('RZ') and len(me['qualifications']) == 2 and len(me['logs']) >= 1, str(mine)[:200])
    admin = Client(a.base, a.redis_pwd)
    admin.login('ts_admin', 'admin123')
    todos = admin.get('/trustspace/todo/list', endType='SPACE', spaceId=1001, limit=50)
    ok('管理员待办出现入驻审核', any(t.get('bizType') == 'PARTNER_APPLY' and t.get('bizId') == r.get('data') for t in (todos.get('data') or [])), str(todos)[:160])
    CREATED['apply'].append(r.get('data'))

    print('== 7. 「立即订购 / 申请使用」→ ORDER 意向（二期不做下单）')
    order_before = int(sql(f"select count(1) from ts_portal_consult where space_id=1001 and consult_type='ORDER'"))
    r = anon.post('/trustspace/portal/fin/consult', {'objType': 'PRODUCT', 'objId': pid, 'content': 'SMOKE_W2 匿名订购', 'consultType': 'ORDER', 'consultName': '冒烟', 'consultPhone': '13900000000'})
    ok('匿名 ORDER → 401 登录引导', r.get('code') == 401, str(r)[:120])
    r = portal.post('/trustspace/portal/fin/consult', {'objType': 'DEMAND', 'objId': did, 'content': 'SMOKE_W2 需求不可订购', 'consultType': 'ORDER'})
    ok('需求对象 ORDER → 拒绝', r.get('code') != 200, str(r)[:120])
    r = portal.post('/trustspace/portal/fin/consult', {'objType': 'PRODUCT', 'objId': pid, 'content': 'SMOKE_W2 订购意向：采购 1 年 API 调用', 'consultType': 'BAD'})
    ok('非法 consultType → 拒绝', r.get('code') != 200, str(r)[:120])
    r = portal.post('/trustspace/portal/fin/consult', {'objType': 'PRODUCT', 'objId': pid, 'content': 'SMOKE_W2 订购意向：采购 1 年 API 调用', 'consultType': 'ORDER'})
    ok('登录 ORDER 产品 → 成功', r.get('code') == 200 and r.get('data'), str(r)[:160])
    CREATED['consult'].append(r.get('data'))
    r2 = portal.post('/trustspace/portal/fin/consult', {'objType': 'RESOURCE', 'objId': rid, 'content': 'SMOKE_W2 申请使用：隐私计算方式接入', 'consultType': 'ORDER'})
    ok('登录 ORDER 资源（申请使用）→ 成功', r2.get('code') == 200 and r2.get('data'), str(r2)[:160])
    CREATED['consult'].append(r2.get('data'))
    row = sql(f"select consult_type||'|'||obj_type||'|'||coalesce(consult_user_id::text,'')||'|'||status from ts_portal_consult where consult_id={r.get('data')}")
    ok('落库 consult_type=ORDER / obj_type=PRODUCT / 带 user_id / PENDING', row == 'ORDER|PRODUCT|1008|PENDING', row)
    order_after = int(sql(f"select count(1) from ts_portal_consult where space_id=1001 and consult_type='ORDER'"))
    ok('ORDER 类型咨询计数 +2', order_after == order_before + 2, f'{order_before} → {order_after}')
    r3 = portal.post('/trustspace/portal/fin/consult', {'objType': 'PRODUCT', 'objId': pid, 'content': 'SMOKE_W2 普通咨询不带类型'})
    CREATED['consult'].append(r3.get('data'))
    ok('不传 consultType 默认 CONSULT', sql(f"select consult_type from ts_portal_consult where consult_id={r3.get('data')}") == 'CONSULT')

    print('== 8. 访问埋点 ts_visit_log 对账（W6 visit_count 依赖）')
    CREATED['visit_marker'] = sql("select to_char(now(), 'YYYY-MM-DD HH24:MI:SS')")
    time.sleep(1.1)
    marker = sql("select to_char(now(), 'YYYY-MM-DD HH24:MI:SS')")
    v0 = int(sql(f"select count(1) from ts_visit_log where obj_type='PRODUCT' and obj_id={pid}"))
    anon.get(f'/trustspace/portal/fin/product/{pid}')
    time.sleep(0.5)
    v1 = int(sql(f"select count(1) from ts_visit_log where obj_type='PRODUCT' and obj_id={pid}"))
    ok('详情 GET 不再服务端埋点（避免与页面双计）', v1 == v0, f'{v0} → {v1}')
    ok('匿名页面埋点 200', anon.post('/trustspace/portal/fin/visit', {'objType': 'PRODUCT', 'objId': pid}).get('code') == 200)
    ok('登录页面埋点 200', portal.post('/trustspace/portal/fin/visit', {'objType': 'PRODUCT', 'objId': pid}).get('code') == 200)
    ok('登录 PARTNER 埋点 200', portal.post('/trustspace/portal/fin/visit', {'objType': 'PARTNER', 'objId': mer['rows'][0]['partnerId']}).get('code') == 200)
    # 第 5 轮：列表页 / 栏目级埋点 objType=COLUMN（obj_id = 栏目序号 trade=2 / demand=3 / merchant=4）
    col0 = int(sql("select count(1) from ts_visit_log where obj_type='COLUMN' and space_id=1001"))
    for cid, cname in ((2, '交易大厅'), (3, '需求大厅'), (4, '数商大厅')):
        ok(f'COLUMN 埋点 {cname}({cid}) 200', anon.post('/trustspace/portal/fin/visit', {'objType': 'COLUMN', 'objId': cid, 'objName': cname}).get('code') == 200)
    time.sleep(0.5)
    col1 = int(sql("select count(1) from ts_visit_log where obj_type='COLUMN' and space_id=1001"))
    ok("ts_visit_log(obj_type='COLUMN') +3", col1 == col0 + 3, f'{col0} → {col1}')
    ok('COLUMN 三个栏目序号各 1 行', sql(f"select string_agg(obj_id::text, ',' order by obj_id) from (select distinct obj_id from ts_visit_log where obj_type='COLUMN' and space_id=1001 and visit_time>='{marker}') t") == '2,3,4')
    ok('COLUMN 埋点不计入产品 visitCount 口径', anon.get(f'/trustspace/portal/fin/product/{pid}')['data']['visitCount'] == int(sql(f"select count(1) from ts_visit_log where obj_type='PRODUCT' and obj_id={pid} and visit_time >= date_trunc('day', now()) - interval '29 days'")))
    time.sleep(0.8)
    v2 = int(sql(f"select count(1) from ts_visit_log where obj_type='PRODUCT' and obj_id={pid}"))
    ok('ts_visit_log 增长 +2（匿名 + 登录）', v2 == v0 + 2, f'{v0} → {v2}')
    anon_row = int(sql(f"select count(1) from ts_visit_log where obj_type='PRODUCT' and obj_id={pid} and visit_time>='{marker}' and user_id is null and space_id=1001"))
    login_row = int(sql(f"select count(1) from ts_visit_log where obj_type='PRODUCT' and obj_id={pid} and visit_time>='{marker}' and user_id=1008 and space_id=1001"))
    ok('匿名行 user_id 为空、登录行 user_id=1008，且带 space_id', anon_row == 1 and login_row == 1, f'anon={anon_row} login={login_row}')
    pd2 = anon.get(f'/trustspace/portal/fin/product/{pid}')
    v30 = int(sql(f"select count(1) from ts_visit_log where obj_type='PRODUCT' and obj_id={pid} and visit_time >= date_trunc('day', now()) - interval '29 days'"))
    ok('产品详情 visitCount 与 ts_visit_log（近 30 天口径）对账', pd2['data']['visitCount'] == v30, f"{pd2['data']['visitCount']} vs {v30}")

    print('== 9. 跨包集成（ts_admin 侧接口触发 → 门户匿名可见 → 还原）')
    # ① join 提交 → W3 P14 队列可见 → 审核通过 → merchant 出现 ts_partner
    apply_id = CREATED['apply'][0]
    q = admin.get('/trustspace/partner/apply/list', pageNum=1, pageSize=50, auditStatusList='PENDING', spaceId=1001)
    ok('① W3 审核队列可见门户入驻申请（join_channel=SELF）', q.get('code') == 200 and any(x['applyId'] == apply_id and x.get('joinChannel') == 'SELF' for x in q.get('rows') or []), str(q)[:200])
    mer0 = anon.get('/trustspace/portal/fin/merchant', pageSize=100)
    r = admin.post('/trustspace/partner/apply/approve', {'applyId': apply_id, 'opinion': '冒烟W2 通过', 'partnerLevel': 'CORE'})
    ok('① ts_admin 审核通过', r.get('code') == 200 and r.get('data'), str(r)[:200])
    partner_id = r.get('data')
    CREATED['partner'].append(partner_id)
    mer1 = anon.get('/trustspace/portal/fin/merchant', pageSize=100)
    hit = next((m for m in mer1.get('rows') or [] if m['partnerId'] == partner_id), None)
    ok('① 门户数商大厅出现新伙伴且 total +1', hit is not None and mer1['total'] == mer0['total'] + 1 and hit['partnerName'] == body['subjectName'], f"total {mer0['total']} → {mer1['total']}")
    ok('① 新伙伴 ts_partner ACTIVE / CORE / space 1001', sql(f"select coop_status||'|'||partner_level||'|'||space_id from ts_partner where partner_id={partner_id}") == 'ACTIVE|CORE|1001')
    md = anon.get(f'/trustspace/portal/fin/merchant/{partner_id}')
    ok('① 新伙伴门户主页 200 且联系方式脱敏', md.get('code') == 200 and '****' in (md['data'].get('contactPhone') or '****'), str(md)[:160])
    mine2 = portal.get('/trustspace/portal/join/mine', slug='fin')
    me2 = next((x for x in (mine2.get('data') or []) if x['applyId'] == apply_id), None)
    ok('① 申请人「我的申请」变为 APPROVED', me2 is not None and me2['auditStatus'] == 'APPROVED', str(me2)[:120])

    # ② W1 门户配置 PUT + publish → 匿名 config 立即变化（栏目 / Banner / 标题）
    cfg0 = admin.get('/trustspace/space/portal/1001')['data']
    pub0 = anon.get('/trustspace/portal/fin/config')['data']
    put_body = {k: cfg0.get(k) for k in ('portalTitle', 'logoOssId', 'themeColor', 'slogan', 'intro', 'columnsJson', 'recommendPartnerIds')}
    put_body['banners'] = [{'ossId': b.get('ossId'), 'title': b.get('title'), 'linkUrl': b.get('linkUrl')} for b in (cfg0.get('banners') or [])]
    orig = json.loads(json.dumps(put_body))
    try:
        cols = [c for c in json.loads(cfg0['columnsJson']) if c['code'] != 'demand']
        put_body['columnsJson'] = json.dumps(cols, ensure_ascii=False)
        put_body['portalTitle'] = cfg0['portalTitle'] + '·冒烟W2'
        put_body['banners'] = put_body['banners'][:1]
        r = admin.put('/trustspace/space/portal/1001', put_body)
        ok('② W1 PUT 门户配置', r.get('code') == 200, str(r)[:160])
        r = admin.put('/trustspace/space/portal/1001/publish')
        ok('② W1 publish', r.get('code') == 200, str(r)[:160])
        pub1 = anon.get('/trustspace/portal/fin/config')['data']
        ok('② 匿名 config 栏目少一项且无 demand', len(pub1['columns']) == len(pub0['columns']) - 1 and all(c['code'] != 'demand' for c in pub1['columns']), str([c['code'] for c in pub1['columns']]))
        ok('② 匿名 config 标题 / Banner 数随配置变化', pub1['portalTitle'].endswith('·冒烟W2') and len(pub1['banners']) == 1, f"{pub1['portalTitle']} banners={len(pub1['banners'])}")
        ok('② publishTime 更新', pub1.get('publishTime') and pub1['publishTime'] >= (pub0.get('publishTime') or ''), str(pub1.get('publishTime')))
    finally:
        r = admin.put('/trustspace/space/portal/1001', orig)
        ok('② 还原门户配置', r.get('code') == 200, str(r)[:160])
    pub2 = anon.get('/trustspace/portal/fin/config')['data']
    ok('② 还原后栏目 / 标题 / Banner 与初始一致', [c['code'] for c in pub2['columns']] == [c['code'] for c in pub0['columns']] and pub2['portalTitle'] == pub0['portalTitle'] and len(pub2['banners']) == len(pub0['banners']))

    # ③ W4 需求发布 → W1 上架审核通过 → 门户 demand 列表出现
    mgr = Client(a.base, a.redis_pwd)
    mgr.login('ts_manager1', 'admin123')
    dbody = {'demandName': '冒烟W2门户需求' + cc[-4:], 'proposerType': 'CUSTOMER', 'proposerName': '冒烟W2客户', 'industryCode': 'FIN',
             'demandType': 'PURCHASE', 'urgency': 'HIGH', 'expectedValue': 100000, 'budgetMin': 10000, 'budgetMax': 50000,
             'description': 'W2 跨包集成冒烟：发布到需求超市后应在门户需求大厅可见。', 'expectedDate': '2027-06-01',
             'tags': '冒烟,W2', 'contactName': '冒烟联系人', 'contactPhone': '13900000002', 'spaceId': 1001}
    r = mgr.post('/trustspace/demand/add', dbody)
    ok('③ W4 录入需求', r.get('code') == 200 and r.get('data'), str(r)[:200])
    new_did = r.get('data')
    CREATED['demand'].append(new_did)
    dem0 = anon.get('/trustspace/portal/fin/demand', pageSize=100)
    r = mgr.post('/trustspace/demand/publish', {'demandId': new_did, 'shelfDesc': '冒烟W2', 'validUntil': '2027-06-30'})
    ok('③ W4 发布到需求超市（AUDITING）', r.get('code') == 200 and r.get('data'), str(r)[:200])
    shelf_id = r.get('data')
    dem_mid = anon.get('/trustspace/portal/fin/demand', pageSize=100)
    ok('③ 审核中不出现在门户', all(x['demandId'] != new_did for x in dem_mid.get('rows') or []) and dem_mid['total'] == dem0['total'])
    r = admin.post('/trustspace/shelf/demand/approve', {'shelfId': shelf_id, 'remark': '冒烟W2 同意发布'})
    ok('③ W1 上架审核通过', r.get('code') == 200, str(r)[:200])
    dem1 = anon.get('/trustspace/portal/fin/demand', pageSize=100)
    hit = next((x for x in dem1.get('rows') or [] if x['demandId'] == new_did), None)
    ok('③ 门户需求大厅出现新需求且 total +1', hit is not None and dem1['total'] == dem0['total'] + 1, f"total {dem0['total']} → {dem1['total']}")
    dd3 = anon.get(f'/trustspace/portal/fin/demand/{new_did}')
    ok('③ 门户需求详情 200 且手机号脱敏', dd3.get('code') == 200 and dd3['data']['contactPhone'] == '139****0002', str(dd3)[:160])
    on_cnt = int(sql("select count(1) from ts_demand_shelf where space_id=1001 and shelf_status='ON'"))
    ok('③ 门户 demand total 与 ts_demand_shelf(ON) 对账', dem1['total'] == on_cnt, f"{dem1['total']} vs {on_cnt}")
    stats = anon.get('/trustspace/portal/fin/config')['data']['stats']
    ok('③ config.stats 需求数 / 伙伴数同步 +1', stats['demandCount'] == on_cnt and stats['partnerCount'] == mer1['total'], str(stats))

    print('== 10. R7：F-3 新闻中心 3 接口（匿名）+ F-15 发布需求登录态门禁')
    cols7 = [c['code'] for c in anon.get('/trustspace/portal/fin/config')['data']['columns']]
    ok('config 栏目含第 7 栏 news 且位于 merchant 之后 about 之前', 'news' in cols7 and cols7.index('merchant') < cols7.index('news') < cols7.index('about'), str(cols7))
    nl = anon.get('/trustspace/portal/fin/news', pageNum=1, pageSize=10)
    ok('匿名 /news 列表 200 且 ≥1（仅 PUBLISHED）', nl.get('code') == 200 and nl.get('total', 0) >= 1 and len(nl.get('rows') or []) >= 1, str(nl)[:200])
    ok('/news 列表不含正文 content、置顶优先', nl['rows'] and nl['rows'][0].get('content') is None and (nl['rows'][0].get('topFlag') == '1' or all(r.get('topFlag') != '1' for r in nl['rows'])), str(nl['rows'][0])[:200])
    ok('/news 列表 total 与 ts_space_news(PUBLISHED, FIN) 对账', nl['total'] == int(sql("select count(1) from ts_space_news where space_id=1001 and publish_status='PUBLISHED' and del_flag='0'")))
    kw = anon.get('/trustspace/portal/fin/news', keyword='不存在的关键词ZZZ')
    ok('/news keyword 无结果 total=0', kw.get('code') == 200 and kw.get('total') == 0)
    nt = anon.get('/trustspace/portal/fin/news/top', limit=3)
    ok('匿名 /news/top 200 且 ≤3', nt.get('code') == 200 and 1 <= len(nt.get('data') or []) <= 3, str(nt)[:200])
    nid = nl['rows'][0]['newsId']
    rc0 = int(sql(f"select read_count from ts_space_news where news_id={nid}"))
    nd = anon.get(f'/trustspace/portal/fin/news/{nid}')
    ok('匿名 /news/{id} 200 含正文', nd.get('code') == 200 and nd['data'].get('content') and nd['data'].get('title'), str(nd)[:200])
    rc1 = int(sql(f"select read_count from ts_space_news where news_id={nid}"))
    ok('新闻详情阅读量 +1', rc1 == rc0 + 1, f'{rc0} → {rc1}')
    sql(f"update ts_space_news set read_count={rc0} where news_id={nid}")
    ok('不存在 slug /xyz/news → 404', anon.get('/trustspace/portal/xyz/news').get('code') == 404)
    ok('停用空间 /chem/news/top → 404', anon.get('/trustspace/portal/chem/news/top').get('code') == 404)
    ok('不存在新闻 /news/1 → 非 200', anon.get('/trustspace/portal/fin/news/1').get('code') != 200)
    ok('匿名 POST /demand/publish → 401', anon.post('/trustspace/portal/fin/demand/publish', {'demandName': 'x'}).get('code') == 401)
    ok('匿名 GET /demand/mine → 401', anon.get('/trustspace/portal/fin/demand/mine').get('code') == 401)

    cleanup()
    ok('清理后门户 merchant / demand total 还原', anon.get('/trustspace/portal/fin/merchant', pageSize=100)['total'] == mer0['total'] and anon.get('/trustspace/portal/fin/demand', pageSize=100)['total'] == dem0['total'])

    print(f'\n== 结果：PASS={S.PASS} FAIL={S.FAIL}')
    sys.exit(1 if S.FAIL else 0)


if __name__ == '__main__':
    main()
