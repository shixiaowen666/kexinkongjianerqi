-- =====================================================================
-- 山西（太原）可信数据空间 · 二期  —  生态 / 消息 / 任务 / 运营资源库 建表脚本（PG / 金仓兼容）
-- 文件：02_schema_eco.sql
-- 范围：入驻申请与资质、伙伴档案、分级流水、合作记录、能力库、消息中心、任务协同、
--       资源便捷申请、产品空间绑定、场景解决方案
-- 版本：v2.0.0-m0   创建：AI研发   日期：2026-12-11
-- =====================================================================

-- ---------------------------------------------------------------------
-- 4. 生态域
-- ---------------------------------------------------------------------

-- 4.1 入驻申请（门户入驻 4 步 / 招商 / 伙伴推荐）
drop table if exists ts_partner_apply;
create table ts_partner_apply (
    apply_id          int8          not null,
    apply_no          varchar(30)   not null,
    space_id          int8          not null,
    subject_id        int8,
    subject_name      varchar(100)  not null,
    credit_code       varchar(18)   not null,
    subject_type      varchar(20)   not null,
    apply_role        varchar(20)   not null,
    opened_roles      varchar(100),
    industry_codes    varchar(40)   not null,
    register_capital  numeric(18,2),
    establish_date    date,
    legal_person      varchar(20)   not null,
    contact_name      varchar(30)   not null,
    contact_phone     varchar(20)   not null,
    contact_email     varchar(60)   not null,
    register_address  varchar(200),
    business_scope    varchar(1000),
    capability_desc   varchar(1000),
    join_channel      varchar(20)   not null default 'SELF',
    recommender_id    int8,
    recommender_name  varchar(60),
    recommend_dept_id int8,
    join_desc         varchar(500),
    audit_status      varchar(20)   not null default 'PENDING',
    audit_user_id     int8,
    audit_user_name   varchar(60),
    audit_time        timestamp,
    reject_reason     varchar(500),
    partner_id        int8,
    apply_time        timestamp,
    apply_user_id     int8,
    del_flag          char(1)       not null default '0',
    create_dept       int8,
    create_by         int8,
    create_time       timestamp,
    update_by         int8,
    update_time       timestamp,
    primary key (apply_id)
);
create unique index uk_ts_partner_apply_no on ts_partner_apply (apply_no);
create index idx_ts_partner_apply_q on ts_partner_apply (space_id, audit_status, join_channel, apply_time);
create index idx_ts_partner_apply_credit on ts_partner_apply (credit_code);
comment on table  ts_partner_apply               is '入驻申请';
comment on column ts_partner_apply.subject_type  is 'DATA_SERVICE 数据服务商 / DATA_TRADER 数据商 / THIRD_PARTY 第三方机构 / EXPERT 专家';
comment on column ts_partner_apply.apply_role    is '本次申请身份：SELLER 卖方 / SERVICE_PROVIDER 服务商 / BUYER 买方';
comment on column ts_partner_apply.opened_roles  is '已开通身份，逗号分隔';
comment on column ts_partner_apply.industry_codes is '所属行业，最多 3 个，逗号分隔';
comment on column ts_partner_apply.join_channel  is 'INVEST 招商 / REFERRAL 伙伴推荐 / SELF 自主申请';
comment on column ts_partner_apply.audit_status  is 'UNSUBMITTED 待提交 / PENDING 审核中 / APPROVED 已通过 / REJECTED 已驳回';

