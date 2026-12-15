-- =====================================================================
-- 山西（太原）可信数据空间 · 二期  —  生态管理端业务域建表脚本（PG / 金仓兼容）
-- 文件：03_schema_biz.sql
-- 范围：需求域（需求 / 跟进 / 认领 / 匹配日志 / 客户画像）、知识体系、
--       商机域（线索 / 商机 / 阶段流水 / 协同人）、项目域（项目 / 成员 / 里程碑 / 周报 / 交付物 / 纪要 / 验收）、
--       经营分析（日汇总）、报告中心（任务 / 报告 / 章节）、门户订单评价
-- 版本：v2.0.0-m0   创建：AI研发   日期：2026-12-11
-- =====================================================================

-- ---------------------------------------------------------------------
-- 8. 需求域（三处需求统一一张表：门户发布 / 业务员录入 / 一期同步）
-- ---------------------------------------------------------------------
drop table if exists ts_demand;
create table ts_demand (
    demand_id        int8          not null,
    demand_no        varchar(30)   not null,
    space_id         int8,
    demand_source    varchar(10)   not null,
    phase1_id        int8,
    demand_name      varchar(60)   not null,
    proposer_type    varchar(10),
    proposer_id      int8,
    proposer_name    varchar(100)  not null,
    industry_code    varchar(10)   not null,
    demand_type      varchar(20)   not null,
    urgency          varchar(10)   not null default 'MEDIUM',
    expected_value   numeric(18,2),
    budget_min       numeric(18,2),
    budget_max       numeric(18,2),
    description      varchar(2000) not null,
    expected_date    date,
    owner_dept_id    int8,
    owner_dept_name  varchar(100),
    market_flag      char(1)       not null default '0',
    demand_status    varchar(10)   not null default 'DRAFT',
    claim_dept_id    int8,
    claim_dept_name  varchar(100),
    claim_user_id    int8,
    claim_user_name  varchar(60),
    claim_time       timestamp,
    follow_count     int4          not null default 0,
    last_follow_time timestamp,
    clue_id          int8,
    tags             varchar(200),
    contact_name     varchar(30),
    contact_phone    varchar(20),
    publish_user_id  int8,
    publish_time     timestamp,
    close_reason     varchar(500),
    del_flag         char(1)       not null default '0',
    create_dept      int8,
    create_by        int8,
    create_time      timestamp,
    update_by        int8,
    update_time      timestamp,
    primary key (demand_id)
);
create unique index uk_ts_demand_no on ts_demand (demand_no);
create index idx_ts_demand_q on ts_demand (owner_dept_id, demand_status, industry_code, create_time);
create index idx_ts_demand_market on ts_demand (market_flag, demand_status);
create index idx_ts_demand_space on ts_demand (space_id, demand_status);
comment on table  ts_demand                is '需求（需求库 / 需求超市 / 门户需求 统一）';
comment on column ts_demand.demand_no      is '需求编号 XQ+yyyyMMdd+6 位';
comment on column ts_demand.demand_source  is 'PORTAL 门户发布 / STAFF 业务员录入 / PHASE1 一期同步';
comment on column ts_demand.proposer_type  is 'PARTNER 生态伙伴 / CUSTOMER 客户';
comment on column ts_demand.demand_type    is 'PURCHASE 数据采购 / PROCESS 数据加工 / CONSULT 方案咨询 / INTEGRATE 系统集成 / OTHER 其他';
comment on column ts_demand.urgency        is 'URGENT 紧急 / HIGH 高 / MEDIUM 中 / LOW 低';
comment on column ts_demand.market_flag    is '是否发布到需求超市 0 否 / 1 是';
comment on column ts_demand.demand_status  is 'DRAFT 草稿 / UNCLAIMED 待认领 / FOLLOWING 跟进中 / CLOSED 已关闭';

drop table if exists ts_demand_follow;
create table ts_demand_follow (
    follow_id     int8          not null,
    demand_id     int8          not null,
    follow_type   varchar(20)   not null,
    content       varchar(1000) not null,
    next_time     timestamp,
    follow_user_id int8,
    follow_user_name varchar(60),
    follow_time   timestamp     not null,
    create_time   timestamp,
    primary key (follow_id)
);
create index idx_ts_demand_follow on ts_demand_follow (demand_id, follow_time);
comment on table  ts_demand_follow             is '需求跟进记录';
comment on column ts_demand_follow.follow_type is 'PHONE 电话 / VISIT 拜访 / WECHAT 微信 / EMAIL 邮件 / MEETING 会议 / CONSULT 发起咨询 / SYSTEM 系统';

