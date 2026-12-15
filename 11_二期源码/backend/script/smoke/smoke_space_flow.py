#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — 后端冒烟测试（黄金样板：子空间申请 → 审批 → 生效）

用途：
  在不依赖前端的情况下验证后端已正确启动，并跑通 P02/P03 核心链路：
    1. 验证码 + RSA/AES 加密登录（与前端 utils/request.ts 完全一致的加密方式）
    2. 行业模板 / 子空间列表 / 待办查询
    3. 客户经理提交创建申请 → 管理员审批通过 → 空间生效 + 门户配置 + 成员 + 待办办结
    4. 驳回 / 撤回 分支
  供阶段 0 自检与 Worker 联调前环境确认使用。

依赖：python3 + cryptography + requests（沙盒已装）；Redis 可用 redis-cli 读取验证码（dev 环境）。
用法：python3 smoke_space_flow.py [--base http://localhost:8080] [--redis-pwd CHANGE_ME_PASSWORD]
注意：脚本会新增 3 条申请 + 1 个空间（编码 SMK*/SMR*/SMW*），如需还原执行 06_seed.sql 即可。

版本：v2.0.0-m0   创建：AI研发   日期：2026-12-11
"""
import argparse
import base64
import json
import os
import random
import string
import subprocess
import sys

import requests
from cryptography.hazmat.primitives import padding, serialization
from cryptography.hazmat.primitives.asymmetric import padding as apad
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

# 与 apps/SXDataTradeWebsite/.env.development 中 VITE_APP_RSA_PUBLIC_KEY / VITE_APP_CLIENT_ID 一致
RSA_PUBLIC_KEY = ('MFwwDQYJKoZIhvcNAQEBBQADSwAwSAJBAKoR8mX0rGKLqzcWmOzbfj64K8ZIgOdHnzkXSOVOZbFu/TJhZ7rFAN+eaGkl3C4buccQd/EjEsj9ir7ijT7h96MCAwEAAQ==')
CLIENT_ID = 'e5cd7e4891bf95d1d19206ce24a7b32e'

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


def encrypt_body(obj):
    """返回 (headers, body)：encrypt-key = RSA(base64(aesKey))，body = base64(AES-ECB-PKCS7(json))"""
    aes_key = ''.join(random.choices(string.ascii_letters + string.digits, k=32)).encode()
    pub = serialization.load_der_public_key(base64.b64decode(RSA_PUBLIC_KEY))
    enc_key = base64.b64encode(pub.encrypt(base64.b64encode(aes_key), apad.PKCS1v15())).decode()
    padder = padding.PKCS7(128).padder()
    data = padder.update(json.dumps(obj, ensure_ascii=False).encode()) + padder.finalize()
    enc = Cipher(algorithms.AES(aes_key), modes.ECB()).encryptor()
    body = base64.b64encode(enc.update(data) + enc.finalize()).decode()
    return {'encrypt-key': enc_key, 'Content-Type': 'application/json;charset=utf-8'}, body


class Client:
    def __init__(self, base, redis_pwd):
        self.base = base.rstrip('/')
        self.redis_pwd = redis_pwd
        self.token = None
        self.s = requests.Session()

    def _h(self, extra=None):
        h = {'clientid': CLIENT_ID, 'Accept': 'application/json'}
        if self.token:
            h['Authorization'] = 'Bearer ' + self.token
        if extra:
            h.update(extra)
        return h

    def captcha(self):
        # /auth/code 带 @RateLimiter，连续跑多个冒烟脚本时可能触发「Visit too frequently」，退避重试
        import time
        r = None
        # 限流为 10 次 / 分钟 / IP，连跑 3–4 套冒烟会超限，退避窗口需覆盖整分钟
        for i in range(16):
            r = self.s.get(self.base + '/auth/code', headers=self._h()).json()
            if r.get('code') == 200:
                break
            time.sleep(5)
        if r is None or r.get('code') != 200:
            raise RuntimeError(f'captcha failed: {r}')
        if not r.get('data', {}).get('captchaEnabled', True):
            return None, None
        uuid = r['data']['uuid']
        auth = ['-a', self.redis_pwd, '--no-auth-warning'] if self.redis_pwd else []
        code = subprocess.run(['redis-cli', *auth, 'get', f'global:captcha_codes:{uuid}'],
                              capture_output=True, text=True).stdout.strip().strip('"')
        return uuid, code

    def login(self, username, password):
        uuid, code = self.captcha()
        body = {'clientId': CLIENT_ID, 'grantType': 'password', 'tenantId': '000000', 'username': username, 'password': password}
        if uuid:
            body.update({'uuid': uuid, 'code': code})
        h, data = encrypt_body(body)
        r = self.s.post(self.base + '/auth/login', headers=self._h(h), data=data.encode()).json()
        if r.get('code') != 200:
            raise RuntimeError(f'login {username} failed: {r}')
        self.token = r['data']['access_token']
        return r

    def get(self, path, **params):
        return self.s.get(self.base + path, headers=self._h(), params=params).json()

    def post(self, path, body=None, **params):
        return self.s.post(self.base + path, headers=self._h({'Content-Type': 'application/json'}), params=params,
                           data=json.dumps(body or {}, ensure_ascii=False).encode()).json()

    def put(self, path, body=None, **params):
        return self.s.put(self.base + path, headers=self._h({'Content-Type': 'application/json'}), params=params,
                          data=json.dumps(body or {}, ensure_ascii=False).encode()).json()

    def delete(self, path):
        return self.s.delete(self.base + path, headers=self._h()).json()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=os.environ.get('TS_BASE', 'http://localhost:8080'))
    ap.add_argument('--redis-pwd', default=os.environ.get('TS_REDIS_PASSWORD', 'CHANGE_ME_PASSWORD'))
    a = ap.parse_args()
    suffix = ''.join(random.choices(string.ascii_uppercase, k=4))

    print('== 1. 登录（RSA/AES 加密 + 验证码）')
    mgr = Client(a.base, a.redis_pwd)
    mgr.login('ts_manager1', 'admin123')
    ok('客户经理 ts_manager1 登录', bool(mgr.token))
    admin = Client(a.base, a.redis_pwd)
    admin.login('ts_admin', 'admin123')
    ok('管理员 ts_admin 登录', bool(admin.token))
    info = admin.get('/system/user/getInfo')
    ok('getInfo 返回角色 ts_admin', 'ts_admin' in info.get('data', {}).get('roles', []), str(info)[:200])
    ok('getInfo 含 trustspace 权限', any(p.startswith('ts:') for p in info.get('data', {}).get('permissions', [])))

    print('== 2. 只读查询')
    r = admin.get('/trustspace/space/templates')
    ok('行业模板 7 条', r.get('code') == 200 and len(r.get('data') or []) == 7, str(r)[:200])
    r = admin.get('/trustspace/space/effective')
    ok('生效空间 ≥7 条（种子 7 + 其它冒烟遗留）', r.get('code') == 200 and len(r.get('data') or []) >= 7, str(r)[:200])
    eff_cnt = len(r.get('data') or [])
    r = mgr.get('/trustspace/space/mine')
    ok('我的空间（客户经理）非空', r.get('code') == 200 and len(r.get('data') or []) > 0, str(r)[:200])
    r = admin.get('/trustspace/space/list', pageNum=1, pageSize=10)
    ok('子空间列表（管理员可见 ≥8 条）', r.get('code') == 200 and r.get('total', 0) >= 8, str(r)[:200])
    all_cnt = r.get('total', 0)
    r = admin.get('/trustspace/space/list', pageNum=1, pageSize=10, statusList='EFFECTIVE')
    ok('按状态过滤 EFFECTIVE = 生效接口条数', r.get('total') == eff_cnt and r.get('total') < all_cnt, str(r)[:200])
    # 数据权限用纯客户经理 ts_manager2（ts_manager1 在黄金样板后已持 ts_admin，能看全量）
    pure = Client(a.base, a.redis_pwd); pure.login('ts_manager2', 'admin123')
    r = pure.get('/trustspace/space/list', pageNum=1, pageSize=10)
    ok('客户经理数据权限（仅本人负责/成员）', r.get('code') == 200 and 0 < r.get('total', 0) < all_cnt, str(r)[:200])
    r = admin.get('/trustspace/space/1001')
    ok('空间详情 FIN', r.get('data', {}).get('spaceCode') == 'FIN', str(r)[:200])
    r = admin.get('/trustspace/space/apply/list', pageNum=1, pageSize=20)
    ok('申请列表含 ≥12 条种子', r.get('total', 0) >= 12, str(r)[:200])
    r = admin.get('/trustspace/space/apply/list', pageNum=1, pageSize=20, applyStatusList='PENDING')
    ok('待审批申请 2 条', r.get('total') == 2, str(r)[:200])

    print('== 3. 提交 → 审批通过 全链路')
    body = {'spaceName': f'冒烟测试空间{suffix}', 'spaceCode': f'SMK{suffix}', 'industryCode': 'LOG', 'templateCode': 'LOG',
            'operatorSubject': '冒烟测试运营主体', 'ownerUserId': 1003, 'ownerName': '赵强', 'ownerPhone': '13801001003',
            'plannedOpenDate': '2027-01-15', 'positioning': '用于自动化冒烟测试的子空间，可随时删除。', 'intro': '冒烟测试',
            'portalTitle': f'冒烟{suffix}', 'themeColor': '#EB2F96'}
    r = mgr.post('/trustspace/space/apply/submit', body)
    ok('提交申请', r.get('code') == 200, str(r)[:300])
    apply_id = r.get('data') if isinstance(r.get('data'), (int, str)) else (r.get('data') or {}).get('applyId')
    if not apply_id:
        # 兜底：查最新一条
        lst = mgr.get('/trustspace/space/apply/list', pageNum=1, pageSize=1, keyword=f'SMK{suffix}')
        apply_id = (lst.get('rows') or [{}])[0].get('applyId')
    ok('获得 applyId', bool(apply_id), str(r)[:200])
    d = mgr.get(f'/trustspace/space/apply/{apply_id}')
    ok('申请状态 PENDING', d.get('data', {}).get('applyStatus') == 'PENDING', str(d)[:200])
    ok('申请编号 KJ 前缀', str(d.get('data', {}).get('applyNo', '')).startswith('KJ'), str(d.get('data', {}).get('applyNo')))
    r = mgr.post('/trustspace/space/apply/approve', {'applyId': apply_id, 'opinion': '自审'})
    ok('提交人不能审核自己（应失败）', r.get('code') != 200, str(r)[:200])
    r = admin.post('/trustspace/space/apply/approve', {'applyId': apply_id, 'opinion': '冒烟通过'})
    ok('管理员审批通过', r.get('code') == 200, str(r)[:300])
    d = admin.get(f'/trustspace/space/apply/{apply_id}')
    ok('申请状态 APPROVED', d.get('data', {}).get('applyStatus') == 'APPROVED', str(d)[:200])
    space_id = d.get('data', {}).get('spaceId')
    ok('申请已关联 spaceId', bool(space_id))
    sp = admin.get(f'/trustspace/space/{space_id}') if space_id else {}
    ok('空间已生效 EFFECTIVE', sp.get('data', {}).get('status') == 'EFFECTIVE', str(sp)[:200])
    ok('门户地址 /space/smk*/home', (sp.get('data', {}).get('portalUrl') or '').startswith('/space/smk'), str(sp.get('data', {}).get('portalUrl')))
    ok('详情内嵌流转日志 ≥ 2 条', len(d.get('data', {}).get('logs') or []) >= 2, str(d.get('data', {}).get('logs'))[:200])
    todo = admin.get('/trustspace/space/apply/list', pageNum=1, pageSize=5, applyStatusList='PENDING')
    ok('审批后待审批数仍为 2（种子）', todo.get('total') == 2, str(todo)[:200])

    print('== 4. 驳回 / 撤回 分支')
    body2 = dict(body, spaceName=f'冒烟驳回{suffix}', spaceCode=f'SMR{suffix}', portalTitle=f'驳回{suffix}')
    aid2 = mgr.post('/trustspace/space/apply/submit', body2).get('data')
    r = admin.post('/trustspace/space/apply/reject', {'applyId': aid2})
    ok('驳回不填意见应失败', r.get('code') != 200, str(r)[:200])
    r = admin.post('/trustspace/space/apply/reject', {'applyId': aid2, 'opinion': '材料不全'})
    ok('驳回成功', r.get('code') == 200, str(r)[:200])
    body3 = dict(body, spaceName=f'冒烟撤回{suffix}', spaceCode=f'SMW{suffix}', portalTitle=f'撤回{suffix}')
    aid3 = mgr.post('/trustspace/space/apply/submit', body3).get('data')
    r = admin.put(f'/trustspace/space/apply/{aid3}/withdraw')
    ok('非本人撤回应失败', r.get('code') != 200, str(r)[:200])
    r = mgr.put(f'/trustspace/space/apply/{aid3}/withdraw')
    ok('本人撤回成功', r.get('code') == 200, str(r)[:200])
    r = mgr.post('/trustspace/space/apply/submit', dict(body, spaceCode='FIN', spaceName='重复编码'))
    ok('空间编码重复校验', r.get('code') != 200, str(r)[:200])

    print('== 5. 停用 / 启用')
    r = admin.put(f'/trustspace/space/{space_id}/toggle', enable='false')
    ok('停用空间', r.get('code') == 200, str(r)[:200])
    r = admin.put(f'/trustspace/space/{space_id}/toggle', enable='true')
    ok('启用空间', r.get('code') == 200, str(r)[:200])

    # 还原：审批通过会给空间负责人 1003（ts_manager1）自动授 ts_admin（角色 11）；收回以免污染其它冒烟的「纯客户经理」负向用例
    import subprocess as _sp
    _sp.run(['psql', '-h', 'localhost', '-U', 'trustspace', '-d', 'trustspace', '-tAc',
             "delete from sys_user_role where user_id=1003 and role_id=11"],
            env=dict(os.environ, PGPASSWORD=os.environ.get('TS_DB_PASSWORD', 'CHANGE_ME_PASSWORD')), capture_output=True, text=True)
    # Sa-Token 缓存了角色/权限，清掉登录态缓存让后续脚本重新加载
    _auth = ['-a', a.redis_pwd, '--no-auth-warning'] if a.redis_pwd else []
    _keys = _sp.run(['redis-cli', *_auth, '--scan', '--pattern', 'Authorization:login:*'], capture_output=True, text=True).stdout.split()
    if _keys:
        _sp.run(['redis-cli', *_auth, 'del', *_keys], capture_output=True, text=True)

    print(f'\n== 结果：PASS={PASS} FAIL={FAIL}')
    sys.exit(1 if FAIL else 0)


if __name__ == '__main__':
    main()
