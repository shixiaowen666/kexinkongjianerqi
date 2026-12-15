#!/usr/bin/env python3
"""
标题：      mock_portal.py
功能：      本地假后端（8080），实现子空间门户 /trustspace/portal/{slug}/** 与公开知识接口，
            让本地部署的前端跑出完整数据（原沙箱站点本身就无后端，所有 /trustspace 请求返回 SPA 首页）。
说明：      RuoYi 响应约定 {code,msg,data}；列表 {code,msg,rows,total}。
            纯标准库，无需装依赖：python3 mock_portal.py
"""
import json
import random
import re
from datetime import datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

random.seed(20261213)

# ---------------------------------------------------------------- 空间配置
SPACES = {
    'fin': dict(name='金融可信数据空间', title='金融可信数据空间', industry='FIN', color='#7225a6',
                slogan='面向金融、保险、征信领域提供可信数据流通服务',
                tags='金融,征信,保险,风控', logo='/mock/logo-fin.png'),
    'cul': dict(name='文旅可信数据空间', title='文旅可信数据空间', industry='TOUR', color='#2f6fdb',
                slogan='面向文旅、景区、文博场景提供可信数据流通服务',
                tags='文旅,景区,文博', logo='/mock/logo-tour.png'),
    'med': dict(name='医疗健康可信数据空间', title='医疗健康可信数据空间', industry='MED', color='#16a085',
                slogan='面向医疗、医药、健康服务提供可信数据流通服务',
                tags='医疗,医药,健康', logo='/mock/logo-med.png'),
    'ind': dict(name='工业能源可信数据空间', title='工业能源可信数据空间', industry='IND', color='#d9731a',
                slogan='面向工业、能源领域提供可信数据流通服务',
                tags='工业,能源,制造', logo='/mock/logo-ind.png'),
    'geo': dict(name='地理时空可信数据空间', title='地理时空可信数据空间', industry='GEO', color='#2f6fdb',
                slogan='面向地理时空领域提供可信数据流通服务',
                tags='地理,时空,测绘', logo='/mock/logo-geo.png'),
    'wx':  dict(name='气象可信数据空间', title='气象可信数据空间', industry='WX', color='#16a085',
                slogan='面向气象领域提供可信数据流通服务',
                tags='气象,农业,保险', logo='/mock/logo-wx.png'),
}

COLUMNS = [
    {'code': 'home', 'name': '首页', 'sort': 1, 'enabled': True},
    {'code': 'trade', 'name': '交易大厅', 'sort': 2, 'enabled': True},
    {'code': 'demand', 'name': '需求大厅', 'sort': 3, 'enabled': True},
    {'code': 'merchant', 'name': '数商大厅', 'sort': 4, 'enabled': True},
    {'code': 'about', 'name': '空间介绍', 'sort': 5, 'enabled': True},
    {'code': 'join', 'name': '入驻申请', 'sort': 6, 'enabled': True},
]

INDUSTRIES = ['金融', '征信', '保险', '风控', '支付', '监管科技']
SOURCES = ['山西金信数字科技有限公司', '太原市金融办', '山西省征信中心', '晋商银行',
           '山西证券', '太行保险', '山西省小微信贷服务中心', '并州普惠金融服务有限公司']
CITIES = ['太原', '大同', '运城', '长治', '临汾', '晋中']

PRODUCT_NAMES = [
    '企业信用评分API', '中小微企业信贷风控画像', '保险精算气象数据包', '反欺诈黑名单核验',
    '供应链票据验真服务', '个体工商户经营画像', '不动产抵押物估值数据', '企业关联图谱查询',
    '涉农信贷授信模型', '贷后风险预警订阅', '区域产业景气指数', '票据承兑信用评级'
]
RESOURCE_NAMES = [
    '企业工商注册信息', '社保参保缴纳数据', '纳税信用等级数据', '司法涉诉信息',
    '不动产登记信息', '水电气缴费数据', '海关进出口数据', '医保结算数据',
    '车辆登记信息', '知识产权登记数据'
]
DEMAND_NAMES = [
    '需要中小微企业批量授信风控数据', '寻求保险精算用气象历史数据', '采购企业供应链上下游图谱',
    '需要不动产估值参考数据', '征集反欺诈实时核验接口', '采购区域产业景气指标'
]
PARTNER_NAMES = [
    '山西金信数字科技有限公司', '并州普惠金融服务有限公司', '太行数据科技有限公司',
    '晋商数据服务有限公司', '云中征信服务有限公司', '汾河数据科技有限公司'
]
SOLUTION_NAMES = [
    ('中小微信贷全流程风控方案', '从贷前准入到贷后预警的闭环数据解决方案'),
    ('保险精准定价数据方案', '按险种匹配气象、医疗、车辆多源数据'),
    ('反欺诈实时核验方案', '毫秒级黑名单与关联图谱核验'),
    ('供应链金融数据增信方案', '用交易与票据数据提升中小供应商授信'),
]
ADVANTAGES = [
    {'icon': 'Lock', 'title': '合规脱敏', 'desc': '全链路数据脱敏与授权留痕，满足金融监管要求'},
    {'icon': 'Connection', 'title': '多方互联', 'desc': '打通政务、金融、产业三方数据通道'},
    {'icon': 'Medal', 'title': '质量认证', 'desc': '数据质量分级与来源认证，可信可追溯'},
    {'icon': 'Service', 'title': '专属服务', 'desc': '专属客户经理与7×12小时技术支持'},
]


