-- =====================================================================
-- 标题：      modules/w2_schema.sql
-- 功能：      W2 增量结构（L2）：ts_portal_consult 增加 consult_type 列（CONSULT 咨询 / ORDER 订购·申请使用意向）
-- 说明：      二期不做下单流程（一期订单只经 Gateway 只读），门户「立即订购 / 申请使用」统一以 ORDER 类型落 ts_portal_consult；
--             W2 不得改 03_schema_biz.sql，故以增量 alter 落地，幂等（add column if not exists），在 06_seed.sql 之后执行；
--             既有行默认 CONSULT，不改变 obj_type / status 等已冻结列语义。待架构师合并时可折入 03 DDL 与数据字典。
--             遵守 08-金仓兼容清单：仅 varchar / 常量默认值 / 标准 comment on。
-- 版本：v2.0.0-m1   创建：AI研发（W2）   日期：2026-12-12
-- =====================================================================
alter table ts_portal_consult add column if not exists consult_type varchar(10) not null default 'CONSULT';
comment on column ts_portal_consult.consult_type is 'CONSULT 咨询 / ORDER 订购·申请使用意向（二期不做下单，由运营跟进）';
create index if not exists idx_ts_portal_consult_type on ts_portal_consult (space_id, consult_type, create_time);
