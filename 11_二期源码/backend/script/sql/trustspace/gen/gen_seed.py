#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — 全量测试数据生成器（确定性）

用途：
  为全部 64 张 ts_ 表 + 测试账号/部门/OSS 生成覆盖「每个页面列表、详情、各状态分支、统计图表」的假数据，
  支撑三端全流程测试验证。输出 06_seed.sql（PostgreSQL / KingbaseES 兼容，可重复执行：先 delete 再 insert）。

设计原则：
  * 固定随机种子 20261211，每次生成结果一致，便于联调与回归。
  * ID 按表分段（见 IDS），全部为 int8；业务编号与 BizNoService 规则一致，并回填 ts_seq 防止重号。
  * 时间以「今天」为基准回推（近 120 天），保证趋势 / 环比 / 到期 / 逾期等页面有数据。
  * 7 个子空间（FIN/CUL/MED/IND/GEO/MET/LOG）全部已生效 + 1 个已停用 + 申请单各状态齐全。
  * 测试账号密码统一 admin123（与 RuoYi admin 相同 bcrypt 哈希）。

测试账号矩阵（密码 admin123）：
  admin        超级管理员（RuoYi 内置）
  ts_admin     管理员 李明         ts_operator 操作员 王芳
  ts_manager1  客户经理 赵强       ts_manager2 客户经理 孙丽
  ts_leader    部门负责人 周伟     ts_seller   卖方（山西金信征信）
  ts_provider  服务商（晋云数据）  ts_portal   用户端 门户访客

