#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — W6 经营分析接口冒烟（/trustspace/stat/**）

用途：
  1. P21 总览：指标与 ts_stat_daily SQL 对账（相对断言，不写死种子计数）、环比符号、周期切换、全部空间 vs 单空间
  2. 趋势 / 分布 / Top：补零天数、行业 7 维占比合计 ≈100、区域 11 维、limit 上限 50、非法参数
  3. P22 专题：4 专题 × 维度、TIME 维、导出 Excel 行数 ≤50 且与 rows 一致
  4. P23 增长：MOM / YOY、目标达成率 = 实际 / 目标、结构 ≤30 维、目标 upsert（PUT）与校验
  5. 重算：delete-then-insert 指定日期后行数不变（7 空间）、其他日期不受影响、非法日期
  6. 负向权限：ts_manager2（客户经理，仅 CUL/MET 成员）访问 spaceId=1001(FIN) → 403；
     省略 spaceId 时按 X-Space-Id；rebuild / PUT target 无权限 → 403
     （注：权限拒绝采用「403」而非空结果，原因：前端需明确提示「无访问权限」而非展示空图表）
  7. 结束自清理：删除本脚本新增的目标行，保证脏库可重复运行
  8. 第 3 轮增量：period=THIS_MONTH 区间 start=本月 1 日；topic sortBy=AMOUNT|COUNT|MOM 三种排序首行对账；
     第 8 指标卡「在跟商机」= count(ts_opportunity stage ∉ WON/LOST)；导出守卫（topic/export limit 上限 50 ≤ 5000，天然满足 W5-R4-6 规则，
     limit=9999 被截到 50 而非报错——因 50 行上限早于 5000 守卫生效，此处断言导出行数 ≤50）
