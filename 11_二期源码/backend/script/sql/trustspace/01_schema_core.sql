-- =====================================================================
-- 山西（太原）可信数据空间 · 二期  —  核心域建表脚本（PostgreSQL / KingbaseES 兼容）
-- 文件：01_schema_core.sql
-- 范围：公共基础（序列号 / 附件 / 待办 / 访问埋点 / 敏感查看留痕）
--       子空间域（空间 / 创建申请 / 流转日志 / 行业模板 / 门户配置 / 轮播 / 推荐 / 成员 / 新闻）
--       上架域（上下架申请 / 在架对象 / 需求上架）
--       一期适配层本地表（ts_p1_*：一期资源 / 字段 / 产品 / 订单 / 主体）
-- 约定：
--   * 主键 int8（雪花 ID，由应用生成），不使用 serial / identity
--   * 审计列与 RuoYi BaseEntity 对齐：create_dept / create_by / create_time / update_by / update_time
--   * 时间列统一 timestamp（无时区），应用层按 UTC 写入、东八区展示
--   * 逻辑删除列 del_flag char(1)：0 正常 / 2 删除
--   * 不使用 PG 专有扩展（jsonb 仅作可选扩展字段，金仓 V8R6 支持）
--   * 金额 numeric(18,2)；比率 numeric(5,2)
-- 版本：v2.0.0-m0   创建：AI研发   日期：2026-12-11
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. 公共基础
-- ---------------------------------------------------------------------

-- 0.1 业务编号序列（前缀 + 日期 → 当日序号），用于 SH/CP/HB/XS/SJ/XQ/XM/BG 等单号
drop table if exists ts_seq;
create table ts_seq (
    seq_key      varchar(40)   not null,
    seq_date     varchar(8)    not null,
    seq_value    int8          not null default 0,
    update_time  timestamp,
    primary key (seq_key, seq_date)
);
comment on table  ts_seq           is '业务编号序列表（前缀+日期维度自增）';
comment on column ts_seq.seq_key   is '序列键，如 SH / CP / HB';
comment on column ts_seq.seq_date  is '日期 yyyyMMdd';
comment on column ts_seq.seq_value is '当前序号';

-- 0.2 通用附件关联（所有模块的附件统一落此表，文件实体在 sys_oss）
drop table if exists ts_attachment;
create table ts_attachment (
    attachment_id  int8          not null,
    biz_type       varchar(40)   not null,
    biz_id         int8          not null,
    biz_field      varchar(40)   default 'default',
    oss_id         int8          not null,
    file_name      varchar(255),
    file_size      int8,
    file_suffix    varchar(20),
    sort_no        int4          default 0,
    create_dept    int8,
    create_by      int8,
    create_time    timestamp,
    update_by      int8,
    update_time    timestamp,
    primary key (attachment_id)
);
create index idx_ts_attachment_biz on ts_attachment (biz_type, biz_id, biz_field);
comment on table  ts_attachment            is '通用附件关联表';
comment on column ts_attachment.biz_type   is '业务类型：SPACE_APPLY/SHELF_APPLY/PARTNER_APPLY/QUALIFICATION/SOLUTION/TASK_DELIVERABLE/DEMAND/CLUE/PROJECT/KNOWLEDGE/CAPABILITY/REPORT 等';
comment on column ts_attachment.biz_id     is '业务主键';
comment on column ts_attachment.biz_field  is '业务字段：如 logo/banner/proof/archDiagram/attachment';
comment on column ts_attachment.oss_id     is 'sys_oss 主键';