-- 4.2 资质证书（入驻申请 / 伙伴档案 共用，单主体 ≤20）
drop table if exists ts_partner_qualification;
create table ts_partner_qualification (
    qual_id        int8          not null,
    apply_id       int8,
    partner_id     int8,
    qual_type      varchar(20)   not null,
    qual_name      varchar(100)  not null,
    cert_no        varchar(60),
    issuer         varchar(100),
    valid_from     date,
    valid_until    date,
    oss_id         int8,
    status         varchar(10)   not null default 'VALID',
    create_by      int8,
    create_time    timestamp,
    update_by      int8,
    update_time    timestamp,
    primary key (qual_id)
);
create index idx_ts_qual_partner on ts_partner_qualification (partner_id, valid_until);
create index idx_ts_qual_apply on ts_partner_qualification (apply_id);
comment on table  ts_partner_qualification           is '伙伴资质证书';
comment on column ts_partner_qualification.qual_type is 'LICENSE 营业执照 / CERT 资质证明 / OTHER';
comment on column ts_partner_qualification.status    is 'VALID 正常 / EXPIRING 即将到期 / EXPIRED 已过期';

-- 4.3 伙伴档案
drop table if exists ts_partner;
create table ts_partner (
    partner_id        int8          not null,
    partner_no        varchar(30)   not null,
    space_id          int8          not null,
    subject_id        int8,
    partner_name      varchar(100)  not null,
    display_name      varchar(100),
    credit_code       varchar(18)   not null,
    subject_type      varchar(20)   not null,
    roles             varchar(100),
    industry_codes    varchar(40),
    capability_tags   varchar(500),
    partner_level     varchar(10)   not null default 'NORMAL',
    coop_status       varchar(10)   not null default 'ACTIVE',
    coop_start_date   date,
    last_coop_time    timestamp,
    manager_user_id   int8,
    manager_name      varchar(60),
    legal_person      varchar(20),
    contact_name      varchar(30),
    contact_phone     varchar(20),
    contact_email     varchar(60),
    register_address  varchar(200),
    region_city       varchar(30),
    register_capital  numeric(18,2),
    establish_date    date,
    business_scope    varchar(1000),
    capability_desc   varchar(1000),
    intro             varchar(1000),
    logo_oss_id       int8,
    rating_score      numeric(3,1),
    qual_status       varchar(10)   not null default 'VALID',
    qual_expire_date  date,
    account_user_id   int8,
    del_flag          char(1)       not null default '0',
    create_dept       int8,
    create_by         int8,
    create_time       timestamp,
    update_by         int8,
    update_time       timestamp,
    remark            varchar(500),
    primary key (partner_id)
);
create unique index uk_ts_partner_no on ts_partner (partner_no);
create unique index uk_ts_partner_space_credit on ts_partner (space_id, credit_code);
create index idx_ts_partner_q on ts_partner (space_id, partner_level, coop_status, subject_type);
comment on table  ts_partner                 is '伙伴档案';
comment on column ts_partner.partner_no      is '伙伴编号 HB-{行业码}-{5 位序号}';
comment on column ts_partner.roles           is '身份：SELLER/SERVICE_PROVIDER/BUYER，逗号分隔';
comment on column ts_partner.capability_tags is '能力标签，最多 10 个，逗号分隔';
comment on column ts_partner.partner_level   is 'STRATEGIC 战略 / CORE 核心 / NORMAL 普通';
comment on column ts_partner.coop_status     is 'ACTIVE 合作中 / PAUSED 暂停 / TERMINATED 终止（影响任务受理资格）';
comment on column ts_partner.rating_score    is '服务评价分 0–5 一位小数';
comment on column ts_partner.account_user_id is '伙伴登录账号（sys_user）';

-- 4.4 伙伴分级流水
drop table if exists ts_partner_level_log;
create table ts_partner_level_log (
    log_id        int8          not null,
    partner_id    int8          not null,
    from_level    varchar(10),
    to_level      varchar(10)   not null,
    reason        varchar(500),
    operator_id   int8,
    operator_name varchar(60),
    operate_time  timestamp     not null,
    primary key (log_id)
);
create index idx_ts_level_log_partner on ts_partner_level_log (partner_id, operate_time);
comment on table ts_partner_level_log is '伙伴分级变更流水';

