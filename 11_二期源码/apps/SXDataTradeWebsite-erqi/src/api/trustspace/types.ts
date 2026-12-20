/**
 * 标题：      api/trustspace/types.ts
 * 功能：      二期前端公共类型契约（分页、审计列、附件、流转日志、待办、字典项）
 * 说明：      各模块 types.ts 从此处继承 AuditFields；字段名与后端 Vo/Bo 严格一致（camelCase）。
 * 当前版本：   2.0
 * 创建信息：   AI研发 2026-12-11
 */

export interface PageQuery {
  pageNum: number;
  pageSize: number;
  orderByColumn?: string;
  isAsc?: 'asc' | 'desc' | 'ascending' | 'descending';
}

export interface TableDataInfo<T> {
  code: number;
  msg: string;
  total: number;
  rows: T[];
}

export interface R<T = any> {
  code: number;
  msg: string;
  data: T;
}

export interface AuditFields {
  createDept?: number | string;
  createBy?: number | string;
  createByName?: string;
  createTime?: string;
  updateBy?: number | string;
  updateTime?: string;
}

export interface AttachmentVo {
  attachmentId: number | string;
  bizType: string;
  bizId: number | string;
  bizField?: string;
  ossId: number | string;
  fileName: string;
  fileSize?: number;
  fileSuffix?: string;
  url?: string;
  sortNo?: number;
  createTime?: string;
}

export interface ApproveLogVo {
  logId: number | string;
  bizType: string;
  bizId: number | string;
  nodeName: string;
  action: string;
  fromStatus?: string;
  toStatus?: string;
  opinion?: string;
  operatorId?: number | string;
  operatorName?: string;
  operateTime: string;
}

export interface TodoVo {
  todoId: number | string;
  spaceId?: number | string;
  endType: 'SPACE' | 'ECO';
  todoType: string;
  title: string;
  bizType: string;
  bizId: number | string;
  bizNo?: string;
  routePath?: string;
  perms?: string;
  priority?: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'PENDING' | 'DONE' | 'CANCELED';
  submitterId?: number | string;
  createTime?: string;
  doneTime?: string;
}

export interface DictItem {
  label: string;
  value: string;
  elTagType?: string;
  elTagClass?: string;
}

/** 列表时间范围查询通用参数 */
export interface TimeRangeQuery {
  beginTime?: string;
  endTime?: string;
}

/** 人员选项（/trustspace/common/user/options，仅登录即可） */
export interface TsUserOptionVo {
  userId: number | string;
  userName: string;
  nickName: string;
  deptId?: number | string;
  deptName?: string;
  phoneMasked?: string;
  /** 仅 withPhone=true 且有运营权限时返回 */
  phonenumber?: string;
}