drop table if exists ts_demand_claim;
create table ts_demand_claim (
    claim_id      int8          not null,
    demand_id     int8          not null,
    claim_dept_id int8          not null,
    claim_dept_name varchar(100),
    claim_user_id int8          not null,
    claim_user_name varchar(60),
    claim_time    timestamp     not null,
    release_time  timestamp,
    release_reason varchar(500),
    primary key (claim_id)
);
create index idx_ts_demand_claim on ts_demand_claim (demand_id, claim_time);
comment on table ts_demand_claim is '需求认领记录';

drop table if exists ts_match_log;
create table ts_match_log (
    log_id        int8          not null,
    demand_id     int8          not null,
    match_type    varchar(20),
    result_json   text,
    result_count  int4,
    match_user_id int8,
    match_time    timestamp     not null,
    primary key (log_id)
);
create index idx_ts_match_log on ts_match_log (demand_id, match_time);
comment on table  ts_match_log             is '需求匹配执行日志（结果快照）';
comment on column ts_match_log.result_json is '[{objType,objId,objName,score,reasons[],source}]';

drop table if exists ts_customer_profile;
create table ts_customer_profile (
    profile_id       int8          not null,
    customer_name    varchar(100)  not null,
    subject_id       int8,
    partner_id       int8,
    industry_code    varchar(10),
    company_scale    varchar(20),
    type_preference  varchar(200),
    budget_range     varchar(20),
    activity_level   varchar(10),
    profile_tag      varchar(20),
    demand_count     int4          default 0,
    demand_amount    numeric(18,2) default 0,
    deal_count       int4          default 0,
    deal_amount      numeric(18,2) default 0,
    last_touch_time  timestamp,
    last_touch_desc  varchar(200),
    contacts_json    varchar(2000),
    refresh_time     timestamp,
    primary key (profile_id)
);
create unique index uk_ts_customer_profile on ts_customer_profile (customer_name);
comment on table  ts_customer_profile             is '客户需求画像（聚合）';
comment on column ts_customer_profile.profile_tag is 'HIGH_POTENTIAL 高潜 / STABLE 稳定 / CHURN_RISK 流失预警';

-- ---------------------------------------------------------------------
-- 9. 知识体系支撑
-- ---------------------------------------------------------------------
drop table if exists ts_knowledge;
create table ts_knowledge (
    knowledge_id   int8          not null,
    column_code    varchar(20)   not null,
    title          varchar(100)  not null,
    summary        varchar(300),
    content        text          not null,
    source         varchar(100),
    effective_date date,
    tags           varchar(200),
    top_flag       char(1)       not null default '0',
    attachment_count int4        not null default 0,
    read_count     int8          not null default 0,
    publish_status varchar(10)   not null default 'PUBLISHED',
    del_flag       char(1)       not null default '0',
    create_dept    int8,
    create_by      int8,
    create_time    timestamp,
    update_by      int8,
    update_time    timestamp,
    primary key (knowledge_id)
);
create index idx_ts_knowledge_q on ts_knowledge (column_code, top_flag, update_time);
comment on table  ts_knowledge             is '知识条目';
comment on column ts_knowledge.column_code is 'INDUSTRY 行业知识 / CASE 行业案例 / WIKI 公司百科 / GUIDE 业务指导 / SUPPORT 资源支撑 / NEWS 行业动态 / TRAINING 专题培训 / POLICY 政策法规 / MARKETING 营销素材';

