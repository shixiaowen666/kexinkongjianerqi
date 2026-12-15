#!/usr/bin/env python3
"""
标题：      docs/export/gen_export.py
功能：      生成二期交付 Excel《山西（太原）可信数据空间二期_交付清单_YYYY-MM-DD.xlsx》，全部内容从 docs/ 的 Markdown 表抽取（与文档同源，可重跑）：
              0 说明 ｜ 1 待甲方确认（docs/09 §4.1/4.2/4.3）｜ 2 用户试用问题 F-x（docs/09 一·20）｜ 3 UI 改版记录（docs/10 主表）
              4 权限矩阵-角色 / 5 权限矩阵-菜单按钮（docs/04）｜ 6 数据字典-表清单 / 7 数据字典-字段（docs/05）｜ 8 接口契约（docs/06）
              9 环境约束与已知限制（docs/07 §七 + docs/09 一·21~24 摘要，手工维护于本脚本 KNOWN）
说明：      用法 `python3 docs/export/gen_export.py`；输出到 docs/export/。Markdown 表解析规则：以 `|` 开头的连续行为一张表，首行表头、第二行分隔。
当前版本：   1.1
创建信息：   AI研发（架构师） 2026-12-13
修改记录：   2026-12-14 v1.1 sheet 1 增「回填状态 / 甲方第二批答复」列；新增 sheet 1b 追加开发清单（docs/09 §五）
"""
import os, re, datetime
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill, Border, Side
from openpyxl.utils import get_column_letter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DOCS = os.path.join(ROOT, 'docs')
TODAY = datetime.date.today().isoformat()
OUT = os.path.join(DOCS, 'export', f'山西太原可信数据空间二期_交付清单_{TODAY}.xlsx')

HEAD_FILL = PatternFill('solid', fgColor='DDEBF7')
HEAD_FONT = Font(bold=True)
THIN = Side(style='thin', color='BFBFBF')
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical='top')


def read(name):
    with open(os.path.join(DOCS, name), encoding='utf-8') as f:
        return f.read()


def clean(cell):
    cell = cell.strip()
    cell = re.sub(r'<br\s*/?>', '\n', cell)
    cell = cell.replace('`', '').replace('**', '').replace('~~', '')
    cell = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', cell)
    return cell


def tables(md, section_prefix=None):
    """返回 [(section_title, header, rows)]；section_title 为该表之前最近的 #/##/### 标题"""
    out, cur_title, buf = [], '', []
    lines = md.split('\n')

    def flush():
        if len(buf) >= 2:
            hdr = [clean(c) for c in buf[0].strip().strip('|').split('|')]
            rows = []
            for l in buf[2:]:
                cells = [clean(c) for c in l.strip().strip('|').split('|')]
                if len(cells) < len(hdr):
                    cells += [''] * (len(hdr) - len(cells))
                rows.append(cells[:len(hdr)])
            out.append((cur_title, hdr, rows))
        buf.clear()

    for l in lines:
        if l.startswith('#'):
            flush()
            cur_title = l.lstrip('#').strip()
        elif l.lstrip().startswith('|'):
            buf.append(l)
        else:
            flush()
    flush()
    if section_prefix:
        out = [t for t in out if t[0].startswith(section_prefix)]
    return out