-- 0.3 统一待办中心（各业务在产生待办时写入，办结时更新）
drop table if exists ts_todo;
create table ts_todo (
    todo_id       int8          not null,
    space_id      int8,
    end_type      varchar(20)   not null,
    todo_type     varchar(40)   not null,
    title         varchar(200)  not null,
    biz_type      varchar(40)   not null,
    biz_id        int8          not null,
    biz_no        varchar(40),
    route_path    varchar(200),
    perms         varchar(100),
    assignee_type varchar(10)   not null default 'ROLE',
    assignee_id   varchar(60),
    submitter_id  int8,
    priority      varchar(10)   default 'MEDIUM',
    status        varchar(10)   not null default 'PENDING',
    done_by       int8,
    done_time     timestamp,
    create_dept   int8,
    create_by     int8,
    create_time   timestamp,
    update_by     int8,
    update_time   timestamp,
    primary key (todo_id)
);
create index idx_ts_todo_space_status on ts_todo (space_id, status, create_time);
create index idx_ts_todo_assignee on ts_todo (assignee_type, assignee_id, status);
comment on table  ts_todo               is '统一待办';
comment on column ts_todo.end_type      is '所属端：SPACE 行业空间端 / ECO 生态管理端';
comment on column ts_todo.todo_type     is '待办类型：SPACE_APPLY/SHELF_APPLY/DEMAND_AUDIT/PARTNER_APPLY/TASK_ACCEPT/CLUE_FOLLOW 等';
comment on column ts_todo.route_path    is '前端办理页路由';
comment on column ts_todo.perms         is '办理所需按钮权限字符（跳转后再判一次）';
comment on column ts_todo.assignee_type is '受理人类型：ROLE 角色 / USER 用户 / DEPT 部门';
comment on column ts_todo.assignee_id   is '受理人标识（角色 key / 用户 ID / 部门 ID）';
comment on column ts_todo.submitter_id  is '提交人（客户经理只看本人提交的待办）';
comment on column ts_todo.status        is 'PENDING 待办 / DONE 已办 / CANCELED 已取消';

-- 0.4 访问量埋点（资源 / 产品 / 知识 / 方案 详情访问，近 30 天聚合）
drop table if exists ts_visit_log;
create table ts_visit_log (
    visit_id     int8         not null,
    obj_type     varchar(20)  not null,
    obj_id       int8         not null,
    space_id     int8,
    user_id      int8,
    visit_ip     varchar(64),
    visit_time   timestamp    not null,
    primary key (visit_id)
);
create index idx_ts_visit_obj on ts_visit_log (obj_type, obj_id, visit_time);
comment on table  ts_visit_log          is '访问埋点';
comment on column ts_visit_log.obj_type is 'RESOURCE / PRODUCT / KNOWLEDGE / SOLUTION / PARTNER / DEMAND';

-- 0.5 敏感信息查看留痕（联系方式明文、资质预览 / 下载、伙伴预览降权进入等）
drop table if exists ts_sensitive_view_log;
create table ts_sensitive_view_log (
    log_id       int8         not null,
    action       varchar(30)  not null,
    obj_type     varchar(30)  not null,
    obj_id       int8         not null,
    field_name   varchar(60),
    space_id     int8,
    user_id      int8         not null,
    user_name    varchar(60),
    view_ip      varchar(64),
    view_time    timestamp    not null,
    remark       varchar(255),
    primary key (log_id)
);
create index idx_ts_sensitive_obj on ts_sensitive_view_log (obj_type, obj_id, view_time);
comment on table  ts_sensitive_view_log        is '敏感信息查看 / 下载留痕';
comment on column ts_sensitive_view_log.action is 'VIEW_PLAIN 查看明文 / PREVIEW 在线预览 / DOWNLOAD 下载 / ENTER_PREVIEW 进入预览态';

-- ---------------------------------------------------------------------
-- 1. 子空间域
-- ---------------------------------------------------------------------

-- 1.1 行业模板（7 条预置，固定顺序）
drop table if exists ts_space_template;
create table ts_space_template (
    template_id     int8          not null,
    template_code   varchar(10)   not null,
    industry_code   varchar(10)   not null,
    industry_name   varchar(30)   not null,
    theme_color     varchar(9)    not null,
    default_title   varchar(40),
    default_columns varchar(1000),
    industry_tags   varchar(200),
    preview_url     varchar(255),
    sort_no         int4          not null default 0,
    status          char(1)       not null default '0',
    create_dept     int8,
    create_by       int8,
    create_time     timestamp,
    update_by       int8,
    update_time     timestamp,
    primary key (template_id)
);
create unique index uk_ts_space_template_code on ts_space_template (template_code);
comment on table  ts_space_template                 is '子空间行业预置模板（1.3 子空间预置）';
comment on column ts_space_template.template_code   is '模板编码：FIN/CUL/MED/IND/GEO/MET/LOG';
comment on column ts_space_template.theme_color     is '默认配色 十六进制';
comment on column ts_space_template.default_columns is '默认栏目 JSON 数组：[{code,name,sort}]';
comment on column ts_space_template.industry_tags   is '行业标签，逗号分隔';