-- ---------------------------------------------------------------------
-- 10. 商机域
-- ---------------------------------------------------------------------
drop table if exists ts_clue;
create table ts_clue (
    clue_id          int8          not null,
    clue_no          varchar(30)   not null,
    clue_name        varchar(60)   not null,
    customer_name    varchar(100)  not null,
    clue_source      varchar(20)   not null,
    referrer_partner_id int8,
    referrer_partner_name varchar(100),
    industry_code    varchar(10)   not null,
    contact_name     varchar(30)   not null,
    contact_title    varchar(30),
    contact_phone    varchar(20)   not null,
    intention        varchar(1000) not null,
    budget           numeric(18,2),
    expected_deal_date date,
    owner_user_id    int8          not null,
    owner_name       varchar(60),
    owner_dept_id    int8,
    clue_level       char(1)       not null default 'C',
    clue_status      varchar(20)   not null default 'PENDING',
    follow_count     int4          not null default 0,
    last_follow_time timestamp,
    next_follow_time timestamp,
    demand_id        int8,
    opportunity_id   int8,
    invalid_reason   varchar(500),
    del_flag         char(1)       not null default '0',
    create_dept      int8,
    create_by        int8,
    create_time      timestamp,
    update_by        int8,
    update_time      timestamp,
    primary key (clue_id)
);
create unique index uk_ts_clue_no on ts_clue (clue_no);
create index idx_ts_clue_q on ts_clue (owner_user_id, clue_status, last_follow_time);
comment on table  ts_clue             is '线索';
comment on column ts_clue.clue_no     is 'XS+yyyyMMdd+6 位';
comment on column ts_clue.clue_source is 'PARTNER 伙伴推荐 / WEBSITE 官网咨询 / EXPO 展会 / PHONE 电话拜访 / REFERRAL 老客户转介绍 / OTHER 其他';
comment on column ts_clue.clue_status is 'PENDING 待跟进 / FOLLOWING 跟进中 / CONVERTED 已转商机 / INVALID 已失效';

drop table if exists ts_clue_follow;
create table ts_clue_follow (
    follow_id        int8          not null,
    clue_id          int8          not null,
    follow_type      varchar(20)   not null,
    content          varchar(1000) not null,
    next_follow_time timestamp,
    follow_user_id   int8,
    follow_user_name varchar(60),
    follow_time      timestamp     not null,
    primary key (follow_id)
);
create index idx_ts_clue_follow on ts_clue_follow (clue_id, follow_time);
comment on table ts_clue_follow is '线索跟进记录（最近 30 条一次返回）';

drop table if exists ts_opportunity;
create table ts_opportunity (
    opportunity_id   int8          not null,
    opportunity_no   varchar(30)   not null,
    opportunity_name varchar(60)   not null,
    clue_id          int8,
    demand_id        int8,
    customer_name    varchar(100)  not null,
    industry_code    varchar(10)   not null,
    stage            varchar(20)   not null default 'CONTACT',
    win_rate         int2          not null default 20,
    expected_amount  numeric(18,2) not null,
    weighted_amount  numeric(18,2),
    expected_sign_date date        not null,
    competitors      varchar(200),
    decision_maker   varchar(30),
    decision_title   varchar(30),
    product_ids      varchar(500),
    owner_user_id    int8          not null,
    owner_name       varchar(60),
    owner_dept_id    int8,
    order_no         varchar(40),
    order_id         int8,
    lose_reason      varchar(20),
    lose_desc        varchar(500),
    sign_amount      numeric(18,2),
    sign_date        date,
    last_push_time   timestamp,
    del_flag         char(1)       not null default '0',
    create_dept      int8,
    create_by        int8,
    create_time      timestamp,
    update_by        int8,
    update_time      timestamp,
    primary key (opportunity_id)
);
create unique index uk_ts_opportunity_no on ts_opportunity (opportunity_no);
create index idx_ts_opportunity_q on ts_opportunity (owner_user_id, stage, expected_sign_date);
comment on table  ts_opportunity             is '商机';
comment on column ts_opportunity.opportunity_no is 'SJ+yyyyMMdd+6 位';
comment on column ts_opportunity.stage       is 'CONTACT 初步接触(20) / CONFIRM 需求确认(40) / QUOTE 方案报价(60) / NEGOTIATE 商务谈判(80) / WON 赢单(100) / LOST 输单(0)';
comment on column ts_opportunity.lose_reason is 'PRICE 价格 / MISMATCH 方案不匹配 / BUDGET_CANCEL 客户预算取消 / COMPETITOR 竞品替代 / OTHER';

drop table if exists ts_opportunity_member;
create table ts_opportunity_member (
    id              int8          not null,
    opportunity_id  int8          not null,
    user_id         int8          not null,
    user_name       varchar(60),
    member_role     varchar(10)   not null default 'ASSIST',
    primary key (id)
);
create index idx_ts_opp_member on ts_opportunity_member (opportunity_id);
comment on table  ts_opportunity_member             is '商机协同人（≤5）';
comment on column ts_opportunity_member.member_role is 'OWNER 负责人 / ASSIST 协同人';

