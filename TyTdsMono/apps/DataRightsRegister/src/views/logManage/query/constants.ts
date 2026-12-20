/**
 * 标题：      logManage/query/constants.ts
 * 功能：      日志查询页面常量
 * 说明：      筛选项与展示文案；日志类型/协议类型/来源系统走数据字典
 * 当前版本：  1.4
 * 创建信息：  Created by 杨一良 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-11：补充操作/访问详情布局判定
 *   -  2026-08-13：联调改为数值枚举，对齐接口 integer 字段
 *   -  2026-08-15：协议类型/来源系统改用 agreement_type、log_source 字典
 *   -  2026-08-15：日志类型改用 log_type 字典
 *   -  2026-09-07：业务类型字典常量 sys_oper_type（与日志审计一致）
 
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
*/

/** 日志类型字典：log_type */
export const LOG_TYPE_DICT = 'log_type';

/** 协议类型字典：agreement_type */
export const AGREEMENT_TYPE_DICT = 'agreement_type';

/** 来源系统字典：log_source */
export const LOG_SOURCE_DICT = 'log_source';

/** 业务类型 / 操作类型字典：sys_oper_type */
export const SYS_OPER_TYPE_DICT = 'sys_oper_type';

/**
 * 展示请求/响应参数的日志类型（对齐 log_type：1 访问 / 2 操作）
 */
export const API_DETAIL_LOG_TYPES = [1, 2] as const;

/** 操作类别文案 */
export const OPERATOR_TYPE_TEXT_MAP: Record<number, string> = {
  0: '其它',
  1: '后台用户',
  2: '手机端用户'
};

/** 弹窗标题 */
export const LOG_QUERY_DIALOG_TITLES = {
  detail: '日志详情'
} as const;