def product(i, tag='PRODUCT'):
    name = PRODUCT_NAMES[i % len(PRODUCT_NAMES)]
    price = random.choice([0, 980, 1980, 3800, 6800, 12800, 25800])
    return {
        'productId': 1000 + i, 'id': 1000 + i,
        'productName': name, 'name': name, 'title': name,
        'productCode': f'CP2026{i + 1:05d}',
        'productType': random.choice(['API', '数据集', '文件', '模型']),
        'industryCode': random.choice(['FIN', 'CUL', 'MED', 'IND', 'GEO', 'WX']),
        'industryName': random.choice(INDUSTRIES),
        'supplierName': random.choice(SOURCES), 'merchantName': random.choice(SOURCES),
        'price': price, 'priceUnit': '元/年' if price else '免费',
        'tradeMode': random.choice(['订阅', '按次', '一次性']),
        'soldCount': random.randint(0, 260),
        'viewCount': random.randint(50, 3000),
        'score': round(random.uniform(4.2, 5.0), 1),
        'summary': f'{name}，覆盖{CITIES[i % len(CITIES)]}地区主体，支持在线申请与合规交付。',
        'description': f'{name}依托山西省公共数据授权运营体系汇聚多源数据，经脱敏与质量分级后对外提供。',
        'tags': random.sample(['高频使用', '官方认证', '实时更新', '可试用'], 2),
        'updateTime': (datetime(2026, 11, 1) + timedelta(days=i * 3)).strftime('%Y-%m-%d'),
        'publishTime': (datetime(2026, 10, 1) + timedelta(days=i * 2)).strftime('%Y-%m-%d'),
        'status': 'ON_SALE',
    }


def resource(i):
    name = RESOURCE_NAMES[i % len(RESOURCE_NAMES)]
    return {
        'resourceId': 2000 + i, 'id': 2000 + i,
        'resourceName': name, 'name': name, 'title': name,
        'resourceCode': f'S150101202600{i + 1:02d}',
        'resourceType': random.choice(['数据集', 'API', '文件']),
        'industryCode': random.choice(['FIN', 'CUL', 'MED', 'IND', 'GEO']),
        'industryName': random.choice(INDUSTRIES),
        'sourceDept': random.choice(['市行政审批局', '市金融办', '市工信局', '市卫健委', '市税务局']),
        'updateFreq': random.choice(['实时', '日', '周', '月', '季度']),
        'dataVolume': random.choice(['3800万条', '2.4亿条', '6600万条', '12TB', '9000万条/日']),
        'securityLevel': random.choice(['公开', '内部', '敏感']),
        'qualityScore': random.choice(['优秀', '良好', '待优化']),
        'heat': random.choice(['高频使用', '近期活跃']),
        'summary': f'{name}，来源于{random.choice(SOURCES)}，已通过质量分级。',
        'updateTime': (datetime(2026, 11, 1) + timedelta(days=i * 2)).strftime('%Y-%m-%d'),
        'status': 'ON_SHELF',
    }