-- 1.2 子空间主表
drop table if exists ts_space;
create table ts_space (
    space_id         int8          not null,
    space_name       varchar(30)   not null,
    space_code       varchar(20)   not null,
    industry_code    varchar(10)   not null,
    template_code    varchar(10),
    portal_url       varchar(255),
    owner_user_id    int8,
    owner_name       varchar(60),
    owner_phone      varchar(20),
    operator_subject varchar(100),
    intro            varchar(200),
    positioning      varchar(1000),
    main_sources     varchar(500),
    theme_color      varchar(9),
    status           varchar(10)   not null default 'DRAFT',
    approve_status   varchar(10)   not null default 'UNSUBMITTED',
    approve_remark   varchar(500),
    progress_portal  char(1)       not null default '0',
    progress_center  char(1)       not null default '0',
    progress_shelf   char(1)       not null default '0',
    effective_time   timestamp,
    disable_time     timestamp,
    sort_no          int4          default 100,
    del_flag         char(1)       not null default '0',
    create_dept      int8,
    create_by        int8,
    create_time      timestamp,
    update_by        int8,
    update_time      timestamp,
    remark           varchar(500),
    primary key (space_id)
);
create unique index uk_ts_space_code on ts_space (space_code);
create unique index uk_ts_space_name on ts_space (space_name);
create index idx_ts_space_status on ts_space (status, approve_status, create_time);
comment on table  ts_space                  is '子空间';
comment on column ts_space.space_code       is '空间编码 4–20 位大写字母数字，创建后不可改';
comment on column ts_space.industry_code    is '所属行业：FIN/CUL/MED/IND/GEO/MET/LOG';
comment on column ts_space.portal_url       is '门户地址（生效后生成）';
comment on column ts_space.owner_user_id    is '空间负责人（一期已注册用户）';
comment on column ts_space.operator_subject is '运营主体';
comment on column ts_space.status           is 'DRAFT 草稿 / PENDING 待审批 / EFFECTIVE 已生效 / DISABLED 已停用';
comment on column ts_space.approve_status   is 'UNSUBMITTED 未提交 / APPROVING 审批中 / APPROVED 通过 / REJECTED 驳回';
comment on column ts_space.progress_portal  is '建设进度-门户 0 未完成 / 1 完成';
comment on column ts_space.progress_center  is '建设进度-运营中心';
comment on column ts_space.progress_shelf   is '建设进度-资源上架';

-- 1.3 空间创建申请单
drop table if exists ts_space_apply;
create table ts_space_apply (
    apply_id          int8          not null,
    apply_no          varchar(30)   not null,
    space_id          int8,
    space_name        varchar(30)   not null,
    space_code        varchar(20)   not null,
    industry_code     varchar(10)   not null,
    template_code     varchar(10),
    operator_subject  varchar(100),
    owner_user_id     int8,
    owner_name        varchar(60),
    owner_phone       varchar(20),
    planned_open_date date,
    positioning       varchar(1000),
    intro             varchar(200),
    portal_title      varchar(20),
    theme_color       varchar(9),
    apply_status      varchar(10)   not null default 'DRAFT',
    current_step      int2          not null default 1,
    audit_user_id     int8,
    audit_user_name   varchar(60),
    audit_time        timestamp,
    audit_remark      varchar(500),
    submit_time       timestamp,
    del_flag          char(1)       not null default '0',
    create_dept       int8,
    create_by         int8,
    create_time       timestamp,
    update_by         int8,
    update_time       timestamp,
    primary key (apply_id)
);
create unique index uk_ts_space_apply_no on ts_space_apply (apply_no);
create index idx_ts_space_apply_status on ts_space_apply (apply_status, submit_time);
create index idx_ts_space_apply_creator on ts_space_apply (create_by, apply_status);
comment on table  ts_space_apply               is '子空间创建申请';
comment on column ts_space_apply.apply_no      is '申请单号 KJ+yyyyMMdd+6 位';
comment on column ts_space_apply.apply_status  is 'DRAFT 草稿 / PENDING 待审批 / APPROVED 已通过 / REJECTED 已驳回 / WITHDRAWN 已撤回';
comment on column ts_space_apply.current_step  is '流程步骤 1 提交申请 / 2 平台审核 / 3 开通门户 / 4 开通运营中心';