-- 4.5 伙伴合作 / 贡献 / 评级记录
drop table if exists ts_partner_coop_log;
create table ts_partner_coop_log (
    log_id        int8          not null,
    partner_id    int8          not null,
    log_type      varchar(20)   not null,
    ref_type      varchar(20),
    ref_id        int8,
    title         varchar(200),
    score         numeric(3,1),
    amount        numeric(18,2),
    result        varchar(20),
    content       varchar(1000),
    operator_id   int8,
    operator_name varchar(60),
    log_time      timestamp     not null,
    primary key (log_id)
);
create index idx_ts_coop_log_partner on ts_partner_coop_log (partner_id, log_time);
comment on table  ts_partner_coop_log          is '伙伴合作记录 / 贡献明细 / 评级记录 / 状态变更';
comment on column ts_partner_coop_log.log_type is 'STATUS 状态变更 / TASK 任务 / DELIVERY 交付 / ACCEPT 验收 / RATING 评级 / CONTRIBUTION 贡献';

-- 4.6 能力库（内部能力 + 生态伙伴能力，共用）
drop table if exists ts_capability;
create table ts_capability (
    capability_id    int8          not null,
    capability_no    varchar(30)   not null,
    space_id         int8,
    cap_source       varchar(10)   not null,
    partner_id       int8,
    capability_name  varchar(40)   not null,
    capability_type  varchar(20)   not null,
    service_content  varchar(1000) not null,
    provider_names   varchar(200),
    provider_dept_id int8,
    provider_dept    varchar(100),
    scene_tags       varchar(200),
    contact_phone    varchar(20),
    status           char(1)       not null default '0',
    del_flag         char(1)       not null default '0',
    create_dept      int8,
    create_by        int8,
    create_time      timestamp,
    update_by        int8,
    update_time      timestamp,
    remark           varchar(500),
    primary key (capability_id)
);
create unique index uk_ts_capability_no on ts_capability (capability_no);
create index idx_ts_capability_q on ts_capability (cap_source, capability_type, status, update_time);
comment on table  ts_capability                 is '能力库（内部能力库 / 生态伙伴能力库）';
comment on column ts_capability.cap_source      is 'INTERNAL 内部 / PARTNER 生态伙伴';
comment on column ts_capability.capability_type is 'REGISTER 产权登记 / EVALUATE 资产评估 / MATCH 撮合 / SOLUTION 方案 / TECH 技术 / CONSULT 咨询 / TRAIN 培训';
comment on column ts_capability.scene_tags      is '适用场景标签，最多 5 个';

-- 4.7 能力提供人（最多 3 人）
drop table if exists ts_capability_provider;
create table ts_capability_provider (
    id             int8          not null,
    capability_id  int8          not null,
    user_id        int8          not null,
    user_name      varchar(60),
    dept_id        int8,
    dept_name      varchar(100),
    sort_no        int4          default 0,
    primary key (id)
);
create index idx_ts_cap_provider on ts_capability_provider (capability_id);
comment on table ts_capability_provider is '能力提供人';

-- ---------------------------------------------------------------------
-- 5. 消息中心
-- ---------------------------------------------------------------------
drop table if exists ts_message;
create table ts_message (
    message_id     int8          not null,
    space_id       int8,
    msg_type       varchar(20)   not null,
    title          varchar(200)  not null,
    content        varchar(2000),
    sender_id      int8,
    sender_name    varchar(60)   default '平台',
    biz_type       varchar(40),
    biz_id         int8,
    route_path     varchar(200),
    target_type    varchar(10)   not null default 'USER',
    target_ids     varchar(2000),
    send_time      timestamp     not null,
    del_flag       char(1)       not null default '0',
    create_by      int8,
    create_time    timestamp,
    primary key (message_id)
);
create index idx_ts_message_q on ts_message (space_id, msg_type, send_time);
comment on table  ts_message             is '站内消息';
comment on column ts_message.msg_type    is 'AUDIT_RESULT 审核结果 / TASK_REMIND 任务提醒 / DEMAND_MATCH 需求匹配 / NOTICE 系统公告 / PLATFORM 平台通知';
comment on column ts_message.target_type is 'USER 指定用户 / ROLE 角色 / SPACE 全空间 / ALL 全员';
comment on column ts_message.target_ids  is '目标 ID 列表，逗号分隔';