def demand(i):
    name = DEMAND_NAMES[i % len(DEMAND_NAMES)]
    return {
        'demandId': 3000 + i, 'id': 3000 + i,
        'demandName': name, 'name': name, 'title': name,
        'demandCode': f'XQ2026{i + 1:05d}',
        'demandType': random.choice(['数据采购', '联合建模', '场景共建']),
        'industryCode': random.choice(['FIN', 'MED', 'IND', 'CUL']),
        'industryName': random.choice(INDUSTRIES),
        'publisherName': random.choice(SOURCES),
        'budget': random.choice(['10-30万', '30-50万', '50-100万', '面议']),
        'deadline': (datetime(2026, 12, 20) + timedelta(days=i * 5)).strftime('%Y-%m-%d'),
        'status': random.choice(['OPEN', 'MATCHING', 'CLOSED']),
        'statusName': random.choice(['征集中', '匹配中', '已关闭']),
        'summary': f'{name}。需求方为{random.choice(CITIES)}地区机构，期望本月内完成对接。',
        'publishTime': (datetime(2026, 11, 5) + timedelta(days=i * 2)).strftime('%Y-%m-%d'),
    }


def partner(i):
    name = PARTNER_NAMES[i % len(PARTNER_NAMES)]
    return {
        'partnerId': 4000 + i, 'id': 4000 + i,
        'partnerName': name, 'name': name, 'companyName': name,
        'partnerCode': f'SJ2026{i + 1:05d}',
        'partnerType': random.choice(['数据提供方', '数据需求方', '服务商']),
        'industryName': random.choice(INDUSTRIES),
        'creditLevel': random.choice(['A', 'A+', 'AA', 'AAA']),
        'productCount': random.randint(3, 28),
        'dealCount': random.randint(1, 60),
        'score': round(random.uniform(4.3, 5.0), 1),
        'summary': f'{name}，深耕{random.choice(CITIES)}地区数据要素市场，已入驻平台。',
        'joinTime': (datetime(2026, 6, 1) + timedelta(days=i * 9)).strftime('%Y-%m-%d'),
    }



def trade_item(i):
    """交易大厅卡片：字段对齐 TradeCard.vue"""
    names = PRODUCT_NAMES[i % len(PRODUCT_NAMES)]
    price = [0, 980, 1980, 3800, 6800, 12800, 25800][i % 7]
    return {
        'objId': 1000 + i, 'objName': names, 'objType': 'PRODUCT',
        'objSubType': ['API', 'DATASET', 'FILE', 'MODEL'][i % 4],
        'subjectName': SOURCES[i % len(SOURCES)],
        'summary': f'{names}，覆盖{CITIES[i % len(CITIES)]}地区主体，支持在线申请与合规交付。',
        'shelfDesc': f'已服务 {random.randint(3, 40)} 家金融机构',
        'dataScale': ['3800万条', '2.4亿条', '6600万条', '9000万条/日'][i % 4],
        'deliveryMode': ['API 对接', '数据集下载', '文件交付'][i % 3],
        'updateFreq': ['实时', '日', '周', '月'][i % 4],
        'heatTag': ['高频使用', '近期活跃', '新上架'][i % 3],
        'price': price, 'priceType': 'ANNUAL' if price else 'FREE', 'priceUnit': '元/年',
        'reviewScore': round(4.2 + (i % 7) * 0.1, 1),
        'tradeCount': random.randint(0, 260), 'visitCount': random.randint(50, 3000),
        'industryCode': ['FIN', 'CUL', 'MED', 'IND', 'GEO'][i % 5],
        'publishTime': (datetime(2026, 10, 1) + timedelta(days=i * 3)).strftime('%Y-%m-%d'),
        'resourceId': 2000 + i, 'productId': 1000 + i,
    }


def demand_item(i):
    """需求大厅卡片：字段对齐 DemandCard.vue"""
    name = DEMAND_NAMES[i % len(DEMAND_NAMES)]
    lo, hi = [(10, 30), (30, 50), (50, 100), (5, 20)][i % 4]
    return {
        'demandId': 3000 + i, 'shelfId': 3000 + i, 'demandNo': f'XQ2026{i + 1:05d}',
        'demandName': name, 'demandType': ['数据采购', '联合建模', '场景共建'][i % 3],
        'demandStatus': ['OPEN', 'MATCHING', 'CLOSED'][i % 3],
        'proposerName': SOURCES[i % len(SOURCES)],
        'industryCode': ['FIN', 'MED', 'IND', 'CUL'][i % 4],
        'budgetMin': lo * 10000, 'budgetMax': hi * 10000,
        'expectedDate': (datetime(2026, 12, 20) + timedelta(days=i * 5)).strftime('%Y-%m-%d'),
        'urgency': ['紧急', '正常'][i % 2],
        'description': f'{name}。需求方为{CITIES[i % len(CITIES)]}地区机构，期望本月内完成对接。',
        'shelfDesc': f'已有 {random.randint(1, 8)} 家数商响应',
        'consultCount': random.randint(0, 30), 'visitCount': random.randint(20, 900),
        'publishTime': (datetime(2026, 11, 5) + timedelta(days=i * 2)).strftime('%Y-%m-%d'),
    }