-- 1.4 申请流转日志（通用：空间申请 / 上架申请 / 入驻申请 / 需求审核 共用）
drop table if exists ts_approve_log;
create table ts_approve_log (
    log_id        int8          not null,
    biz_type      varchar(30)   not null,
    biz_id        int8          not null,
    node_name     varchar(40)   not null,
    action        varchar(20)   not null,
    from_status   varchar(20),
    to_status     varchar(20),
    opinion       varchar(500),
    operator_id   int8,
    operator_name varchar(60),
    operate_time  timestamp     not null,
    primary key (log_id)
);
create index idx_ts_approve_log_biz on ts_approve_log (biz_type, biz_id, operate_time);
comment on table  ts_approve_log          is '审批流转日志（空间申请/上架申请/入驻申请/需求审核等共用）';
comment on column ts_approve_log.action   is 'SUBMIT 提交 / APPROVE 通过 / REJECT 驳回 / WITHDRAW 撤回 / OPEN_PORTAL 开通门户 / OPEN_CENTER 开通运营中心 / OFFLINE 下架';

-- 1.5 门户配置（与空间 1:1）
drop table if exists ts_space_portal_config;
create table ts_space_portal_config (
    config_id      int8          not null,
    space_id       int8          not null,
    portal_title   varchar(20)   not null,
    logo_oss_id    int8,
    theme_color    varchar(9),
    slogan         varchar(100),
    intro          varchar(200),
    columns_json   varchar(1000),
    publish_time   timestamp,
    create_dept    int8,
    create_by      int8,
    create_time    timestamp,
    update_by      int8,
    update_time    timestamp,
    primary key (config_id)
);
create unique index uk_ts_portal_config_space on ts_space_portal_config (space_id);
comment on table  ts_space_portal_config              is '子空间门户配置';
comment on column ts_space_portal_config.columns_json is '门户栏目 JSON（由模板带入，可改）';

-- 1.6 门户轮播图（最多 5 张，按 sort_no 展示）
drop table if exists ts_space_portal_banner;
create table ts_space_portal_banner (
    banner_id    int8          not null,
    space_id     int8          not null,
    oss_id       int8          not null,
    title        varchar(60),
    link_url     varchar(255),
    sort_no      int4          not null default 0,
    create_by    int8,
    create_time  timestamp,
    primary key (banner_id)
);
create index idx_ts_banner_space on ts_space_portal_banner (space_id, sort_no);
comment on table ts_space_portal_banner is '子空间门户轮播图';

-- 1.7 门户推荐数仓（候选限本空间已入驻主体）
drop table if exists ts_space_portal_recommend;
create table ts_space_portal_recommend (
    recommend_id  int8          not null,
    space_id      int8          not null,
    partner_id    int8          not null,
    sort_no       int4          not null default 0,
    create_by     int8,
    create_time   timestamp,
    primary key (recommend_id)
);
create unique index uk_ts_recommend on ts_space_portal_recommend (space_id, partner_id);
comment on table ts_space_portal_recommend is '子空间门户推荐数仓（伙伴）';

-- 1.8 空间成员（运营中心「空间成员管理」）
drop table if exists ts_space_member;
create table ts_space_member (
    member_id     int8          not null,
    space_id      int8          not null,
    user_id       int8          not null,
    user_name     varchar(60),
    phone         varchar(20),
    dept_id       int8,
    member_role   varchar(20)   not null default 'OPERATOR',
    status        char(1)       not null default '0',
    join_time     timestamp,
    create_dept   int8,
    create_by     int8,
    create_time   timestamp,
    update_by     int8,
    update_time   timestamp,
    remark        varchar(255),
    primary key (member_id)
);
create unique index uk_ts_space_member on ts_space_member (space_id, user_id);
comment on table  ts_space_member             is '子空间成员';
comment on column ts_space_member.member_role is 'SPACE_ADMIN 空间管理员 / OPERATOR 操作员 / VIEWER 只读';

