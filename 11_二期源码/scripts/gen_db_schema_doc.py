#!/usr/bin/env python3
"""
标题：      scripts/gen_db_schema_doc.py
功能：      从 PostgreSQL information_schema / pg_catalog 生成《数据库结构文档》（Markdown）：
            表清单（分组 / 注释 / 列数 / 行数 / 索引数）+ 每表列明细（列名 / 类型 / 可空 / 默认 / 注释）+ 索引 + 唯一约束。
说明：      用法：PGPASSWORD=xxx python3 scripts/gen_db_schema_doc.py [--host localhost] [--db trustspace] [--user trustspace] [--out docs/12-可行性验证/03-数据库结构文档.md]
            仅读取元数据，不改库。行数用 count(*)（库小），大库可改 reltuples。
当前版本：   1.0
创建信息：   AI研发（架构师） 2026-12-13
修改记录：   —
"""
import argparse, subprocess, datetime, re, sys

def psql(args, sql):
    cmd = ['psql', '-h', args.host, '-p', str(args.port), '-U', args.user, '-d', args.db, '-At', '-F', '\x1f', '-c', sql]
    out = subprocess.run(cmd, capture_output=True, text=True)
    if out.returncode != 0:
        sys.exit(out.stderr)
    return [l.split('\x1f') for l in out.stdout.splitlines()]

GROUPS = [
    ('一期镜像（Phase1 适配层）', r'^ts_p1_'),
    ('子空间域（space）', r'^ts_space|^ts_prd_space_rel$'),
    ('上架与门户（shelf / portal）', r'^ts_shelf_|^ts_portal_|^ts_visit_log$'),
    ('运营资源库（reslib）', r'^ts_solution|^ts_res_apply$'),
    ('生态伙伴（partner / capability）', r'^ts_partner|^ts_capability'),
    ('消息与任务（message / task）', r'^ts_message|^ts_task'),
    ('需求域（demand / insight）', r'^ts_demand|^ts_match_log$|^ts_customer_profile$|^ts_knowledge$'),
    ('线索商机项目（clue / opportunity / project）', r'^ts_clue|^ts_opportunity|^ts_project'),
    ('经营分析与报告（stat / report）', r'^ts_stat_|^ts_report'),
    ('公共支撑（common）', r'^ts_approve_log$|^ts_attachment$|^ts_todo$|^ts_seq$|^ts_sensitive_view_log$'),
    ('RuoYi 系统表（sys_*）', r'^sys_'),
    ('RuoYi 代码生成 / 示例表（gen_* / test_*）', r'^gen_|^test_'),
]