def partner_item(i):
    """数商大厅卡片：字段对齐 PartnerCard.vue"""
    name = PARTNER_NAMES[i % len(PARTNER_NAMES)]
    return {
        'partnerId': 4000 + i, 'partnerName': name, 'displayName': name,
        'logoUrl': '', 'subjectType': ['企业', '事业单位'][i % 2],
        'roles': ['数据提供方', '服务商'][: (i % 2) + 1],
        'partnerLevel': ['A', 'AA', 'AAA'][i % 3],
        'ratingScore': round(4.3 + (i % 7) * 0.1, 1),
        'productCount': random.randint(3, 28), 'visitCount': random.randint(100, 5000),
        'regionCity': CITIES[i % len(CITIES)],
        'capabilityTags': random.sample(['风控建模', '数据治理', '隐私计算', '征信服务'], 2),
        'capabilityDesc': f'深耕{random.choice(CITIES)}地区数据要素市场，具备完整的数据加工与交付能力。',
        'intro': f'{name}，平台认证数商，累计交付多个行业数据解决方案。',
        'coopStartDate': (datetime(2026, 6, 1) + timedelta(days=i * 9)).strftime('%Y-%m-%d'),
        'recommended': i < 4,
    }


def now_str():
    return datetime(2026, 12, 13, 21, 50).strftime('%Y-%m-%d %H:%M:%S')


def home_payload(slug):
    sp = SPACES.get(slug, SPACES['fin'])
    products = [trade_item(i) for i in range(6)]
    return {
        'config': config_payload(slug),
        'stats': {
            'productCount': 82, 'resourceCount': 122, 'partnerCount': 46,
            'demandCount': 37, 'orderCount': 1286, 'tradeAmount': 32860000,
        },
        'hotProducts': [trade_item(i) for i in range(4)],
        'latestProducts': products,
        'latestDemands': [demand_item(i) for i in range(4)],
        'recommendPartners': [partner_item(i) for i in range(4)],
        'latestResources': [trade_item(i + 6) for i in range(4)],
        'solutions': [{'solutionId': 5000 + i, 'solutionName': n, 'sceneSummary': d,
                       'industryName': random.choice(INDUSTRIES)} for i, (n, d) in enumerate(SOLUTION_NAMES)],
        'advantages': ADVANTAGES,
        'banners': [{'url': '/src/assets/images/home-banner.png', 'title': sp['title'],
                     'linkUrl': f'/space/{slug}/trade'}],
        'notices': [
            {'id': 1, 'title': '关于山西数据交易中心金融可信数据空间上线试运行的公告',
             'publishTime': '2026-12-01', 'category': 'POLICY'},
            {'id': 2, 'title': '数据要素流通合规指引（试行）',
             'publishTime': '2026-11-18', 'category': 'POLICY'},
            {'id': 3, 'title': '2026 年第三批数据产品挂牌公示',
             'publishTime': '2026-11-06', 'category': 'NOTICE'},
        ],
        'queryTime': now_str(),
    }