-- ---------------------------------------------------------------------
-- 1.9 子空间新闻（F-3 / Q-F3：每子空间一套，门户「新闻中心」栏目 / 首页资讯区块；原 modules/c5_schema.sql，2026-12-13 并入以保证先于 06_seed 建表）
drop table if exists ts_space_news;
create table ts_space_news (
    news_id        int8          not null,
    space_id       int8          not null,
    title          varchar(100)  not null,
    summary        varchar(300),
    cover_oss_id   int8,
    content        text          not null,
    source         varchar(100),
    author         varchar(50),
    publish_time   timestamp,
    top_flag       char(1)       not null default '0',
    read_count     int8          not null default 0,
    publish_status varchar(10)   not null default 'DRAFT',
    del_flag       char(1)       not null default '0',
    create_dept    int8,
    create_by      int8,
    create_time    timestamp,
    update_by      int8,
    update_time    timestamp,
    primary key (news_id)
);
create index idx_ts_space_news_q on ts_space_news (space_id, publish_status, top_flag, publish_time);
comment on table  ts_space_news                is '子空间新闻（每子空间一套；门户「新闻中心」栏目 / 首页资讯区块）';
comment on column ts_space_news.news_id        is '主键（雪花）';
comment on column ts_space_news.space_id       is '所属子空间';
comment on column ts_space_news.title          is '标题';
comment on column ts_space_news.summary        is '摘要（≤300）';
comment on column ts_space_news.cover_oss_id   is '封面图 sys_oss.oss_id（可空）';
comment on column ts_space_news.content        is '正文富文本 HTML（后端 sanitize）';
comment on column ts_space_news.source         is '来源';
comment on column ts_space_news.author         is '作者 / 发布人展示名';
comment on column ts_space_news.publish_time   is '发布时间（首次发布写入；撤回不清空）';
comment on column ts_space_news.top_flag       is '置顶 0/1，同空间 ≤3';
comment on column ts_space_news.read_count     is '阅读量（门户详情 +1 并写 ts_visit_log NEWS）';
comment on column ts_space_news.publish_status is 'DRAFT 草稿 / PUBLISHED 已发布 / OFFLINE 已下线';
comment on column ts_space_news.del_flag       is '0 正常 / 2 删除';

-- 2. 上架域
-- ---------------------------------------------------------------------

-- 2.1 上下架申请（数据资源 / 数据产品）
drop table if exists ts_shelf_apply;
create table ts_shelf_apply (
    apply_id         int8          not null,
    apply_no         varchar(30)   not null,
    space_id         int8          not null,
    obj_type         varchar(10)   not null,
    obj_id           int8          not null,
    obj_code         varchar(60),
    obj_name         varchar(200)  not null,
    obj_category     varchar(100),
    source_dept      varchar(100),
    subject_id       int8,
    subject_name     varchar(100),
    product_version  varchar(20),
    apply_type       varchar(10)   not null,
    shelf_desc       varchar(300),
    applicant_id     int8,
    applicant_name   varchar(60),
    applicant_phone  varchar(20),
    audit_status     varchar(10)   not null default 'PENDING',
    audit_user_id    int8,
    audit_user_name  varchar(60),
    audit_time       timestamp,
    audit_remark     varchar(500),
    apply_time       timestamp,
    del_flag         char(1)       not null default '0',
    create_dept      int8,
    create_by        int8,
    create_time      timestamp,
    update_by        int8,
    update_time      timestamp,
    primary key (apply_id)
);
create unique index uk_ts_shelf_apply_no on ts_shelf_apply (apply_no);
create index idx_ts_shelf_apply_space on ts_shelf_apply (space_id, obj_type, audit_status, apply_time);
create index idx_ts_shelf_apply_obj on ts_shelf_apply (obj_type, obj_id);
comment on table  ts_shelf_apply               is '上下架申请（资源 SH- / 产品 CP-）';
comment on column ts_shelf_apply.obj_type      is 'RESOURCE 数据资源 / PRODUCT 数据产品';
comment on column ts_shelf_apply.obj_id        is '一期对象 ID（经适配层）';
comment on column ts_shelf_apply.subject_id    is '对象所属主体（卖方 / 服务商按主体过滤）';
comment on column ts_shelf_apply.apply_type    is 'ON 上架 / OFF 下架';
comment on column ts_shelf_apply.audit_status  is 'PENDING 待审批 / APPROVED 通过 / REJECTED 驳回';