drop table if exists ts_message_read;
create table ts_message_read (
    id          int8        not null,
    message_id  int8        not null,
    user_id     int8        not null,
    read_flag   char(1)     not null default '0',
    read_time   timestamp,
    primary key (id)
);
create unique index uk_ts_message_read on ts_message_read (message_id, user_id);
create index idx_ts_message_read_user on ts_message_read (user_id, read_flag);
comment on table ts_message_read is '消息已读状态（按人）';

-- ---------------------------------------------------------------------
-- 6. 任务协同
-- ---------------------------------------------------------------------
drop table if exists ts_task;
create table ts_task (
    task_id        int8          not null,
    task_no        varchar(30)   not null,
    space_id       int8          not null,
    title          varchar(60)   not null,
    task_type      varchar(20)   not null,
    ref_type       varchar(20),
    ref_id         int8,
    ref_name       varchar(200),
    description    varchar(1000) not null,
    priority       varchar(10)   not null default 'MEDIUM',
    deadline       timestamp     not null,
    assigner_id    int8,
    assigner_name  varchar(60),
    task_status    varchar(20)   not null default 'PENDING_ACCEPT',
    finish_time    timestamp,
    del_flag       char(1)       not null default '0',
    create_dept    int8,
    create_by      int8,
    create_time    timestamp,
    update_by      int8,
    update_time    timestamp,
    primary key (task_id)
);
create unique index uk_ts_task_no on ts_task (task_no);
create index idx_ts_task_q on ts_task (space_id, task_status, deadline);
comment on table  ts_task             is '协同任务';
comment on column ts_task.task_type   is 'MATERIAL 资料补充 / DEMAND 需求响应 / PRODUCT 产品完善 / RECTIFY 验收整改 / OTHER 其他';
comment on column ts_task.ref_type    is '关联对象：PARTNER / PRODUCT / DEMAND / OPPORTUNITY';
comment on column ts_task.task_status is 'PENDING_ACCEPT 待受理 / IN_PROGRESS 进行中 / PENDING_ACCEPTANCE 待验收 / DONE 已完成 / REJECTED 已驳回 / OVERDUE 已逾期';

drop table if exists ts_task_receiver;
create table ts_task_receiver (
    id              int8          not null,
    task_id         int8          not null,
    receiver_type   varchar(10)   not null,
    receiver_id     int8          not null,
    receiver_name   varchar(100),
    partner_id      int8,
    status          varchar(20)   not null default 'PENDING_ACCEPT',
    accept_time     timestamp,
    submit_time     timestamp,
    finish_time     timestamp,
    transferred_from int8,
    primary key (id)
);
create index idx_ts_task_receiver on ts_task_receiver (task_id, receiver_id);
create index idx_ts_task_receiver_user on ts_task_receiver (receiver_id, status);
comment on table  ts_task_receiver               is '任务接收方（多人任务展示完成比例）';
comment on column ts_task_receiver.receiver_type is 'PARTNER 伙伴账号 / STAFF 内部员工';

drop table if exists ts_task_deliverable;
create table ts_task_deliverable (
    deliverable_id  int8          not null,
    task_id         int8          not null,
    receiver_id     int8          not null,
    oss_id          int8          not null,
    file_name       varchar(255),
    file_size       int8,
    version_no      int4          not null default 1,
    status          varchar(10)   not null default 'SUBMITTED',
    reject_reason   varchar(500),
    upload_time     timestamp     not null,
    review_time     timestamp,
    primary key (deliverable_id)
);
create index idx_ts_deliverable_task on ts_task_deliverable (task_id, receiver_id);
comment on table  ts_task_deliverable        is '任务交付物（逐项驳回，仅被驳回项失效）';
comment on column ts_task_deliverable.status is 'SUBMITTED 已提交 / ACCEPTED 已验收 / REJECTED 已驳回';