def config_payload(slug):
    sp = SPACES.get(slug, SPACES['fin'])
    return {
        'spaceId': 100 + list(SPACES).index(slug) if slug in SPACES else 101,
        'spaceName': sp['name'], 'spaceCode': slug.upper(), 'slug': slug,
        'portalTitle': sp['title'], 'title': sp['title'],
        'slogan': sp['slogan'], 'intro': sp['slogan'],
        'industryCode': sp['industry'], 'themeColor': sp['color'],
        'logoUrl': '/src/assets/images/portal-center-logo.svg',
        'industryTags': sp['tags'],
        'columns': COLUMNS,
        'banners': [{'url': '/src/assets/images/home-banner.png', 'title': sp['title'],
                     'linkUrl': f'/space/{slug}/trade'}],
        'stats': {'productCount': 82, 'resourceCount': 122, 'partnerCount': 46,
                  'demandCount': 37, 'orderCount': 1286, 'tradeAmount': 32860000},
        'status': 'PUBLISHED',
        'contactPhone': '0351-8687094',
        'contactEmail': 'service@sxdataex.com',
        'address': '山西省太原市杏花岭区三桥街道山西国际贸易中心B座26层',
    }


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def _send(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json;charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def ok(self, data=None, rows=None, total=None):
        if rows is not None:
            self._send({'code': 200, 'msg': '查询成功', 'rows': rows, 'total': total if total is not None else len(rows)})
        else:
            self._send({'code': 200, 'msg': '操作成功', 'data': data})

    def log_message(self, fmt, *args):
        print(f'[{datetime.now():%H:%M:%S}] {self.address_string()} {fmt % args}')

    def do_OPTIONS(self):
        self._send({'code': 200})

    def do_GET(self):
        u = urlparse(self.path)
        p, q = u.path, parse_qs(u.query)

        m = re.match(r'^/trustspace/portal/([a-zA-Z0-9_-]+)/(\w+)(?:/([\w-]+))?$', p)
        if m:
            slug, action, sub = m.group(1).lower(), m.group(2), m.group(3)
            if slug not in SPACES:
                return self._send({'code': 404, 'msg': '该空间不存在或已停用', 'data': None})
            if action == 'config':
                return self.ok(config_payload(slug))
            if action == 'home':
                return self.ok(home_payload(slug))
            if action == 'about':
                return self.ok({'spaceName': SPACES[slug]['name'], 'intro': SPACES[slug]['slogan'],
                                'content': '<p>本空间由山西数据交易中心运营，聚焦金融数据要素合规流通。</p>',
                                'contactPhone': '0351-8687094', 'address': '山西省太原市杏花岭区三桥街道山西国际贸易中心B座26层'})
            if action == 'trade':
                n = int(q.get('pageSize', [12])[0])
                rows = [trade_item(i) for i in range(min(n, 18))]
                return self.ok(rows=rows, total=82)
            if action == 'demand':
                return self.ok(rows=[demand_item(i) for i in range(12)], total=37)
            if action == 'merchant':
                return self.ok(rows=[partner_item(i) for i in range(12)], total=46)
            if action == 'product' and sub:
                return self.ok(trade_item(int(sub) % 12))
            if action == 'resource' and sub:
                return self.ok(resource(int(sub) % 10))
            if action == 'demand' and sub:
                return self.ok(demand_item(int(sub) % 6))
            if action == 'merchant' and sub:
                return self.ok(partner_item(int(sub) % 6))
            return self.ok({})

        if p.startswith('/trustspace/knowledge/public/list'):
            rows = [
                {'id': 1, 'title': '关于山西数据交易中心金融可信数据空间上线试运行的公告',
                 'category': 'POLICY', 'publishTime': '2026-12-01', 'viewCount': 328},
                {'id': 2, 'title': '数据要素流通合规指引（试行）', 'category': 'POLICY',
                 'publishTime': '2026-11-18', 'viewCount': 216},
                {'id': 3, 'title': '2026 年第三批数据产品挂牌公示', 'category': 'NOTICE',
                 'publishTime': '2026-11-06', 'viewCount': 154},
            ]
            return self.ok(rows=rows, total=len(rows))

        m = re.match(r'^/trustspace/knowledge/public/(\d+)$', p)
        if m:
            return self.ok({'id': int(m.group(1)), 'title': '数据要素流通合规指引（试行）',
                            'category': 'POLICY', 'publishTime': '2026-11-18',
                            'content': '<p>为规范数据要素流通秩序，制定本指引。</p>', 'viewCount': 217})

        if p in ('/actuator/health', '/health'):
            return self.ok({'status': 'UP'})
        return self._send({'code': 404, 'msg': f'接口不存在: {p}', 'data': None})

    def do_POST(self):
        u = urlparse(self.path)
        n = int(self.headers.get('Content-Length') or 0)
        try:
            body = json.loads(self.rfile.read(n) or b'{}')
        except Exception:
            body = {}
        p = u.path
        if p.endswith('/consult'):
            return self.ok({'consultId': random.randint(9000, 9999), 'msg': '已提交，客户经理将尽快联系'})
        if p.endswith('/visit'):
            return self.ok(None)
        if '/auth/login' in p or p.endswith('/login'):
            return self.ok({'token': 'mock-token-local', 'access_token': 'mock-token-local',
                            'expiresIn': 7200, 'user': {'userId': 1, 'userName': 'admin', 'nickName': '管理员'}})
        return self.ok({'echo': body})


if __name__ == '__main__':
    port = 8080
    print(f'Mock 后端已启动： http://127.0.0.1:{port}')
    print(f'  示例： /trustspace/portal/fin/config , /trustspace/portal/fin/home')
    ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