-- 2.2 在架对象（空间 × 一期对象 的关联，幂等）
drop table if exists ts_shelf_item;
create table ts_shelf_item (
    item_id          int8          not null,
    space_id         int8          not null,
    obj_type         varchar(10)   not null,
    obj_id           int8          not null,
    obj_code         varchar(60),
    obj_name         varchar(200)  not null,
    subject_id       int8,
    subject_name     varchar(100),
    product_version  varchar(20),
    shelf_desc       varchar(300),
    shelf_status     varchar(10)   not null default 'ON',
    shelf_time       timestamp,
    off_time         timestamp,
    shelf_user_id    int8,
    shelf_user_name  varchar(60),
    last_apply_id    int8,
    create_dept      int8,
    create_by        int8,
    create_time      timestamp,
    update_by        int8,
    update_time      timestamp,
    primary key (item_id)
);
create unique index uk_ts_shelf_item on ts_shelf_item (space_id, obj_type, obj_id);
create index idx_ts_shelf_item_status on ts_shelf_item (obj_type, shelf_status, shelf_time);
comment on table  ts_shelf_item              is '本空间在架对象';
comment on column ts_shelf_item.shelf_status is 'ON 在架 / OFF 下架 / AUDITING 审批中';

-- 2.3 需求上架（二期门户 / 业务员录入 / 一期需求 → 在子空间需求大厅可见）
drop table if exists ts_demand_shelf;
create table ts_demand_shelf (
    shelf_id        int8          not null,
    space_id        int8          not null,
    demand_id       int8          not null,
    sort_no         int4          not null default 100,
    valid_until     date,
    shelf_desc      varchar(300),
    audit_status    varchar(10)   not null default 'PENDING',
    audit_user_id   int8,
    audit_time      timestamp,
    audit_remark    varchar(500),
    shelf_status    varchar(10)   not null default 'AUDITING',
    publish_time    timestamp,
    off_time        timestamp,
    create_dept     int8,
    create_by       int8,
    create_time     timestamp,
    update_by       int8,
    update_time     timestamp,
    primary key (shelf_id)
);
create unique index uk_ts_demand_shelf on ts_demand_shelf (space_id, demand_id);
create index idx_ts_demand_shelf_status on ts_demand_shelf (space_id, shelf_status, sort_no, publish_time);
comment on table  ts_demand_shelf              is '需求上架关系（需求审核队列）';
comment on column ts_demand_shelf.audit_status is 'PENDING 待审核 / APPROVED 通过 / REJECTED 驳回';
comment on column ts_demand_shelf.shelf_status is 'AUDITING 审核中 / ON 在架 / OFF 已下架 / EXPIRED 已过期';

-- ---------------------------------------------------------------------
-- 3. 一期适配层本地表（Phase1*Gateway 的 Local 实现读写；一期接口到位后由 Remote 实现替换）
-- ---------------------------------------------------------------------

-- 3.1 一期数据资源
drop table if exists ts_p1_resource;
create table ts_p1_resource (
    resource_id      int8          not null,
    resource_code    varchar(60)   not null,
    resource_name    varchar(200)  not null,
    resource_type    varchar(20)   not null,
    category_l1      varchar(60),
    category_l2      varchar(60),
    industry_code    varchar(10),
    source_dept      varchar(100),
    subject_id       int8,
    subject_name     varchar(100),
    business_desc    varchar(1000),
    update_freq      varchar(20),
    data_scale       varchar(20),
    data_scale_desc  varchar(60),
    security_level   varchar(20),
    provider_name    varchar(100),
    provider_contact varchar(60),
    sample_json      text,
    shelf_status     varchar(10)   not null default 'ON',
    phase1_updated   timestamp,
    create_time      timestamp,
    update_time      timestamp,
    primary key (resource_id)
);
create unique index uk_ts_p1_resource_code on ts_p1_resource (resource_code);
create index idx_ts_p1_resource_q on ts_p1_resource (resource_type, security_level, industry_code);
comment on table  ts_p1_resource                is '一期数据资源（本地镜像 / 种子）';
comment on column ts_p1_resource.resource_type  is 'DATASET 数据集 / API / FILE 文件';
comment on column ts_p1_resource.update_freq    is 'REALTIME / DAILY / WEEKLY / MONTHLY';
comment on column ts_p1_resource.data_scale     is 'W 万级 / SW 十万级 / BW 百万级 / QW 千万级以上';
comment on column ts_p1_resource.security_level is 'PUBLIC 公开 / INTERNAL 内部 / SENSITIVE 敏感 / CORE 核心';

