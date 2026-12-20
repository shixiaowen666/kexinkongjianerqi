/**
 * 标题：      api/logManage/archive/manage/types.ts
 * 功能：      归档管理 类型定义
 * 说明：      基础支撑平台-日志管理-清理归档-归档管理（对齐 /logArchiveRecord）
 * 当前版本：  1.3
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：按原型补充任务/概览/恢复类型
 *   -  2026-08-14：联调对齐 SysLogArchiveRecordVo / LogArchiveStatisticsVo
 *   -  2026-08-18：列表查询补充实际执行时间区间
 *   -  2026-08-20：补充 OSS 翻译字段 ossIdFileUrl / ossIdList
 * 修改人：        沈鑫
 *   -  2026-12-08：从基础支撑平台复制日志管理模块至数据交易平台；接口网关前缀适配为 /data-trade，并按目标平台规范格式化及补充 lint 兼容注释（功能逻辑保持一致）；从数据交易平台复刻至产权登记系统（接口前缀沿用 /data-trade）
 */

/** 归档任务列表查询（GET /logArchiveRecord/list） */
export interface ArchiveTaskQuery {
  /** 任务名称 */
  archiveName?: string;
  /** 归档范围 */
  archiveScope?: string;
  /** 任务状态 */
  archiveStatus?: string | number;
  /** 归档目标 */
  archiveTarget?: string;
  /**
   * 日期区间（addDateRange 第三参 RealExecuteTime）
   * params.beginRealExecuteTime / params.endRealExecuteTime
   */
  params?: {
    beginRealExecuteTime?: string;
    endRealExecuteTime?: string;
    [key: string]: unknown;
  };
  pageNum: number;
  pageSize: number;
}

/** 归档统计（GET /logArchiveRecord/statistics） */
export interface LogArchiveStatisticsVo {
  /** 归档任务总数 */
  totalTasks?: number;
  /** 进行中任务数 */
  inProgressCount?: number;
  /** 已完成任务数 */
  completedCount?: number;
  /** 归档失败任务数 */
  failedCount?: number;
  /** 归档成功率(%) */
  successRate?: number;
  /** 归档总数据量(GB) */
  totalDataSize?: number;
  /** 压缩包文件总大小(MB) */
  totalFileSize?: number;
}

/** 新建/修改归档任务入参 */
export interface ArchiveTaskBo {
  archiveId?: string | number;
  archiveName: string;
  archiveScope: string;
  dataStartTime: string;
  dataEndTime: string;
  planExecuteTime: string;
  archiveTarget?: string;
  compressType?: string;
  retainDay: number;
}

/** 页面新建表单（含时间范围选择器） */
export interface ArchiveTaskForm {
  archiveId?: string | number;
  archiveName: string;
  archiveScope: string;
  /** 日志时间范围 [start, end] */
  timeRange: string[];
  archiveTarget: string;
  /** 计划执行时间 */
  planExecuteTime: string;
  /** 文件保留天数 */
  retainDay: number | undefined;
  /** 压缩格式 */
  compressType: string;
}

/** 归档任务列表项 / 详情（SysLogArchiveRecordVo） */
export interface ArchiveTaskVo {
  archiveId?: string | number;
  archiveName?: string;
  archiveScope?: string;
  dataStartTime?: string;
  dataEndTime?: string;
  planExecuteTime?: string;
  realExecuteTime?: string;
  archiveTarget?: string;
  /** 归档总数据量(GB) */
  totalSize?: number | string;
  compressType?: string;
  retainDay?: number;
  /**
   * 任务状态
   * 参考 LogArchiveStatusEnum：0待归档 1进行中 2已归档 3已恢复 4已过期 5归档失败 6已取消
   * 部分接口描述为中文：进行中/已完成/归档失败
   */
  archiveStatus?: string | number;
  failReason?: string;
  /** 压缩包完整存储路径（本地存储） */
  filePath?: string;
  /** OSS 文件主键（归档目标为对象存储时有值） */
  ossId?: string | number;
  /** OSS 文件名（翻译字段） */
  ossIdFileName?: string;
  /** OSS 预签名下载地址（翻译字段） */
  ossIdFileUrl?: string;
  /** OSS 文件列表（翻译字段） */
  ossIdList?: Array<{
    ossId?: string | number;
    fileName?: string;
    fileUrl?: string;
  }>;
  /** 压缩包文件大小(MB) */
  fileSize?: number | string;
  isRestore?: string;
  restoreTime?: string;
}

export interface ArchiveTaskListResult {
  rows: ArchiveTaskVo[];
  total: number;
}
