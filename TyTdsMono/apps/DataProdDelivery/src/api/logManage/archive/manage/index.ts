/**
 * 标题：      api/logManage/archive/manage/index.ts
 * 功能：      归档管理 接口
 * 说明：      基础支撑平台-日志管理-清理归档-归档管理（/trustspace-server-data-delivery/logArchiveRecord）
 * 当前版本：  1.2
 * 创建信息：  Created by 郭旭东 on 2026-08-03
 * 修改记录：
 * 修改人：        杨一良
 *   -  2026-08-03：补充概览/列表/详情/新建/重试/恢复 mock
 *   -  2026-08-14：联调替换为真实接口
 *   -  2026-08-20：归档下载路径补全前导斜杠（配合 $download.zip）
 */
import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type { ArchiveTaskBo, ArchiveTaskQuery, ArchiveTaskVo, LogArchiveStatisticsVo } from './types';

export * from './types';

const BASE_URL = '/trustspace-server-data-delivery/logArchiveRecord';

/**
 * 查询日志归档统计信息
 * 接口路径：GET /trustspace-server-data-delivery/logArchiveRecord/statistics
 */
export const getArchiveStatistics = (query?: Partial<ArchiveTaskQuery>): AxiosPromise<{ data: LogArchiveStatisticsVo } | LogArchiveStatisticsVo> => {
  return request({
    url: `${BASE_URL}/statistics`,
    method: 'get',
    params: query
  });
};

/**
 * 分页查询日志归档任务列表
 * 接口路径：GET /trustspace-server-data-delivery/logArchiveRecord/list
 */
export const listArchiveTask = (query: ArchiveTaskQuery) => {
  return request({
    url: `${BASE_URL}/list`,
    method: 'get',
    params: query
  });
};

/**
 * 获取日志归档任务详细信息
 * 接口路径：GET /trustspace-server-data-delivery/logArchiveRecord/{archiveId}
 */
export const getArchiveTask = (archiveId: string | number): AxiosPromise<{ data: ArchiveTaskVo } | ArchiveTaskVo> => {
  return request({
    url: `${BASE_URL}/${archiveId}`,
    method: 'get'
  });
};

/**
 * 新增日志归档任务
 * 接口路径：POST /trustspace-server-data-delivery/logArchiveRecord
 */
export const addArchiveTask = (data: ArchiveTaskBo) => {
  return request({
    url: BASE_URL,
    method: 'post',
    data
  });
};

/**
 * 修改日志归档任务
 * 接口路径：PUT /trustspace-server-data-delivery/logArchiveRecord
 */
export const updateArchiveTask = (data: ArchiveTaskBo) => {
  return request({
    url: BASE_URL,
    method: 'put',
    data
  });
};

/**
 * 删除日志归档任务
 * 接口路径：DELETE /trustspace-server-data-delivery/logArchiveRecord/{archiveIds}
 */
export const delArchiveTask = (archiveIds: string | number | Array<string | number>) => {
  const ids = Array.isArray(archiveIds) ? archiveIds.join(',') : archiveIds;
  return request({
    url: `${BASE_URL}/${ids}`,
    method: 'put'
  });
};

/**
 * 恢复归档日志
 * 接口路径：POST /trustspace-server-data-delivery/logArchiveRecord/restore/{archiveId}
 */
export const restoreArchiveTask = (archiveId: string | number) => {
  return request({
    url: `${BASE_URL}/restore/${archiveId}`,
    method: 'post'
  });
};

/**
 * 导出日志归档任务列表（配合 proxy.download）
 * 接口路径：POST /trustspace-server-data-delivery/logArchiveRecord/export
 */
export const ARCHIVE_TASK_EXPORT_URL = 'trustspace-server-data-delivery/logArchiveRecord/export';

/**
 * 下载归档文件路径（本地存储 / 磁盘模式；配合 $download.zip，GET）
 * 接口路径：GET /trustspace-server-data-delivery/logArchiveRecord/download/{archiveId}
 * 对象存储请用列表翻译字段 ossIdFileUrl 直链下载
 */
export const getArchiveDownloadUrl = (archiveId: string | number) => `/trustspace-server-data-delivery/logArchiveRecord/download/${archiveId}`;