drop table if exists ts_opportunity_stage_log;
create table ts_opportunity_stage_log (
    log_id          int8          not null,
    opportunity_id  int8          not null,
    from_stage      varchar(20),
    to_stage        varchar(20)   not null,
    amount_before   numeric(18,2),
    amount_after    numeric(18,2),
    description     varchar(500)  not null,
    operator_id     int8,
    operator_name   varchar(60),
    operate_time    timestamp     not null,
    primary key (log_id)
);
create index idx_ts_opp_stage_log on ts_opportunity_stage_log (opportunity_id, operate_time);
comment on table ts_opportunity_stage_log is '商机阶段变更历史';

-- ---------------------------------------------------------------------
-- 11. 项目域
-- ---------------------------------------------------------------------
drop table if exists ts_project;
create table ts_project (
    project_id       int8          not null,
    project_no       varchar(30)   not null,
    project_name     varchar(60)   not null,
    opportunity_id   int8,
    order_id         int8          not null,
    order_no         varchar(40)   not null,
    customer_name    varchar(100)  not null,
    sign_amount      numeric(18,2) not null,
    owner_user_id    int8          not null,
    owner_name       varchar(60),
    owner_dept_id    int8,
    plan_start_date  date          not null,
    plan_end_date    date          not null,
    actual_end_date  date,
    delivery_content varchar(2000) not null,
    project_status   varchar(20)   not null default 'PENDING',
    progress         int2          not null default 0,
    risk_flag        char(1)       not null default '0',
    risk_desc        varchar(500),
    milestone_total  int4          not null default 0,
    milestone_done   int4          not null default 0,
    acceptance_status varchar(20),
    close_desc       varchar(500),
    close_time       timestamp,
    del_flag         char(1)       not null default '0',
    create_dept      int8,
    create_by        int8,
    create_time      timestamp,
    update_by        int8,
    update_time      timestamp,
    primary key (project_id)
);
create unique index uk_ts_project_no on ts_project (project_no);
create index idx_ts_project_q on ts_project (owner_user_id, project_status, plan_end_date);
comment on table  ts_project                is '项目';
comment on column ts_project.project_no     is 'XM+yyyyMMdd+6 位';
comment on column ts_project.project_status is 'PENDING 待启动(待交付) / IN_PROGRESS 进行中(交付中) / DELAYED 已延期 / DELIVERED 已交付 / CLOSED 已结项 / TERMINATED 已终止';

drop table if exists ts_project_member;
create table ts_project_member (
    id          int8          not null,
    project_id  int8          not null,
    user_id     int8          not null,
    user_name   varchar(60),
    role_name   varchar(30),
    primary key (id)
);
create index idx_ts_project_member on ts_project_member (project_id);
comment on table ts_project_member is '项目成员（≤20）';

drop table if exists ts_project_milestone;
create table ts_project_milestone (
    milestone_id   int8          not null,
    project_id     int8          not null,
    milestone_name varchar(60)   not null,
    plan_date      date          not null,
    owner_user_id  int8,
    owner_name     varchar(60),
    done_flag      char(1)       not null default '0',
    done_date      date,
    sort_no        int4          default 0,
    primary key (milestone_id)
);
create index idx_ts_milestone on ts_project_milestone (project_id, sort_no);
comment on table ts_project_milestone is '项目里程碑（≤10）';

drop table if exists ts_project_weekly;
create table ts_project_weekly (
    weekly_id      int8          not null,
    project_id     int8          not null,
    year_week      varchar(8)    not null,
    progress       int2          not null,
    done_content   varchar(1000) not null,
    next_plan      varchar(1000),
    risk_issue     varchar(500),
    report_user_id int8,
    report_user_name varchar(60),
    report_time    timestamp     not null,
    primary key (weekly_id)
);
create unique index uk_ts_project_weekly on ts_project_weekly (project_id, year_week);
comment on table  ts_project_weekly           is '项目周报（同项目同周唯一，可覆盖）';
comment on column ts_project_weekly.year_week is '年周 yyyyWww，如 2026W50';