drop table if exists ts_task_log;
create table ts_task_log (
    log_id        int8          not null,
    task_id       int8          not null,
    action        varchar(20)   not null,
    content       varchar(1000),
    operator_id   int8,
    operator_name varchar(60),
    operate_time  timestamp     not null,
    primary key (log_id)
);
create index idx_ts_task_log on ts_task_log (task_id, operate_time);
comment on table  ts_task_log        is '任务操作日志';
comment on column ts_task_log.action is 'ASSIGN 分派 / TRANSFER 转交 / ACCEPT 受理 / UPLOAD 上传 / SUBMIT 提交验收 / ACCEPTANCE_PASS 验收通过 / ACCEPTANCE_REJECT 验收驳回 / RATING 评分 / OVERDUE 逾期标记（以 task 包代码为准，2026-12-12 架构师对齐 W3-R4-8）';

-- ---------------------------------------------------------------------
-- 7. 运营资源库（二期补充表；资源 / 产品主数据走一期适配层）
-- ---------------------------------------------------------------------

-- 7.1 资源便捷申请：已于 2026-12-13（F-7）移除，运营资源库目录只展示在架对象，不再提供便捷申请 / 预置上架

-- 7.2 产品空间绑定（热度标签）
drop table if exists ts_prd_space_rel;
create table ts_prd_space_rel (
    rel_id        int8          not null,
    space_id      int8          not null,
    product_id    int8          not null,
    heat_tag      varchar(20),
    create_by     int8,
    create_time   timestamp,
    primary key (rel_id)
);
create unique index uk_ts_prd_space on ts_prd_space_rel (space_id, product_id);
comment on table  ts_prd_space_rel          is '产品-空间绑定';
comment on column ts_prd_space_rel.heat_tag is 'HOT 高频使用 / ACTIVE 近期活跃 / NEW 新品';

-- 7.3 场景解决方案
drop table if exists ts_solution;
create table ts_solution (
    solution_id     int8          not null,
    solution_no     varchar(30)   not null,
    space_id        int8,
    solution_name   varchar(60)   not null,
    industry_code   varchar(10)   not null,
    scene_summary   varchar(1000) not null,
    approach        text          not null,
    arch_oss_id     int8,
    case_desc       varchar(1000),
    publish_status  varchar(10)   not null default 'DRAFT',
    publish_time    timestamp,
    owner_user_id   int8,
    owner_name      varchar(60),
    owner_dept_id   int8,
    del_flag        char(1)       not null default '0',
    create_dept     int8,
    create_by       int8,
    create_time     timestamp,
    update_by       int8,
    update_time     timestamp,
    primary key (solution_id)
);
create unique index uk_ts_solution_no on ts_solution (solution_no);
create index idx_ts_solution_q on ts_solution (industry_code, publish_status, update_time);
comment on table  ts_solution                is '场景解决方案';
comment on column ts_solution.publish_status is 'DRAFT 草稿 / PUBLISHED 已发布 / OFFLINE 已下架';

drop table if exists ts_solution_rel;
create table ts_solution_rel (
    rel_id        int8          not null,
    solution_id   int8          not null,
    rel_type      varchar(10)   not null,
    obj_id        int8          not null,
    obj_name      varchar(200),
    sort_no       int4          default 0,
    primary key (rel_id)
);
create index idx_ts_solution_rel on ts_solution_rel (solution_id, rel_type);
create index idx_ts_solution_rel_obj on ts_solution_rel (rel_type, obj_id);
comment on table  ts_solution_rel          is '方案关联的一期产品 / 资源（各 ≤20）';
comment on column ts_solution_rel.rel_type is 'PRODUCT / RESOURCE';

drop table if exists ts_solution_ref;
create table ts_solution_ref (
    ref_id        int8          not null,
    solution_id   int8          not null,
    demand_id     int8          not null,
    ref_user_id   int8,
    ref_time      timestamp     not null,
    primary key (ref_id)
);
create index idx_ts_solution_ref on ts_solution_ref (solution_id);
comment on table ts_solution_ref is '方案引用到需求的记录';