def group_of(t):
    for name, pat in GROUPS:
        if re.search(pat, t):
            return name
    return '其他'

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--host', default='localhost'); ap.add_argument('--port', default=5432, type=int)
    ap.add_argument('--db', default='trustspace'); ap.add_argument('--user', default='trustspace')
    ap.add_argument('--out', default='docs/12-可行性验证/03-数据库结构文档.md')
    a = ap.parse_args()

    ver = psql(a, 'select version()')[0][0]
    size = psql(a, "select pg_size_pretty(pg_database_size(current_database()))")[0][0]
    tables = psql(a, """select t.table_name, coalesce(obj_description(('public.'||t.table_name)::regclass),'')
        from information_schema.tables t where table_schema='public' and table_type='BASE TABLE' order by 1""")
    cols = psql(a, """select c.table_name, c.column_name, c.ordinal_position,
        case when c.data_type in ('character varying','character') then c.data_type||'('||c.character_maximum_length||')'
             when c.data_type='numeric' and c.numeric_precision is not null then 'numeric('||c.numeric_precision||','||coalesce(c.numeric_scale,0)||')'
             else c.data_type end,
        c.is_nullable, coalesce(c.column_default,''), coalesce(col_description(('public.'||c.table_name)::regclass, c.ordinal_position),'')
        from information_schema.columns c where c.table_schema='public' order by c.table_name, c.ordinal_position""")
    pks = psql(a, """select tc.table_name, string_agg(kcu.column_name, ', ' order by kcu.ordinal_position)
        from information_schema.table_constraints tc join information_schema.key_column_usage kcu on tc.constraint_name=kcu.constraint_name and tc.table_schema=kcu.table_schema
        where tc.table_schema='public' and tc.constraint_type='PRIMARY KEY' group by tc.table_name""")
    idx = psql(a, "select tablename, indexname, indexdef from pg_indexes where schemaname='public' order by 1,2")
    pkmap = {r[0]: r[1] for r in pks}
    colmap, idxmap = {}, {}
    for r in cols: colmap.setdefault(r[0], []).append(r)
    for r in idx: idxmap.setdefault(r[0], []).append(r)
    counts = {}
    for t, _ in tables:
        counts[t] = psql(a, f'select count(*) from "{t}"')[0][0]

    now = datetime.date.today().isoformat()
    L = []
    L.append(f"# 03 数据库结构文档\n")
    L.append(f"> 项目：山西（太原）可信数据空间 · 二期 ｜ 生成时间：{now} ｜ 生成器：`scripts/gen_db_schema_doc.py`（只读 information_schema）\n")
    L.append(f"> 数据库：`{a.db}` @ {ver.split(',')[0]} ｜ 库大小：{size} ｜ 表数：{len(tables)} ｜ 列数：{len(cols)} ｜ 索引数：{len(idx)}\n")
    L.append("> 生产目标库为 KingbaseES V8R6（PG 兼容模式），本文档以 PostgreSQL 16 开发库为准；类型映射与差异见 `docs/08-金仓兼容清单.md`。DDL 单一事实源：`backend/script/sql/trustspace/01~03_schema_*.sql` + `modules/w*_schema.sql`，本文档为其在库中的实际落地快照。\n")
    L.append("\n## 一、总体约定\n")
    L.append("""| 约定 | 说明 |
| --- | --- |
| 主键 | 全部 `int8`，雪花 ID（MyBatis-Plus `ASSIGN_ID`），**无数据库外键**（应用层保证引用完整性，便于金仓迁移与分库） |
| 审计列 | 业务表继承 RuoYi `BaseEntity`：`create_dept / create_by / create_time / update_by / update_time`，逻辑删除列 `del_flag`（'0' 正常 / '2' 删除）视表而定 |
| 空间归属 | 二期业务表均带 `space_id int8` 归属子空间（平台级数据为 NULL）；查询由后端按 `X-Space-Id` + 角色数据权限过滤 |
| 状态值 | 大写英文枚举字符串（如 `PENDING / APPROVED / REJECTED`），展示文案走 `sys_dict_data` 的 `ts_*` 字典 |
| 业务编号 | `ts_seq` 按「前缀 + 日期」自增：`KJ` 空间申请 / `SH` 资源上架 / `CP` 产品上架 / `RZ` 入驻 / `XQ` 需求 / `XS` 线索 / `SJ` 商机 / `XM` 项目 / `RW` 任务 / `BG` 报告 |
| 一期数据 | `ts_p1_*` 为一期对象的本地镜像（`trustspace.phase1.mode=local`），业务代码只经 `Phase1*Gateway` 访问，切 `remote` 后此组表可弃用 |
| 字符集 / 时区 | UTF-8；时间列 `timestamp(0)`，应用时区 Asia/Shanghai |
""")
    L.append("\n## 二、表清单（按业务域）\n")
    bygroup = {}
    for t, cmt in tables: bygroup.setdefault(group_of(t), []).append((t, cmt))
    for name, _ in GROUPS + [('其他', None)]:
        if name not in bygroup: continue
        L.append(f"\n### {name}（{len(bygroup[name])} 张）\n")
        L.append("| 表名 | 说明 | 列数 | 行数（快照） | 索引数 |\n| --- | --- | ---: | ---: | ---: |")
        for t, cmt in bygroup[name]:
            L.append(f"| [`{t}`](#{t}) | {cmt or '—'} | {len(colmap.get(t, []))} | {counts[t]} | {len(idxmap.get(t, []))} |")
    L.append("\n## 三、核心关系（应用层引用，非数据库外键）\n")
    L.append("""```
ts_space ──1:n── ts_space_member / ts_space_portal_config / ts_space_portal_banner / ts_space_portal_recommend / ts_shelf_item / ts_stat_daily / ts_stat_target
ts_space_apply ──(审批通过)──▶ ts_space（同事务开通）           ts_space_template ──预置──▶ ts_space_apply.template_code
ts_shelf_apply ──(通过)──▶ ts_shelf_item ──obj_type/obj_id──▶ ts_p1_product | ts_p1_resource（一期镜像）
ts_partner_apply ──(通过)──▶ ts_partner ──1:n── ts_partner_qualification / ts_partner_coop_log / ts_partner_level_log / ts_capability(提供方)
ts_demand ──1:n── ts_demand_follow / ts_demand_claim / ts_demand_shelf(审核队列) / ts_match_log ；ts_demand ──转──▶ ts_clue ──转──▶ ts_opportunity ──立项──▶ ts_project
ts_project ──1:n── ts_project_member / ts_project_milestone / ts_project_weekly / ts_project_minutes / ts_project_deliverable / ts_project_acceptance
ts_task ──1:n── ts_task_receiver / ts_task_deliverable / ts_task_log            ts_message ──1:n── ts_message_read
ts_report_task ──生成──▶ ts_report ──1:n── ts_report_section
公共：ts_approve_log(biz_type, biz_id) / ts_attachment(biz_type, biz_id, oss_id→sys_oss) / ts_todo(biz_type, biz_id) 以「业务类型 + 业务 ID」挂接任意业务表
```
""")
    L.append("\n## 四、表明细\n")
    for name, _ in GROUPS + [('其他', None)]:
        if name not in bygroup: continue
        L.append(f"\n### {name}\n")
        for t, cmt in bygroup[name]:
            L.append(f"\n<a id=\"{t}\"></a>\n#### `{t}` — {cmt or '—'}\n")
            L.append(f"主键：`{pkmap.get(t, '—')}` ｜ 行数：{counts[t]}\n")
            L.append("| # | 列名 | 类型 | 可空 | 默认值 | 说明 |\n| ---: | --- | --- | --- | --- | --- |")
            for r in colmap.get(t, []):
                _, cn, pos, ty, nul, dft, ccmt = r
                dft = dft.replace('|', '\\|')
                if len(dft) > 40: dft = dft[:37] + '…'
                L.append(f"| {pos} | `{cn}` | {ty} | {'Y' if nul == 'YES' else 'N'} | {dft or ''} | {ccmt.replace('|', '\\|')} |")
            ix = idxmap.get(t, [])
            if ix:
                L.append("\n索引：")
                for _, iname, idef in ix:
                    m = re.search(r'\((.*)\)$', idef)
                    kind = 'UNIQUE' if 'UNIQUE' in idef else 'INDEX'
                    L.append(f"- `{iname}` {kind} ({m.group(1) if m else ''})")
    L.append("\n---\n> 重新生成：`PGPASSWORD=CHANGE_ME_PASSWORD python3 scripts/gen_db_schema_doc.py`。全量备份见 `04-数据库全量备份/`。\n")
    open(a.out, 'w', encoding='utf-8').write('\n'.join(L))
    print('written', a.out, 'tables', len(tables), 'cols', len(cols))

if __name__ == '__main__':
    main()
