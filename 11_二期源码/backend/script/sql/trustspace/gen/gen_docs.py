#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
山西（太原）可信数据空间 · 二期 — 文档生成器（与代码同源，禁止手改产物）

产出：
  docs/04-权限矩阵.md     ← gen_menu_dict.py 的 ROLES / MENUS（菜单树 × 7 角色，按钮权限字符）
  docs/05-数据字典.md     ← 01~03_schema_*.sql + modules/*_schema.sql 的 create table + comment on（64 张表、字段、注释）
  docs/06-接口契约总表.md ← 扫描 kexinshujukongjian-trustspace 下 *Controller.java 的 @RequestMapping/@XxxMapping/@SaCheckPermission
重新生成：python3 gen/gen_docs.py（修改菜单/字典/DDL/Controller 后必须重跑并一并提交）

版本：v2.0.0-m0   创建：AI研发   日期：2026-12-11
"""
import os, re, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
SQL_DIR = os.path.join(HERE, '..')
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..', '..'))
DOCS = os.path.join(ROOT, 'docs')
JAVA_ROOT = os.path.join(ROOT, 'backend', 'kexinshujukongjian-modules', 'kexinshujukongjian-trustspace', 'src', 'main', 'java', 'org', 'dromara', 'trustspace')
HEAD = '> 本文件由 `backend/script/sql/trustspace/gen/gen_docs.py` 自动生成，**请勿手改**；修改源（菜单生成器 / DDL / Controller）后重新运行生成器。\n\n'

spec = importlib.util.spec_from_file_location('gmd', os.path.join(HERE, 'gen_menu_dict.py'))
gmd = importlib.util.module_from_spec(spec)
sys.argv = ['x']
spec.loader.exec_module(gmd)


# ------------------------------------------------------------------ 04 权限矩阵
def gen_perm():
    roles = gmd.ROLES
    menus = gmd.MENUS
    by_id = {m['id']: m for m in menus}
    lines = ['# 04 权限矩阵（菜单 / 按钮 × 角色）', '', HEAD]
    lines.append('## 角色')
    lines.append('| role_id | 角色 | role_key | 数据范围 | 说明 |')
    lines.append('| --- | --- | --- | --- | --- |')
    scope = {'1': '全部', '2': '自定义', '3': '本部门', '4': '本部门及以下', '5': '仅本人'}
    for rid, name, key, sort, ds, remark in roles:
        lines.append(f'| {rid} | {name} | `{key}` | {scope.get(ds, ds)} | {remark} |')
    lines.append('\n超级管理员 `superadmin`（role_id=1）拥有全部菜单与权限，不在矩阵中列出。')
    lines.append('\n## 菜单与按钮权限')
    lines.append('✓ = 该角色默认拥有；权限字符为 `@SaCheckPermission` / `v-hasPermi` 使用值。')
    hdr = '| ID | 菜单 / 按钮 | 路由 / 组件 | 权限字符 | ' + ' | '.join(r[1] for r in roles) + ' |'
    sep = '| --- | --- | --- | --- | ' + ' | '.join('---' for _ in roles) + ' |'

    def path_of(m):
        p = []
        cur = m
        while cur and cur['parent'] != 0:
            parent = by_id.get(cur['parent'])
            if not parent:
                break
            p.append(parent['path'])
            cur = parent
        if cur and cur['parent'] == 0:
            p.append(cur['path'])
        return '/' + '/'.join(reversed([x for x in p if x])) + ('/' + m['path'] if m['type'] != 'F' and m['path'] and m['parent'] != 0 else '')

    def row(m, depth):
        ind = '　' * depth + ('└ ' if depth else '')
        label = f"{ind}{m['name']}"
        comp = f"`{m['component']}`" if m.get('component') else (path_of(m) if m['type'] == 'M' else '')
        if m['type'] == 'C':
            comp = f"{path_of(m)}<br>`{m['component']}`"
        perms = f"`{m['perms']}`" if m.get('perms') else ''
        marks = ' | '.join('✓' if r[0] in m['roles'] else '' for r in roles)
        return f"| {m['id']} | {label} | {comp} | {perms} | {marks} |"

    for root in [m for m in menus if m['parent'] == 0]:
        lines.append(f"\n### {root['name']}（ID {root['id']}，根路径 `/{root['path']}`）\n")
        lines.append(hdr)
        lines.append(sep)

        def walk(pid, depth):
            for m in sorted([x for x in menus if x['parent'] == pid], key=lambda x: (x['type'] == 'F', x['order'], x['id'])):
                lines.append(row(m, depth))
                walk(m['id'], depth + 1)
        walk(root['id'], 0)
    pages = [m for m in menus if m['type'] == 'C']
    btns = [m for m in menus if m['type'] == 'F']
    lines.append(f'\n---\n统计：目录 {len([m for m in menus if m["type"] == "M"])} / 页面 {len(pages)} / 按钮 {len(btns)}，权限字符共 {len(set(m["perms"] for m in menus if m.get("perms")))} 个。')
    lines.append('\n## 追加规则（Worker 必读）')
    lines.append('1. 只允许在 `gen_menu_dict.py` 对应页面的 `buttons` 列表末尾追加 `(seq, 名称, 后缀, 角色集合)`，seq 递增、不得复用；')
    lines.append('2. 新页面只能在本模块 ID 段内新增（见生成器头注释），路由 `path` 与前端 `router/modules` 保持一致；')
    lines.append('3. 修改后执行 `python3 gen/gen_menu_dict.py && python3 gen/gen_docs.py`，并重新执行 `04_menu_role.sql`；')
    lines.append('4. 后端 `@SaCheckPermission("ts:<page>:<action>")` 与前端 `v-hasPermi` 必须使用本表中的字符，禁止自造。')
    open(os.path.join(DOCS, '04-权限矩阵.md'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    return len(menus)


# ------------------------------------------------------------------ 05 数据字典
def gen_data_dict():
    tables = []  # (file, name, [(col, type, nullable, default)], table_comment, {col: comment})
    import glob as _glob
    files = ['01_schema_core.sql', '02_schema_eco.sql', '03_schema_biz.sql'] + \
        sorted(os.path.relpath(x, SQL_DIR) for x in _glob.glob(os.path.join(SQL_DIR, 'modules', '*_schema.sql')))
    for fn in files:
        s = open(os.path.join(SQL_DIR, fn), encoding='utf-8').read()
        for m in re.finditer(r'create table (\w+)\s*\((.*?)\);', s, flags=re.S):
            name, body = m.group(1), m.group(2)
            cols = []
            for line in body.split('\n'):
                line = line.strip().rstrip(',')
                if not line or line.startswith('--') or line.lower().startswith(('primary key', 'constraint', 'unique')):
                    continue
                mm = re.match(r'(\w+)\s+([a-z0-9]+(?:\([^)]*\))?)(.*)', line, flags=re.I)
                if not mm:
                    continue
                col, typ, rest = mm.group(1), mm.group(2), mm.group(3)
                nn = 'not null' in rest.lower()
                dm = re.search(r"default\s+('[^']*'|[^\s,]+)", rest, flags=re.I)
                cols.append((col, typ, nn, dm.group(1) if dm else ''))
            pk = re.search(r'primary key\s*\(([^)]*)\)', body)
            tc = re.search(r"comment on table\s+%s\s+is\s+'((?:[^']|'')*)'" % name, s)
            cc = {c: v.replace("''", "'") for c, v in re.findall(r"comment on column\s+%s\.(\w+)\s+is\s+'((?:[^']|'')*)'" % name, s)}
            idx = re.findall(r'create (?:unique )?index\s+(\w+)\s+on\s+%s\s*\(([^)]*)\)' % name, s)
            tables.append((fn, name, cols, tc.group(1).replace("''", "'") if tc else '', cc, pk.group(1) if pk else '', idx))
    lines = ['# 05 数据字典（64 张 `ts_` 表）', '', HEAD]
    lines.append('约定：主键 int8 雪花 ID（`ASSIGN_ID`）；审计列 `create_dept/create_by/create_time/update_by/update_time`；逻辑删除 `del_flag` char(1) 0 正常 / 2 删除；时间 `timestamp` 无时区（UTC 存储、+8 展示）；金额 `numeric(18,2)`；字典值用大写枚举字符串；PostgreSQL / KingbaseES V8R6 兼容（无扩展、无数组/jsonb 专有函数）。\n')
    lines.append('## 目录')
    for fn, name, cols, tc, cc, pk, idx in tables:
        lines.append(f'- [`{name}`](#{name}) — {tc}（{fn}）')
    cur_file = None
    for fn, name, cols, tc, cc, pk, idx in tables:
        if fn != cur_file:
            cur_file = fn
            lines.append(f'\n---\n## 文件 `{fn}`')
        lines.append(f'\n### {name}\n')
        lines.append(f'**{tc}**　主键：`{pk}`' + (f'　索引：' + '、'.join(f'`{i}({c})`' for i, c in idx) if idx else ''))
        lines.append('\n| 字段 | 类型 | 必填 | 默认 | 说明 |')
        lines.append('| --- | --- | --- | --- | --- |')
        for col, typ, nn, d in cols:
            lines.append(f"| `{col}` | {typ} | {'是' if nn else ''} | {d} | {cc.get(col, '')} |")
    lines.append(f'\n---\n统计：{len(tables)} 张表，{sum(len(t[2]) for t in tables)} 个字段。')
    open(os.path.join(DOCS, '05-数据字典.md'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    return len(tables)


# ------------------------------------------------------------------ 06 接口契约总表
def gen_api():
    rows = []
    for dp, _, fs in os.walk(JAVA_ROOT):
        for f in fs:
            if not f.endswith('Controller.java'):
                continue
            s = open(os.path.join(dp, f), encoding='utf-8').read()
            base = re.search(r'@RequestMapping\("([^"]+)"\)', s)
            base = base.group(1) if base else ''
            cls_doc = re.search(r'/\*\*\s*\n\s*\*\s*([^\n@]+)', s)
            module = os.path.relpath(dp, JAVA_ROOT).split(os.sep)[0]
            for m in re.finditer(r'((?:\s*@\w+(?:\([^)]*\))?\s*\n)+)\s*public\s+([\w<>\[\], ?]+)\s+(\w+)\s*\(', s):
                ann, ret, meth = m.group(1), m.group(2), m.group(3)
                mm = re.search(r'@(Get|Post|Put|Delete|Patch)Mapping(?:\("([^"]*)"\))?', ann)
                if not mm:
                    continue
                perm = re.search(r'@SaCheckPermission\("([^"]+)"\)', ann)
                login = '@SaCheckLogin' in ann
                # javadoc right above annotations
                pre = s[:m.start()]
                jd = re.findall(r'/\*\*\s*(.*?)\*/', pre, flags=re.S)
                doc = re.sub(r'\s*\*\s*', ' ', jd[-1]).strip() if jd else ''
                doc = doc.split('@')[0].strip()[:60]
                rows.append((module, f.replace('.java', ''), mm.group(1).upper(), base + (mm.group(2) or ''), ret.strip(), perm.group(1) if perm else ('登录即可' if login else ''), doc))
    rows.sort(key=lambda r: (r[0], r[3], r[2]))
    lines = ['# 06 接口契约总表（后端已实现）', '', HEAD]
    lines.append('统一约定：前缀 `/trustspace/**`；请求头 `clientid`、`Authorization: Bearer <token>`、管理端附加 `X-Space-Id`；列表返回 `TableDataInfo{rows,total}`，其它返回 `R{code,msg,data}`；分页 `pageNum/pageSize(≤100)/orderByColumn/isAsc`（排序列白名单见各 Service）；多选过滤参数为逗号分隔字符串（如 `statusList=A,B`）；`/auth/login` 为 RSA+AES 加密体，其它接口明文 JSON。\n')
    lines.append('| 模块 | Controller | 方法 | 路径 | 返回 | 权限 | 说明 |')
    lines.append('| --- | --- | --- | --- | --- | --- | --- |')
    for r in rows:
        lines.append(f'| {r[0]} | {r[1]} | {r[2]} | `{r[3]}` | `{r[4]}` | {("`" + r[5] + "`") if r[5] and r[5] != "登录即可" else r[5]} | {r[6]} |')
    lines.append(f'\n统计：{len(rows)} 个接口。Worker 新增 Controller 后重跑生成器，本表自动更新；前端 `api/trustspace/<module>/index.ts` 的 URL 必须与本表一致。')
    lines.append('\n## 待实现模块接口（契约由工作包定义，实现后自动出现在上表）')
    lines.append('| 模块 | 前缀 | 工作包 |')
    lines.append('| --- | --- | --- |')
    for mod, pre, wp in [('上架 shelf', '/trustspace/shelf/**', 'W1'), ('门户配置 / 门户公开 portal', '/trustspace/portal/**、/trustspace/public/**（免登录）', 'W2'),
                         ('生态伙伴 partner / 能力 capability', '/trustspace/partner/**、/trustspace/capability/**', 'W3'), ('消息 message / 任务 task / 待办 todo', '/trustspace/message/**、/trustspace/task/**、/trustspace/todo/**', 'W4'),
                         ('需求 demand / 画像 profile', '/trustspace/demand/**、/trustspace/profile/**', 'W5'), ('线索 clue / 商机 opportunity / 项目 project', '/trustspace/clue/**、/trustspace/opportunity/**、/trustspace/project/**', 'W6'),
                         ('知识 knowledge / 统计 stat / 报表 report', '/trustspace/knowledge/**、/trustspace/stat/**、/trustspace/report/**', 'W7'),
                         ('运营资源库 reslib / 两端工作台 workbench', '/trustspace/reslib/**、/trustspace/workbench/**', '架构师')]:
        lines.append(f'| {mod} | `{pre}` | {wp} |')
    open(os.path.join(DOCS, '06-接口契约总表.md'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    return len(rows)


if __name__ == '__main__':
    print('04 权限矩阵 菜单项', gen_perm())
    print('05 数据字典 表', gen_data_dict())
    print('06 接口总表 接口', gen_api())
