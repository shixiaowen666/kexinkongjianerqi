-- =====================================================================
-- 标题：      modules/w6_schema.sql
-- 功能：      W6 经营分析增量建表（L2）：经营目标值表 ts_stat_target
-- 说明：      P23「规模与增长」目标达成率 = 实际值 / 目标值；按 空间 × 周期类型 × 周期值 × 指标 唯一。
--             space_id = 0 表示「全部空间」汇总目标；period_type：MONTH（period_value=YYYY-MM）/ QUARTER（YYYY-Qn）/ YEAR（YYYY）；
--             metric 取值与 ts_stat_daily 列名一致：order_count / order_amount / active_users / new_demands / new_partners / new_solutions / visit_count。
--             遵守 docs/08-金仓兼容清单：仅 int8 / varchar / numeric / timestamp，drop table if exists，完整 comment on。
--             在 01–06 之后由 CI 按文件名顺序加载（modules/w*_*.sql）。
-- 版本：v2.0.0-m1   创建：AI研发（W6）   日期：2026-12-12
-- =====================================================================

drop table if exists ts_stat_target;
create table ts_stat_target (
    target_id     int8          not null,
    space_id      int8          not null default 0,
    period_type   varchar(10)   not null default 'MONTH',
    period_value  varchar(20)   not null,
    metric        varchar(30)   not null,
    target_value  numeric(18,2) not null default 0,
    remark        varchar(200),
    create_dept   int8,
    create_by     int8,
    create_time   timestamp,
    update_by     int8,
    update_time   timestamp,
    primary key (target_id)
);
create unique index uk_ts_stat_target on ts_stat_target (space_id, period_type, period_value, metric);
comment on table  ts_stat_target              is '经营目标值（P23 目标达成率分母；空间 × 周期 × 指标 唯一）';
comment on column ts_stat_target.target_id    is '主键（雪花 ID；种子段 250000–259999）';
comment on column ts_stat_target.space_id     is '空间 ID；0 = 全部空间';
comment on column ts_stat_target.period_type  is 'MONTH 月 / QUARTER 季 / YEAR 年';
comment on column ts_stat_target.period_value is '周期值：YYYY-MM / YYYY-Qn / YYYY';
comment on column ts_stat_target.metric       is '指标键，与 ts_stat_daily 列名一致：order_count / order_amount / active_users / new_demands / new_partners / new_solutions / visit_count';
comment on column ts_stat_target.target_value is '目标值（金额单位元）';
comment on column ts_stat_target.remark       is '备注';
comment on column ts_stat_target.create_dept  is '创建部门';
comment on column ts_stat_target.create_by    is '创建人';
comment on column ts_stat_target.create_time  is '创建时间';
comment on column ts_stat_target.update_by    is '更新人';
comment on column ts_stat_target.update_time  is '更新时间';
