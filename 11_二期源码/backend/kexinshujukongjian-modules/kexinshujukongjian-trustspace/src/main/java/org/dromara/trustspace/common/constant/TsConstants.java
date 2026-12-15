package org.dromara.trustspace.common.constant;

/**
 * 可信数据空间二期 · 公共常量
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
public final class TsConstants {

    private TsConstants() {
    }

    /** 业务编号前缀 */
    public static final class SeqKey {
        /** 空间创建申请 */
        public static final String SPACE_APPLY = "KJ";
        /** 资源上架申请 */
        public static final String SHELF_RESOURCE = "SH";
        /** 产品上架申请 */
        public static final String SHELF_PRODUCT = "CP";
        /** 伙伴编号（HB-{行业码}-{5 位}，行业维度，不按日） */
        public static final String PARTNER = "HB";
        /** 入驻申请 */
        public static final String PARTNER_APPLY = "RZ";
        /** 需求 */
        public static final String DEMAND = "XQ";
        /** 线索 */
        public static final String CLUE = "XS";
        /** 商机 */
        public static final String OPPORTUNITY = "SJ";
        /** 项目 */
        public static final String PROJECT = "XM";
        /** 任务 */
        public static final String TASK = "RW";
        /** 方案 */
        public static final String SOLUTION = "FA";
        /** 能力 */
        public static final String CAPABILITY = "NL";
        /** 报告任务 */
        public static final String REPORT = "BG";
    }

    /** 附件业务类型（ts_attachment.biz_type） */
    public static final class AttachBiz {
        public static final String SPACE_APPLY = "SPACE_APPLY";
        public static final String SHELF_APPLY = "SHELF_APPLY";
        public static final String PARTNER_APPLY = "PARTNER_APPLY";
        public static final String QUALIFICATION = "QUALIFICATION";
        public static final String SOLUTION = "SOLUTION";
        public static final String TASK = "TASK";
        public static final String DEMAND = "DEMAND";
        public static final String CLUE = "CLUE";
        public static final String PROJECT = "PROJECT";
        public static final String KNOWLEDGE = "KNOWLEDGE";
        public static final String CAPABILITY = "CAPABILITY";
    }

    /** 审批日志业务类型（ts_approve_log.biz_type） */
    public static final class ApproveBiz {
        public static final String SPACE_APPLY = "SPACE_APPLY";
        public static final String SHELF_APPLY = "SHELF_APPLY";
        public static final String DEMAND_SHELF = "DEMAND_SHELF";
        public static final String PARTNER_APPLY = "PARTNER_APPLY";
        public static final String SOLUTION = "SOLUTION";
    }

    /** 待办业务类型（ts_todo.biz_type / todo_type；与 ApproveBiz 同名者取值一致，便于 TodoService.done(bizType, bizId) 对账） */
    public static final class TodoBiz {
        public static final String SPACE_APPLY = "SPACE_APPLY";
        public static final String SHELF_APPLY = "SHELF_APPLY";
        public static final String DEMAND_SHELF = "DEMAND_SHELF";
        public static final String PARTNER_APPLY = "PARTNER_APPLY";
        public static final String DEMAND = "DEMAND";
        public static final String CLUE = "CLUE";
        public static final String OPPORTUNITY = "OPPORTUNITY";
        public static final String PROJECT = "PROJECT";
        public static final String TASK = "TASK";
        public static final String REPORT = "REPORT";
    }

    /** 待办端类型 */
    public static final class EndType {
        public static final String SPACE = "SPACE";
        public static final String ECO = "ECO";
    }

    /** 空间上下文请求头 / 参数名 */
    public static final String SPACE_HEADER = "X-Space-Id";
    public static final String SPACE_PARAM = "spaceId";

    /** 子空间门户路径前缀（门户地址 = 域名 + 前缀 + 小写编码） */
    public static final String PORTAL_PATH_PREFIX = "/space/";

    /** 通用 */
    public static final String YES = "1";
    public static final String NO = "0";
    public static final String DEL_NORMAL = "0";
    public static final String DEL_DELETED = "2";

    /** 分页上限 */
    public static final int MAX_PAGE_SIZE = 100;
    /** 自定义周期最大跨度（天） */
    public static final int MAX_PERIOD_DAYS = 365;
}