def sheet(wb, title, header, rows, widths=None, first=False):
    ws = wb.active if first else wb.create_sheet()
    ws.title = title[:31]
    ws.append(header)
    for c in ws[1]:
        c.fill, c.font, c.border, c.alignment = HEAD_FILL, HEAD_FONT, BORDER, WRAP
    for r in rows:
        ws.append(r)
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.border, c.alignment = BORDER, WRAP
    for i, h in enumerate(header, 1):
        w = (widths or {}).get(h) or (widths or {}).get(i) or max(10, min(60, max([len(str(h))] + [len(str(r[i - 1])) // 2 + 4 for r in rows[:200] if i - 1 < len(r)])))
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = 'A2'
    ws.auto_filter.ref = ws.dimensions
    return ws


KNOWN = [
    ['部署', '数据库初始化顺序', '01..06 → modules/{w2_schema,w6_schema,w4_seed,w6_seed}（ts_space_news DDL 已并入 01 §1.9，不再有 c5_schema）；单独重跑 04 后必须重跑 06 并清 Redis', 'docs/07 §三'],
    ['部署', '对象存储', 'RuoYi 默认 MinIO 127.0.0.1:9000（sys_oss_config）；沙箱用 moto S3 模拟（内存态，重启丢失）；正式环境切 OSS', 'docs/07 §七A'],
    ['部署', '前端构建内存', 'package.json build 脚本已固化 node --max-old-space-size=4096；CI 无需另设 NODE_OPTIONS', '阶段 E'],
    ['部署', '金仓兼容', 'DDL 仅 int8 / varchar / numeric / timestamp / text；无 jsonb / 数组 / serial；drop table if exists', 'docs/08'],
    ['数据', '一期数据', '二期只经 Phase1*Gateway 只读一期（本地镜像 ts_p1_*），业务代码不得直读 ts_p1_*；一期对象无空间属性，按 industry_code ↔ ts_space.industry_code 1:1 归属', 'docs/03 / F-4'],
    ['数据', '热度口径', '产品热度 = 运营手工标签 ts_prd_space_rel.heat_tag；资源热度 = 前端按近 30 天访问 ≥100 判「高频使用」（Q-6 待确认）', 'docs/09 Q-6'],
    ['流程', '需求认领前置', '需求须「发布到需求超市 → 管理员审核通过（shelf ON）」后才可认领；下架后回到未发布（Q-5 待确认）', 'W4 F-12'],
    ['流程', '上下架审批', 'P06 已取消，审批并入 P07 上架管理（菜单 2101 隐藏，权限码保留）；路由 /shelf/audit redirect → /shelf/manage', 'W1 F-5'],
    ['流程', '场景方案发布', '保存即可发布，无审核；发布后只读，修改需先下架（D-7 待确认）', '架构师 P12'],
    ['测试', '回归基线（main @ 阶段 E）', '11 smoke：space_flow 32 / reslib 81 / w1 186 / w2 145 / w3 192 / w4 192 / w5_crm 160 / w5_project 130 / w6 110 / w7 138 / c5 41；10 e2e 控制台与请求异常 0', 'docs/09 一·23/24'],
    ['测试', 'e2e_w1_shelf 时长', '含 60s 验证码冷却，单跑约 5 min；批量回归需 ≥560s 超时', 'docs/09 一·23'],
    ['测试', '验证码限流', '连续登录过密时「未拿到验证码 uuid」为瞬时失败，重跑即过', 'docs/09 一·23'],
    ['流程', '门户详情抽屉', '数商主页 / 政策公告抽屉已补右上 × 与底部「关闭」（sp-drawer 积木，F-18 已修）；其余门户详情为 sp-dialog 弹窗自带 ×', 'docs/10 UI-ARCH-6'],
    ['范围', '二期不做', '真实下单（D-2）、自助 SQL（E-3）、总门户 4 页（E-7）、Office 在线预览（E-4）、短信/邮件通道（E-5）、报告订阅/模板（E-6）——均待甲方确认是否纳入', 'docs/09 §4.3'],
]


def main():
    wb = Workbook()
    # 0 说明
    sheet(wb, '0-说明', ['项', '内容'], [
        ['文件', os.path.basename(OUT)],
        ['生成时间', datetime.datetime.now().strftime('%Y-%m-%d %H:%M')],
        ['生成方式', 'python3 docs/export/gen_export.py（从 docs/04/05/06/09/10 Markdown 表抽取，可重跑）'],
        ['仓库', 'liyuexin-abc/kexinshujukongjian @ main'],
        ['sheet 1', '待甲方确认：docs/09 §四 共 28 条。第一批 16 条（Q-1~4 / D-1~4 / E-1~8）甲方已于 12-13 回填并回写「确认结果 / 处置」列；其余 12 条（Q-5~7 / D-5~7 / E-9~14）请在最后一列「甲方第二批答复」填写'],
        ['sheet 1b', '追加开发清单：docs/09 §五，甲方确认「做」及异议项的排期（X-1 重新发布改说明 / X-2 雷达与总收入等口径 / X-3 行业改一期接口 / X-4 门户抽屉关闭已修）'],
        ['sheet 2', '用户试用问题 F-1~F-17 处置状态：docs/09 一·20'],
        ['sheet 3', 'UI 改版记录：docs/10 主表（页面 ↔ 墨刀稿 ↔ 改动 ↔ 提交）'],
        ['sheet 4/5', '权限矩阵：docs/04（gen_menu_dict.py 生成，角色 × 菜单/按钮）'],
        ['sheet 6/7', '数据字典：docs/05（DDL 生成，表清单 + 字段）'],
        ['sheet 8', '接口契约：docs/06（Controller 扫描生成）'],
        ['sheet 9', '环境约束与已知限制：部署 / 数据 / 流程 / 测试 / 范围'],
    ], widths={'项': 14, '内容': 110}, first=True)

    # 1 待甲方确认
    md09 = read('09-缺陷与待办台账.md')
    rows = []
    for title, hdr, trs in tables(md09):
        if title.startswith('4.1'):
            for r in trs: rows.append(['4.1 业务规则/参数', r[0], r[1], r[2], '', r[3], r[4]])
        elif title.startswith('4.2'):
            for r in trs: rows.append(['4.2 设计决定（已按默认执行）', r[0], r[1], '默认：' + r[2], '否决代价：' + r[3], r[4], r[5]])
        elif title.startswith('4.3'):
            for r in trs: rows.append(['4.3 P2 体验项（是否纳入二期）', r[0], r[1], '', '估计：' + r[2], r[3], r[4]])
    # 第一批已回填的 16 条：确认结果列含「甲方」字样；其余为「待确认」→ 第二批请填最后一列
    rows2 = []
    for r in rows:
        res = r[6]
        done = '甲方' in res
        rows2.append(r[:6] + [res if done else '待确认', '已回填（第一批 12-13）' if done else '← 请填写', ''])
    sheet(wb, '1-待甲方确认', ['类别', '编号', '问题 / 决定 / 项', '备选答案 / 默认方案', '代价 / 估计', '来源', '确认结果 / 处置', '回填状态', '甲方第二批答复（请填写）'], rows2,
          widths={'类别': 22, '编号': 8, '问题 / 决定 / 项': 66, '备选答案 / 默认方案': 48, '代价 / 估计': 34, '来源': 14, '确认结果 / 处置': 40, '回填状态': 18, '甲方第二批答复（请填写）': 28})

    # 1b 追加开发清单（docs/09 §五）
    xrows = []
    for title, hdr, trs in tables(md09):
        if title.startswith('五、'):
            xrows = trs; xh = hdr; break
    if xrows:
        sheet(wb, '1b-追加开发清单', xh, xrows, widths={1: 8, 2: 18, 3: 90, 4: 30, 5: 20, 6: 28})

    # 2 F-x
    frows = []
    for title, hdr, trs in tables(md09):
        if title.startswith('一·20'):
            frows = trs; fh = hdr; break
    sheet(wb, '2-用户试用问题F', fh, frows, widths={1: 6, 2: 44, 3: 30, 4: 44, 5: 40, 6: 14, 7: 36})

    # 3 UI 改版记录
    md10 = read('10-UI交互修改记录.md')
    ui = [(h, r) for t, h, r in tables(md10) if h and h[0] in ('编号', '#', 'ID') and len(h) >= 6]
    if ui:
        hdr = ui[0][0]; rows = [r for h, rs in ui if h == hdr for r in rs]
        sheet(wb, '3-UI改版记录', hdr, rows, widths={1: 12, 2: 8, 3: 40, 4: 40, 5: 90, 6: 14, 7: 24})

    # 4/5 权限矩阵
    md04 = read('04-权限矩阵.md')
    t04 = tables(md04)
    roles = [t for t in t04 if t[1] and t[1][0] == 'role_id']
    if roles:
        sheet(wb, '4-权限矩阵-角色', roles[0][1], roles[0][2], widths={1: 8, 2: 14, 3: 22, 4: 16, 5: 60})
    menu_rows, menu_hdr = [], None
    for title, hdr, trs in t04:
        if hdr and hdr[0] == 'ID' and '权限字符' in hdr:
            menu_hdr = ['端'] + hdr
            for r in trs: menu_rows.append([title] + r)
    if menu_hdr:
        sheet(wb, '5-权限矩阵-菜单按钮', menu_hdr, menu_rows, widths={1: 26, 2: 10, 3: 30, 4: 46, 5: 30})

    # 6/7 数据字典
    md05 = read('05-数据字典.md')
    t05 = tables(md05)
    tbl_list, tbl_hdr = [], None
    fld_rows, fld_hdr = [], None
    for title, hdr, trs in t05:
        if hdr and hdr[0] in ('表名', '表') and tbl_hdr is None:
            tbl_hdr, tbl_list = hdr, trs
        elif hdr and hdr[0] in ('字段', '列名', '字段名'):
            fld_hdr = ['表'] + hdr
            for r in trs: fld_rows.append([title] + r)
    if not tbl_hdr:
        # docs/05 的表清单是目录列表「- [`ts_x`](#ts_x) — 说明（文件）」，不是表格：正则抽取
        tbl_hdr = ['表名', '说明', '所在脚本']
        tbl_list = [[m.group(1), m.group(2).strip(), m.group(3)] for m in re.finditer(r'^- \[`(ts_\w+)`\]\(#\w+\) — (.*?)（([\w./]+\.sql)）\s*$', md05, re.M)]
    if tbl_hdr:
        sheet(wb, '6-数据字典-表清单', tbl_hdr, tbl_list, widths={1: 30, 2: 70, 3: 26})
    if fld_hdr:
        sheet(wb, '7-数据字典-字段', fld_hdr, fld_rows, widths={1: 28, 2: 24, 3: 16, 4: 8, 5: 60})

    # 8 接口契约
    md06 = read('06-接口契约总表.md')
    api_rows, api_hdr = [], None
    for title, hdr, trs in tables(md06):
        if hdr and any(h in ('方法', 'Method') for h in hdr) and any(h in ('路径', 'URL', '接口') for h in hdr):
            api_hdr = ['模块'] + hdr
            for r in trs: api_rows.append([title] + r)
    if api_hdr:
        sheet(wb, '8-接口契约', api_hdr, api_rows, widths={1: 26, 2: 8, 3: 46, 4: 36, 5: 30})

    # 9 已知限制
    sheet(wb, '9-环境约束与已知限制', ['类别', '项', '说明', '出处'], KNOWN, widths={'类别': 8, '项': 22, '说明': 100, '出处': 18})

    wb.save(OUT)
    print('written', OUT)
    for ws in wb.worksheets:
        print(f'  {ws.title}: {ws.max_row - 1} rows')


if __name__ == '__main__':
    main()