版本：v2.0.0-m0   创建：AI研发   日期：2026-12-11
"""
import json
import os
import random
from datetime import date, datetime, timedelta

OUT = os.path.join(os.path.dirname(__file__), '..', '06_seed.sql')
R = random.Random(20261211)
TODAY = date.today()
NOW = datetime.now().replace(microsecond=0)
PWD = '$2a$10$7JB720yubVSZvUI0rEqK/.VqGOZTH.ulu33dHOiBE8ByOhJIrdAu2'  # admin123

LINES = []
COUNTS = {}


# ----------------------------------------------------------------------------- helpers
def q(v):
    if v is None:
        return 'null'
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, datetime):
        return "'" + v.strftime('%Y-%m-%d %H:%M:%S') + "'"
    if isinstance(v, date):
        return "'" + v.strftime('%Y-%m-%d') + "'"
    if isinstance(v, (dict, list)):
        v = json.dumps(v, ensure_ascii=False)
    return "'" + str(v).replace("'", "''") + "'"


def ins(table, **cols):
    LINES.append(f"insert into {table} ({', '.join(cols)}) values ({', '.join(q(v) for v in cols.values())});")
    COUNTS[table] = COUNTS.get(table, 0) + 1


def section(title):
    LINES.append('')
    LINES.append(f'-- ===================== {title} =====================')


def days_ago(n, h=None, m=None):
    d = NOW - timedelta(days=n)
    return d.replace(hour=h if h is not None else R.randint(8, 18), minute=m if m is not None else R.randint(0, 59), second=R.randint(0, 59))


def dago(n):
    return TODAY - timedelta(days=n)


def pick(lst):
    return R.choice(lst)


def money(lo, hi, step=100):
    return R.randrange(lo, hi, step)


def phone():
    return '13' + str(R.randint(100000000, 999999999))


def credit_code():
    chars = '0123456789ABCDEFGHJKLMNPQRTUWXY'
    return '91' + str(R.randint(1400, 1499)) + ''.join(R.choice(chars) for _ in range(12))


def daily_no(prefix, d, n):
    return f"{prefix}{d.strftime('%Y%m%d')}{n:06d}"


class Ids:
    """按表分段的 ID 分配器"""

    def __init__(self):
        self.c = {}

    def next(self, key, base):
        self.c[key] = self.c.get(key, base) + 1
        return self.c[key]


IDS = Ids()
SEQ = {}  # (key, date) -> count，用于回填 ts_seq


def biz_no(prefix, d):
    k = (prefix, d.strftime('%Y%m%d'))
    SEQ[k] = SEQ.get(k, 0) + 1
    return daily_no(prefix, d, SEQ[k])


# 审计列
def audit(uid=1, dept=103, t=None):
    t = t or days_ago(R.randint(1, 90))
    return dict(create_dept=dept, create_by=uid, create_time=t, update_by=uid, update_time=t)


# ----------------------------------------------------------------------------- 基础字典数据
INDUSTRIES = [
    # code, name, color, short, slogan, sources
    ('FIN', '金融', '#2F54EB', '金融', '数据要素赋能金融风控与普惠信贷', '金融机构、征信机构、地方金融组织'),
    ('CUL', '文旅', '#13C2C2', '文旅', '以文塑旅、以旅彰文，激活文旅数据价值', '景区、文博单位、OTA平台、文旅集团'),
    ('MED', '医疗健康', '#52C41A', '医疗', '可信流通的健康医疗数据协同网络', '医疗机构、医保、药企、健康服务商'),
    ('IND', '工业能源', '#FA8C16', '工业', '工业数据驱动智能制造与能源转型', '能源集团、装备制造、工业园区'),
    ('GEO', '地理时空', '#722ED1', '地理', '时空信息可信共享服务数字孪生', '测绘院、遥感中心、自然资源部门'),
    ('MET', '气象', '#1890FF', '气象', '气象数据服务农业保险与双碳经济', '气象局、保险公司、新能源企业'),
    ('LOG', '物流运输', '#EB2F96', '物流', '可信物流数据贯通供应链上下游', '物流企业、口岸、商贸流通企业'),
]
IND_CODES = [i[0] for i in INDUSTRIES]
IND_NAME = {i[0]: i[1] for i in INDUSTRIES}
IND_COLOR = {i[0]: i[2] for i in INDUSTRIES}
CITIES = ['太原市', '大同市', '阳泉市', '长治市', '晋城市', '朔州市', '晋中市', '运城市', '忻州市', '临汾市', '吕梁市']
DEFAULT_COLUMNS = [{'code': 'home', 'name': '首页', 'sort': 1}, {'code': 'trade', 'name': '交易大厅', 'sort': 2},
                   {'code': 'demand', 'name': '需求大厅', 'sort': 3}, {'code': 'merchant', 'name': '数商大厅', 'sort': 4},
                   {'code': 'news', 'name': '新闻中心', 'sort': 5},
                   {'code': 'about', 'name': '空间介绍', 'sort': 6}, {'code': 'join', 'name': '入驻申请', 'sort': 7}]

# 用户（user_id, user_name, nick, role_id, dept_id, phone）
USERS = [
    (1001, 'ts_admin', '李明', 11, 200, '13801001001'),
    (1002, 'ts_operator', '王芳', 12, 200, '13801001002'),
    (1003, 'ts_manager1', '赵强', 13, 201, '13801001003'),
    (1004, 'ts_manager2', '孙丽', 13, 201, '13801001004'),
    (1005, 'ts_leader', '周伟', 14, 201, '13801001005'),
    (1006, 'ts_seller', '金信-张涛', 15, 204, '13801001006'),
    (1007, 'ts_provider', '晋云-刘洋', 16, 204, '13801001007'),
    (1008, 'ts_portal', '门户访客', 17, 204, '13801001008'),
    (1009, 'ts_manager3', '陈晨', 13, 202, '13801001009'),
    (1010, 'ts_manager4', '吴刚', 13, 202, '13801001010'),
    (1011, 'ts_leader2', '郑敏', 14, 202, '13801001011'),
    (1012, 'ts_operator2', '冯婷', 12, 203, '13801001012'),
]
UID = {u[1]: u[0] for u in USERS}
UNAME = {u[0]: u[2] for u in USERS}
UNAME[1] = '超级管理员'
STAFF = [1001, 1002, 1003, 1004, 1005, 1009, 1010, 1011, 1012]
MANAGERS = [1003, 1004, 1009, 1010]
ADMINS = [1001, 1002]
DEPT_NAME = {200: '生态运营部', 201: '客户经理一部', 202: '客户经理二部', 203: '数据运营部', 204: '生态伙伴'}
UDEPT = {u[0]: u[4] for u in USERS}
UDEPT[1] = 103


def gen_base():
    section('0. 部门 / 用户 / 角色')
    for did, pid, name, order in [(200, 100, '生态运营部', 10), (201, 100, '客户经理一部', 11), (202, 100, '客户经理二部', 12),
                                  (203, 100, '数据运营部', 13), (204, 100, '生态伙伴', 14)]:
        LINES.append(f"delete from sys_dept where dept_id = {did};")
        ins('sys_dept', dept_id=did, tenant_id='000000', parent_id=pid, ancestors=f'0,{pid}', dept_name=name, dept_category=None,
            order_num=order, leader=None, phone=None, email=None, status='0', del_flag='0', **audit(1, 103, days_ago(120)))
    # RuoYi 自带演示账号 test / test1 停用，避免出现在选人下拉（admin 保留）
    LINES.append("update sys_user set status = '1', remark = '演示账号已停用（二期）' where user_id in (3, 4);")
    LINES.append("delete from sys_user_role where user_id between 1001 and 1099;")
    LINES.append("delete from sys_user where user_id between 1001 and 1099;")
    for uid, uname, nick, role, dept, ph in USERS:
        ins('sys_user', user_id=uid, tenant_id='000000', dept_id=dept, user_name=uname, nick_name=nick, user_type='sys_user',
            email=f'{uname}@trustspace.cn', phonenumber=ph, sex='0', avatar=None, password=PWD, status='0', del_flag='0',
            login_ip='127.0.0.1', login_date=days_ago(1), remark='二期测试账号 密码 admin123', **audit(1, 103, days_ago(120)))
        ins('sys_user_role', user_id=uid, role_id=role)

    section('0.1 OSS 占位文件')
    LINES.append("delete from sys_oss where oss_id between 5001 and 5099;")
    files = [('logo', 'png'), ('banner', 'jpg'), ('license', 'pdf'), ('cert', 'pdf'), ('plan', 'docx'), ('arch', 'png'),
             ('report', 'pdf'), ('deliverable', 'zip'), ('policy', 'pdf'), ('sample', 'xlsx')]
    for i in range(1, 60):
        kind, suf = files[(i - 1) % len(files)]
        if suf in ('png', 'jpg'):
            url = f'https://placehold.co/{"200x200" if kind == "logo" else "1920x480"}/{IND_COLOR[IND_CODES[i % 7]].lstrip("#")}/FFFFFF?text={kind}-{i}'
        else:
            url = f'https://example.com/trustspace/mock/{kind}-{i}.{suf}'
        ins('sys_oss', oss_id=5000 + i, tenant_id='000000', file_name=f'2026/12/{kind}-{i}.{suf}', original_name=f'{kind}-{i}.{suf}',
            file_suffix='.' + suf, url=url, ext1='', service='mock', **audit(1, 103, days_ago(100)))


def oss(kind):
    """按类型取占位 oss_id"""
    kinds = ['logo', 'banner', 'license', 'cert', 'plan', 'arch', 'report', 'deliverable', 'policy', 'sample']
    base = kinds.index(kind)
    return 5001 + base + 10 * R.randint(0, 5)


# ----------------------------------------------------------------------------- 1. 模板 / 空间 / 申请 / 门户
SPACES = {}  # code -> space_id


def gen_space():
    section('1. 行业模板')
    LINES.append("delete from ts_space_template;")
    for i, (code, name, color, short, slogan, src) in enumerate(INDUSTRIES, 1):
        ins('ts_space_template', template_id=100 + i, template_code=code, industry_code=code, industry_name=name, theme_color=color,
            default_title=f'{name}可信数据空间', default_columns=json.dumps(DEFAULT_COLUMNS, ensure_ascii=False),
            industry_tags=dict(FIN='金融,风控,征信', CUL='文旅,客流,票务', MED='医疗,健康,科研', IND='工业,能源,双碳',
                               GEO='地理,测绘,遥感', MET='气象,预报,灾害', LOG='物流,运输,仓储')[code],
            preview_url=f'/space/{code.lower()}/home?preview=1', sort_no=i, status='0', **audit(1, 103, days_ago(110)))

    section('1.1 子空间 + 创建申请 + 流转日志 + 门户配置 + 成员')
    for t in ['ts_space_portal_recommend', 'ts_space_portal_banner', 'ts_space_portal_config', 'ts_space_member',
              'ts_approve_log', 'ts_attachment', 'ts_todo', 'ts_space_apply', 'ts_space']:
        LINES.append(f"delete from {t};")
    owners = [1003, 1004, 1009, 1010, 1003, 1004, 1009]
    for i, (code, name, color, short, slogan, src) in enumerate(INDUSTRIES):
        sid = 1001 + i
        SPACES[code] = sid
        created = days_ago(100 - i * 6, 10, 0)
        owner = owners[i]
        space_name = f'{name}可信数据空间'
        # 申请单（已通过）
        aid = 2001 + i
        apply_no = biz_no('KJ', created.date())
        ins('ts_space_apply', apply_id=aid, apply_no=apply_no, space_id=sid, space_name=space_name, space_code=code, industry_code=code,
            template_code=code, operator_subject=f'山西{short}数据运营有限公司', owner_user_id=owner, owner_name=UNAME[owner],
            owner_phone='1380100' + str(owner)[-4:], planned_open_date=(created + timedelta(days=15)).date(),
            positioning=f'聚焦{name}行业数据要素流通，服务{src}。', intro=slogan, portal_title=space_name, theme_color=color,
            apply_status='APPROVED', current_step=4, audit_user_id=1001, audit_user_name='李明', audit_time=created + timedelta(days=2),
            audit_remark='符合建设条件，同意开通。', submit_time=created, del_flag='0', **audit(owner, UDEPT[owner], created))
        ins('ts_attachment', attachment_id=IDS.next('att', 30000), biz_type='SPACE_APPLY', biz_id=aid, biz_field='plan', oss_id=oss('plan'),
            file_name=f'{name}空间运营方案.docx', file_size=R.randint(200000, 2000000), file_suffix='.docx', sort_no=0, **audit(owner, UDEPT[owner], created))
        for node, act, fs, ts, op, oid, dt in [('提交申请', 'SUBMIT', 'DRAFT', 'PENDING', None, owner, created),
                                               ('平台审核', 'APPROVE', 'PENDING', 'APPROVED', '符合建设条件，同意开通。', 1001, created + timedelta(days=2)),
                                               ('开通门户', 'OPEN_PORTAL', None, None, f'门户地址：/space/{code.lower()}/home', 1001, created + timedelta(days=2, minutes=1)),
                                               ('开通运营中心', 'OPEN_CENTER', None, None, f'空间管理员：{UNAME[owner]}', 1001, created + timedelta(days=2, minutes=2))]:
            ins('ts_approve_log', log_id=IDS.next('alog', 40000), biz_type='SPACE_APPLY', biz_id=aid, node_name=node, action=act,
                from_status=fs, to_status=ts, opinion=op, operator_id=oid, operator_name=UNAME[oid], operate_time=dt)
        # 空间
        ins('ts_space', space_id=sid, space_name=space_name, space_code=code, industry_code=code, template_code=code,
            portal_url=f'/space/{code.lower()}/home', owner_user_id=owner, owner_name=UNAME[owner], owner_phone='1380100' + str(owner)[-4:],
            operator_subject=f'山西{short}数据运营有限公司', intro=slogan, positioning=f'聚焦{name}行业数据要素流通，服务{src}。',
            main_sources=src, theme_color=color, status='EFFECTIVE', approve_status='APPROVED', approve_remark=None,
            progress_portal='1', progress_center='1', progress_shelf='1', effective_time=created + timedelta(days=2), disable_time=None,
            sort_no=i + 1, del_flag='0', remark=None, **audit(owner, UDEPT[owner], created))
        # 门户配置
        ins('ts_space_portal_config', config_id=3001 + i, space_id=sid, portal_title=space_name, logo_oss_id=oss('logo'), theme_color=color,
            slogan=slogan, intro=f'{space_name}是太原可信数据空间面向{name}行业的子空间，主要数据来源：{src}。',
            columns_json=json.dumps(DEFAULT_COLUMNS, ensure_ascii=False), publish_time=created + timedelta(days=3), **audit(owner, UDEPT[owner], created))
        for b in range(3):
            ins('ts_space_portal_banner', banner_id=IDS.next('banner', 3100), space_id=sid, oss_id=oss('banner'),
                title=[slogan, f'{name}数据产品专区上新', '生态伙伴招募中'][b], link_url=['/space/%s/home', '/space/%s/trade', '/space/%s/join'][b] % code.lower(),
                sort_no=b, create_by=owner, create_time=created + timedelta(days=3))
        # 成员：负责人（管理员）+ 操作员 + 只读
        for uid, role in [(owner, 'SPACE_ADMIN'), (1002, 'OPERATOR'), (1012, 'OPERATOR'), (1005 if i % 2 == 0 else 1011, 'VIEWER')]:
            ins('ts_space_member', member_id=IDS.next('member', 3200), space_id=sid, user_id=uid, user_name=UNAME[uid],
                phone='1380100' + str(uid)[-4:], dept_id=UDEPT[uid], member_role=role, status='0', join_time=created + timedelta(days=2),
                remark=None, **audit(1001, 200, created + timedelta(days=2)))

    # 已停用空间
    sid = 1008
    created = days_ago(60, 9, 30)
    ins('ts_space', space_id=sid, space_name='能源化工可信数据空间', space_code='CHEM', industry_code='IND', template_code='IND',
        portal_url='/space/chem/home', owner_user_id=1010, owner_name='吴刚', owner_phone='13801001010', operator_subject='潞安化工集团',
        intro='化工装置数据资产化试点', positioning='面向能源化工装置运行数据的资产化试点空间。', main_sources='潞安化工、天脊集团',
        theme_color='#FA541C', status='DISABLED', approve_status='APPROVED', approve_remark=None, progress_portal='1', progress_center='1',
        progress_shelf='0', effective_time=created + timedelta(days=2), disable_time=days_ago(10), sort_no=8, del_flag='0',
        remark='试点结束，并入工业能源空间', **audit(1010, 202, created))
    ins('ts_space_portal_config', config_id=3008, space_id=sid, portal_title='能源化工可信数据空间', logo_oss_id=oss('logo'), theme_color='#FA541C',
        slogan='化工装置数据资产化试点', intro='试点空间', columns_json=json.dumps(DEFAULT_COLUMNS, ensure_ascii=False),
        publish_time=created + timedelta(days=3), **audit(1010, 202, created))

    # 其他状态申请单：2 待审批、1 草稿、1 驳回、1 撤回
    others = [
        ('PENDING', '晋商供应链金融数据空间', 'SCF', 'FIN', 1003, days_ago(2, 14, 20)),
        ('PENDING', '黄河文旅数字空间', 'YRCUL', 'CUL', 1009, days_ago(1, 9, 5)),
        ('DRAFT', '煤炭产业链数据空间', 'COAL', 'IND', 1004, days_ago(3, 16, 0)),
        ('REJECTED', '智慧农业气象数据空间', 'AGRMET', 'MET', 1010, days_ago(12, 10, 0)),
        ('WITHDRAWN', '太原城市时空大数据空间', 'TYGEO', 'GEO', 1003, days_ago(20, 11, 0)),
    ]
    for j, (st, name, code, ind, owner, created) in enumerate(others):
        aid = 2101 + j
        apply_no = biz_no('KJ', created.date())
        step = {'PENDING': 2, 'DRAFT': 1, 'REJECTED': 1, 'WITHDRAWN': 1}[st]
        ins('ts_space_apply', apply_id=aid, apply_no=apply_no, space_id=None, space_name=name, space_code=code, industry_code=ind,
            template_code=ind, operator_subject=f'山西{IND_NAME[ind]}产业发展集团', owner_user_id=owner, owner_name=UNAME[owner],
            owner_phone='1380100' + str(owner)[-4:], planned_open_date=(created + timedelta(days=30)).date(),
            positioning=f'{name}定位于{IND_NAME[ind]}细分领域的数据流通与服务。', intro=f'{name}简介', portal_title=name, theme_color=IND_COLOR[ind],
            apply_status=st, current_step=step,
            audit_user_id=1001 if st == 'REJECTED' else None, audit_user_name='李明' if st == 'REJECTED' else None,
            audit_time=created + timedelta(days=1) if st == 'REJECTED' else None,
            audit_remark='运营方案缺少数据来源承诺函，请补充后重新提交。' if st == 'REJECTED' else None,
            submit_time=None if st == 'DRAFT' else created, del_flag='0', **audit(owner, UDEPT[owner], created))
        ins('ts_attachment', attachment_id=IDS.next('att', 30000), biz_type='SPACE_APPLY', biz_id=aid, biz_field='plan', oss_id=oss('plan'),
            file_name=f'{name}运营方案.pdf', file_size=R.randint(200000, 2000000), file_suffix='.pdf', sort_no=0, **audit(owner, UDEPT[owner], created))
        if st == 'DRAFT':
            ins('ts_approve_log', log_id=IDS.next('alog', 40000), biz_type='SPACE_APPLY', biz_id=aid, node_name='提交申请', action='SAVE_DRAFT',
                from_status=None, to_status='DRAFT', opinion=None, operator_id=owner, operator_name=UNAME[owner], operate_time=created)
        else:
            ins('ts_approve_log', log_id=IDS.next('alog', 40000), biz_type='SPACE_APPLY', biz_id=aid, node_name='提交申请', action='SUBMIT',
                from_status='DRAFT', to_status='PENDING', opinion=None, operator_id=owner, operator_name=UNAME[owner], operate_time=created)
        if st == 'REJECTED':
            ins('ts_approve_log', log_id=IDS.next('alog', 40000), biz_type='SPACE_APPLY', biz_id=aid, node_name='平台审核', action='REJECT',
                from_status='PENDING', to_status='REJECTED', opinion='运营方案缺少数据来源承诺函，请补充后重新提交。', operator_id=1001,
                operator_name='李明', operate_time=created + timedelta(days=1))
        if st == 'WITHDRAWN':
            ins('ts_approve_log', log_id=IDS.next('alog', 40000), biz_type='SPACE_APPLY', biz_id=aid, node_name='提交申请', action='WITHDRAW',
                from_status='PENDING', to_status='WITHDRAWN', opinion=None, operator_id=owner, operator_name=UNAME[owner], operate_time=created + timedelta(hours=5))
        if st == 'PENDING':
            ins('ts_todo', todo_id=IDS.next('todo', 50000), space_id=None, end_type='SPACE', todo_type='SPACE_APPLY',
                title=f'子空间「{name}」创建申请待审核', biz_type='SPACE_APPLY', biz_id=aid, biz_no=apply_no, route_path='/space-admin/space/apply',
                perms='ts:spaceApply:approve', assignee_type='ROLE', assignee_id='ts_admin', submitter_id=owner, priority='MEDIUM', status='PENDING',
                done_by=None, done_time=None, **audit(owner, UDEPT[owner], created))


# ----------------------------------------------------------------------------- 2. 一期镜像：主体 / 资源 / 产品 / 订单
SUBJECTS = {}   # code -> list of (subject_id, name, type)
RESOURCES = {}  # code -> list of (resource_id, name, subject_id, subject_name, security_level)
PRODUCTS = {}   # code -> list of (product_id, name, subject_id, subject_name, price, product_type)
ORDERS = []     # (order_id, order_no, space_code, product_id, product_name, buyer_subject, buyer_name, amount, status, order_time, city)

SUBJECT_NAMES = {
    'FIN': ['山西金信征信服务有限公司', '晋商银行股份有限公司', '山西省融资担保集团', '太原农村商业银行', '山西银联数据科技'],
    'CUL': ['山西文旅集团数字科技公司', '平遥古城景区管理公司', '云冈研究院数据中心', '山西博物院信息中心', '晋游网络科技有限公司'],
    'MED': ['山西省人民医院信息中心', '山西医科大学第一医院', '山西医保数据服务中心', '太原康宁健康科技', '晋药集团数字医药'],
    'IND': ['晋能控股装备制造集团', '太原重型机械集团', '山西焦煤数据科技公司', '潞安化工智能制造中心', '山西转型综改示范区工业云'],
    'GEO': ['山西省测绘地理信息院', '山西遥感应用中心', '太原市自然资源信息中心', '晋测时空数据公司', '山西北斗导航产业联盟'],
    'MET': ['山西省气象数据中心', '太原市气象局', '晋农保险科技有限公司', '华晋新能源气象服务公司', '山西农业大学气象研究所'],
    'LOG': ['山西快成物流科技', '太原武宿综合保税区口岸公司', '晋欧班列运营公司', '山西交通控股智慧物流', '美特好供应链数据公司'],
}
RES_TOPICS = {
    'FIN': ['企业信贷履约记录', '小微企业纳税评级', '个人多头借贷指数', '供应链核心企业应收账款', '地方金融机构不良资产', '商户收单流水画像'],
    'CUL': ['景区实时客流', '文博场馆预约数据', '旅游线路热度', 'OTA 酒店入住统计', '非遗项目数字档案', '文旅消费券核销'],
    'MED': ['区域电子病历摘要', '医保结算明细(脱敏)', '慢病随访数据集', '药品流通追溯', '体检指标统计', '医疗设备运行日志'],
    'IND': ['煤矿安全监测传感', '装备运行工况数据', '园区能耗监测', '碳排放核算台账', '设备预测性维护', '工业供应链交付数据'],
    'GEO': ['高分辨率正射影像', '三维实景模型', '地下管线普查', '土地利用变更', '北斗高精度定位网', '地质灾害隐患点'],
    'MET': ['逐小时气象要素', '农业气象灾害预警', '风光资源评估', '雷达回波产品', '历史气候统计', '空气质量联动'],
    'LOG': ['货运车辆轨迹', '仓储库存周转', '口岸通关时效', '中欧班列舱位', '冷链温控记录', '城市配送订单'],
}
PRODUCT_TYPES = ['API', 'DATASET', 'REPORT', 'MODEL']
UPDATE_FREQ = ['实时', '每日', '每周', '每月', '每季度']
SEC_LEVELS = ['PUBLIC', 'INTERNAL', 'SENSITIVE', 'CORE']
ORDER_STATUS = ['FINISHED', 'FINISHED', 'FINISHED', 'FINISHED', 'PAID', 'DELIVERING', 'CREATED', 'CLOSED']
FIELD_POOL = [('id', 'string', '0', '主键'), ('name', 'string', '0', '名称'), ('credit_code', 'string', '1', '统一社会信用代码'),
              ('phone', 'string', '1', '联系电话'), ('amount', 'decimal', '0', '金额'), ('occur_date', 'date', '0', '发生日期'),
              ('region_code', 'string', '0', '行政区划'), ('level', 'int', '0', '等级'), ('id_card', 'string', '1', '身份证号'),
              ('score', 'decimal', '0', '评分'), ('status', 'string', '0', '状态'), ('remark', 'string', '0', '备注')]


def gen_p1():
    section('2. 一期镜像：主体 / 资源 / 产品 / 订单')
    for t in ['ts_p1_order', 'ts_p1_product', 'ts_p1_resource_field', 'ts_p1_resource', 'ts_p1_subject']:
        LINES.append(f"delete from {t};")
    subj_types = ['DATA_TRADER', 'DATA_SERVICE', 'DATA_TRADER', 'THIRD_PARTY', 'DATA_SERVICE']
    for code in IND_CODES:
        SUBJECTS[code] = []
        for j, name in enumerate(SUBJECT_NAMES[code]):
            sid = IDS.next('subject', 60000)
            SUBJECTS[code].append((sid, name, subj_types[j]))
            ins('ts_p1_subject', subject_id=sid, subject_name=name, credit_code=credit_code(), subject_type=subj_types[j],
                industry_name=IND_NAME[code], region_province='山西省', region_city=pick(CITIES[:4]), legal_person=pick(['王建国', '李晓红', '张伟', '刘婷', '陈志强']),
                contact_name=pick(['张经理', '李主任', '王总监', '赵工']), contact_phone=phone(), register_date=dago(R.randint(400, 4000)),
                intro=f'{name}是{IND_NAME[code]}领域的数据供给与服务主体。', logo_oss_id=oss('logo'), create_time=days_ago(R.randint(100, 300)), update_time=days_ago(R.randint(1, 30)))
    # 买方主体（跨行业通用）
    SUBJECTS['BUYER'] = []
    for name in ['太原市城市大脑运营公司', '山西建投数字科技', '晋阳湖科技园发展公司', '山西大学数据科学研究院', '华远国际陆港集团',
                 '中国人保财险山西分公司', '太钢不锈钢数据中心', '山西证券股份有限公司', '太原轨道交通集团', '山西汾酒集团信息中心']:
        sid = IDS.next('subject', 60000)
        SUBJECTS['BUYER'].append((sid, name, 'DATA_TRADER'))
        ins('ts_p1_subject', subject_id=sid, subject_name=name, credit_code=credit_code(), subject_type='DATA_TRADER', industry_name='综合',
            region_province='山西省', region_city=pick(CITIES), legal_person=pick(['王建国', '李晓红', '张伟']), contact_name=pick(['张经理', '李主任']),
            contact_phone=phone(), register_date=dago(R.randint(400, 4000)), intro=f'{name}', logo_oss_id=oss('logo'),
            create_time=days_ago(R.randint(100, 300)), update_time=days_ago(R.randint(1, 30)))

    # 资源
    for code in IND_CODES:
        RESOURCES[code] = []
        for j, topic in enumerate(RES_TOPICS[code]):
            rid = IDS.next('resource', 61000)
            sid, sname, _ = SUBJECTS[code][j % 5]
            sec = SEC_LEVELS[j % 4]
            rtype = ['DATASET', 'API', 'DATASET', 'FILE', 'API', 'DATASET'][j]
            RESOURCES[code].append((rid, topic, sid, sname, sec))
            ins('ts_p1_resource', resource_id=rid, resource_code=f'RES-{code}-{j + 1:03d}', resource_name=topic, resource_type=rtype,
                category_l1=IND_NAME[code], category_l2=['基础数据', '业务数据', '统计数据', '监测数据'][j % 4], industry_code=code, source_dept=sname,
                subject_id=sid, subject_name=sname, business_desc=f'{topic}覆盖山西省11地市，经脱敏与质量校验后进入可信数据空间流通。',
                update_freq=UPDATE_FREQ[j % 5], data_scale=f'{R.randint(10, 900)}万条', data_scale_desc=f'近三年累计 {R.randint(10, 900)} 万条记录，每{UPDATE_FREQ[j % 5]}更新。',
                security_level=sec, provider_name=pick(['张经理', '李主任', '王总监']), provider_contact=phone(),
                sample_json=[{'id': 'S0001', 'name': '示例记录', 'amount': 1280.5, 'occur_date': '2026-11-02'}],
                shelf_status='ON' if j < 5 else 'OFF', phase1_updated=days_ago(R.randint(1, 60)), create_time=days_ago(R.randint(100, 300)), update_time=days_ago(R.randint(1, 30)))
            for k, (fn, ft, sens, fd) in enumerate(R.sample(FIELD_POOL, 7)):
                ins('ts_p1_resource_field', field_id=IDS.next('field', 62000), resource_id=rid, field_name=fn, field_type=ft, is_sensitive=sens, field_desc=fd, sort_no=k)

    # 产品
    for code in IND_CODES:
        PRODUCTS[code] = []
        for j, topic in enumerate(RES_TOPICS[code]):
            pid = IDS.next('product', 63000)
            sid, sname, _ = SUBJECTS[code][j % 5]
            ptype = PRODUCT_TYPES[j % 4]
            price = money(2000, 80000, 500) if j % 3 != 2 else None
            pname = topic + {'API': '查询服务', 'DATASET': '数据集', 'REPORT': '分析报告', 'MODEL': '评分模型'}[ptype]
            PRODUCTS[code].append((pid, pname, sid, sname, price or 0, ptype))
            ins('ts_p1_product', product_id=pid, product_code=f'PRD-{code}-{j + 1:03d}', product_name=pname, product_type=ptype, industry_code=code,
                subject_id=sid, subject_name=sname, delivery_mode={'API': 'API接口', 'DATASET': '文件下载', 'REPORT': '文件下载', 'MODEL': '隐私计算'}[ptype],
                price_type='FIXED' if price else 'NEGOTIABLE', price=price, price_unit='元/年' if ptype == 'API' else '元/次',
                spec_desc=f'{pname}：支持按地市/时间范围订阅，提供标准 JSON / CSV 交付。', product_desc=f'基于{topic}加工形成的{IND_NAME[code]}行业数据产品，可用于风控、经营分析与政策研究。',
                data_scope='山西省', api_doc='https://example.com/api-doc/' + f'PRD-{code}-{j + 1:03d}' if ptype == 'API' else None,
                sample_json=[{'key': 'demo', 'value': R.randint(1, 100)}],
                scenes_json=[{'title': '经营分析', 'desc': '支撑企业经营决策'}, {'title': '风险防控', 'desc': '识别潜在风险'}, {'title': '政策研究', 'desc': '辅助政府决策'}],
                cases_json=[{'title': f'{sname}应用案例', 'desc': '上线后业务效率提升 30%'}], version='v1.' + str(R.randint(0, 5)),
                trade_count=0, trade_amount=0, shelf_status='ON' if j < 5 else 'OFF', phase1_updated=days_ago(R.randint(1, 60)),
                create_time=days_ago(R.randint(100, 300)), update_time=days_ago(R.randint(1, 30)))

    # 订单：近 120 天 ~ 240 单，按空间加权，近期更多
    weights = {'FIN': 6, 'CUL': 4, 'MED': 4, 'IND': 5, 'GEO': 3, 'MET': 2, 'LOG': 3}
    pool = [c for c, w in weights.items() for _ in range(w)]
    buyers = SUBJECTS['BUYER'] + [s for c in IND_CODES for s in SUBJECTS[c][3:]]
    trade = {}
    for n in range(240):
        code = pick(pool)
        pid, pname, sid, sname, price, ptype = pick(PRODUCTS[code][:5])
        bid, bname, _ = pick(buyers)
        d = int(abs(R.gauss(0, 1)) * 45) % 120
        ot = days_ago(d)
        st = pick(ORDER_STATUS) if d < 20 else pick(['FINISHED'] * 8 + ['CLOSED'])
        amt = (price or money(3000, 50000, 500)) * R.choice([1, 1, 1, 2, 3])
        oid = IDS.next('order', 70000)
        ono = biz_no('DD', ot.date())
        city = pick(CITIES[:5] + CITIES)
        ORDERS.append((oid, ono, code, pid, pname, bname, bid, amt, st, ot, city))
        ins('ts_p1_order', order_id=oid, order_no=ono, space_id=SPACES[code], product_id=pid, product_name=pname, seller_subject=sid, buyer_subject=bid,
            buyer_name=pick(['张经理', '李主任', '王总监', '赵工', '孙处长']), buyer_user_id=None, amount=amt, order_status=st, region_city=city, industry_code=code,
            order_time=ot, pay_time=ot + timedelta(hours=2) if st != 'CREATED' else None,
            finish_time=ot + timedelta(days=R.randint(1, 7)) if st == 'FINISHED' else None, create_time=ot, update_time=ot)
        if st == 'FINISHED':
            c, a = trade.get(pid, (0, 0))
            trade[pid] = (c + 1, a + amt)
    for pid, (c, a) in trade.items():
        LINES.append(f"update ts_p1_product set trade_count = {c}, trade_amount = {a} where product_id = {pid};")


# ----------------------------------------------------------------------------- 3. 上架申请 / 在架 / 产品-空间关联
def gen_shelf():
    section('3. 上架申请 / 在架资产 / 产品空间关联')
    for t in ['ts_prd_space_rel', 'ts_shelf_item', 'ts_shelf_apply']:
        LINES.append(f"delete from {t};")
    for code in IND_CODES:
        sp = SPACES[code]
        admin = 1001
        # 资源：前 4 在架(已批)，第 5 待审，第 6 驳回
        for j, (rid, rname, sid, sname, sec) in enumerate(RESOURCES[code]):
            st = ['APPROVED', 'APPROVED', 'APPROVED', 'APPROVED', 'PENDING', 'REJECTED'][j]
            t = days_ago(R.randint(2, 70)) if st == 'APPROVED' else days_ago(R.randint(0, 3))
            applicant = pick(MANAGERS)
            aid = IDS.next('shelf', 80000)
            ano = biz_no('SH', t.date())
            ins('ts_shelf_apply', apply_id=aid, apply_no=ano, space_id=sp, obj_type='RESOURCE', obj_id=rid, obj_code=f'RES-{code}-{j + 1:03d}', obj_name=rname,
                obj_category=IND_NAME[code], source_dept=sname, subject_id=sid, subject_name=sname, product_version=None, apply_type='ON',
                shelf_desc=f'{rname}已完成脱敏与质量校验，申请在{IND_NAME[code]}空间上架。', applicant_id=applicant, applicant_name=UNAME[applicant], applicant_phone='1380100' + str(applicant)[-4:],
                audit_status=st, audit_user_id=admin if st != 'PENDING' else None, audit_user_name='李明' if st != 'PENDING' else None,
                audit_time=t + timedelta(hours=6) if st != 'PENDING' else None,
                audit_remark={'APPROVED': '同意上架', 'REJECTED': '敏感字段未脱敏，请处理后重新申请', 'PENDING': None}[st], apply_time=t, del_flag='0', **audit(applicant, UDEPT[applicant], t))
            ins('ts_approve_log', log_id=IDS.next('alog', 40000), biz_type='SHELF_APPLY', biz_id=aid, node_name='提交申请', action='SUBMIT', from_status=None,
                to_status='PENDING', opinion=None, operator_id=applicant, operator_name=UNAME[applicant], operate_time=t)
            if st != 'PENDING':
                ins('ts_approve_log', log_id=IDS.next('alog', 40000), biz_type='SHELF_APPLY', biz_id=aid, node_name='空间审批', action='APPROVE' if st == 'APPROVED' else 'REJECT',
                    from_status='PENDING', to_status=st, opinion='同意上架' if st == 'APPROVED' else '敏感字段未脱敏，请处理后重新申请', operator_id=admin, operator_name='李明', operate_time=t + timedelta(hours=6))
            else:
                ins('ts_todo', todo_id=IDS.next('todo', 50000), space_id=sp, end_type='SPACE', todo_type='SHELF_APPLY', title=f'资源「{rname}」上架申请待审批',
                    biz_type='SHELF_APPLY', biz_id=aid, biz_no=ano, route_path='/space-admin/shelf/audit', perms='ts:shelfAudit:approve', assignee_type='ROLE',
                    assignee_id='ts_admin', submitter_id=applicant, priority='MEDIUM', status='PENDING', done_by=None, done_time=None, **audit(applicant, UDEPT[applicant], t))
            if st in ('APPROVED', 'PENDING'):
                ins('ts_shelf_item', item_id=IDS.next('item', 81000), space_id=sp, obj_type='RESOURCE', obj_id=rid, obj_code=f'RES-{code}-{j + 1:03d}', obj_name=rname,
                    subject_id=sid, subject_name=sname, product_version=None, shelf_desc=f'{rname}', shelf_status='ON' if st == 'APPROVED' else 'AUDITING',
                    shelf_time=t + timedelta(hours=6) if st == 'APPROVED' else None, off_time=None, shelf_user_id=admin if st == 'APPROVED' else None,
                    shelf_user_name='李明' if st == 'APPROVED' else None, last_apply_id=aid, **audit(applicant, UDEPT[applicant], t))
        # 产品：前 4 在架，第 5 待审，第 6 已下架（经 OFF 申请）
        for j, (pid, pname, sid, sname, price, ptype) in enumerate(PRODUCTS[code]):
            st = ['APPROVED', 'APPROVED', 'APPROVED', 'APPROVED', 'PENDING', 'APPROVED'][j]
            atype = 'OFF' if j == 5 else 'ON'
            t = days_ago(R.randint(2, 70)) if st == 'APPROVED' else days_ago(R.randint(0, 3))
            applicant = pick(MANAGERS)
            aid = IDS.next('shelf', 80000)
            ano = biz_no('CP', t.date())
            ver = 'v1.' + str(R.randint(0, 5))
            ins('ts_shelf_apply', apply_id=aid, apply_no=ano, space_id=sp, obj_type='PRODUCT', obj_id=pid, obj_code=f'PRD-{code}-{j + 1:03d}', obj_name=pname,
                obj_category=ptype, source_dept=sname, subject_id=sid, subject_name=sname, product_version=ver, apply_type=atype,
                shelf_desc='产品已停售，申请下架。' if atype == 'OFF' else f'{pname}申请在{IND_NAME[code]}空间交易大厅上架。',
                applicant_id=applicant, applicant_name=UNAME[applicant], applicant_phone='1380100' + str(applicant)[-4:],
                audit_status=st, audit_user_id=admin if st != 'PENDING' else None, audit_user_name='李明' if st != 'PENDING' else None,
                audit_time=t + timedelta(hours=4) if st != 'PENDING' else None, audit_remark='同意' if st == 'APPROVED' else None, apply_time=t, del_flag='0', **audit(applicant, UDEPT[applicant], t))
            ins('ts_approve_log', log_id=IDS.next('alog', 40000), biz_type='SHELF_APPLY', biz_id=aid, node_name='提交申请', action='SUBMIT', from_status=None,
                to_status='PENDING', opinion=None, operator_id=applicant, operator_name=UNAME[applicant], operate_time=t)
            if st == 'APPROVED':
                ins('ts_approve_log', log_id=IDS.next('alog', 40000), biz_type='SHELF_APPLY', biz_id=aid, node_name='空间审批', action='APPROVE', from_status='PENDING',
                    to_status='APPROVED', opinion='同意', operator_id=admin, operator_name='李明', operate_time=t + timedelta(hours=4))
            else:
                ins('ts_todo', todo_id=IDS.next('todo', 50000), space_id=sp, end_type='SPACE', todo_type='SHELF_APPLY', title=f'产品「{pname}」上架申请待审批',
                    biz_type='SHELF_APPLY', biz_id=aid, biz_no=ano, route_path='/space-admin/shelf/audit', perms='ts:shelfAudit:approve', assignee_type='ROLE',
                    assignee_id='ts_admin', submitter_id=applicant, priority='HIGH', status='PENDING', done_by=None, done_time=None, **audit(applicant, UDEPT[applicant], t))
            shelf_status = {'ON': 'ON' if st == 'APPROVED' else 'AUDITING', 'OFF': 'OFF'}[atype]
            ins('ts_shelf_item', item_id=IDS.next('item', 81000), space_id=sp, obj_type='PRODUCT', obj_id=pid, obj_code=f'PRD-{code}-{j + 1:03d}', obj_name=pname,
                subject_id=sid, subject_name=sname, product_version=ver, shelf_desc=pname, shelf_status=shelf_status,
                shelf_time=t - timedelta(days=30) if atype == 'OFF' else (t + timedelta(hours=4) if st == 'APPROVED' else None),
                off_time=t + timedelta(hours=4) if atype == 'OFF' else None, shelf_user_id=admin if st == 'APPROVED' else None,
                shelf_user_name='李明' if st == 'APPROVED' else None, last_apply_id=aid, **audit(applicant, UDEPT[applicant], t))
            if j < 4:
                ins('ts_prd_space_rel', rel_id=IDS.next('rel', 82000), space_id=sp, product_id=pid, heat_tag=['HOT', 'ACTIVE', 'NEW', None][j])


# ----------------------------------------------------------------------------- 4. 生态伙伴 / 资质 / 能力 / 推荐
PARTNERS = {}   # code -> list of (partner_id, name, roles, level, coop_status, manager_id, account_user_id)
PARTNER_SEQ = {}


def partner_no(code):
    PARTNER_SEQ[code] = PARTNER_SEQ.get(code, 0) + 1
    return f'HB-{code}-{PARTNER_SEQ[code]:05d}'


def gen_partner():
    section('4. 生态伙伴入驻申请 / 伙伴档案 / 资质 / 评级 / 合作日志 / 门户推荐')
    for t in ['ts_space_portal_recommend', 'ts_partner_coop_log', 'ts_partner_level_log', 'ts_partner_qualification', 'ts_partner', 'ts_partner_apply']:
        LINES.append(f"delete from {t};")
    levels = ['STRATEGIC', 'CORE', 'NORMAL', 'NORMAL', 'CORE']
    coop = ['ACTIVE', 'ACTIVE', 'ACTIVE', 'PAUSED', 'ACTIVE']
    roles_opts = ['SELLER', 'SELLER,SERVICE_PROVIDER', 'SERVICE_PROVIDER', 'SELLER', 'SERVICE_PROVIDER,BUYER']
    channels = ['INVEST', 'REFERRAL', 'SELF', 'INVEST', 'SELF']
    for code in IND_CODES:
        sp = SPACES[code]
        PARTNERS[code] = []
        for j, (sid, sname, stype) in enumerate(SUBJECTS[code]):
            mgr = MANAGERS[(IND_CODES.index(code) + j) % 4]
            t = days_ago(R.randint(30, 95))
            aid = IDS.next('papply', 90000)
            ano = biz_no('RZ', t.date())
            pid = IDS.next('partner', 91000)
            roles = roles_opts[j]
            ch = channels[j]
            referrer = PARTNERS[code][0] if ch == 'REFERRAL' and PARTNERS[code] else None
            # 账号：FIN 第一个伙伴绑定 ts_seller，第三个绑定 ts_provider
            acct = 1006 if (code == 'FIN' and j == 0) else (1007 if (code == 'FIN' and j == 2) else None)
            common = dict(space_id=sp, subject_id=sid, subject_name=sname, credit_code=credit_code(), subject_type=stype, industry_codes=code,
                          register_capital=money(500, 50000, 100), establish_date=dago(R.randint(400, 5000)), legal_person=pick(['王建国', '李晓红', '张伟', '刘婷']),
                          contact_name=pick(['张经理', '李主任', '王总监', '赵工']), contact_phone='1380100' + str(acct)[-4:] if acct else phone(),
                          contact_email=f'contact{j}@{code.lower()}-partner.cn', register_address=f'山西省{pick(CITIES[:3])}{pick(["小店区", "迎泽区", "万柏林区", "开发区"])}科技路{R.randint(1, 200)}号',
                          business_scope='数据处理和存储服务；数据技术服务；信息系统集成服务；软件开发。',
                          capability_desc=f'具备{IND_NAME[code]}行业数据采集、治理、建模与{"产品运营" if "SELLER" in roles else "咨询服务"}能力，服务客户 {R.randint(20, 300)} 家。')
            ins('ts_partner_apply', apply_id=aid, apply_no=ano, apply_role=roles.split(',')[0], opened_roles=roles, join_channel=ch,
                recommender_id=referrer[0] if referrer else None, recommender_name=referrer[1] if referrer else None, recommend_dept_id=UDEPT[mgr] if ch != 'SELF' else None,
                join_desc=f'希望加入{IND_NAME[code]}可信数据空间，开展数据产品{"供给" if "SELLER" in roles else "服务"}业务。',
                audit_status='APPROVED', audit_user_id=1001, audit_user_name='李明', audit_time=t + timedelta(days=1), reject_reason=None, partner_id=pid,
                apply_time=t, apply_user_id=mgr if ch != 'SELF' else None, del_flag='0', **common, **audit(mgr, UDEPT[mgr], t))
            ins('ts_approve_log', log_id=IDS.next('alog', 40000), biz_type='PARTNER_APPLY', biz_id=aid, node_name='提交入驻申请', action='SUBMIT', from_status='UNSUBMITTED',
                to_status='PENDING', opinion=None, operator_id=mgr, operator_name=UNAME[mgr], operate_time=t)
            ins('ts_approve_log', log_id=IDS.next('alog', 40000), biz_type='PARTNER_APPLY', biz_id=aid, node_name='入驻审核', action='APPROVE', from_status='PENDING',
                to_status='APPROVED', opinion='资质齐全，同意入驻', operator_id=1001, operator_name='李明', operate_time=t + timedelta(days=1))
            ins('ts_partner', partner_id=pid, partner_no=partner_no(code), partner_name=sname, display_name=sname.replace('有限公司', '').replace('股份', '')[:12],
                roles=roles, capability_tags=pick(['数据治理,建模', '风控模型,API服务', '数据采集,清洗', '行业咨询,方案', '隐私计算,安全']),
                partner_level=levels[j], coop_status=coop[j], coop_start_date=(t + timedelta(days=1)).date(), last_coop_time=days_ago(R.randint(0, 25)),
                manager_user_id=mgr, manager_name=UNAME[mgr], region_city=pick(CITIES[:4]), intro=f'{sname}，{IND_NAME[code]}领域{["龙头", "骨干", "成长型", "专精特新", "创新型"][j]}企业。',
                logo_oss_id=oss('logo'), rating_score=round(R.uniform(3.2, 4.9), 1), qual_status=['VALID', 'VALID', 'EXPIRING', 'VALID', 'EXPIRED'][j],
                qual_expire_date=dago(-R.randint(200, 700)) if j not in (2, 4) else (dago(-20) if j == 2 else dago(15)), account_user_id=acct, del_flag='0',
                remark=None, **{k: v for k, v in common.items() if k != 'subject_name'}, **audit(1001, 200, t + timedelta(days=1)))
            PARTNERS[code].append((pid, sname, roles, levels[j], coop[j], mgr, acct))
            # 资质
            for qt, qn, vf, vu, st in [('LICENSE', '营业执照', dago(2000), dago(-(2000 if j not in (2, 4) else (20 if j == 2 else -15))), ['VALID', 'VALID', 'EXPIRING', 'VALID', 'EXPIRED'][j]),
                                       ('CERT', pick(['ISO27001 信息安全认证', 'DCMM 二级', '数据安全管理认证', 'CMMI3']), dago(500), dago(-400), 'VALID')]:
                ins('ts_partner_qualification', qual_id=IDS.next('qual', 92000), apply_id=aid, partner_id=pid, qual_type=qt, qual_name=qn, cert_no=f'{code}{R.randint(10000000, 99999999)}',
                    issuer='山西省市场监督管理局' if qt == 'LICENSE' else '中国电子技术标准化研究院', valid_from=vf, valid_until=vu, oss_id=oss('license' if qt == 'LICENSE' else 'cert'),
                    status=st, create_by=mgr, create_time=t, update_by=mgr, update_time=t)
            # 评级日志
            ins('ts_partner_level_log', log_id=IDS.next('llog', 93000), partner_id=pid, from_level=None, to_level='NORMAL', reason='入驻初始评级', operator_id=1001, operator_name='李明', operate_time=t + timedelta(days=1))
            if levels[j] != 'NORMAL':
                ins('ts_partner_level_log', log_id=IDS.next('llog', 93000), partner_id=pid, from_level='NORMAL', to_level=levels[j],
                    reason=f'近季度交易额与任务完成率达标，升级为{"战略" if levels[j] == "STRATEGIC" else "核心"}伙伴', operator_id=1001, operator_name='李明', operate_time=t + timedelta(days=R.randint(20, 40)))
            # 合作日志
            ins('ts_partner_coop_log', log_id=IDS.next('clog', 94000), partner_id=pid, log_type='STATUS', ref_type='PARTNER_APPLY', ref_id=aid, title='入驻审核通过，开始合作',
                score=None, amount=None, result='ACTIVE', content='入驻审核通过', operator_id=1001, operator_name='李明', log_time=t + timedelta(days=1))
            if coop[j] == 'PAUSED':
                ins('ts_partner_coop_log', log_id=IDS.next('clog', 94000), partner_id=pid, log_type='STATUS', ref_type=None, ref_id=None, title='暂停合作',
                    score=None, amount=None, result='PAUSED', content='资质过期待更新，暂停任务受理资格', operator_id=mgr, operator_name=UNAME[mgr], log_time=days_ago(8))
            for k in range(R.randint(1, 3)):
                ins('ts_partner_coop_log', log_id=IDS.next('clog', 94000), partner_id=pid, log_type=pick(['CONTRIBUTION', 'RATING', 'DELIVERY']), ref_type='ORDER', ref_id=None,
                    title=pick(['贡献数据产品上架', '季度合作评分', '交付验收通过']), score=round(R.uniform(3, 5), 1), amount=money(5000, 80000), result='PASS',
                    content=pick(['产品上线后交易稳定', '响应及时，交付质量良好', '配合度高']), operator_id=mgr, operator_name=UNAME[mgr], log_time=days_ago(R.randint(1, 28)))
        # 门户推荐（前 3 个 ACTIVE）
        for k, p in enumerate([p for p in PARTNERS[code] if p[4] == 'ACTIVE'][:3]):
            ins('ts_space_portal_recommend', recommend_id=IDS.next('rec', 95000), space_id=sp, partner_id=p[0], sort_no=k, create_by=1001, create_time=days_ago(R.randint(5, 30)))

    # 其他状态入驻申请：每空间 1 待审核；FIN 额外 1 驳回 + 1 待提交
    extra = [(c, 'PENDING') for c in IND_CODES] + [('FIN', 'REJECTED'), ('FIN', 'UNSUBMITTED'), ('IND', 'PENDING')]
    names = ['晋数智联科技', '太原云启数据', '三晋智算中心', '汾河数智科技', '晋城智慧矿山数据', '大同新能源数据', '运城果业大数据', '长治康养数据', '阳泉数字经济研究院', '吕梁数据产业园']
    for k, (code, st) in enumerate(extra):
        t = days_ago(R.randint(0, 6))
        aid = IDS.next('papply', 90000)
        ano = biz_no('RZ', t.date())
        mgr = pick(MANAGERS)
        ch = pick(['INVEST', 'SELF', 'REFERRAL'])
        ref = PARTNERS[code][1] if ch == 'REFERRAL' else None
        name = names[k] + '有限公司'
        ins('ts_partner_apply', apply_id=aid, apply_no=ano, space_id=SPACES[code], subject_id=None, subject_name=name, credit_code=credit_code(), subject_type=pick(['DATA_SERVICE', 'DATA_TRADER', 'THIRD_PARTY']),
            apply_role=pick(['SELLER', 'SERVICE_PROVIDER']), opened_roles=None, industry_codes=code, register_capital=money(500, 20000, 100), establish_date=dago(R.randint(300, 3000)),
            legal_person=pick(['王建国', '李晓红', '张伟']), contact_name=pick(['周经理', '吴主任', '郑总']), contact_phone=phone(), contact_email=f'bd@{names[k][:2]}.cn',
            register_address=f'山西省{pick(CITIES)}高新区创新街{R.randint(1, 99)}号', business_scope='数据技术服务；软件开发；信息咨询。',
            capability_desc=f'专注{IND_NAME[code]}数据服务，拥有自研数据治理平台。', join_channel=ch, recommender_id=ref[0] if ref else None, recommender_name=ref[1] if ref else None,
            recommend_dept_id=UDEPT[mgr] if ch == 'INVEST' else None, join_desc=f'申请加入{IND_NAME[code]}空间。', audit_status=st,
            audit_user_id=1001 if st == 'REJECTED' else None, audit_user_name='李明' if st == 'REJECTED' else None, audit_time=t + timedelta(hours=20) if st == 'REJECTED' else None,
            reject_reason='营业执照经营范围不含数据服务，请补充说明' if st == 'REJECTED' else None, partner_id=None, apply_time=t if st != 'UNSUBMITTED' else None,
            apply_user_id=mgr if ch == 'INVEST' else None, del_flag='0', **audit(mgr if ch == 'INVEST' else 1008, UDEPT[mgr] if ch == 'INVEST' else 204, t))
        ins('ts_partner_qualification', qual_id=IDS.next('qual', 92000), apply_id=aid, partner_id=None, qual_type='LICENSE', qual_name='营业执照', cert_no=f'{code}{R.randint(10000000, 99999999)}',
            issuer='山西省市场监督管理局', valid_from=dago(1000), valid_until=dago(-3000), oss_id=oss('license'), status='VALID', create_by=mgr, create_time=t, update_by=mgr, update_time=t)
        if st != 'UNSUBMITTED':
            ins('ts_approve_log', log_id=IDS.next('alog', 40000), biz_type='PARTNER_APPLY', biz_id=aid, node_name='提交入驻申请', action='SUBMIT', from_status='UNSUBMITTED',
                to_status='PENDING', opinion=None, operator_id=mgr, operator_name=UNAME[mgr], operate_time=t)
        if st == 'REJECTED':
            ins('ts_approve_log', log_id=IDS.next('alog', 40000), biz_type='PARTNER_APPLY', biz_id=aid, node_name='入驻审核', action='REJECT', from_status='PENDING',
                to_status='REJECTED', opinion='营业执照经营范围不含数据服务，请补充说明', operator_id=1001, operator_name='李明', operate_time=t + timedelta(hours=20))
        if st == 'PENDING':
            ins('ts_todo', todo_id=IDS.next('todo', 50000), space_id=SPACES[code], end_type='ECO', todo_type='PARTNER_APPLY', title=f'「{name}」入驻申请待审核',
                biz_type='PARTNER_APPLY', biz_id=aid, biz_no=ano, route_path='/eco-admin/partner/apply', perms='ts:partnerApply:approve', assignee_type='ROLE',
                assignee_id='ts_admin', submitter_id=mgr, priority='MEDIUM', status='PENDING', done_by=None, done_time=None, **audit(mgr, UDEPT[mgr], t))


CAP_TYPES = [('REGISTER', '数据产权登记服务'), ('EVALUATE', '数据资产评估'), ('MATCH', '供需撮合'), ('SOLUTION', '行业解决方案设计'),
             ('TECH', '隐私计算技术支持'), ('CONSULT', '数据合规咨询'), ('TRAIN', '数据要素培训')]
CAPABILITIES = {}


def gen_capability():
    section('5. 服务能力目录')
    for t in ['ts_capability_provider', 'ts_capability']:
        LINES.append(f"delete from {t};")
    for code in IND_CODES:
        sp = SPACES[code]
        CAPABILITIES[code] = []
        # 2 个内部能力 + 3 个伙伴能力
        for j in range(5):
            t = days_ago(R.randint(10, 80))
            cid = IDS.next('cap', 96000)
            ctype, cname = CAP_TYPES[(IND_CODES.index(code) + j) % 7]
            internal = j < 2
            partner = None if internal else [p for p in PARTNERS[code] if 'SERVICE_PROVIDER' in p[2]][(j - 2) % 3]
            providers = R.sample(STAFF, 2) if internal else []
            ins('ts_capability', capability_id=cid, capability_no=biz_no('NL', t.date()), space_id=sp, cap_source='INTERNAL' if internal else 'PARTNER',
                partner_id=None if internal else partner[0], capability_name=f'{IND_NAME[code]}{cname}', capability_type=ctype,
                service_content=f'面向{IND_NAME[code]}行业提供{cname}，包含需求诊断、方案设计、实施陪跑与效果评估。',
                provider_names=','.join(UNAME[u] for u in providers) if internal else partner[1], provider_dept_id=203 if internal else None, provider_dept='数据运营部' if internal else None,
                scene_tags=pick(['数据入表,资产化', '风控,信贷', '合规,安全', '培训,赋能', '撮合,交易']), contact_phone=phone(),
                status='0' if j != 4 else '1', del_flag='0', remark=None, **audit(1002, 200, t))
            CAPABILITIES[code].append((cid, f'{IND_NAME[code]}{cname}'))
            for k, u in enumerate(providers):
                ins('ts_capability_provider', id=IDS.next('capp', 96500), capability_id=cid, user_id=u, user_name=UNAME[u], dept_id=UDEPT[u], dept_name=DEPT_NAME[UDEPT[u]], sort_no=k)


# ----------------------------------------------------------------------------- 6. 消息 / 任务
def gen_message():
    section('6. 消息中心')
    for t in ['ts_message_read', 'ts_message']:
        LINES.append(f"delete from {t};")
    msgs = [
        ('NOTICE', None, '【系统公告】可信数据空间二期试运行上线', '二期行业空间端、生态管理端、门户端于本周正式试运行，请各空间管理员及时完善门户配置。', 'ALL', None),
        ('PLATFORM', None, '【平台通知】12 月数据产品上架审核时限调整', '为提升审核效率，上架申请审核时限由 3 个工作日调整为 2 个工作日。', 'ROLE', 'ts_admin,ts_account_manager'),
        ('NOTICE', 'FIN', '金融空间：供应链金融数据专题对接会', '定于下周三举办供应链金融数据专题对接会，请相关伙伴报名。', 'SPACE', None),
        ('NOTICE', 'CUL', '文旅空间：元旦假期客流数据产品限时推广', '假期期间景区客流 API 免费试用 7 天。', 'SPACE', None),
        ('TASK_REMIND', 'FIN', '任务提醒：《企业信贷履约记录》资料补充任务即将到期', '任务截止时间为明天 18:00，请及时提交交付物。', 'USER', '1006'),
        ('AUDIT_RESULT', 'FIN', '审核结果：产品上架申请已通过', '您提交的「小微企业纳税评级数据集」上架申请已通过审核。', 'USER', '1006'),
        ('DEMAND_MATCH', 'IND', '需求匹配：发现 3 个与您能力匹配的新需求', '工业能源空间新增需求「园区碳排放核算数据服务」等 3 条与您的能力标签匹配。', 'USER', '1007'),
        ('AUDIT_RESULT', 'MED', '审核结果：入驻申请已通过', '「太原康宁健康科技」入驻申请已通过，请完善伙伴档案。', 'USER', '1003'),
        ('PLATFORM', None, '【平台通知】月度经营分析报告已生成', '2026 年 11 月运营月报已生成，可在数据报表中心下载。', 'ROLE', 'ts_admin,ts_dept_leader'),
        ('TASK_REMIND', 'GEO', '任务提醒：您有 1 条新任务待受理', '「三维实景模型数据产品完善」任务已指派给您，请在 48 小时内受理。', 'USER', '1007'),
        ('NOTICE', 'LOG', '物流空间：中欧班列数据专区上线', '晋欧班列舱位、通关时效数据产品已上架交易大厅。', 'SPACE', None),
        ('DEMAND_MATCH', 'FIN', '需求匹配：「小微企业信贷风险评分」需求匹配结果', '已为该需求匹配到 4 个候选产品与 2 个方案。', 'USER', '1003,1004'),
    ]
    for j, (mt, code, title, content, tt, tids) in enumerate(msgs):
        mid = IDS.next('msg', 97000)
        t = days_ago(R.randint(0, 20))
        ins('ts_message', message_id=mid, space_id=SPACES[code] if code else None, msg_type=mt, title=title, content=content, sender_id=1001 if mt in ('NOTICE', 'PLATFORM') else None,
            sender_name='李明' if mt in ('NOTICE', 'PLATFORM') else '系统', biz_type=None, biz_id=None,
            route_path={'TASK_REMIND': '/eco-admin/task/my', 'AUDIT_RESULT': '/space-admin/shelf/apply', 'DEMAND_MATCH': '/space-admin/demand/list'}.get(mt),
            target_type=tt, target_ids=tids, send_time=t, del_flag='0', create_by=1001, create_time=t)
        targets = [int(x) for x in tids.split(',')] if tt == 'USER' else ([u[0] for u in USERS] if tt in ('ALL', 'SPACE') else [u[0] for u in USERS if u[3] in (11, 13, 14)])
        for u in targets:
            rd = R.random() < 0.55
            ins('ts_message_read', id=IDS.next('mread', 97500), message_id=mid, user_id=u, read_flag='1' if rd else '0', read_time=t + timedelta(hours=R.randint(1, 30)) if rd else None)


TASKS = []


def gen_task():
    section('7. 任务协同')
    for t in ['ts_task_log', 'ts_task_deliverable', 'ts_task_receiver', 'ts_task']:
        LINES.append(f"delete from {t};")
    statuses = ['PENDING_ACCEPT', 'IN_PROGRESS', 'IN_PROGRESS', 'PENDING_ACCEPTANCE', 'DONE', 'DONE', 'REJECTED', 'OVERDUE']
    ttypes = ['MATERIAL', 'DEMAND', 'PRODUCT', 'RECTIFY', 'OTHER']
    n = 0
    for code in IND_CODES:
        sp = SPACES[code]
        for j in range(4 if code != 'FIN' else 8):
            st = statuses[n % len(statuses)]
            n += 1
            tt = ttypes[j % 5]
            created = days_ago(R.randint(1, 40))
            assigner = pick(MANAGERS + ADMINS)
            # FIN 空间优先指派给绑定账号的伙伴（ts_seller / ts_provider）
            partner = PARTNERS[code][j % 5] if code != 'FIN' else PARTNERS['FIN'][[0, 2, 0, 2, 1, 0, 2, 3][j]]
            ref = {'MATERIAL': ('PARTNER', partner[0], partner[1]), 'DEMAND': ('DEMAND', None, f'{IND_NAME[code]}数据需求响应'),
                   'PRODUCT': ('PRODUCT', PRODUCTS[code][j % 5][0], PRODUCTS[code][j % 5][1]), 'RECTIFY': ('PRODUCT', PRODUCTS[code][(j + 1) % 5][0], PRODUCTS[code][(j + 1) % 5][1]),
                   'OTHER': (None, None, None)}[tt]
            title = {'MATERIAL': f'补充{partner[1]}资质材料', 'DEMAND': f'响应「{IND_NAME[code]}数据需求」并提交初步方案', 'PRODUCT': f'完善「{ref[2]}」产品说明与样例数据',
                     'RECTIFY': f'「{ref[2]}」验收问题整改', 'OTHER': f'{IND_NAME[code]}空间季度合作复盘材料'}[tt]
            deadline = created + timedelta(days=R.randint(3, 15)) if st != 'OVERDUE' else days_ago(R.randint(1, 5))
            tid = IDS.next('task', 98000)
            tno = biz_no('RW', created.date())
            finish = created + timedelta(days=R.randint(2, 10)) if st == 'DONE' else None
            ins('ts_task', task_id=tid, task_no=tno, space_id=sp, title=title, task_type=tt, ref_type=ref[0], ref_id=ref[1], ref_name=ref[2],
                description=f'{title}。请按模板提交交付物，验收标准见附件说明。', priority=pick(['HIGH', 'MEDIUM', 'MEDIUM', 'LOW']), deadline=deadline,
                assigner_id=assigner, assigner_name=UNAME[assigner], task_status=st, finish_time=finish, del_flag='0', **audit(assigner, UDEPT[assigner], created))
            TASKS.append((tid, tno, code, title, st, partner))
            rst = {'PENDING_ACCEPT': 'PENDING_ACCEPT', 'IN_PROGRESS': 'IN_PROGRESS', 'PENDING_ACCEPTANCE': 'SUBMITTED', 'DONE': 'DONE', 'REJECTED': 'REJECTED', 'OVERDUE': 'IN_PROGRESS'}[st]
            acc = created + timedelta(hours=R.randint(2, 40)) if st != 'PENDING_ACCEPT' else None
            sub = created + timedelta(days=R.randint(2, 8)) if st in ('PENDING_ACCEPTANCE', 'DONE', 'REJECTED') else None
            recv_uid = partner[6] or (90000 + partner[0] % 1000)
            ins('ts_task_receiver', id=IDS.next('trecv', 98300), task_id=tid, receiver_type='PARTNER', receiver_id=recv_uid, receiver_name=partner[1], partner_id=partner[0],
                status=rst, accept_time=acc, submit_time=sub, finish_time=finish, transferred_from=None)
            if tt == 'OTHER':
                ins('ts_task_receiver', id=IDS.next('trecv', 98300), task_id=tid, receiver_type='STAFF', receiver_id=1012, receiver_name='冯婷', partner_id=None,
                    status=rst, accept_time=acc, submit_time=sub, finish_time=finish, transferred_from=None)
            logs = [('CREATE', f'{UNAME[assigner]} 创建任务并指派给 {partner[1]}', assigner, created)]
            if acc:
                logs.append(('ACCEPT', f'{partner[1]} 受理任务', recv_uid, acc))
            if sub:
                logs.append(('SUBMIT', f'{partner[1]} 提交交付物 v1', recv_uid, sub))
                ins('ts_task_deliverable', deliverable_id=IDS.next('tdel', 98600), task_id=tid, receiver_id=recv_uid, oss_id=oss('deliverable'), file_name=f'{title[:10]}-交付物-v1.zip',
                    file_size=R.randint(100000, 9000000), version_no=1, status={'PENDING_ACCEPTANCE': 'SUBMITTED', 'DONE': 'ACCEPTED', 'REJECTED': 'REJECTED'}[st],
                    reject_reason='缺少样例数据文件，请补充' if st == 'REJECTED' else None, upload_time=sub, review_time=finish or (sub + timedelta(days=1) if st == 'REJECTED' else None))
            if st == 'DONE':
                logs.append(('ACCEPTANCE_PASS', f'{UNAME[assigner]} 验收通过', assigner, finish))
            if st == 'REJECTED':
                logs.append(('ACCEPTANCE_REJECT', '验收驳回：缺少样例数据文件，请补充', assigner, sub + timedelta(days=1)))
            for act, content, op, t in logs:
                ins('ts_task_log', log_id=IDS.next('tlog', 99000), task_id=tid, action=act, content=content, operator_id=op, operator_name=UNAME.get(op, partner[1]), operate_time=t)
            if st == 'PENDING_ACCEPTANCE':
                ins('ts_todo', todo_id=IDS.next('todo', 50000), space_id=sp, end_type='ECO', todo_type='TASK_ACCEPTANCE', title=f'任务「{title}」待验收', biz_type='TASK', biz_id=tid,
                    biz_no=tno, route_path='/eco-admin/task/list', perms='ts:task:acceptance', assignee_type='USER', assignee_id=str(assigner), submitter_id=recv_uid,
                    priority='HIGH', status='PENDING', done_by=None, done_time=None, **audit(assigner, UDEPT[assigner], sub))
            if st == 'PENDING_ACCEPT' and partner[6]:
                ins('ts_todo', todo_id=IDS.next('todo', 50000), space_id=sp, end_type='ECO', todo_type='TASK_ACCEPT', title=f'新任务「{title}」待受理', biz_type='TASK', biz_id=tid,
                    biz_no=tno, route_path='/eco-admin/task/my', perms='ts:task:accept', assignee_type='USER', assignee_id=str(partner[6]), submitter_id=assigner,
                    priority='MEDIUM', status='PENDING', done_by=None, done_time=None, **audit(assigner, UDEPT[assigner], created))


# ----------------------------------------------------------------------------- 8. 资源使用申请 / 解决方案
SOLUTIONS = {}


def gen_reslib():
    section('8. 解决方案库')
    for t in ['ts_solution_ref', 'ts_solution_rel', 'ts_solution']:
        LINES.append(f"delete from {t};")
    # 资源便捷申请种子已于 2026-12-13（F-7）移除：运营资源库只展示在架对象

    sol_topics = {
        'FIN': ['小微企业信贷风控数据解决方案', '供应链金融应收账款确权方案', '普惠金融客群画像方案'],
        'CUL': ['景区客流预测与智慧调度方案', '文旅消费数据洞察方案'],
        'MED': ['区域医疗健康数据协同方案', '医保基金智能监管数据方案'],
        'IND': ['工业园区碳排放核算方案', '煤矿安全监测数据融合方案', '装备预测性维护数据方案'],
        'GEO': ['城市数字孪生时空底座方案', '地质灾害监测预警数据方案'],
        'MET': ['农业保险气象指数数据方案', '新能源功率预测气象服务方案'],
        'LOG': ['多式联运数据贯通方案', '冷链物流全程溯源方案'],
    }
    for code in IND_CODES:
        sp = SPACES[code]
        SOLUTIONS[code] = []
        for j, name in enumerate(sol_topics[code]):
            t = days_ago(R.randint(5, 60))
            u = MANAGERS[(IND_CODES.index(code) + j) % 4]
            sid = IDS.next('sol', 101000)
            st = 'PUBLISHED' if j < 2 or code == 'IND' and j == 2 else 'DRAFT'
            if code == 'FIN' and j == 2:
                st = 'OFFLINE'
            ins('ts_solution', solution_id=sid, solution_no=biz_no('FA', t.date()), space_id=sp, solution_name=name, industry_code=code,
                scene_summary=f'针对{IND_NAME[code]}行业「{name[:-2]}」场景的痛点，整合空间内多源数据产品形成一体化方案。',
                approach=f'1. 数据接入：整合 {RESOURCES[code][0][1]}、{RESOURCES[code][1][1]} 等资源；\n2. 数据加工：清洗、标准化、特征工程；\n3. 模型/应用：{PRODUCTS[code][0][1]} 支撑业务决策；\n4. 安全合规：隐私计算 + 分级分类管控。',
                arch_oss_id=oss('arch'), case_desc=f'已在{pick(SUBJECTS["BUYER"])[1]}落地，{pick(["风险识别率提升 25%", "运营成本下降 18%", "决策时效提升 3 倍", "数据复用率提升 40%"])}。',
                publish_status=st, publish_time=t + timedelta(days=1) if st != 'DRAFT' else None, owner_user_id=u, owner_name=UNAME[u], owner_dept_id=UDEPT[u], del_flag='0', **audit(u, UDEPT[u], t))
            SOLUTIONS[code].append((sid, name, st))
            for k in range(2):
                ins('ts_solution_rel', rel_id=IDS.next('solrel', 101500), solution_id=sid, rel_type='PRODUCT', obj_id=PRODUCTS[code][k][0], obj_name=PRODUCTS[code][k][1], sort_no=k)
            ins('ts_solution_rel', rel_id=IDS.next('solrel', 101500), solution_id=sid, rel_type='RESOURCE', obj_id=RESOURCES[code][0][0], obj_name=RESOURCES[code][0][1], sort_no=2)


# ----------------------------------------------------------------------------- 9. 需求 / 需求上架 / 客户画像
DEMANDS = []  # (demand_id, demand_no, code, name, status, proposer_name, owner_user)
DEMAND_TOPICS = {
    'FIN': ['小微企业信贷风险评分数据服务', '供应链核心企业应收账款核验', '普惠金融目标客群画像', '反欺诈多头借贷查询', '绿色信贷企业碳排数据'],
    'CUL': ['景区节假日客流预测', '文旅消费券核销效果分析', '古建文物数字化档案采购', '酒店入住率区域对比数据'],
    'MED': ['慢病人群健康管理数据集', '医保控费异常检测模型', '药品流通追溯接口', '区域医疗资源分布分析'],
    'IND': ['园区碳排放核算数据服务', '煤矿设备预测性维护模型', '工业供应链交付准时率数据', '能耗对标分析报告', '装备工况数据接入'],
    'GEO': ['城市三维实景模型采购', '地下管线数据更新服务', '北斗高精度定位 API', '土地利用变更监测'],
    'MET': ['农业保险气象指数产品', '风电场功率预测气象服务', '历史气候统计数据集'],
    'LOG': ['货运车辆轨迹数据接入', '口岸通关时效看板数据', '冷链温控全程记录', '城市配送需求热力图'],
}


def gen_demand():
    section('9. 需求池 / 认领 / 跟进 / 匹配 / 需求超市')
    for t in ['ts_match_log', 'ts_demand_claim', 'ts_demand_follow', 'ts_demand_shelf', 'ts_demand']:
        LINES.append(f"delete from {t};")
    statuses = ['FOLLOWING', 'UNCLAIMED', 'FOLLOWING', 'CLOSED', 'DRAFT']
    for code in IND_CODES:
        sp = SPACES[code]
        for j, name in enumerate(DEMAND_TOPICS[code]):
            st = statuses[j % 5]
            t = days_ago(R.randint(1, 60))
            src = ['PORTAL', 'STAFF', 'PHASE1', 'PORTAL', 'STAFF'][j % 5]
            ptype = 'PARTNER' if j % 3 == 0 else 'CUSTOMER'
            proposer = PARTNERS[code][j % 5] if ptype == 'PARTNER' else pick(SUBJECTS['BUYER'])
            owner_dept = [201, 202][j % 2]
            claim_user = [1003, 1004][j % 2] if owner_dept == 201 else [1009, 1010][j % 2]
            claimed = st in ('FOLLOWING', 'CLOSED')
            did = IDS.next('demand', 110000)
            dno = biz_no('XQ', t.date())
            bmin = money(20000, 200000, 10000)
            fc = R.randint(1, 5) if claimed else 0
            ins('ts_demand', demand_id=did, demand_no=dno, space_id=sp, demand_source=src, phase1_id=None if src != 'PHASE1' else R.randint(1000, 9999),
                demand_name=name, proposer_type=ptype, proposer_id=proposer[0], proposer_name=proposer[1], industry_code=code,
                demand_type=['PURCHASE', 'PROCESS', 'CONSULT', 'INTEGRATE', 'OTHER'][j % 5], urgency=['HIGH', 'MEDIUM', 'URGENT', 'LOW', 'MEDIUM'][j % 5],
                expected_value=bmin * R.choice([3, 5, 8]), budget_min=bmin, budget_max=bmin * R.choice([2, 3]),
                description=f'{proposer[1]}希望获取{name}，用于{pick(["业务风控", "经营分析", "产品创新", "合规报送"])}，要求数据覆盖山西省 11 地市，更新频率不低于每月。',
                expected_date=(t + timedelta(days=R.randint(30, 90))).date(), owner_dept_id=owner_dept, owner_dept_name=DEPT_NAME[owner_dept],
                market_flag='1' if j % 2 == 0 and st != 'DRAFT' else '0', demand_status=st, claim_dept_id=owner_dept if claimed else None,
                claim_dept_name=DEPT_NAME[owner_dept] if claimed else None, claim_user_id=claim_user if claimed else None, claim_user_name=UNAME[claim_user] if claimed else None,
                claim_time=t + timedelta(hours=R.randint(3, 48)) if claimed else None, follow_count=fc, last_follow_time=days_ago(R.randint(0, 5)) if fc else None,
                clue_id=None, tags=pick(['风控,信贷', '客流,预测', '监管,合规', '双碳,能耗', '时空,底座', '气象,保险', '物流,供应链']),
                contact_name=pick(['张经理', '李主任', '王总监']), contact_phone=phone(), publish_user_id=1008 if src == 'PORTAL' else claim_user,
                publish_time=t if st != 'DRAFT' else None, close_reason='客户已通过线下采购完成' if st == 'CLOSED' else None, del_flag='0',
                **audit(1008 if src == 'PORTAL' else claim_user, 204 if src == 'PORTAL' else owner_dept, t))
            DEMANDS.append((did, dno, code, name, st, proposer[1], claim_user if claimed else None))
            if claimed:
                ins('ts_demand_claim', claim_id=IDS.next('dclaim', 111000), demand_id=did, claim_dept_id=owner_dept, claim_dept_name=DEPT_NAME[owner_dept], claim_user_id=claim_user,
                    claim_user_name=UNAME[claim_user], claim_time=t + timedelta(hours=R.randint(3, 48)), release_time=None, release_reason=None)
                for k in range(fc):
                    ft = t + timedelta(days=k * 3 + 1)
                    ftype = pick(['PHONE', 'VISIT', 'WECHAT', 'MEETING', 'EMAIL'])
                    ins('ts_demand_follow', follow_id=IDS.next('dfollow', 112000), demand_id=did, follow_type=ftype,
                        content=pick(['与客户确认数据范围与交付格式', '客户关注价格与更新频率', '已发送产品样例，待反馈', '安排技术对接会', '客户内部走采购流程中']),
                        next_time=ft + timedelta(days=R.randint(2, 7)) if k == fc - 1 and st == 'FOLLOWING' else None, follow_user_id=claim_user, follow_user_name=UNAME[claim_user],
                        follow_time=ft, create_time=ft)
                res = [{'objType': 'PRODUCT', 'objId': PRODUCTS[code][k][0], 'objName': PRODUCTS[code][k][1], 'score': round(0.95 - k * 0.12, 2),
                        'reasons': ['行业一致', '标签命中:' + name[:4]], 'source': 'SPACE'} for k in range(3)]
                res.append({'objType': 'SOLUTION', 'objId': SOLUTIONS[code][0][0], 'objName': SOLUTIONS[code][0][1], 'score': 0.71, 'reasons': ['方案场景匹配'], 'source': 'SPACE'})
                ins('ts_match_log', log_id=IDS.next('mlog', 113000), demand_id=did, match_type='AUTO', result_json=res, result_count=len(res), match_user_id=claim_user, match_time=t + timedelta(days=1))
                if j == 0:
                    ins('ts_solution_ref', ref_id=IDS.next('solref', 101800), solution_id=SOLUTIONS[code][0][0], demand_id=did, ref_user_id=claim_user, ref_time=t + timedelta(days=2))
            if st == 'UNCLAIMED':
                ins('ts_todo', todo_id=IDS.next('todo', 50000), space_id=sp, end_type='SPACE', todo_type='DEMAND_CLAIM', title=f'需求「{name}」待认领', biz_type='DEMAND', biz_id=did,
                    biz_no=dno, route_path='/space-admin/demand/pool', perms='ts:demand:claim', assignee_type='DEPT', assignee_id=str(owner_dept), submitter_id=1008,
                    priority='MEDIUM', status='PENDING', done_by=None, done_time=None, **audit(1008, 204, t))
            # 需求超市上架：market_flag=1 的需求
            if j % 2 == 0 and st != 'DRAFT':
                shelf_st = ['ON', 'AUDITING', 'ON', 'EXPIRED', 'OFF'][j % 5]
                aud = 'PENDING' if shelf_st == 'AUDITING' else 'APPROVED'
                sh = IDS.next('dshelf', 114000)
                ins('ts_demand_shelf', shelf_id=sh, space_id=sp, demand_id=did, sort_no=j, valid_until=dago(-30) if shelf_st != 'EXPIRED' else dago(3),
                    shelf_desc=f'{name}，欢迎空间内伙伴响应。', audit_status=aud, audit_user_id=1001 if aud == 'APPROVED' else None, audit_time=t + timedelta(hours=10) if aud == 'APPROVED' else None,
                    audit_remark='同意发布' if aud == 'APPROVED' else None, shelf_status=shelf_st, publish_time=t + timedelta(hours=10) if aud == 'APPROVED' else None,
                    off_time=days_ago(2) if shelf_st == 'OFF' else None, **audit(claim_user, owner_dept, t))
                if aud == 'PENDING':
                    ins('ts_todo', todo_id=IDS.next('todo', 50000), space_id=sp, end_type='SPACE', todo_type='DEMAND_SHELF', title=f'需求「{name}」发布到需求超市待审核', biz_type='DEMAND_SHELF',
                        biz_id=sh, biz_no=dno, route_path='/space-admin/shelf/audit', perms='ts:shelfAudit:demandApprove', assignee_type='ROLE', assignee_id='ts_admin',
                        submitter_id=claim_user, priority='LOW', status='PENDING', done_by=None, done_time=None, **audit(claim_user, owner_dept, t))

    section('9.1 客户画像')
    LINES.append("delete from ts_customer_profile;")
    order_by_buyer = {}
    for o in ORDERS:
        c, a = order_by_buyer.get(o[5], (0, 0))
        order_by_buyer[o[5]] = (c + 1, a + o[7])
    demand_by = {}
    for d in DEMANDS:
        demand_by[d[5]] = demand_by.get(d[5], 0) + 1
    for sid, name, _ in SUBJECTS['BUYER'] + [s for c in IND_CODES for s in SUBJECTS[c][:2]]:
        dc, da = order_by_buyer.get(name, (0, 0))
        nd = demand_by.get(name, 0)
        tag = 'HIGH_POTENTIAL' if nd >= 2 or da > 200000 else ('CHURN_RISK' if dc == 0 else 'STABLE')
        partner = next((p for c in IND_CODES for p in PARTNERS[c] if p[1] == name), None)
        ins('ts_customer_profile', profile_id=IDS.next('profile', 115000), customer_name=name, subject_id=sid, partner_id=partner[0] if partner else None,
            industry_code=pick(IND_CODES) if not partner else next(c for c in IND_CODES if partner in PARTNERS[c]),
            company_scale=pick(['大型', '中型', '小型']), type_preference=pick(['API', 'DATASET', 'REPORT', 'API,DATASET']), budget_range=pick(['10万以下', '10-50万', '50-100万', '100万以上']),
            activity_level=pick(['HIGH', 'MEDIUM', 'LOW']), profile_tag=tag, demand_count=nd, demand_amount=nd * money(50000, 200000, 10000), deal_count=dc, deal_amount=da,
            last_touch_time=days_ago(R.randint(0, 30)), last_touch_desc=pick(['电话回访', '需求沟通会', '产品试用反馈', '续约洽谈']),
            contacts_json=[{'name': pick(['张经理', '李主任', '王总监']), 'title': pick(['数据部经理', '信息中心主任', 'CTO']), 'phone': phone()}], refresh_time=days_ago(0, 2, 0))


# ----------------------------------------------------------------------------- 10. 知识库
def gen_knowledge():
    section('10. 知识库')
    LINES.append("delete from ts_knowledge;")
    items = [
        ('POLICY', '《山西省数据要素市场化配置改革行动方案》解读', '山西省政府办公厅', '1'), ('POLICY', '《数据资产入表实务指引（2026 版）》', '财政部', '0'),
        ('POLICY', '《太原市公共数据授权运营管理办法》', '太原市人民政府', '0'), ('INDUSTRY', '金融行业数据要素流通典型模式分析', '运营部研究组', '1'),
        ('INDUSTRY', '文旅客流数据产品化路径', '文旅空间运营组', '0'), ('INDUSTRY', '工业数据空间建设白皮书摘要', '中国信通院', '0'),
        ('CASE', '某城商行小微信贷风控数据应用案例', '金融空间', '1'), ('CASE', '平遥古城客流预测项目复盘', '文旅空间', '0'), ('CASE', '园区碳排放核算数据服务落地纪实', '工业能源空间', '0'),
        ('WIKI', '可信数据空间二期产品手册', '产品部', '1'), ('WIKI', '业务术语表：数据资源 / 数据产品 / 数据资产', '产品部', '0'),
        ('GUIDE', '客户经理需求认领与跟进 SOP', '客户经理一部', '1'), ('GUIDE', '上架申请材料准备清单', '数据运营部', '0'), ('GUIDE', '生态伙伴入驻审核要点', '生态运营部', '0'),
        ('SUPPORT', '隐私计算平台接入指南', '技术部', '0'), ('SUPPORT', '数据交付标准格式规范 v2', '技术部', '0'),
        ('NEWS', '国家数据局：加快培育全国一体化数据市场', '国家数据局', '0'), ('NEWS', '山西数据交易额同比增长 68%', '山西日报', '0'), ('NEWS', '太原可信数据空间入选国家试点', '太原日报', '1'),
        ('TRAINING', '数据要素基础知识培训（第 1 期）', '培训中心', '0'), ('TRAINING', '客户画像与商机挖掘实战', '培训中心', '0'),
        ('MARKETING', '可信数据空间宣传册（2026 Q4）', '市场部', '0'), ('MARKETING', '行业解决方案一页纸合集', '市场部', '0'),
    ]
    for j, (col, title, src, top) in enumerate(items):
        t = days_ago(R.randint(1, 80))
        u = pick(ADMINS + [1012])
        ins('ts_knowledge', knowledge_id=IDS.next('kb', 116000), column_code=col, title=title, summary=f'{title}。本文梳理核心要点与对业务的影响，供内部学习参考。',
            content=f'<h2>{title}</h2><p>一、背景</p><p>{title}发布于近期，围绕数据要素市场化配置、数据资产化与可信流通提出明确要求。</p><p>二、核心要点</p><ul><li>明确数据产权结构性分置</li><li>推动公共数据授权运营</li><li>加强数据安全与合规治理</li></ul><p>三、对业务的启示</p><p>建议各空间结合行业特点，加快数据产品化与场景落地。</p>',
            source=src, effective_date=t.date(), tags=pick(['政策,解读', '案例,复盘', '培训,基础', '规范,指南', '行业,趋势']), top_flag=top, attachment_count=1 if j % 3 == 0 else 0,
            read_count=R.randint(10, 800), publish_status='PUBLISHED' if j != 22 else 'DRAFT', del_flag='0', **audit(u, UDEPT[u], t))
        if j % 3 == 0:
            ins('ts_attachment', attachment_id=IDS.next('att', 30000), biz_type='KNOWLEDGE', biz_id=IDS.c['kb'], biz_field='file', oss_id=oss('policy'),
                file_name=f'{title[:12]}.pdf', file_size=R.randint(200000, 5000000), file_suffix='.pdf', sort_no=0, **audit(u, UDEPT[u], t))


# ----------------------------------------------------------------------------- 11. 线索 / 商机 / 项目
CLUES = []
OPPS = []


def gen_crm():
    section('11. 线索 / 商机 / 项目')
    for t in ['ts_project_acceptance', 'ts_project_minutes', 'ts_project_weekly', 'ts_project_deliverable', 'ts_project_milestone', 'ts_project_member', 'ts_project',
              'ts_opportunity_stage_log', 'ts_opportunity_member', 'ts_opportunity', 'ts_clue_follow', 'ts_clue']:
        LINES.append(f"delete from {t};")
    clue_status = ['PENDING', 'FOLLOWING', 'FOLLOWING', 'CONVERTED', 'CONVERTED', 'INVALID']
    n = 0
    for code in IND_CODES:
        for j in range(4 if code not in ('FIN', 'IND') else 6):
            st = clue_status[n % 6]
            n += 1
            t = days_ago(R.randint(5, 70))
            owner = MANAGERS[n % 4]
            cust = pick(SUBJECTS['BUYER'] + SUBJECTS[code][2:])[1]
            src = ['PARTNER', 'WEBSITE', 'EXPO', 'PHONE', 'REFERRAL', 'OTHER'][j % 6]
            ref = PARTNERS[code][j % 5] if src == 'PARTNER' else None
            topic = DEMAND_TOPICS[code][j % len(DEMAND_TOPICS[code])]
            cid = IDS.next('clue', 120000)
            cno = biz_no('XS', t.date())
            fc = 0 if st == 'PENDING' else R.randint(1, 4)
            demand = next((d for d in DEMANDS if d[2] == code and d[3] == topic), None)
            ins('ts_clue', clue_id=cid, clue_no=cno, clue_name=f'{cust}-{topic}', customer_name=cust, clue_source=src, referrer_partner_id=ref[0] if ref else None,
                referrer_partner_name=ref[1] if ref else None, industry_code=code, contact_name=pick(['张经理', '李主任', '王总监', '赵总']), contact_title=pick(['数据部经理', '信息中心主任', 'CTO', '副总经理']),
                contact_phone=phone(), intention=pick(['高', '中', '低']), budget=money(50000, 800000, 10000), expected_deal_date=(t + timedelta(days=R.randint(30, 120))).date(),
                owner_user_id=owner, owner_name=UNAME[owner], owner_dept_id=UDEPT[owner], clue_level=['A', 'B', 'C'][j % 3], clue_status=st, follow_count=fc,
                last_follow_time=days_ago(R.randint(0, 6)) if fc else None, next_follow_time=days_ago(-R.randint(1, 5)) if st == 'FOLLOWING' else (days_ago(R.randint(1, 3)) if st == 'PENDING' else None),
                demand_id=demand[0] if demand else None, opportunity_id=None, invalid_reason='客户预算取消' if st == 'INVALID' else None, del_flag='0', **audit(owner, UDEPT[owner], t))
            CLUES.append((cid, cno, code, cust, topic, st, owner, t, demand))
            for k in range(fc):
                ft = t + timedelta(days=k * 4 + 1)
                ins('ts_clue_follow', follow_id=IDS.next('cfollow', 121000), clue_id=cid, follow_type=pick(['PHONE', 'VISIT', 'WECHAT', 'MEETING']),
                    content=pick(['初步沟通，客户有明确预算', '上门拜访，演示产品样例', '客户要求提供方案与报价', '对接客户技术团队', '客户内部评审中']),
                    next_follow_time=ft + timedelta(days=R.randint(3, 7)), follow_user_id=owner, follow_user_name=UNAME[owner], follow_time=ft)
            if st == 'PENDING' and (days_ago(0) - t).days > 3:
                ins('ts_todo', todo_id=IDS.next('todo', 50000), space_id=SPACES[code], end_type='SPACE', todo_type='CLUE_FOLLOW', title=f'线索「{cust}」超 3 天未跟进', biz_type='CLUE', biz_id=cid,
                    biz_no=cno, route_path='/space-admin/crm/clue', perms='ts:clue:follow', assignee_type='USER', assignee_id=str(owner), submitter_id=None,
                    priority='HIGH', status='PENDING', done_by=None, done_time=None, **audit(1, 103, days_ago(1)))

    # 商机：已转化线索 → 商机；另加若干直接创建的商机覆盖全部阶段
    stages = ['CONTACT', 'CONFIRM', 'QUOTE', 'NEGOTIATE', 'WON', 'LOST', 'WON', 'QUOTE', 'NEGOTIATE', 'WON']
    rate = {'CONTACT': 20, 'CONFIRM': 40, 'QUOTE': 60, 'NEGOTIATE': 80, 'WON': 100, 'LOST': 0}
    converted = [c for c in CLUES if c[5] == 'CONVERTED']
    finished_orders = [o for o in ORDERS if o[8] == 'FINISHED']
    k = 0
    for cid, cno, code, cust, topic, cst, owner, t, demand in converted + [(None,) * 9] * 8:
        if cid is None:
            code = IND_CODES[k % 7]
            cust = pick(SUBJECTS['BUYER'])[1]
            topic = DEMAND_TOPICS[code][k % len(DEMAND_TOPICS[code])]
            owner = MANAGERS[k % 4]
            t = days_ago(R.randint(10, 80))
            demand = None
        stage = stages[k % len(stages)]
        k += 1
        oid = IDS.next('opp', 122000)
        ono = biz_no('SJ', t.date())
        amt = money(80000, 1200000, 10000)
        order = pick(finished_orders) if stage == 'WON' else None
        sign_date = (t + timedelta(days=R.randint(20, 50))).date() if stage == 'WON' else None
        ins('ts_opportunity', opportunity_id=oid, opportunity_no=ono, opportunity_name=f'{cust}-{topic}项目', clue_id=cid, demand_id=demand[0] if demand else None, customer_name=cust,
            industry_code=code, stage=stage, win_rate=rate[stage], expected_amount=amt, weighted_amount=round(amt * rate[stage] / 100, 2),
            expected_sign_date=(t + timedelta(days=R.randint(30, 90))).date(), competitors=pick(['无', '某头部云厂商', '本地系统集成商', '省外数据公司']),
            decision_maker=pick(['王总', '李主任', '赵总监']), decision_title=pick(['分管副总', '信息中心主任', '数据部总监']), product_ids=','.join(str(p[0]) for p in PRODUCTS[code][:2]),
            owner_user_id=owner, owner_name=UNAME[owner], owner_dept_id=UDEPT[owner], order_no=order[1] if order else None, order_id=order[0] if order else None,
            lose_reason=pick(['PRICE', 'COMPETITOR', 'BUDGET_CANCEL', 'MISMATCH']) if stage == 'LOST' else None, lose_desc='客户选择了价格更低的竞品方案' if stage == 'LOST' else None,
            sign_amount=amt if stage == 'WON' else None, sign_date=sign_date, last_push_time=days_ago(R.randint(0, 10)), del_flag='0', **audit(owner, UDEPT[owner], t))
        OPPS.append((oid, ono, code, cust, topic, stage, owner, amt, order, sign_date, t))
        if cid:
            LINES.append(f"update ts_clue set opportunity_id = {oid} where clue_id = {cid};")
        ins('ts_opportunity_member', id=IDS.next('oppm', 123000), opportunity_id=oid, user_id=owner, user_name=UNAME[owner], member_role='OWNER')
        assist = pick([u for u in MANAGERS if u != owner])
        ins('ts_opportunity_member', id=IDS.next('oppm', 123000), opportunity_id=oid, user_id=assist, user_name=UNAME[assist], member_role='ASSIST')
        order_stages = ['CONTACT', 'CONFIRM', 'QUOTE', 'NEGOTIATE']
        path = order_stages[:order_stages.index(stage) + 1] if stage in order_stages else order_stages + [stage]
        prev = None
        for i, s in enumerate(path):
            ins('ts_opportunity_stage_log', log_id=IDS.next('oppl', 124000), opportunity_id=oid, from_stage=prev, to_stage=s, amount_before=amt if prev else None, amount_after=amt,
                description={'CONTACT': '创建商机，完成初步接触', 'CONFIRM': '需求范围与交付方式确认', 'QUOTE': '提交方案与报价', 'NEGOTIATE': '商务条款谈判', 'WON': '签约赢单', 'LOST': '输单'}[s],
                operator_id=owner, operator_name=UNAME[owner], operate_time=t + timedelta(days=i * 7))
            prev = s

    # 项目：赢单商机 → 项目，覆盖各状态
    pstat = ['IN_PROGRESS', 'PENDING', 'DELAYED', 'DELIVERED', 'CLOSED', 'IN_PROGRESS', 'TERMINATED']
    won = [o for o in OPPS if o[5] == 'WON']
    for k, (oid, ono, code, cust, topic, stage, owner, amt, order, sign_date, t) in enumerate(won):
        st = pstat[k % len(pstat)]
        pid = IDS.next('proj', 125000)
        start = sign_date + timedelta(days=5)
        end = start + timedelta(days=R.randint(45, 120))
        total = 4
        done = {'PENDING': 0, 'IN_PROGRESS': 2, 'DELAYED': 2, 'DELIVERED': 4, 'CLOSED': 4, 'TERMINATED': 1}[st]
        progress = {'PENDING': 0, 'IN_PROGRESS': 50, 'DELAYED': 45, 'DELIVERED': 100, 'CLOSED': 100, 'TERMINATED': 25}[st]
        ins('ts_project', project_id=pid, project_no=biz_no('XM', sign_date), project_name=f'{cust}{topic}交付项目', opportunity_id=oid, order_id=order[0], order_no=order[1], customer_name=cust,
            sign_amount=amt, owner_user_id=owner, owner_name=UNAME[owner], owner_dept_id=UDEPT[owner], plan_start_date=start, plan_end_date=end if st != 'DELAYED' else dago(5),
            actual_end_date=end if st in ('DELIVERED', 'CLOSED') else None, delivery_content=f'1. {PRODUCTS[code][0][1]} 接入与配置；2. 数据交付与验证；3. 培训与运维支持。',
            project_status=st, progress=progress, risk_flag='1' if st == 'DELAYED' else '0', risk_desc='客户侧环境未就绪导致联调延期' if st == 'DELAYED' else None,
            milestone_total=total, milestone_done=done, acceptance_status={'DELIVERED': 'PASS', 'CLOSED': 'PASS'}.get(st), close_desc='项目验收通过并完成结项归档' if st == 'CLOSED' else ('客户业务调整，项目终止' if st == 'TERMINATED' else None),
            close_time=days_ago(R.randint(1, 10)) if st in ('CLOSED', 'TERMINATED') else None, del_flag='0', **audit(owner, UDEPT[owner], datetime.combine(sign_date, datetime.min.time()) + timedelta(hours=10)))
        ins('ts_project_member', id=IDS.next('pm', 126000), project_id=pid, user_id=owner, user_name=UNAME[owner], role_name='项目经理')
        ins('ts_project_member', id=IDS.next('pm', 126000), project_id=pid, user_id=1012, user_name='冯婷', role_name='数据工程师')
        ins('ts_project_member', id=IDS.next('pm', 126000), project_id=pid, user_id=1002, user_name='王芳', role_name='运营支持')
        for i, mname in enumerate(['项目启动与需求确认', '数据接入与加工', '联调测试与试运行', '交付验收']):
            pd = start + timedelta(days=int((end - start).days * (i + 1) / 4))
            ins('ts_project_milestone', milestone_id=IDS.next('pms', 127000), project_id=pid, milestone_name=mname, plan_date=pd, owner_user_id=owner if i != 1 else 1012,
                owner_name=UNAME[owner] if i != 1 else '冯婷', done_flag='1' if i < done else '0', done_date=pd - timedelta(days=R.randint(0, 3)) if i < done else None, sort_no=i)
        if st != 'PENDING':
            for w in range(min(3, max(1, done + 1))):
                wd = datetime.combine(start, datetime.min.time()) + timedelta(weeks=w, days=4, hours=17)
                ins('ts_project_weekly', weekly_id=IDS.next('pw', 128000), project_id=pid, year_week=wd.strftime('%Y%W'), progress=min(progress, (w + 1) * 20),
                    done_content=pick(['完成数据源对接与字段映射', '完成样例数据交付并通过客户验证', '完成 API 联调与性能测试']), next_plan=pick(['启动全量数据加工', '安排客户培训', '准备验收材料']),
                    risk_issue='客户测试环境未就绪' if st == 'DELAYED' and w == 2 else None, report_user_id=owner, report_user_name=UNAME[owner], report_time=wd)
            mt = datetime.combine(start, datetime.min.time()) + timedelta(hours=14)
            ins('ts_project_minutes', minutes_id=IDS.next('pmin', 129000), project_id=pid, title='项目启动会纪要', content='1. 明确项目范围与交付物；2. 确认双方对接人；3. 约定周报机制。',
                attendees=f'{UNAME[owner]},冯婷,客户方王总', meeting_time=mt, record_user_id=owner, record_user_name=UNAME[owner], create_time=mt)
        if st in ('DELIVERED', 'CLOSED'):
            ins('ts_project_deliverable', deliverable_id=IDS.next('pdel', 130000), project_id=pid, deliverable_type='DELIVERABLE', title='数据交付包 v1.0', oss_id=oss('deliverable'),
                description='全量数据交付包及接口文档', upload_user_id=1012, upload_time=datetime.combine(end, datetime.min.time()) - timedelta(days=3, hours=-10))
            ins('ts_project_deliverable', deliverable_id=IDS.next('pdel', 130000), project_id=pid, deliverable_type='ACCEPTANCE', title='项目验收单（已签章）', oss_id=oss('report'),
                description=None, upload_user_id=owner, upload_time=datetime.combine(end, datetime.min.time()) + timedelta(hours=11))
            ins('ts_project_acceptance', acceptance_id=IDS.next('pacc', 131000), project_id=pid, acceptance_type='ACCEPT', initiate_user_id=owner,
                initiate_time=datetime.combine(end, datetime.min.time()) + timedelta(hours=9), result='PASS', opinion='交付物齐全，验收通过', confirm_user_id=1005, confirm_time=datetime.combine(end, datetime.min.time()) + timedelta(hours=16))
        if st == 'CLOSED':
            ins('ts_project_deliverable', deliverable_id=IDS.next('pdel', 130000), project_id=pid, deliverable_type='CLOSE', title='项目结项报告', oss_id=oss('report'),
                description=None, upload_user_id=owner, upload_time=days_ago(3))
            ins('ts_project_acceptance', acceptance_id=IDS.next('pacc', 131000), project_id=pid, acceptance_type='CLOSE', initiate_user_id=owner, initiate_time=days_ago(3),
                result='PASS', opinion='同意结项', confirm_user_id=1005, confirm_time=days_ago(2))
        if st == 'DELAYED':
            ins('ts_todo', todo_id=IDS.next('todo', 50000), space_id=SPACES[code], end_type='SPACE', todo_type='PROJECT_RISK', title=f'项目「{cust}{topic}」已延期，请更新计划', biz_type='PROJECT',
                biz_id=pid, biz_no=None, route_path='/space-admin/crm/project', perms='ts:project:edit', assignee_type='USER', assignee_id=str(owner), submitter_id=None,
                priority='HIGH', status='PENDING', done_by=None, done_time=None, **audit(1, 103, days_ago(1)))


# ----------------------------------------------------------------------------- 12. 统计 / 报表
def gen_stat():
    section('12. 经营统计日表 / 维度日表（近 120 天，由订单/需求/伙伴数据聚合 + 访问量模拟）')
    for t in ['ts_stat_dim_daily', 'ts_stat_daily']:
        LINES.append(f"delete from {t};")
    # 聚合订单
    agg = {}
    for oid, ono, code, pid, pname, bname, bid, amt, st, ot, city in ORDERS:
        if st in ('CREATED', 'CLOSED'):
            continue
        k = (ot.date(), code)
        c, a = agg.get(k, (0, 0))
        agg[k] = (c + 1, a + amt)
    shelf_res = {c: 4 for c in IND_CODES}
    shelf_prd = {c: 4 for c in IND_CODES}
    for n in range(120, -1, -1):
        d = dago(n)
        for code in IND_CODES:
            c, a = agg.get((d, code), (0, 0))
            weekday = d.weekday() < 5
            base_visit = {'FIN': 320, 'CUL': 260, 'MED': 200, 'IND': 280, 'GEO': 150, 'MET': 110, 'LOG': 170}[code]
            visit = int(base_visit * (1.0 if weekday else 0.55) * R.uniform(0.75, 1.3) * (1 + (120 - n) / 240))
            ins('ts_stat_daily', stat_date=d, space_id=SPACES[code], industry_code=code, region_city='太原市', order_count=c, order_amount=a,
                active_users=int(visit * R.uniform(0.08, 0.15)), new_demands=1 if R.random() < 0.12 else 0, new_partners=1 if R.random() < 0.05 else 0,
                new_solutions=1 if R.random() < 0.03 else 0, shelf_resources=shelf_res[code] + (0 if n > 30 else 0), shelf_products=shelf_prd[code], visit_count=visit, update_time=days_ago(n, 1, 0))
    # 维度日表：仅对有订单的日期写 INDUSTRY / REGION / PRODUCT / PARTNER
    dim = {}
    for oid, ono, code, pid, pname, bname, bid, amt, st, ot, city in ORDERS:
        if st in ('CREATED', 'CLOSED'):
            continue
        d = ot.date()
        for dt, dv, dn in [('INDUSTRY', code, IND_NAME[code]), ('REGION', city, city), ('PRODUCT', str(pid), pname),
                           ('PARTNER', str(PARTNERS[code][0][0]), PARTNERS[code][0][1])]:
            k = (d, code, dt, dv)
            c, a, n = dim.get(k, (0, 0, dn))
            dim[k] = (c + 1, a + amt, dn)
    for (d, code, dt, dv), (c, a, dn) in sorted(dim.items()):
        ins('ts_stat_dim_daily', stat_date=d, space_id=SPACES[code], dim_type=dt, dim_value=dv, dim_name=dn, order_count=c, order_amount=a,
            demand_count=R.randint(0, 2) if dt == 'INDUSTRY' else 0, partner_count=1 if dt == 'PARTNER' else 0, update_time=days_ago(0, 1, 0))


def gen_report():
    section('13. 报表任务 / 报表 / 章节')
    for t in ['ts_report_section', 'ts_report', 'ts_report_task']:
        LINES.append(f"delete from {t};")
    sections = [('summary', '经营概览'), ('trade', '交易分析'), ('demand', '需求分析'), ('partner', '生态伙伴'), ('region', '区域分布'), ('suggest', '运营建议')]
    tasks = [
        ('MONTHLY', '2026-11', 'ALL', None, 'PDF', 'SUCCESS'), ('MONTHLY', '2026-10', 'ALL', None, 'PDF', 'SUCCESS'),
        ('MONTHLY', '2026-11', 'SPACE', 'FIN', 'WORD', 'SUCCESS'), ('WEEKLY', '2026-W49', 'ALL', None, 'PDF', 'SUCCESS'),
        ('QUARTERLY', '2026-Q3', 'ALL', None, 'PDF', 'SUCCESS'), ('MONTHLY', '2026-11', 'SPACE', 'IND', 'PDF', 'FAILED'),
        ('WEEKLY', '2026-W50', 'ALL', None, 'PDF', 'RUNNING'), ('MONTHLY', '2026-11', 'SPACE', 'CUL', 'PDF', 'QUEUED'),
    ]
    for j, (tpl, period, scope, code, fmt, st) in enumerate(tasks):
        t = days_ago(R.randint(0, 25) if st == 'SUCCESS' else R.randint(0, 1))
        tid = IDS.next('rtask', 140000)
        title = f'{"全部空间" if scope == "ALL" else IND_NAME[code] + "空间"}{ {"MONTHLY": "运营月报", "WEEKLY": "运营周报", "QUARTERLY": "运营季报"}[tpl]}（{period}）'
        rid = IDS.next('report', 141000) if st == 'SUCCESS' else None
        ins('ts_report_task', task_id=tid, task_no=biz_no('BG', t.date()), template_code=tpl, period_value=period, space_scope=scope, space_id=SPACES[code] if code else None,
            sections=','.join(s[0] for s in sections), export_format=fmt, report_title=title, notify_user_ids='1001,1005', task_status=st,
            progress={'SUCCESS': 100, 'FAILED': 60, 'RUNNING': 45, 'QUEUED': 0}[st], fail_reason='图表渲染超时，请重试' if st == 'FAILED' else None, retry_count=1 if st == 'FAILED' else 0,
            report_id=rid, start_time=t if st != 'QUEUED' else None, end_time=t + timedelta(minutes=3) if st in ('SUCCESS', 'FAILED') else None, **audit(1001, 200, t))
        if rid:
            total_amt = sum(o[7] for o in ORDERS if o[8] == 'FINISHED' and (code is None or o[2] == code))
            cnt = sum(1 for o in ORDERS if o[8] == 'FINISHED' and (code is None or o[2] == code))
            ins('ts_report', report_id=rid, task_id=tid, report_title=title, template_code=tpl, period_value=period, space_scope=scope, space_id=SPACES[code] if code else None,
                export_format=fmt, oss_id=oss('report'), file_size=R.randint(800000, 6000000), page_count=R.randint(8, 24),
                structure_json=[{'code': s[0], 'title': s[1]} for s in sections], generate_user_id=1001, generate_user_name='李明', generate_time=t + timedelta(minutes=3), del_flag='0')
            for k, (sc, sn) in enumerate(sections):
                metrics = {'orderCount': cnt, 'orderAmount': total_amt, 'activePartners': sum(len(PARTNERS[c]) for c in (IND_CODES if code is None else [code])),
                           'newDemands': sum(1 for d in DEMANDS if code is None or d[2] == code)} if sc == 'summary' else None
                chart = {'type': 'line', 'x': [f'W{i}' for i in range(1, 5)], 'series': [{'name': '交易额', 'data': [money(50000, 400000) for _ in range(4)]}]} if sc in ('trade', 'demand') else (
                    {'type': 'pie', 'data': [{'name': c, 'value': R.randint(5, 40)} for c in CITIES[:6]]} if sc == 'region' else None)
                ins('ts_report_section', section_id=IDS.next('rsec', 142000), report_id=rid, section_code=sc, title=sn, sort_no=k,
                    content_html=f'<h3>{sn}</h3><p>本期{sn}：累计成交 {cnt} 单、金额 {total_amt:,} 元，环比{pick(["上升 12%", "上升 5%", "持平", "下降 3%"])}。</p>', chart_json=chart, metrics_json=metrics)


# ----------------------------------------------------------------------------- 14. 门户评价 / 咨询 / 访问日志 / 敏感访问日志
def gen_portal():
    section('14. 门户评价 / 咨询 / 访问日志 / 敏感访问日志')
    for t in ['ts_portal_review', 'ts_portal_consult', 'ts_visit_log', 'ts_sensitive_view_log']:
        LINES.append(f"delete from {t};")
    finished = [o for o in ORDERS if o[8] == 'FINISHED']
    for o in R.sample(finished, min(60, len(finished))):
        oid, ono, code, pid, pname, bname, bid, amt, st, ot, city = o
        ins('ts_portal_review', review_id=IDS.next('review', 150000), space_id=SPACES[code], product_id=pid, order_id=oid, reviewer_name=bname[:6] + '***', reviewer_user_id=None,
            score=R.choice([5, 5, 5, 4, 4, 3]), content=pick(['数据质量高，更新及时', '接口稳定，文档清晰', '交付速度快，服务专业', '覆盖范围符合预期', '性价比不错，会继续订阅']),
            review_time=ot + timedelta(days=R.randint(3, 15)), status='0')
    for code in IND_CODES:
        for j in range(4):
            obj = [('PRODUCT', PRODUCTS[code][j][0], PRODUCTS[code][j][1]), ('DEMAND', DEMANDS[IND_CODES.index(code) * 3][0], DEMANDS[IND_CODES.index(code) * 3][3]),
                   ('RESOURCE', RESOURCES[code][j][0], RESOURCES[code][j][1]), ('PARTNER', PARTNERS[code][j][0], PARTNERS[code][j][1])][j]
            replied = j % 2 == 0
            t = days_ago(R.randint(0, 15))
            ins('ts_portal_consult', consult_id=IDS.next('consult', 151000), space_id=SPACES[code], obj_type=obj[0], obj_id=obj[1], obj_name=obj[2], consult_user_id=1008,
                consult_name=pick(['刘先生', '陈女士', '王经理', '李总']), consult_phone=phone(), content=pick(['请问该数据是否支持按地市订阅？', '想了解合作模式与报价。', '是否提供试用样例？', '数据更新频率如何？']),
                reply_content='您好，已安排客户经理与您联系，详细方案将于 1 个工作日内发送。' if replied else None, reply_time=t + timedelta(hours=5) if replied else None,
                status='1' if replied else '0', create_time=t)
    # 访问日志 ~ 1500 条
    objs = [('PRODUCT', p[0], c) for c in IND_CODES for p in PRODUCTS[c][:5]] + [('RESOURCE', r[0], c) for c in IND_CODES for r in RESOURCES[c][:5]] + \
           [('SOLUTION', s[0], c) for c in IND_CODES for s in SOLUTIONS[c]] + [('PARTNER', p[0], c) for c in IND_CODES for p in PARTNERS[c]] + \
           [('DEMAND', d[0], d[2]) for d in DEMANDS if d[4] != 'DRAFT'] + [('KNOWLEDGE', 116001 + i, None) for i in range(23)]
    for n in range(1500):
        ot, oid, code = pick(objs)
        d = int(abs(R.gauss(0, 1)) * 30) % 90
        ins('ts_visit_log', visit_id=IDS.next('visit', 160000), obj_type=ot, obj_id=oid, space_id=SPACES[code] if code else None, user_id=pick([None, None, 1008, 1003, 1004, 1006, 1007]),
            visit_ip=f'{R.randint(1, 223)}.{R.randint(0, 255)}.{R.randint(0, 255)}.{R.randint(1, 254)}', visit_time=days_ago(d))
    for n in range(40):
        code = pick(IND_CODES)
        u = pick(MANAGERS + ADMINS)
        ins('ts_sensitive_view_log', log_id=IDS.next('slog', 170000), action=pick(['VIEW', 'VIEW', 'EXPORT']), obj_type=pick(['RESOURCE', 'PARTNER', 'CLUE']),
            obj_id=pick([RESOURCES[code][2][0], PARTNERS[code][0][0]]), field_name=pick(['contact_phone', 'credit_code', 'legal_person', 'sample_json']), space_id=SPACES[code],
            user_id=u, user_name=UNAME[u], view_ip=f'10.0.{R.randint(0, 20)}.{R.randint(2, 250)}', view_time=days_ago(R.randint(0, 30)), remark=None)


# ----------------------------------------------------------------------------- 15. 序列回填 / 待办已办样例
def gen_news():
    """子空间新闻（F-3 / 阶段 C.5）：每空间 5 条 —— 3 条已发布（1 条置顶）、1 条草稿、1 条已下线；正文为简单富文本"""
    section('14b. 子空间新闻 ts_space_news')
    LINES.append("delete from ts_space_news;")
    topics = ['{n}可信数据空间正式上线运营', '{n}领域首批数据产品完成合规上架', '{n}数据要素创新应用案例征集启动',
              '{n}空间生态伙伴交流会顺利召开', '关于{n}空间数据产品定价规则的说明']
    for code in IND_CODES:
        sp = SPACES[code]; n = IND_NAME[code]
        for j, tp in enumerate(topics):
            st = ['PUBLISHED', 'PUBLISHED', 'PUBLISHED', 'DRAFT', 'OFFLINE'][j]
            t = days_ago(3 + j * 4, h=9)
            title = tp.format(n=n)
            ins('ts_space_news', news_id=IDS.next('news', 160000), space_id=sp, title=title,
                summary=f'{title}。本空间持续推进数据要素可信流通，欢迎生态伙伴关注与参与。',
                cover_oss_id=None,
                content=f'<p><strong>{title}</strong></p><p>山西（太原）可信数据空间 · {n}空间近期动态：围绕{n}行业数据要素流通场景，'
                        f'空间运营方联合生态伙伴持续完善数据产品目录、上架审核与交易撮合机制。</p><p>后续将陆续发布更多{n}领域数据产品与场景解决方案，敬请关注。</p>',
                source='空间运营中心', author='李明', publish_time=t if st != 'DRAFT' else None,
                top_flag='1' if j == 0 else '0', read_count=R.randint(20, 600) if st != 'DRAFT' else 0,
                publish_status=st, del_flag='0', **audit(1001, 200, t))


def gen_seq_and_done_todo():
    section('15. 业务编号序列回填（与 BizNoService 规则一致）')
    LINES.append("delete from ts_seq;")
    for (prefix, day), v in sorted(SEQ.items()):
        ins('ts_seq', seq_key=prefix, seq_date=day, seq_value=v, update_time=NOW)
    for code, v in sorted(PARTNER_SEQ.items()):
        ins('ts_seq', seq_key=f'HB-{code}', seq_date='ALL', seq_value=v, update_time=NOW)

    section('15.1 已办待办样例')
    for j in range(12):
        code = IND_CODES[j % 7]
        t = days_ago(R.randint(5, 40))
        u = pick(ADMINS)
        ins('ts_todo', todo_id=IDS.next('todo', 50000), space_id=SPACES[code], end_type='SPACE' if j % 2 == 0 else 'ECO', todo_type=pick(['SHELF_APPLY', 'PARTNER_APPLY', 'DEMAND_SHELF']),
            title=f'{IND_NAME[code]}空间历史审批事项 #{j + 1}', biz_type='SHELF_APPLY', biz_id=80001 + j, biz_no=None, route_path='/space-admin/shelf/audit', perms='ts:shelfAudit:approve',
            assignee_type='ROLE', assignee_id='ts_admin', submitter_id=pick(MANAGERS), priority='MEDIUM', status='DONE', done_by=u, done_time=t + timedelta(hours=R.randint(2, 30)), **audit(u, 200, t))


# ----------------------------------------------------------------------------- main
def main():
    LINES.append('-- ============================================================================')
    LINES.append('-- 山西（太原）可信数据空间 · 二期 — 全量测试数据（06_seed.sql）')
    LINES.append('-- 由 gen/gen_seed.py 生成，请勿手工修改；重新生成：python3 gen/gen_seed.py')
    LINES.append(f'-- 生成时间：{NOW}  随机种子：20261211  基准日期：{TODAY}')
    LINES.append('-- 依赖：01~05 已执行。可重复执行（先 delete 再 insert）。测试账号密码统一 admin123。')
    LINES.append('-- ============================================================================')
    LINES.append('begin;')
    gen_base()
    gen_space()
    gen_p1()
    gen_shelf()
    gen_partner()
    gen_capability()
    gen_message()
    gen_task()
    gen_reslib()
    gen_demand()
    gen_knowledge()
    gen_crm()
    gen_stat()
    gen_report()
    gen_portal()
    gen_news()
    gen_seq_and_done_todo()
    LINES.append('')
    LINES.append('commit;')
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('\n'.join(LINES) + '\n')
    total = 0
    for t in sorted(COUNTS):
        print(f'{t:32s} {COUNTS[t]:6d}')
        total += COUNTS[t]
    print(f'{"TOTAL":32s} {total:6d}  tables={len(COUNTS)}  -> {os.path.abspath(OUT)}')


if __name__ == '__main__':
    main()