drop table if exists ts_project_deliverable;
create table ts_project_deliverable (
    deliverable_id int8          not null,
    project_id     int8          not null,
    deliverable_type varchar(20) not null,
    title          varchar(100)  not null,
    oss_id         int8,
    description    varchar(500),
    upload_user_id int8,
    upload_time    timestamp     not null,
    primary key (deliverable_id)
);
create index idx_ts_project_deliverable on ts_project_deliverable (project_id, upload_time);
comment on table  ts_project_deliverable                  is '项目交付物 / 结项附件';
comment on column ts_project_deliverable.deliverable_type is 'DELIVERABLE 交付物 / ACCEPTANCE 验收单 / CLOSE 结项报告';

drop table if exists ts_project_minutes;
create table ts_project_minutes (
    minutes_id   int8          not null,
    project_id   int8          not null,
    title        varchar(100)  not null,
    content      varchar(2000) not null,
    attendees    varchar(300),
    meeting_time timestamp     not null,
    record_user_id int8,
    record_user_name varchar(60),
    create_time  timestamp,
    primary key (minutes_id)
);
create index idx_ts_project_minutes on ts_project_minutes (project_id, meeting_time);
comment on table ts_project_minutes is '项目沟通纪要';

drop table if exists ts_project_acceptance;
create table ts_project_acceptance (
    acceptance_id  int8          not null,
    project_id     int8          not null,
    acceptance_type varchar(10)  not null,
    initiate_user_id int8,
    initiate_time  timestamp     not null,
    result         varchar(10),
    opinion        varchar(500),
    confirm_user_id int8,
    confirm_time   timestamp,
    primary key (acceptance_id)
);
create index idx_ts_project_acceptance on ts_project_acceptance (project_id, initiate_time);
comment on table  ts_project_acceptance                 is '项目验收 / 结项记录';
comment on column ts_project_acceptance.acceptance_type is 'ACCEPT 验收 / CLOSE 结项';
comment on column ts_project_acceptance.result          is 'PASS 通过 / REJECT 不通过';

-- ---------------------------------------------------------------------
-- 12. 经营分析（日汇总）
-- ---------------------------------------------------------------------
drop table if exists ts_stat_daily;
create table ts_stat_daily (
    stat_date       date          not null,
    space_id        int8          not null,
    industry_code   varchar(10),
    region_city     varchar(30),
    order_count     int8          not null default 0,
    order_amount    numeric(18,2) not null default 0,
    active_users    int8          not null default 0,
    new_demands     int8          not null default 0,
    new_partners    int8          not null default 0,
    new_solutions   int8          not null default 0,
    shelf_resources int8          not null default 0,
    shelf_products  int8          not null default 0,
    visit_count     int8          not null default 0,
    update_time     timestamp,
    primary key (stat_date, space_id)
);
create index idx_ts_stat_daily_ind on ts_stat_daily (industry_code, stat_date);
comment on table ts_stat_daily is '经营日汇总（按空间；定时任务 T+1 生成，当日实时补算）';

drop table if exists ts_stat_dim_daily;
create table ts_stat_dim_daily (
    stat_date     date          not null,
    space_id      int8          not null,
    dim_type      varchar(20)   not null,
    dim_value     varchar(60)   not null,
    dim_name      varchar(100),
    order_count   int8          not null default 0,
    order_amount  numeric(18,2) not null default 0,
    demand_count  int8          not null default 0,
    partner_count int8          not null default 0,
    update_time   timestamp,
    primary key (stat_date, space_id, dim_type, dim_value)
);
comment on table  ts_stat_dim_daily          is '经营维度日汇总（行业 / 区域 / 伙伴 / 产品）';
comment on column ts_stat_dim_daily.dim_type is 'INDUSTRY / REGION / PARTNER / PRODUCT';