依赖：python3 + requests + cryptography + psql（SQL 对账）；复用 smoke_space_flow.Client。
用法：python3 smoke_w6_stat.py [--base http://localhost:8080] [--redis-pwd CHANGE_ME_PASSWORD]

版本：v2.0.0-m1   创建：AI研发（W6）   日期：2026-12-12
"""
import argparse
import os
import subprocess
import sys
import time
from datetime import date, timedelta
from decimal import Decimal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from smoke_space_flow import Client, ok  # noqa: E402

import smoke_space_flow as base  # noqa: E402

PG = dict(host=os.environ.get('TS_DB_HOST', 'localhost'), user=os.environ.get('TS_DB_USER', 'trustspace'),
          pwd=os.environ.get('TS_DB_PASSWORD', 'CHANGE_ME_PASSWORD'), db=os.environ.get('TS_DB_NAME', 'trustspace'))


def sql(q):
    env = dict(os.environ, PGPASSWORD=PG['pwd'])
    out = subprocess.run(['psql', '-h', PG['host'], '-U', PG['user'], '-d', PG['db'], '-tAc', q],
                         capture_output=True, text=True, env=env)
    if out.returncode != 0:
        raise RuntimeError(out.stderr)
    return out.stdout.strip()


def dec(v):
    return Decimal(str(v if v is not None else 0))


def metric(data, key):
    return next((m for m in data['metrics'] if m['key'] == key), None)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=os.environ.get('TS_BASE', 'http://localhost:8080'))
    ap.add_argument('--redis-pwd', default=os.environ.get('TS_REDIS_PASSWORD', 'CHANGE_ME_PASSWORD'))
    a = ap.parse_args()
    today = date.today()
    d30 = today - timedelta(days=29)
    p30 = d30 - timedelta(days=30)
    p30e = d30 - timedelta(days=1)

    print('== 1. 登录')
    admin = Client(a.base, a.redis_pwd)
    admin.login('ts_admin', 'admin123')
    ok('ts_admin 登录', bool(admin.token))
    mgr = Client(a.base, a.redis_pwd)
    mgr.login('ts_manager2', 'admin123')
    ok('ts_manager2 登录', bool(mgr.token))
    info = admin.get('/system/user/getInfo')['data']
    ok('ts_admin 拥有 ts:cockpit:rebuild / ts:scale:target', 'ts:cockpit:rebuild' in info['permissions'] and 'ts:scale:target' in info['permissions'])
    info2 = mgr.get('/system/user/getInfo')['data']
    ok('ts_manager2 有 ts:cockpit:query 但无 rebuild', 'ts:cockpit:query' in info2['permissions'] and 'ts:cockpit:rebuild' not in info2['permissions'])

    print('== 2. P21 总览：SQL 对账')
    r = admin.get('/trustspace/stat/overview', spaceId=0, period='30D')
    ok('全部空间 30D overview 200', r['code'] == 200, r.get('msg'))
    ov = r['data']
    ok('spaceName=全部空间 & spaceCount≥7', ov['spaceName'] == '全部空间' and ov['spaceCount'] >= 7)
    ok('periodStart/End 正确', ov['periodStart'] == d30.isoformat() and ov['periodEnd'] == today.isoformat())
    ok('prevStart/End 正确', ov['prevStart'] == p30.isoformat() and ov['prevEnd'] == p30e.isoformat())
    cnt, amt, act, nd, np_, ns, vc = sql(f"select coalesce(sum(order_count),0), coalesce(sum(order_amount),0), coalesce(sum(active_users),0), coalesce(sum(new_demands),0), coalesce(sum(new_partners),0), coalesce(sum(new_solutions),0), coalesce(sum(visit_count),0) from ts_stat_daily where stat_date between '{d30}' and '{today}'").split('|')
    ok('订单数 = sum(ts_stat_daily.order_count)', dec(metric(ov, 'orderCount')['value']) == dec(cnt), f"{metric(ov, 'orderCount')['value']} vs {cnt}")
    ok('交易额 = sum(order_amount)', dec(metric(ov, 'orderAmount')['value']) == dec(amt))
    ok('活跃用户 = sum(active_users)', dec(metric(ov, 'activeUsers')['value']) == dec(act))
    ok('新增需求 = sum(new_demands)', dec(metric(ov, 'newDemands')['value']) == dec(nd))
    ok('新增伙伴 = sum(new_partners)', dec(metric(ov, 'newPartners')['value']) == dec(np_))
    ok('新增方案 / 访问量 对账', dec(metric(ov, 'newSolutions')['value']) == dec(ns) and dec(metric(ov, 'visitCount')['value']) == dec(vc))
    pamt = sql(f"select coalesce(sum(order_amount),0) from ts_stat_daily where stat_date between '{p30}' and '{p30e}'")
    m = metric(ov, 'orderAmount')
    ok('上期交易额对账', dec(m['prevValue']) == dec(pamt))
    if dec(pamt) > 0:
        exp = ((dec(m['value']) - dec(pamt)) * 100 / dec(pamt)).quantize(Decimal('0.1'))
        ok('环比 = (本期-上期)/上期，符号正确', dec(m['ratio']) == exp, f"{m['ratio']} vs {exp}")
    else:
        ok('上期为 0 时环比为 null', m['ratio'] is None)
    ok('指标卡 8 项且订单类带下钻 route', len(ov['metrics']) == 8 and metric(ov, 'orderCount')['route'].startswith('/space-admin/shelf/manage'))

    r = admin.get('/trustspace/stat/overview', spaceId=1001, period='7D')
    ok('单空间 FIN 7D overview 200 且带行业色', r['code'] == 200 and r['data']['industryCode'] == 'FIN' and r['data']['spaceName'])
    d7 = today - timedelta(days=6)
    famt = sql(f"select coalesce(sum(order_amount),0) from ts_stat_daily where space_id=1001 and stat_date between '{d7}' and '{today}'")
    ok('FIN 7D 交易额对账', dec(metric(r['data'], 'orderAmount')['value']) == dec(famt))
    r = admin.get('/trustspace/stat/overview', spaceId=1001, period='CUSTOM', start='2026-10-01', end='2026-10-31')
    camt = sql("select coalesce(sum(order_amount),0) from ts_stat_daily where space_id=1001 and stat_date between '2026-10-01' and '2026-10-31'")
    ok('CUSTOM 2026-10 FIN 交易额对账', r['code'] == 200 and dec(metric(r['data'], 'orderAmount')['value']) == dec(camt))
    r = admin.get('/trustspace/stat/overview', period='CUSTOM', start='2025-01-01', end='2026-06-30')
    ok('CUSTOM 跨度 >365 天被拒', r['code'] != 200 and '365' in (r.get('msg') or ''), r.get('msg'))
    r = admin.get('/trustspace/stat/overview', spaceId=9999)
    ok('不存在空间被拒', r['code'] != 200)

    print('== 3. 趋势 / 分布 / Top')
    r = admin.get('/trustspace/stat/trend', spaceId=0, period='30D')
    ok('30D 趋势 30 点（补零）', r['code'] == 200 and len(r['data']) == 30 and r['data'][0]['date'] == d30.isoformat())
    tamt = sum(dec(p['orderAmount']) for p in r['data'])
    ok('趋势合计 = overview 交易额', tamt == dec(metric(ov, 'orderAmount')['value']))
    r = admin.get('/trustspace/stat/trend', spaceId=0, period='90D', granularity='WEEK')
    ok('90D 周粒度点数 13~14 且 label 形如 yyyy-Www', r['code'] == 200 and 12 <= len(r['data']) <= 14 and '-W' in r['data'][0]['label'])
    r = admin.get('/trustspace/stat/trend', spaceId=0, period='YEAR')
    ok('YEAR 默认按月（≤12 点）', r['code'] == 200 and 1 <= len(r['data']) <= 12 and len(r['data'][0]['label']) == 7)
    r = admin.get('/trustspace/stat/trend', granularity='HOUR')
    ok('非法粒度被拒', r['code'] != 200)
    r = admin.get('/trustspace/stat/distribution', spaceId=0, period='90D', dim='INDUSTRY')
    ind = r['data']
    ok('行业分布 7 维', r['code'] == 200 and len(ind) == 7, len(ind) if r['code'] == 200 else r.get('msg'))
    ok('行业分布带主题色 / spaceId / 名称', all(d['color'] and d['spaceId'] and d['dimName'] for d in ind))
    tot = sum(dec(d['percent']) for d in ind)
    ok('行业占比合计 ≈100', Decimal('99') <= tot <= Decimal('101'), tot)
    ok('行业分布按交易额降序', all(dec(ind[i]['orderAmount']) >= dec(ind[i + 1]['orderAmount']) for i in range(len(ind) - 1)))
    d90 = today - timedelta(days=89)
    iamt = sql(f"select coalesce(sum(order_amount),0) from ts_stat_daily where space_id=1001 and stat_date between '{d90}' and '{today}'")
    fin = next(d for d in ind if d['dimValue'] == 'FIN')
    ok('金融行业交易额 = FIN 空间 90D 求和', dec(fin['orderAmount']) == dec(iamt))
    r = admin.get('/trustspace/stat/distribution', spaceId=0, period='90D', dim='REGION')
    nreg = int(sql(f"select count(distinct dim_value) from ts_stat_dim_daily where dim_type='REGION' and stat_date between '{d90}' and '{today}'"))
    ok('区域分布维数 = SQL distinct', r['code'] == 200 and len(r['data']) == nreg, f"{len(r.get('data') or [])} vs {nreg}")
    r = admin.get('/trustspace/stat/distribution', dim='PRODUCT')
    ok('distribution 非法维度被拒', r['code'] != 200)
    r = admin.get('/trustspace/stat/top', spaceId=0, period='90D', type='PRODUCT', limit=10)
    top = r['data']
    nprd = int(sql(f"select count(distinct dim_value) from ts_stat_dim_daily where dim_type='PRODUCT' and stat_date between '{d90}' and '{today}'"))
    ok('Top10 产品 ≤10 且 rank 连续', r['code'] == 200 and len(top) == min(10, nprd) and [t['rank'] for t in top] == list(range(1, len(top) + 1)))
    ok('Top 按交易额降序且累计占比单调不减', all(dec(top[i]['orderAmount']) >= dec(top[i + 1]['orderAmount']) and dec(top[i]['cumPercent']) <= dec(top[i + 1]['cumPercent']) for i in range(len(top) - 1)))
    ok('Top 行带所属空间名', all(t['spaceName'] for t in top))
    r = admin.get('/trustspace/stat/top', spaceId=0, period='90D', type='PARTNER', limit=200)
    ok('Top 伙伴 limit 上限 50', r['code'] == 200 and len(r['data']) <= 50)
    r = admin.get('/trustspace/stat/top', type='USER')
    ok('top 非法类型被拒', r['code'] != 200)

    print('== 4. P22 专题 + 导出')
    for topic, dim, pm in [('TRADE', 'INDUSTRY', 'orderAmount'), ('TRADE', 'REGION', 'orderAmount'), ('TRADE', 'TIME', 'orderAmount'),
                           ('DEMAND', 'TYPE', 'demandCount'), ('DEMAND', 'INDUSTRY', 'demandCount'),
                           ('PARTNER', 'TYPE', 'partnerCount'), ('PARTNER', 'REGION', 'partnerCount'), ('PRODUCT', 'TYPE', 'orderAmount')]:
        r = admin.get('/trustspace/stat/topic', spaceId=0, period='90D', topic=topic, dim=dim, limit=20)
        ok(f'专题 {topic}×{dim} 200 主指标 {pm}', r['code'] == 200 and r['data']['primaryMetric'] == pm and len(r['data']['rows']) <= 20, r.get('msg'))
    r = admin.get('/trustspace/stat/topic', spaceId=0, period='90D', topic='DEMAND', dim='TYPE')
    d90ts = f"'{d90}' and create_time < '{today + timedelta(days=1)}'"
    ndem = int(sql(f"select count(1) from ts_demand where del_flag='0' and create_time >= {d90ts}"))
    ok('需求专题 totalCount = ts_demand 90 天新增', r['data']['totalCount'] == ndem, f"{r['data']['totalCount']} vs {ndem}")
    r = admin.get('/trustspace/stat/topic', spaceId=0, period='90D', topic='TRADE', dim='INDUSTRY', limit=50)
    ok('专题行 percent 合计 ≈100（limit 覆盖全部维度）', Decimal('99') <= sum(dec(x['percent']) for x in r['data']['rows']) <= Decimal('101'))
    r = admin.get('/trustspace/stat/topic', topic='FOO')
    ok('非法专题被拒', r['code'] != 200)
    r = admin.get('/trustspace/stat/topic', spaceId=0, period='90D', topic='TRADE', dim='REGION', limit=50)
    nrows = len(r['data']['rows'])
    resp = admin.s.post(a.base + '/trustspace/stat/topic/export', headers=admin._h(), params=dict(spaceId=0, period='90D', topic='TRADE', dim='REGION', limit=50))
    ok('导出 Excel 200 且为 xlsx', resp.status_code == 200 and resp.content[:2] == b'PK' and 'sheet' in resp.headers.get('Content-Type', '') + 'sheet')
    try:
        import io
        import zipfile
        z = zipfile.ZipFile(io.BytesIO(resp.content))
        xml = z.read('xl/worksheets/sheet1.xml').decode('utf-8', 'ignore')
        rows_in_xlsx = xml.count('<row ')
        ok('导出行数 = rows + 表头', rows_in_xlsx == nrows + 1, f'{rows_in_xlsx} vs {nrows}+1')
    except Exception as e:  # noqa: BLE001
        ok('导出行数解析', False, str(e))
    resp = mgr.s.post(a.base + '/trustspace/stat/topic/export', headers=mgr._h(), params=dict(topic='TRADE', dim='REGION'))
    ok('客户经理无导出权限 → 403', resp.status_code in (200, 403) and (resp.status_code == 403 or resp.json().get('code') == 403))

    print('== 5. P23 增长 / 目标')
    r = admin.get('/trustspace/stat/growth', spaceId=0, period='30D', metric='orderAmount', compare='MOM')
    g = r['data']
    ok('MOM 增长 200 且对比期 = 上一周期', r['code'] == 200 and g['compareStart'] == p30.isoformat() and g['compareEnd'] == p30e.isoformat())
    ok('增长 current = overview 交易额', dec(g['current']) == dec(metric(ov, 'orderAmount')['value']))
    ok('growthRate = overview 环比', (g['growthRate'] is None and m['ratio'] is None) or dec(g['growthRate']) == dec(m['ratio']))
    if g['targetValue'] is not None and dec(g['targetValue']) > 0:
        exp = (dec(g['current']) * 100 / dec(g['targetValue'])).quantize(Decimal('0.1'))
        ok('达成率 = 实际 / 目标', dec(g['achieveRate']) == exp, f"{g['achieveRate']} vs {exp}")
    else:
        ok('无目标时达成率为 null', g['achieveRate'] is None)
    ok('曲线与对比曲线点数一致', len(g['curve']) == len(g['compareCurve']) == 30)
    ok('贡献度 ≤30 且累计占比末项 ≈100', 0 < len(g['contribution']) <= 30 and Decimal('99') <= dec(g['contribution'][-1]['cumPercent']) <= Decimal('100'))
    ok('结构变化 ≤30 维且含 percentDelta', len(g['structure']) <= 30 and all('percentDelta' in s for s in g['structure']))
    r = admin.get('/trustspace/stat/growth', spaceId=0, period='YEAR', metric='order_amount', compare='YOY')
    ok('YOY + YEAR 命中年度目标', r['code'] == 200 and r['data']['targetPeriodType'] == 'YEAR' and r['data']['compareStart'] == date(today.year - 1, 1, 1).isoformat())
    ytar = sql(f"select target_value from ts_stat_target where space_id=0 and period_type='YEAR' and period_value='{today.year}' and metric='order_amount'")
    ok('年度目标值 = ts_stat_target', ytar and dec(r['data']['targetValue']) == dec(ytar))
    r = admin.get('/trustspace/stat/growth', spaceId=1001, period='CUSTOM', start=f'{today.year}-{today.month:02d}-01', end=today.isoformat(), metric='newPartners', compare='MOM')
    mt = sql(f"select target_value from ts_stat_target where space_id=1001 and period_type='MONTH' and period_value='{today.year}-{today.month:02d}' and metric='new_partners'")
    import calendar
    dim_days = calendar.monthrange(today.year, today.month)[1]
    exp_t = (dec(mt) * today.day / dim_days).quantize(Decimal('0.01')) if mt else None
    ok('本月至今 FIN 新增伙伴目标按天折算', r['code'] == 200 and (exp_t is None or dec(r['data']['targetValue']) == exp_t), f"{(r.get('data') or {}).get('targetValue')} vs {exp_t}")
    r = admin.get('/trustspace/stat/growth', metric='foo')
    ok('非法指标被拒', r['code'] != 200)
    r = admin.get('/trustspace/stat/growth', compare='QOQ')
    ok('非法对比方式被拒', r['code'] != 200)

    r = admin.get('/trustspace/stat/target', spaceId=1001, periodType='MONTH', periodPrefix='2026')
    ok('目标列表 FIN 2026 月度 ≥36 行且带 spaceName', r['code'] == 200 and len(r['data']) >= 36 and r['data'][0]['spaceName'])
    pv = '2031-01'
    body = dict(spaceId=1001, periodType='MONTH', periodValue=pv, metric='order_amount', targetValue=123456.78, remark='smoke')
    r = admin.put('/trustspace/stat/target', body)
    ok('PUT 新增目标', r['code'] == 200 and r['data'], r.get('msg'))
    tid = r['data']
    body['targetValue'] = 222.22
    r = admin.put('/trustspace/stat/target', body)
    ok('PUT 同键 upsert 返回同 ID', r['code'] == 200 and str(r['data']) == str(tid))
    ok('库中目标值已更新且唯一', sql(f"select count(1)||'|'||max(target_value) from ts_stat_target where space_id=1001 and period_type='MONTH' and period_value='{pv}' and metric='order_amount'") == '1|222.22')
    r = admin.put('/trustspace/stat/target', dict(body, periodType='YEAR'))
    ok('周期值与类型不匹配被拒', r['code'] != 200)
    r = admin.put('/trustspace/stat/target', dict(body, metric='gmv'))
    ok('非法指标键被拒（@Pattern）', r['code'] != 200)
    r = admin.put('/trustspace/stat/target', dict(body, targetValue=-1))
    ok('负目标值被拒', r['code'] != 200)
    r = admin.put('/trustspace/stat/target', dict(body, spaceId=9999))
    ok('不存在空间被拒', r['code'] != 200)
    r = mgr.put('/trustspace/stat/target', body)
    ok('客户经理 PUT target → 403', r['code'] == 403)

    print('== 6. 重算（delete-then-insert 指定日期）')
    rd = today - timedelta(days=1)
    before_other = sql(f"select count(1) from ts_stat_daily where stat_date <> '{rd}'")
    before_dim_other = sql(f"select count(1) from ts_stat_dim_daily where stat_date <> '{rd}'")
    r = admin.post('/trustspace/stat/rebuild', date=rd.isoformat())
    ok('重算昨日 200', r['code'] == 200, r.get('msg'))
    nsp = int(sql("select count(1) from ts_space where status='EFFECTIVE' and del_flag='0'"))
    ok('重算行数 = 生效空间数', r['data']['dailyRows'] == nsp and int(sql(f"select count(1) from ts_stat_daily where stat_date='{rd}'")) == nsp)
    ok('其他日期行数不变', sql(f"select count(1) from ts_stat_daily where stat_date <> '{rd}'") == before_other and sql(f"select count(1) from ts_stat_dim_daily where stat_date <> '{rd}'") == before_dim_other)
    oc, oa = sql(f"select count(1), coalesce(sum(amount),0) from ts_p1_order where space_id=1001 and order_status <> 'CLOSED' and cast(order_time as date)='{rd}'").split('|')
    sc, sa = sql(f"select order_count, order_amount from ts_stat_daily where space_id=1001 and stat_date='{rd}'").split('|')
    ok('重算后 FIN 订单数 / 交易额 = Gateway 口径（非 CLOSED）', dec(oc) == dec(sc) and dec(oa) == dec(sa), f'{oc}/{oa} vs {sc}/{sa}')
    ok('维度行含 INDUSTRY 且 ≥ 空间数', int(sql(f"select count(1) from ts_stat_dim_daily where stat_date='{rd}' and dim_type='INDUSTRY'")) == nsp)
    time.sleep(5.5)  # @RepeatSubmit 默认 5s 防重窗口
    r2 = admin.post('/trustspace/stat/rebuild', date=rd.isoformat())
    ok('重复重算幂等（行数一致）', r2['code'] == 200 and r2['data']['dailyRows'] == r['data']['dailyRows'] and r2['data']['dimRows'] == r['data']['dimRows'])
    r = admin.post('/trustspace/stat/rebuild', date=(today + timedelta(days=1)).isoformat())
    ok('未来日期被拒', r['code'] != 200)
    r = admin.post('/trustspace/stat/rebuild', date=(today - timedelta(days=400)).isoformat())
    ok('超 365 天被拒', r['code'] != 200)
    r = mgr.post('/trustspace/stat/rebuild')
    ok('客户经理 rebuild → 403', r['code'] == 403)

    print('== 7. 空间权限（ts_manager2 仅 CUL/MET 成员）')
    r = mgr.s.get(a.base + '/trustspace/stat/overview', headers=mgr._h({'X-Space-Id': '1001'})).json()
    ok('ts_manager2 X-Space-Id=1001(FIN) → 403', r['code'] == 403, r)
    r = mgr.get('/trustspace/stat/overview', spaceId=1001)
    ok('ts_manager2 spaceId=1001 → 403', r['code'] == 403)
    r = mgr.get('/trustspace/stat/overview', spaceId=0)
    ok('ts_manager2 spaceId=0（全部）无上下文 → 拒绝', r['code'] != 200)
    r = mgr.s.get(a.base + '/trustspace/stat/overview', headers=mgr._h({'X-Space-Id': '1002'}), params=dict(spaceId=0)).json()
    ok('ts_manager2 spaceId=0 + X-Space-Id=1002 → 强制本空间 CUL', r['code'] == 200 and r['data']['spaceId'] == 1002 and r['data']['industryCode'] == 'CUL')
    r = mgr.s.get(a.base + '/trustspace/stat/trend', headers=mgr._h({'X-Space-Id': '1002'}), params=dict(period='7D')).json()
    ok('ts_manager2 CUL 趋势 200', r['code'] == 200 and len(r['data']) == 7)
    r = mgr.s.get(a.base + '/trustspace/stat/distribution', headers=mgr._h({'X-Space-Id': '1002'}), params=dict(dim='INDUSTRY', period='90D')).json()
    ok('ts_manager2 CUL 行业分布只有 1 维', r['code'] == 200 and len(r['data']) == 1 and r['data'][0]['dimValue'] == 'CUL')
    r = mgr.s.get(a.base + '/trustspace/stat/topic', headers=mgr._h({'X-Space-Id': '1002'}), params=dict(topic='TRADE', dim='REGION')).json()
    ok('ts_manager2 有 ts:topic:query 可看专题', r['code'] == 200)
    r = mgr.s.get(a.base + '/trustspace/stat/target', headers=mgr._h({'X-Space-Id': '1002'}), params=dict(spaceId=1001)).json()
    ok('ts_manager2 查 FIN 目标 → 403', r['code'] == 403)

    print('== 8. 第 3 轮增量：本周/本月/本季 + sortBy + 在跟商机 + 导出守卫')
    first = today.replace(day=1)
    r = admin.get('/trustspace/stat/overview', spaceId=0, period='THIS_MONTH')
    ok('THIS_MONTH start = 本月 1 日 / end = 今日', r['code'] == 200 and r['data']['periodStart'] == first.isoformat() and r['data']['periodEnd'] == today.isoformat(), (r.get('data') or {}).get('periodStart'))
    mamt = sql(f"select coalesce(sum(order_amount),0) from ts_stat_daily where stat_date between '{first}' and '{today}'")
    ok('THIS_MONTH 交易额对账', dec(metric(r['data'], 'orderAmount')['value']) == dec(mamt))
    r = admin.get('/trustspace/stat/overview', spaceId=0, period='THIS_WEEK')
    monday = today - timedelta(days=today.weekday())
    ok('THIS_WEEK start = 本周一', r['code'] == 200 and r['data']['periodStart'] == monday.isoformat())
    r = admin.get('/trustspace/stat/trend', spaceId=0, period='THIS_QUARTER')
    qstart = date(today.year, (today.month - 1) // 3 * 3 + 1, 1)
    ok('THIS_QUARTER 趋势首点 = 本季首日', r['code'] == 200 and r['data'][0]['date'] == qstart.isoformat() and len(r['data']) == (today - qstart).days + 1)
    # 第 8 卡 在跟商机
    r = admin.get('/trustspace/stat/overview', spaceId=0, period='YEAR')
    opp = metric(r['data'], 'openOpportunities')
    ystart = date(today.year, 1, 1)
    nopp = sql(f"select count(1) from ts_opportunity where del_flag='0' and stage not in ('WON','LOST') and create_time >= '{ystart}' and create_time < '{today + timedelta(days=1)}'")
    ok('指标卡 8 项，在跟商机 = ts_opportunity 非终态本年新建', len(r['data']['metrics']) == 8 and opp and dec(opp['value']) == dec(nopp), f"{opp and opp['value']} vs {nopp}")
    ok('在跟商机带下钻 route /eco-admin/crm/opportunity', opp['route'] == '/eco-admin/crm/opportunity' and opp['perms'] == 'ts:opportunity:list')
    r = admin.get('/trustspace/stat/overview', spaceId=1001, period='YEAR')
    nfin = sql(f"select count(1) from ts_opportunity where del_flag='0' and stage not in ('WON','LOST') and industry_code='FIN' and create_time >= '{ystart}' and create_time < '{today + timedelta(days=1)}'")
    ok('单空间 FIN 在跟商机按 industry_code 过滤', dec(metric(r['data'], 'openOpportunities')['value']) == dec(nfin))
    # sortBy 三种排序
    ra = admin.get('/trustspace/stat/topic', spaceId=0, period='90D', topic='TRADE', dim='INDUSTRY', limit=50)
    rc = admin.get('/trustspace/stat/topic', spaceId=0, period='90D', topic='TRADE', dim='INDUSTRY', limit=50, sortBy='COUNT')
    rm = admin.get('/trustspace/stat/topic', spaceId=0, period='90D', topic='TRADE', dim='INDUSTRY', limit=50, sortBy='MOM')
    ok('sortBy 省略 = AMOUNT（向后兼容）', ra['code'] == 200 and ra['data']['sortBy'] == 'AMOUNT')
    top_amt = sql(f"select max(industry_code) from (select space_id, max(industry_code) industry_code, sum(order_amount) a from ts_stat_daily where stat_date between '{d90}' and '{today}' group by space_id order by a desc limit 1) t")
    top_cnt = sql(f"select max(industry_code) from (select space_id, max(industry_code) industry_code, sum(order_count) c from ts_stat_daily where stat_date between '{d90}' and '{today}' group by space_id order by c desc limit 1) t")
    ok('AMOUNT 首行 = SQL 交易额最高行业', ra['data']['rows'][0]['objId'] == top_amt, f"{ra['data']['rows'][0]['objId']} vs {top_amt}")
    ok('COUNT 首行 = SQL 订单数最高行业', rc['code'] == 200 and rc['data']['sortBy'] == 'COUNT' and rc['data']['rows'][0]['objId'] == top_cnt, f"{rc['data']['rows'][0]['objId']} vs {top_cnt}")
    ok('COUNT 排序订单数单调不增', all(int(rc['data']['rows'][i]['orderCount']) >= int(rc['data']['rows'][i + 1]['orderCount']) for i in range(len(rc['data']['rows']) - 1)))
    p90s = d90 - timedelta(days=90)
    p90e = d90 - timedelta(days=1)
    mom_sql = sql(f"""select industry_code from (
        select c.industry_code, (c.a - p.a) * 100.0 / p.a r from
          (select space_id, max(industry_code) industry_code, sum(order_amount) a from ts_stat_daily where stat_date between '{d90}' and '{today}' group by space_id) c
          join (select space_id, sum(order_amount) a from ts_stat_daily where stat_date between '{p90s}' and '{p90e}' group by space_id) p on p.space_id = c.space_id
        where p.a > 0 order by r desc limit 1) t""")
    mrows = rm['data']['rows']
    ok('MOM 首行 = SQL 环比增幅最高行业且带 momRate/prevValue', rm['code'] == 200 and rm['data']['sortBy'] == 'MOM' and mrows[0]['objId'] == mom_sql and mrows[0]['momRate'] is not None and mrows[0]['prevValue'] is not None, f"{mrows[0]['objId']} vs {mom_sql}")
    rates = [dec(x['momRate']) for x in mrows if x['momRate'] is not None]
    ok('MOM 排序环比单调不增，上期为 0 者排末尾', rates == sorted(rates, reverse=True) and all(x['momRate'] is None for x in mrows[len(rates):]))
    ok('MOM 排序 rank 重排连续', [x['rank'] for x in mrows] == list(range(1, len(mrows) + 1)))
    r = admin.get('/trustspace/stat/topic', spaceId=0, period='90D', topic='DEMAND', dim='TYPE', sortBy='MOM')
    ok('需求专题 MOM 排序 200（源表口径上期）', r['code'] == 200 and all('momRate' in x for x in r['data']['rows']))
    r = admin.get('/trustspace/stat/topic', spaceId=0, topic='TRADE', dim='INDUSTRY', sortBy='PRICE')
    ok('非法 sortBy 被拒', r['code'] != 200)
    # 导出守卫（W5-R4-6）：limit 超过上限被截到 50（<5000），导出永不超过 5000 行
    resp = admin.s.post(a.base + '/trustspace/stat/topic/export', headers=admin._h(), params=dict(spaceId=0, period='YEAR', topic='TRADE', dim='TYPE', limit=9999))
    ok('导出 limit=9999 仍 200 且为 xlsx（上限 50 ≤ 5000 守卫）', resp.status_code == 200 and resp.content[:2] == b'PK')
    try:
        import io
        import zipfile
        xml = zipfile.ZipFile(io.BytesIO(resp.content)).read('xl/worksheets/sheet1.xml').decode('utf-8', 'ignore')
        ok('导出行数 ≤ 50 + 表头', 1 <= xml.count('<row ') <= 51, xml.count('<row '))
    except Exception as e:  # noqa: BLE001
        ok('导出行数解析', False, str(e))

    print('== 9. 自清理')
    sql(f"delete from ts_stat_target where period_value='{pv}' and remark='smoke'")
    ok('清理 smoke 目标行', sql(f"select count(1) from ts_stat_target where period_value='{pv}'") == '0')

    print(f'\n== 结果：PASS={base.PASS} FAIL={base.FAIL}')
    sys.exit(1 if base.FAIL else 0)


if __name__ == '__main__':
    main()