-- 3.2 一期资源字段清单
drop table if exists ts_p1_resource_field;
create table ts_p1_resource_field (
    field_id      int8          not null,
    resource_id   int8          not null,
    field_name    varchar(60)   not null,
    field_type    varchar(30),
    is_sensitive  char(1)       default '0',
    field_desc    varchar(255),
    sort_no       int4          default 0,
    primary key (field_id)
);
create index idx_ts_p1_field_res on ts_p1_resource_field (resource_id, sort_no);
comment on table ts_p1_resource_field is '一期资源字段清单';

-- 3.3 一期数据产品
drop table if exists ts_p1_product;
create table ts_p1_product (
    product_id       int8          not null,
    product_code     varchar(60)   not null,
    product_name     varchar(200)  not null,
    product_type     varchar(20),
    industry_code    varchar(10),
    subject_id       int8,
    subject_name     varchar(100),
    delivery_mode    varchar(20),
    price_type       varchar(10)   default 'FIXED',
    price            numeric(18,2),
    price_unit       varchar(20),
    spec_desc        varchar(500),
    product_desc     text,
    data_scope       varchar(500),
    api_doc          text,
    sample_json      text,
    scenes_json      varchar(2000),
    cases_json       varchar(2000),
    version          varchar(20),
    trade_count      int8          default 0,
    trade_amount     numeric(18,2) default 0,
    shelf_status     varchar(10)   not null default 'ON',
    phase1_updated   timestamp,
    create_time      timestamp,
    update_time      timestamp,
    primary key (product_id)
);
create unique index uk_ts_p1_product_code on ts_p1_product (product_code);
create index idx_ts_p1_product_q on ts_p1_product (industry_code, delivery_mode, subject_id);
comment on table  ts_p1_product               is '一期数据产品（本地镜像 / 种子）';
comment on column ts_p1_product.delivery_mode is 'API / DATASET 数据集 / REPORT 报告 / SERVICE 服务';
comment on column ts_p1_product.price_type    is 'FIXED 固定 / NEGOTIABLE 面议';
comment on column ts_p1_product.scenes_json   is '应用场景 [{title,desc}] 最多 6 条';
comment on column ts_p1_product.cases_json    is '客户案例 [{customer,summary,date}]';

-- 3.4 一期主体（数商 / 服务商 / 机构）
drop table if exists ts_p1_subject;
create table ts_p1_subject (
    subject_id        int8          not null,
    subject_name      varchar(100)  not null,
    credit_code       varchar(18),
    subject_type      varchar(20),
    industry_name     varchar(60),
    region_province   varchar(30),
    region_city       varchar(30),
    legal_person      varchar(30),
    contact_name      varchar(30),
    contact_phone     varchar(20),
    register_date     date,
    intro             varchar(1000),
    logo_oss_id       int8,
    create_time       timestamp,
    update_time       timestamp,
    primary key (subject_id)
);
create unique index uk_ts_p1_subject_credit on ts_p1_subject (credit_code);
comment on table ts_p1_subject is '一期主体（本地镜像 / 种子）';

-- 3.5 一期订单
drop table if exists ts_p1_order;
create table ts_p1_order (
    order_id        int8          not null,
    order_no        varchar(40)   not null,
    space_id        int8,
    product_id      int8          not null,
    product_name    varchar(200),
    seller_subject  int8,
    buyer_subject   int8,
    buyer_name      varchar(100),
    buyer_user_id   int8,
    amount          numeric(18,2) not null default 0,
    order_status    varchar(20)   not null,
    region_city     varchar(30),
    industry_code   varchar(10),
    order_time      timestamp     not null,
    pay_time        timestamp,
    finish_time     timestamp,
    create_time     timestamp,
    update_time     timestamp,
    primary key (order_id)
);
create unique index uk_ts_p1_order_no on ts_p1_order (order_no);
create index idx_ts_p1_order_space on ts_p1_order (space_id, order_time);
create index idx_ts_p1_order_product on ts_p1_order (product_id, order_time);
comment on table  ts_p1_order              is '一期订单（本地镜像 / 种子；门户下单经适配层写入）';
comment on column ts_p1_order.order_status is 'CREATED 已创建 / PAID 已支付 / DELIVERING 交付中 / FINISHED 已完成 / CLOSED 已关闭';
comment on column ts_p1_order.space_id     is '订单归属子空间（无标签的一期数据不计入二期统计）';