-- ---------------------------------------------------------------------
-- 13. 报告中心
-- ---------------------------------------------------------------------
drop table if exists ts_report_task;
create table ts_report_task (
    task_id        int8          not null,
    task_no        varchar(30)   not null,
    template_code  varchar(20)   not null,
    period_value   varchar(20)   not null,
    space_scope    varchar(10)   not null default 'ALL',
    space_id       int8,
    sections       varchar(500)  not null,
    export_format  varchar(10)   not null default 'PDF',
    report_title   varchar(100),
    notify_user_ids varchar(500),
    task_status    varchar(10)   not null default 'QUEUED',
    progress       int2          not null default 0,
    fail_reason    varchar(500),
    retry_count    int2          not null default 0,
    report_id      int8,
    start_time     timestamp,
    end_time       timestamp,
    create_dept    int8,
    create_by      int8,
    create_time    timestamp,
    update_by      int8,
    update_time    timestamp,
    primary key (task_id)
);
create unique index uk_ts_report_task_no on ts_report_task (task_no);
create unique index uk_ts_report_task_dedup on ts_report_task (template_code, period_value, space_scope, space_id, export_format, create_by);
create index idx_ts_report_task_status on ts_report_task (task_status, create_time);
comment on table  ts_report_task               is '报告生成任务（防重复提交：同模板+周期+范围+格式+人 唯一）';
comment on column ts_report_task.template_code is 'DAILY 日报 / WEEKLY 周报 / MONTHLY 月报 / TOPIC 专题';
comment on column ts_report_task.task_status   is 'QUEUED 排队中 / RUNNING 生成中 / SUCCESS 成功 / FAILED 失败';

drop table if exists ts_report;
create table ts_report (
    report_id      int8          not null,
    task_id        int8          not null,
    report_title   varchar(100)  not null,
    template_code  varchar(20)   not null,
    period_value   varchar(20)   not null,
    space_scope    varchar(10)   not null,
    space_id       int8,
    export_format  varchar(10)   not null,
    oss_id         int8,
    file_size      int8,
    page_count     int4,
    structure_json text,
    generate_user_id int8,
    generate_user_name varchar(60),
    generate_time  timestamp     not null,
    del_flag       char(1)       not null default '0',
    primary key (report_id)
);
create index idx_ts_report_q on ts_report (template_code, period_value, generate_time);
comment on table  ts_report                is '报告';
comment on column ts_report.structure_json is '正文结构：[{sectionCode,title,order}]（在线预览目录）';

drop table if exists ts_report_section;
create table ts_report_section (
    section_id    int8          not null,
    report_id     int8          not null,
    section_code  varchar(30)   not null,
    title         varchar(100)  not null,
    sort_no       int4          not null default 0,
    content_html  text,
    chart_json    text,
    metrics_json  text,
    primary key (section_id)
);
create index idx_ts_report_section on ts_report_section (report_id, sort_no);
comment on table ts_report_section is '报告章节（按章节分页加载）';

-- ---------------------------------------------------------------------
-- 14. 子空间门户补充（订单经一期适配层写 ts_p1_order；此处为评价与咨询）
-- ---------------------------------------------------------------------
drop table if exists ts_portal_review;
create table ts_portal_review (
    review_id    int8          not null,
    space_id     int8          not null,
    product_id   int8          not null,
    order_id     int8,
    reviewer_name varchar(100),
    reviewer_user_id int8,
    score        int2          not null,
    content      varchar(500),
    review_time  timestamp     not null,
    status       char(1)       not null default '0',
    primary key (review_id)
);
create index idx_ts_portal_review on ts_portal_review (product_id, review_time);
comment on table ts_portal_review is '门户产品客户评价';

drop table if exists ts_portal_consult;
create table ts_portal_consult (
    consult_id   int8          not null,
    space_id     int8          not null,
    obj_type     varchar(10)   not null,
    obj_id       int8          not null,
    obj_name     varchar(200),
    consult_type varchar(10)   not null default 'CONSULT',
    consult_user_id int8,
    consult_name varchar(60),
    consult_phone varchar(20),
    content      varchar(1000) not null,
    reply_content varchar(1000),
    reply_time   timestamp,
    status       varchar(10)   not null default 'PENDING',
    create_time  timestamp,
    primary key (consult_id)
);
create index idx_ts_portal_consult on ts_portal_consult (space_id, status, create_time);
create index idx_ts_portal_consult_type on ts_portal_consult (space_id, consult_type, create_time);
comment on table  ts_portal_consult          is '门户咨询（产品 / 需求响应 / 资源咨询提供方）';
comment on column ts_portal_consult.obj_type is 'PRODUCT / DEMAND / RESOURCE / PARTNER';
comment on column ts_portal_consult.consult_type is 'CONSULT 咨询 / ORDER 订购·申请使用意向（二期不做下单，由运营跟进；W2 R4 折入）';
